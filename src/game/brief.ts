import type { Company, Match, Sale } from './types'
import { round } from './math'
import { ratedQuality } from './products'

type Standing = { owner: number; share: number }
export function position(board: Standing[], share: number) {
  const rank = 1 + board.filter((x) => x.share > share).length
  const tied = board.filter((x) => x.share === share).length > 1
  return { rank, tied }
}

export const contribution = (s: Pick<Sale, 'revenue' | 'service'>) => round(s.revenue - s.service)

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
