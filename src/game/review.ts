import type { Company, Match, Route } from './types'
import { ratedQuality } from './products'
import { round, sum } from './math'
import { CARD_TARGET } from './gpu'

export const REVIEW: Record<Route, string> = {
  tech: '在售模型最高评测与榜首相差不超过 3 分',
  market: '营业利润为正或用户数排前二。售卡满 10 批也可凭本轮售卡通过',
  eco: '开源用户数第一，或本轮有同行或社区衍生且近 3 轮未受有效谴责',
  civic: '声誉至少 45，近 3 轮无违约、无有效谴责',
}
export const frozen = (g: Match, c: Company) => (c.freezeUntil ?? 0) > g.turn
export const sanctioned = (g: Match, c: Company) => g.turn - (c.lastPenalty ?? -10) < 3
export const brokenPromise = (g: Match, c: Company) => g.turn - (c.lastBreach ?? -10) < 3
const volume = (c: Company, open = false) =>
  round(
    sum(
      c.sales
        .filter((s) => !open || c.models.some((m) => m.id === s.id && m.license === 'open'))
        .map((s) => s.units)
    )
  )

// 预览仅代入本公司的计划与上轮公开结果。结算时传入全部已成交的销量、利润与衍生量。
export function review(
  g: Match,
  c: Company,
  path: Route,
  settled?: { profit: number; forks: number; sold: number }
) {
  const rivals = g.companies.filter((x) => x.id !== c.id)
  if (path === 'tech') {
    const high = Math.max(0, ...c.models.map((m) => ratedQuality(m)))
    const best = Math.max(high, ...rivals.flatMap((x) => x.models.map((m) => ratedQuality(m))))
    const gap = round(best - high)
    return {
      met: high > 0 && gap <= 3,
      detail: high ? '在售最高 ' + high + ' 分 · 距榜首 ' + gap + ' 分' : '需要在售模型',
    }
  }
  if (path === 'market') {
    const units = volume(settled ? c : g.companies[c.id]),
      rank = 1 + rivals.filter((x) => volume(x) > units).length
    const profit = settled?.profit ?? g.reports[c.id]?.profit ?? 0
    const supplier = (c.sold ?? 0) >= CARD_TARGET
    const sold =
      settled?.sold ??
      (g.trades || []).filter((t) => t.vendor === c.id && t.turn === (g.finish ? g.turn : g.turn - 1)).length
    return {
      met: profit > 0 || (units > 0 && rank <= Math.min(2, g.config.seats - 1)) || (supplier && sold > 0),
      detail:
        '利润 ' +
        profit +
        'M · ' +
        (units > 0 ? '用户第 ' + rank : '暂无用户') +
        (supplier ? ' · ' + (sold ? '已售卡' : '未售卡') : ''),
    }
  }
  if (path === 'eco') {
    const users = volume(settled ? c : g.companies[c.id], true)
    const rank = 1 + rivals.filter((x) => volume(x, true) > users).length
    const lastTurn = g.finish ? g.turn : g.turn - 1
    const forks =
      settled?.forks ??
      (g.community || []).filter((w) => w.owner === c.id && w.turn === lastTurn).length +
        sum(
          rivals.map(
            (r) =>
              r.models.filter(
                (m) => m.released === lastTurn && m.base && c.opened.some((b) => b.id === m.base)
              ).length
          )
        )
    return {
      met: (users > 0 && rank === 1) || (forks > 0 && !sanctioned(g, c)),
      detail:
        (users ? '开源用户第 ' + rank : '暂无开源用户') +
        ' · 衍生 ' +
        forks +
        ' 次' +
        (sanctioned(g, c) ? ' · 受谴责' : ''),
    }
  }
  const breach = brokenPromise(g, c),
    penalty = sanctioned(g, c)
  return {
    met: c.rep >= 45 && !breach && !penalty,
    detail: '声誉 ' + c.rep + ' / 45 · ' + (breach ? '近期违约' : penalty ? '受有效谴责' : '信用正常'),
  }
}
export const reviewText = (g: Match, k: Route) =>
  k === 'market' && g.config.seats === 2 ? REVIEW.market.replace('排前二', '第一') : REVIEW[k]
export const counterPlay: Record<Route, string> = {
  tech: '发布新模型，把评测领先优势拉到超过 3 分。',
  market: '争抢对方的主力客户，压低对方利润与用户排名。',
  eco: '争夺开源用户和开发者项目，留意本轮的设备上限。',
  civic: '核对违约和降价抢客记录。有依据的谴责会影响验收。',
}
