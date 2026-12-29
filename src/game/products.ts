import { cloudClient, localDevice } from './pivots'
import { term } from '../text/terms'
import { dualLoss, industryModel, panguRenewal, professional } from './traits'
import type { Center, Company, Match, Model, Plan, Pricing } from './types'
import { clamp, round, sum, rng } from './math'
import { SECTORS } from './catalog'
import { yearOf } from './history'
import { programRate } from './programs'
import { friendlyFloor } from './relations'

export function promotionPartner(c: Company, sector: number) {
  if (c.faction === 0 && c.pivot === 0 && c.models.some(m => m.sector === sector && m.license === 'api'))
    return c.models.find(m => m.sector !== sector && m.license === 'api')?.sector
  if (c.faction !== 9 || (sector !== 2 && sector !== 3)) return
  const partner = sector === 2 ? 3 : 2
  return c.models.some((m) => m.sector === partner) ? partner : undefined
}

export const PRICING: Record<Pricing, string> = {
  manual: '手动报价',
  studio: '专业制作 · 锁定 2 轮',
  median: '跟随中位价',
  premium: '溢价 15%',
  margin: '保留 20% 毛利',
  undercut: '低于最低价 ¥1',
}
export const CENTERS: Record<Center, { name: string; note: string }> = {
  lab: { name: term('researchCenter'), note: '每轮科研 +4，额外获得 1 份训练数据。' },
  hub: { name: term('devCenter'), note: '开源吸引力 +12%，社区项目的设备上限放宽一档。' },
  grid: { name: term('supercomputeCenter'), note: '常驻算力 +10，服务成本 −10%。' },
  review: { name: term('reviewCenter'), note: '事故率减半，新模型可靠性 +6，投标评分 +3。' },
}
export const CENTER_PRICE = 34,
  CENTER_UPKEEP = 4
export const industrialVision = (c: Company) => c.faction === 25 && c.models.some((m) => m.sector === 0)
export const centerUpkeep = (c: Company) => industrialVision(c) ? 0 : CENTER_UPKEEP
export const centerReady = (g: Match, c: Company) =>
  !!c.center || (industrialVision(c) && c.techs.length >= 3) ||
  g.industry.waves.length >= 5 || c.techs.some((id) => Number(id.split('.')[1]) >= 7)
export function centerReason(g: Match, c: Company, option: Center) {
  if (!Object.hasOwn(CENTERS, option)) return '请选择中心'
  if (!centerReady(g, c)) return c.faction === 25
    ? '第 5 次变革或掌握第 8 阶技术后开放，工业视觉在售且掌握 3 项技术可提前建设'
    : '第 5 次变革或掌握第 8 阶技术后开放'
  if (c.center === option) return '运行中'
  if (c.centerTurn !== undefined && g.turn - c.centerTurn < 3)
    return '还需 ' + (3 - g.turn + c.centerTurn) + ' 轮才能改建'
  return ''
}

// 上轮的在售与下架记录各保留一份用户历史。开放权重是副本，不计第二次。
export function feedback(g: Match, c: Company) {
  const last = g.companies[c.id]
  const reach = round(sum(last.models.filter(m => m.provider === undefined).map((m) => m.reach)) + sum(last.retired.filter(m => m.provider === undefined).map((m) => m.reach)))
  const first = 80 * g.config.speed,
    second = 320 * g.config.speed
  const feedback = Number(reach >= first) + Number(reach >= second)
  const shared = Number(g.pacts.some((p) => p.deal === 'research' && (p.from === c.id || p.to === c.id)))
  const lab = Number(c.center === 'lab')
  const search = Number(c.faction === 8 && last.sales.some((s) => s.sector === 1 && s.units > 0))
  const spent = sum(c.models.filter((m) => m.released === g.turn && m.provider === undefined).map((m) => Math.max(0, sum(m.data) - 8)))
  const available = Math.max(0, Math.min(3, feedback + shared + lab + search) - spent)
  return { reach, first, second, feedback, shared, lab, search, spent, available }
}
export function auditLine(g: Match) {
  return Math.round(27 + (yearOf(g) - 2012) * 1.45)
}
export function riskFor(g: Match, c: Company, m: Model) {
  if (m.provider !== undefined || m.size < 2 || m.certified || (c.faction === 4 && m.license === 'private')) return 0
  const gap = auditLine(g) - m.stat[4]
  if (gap <= 0) return 0
  const bubble = g.industry.phase === 'bubble' ? 5 : 0
  const raw = Math.min(22, 3 + gap * (m.size === 3 ? 1.5 : 1)) + bubble
  return Math.ceil(raw * (c.center === 'review' ? 0.5 : 1))
}
export function settleRisk(g: Match) {
  for (const c of g.companies)
    for (const m of c.models) {
      if (m.released !== g.turn) continue
      const risk = riskFor(g, c, m)
      if (!risk || rng(g.config.seed + '/incident/' + g.turn + '/' + c.id + '/' + m.sector)() * 100 >= risk)
        continue
      c.rep = Math.max(0, c.rep - 5)
      c.brand = c.brand.map((v) => Math.max(0, v - 6))
      c.incidents = (c.incidents ?? 0) + 1
      m.incident = true
      const text = m.name + ' 出现错误回答。公司声誉降低 5 点，各领域的品牌值降低 6 点。'
      g.log.push({ turn: g.turn, title: '模型事故', who: c.id, text: c.name + ' · ' + text })
      g.reports[c.id].lines.push({ kind: 'warn', text })
    }
}
type Rates = { serve: number; license: number; industrySaving?: number; faction?: number; pivot?: number }
// 新长文模型的 unit 已含 10% 附加成本，缓存只调整按调用量收取的部分。
export const cacheRate = (m: Model, b: Rates) =>
  b.faction === 16 && b.pivot === 0 && m.cacheStreak ? (m.cacheStreak >= 2 ? 0.9 : 1) / 1.1 : 1
export const unitRate = (m: Model, b: Rates) =>
  m.unit * b.serve * cacheRate(m, b) * (m.license === 'private' ? 0.5 : 1) * (m.dual ? 0.7 : 1) *
  (b.industrySaving && industryModel(m) ? 1 - b.industrySaving : 1)
export function invoiceRate(c: Pick<Company, 'program' | 'faction'> & { pivot?: number }, m: Model, b: Rates) {
  const open = c.program?.endpoint && c.program.sector === m.sector ? 0.82 : 0.62
  return (
    programRate(c.program, m, c.faction, c.pivot) * (m.provider !== undefined ? 0.8 : 1) *
    (m.license === 'open' ? open : m.license === 'private' ? 1.12 + b.license : 1)
  )
}
export function quoteFor(g: Match, c: Company, m: Model, b: Rates, policy: Pricing) {
  if (policy === 'manual' || policy === 'studio') return m.price
  const prices = g.companies
    .filter((o) => o.id !== c.id)
    .flatMap((o) => o.models.filter((x) => x.sector === m.sector).map((x) => x.price))
    .sort((a, b) => a - b)
  const mid = prices.length
    ? (prices[Math.floor((prices.length - 1) / 2)] + prices[Math.floor(prices.length / 2)]) / 2
    : SECTORS[m.sector].price
  const cost = unitRate(m, b) / invoiceRate(c, m, b)
  const value =
    policy === 'margin'
      ? Math.ceil(cost / 0.8)
      : policy === 'premium'
        ? mid * 1.15
        : policy === 'undercut'
          ? (prices[0] ?? mid) - 1
          : mid
  return clamp(Math.max(Math.ceil(cost), Math.round(value)), friendlyFloor(g, c.id, m.sector), 28)
}
export function applyPricing(g: Match, p: Plan, b: Rates) {
  const c = p.me
  for (const m of c.models) {
    if (
      !m.pricing ||
      m.pricing === 'manual' ||
      p.rows.some(({ action: a }) => a.kind === 'price' && a.sector === m.sector)
    )
      continue
    const next = quoteFor(g, c, m, b, m.pricing)
    if (next < m.price) c.cuts++
    m.price = next
  }
}
export const ratedQuality = (m: Model) => round(m.quality - dualLoss(m))
// 续约认上轮实际成交的设备产品。同领域换代可延续，从云端或其他许可切入时先积累一轮客户。
export const CLOUD_RETENTION = 0.15
export function deviceRetention(old: Company, m: Model) {
  if (old.faction !== 19 || m.license !== 'api' || !localDevice(m)) return 0
  const prior = old.sales.find(s => s.sector === m.sector && s.units > 0)
  const device = prior && old.models.find(x => x.id === prior.id)
  return device?.license === 'api' && localDevice(device) ? 0.1 : 0
}

export function retainedShare(g: Match, c: Company, m: Model) {
  const old = g.companies[c.id]
  const prior = old.sales.find((s) => s.sector === m.sector)
  if (!prior) return 0
  const standard =
    old.standard >= 0 &&
    old.standard === c.standard &&
    g.industry.standards.some((s) => s.founder === c.standard && s.family === m.license)
  const priorLicense = old.models.concat(old.retired.slice(-5)).find((x) => x.id === prior.id)?.license
  const loyal = priorLicense === m.license && m.license === 'private'
  const subscription = c.faction === 13 && (m.sector === 3 || m.sector === 4)
  return (
    (prior.share / 100) *
    (0.08 +
      (loyal ? 0.16 + panguRenewal(g,c,m) : 0) +
      (standard ? 0.07 : 0) +
      (subscription ? 0.12 : 0) +
      (cloudClient(c)?.id === m.id ? CLOUD_RETENTION : deviceRetention(old, m)) +
      (m.migrated && m.released === g.turn ? 0.16 : 0) +
      (professional(c, m) ? 0.15 : 0) +
      (c.faction === 27 && m.sector === 2 ? 0.16 : 0))
  )
}
