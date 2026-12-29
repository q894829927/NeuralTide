import { round } from '../game/math'
import { actionCost, MAX_ORDERS, tenderScore } from '../game/plan'
import { frozen } from '../game/review'
import type { Action, Company, Match, Tender } from '../game/types'
import type { GameUI } from './game'

// 只比较已公开的在售产品，同行按未让价估算。
export function tenderOutlook(g: Match, me: Company, t: Tender, score: number) {
  const rivals = g.companies
    .filter(c => c.id !== me.id && c.nextBid <= g.turn && !frozen(g, c))
    .map(c => tenderScore(g, c, t, 0))
    .filter(r => !r.reason)
  const bestRival = rivals.length ? Math.max(...rivals.map(r => r.value)) : 0
  const lead = round(score - bestRival)
  const rank = !rivals.length || lead >= 6 ? 2 : lead >= -3 ? 1 : 0
  return {
    count: rivals.length, bestRival, rank,
    comparison: !rivals.length ? '暂无已知对手' : !lead ? '持平' :
      (lead > 0 ? '领先 ' : '落后 ') + Math.abs(lead) + ' 分',
    tone: rivals.length ? ['danger', 'amber', 'mint'][rank] : '',
  }
}

export function suggestedTender({ g, me, can }: GameUI) {
  return g.env.tenders
    .filter(t => !can({ kind: 'tender', id: t.id, discount: 0 }))
    .map(t => ({ t, ...tenderOutlook(g, me, t, tenderScore(g, me, t, 0).value) }))
    .filter(({ t, bestRival, rank }) => {
      if (rank > 0 || tenderScore(g, me, t, 30).value >= bestRival) return true
      // 项目攻关能与让价叠加，盘古案例与让价共用上限。
      return me.faction === 16 && !can({ kind: 'tender', id: t.id, discount: 30, swarm: true }) &&
        tenderScore(g, me, t, 30, false, true).value >= bestRival
    })
    .sort((a, b) => b.rank - a.rank || b.t.reward - a.t.reward)[0]
}

export function bidAfterLaunch({ g, me, plan, orders }: GameUI, t: Tender, launch: Action) {
  if (me.nextBid > g.turn) return '交付中，暂停投标'
  if (orders.some(a => a.kind === 'tender')) return '本轮已投标'
  if (frozen(g, me)) return '融资后暂停投标'
  if (orders.length + 2 > MAX_ORDERS) return '计划余位不足'
  const bid = { kind: 'tender', id: t.id, discount: 0 } as const
  if (plan.ap < actionCost(launch, g, me) + actionCost(bid, g, me)) return '本轮行动不足'
}
