import type { Company, Design, License, Match, Model, Quad } from './types'
import { FACTIONS, SECTORS } from './catalog'
import {
  buildModel,
  FLAGSHIP_RATE,
  flagshipPrice,
  effects,
  forecast,
  modelAppeal,
  priceRate,
  serviceRate,
  ARCH,
  METHODS,
  toolOk,
} from './economy'
import { signatureData } from './traits'
import { feedback, riskFor } from './products'
import { customers, weightedAccuracy } from './demand'
import { maxBy, range, sum, clamp, round } from './math'
import { yearOf } from './history'

// 优先展示能使用现有技术、还没被挤满的细分市场。入口只影响最初的选中项。
export function recommendedSector(g: Match, c: Company, branch?: number) {
  const unserved = range(5).filter((i) => !c.models.some((m) => m.sector === i))
  const options = branch === undefined && unserved.length ? unserved : range(5)
  const { stat } = effects(g, c),
    clients = customers(g),
    favorite = FACTIONS[c.faction].sector
  return maxBy(options, (i) => {
    const s = clients[i]
    const fit = sum(s.weights.map((w, k) => w * stat[k])) / 100
    const rivals = g.companies.filter((r) => r.id !== c.id && r.models.some((m) => m.sector === i)).length
    const scope = branch === undefined ? fit * 1.35 : s.weights[branch] * 0.45
    return (
      scope +
      (g.env.demand[i] * 0.12) / (1 + 0.35 * rivals) +
      (i === favorite ? 2 : 0) +
      (g.env.tenders.some((t) => t.sector === i) ? 1.4 : 0) -
      (branch === undefined ? 0 : rivals * 0.3)
    )
  })!
}
export type Recipe = {
  name: string
  reason: string
  d: Design
  m: Model
  fit: number
  profit: number
  share: number
}
const approaches = [
  { name: '精简上线', reason: '压低训练成本，尽早回本', budget: 0.25 },
  { name: '冲击评测', reason: '优先提高通用评测', budget: 0.82 },
  { name: '开源扩散', reason: '开放权重，低价争取用户', budget: 0.48 },
]
// 估算只读取已经公开的上轮竞品。采用离散报价，保留玩家自行微调的空间。
export function recipes(g: Match, c: Company, d: Design, used: number): Recipe[] {
  const i = d.sector,
    sector = customers(g)[i],
    fx = effects(g, c),
    old = forecast(g, c)
  const competitors = g.companies.filter((r) => r.id !== c.id)
  const rival =
    0.7 +
    0.24 * g.companies.length +
    sum(competitors.flatMap((r) => r.models.filter((m) => m.sector === i).map((m) => modelAppeal(g, r, m))))
  const rate = 0.065 / (1 + 0.055 * (yearOf(g) - 2012))
  const reserve = Math.max(0, fx.upkeep + fx.salary - fx.grant)
  const options: Recipe[] = []
  for (const [n, goal] of approaches.entries()) {
    const budget = Math.min(c.cash, Math.max(8, c.cash * goal.budget - reserve))
    const weights = sector.weights.map((v, k) => (n === 1 ? v * 0.22 + SECTORS[i].weights[k] * 0.78 : v))
    const data: Quad = [0, 0, 0, 0]
    const count = 8 + (n === 0 ? 0 : feedback(g, c).available)
    for (let j = 0; j < count; j++) {
      const slot = maxBy(
        [0, 1, 2, 3],
        (k) => weights[k === 3 ? 4 : k] * (Math.sqrt(1 + data[k]) - Math.sqrt(data[k]))
      )!
      data[slot]++
    }
    let best = -Infinity,
      chosen: Design | undefined
    const licenses: License[] =
      n === 2 ? ['open'] : n === 1 ? [sector.buyer.license] : ['api', 'private', 'open']
    const pricePoints = (n === 0 ? [0.86, 1, 1.15, 1.35] : n === 1 ? [1, FLAGSHIP_RATE] : [0.7, 0.85, 1]).map((p) =>
      clamp(Math.round(sector.price * p), 3, 28)
    )
    const sizes = n === 0 ? [0, 1] : n === 2 ? [0, 1, 2] : [0, 1, 2, 3]
    for (const size of sizes)
      for (const a of ARCH.filter((x) => toolOk(x, c)))
        for (const method of METHODS.filter((x) => toolOk(x, c))) {
          for (const license of licenses)
            for (const allocation of signatureData(c, data)) {
              const candidate = { ...d, size, data: allocation, arch: a.id, method: method.id, license }
              const m = buildModel(g, c, candidate, used, fx)
              if (m.cost > budget) continue
              const fit = weightedAccuracy(g, i, m.stat)
              for (const price of pricePoints) {
                m.price = price
                const appeal = modelAppeal(g, c, m, fx),
                  share = appeal / (rival + appeal)
                const profit = (priceRate(m, fx) - serviceRate(m, fx)) * g.env.demand[i] * share * rate
                const value =
                  n === 0
                    ? profit * 1.25 - m.cost * 0.66 + fit * 0.23
                    : n === 1
                      ? m.quality * 0.78 + fit * 0.22 - m.cost * 0.024 + profit * 0.025
                      : share * 65 + fit * 0.28 + Math.min(0, profit) * 1.1 - m.cost * 0.17 + profit * 0.1
                const score = value - riskFor(g, c, m) * 0.07
                if (score > best) {
                  best = score
                  chosen = { ...candidate, price, license }
                }
              }
            }
        }
    if (!chosen) continue
    const m = buildModel(g, c, chosen, used, fx)
    const premium = flagshipPrice(g, m)
    const forecasted = forecast(g, { ...c, models: [...c.models.filter((x) => x.sector !== i), m] })
    options.push({
      name: goal.name,
      reason: premium ? sector.buyer.name + '接受旗舰报价 ¥' + premium : goal.reason,
      d: chosen,
      m,
      fit: weightedAccuracy(g, i, m.stat),
      profit: round(forecasted.profit - old.profit),
      share: forecasted.sales.find((x) => x.sector === i)!.share,
    })
  }
  return options
}
