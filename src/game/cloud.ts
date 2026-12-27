import { owned } from './gpu'
import { round, shuffled, rng, sum, clamp, pick } from './math'
import type { Match, Plan, Company } from './types'

// 卖方只能出让本轮自有的闲置额度。买方按市场租价足额预留，撮合成功后退回差价。
export const CLOUD_RATES = [60, 75, 90] as const
export const CLOUD_LIMIT = 16
export const CLOUD_TARGET = 36
export const FREE_HOST_LIMIT = 6
// 使用上一轮实际服务的请求量为在线客户预留容量，不随本轮操作的先后顺序变化。
export function inferenceReserve(c: Company) {
  return Math.min(13, Math.floor((7 + c.cluster * 4) * 0.56), Math.round(sum(c.sales.map((x) => x.load))))
}
export function publicDemand(g: Match) {
  const r = rng(g.config.seed + '/grid/' + g.turn)
  const client = pick(
    [
      '大学计算中心',
      '数字影棚',
      '气象研究院',
      '独立游戏团队',
      '公共档案馆',
      '卫星制图中心',
      '城市交通研究所',
      '渲染农场',
    ],
    r
  )
  const stress = g.industry.phase === 'winter' ? 0.7 : g.industry.phase === 'bubble' ? 1.3 : 1
  const limit = pick(CLOUD_RATES, r)
  const units =
    r() < 0.14
      ? 0
      : Math.round((2 + r() * (g.config.seats * 1.9 + 4) + g.industry.waves.length * 0.84) * stress)
  return { client, units, ceiling: limit }
}
export function idleCompute(c: Company, used: number, supply: number) {
  return Math.max(0, Math.min(CLOUD_LIMIT, owned(c) - used, supply - used))
}
export function cloudRate(g: Match, percent: number) {
  const price = round((g.env.spot * percent) / 100)
  return { price, net: round(price * 0.8), saving: round(g.env.spot - price) }
}
export function gridPressure(g: Match) {
  const last = g.industry.grid.at(-1)
  if (!last) return 1
  const spare = (last.offered - last.demand) / g.companies.length
  return clamp(1 - spare * 0.017, 0.84, 1.24)
}
export function cloudScore(c: Company, units: number) {
  return round(Math.min(2, units * 0.2) * (c.faction === 21 ? 2.5 : 1))
}
export function clearCloud(g: Match, plans: Plan[]) {
  const draws = rng(g.config.seed + '/cloud/' + g.turn)
  const buyers = shuffled(
    plans.filter((p) => p.overflow > 0),
    draws
  ).map((p) => ({ id: p.me.id, units: p.overflow }))
  const sellers = shuffled(
    plans.flatMap((p) =>
      p.rows.flatMap((r) =>
        r.action.kind === 'host' ? [{ id: p.me.id, units: r.action.units, rate: r.action.rate }] : []
      )
    ),
    draws
  ).sort((a, b) => a.rate - b.rate)
  const external = g.env.infrastructure
  let remaining = external.units
  let reserved = 0
  const demand = sum(buyers.map((x) => x.units)) + external.units,
    offered = sum(sellers.map((x) => x.units))
  let filled = 0,
    volume = 0,
    idx = 0,
    peer = 0
  for (const seller of sellers) {
    const c = g.companies[seller.id],
      r = g.reports[c.id]
    const { price, net, saving } = cloudRate(g, seller.rate)
    const direct = c.faction === 6 && seller.rate <= 75 ? Math.min(c.deployment ?? 0, seller.units) : 0
    let units = direct
    reserved += direct
    filled += direct
    if (direct) (r.advantages ??= []).push('云上部署 · 专属订单成交 ' + direct + ' 点，收入 ' + round(direct * net) + 'M')
    // 各家轮流拿一单位，避免一种价格的低价供给被单个大买家包揽。
    while (units < seller.units && buyers.length) {
      idx %= buyers.length
      const b = buyers[idx],
        invoice = g.reports[b.id]
      invoice.discount = round(invoice.discount + saving)
      b.units--
      units++
      filled++
      if (!b.units) buyers.splice(idx, 1)
      else idx++
    }
    peer += units - direct
    const toPublic = seller.rate <= external.ceiling ? Math.min(seller.units - units, remaining) : 0
    remaining -= toPublic
    units += toPublic
    filled += toPublic
    volume += price * units
    r.hosting = round(net * units)
    if (units) {
      c.hosted += units
      c.market = round(c.market + cloudScore(c, units))
      const line = c.name + ' 供应 ' + units + ' 点云算力，单价 ' + price + 'M'
      g.log.push({ title: '算力交易', text: line, who: c.id, turn: g.turn })
      r.lines.push({
        kind: 'good',
        text:
          '云算力成交 ' +
          units +
          '/' +
          seller.units +
          ' 点，其中外部订单 ' +
          toPublic +
          ' 点。扣除电费后收入 +' +
          r.hosting +
          'M，商业 +' +
          cloudScore(c, units),
      })
    } else r.lines.push({ kind: 'warn', text: '本轮算力未成交。低报价优先，空闲额度本轮到期。' })
  }
  for (const c of g.companies) {
    const r = g.reports[c.id]
    if (!r.discount) continue
    c.cash = round(c.cash + r.discount)
    r.lines.push({ kind: 'good', text: '向同行购买闲置算力，训练补租差价返还 ' + r.discount + 'M。' })
  }
  g.industry.grid.push({
    demand: demand + reserved,
    external: external.units + reserved,
    offered,
    filled,
    peer,
    spot: g.env.spot,
    price: filled ? round(volume / filled) : 0,
  })
}
