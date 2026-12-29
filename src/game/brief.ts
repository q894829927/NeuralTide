import type { Company, Ledger, Match, Sale } from './types'
import { round } from './math'
import { ratedQuality } from './products'
import { ROUTES, ROUTE_KEYS } from './catalog'
import { projectProgress } from './economy'

type Standing = { owner: number; share: number }
export function position(board: Standing[], share: number) {
  const rank = 1 + board.filter((x) => x.share > share).length
  const tied = board.filter((x) => x.share === share).length > 1
  return { rank, tied }
}

export const contribution = (s: Pick<Sale, 'revenue' | 'service'>) => round(s.revenue - s.service)

// 存档的消息只有整句文本。仅在末轮简报裁掉后续安排，保留当轮成交、扣款和退款。
function finalFact(text: string) {
  if (/下轮可(?:在商务会馆)?答复。$|下轮到显卡市场下单。$|下轮可同价续约。$/.test(text)) return ''
  if (text.startsWith('下轮专属部署需求') || text.startsWith('仍未进入市场。')) return ''
  return text
    .replace(/，(?:下轮起 3 轮|下轮起生效，持续 3 轮|该领域下轮需求(?: \+|提高 )15%)(?=[，。]|$)/, '')
    .replace(/[，。](?:最快下轮完成|下轮(?:起|交付|生效|暂停|可降至|可继续投标)|接下来 \d+ 轮|随后 \d+ 轮).*$/, '。')
    .replace(/[，。](?:二期验收(?:时，|须满足)|后续训练获得|等待原公司答复|双方暂停合作和显卡交易).*$/, '。')
    .replace(/，(?:可再次申请|可改价、转自用或回收|可向同行或外部客户供货|可以继续往来|双方将自然恢复往来)。?$/, '。')
    .replace(' · 下一次融资金额提高 20%，不叠加', '')
}

export function reportEvents(g: Match, c: Company) {
  const r = g.reports[c.id]
  const news = g.log.filter((l) => l.turn === r.turn && l.who !== c.id)
  const advantages = r.advantages ?? []
  const lines: Ledger['lines'] = []
  let ownReview: string | undefined
  for (const line of r.lines) {
    // 结算记录的是越过常规线的时刻。打开简报时可能已换年或进入 AGI 时代。
    const k = line.kind === 'star' && ROUTE_KEYS.find((key) =>
      line.text === ROUTES[key].name + '路线进度达标，查看胜利工程。')
    if (k) {
      if (g.finish) continue
      const { phase, target, difference } = projectProgress(g, c, k)
      lines.push({
        kind: c[k] < target ? 'info' : 'star',
        text: ROUTES[k].name + '胜利 · ' + phase + ' ' + c[k] + ' / ' + target + ' 分，' + difference + '。',
      })
      continue
    }
    if (!g.finish) {
      lines.push(line)
      continue
    }
    const text = finalFact(line.text)
    // 胜方依据在标题下展示。我方同轮通过或验收失败时并列说明，保留原始退款金额。
    if (/^「[^」]+」(?:通过验收|验收未通过)。/.test(text)) {
      if (!g.finish.shared.includes(c.id)) ownReview = text.replace('。保留一期。', '。')
    } else if (text) lines.push({ ...line, text })
  }
  return {
    lines, ownReview,
    advantages: g.finish ? advantages.map(finalFact).filter(Boolean) : advantages,
    news: g.finish ? news.map((l) => ({ ...l, text: finalFact(l.text) })).filter((l) => l.text) : news,
  }
}

// 仅从已结算的产品和历史中取数。打开简报时玩家可能已在下一轮下架或换代。
export function marketStories(g: Match, c: Company) {
  const report = g.reports[c.id]
  const scores = g.companies.flatMap((x) => x.models.map(ratedQuality))
  const stories = c.sales.map((sale) => {
    const { sector, share } = sale
    const model = c.models.find((m) => m.id === sale.id)!
    const prior = c.history.at(-2)?.sectors[sector]
    const launched = model.released === report.turn
    const record = !!report.records?.includes(model.id)
    const expected = report.estimate?.shares[sector]
    const board = g.companies
      .flatMap((company) =>
        company.sales
          .filter((s) => s.sector === sector)
          .map((s) => ({
            owner: company.id,
            share: s.share,
            name: company.name,
            model: company.models.find((m) => m.id === s.id)!,
            previous: company.history.at(-2)?.sectors[sector],
          }))
      )
      .sort((a, b) => b.share - a.share)
    const rival = board.find((x) => x.owner !== c.id)
    const { rank, tied } = position(board, share)
    const priorShares = g.companies.flatMap((x) => {
      const prev = x.history.at(-2)?.sectors[sector]
      return prev ? [prev[1]] : []
    })
    const wasTop = prior && priorShares.length > 1 && prior[1] === Math.max(...priorShares)
    const ahead = !!rival && rank === 1 && !tied
    const swing = prior ? round(share - prior[1]) : 0
    const quality = ratedQuality(model)
    return {
      sale,
      model,
      board,
      rival,
      prior,
      expected,
      launched,
      record,
      rank,
      tied,
      swing,
      quality,
      qualityRank: scores.filter((x) => x > quality).length + 1,
      qualityTie: scores.filter((x) => x === quality).length > 1,
      tookLead: ahead && !!prior && priorShares.length > 1 && !wasTop,
      lostLead: !!wasTop && rank > 1,
    }
  })
  // 先展示事故、纪录和新品，其次是易主或变动最明显的领域。
  const priority = (x: (typeof stories)[number]) =>
    x.launched ? (x.model.incident ? 5 : x.record ? 4 : 3) : x.tookLead || x.lostLead ? 2 : 1
  return stories.sort((a, b) => priority(b) - priority(a) || Math.abs(b.swing) - Math.abs(a.swing))
}

export type MarketStory = ReturnType<typeof marketStories>[number]
