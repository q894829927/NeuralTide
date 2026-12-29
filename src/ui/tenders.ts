import { round } from '../game/math'
import { actionCost, MAX_ORDERS, preview, tenderScore } from '../game/plan'
import { frozen } from '../game/review'
import type { Company, Match, Plan, Tender } from '../game/types'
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

export const discounts = [0, 10, 20, 30]

// 在发布后的计划副本上试算。让价只作比较，不代填下一步的投标。
export function bidAfterLaunch(g: Match, t: Tender, { me, rows, ap }: Plan) {
  const note = (text: string, tone = 'amber') => ({ text, tone })
  if (me.nextBid > g.turn) return note('交付中，暂停投标')
  if (rows.some(r => r.action.kind === 'tender')) return note('本轮已投标')
  if (frozen(g, me)) return note('紧急融资后，本轮无法投标')
  if (rows.length >= MAX_ORDERS) return note('计划已满')
  const bid = { kind: 'tender', id: t.id, discount: 0 } as const
  if (ap < actionCost(bid, g, me, rows)) return note('本轮行动不足')
  const score = tenderScore(g, me, t, 0)
  if (score.reason) return
  const { count, bestRival, comparison, tone } = tenderOutlook(g, me, t, score.value)
  // 按实际让价取合同款。攻关只加分，委托交付需回大厅另选。
  const quote = (text: string, reward: number, color = 'amber') =>
    note(text + (me.faction === 26 ? ' · 自行交付收 ' : ' · 中标收 ') + reward + 'M', color)
  if (!count) return quote(comparison, score.reward, '')
  if (score.value >= bestRival) return quote('预计' + comparison, score.reward, tone)
  const offers = (swarm = false) => discounts.map(discount => ({
    discount, ...tenderScore(g, me, t, discount, false, swarm),
  }))
  const regular = offers()
  const pass = regular.find(o => o.value > bestRival)
  if (pass) return quote('让价 ' + pass.discount + '% 可反超', pass.reward)
  if (me.faction === 16 && !preview(g, me.id, [...rows.map(r => r.action), { ...bid, swarm: true }]).error) {
    const assisted = offers(true).find(o => o.value > bestRival)
    if (assisted) return quote('攻关' + (assisted.discount ? '并让价 ' + assisted.discount + '% ' : '') + '可反超', assisted.reward)
  }
  const last = regular.at(-1)!
  const gap = round(bestRival - last.value)
  return quote('让价 30% ' + (gap ? '仍落后 ' + gap + ' 分' : '持平'), last.reward, gap ? 'danger' : 'amber')
}
