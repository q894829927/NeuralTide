import { deviceAdaptation, migrationSource, operationReady, RESEARCH_MATCH, serviceLoad } from './pivots'
import { dualLoss, facingMeta, firstDerivative, inStudio, longText, platformLoad, smallPartner, specialist, workflowLoad } from './traits'
import { frozen, civicWait, canHear } from './review'
import { centerUpkeep, auditLine, unitRate, invoiceRate, retainedShare } from './products'
import { programFee, programAppeal, ecosystemCoverage, projectAdoptions } from './programs'
import { suggestedName } from './modelNames'
import type { Effect, Five, Match, Company, Sale, Model, Route, Victory, Design, Quad, License, MarketReplay } from './types'
import { installed, cardUpkeep, cardBonus, dataPower, DATA_SAVING, factory, metCardTarget, hasIndustry, INDUSTRY_SAVING } from './gpu'
import { tradition } from './origins'
import { linked, branchAppeal, BRANCHES as OFFICES } from './cities'
import { FRONTS, standardFor, formatNetwork, phaseInfo, era, members } from './industry'
import { customers, weightedAccuracy, audienceFit, type Customer } from './demand'
import { DOSSIERS } from './dossiers'
import { FACTIONS, TALENTS, SECTORS, POLICIES, PACTS, SCENARIOS, RULES, ROUTES, ROUTE_KEYS } from './catalog'
import { TECH, knows, PAPERS, slotId } from './research'
import { yearOf, yearsSince, AGI_STAGE, END_YEAR } from './history'
import { NEWS, barAt } from './world'
import { sum, round, clamp, range, maxBy } from './math'
export function effects(g: Match, c: Company) {
  const bonuses: Effect[] = [
    FACTIONS[c.faction].perk,
    POLICIES[c.policy].perk,
    SCENARIOS[g.config.scenario].perk,
    ...c.techs.map((t) => TECH[t].effect),
    ...c.team.map((t) => TALENTS[t.talent].perk),
    ...g.pacts.filter((p) => p.from === c.id || p.to === c.id).map((p) => PACTS[p.deal].perk),
  ]
  if (c.faction === 14 && c.cluster > 0) bonuses.push({ lab: 1, research: c.cluster >= 3 ? 0.12 : 0.08 })
  if (c.faction === 17) {
    const creative = c.models.some((m) => m.sector === 2)
    const text = c.models.some((m) => m.sector === 1 || m.sector === 3)
    bonuses.push({ lab: Number(creative) + Number(text) })
  }
  if (c.center === 'hub') bonuses.push({ open: 0.12 })
  if (c.center === 'lab') bonuses.push({ lab: 4 })
  if (c.center === 'grid') bonuses.push({ extraGpu: 10, serve: 0.1 })
  if (c.center === 'review') bonuses.push({ stat: [0, 0, 0, 0, 6], tender: 3 })
  if (g.rule === 'balance') {
    // 期初集群决定征缴，避免同轮扩建顺序改变其他公司的预算。
    const small = g.companies.filter((x) => x.cluster < 3).map((x) => x.id)
    const index = small.indexOf(c.id)
    const pool = 40 * (g.companies.length - small.length)
    if (small.length && pool)
      bonuses.push({
        grant:
          index < 0
            ? -4
            : (Math.floor(pool / small.length) +
                Number((index + g.turn) % small.length < pool % small.length)) /
              10,
      })
  }
  const local: Five = [1, 1, 1, 1, 1]
  for (const site of g.cities)
    if (site.owner === c.id) {
      const partner = linked(g, site)
      local[site.sector] = branchAppeal(partner)
      bonuses.push(OFFICES[site.type].effects[+partner])
    }
  const traditionEffect = tradition(g, c)
  if (traditionEffect) bonuses.push(traditionEffect.effect)
  for (const paper of c.papers) if (!paper.published) bonuses.push({ stat: PAPERS[paper.topic].stat })
  bonuses.push(...g.industry.waves.map((w) => FRONTS[w.id].perk))
  const standard = standardFor(g, c)
  if (standard?.family === 'open') bonuses.push({ lab: 1 })
  if (standard?.family === 'private') bonuses.push({ tender: 3 })
  if (c.pivot >= 0) bonuses.push(DOSSIERS[c.faction].choices[c.pivot].effect)
  if (g.rule)
    bonuses.push(g.rule === 'buffer' && g.industry.phase === 'winter' ? { grant: 4 } : RULES[g.rule].perk)
  if (NEWS[g.env.news].perk) bonuses.push(NEWS[g.env.news].perk!)
  const stat = range(5).map((i) => sum(bonuses.map((e) => e.stat?.[i] || 0))) as Five
  const add = (key: Exclude<keyof Effect, 'stat'>) => sum(bonuses.map((e) => e[key] || 0))
  const infrastructure =
    7 + c.cluster * 4 + installed(c) + dataPower(c) + add('extraGpu') + sum(c.leased.map((x) => x.units))
  const reserved = Math.min(infrastructure, Math.min(infrastructure - 2,
    g.env.inference[c.id] + workflowLoad(c) + platformLoad(c)) + serviceLoad(c))
  const supply = infrastructure - reserved
  const upkeep =
    5 + c.cluster * 2 + c.labLevel * 2 + cardUpkeep(c) + programFee(c) + (c.center ? centerUpkeep(c) : 0)
  const salary = sum(c.team.map((t) => TALENTS[t.talent].salary))
  const grant = round(8 + phaseInfo(g).grant + add('grant')),
    lab = 6 + 2 * c.labLevel + add('lab')
  const train = clamp(1 - add('train'), 0.44, 1.8),
    serve = clamp(1 - add('serve') - cardBonus(c) - (c.faction === 21 && c.pivot === 0 ? c.cluster * 0.03 : 0), 0.35, 2)
  const build = Math.max(0.4, 1 - add('build'))
  return {
    stat,
    local,
    program: c.program,
    faction: c.faction,
    pivot: c.pivot,
    reservePrice: Math.round((19 + c.cluster * 8) * build),
    supply,
    reserved,
    upkeep,
    salary,
    grant,
    lab,
    train,
    serve: c.capacityInvestment === 'dataCenter' ? serve * (1 - DATA_SAVING / 100) : serve,
    industrySaving: hasIndustry(c.cards || []) ? INDUSTRY_SAVING / 100 : 0,
    trade: add('sales'),
    open: add('open'),
    community: add('community'),
    research: add('research'),
    expand: Math.round((19 + c.cluster * 8) * build * g.env.hardware),
    upgrade: 24 + c.labLevel * 11,
    license: add('license'),
    tender: add('tender'),
    bid: add('bid'),
  }
}
export type Bonuses = ReturnType<typeof effects>
type Tool = {
  id: string
  name: string
  tech?: string
  stat: Five
  load: number
  desc: string
  power?: number
}
export const ARCH: Tool[] = [
  { id: 'mlp', name: '多层感知机', stat: [3, 3, 3, 4, 3], load: 0, desc: '通用基础架构，成本较低' },
  {
    id: 'trust',
    name: '概率图模型',
    tech: '4.0',
    stat: [0, 2, 4, 1, 12],
    load: 1,
    desc: '判断过程可追溯，适合企业审校',
  },
  { id: 'cnn', name: '卷积网络', tech: '0.0', stat: [14, 0, 1, 4, 1], load: 1, desc: '擅长图像识别' },
  { id: 'rnn', name: '循环神经网络', tech: '1.0', stat: [0, 14, 2, 1, 2], load: 1, desc: '适合序列数据' },
  {
    id: 'gan',
    name: '生成对抗网络',
    tech: '0.1',
    stat: [16, 6, 1, -2, 0],
    load: 2,
    desc: '创作领域的视觉强项',
  },
  { id: 'policy', name: '策略网络', tech: '2.2', stat: [2, 2, 17, 1, 3], load: 2, desc: '搜索与规划' },
  { id: 'attn', name: 'Transformer', tech: '1.3', stat: [3, 19, 9, 0, 4], load: 3, desc: '语言和推理协同' },
  {
    id: 'edge',
    name: '端侧网络',
    tech: '3.4',
    stat: [8, 6, 3, 19, 5],
    load: -2,
    desc: '算力需求和服务成本低',
    power: 0.62,
  },
  { id: 'diff', name: '扩散模型', tech: '0.4', stat: [23, 8, 4, -3, 2], load: 5, desc: '以算力换取视觉质量' },
  { id: 'clip', name: '多模态融合', tech: '0.5', stat: [18, 18, 5, 1, 3], load: 4, desc: '贯通图文' },
  {
    id: 'moe',
    name: '混合专家',
    tech: '3.5',
    stat: [10, 11, 13, 10, 6],
    load: 3,
    desc: '兼顾综合表现与服务成本',
    power: 0.72,
  },
  {
    id: 'reason',
    name: '深度推理',
    tech: '2.6',
    stat: [3, 11, 25, -2, 10],
    load: 6,
    desc: '擅长复杂与严谨任务',
    power: 1.25,
  },
  {
    id: 'spatial',
    name: '空间网络',
    tech: '0.7',
    stat: [24, 9, 13, 3, 6],
    load: 6,
    desc: '联合感知环境与判断动作',
  },
  {
    id: 'agent',
    name: '规划智能体',
    tech: '2.7',
    stat: [6, 15, 24, 1, 9],
    load: 7,
    desc: '擅长长程规划与决策',
    power: 1.18,
  },
  {
    id: 'fusion',
    name: '跨域融合',
    tech: 'fusion',
    stat: [18, 18, 18, 7, 14],
    load: 10,
    desc: '任一第 10 阶技术解锁，适合跨域试验',
    power: 1.35,
  },
]
export const METHODS: Tool[] = [
  { id: 'basic', name: '标准训练', stat: [0, 0, 0, 0, 0], load: 0, desc: '无额外算力与成本' },
  { id: 'fine', name: '专项微调', stat: [2, 2, 2, -1, 5], load: 2, desc: '提升可靠性与视觉、语言、推理' },
  {
    id: 'lite',
    name: '知识蒸馏',
    tech: '3.2',
    stat: [-1, -1, -1, 12, 2],
    load: -2,
    desc: '能力略降，显著降低算力与成本',
    power: 0.67,
  },
  { id: 'few', name: '少样本学习', tech: '1.5', stat: [3, 6, 5, 3, 0], load: 1, desc: '低成本适配场景' },
  { id: 'rag', name: '检索增强', tech: '4.4', stat: [0, 6, 4, 1, 10], load: 2, desc: '用外部知识提升可靠性' },
  { id: 'align', name: '偏好对齐', tech: '4.5', stat: [3, 5, 5, 0, 13], load: 4, desc: '优先减少错误与偏差' },
  {
    id: 'cot',
    name: '分步推理',
    tech: '2.5',
    stat: [0, 3, 12, -2, 5],
    load: 3,
    desc: '提升推理与可靠性',
    power: 1.15,
  },
  { id: 'lifelong', name: '持续学习', tech: '1.8', stat: [4, 8, 8, 5, 4], load: 4, desc: '强化语言与推理' },
  {
    id: 'elastic',
    name: '弹性计算',
    tech: '3.8',
    stat: [1, 1, 2, 15, 3],
    load: -3,
    desc: '降低长期服务成本',
    power: 0.51,
  },
  {
    id: 'peer',
    name: '交叉验证',
    tech: '4.8',
    stat: [2, 5, 7, 2, 15],
    load: 5,
    desc: '用多个模型交叉复核，提高可靠性',
  },
]
export const SCALE = ['微型', '标准', '大型', '旗舰']
export const CORE_LIMIT = [90, 100, 110, 120]
export const CORE_THRESHOLD = 80
export const DATA = ['图像', '文本', '逻辑', '审校']
export const SIZE_COST = [6, 12, 23, 38]
export const NEED = [3, 6, 11, 18]
export const MIX: Quad[] = [
  [5, 0, 1, 2],
  [0, 5, 2, 1],
  [4, 4, 0, 0],
  [0, 2, 1, 5],
  [0, 1, 5, 2],
]
export const SECTOR_LICENSE: License[] = ['private', 'api', 'api', 'private', 'api']
export const toolOk = (x: Tool, c: Company) =>
  !x.tech || (x.tech === 'fusion' ? c.techs.some((k) => TECH[k].level === 9) : knows(c, x.tech))
export function parameters(g: Match, size: number) {
  const ranges =
    yearOf(g) < 2015
      ? ['2M', '20M', '60M', '160M']
      : yearOf(g) < 2018
        ? ['10M', '80M', '300M', '1B']
        : yearOf(g) < 2020
          ? ['50M', '350M', '1.5B', '8B']
          : yearOf(g) < 2023
            ? ['350M', '3B', '13B', '175B']
            : yearOf(g) < 2026
              ? ['1.5B', '8B', '70B', '400B']
              : era(g) < AGI_STAGE
                ? ['3B', '32B', '200B', '1T']
                : ['7B', '72B', '500B', '3T']
  return ranges[size]
}
export function openBases(g: Match, c: Company) {
  // 退役不删除权重。使用对手的模型时只取上轮已开放权重的版本。
  return [
    ...c.models,
    ...c.retired,
    ...g.companies.filter((x) => x.id !== c.id).flatMap((x) => x.opened),
  ].filter((m) => m.released < g.turn && m.provider === undefined)
}
export function buildModel(g: Match, c: Company, d: Design, used = 0, fx = effects(g, c)): Model {
  const a = ARCH.find((x) => x.id === d.arch)!,
    method = METHODS.find((x) => x.id === d.method)!
  const base = d.base ? openBases(g, c).find((m) => m.id === d.base) : undefined
  const search = !!base && c.faction === 23 && base.owner !== c.id
  const distill = !!base && c.faction === 5 && d.method === 'lite' && d.size <= 1
  const rag = c.faction === 22 && d.license === 'private' && d.method === 'rag'
  const load = a.load + (rag ? 0 : method.load)
  const derivative = base && firstDerivative(g, c, base.id)
  const compute = Math.max(1, NEED[d.size] + load - (base ? 3 : 0) - (search ? 1 : 0) - (derivative ? 2 : 0))
  const adapted = deviceAdaptation(g, c, d)
  const operation = d.operation && operationReady(g,c,d) && d.data[2] >= 2 ? c.operationBonus! : 0
  const migration = base && migrationSource(c, d)
  const ownOpen = base?.owner === c.id && base.license === 'open'
  const transfer = c.faction === 1 && c.pivot === 1 && [a.tech, method.tech].some(k =>
    k && c.techs.some(id => slotId(id) === k && g.founders[id]?.includes(c.id)))
  const saving = c.faction === 18 && d.license === 'open' && d.sector === 2 ? 0.8 :
    c.faction === 6 && c.pivot === 1 && ownOpen && d.license === 'private' ? 0.8 :
    c.faction === 20 && base?.license === 'open' && d.license === 'private' ? 0.85 : transfer || migration ? 0.85 : 1
  const extra = Math.max(0, compute - Math.max(0, fx.supply - used))
  const cost =
    Math.max(
      3,
      Math.ceil((SIZE_COST[d.size] + load * 1.35) * fx.train * saving * (base ? 0.76 : 1))
    ) + Math.ceil(extra * g.env.spot)
  const size = [1, 7, 13, 19][d.size]
  const stats = [16 + size, 16 + size, 15 + size, 37 - 5 * d.size, 19 + d.size * 2]
  const data = [d.data[0], d.data[1], d.data[2], 0, d.data[3]]
  const stat = stats.map((n, i) => {
    const expertise =
      Math.min(23, fx.stat[i]) + Math.max(0, fx.stat[i] - 23) * 0.66 + a.stat[i] + method.stat[i]
    const corpus = i === 3 ? 0 : Math.sqrt(data[i]) * 6
    let value = n + expertise + corpus
    // 衍生权重可以弥合一部分能力差距，代价是难以超越原作的技术上限。
    if (base) value += Math.max(0, base.stat[i] - value) * 0.44 - (i === 3 || distill || (i === 4 && adapted) ? 0 : 2)
    if (search && d.method !== 'rag' && (i === 1 || i === 4)) value += 4
    if (longText(c, d) && i === 1) value += 6
    if (operation && i === 2) value += operation
    if (operation && i === 4 && d.data[3] < 2) value -= 4
    if (specialist(c, d) && i === 2) value += 2
    if (c.faction === 22 && d.license === 'private' && i === 4) value += 4
    // 视觉、语言和推理只在高分段拉开差距。效率和可靠性仍能靠技术、审校追平。
    const score = clamp(value, 1, 120)
    if (i < 3 && score > CORE_THRESHOLD && d.size < 3) {
      const gain = (CORE_LIMIT[d.size] - CORE_THRESHOLD) / (120 - CORE_THRESHOLD)
      return Math.round(CORE_THRESHOLD + (score - CORE_THRESHOLD) * gain)
    }
    return Math.round(score)
  }) as Five
  const quality = round(sum(stat.map((v, i) => SECTORS[d.sector].weights[i] * v)) / 100)
  const unit = round(
    [1.25, 2.15, 3.9, 6.5][d.size] *
      (a.power || 1) *
      (method.power || 1) * (longText(c, d) ? 1.1 : 1) *
      clamp(1 - (stat[3] - 30) * 0.009, 0.46, 1.25)
  )
  return {
    name: d.name,
    sector: d.sector,
    arch: d.arch,
    size: d.size,
    data: [...d.data],
    method: d.method,
    license: d.license,
    price: d.price,
    ...(base ? { base: base.id } : {}),
    ...(adapted && { adapted: true }),
    ...(operation > 0 && { operation: true }),
    ...(migration?.certified && !c.retired.some(m => m.sector === d.sector && m.migrated) && { migrated: true }),
    ...(d.size === 1 && smallPartner(c) ? { compact: true } : {}),
    id: c.id + '-' + (c.count + 1),
    owner: c.id,
    released: g.turn,
    stat,
    quality,
    unit,
    cost: cost + (g.rule === 'review' && d.size === 3 && stat[4] < auditLine(g) ? 12 : 0),
    compute,
    reach: 0,
    margin: 0,
  }
}
// 模板只替玩家选架构和配置，报价、规模、许可与数据仍可自由改动。
export function template(
  g: Match,
  c: Company,
  sector: number,
  size = 1,
  used = 0,
  license: License = SECTOR_LICENSE[sector]
): Design {
  const name = suggestedName(g, c, { sector, size })
  let best: Design | undefined,
    top = -Infinity
  const fx = effects(g, c)
  const d: Design = {
    name,
    sector,
    size,
    data: [...MIX[sector]],
    arch: 'mlp',
    method: 'basic',
    license,
    price: SECTORS[sector].price,
  }
  for (const a of ARCH.filter((a) => toolOk(a, c)))
    for (const m of METHODS.filter((m) => toolOk(m, c))) {
      d.arch = a.id
      d.method = m.id
      const z = buildModel(g, c, d, used, fx)
      const value = weightedAccuracy(g, d.sector, z.stat) - z.cost * 0.23 - z.unit * 0.8
      if (value > top) {
        top = value
        best = { ...d }
      }
    }
  return best!
}
export const customerMatch = (g: Match, m: Model) => round(weightedAccuracy(g, m.sector, m.stat) - dualLoss(m) + (m.swarmTurn === g.turn ? RESEARCH_MATCH : 0))
export const marketBaseline = (g: Match) => round(barAt(yearOf(g)))
export const FLAGSHIP_RATE = 1.2
export const flagshipOffer = (sector: Customer) =>
  sector.buyer.sensitivity < 1 ? Math.round(sector.price * FLAGSHIP_RATE) : undefined
export function flagshipPrice(g: Match, m: Model, fit = customerMatch(g, m)) {
  if (m.size === 3 && fit >= marketBaseline(g)) return flagshipOffer(customers(g)[m.sector])
}
function appealTerms(g: Match, c: Company, m: Model, b: Bonuses) {
  const sector = customers(g)[m.sector]
  const age = yearsSince(g, m.refreshed ?? m.released)
  const fit = customerMatch(g, m)
  const perf = (fit - barAt(yearOf(g))) * 0.066
  const premiumUntil = flagshipPrice(g, m, fit)
  const promo = c.campaigns[m.sector] > g.turn ? 0.48 : 0
  const shared = c.faction === 2 && c.pivot === 1 && [1, 2].includes(m.sector) ? c.brand[3 - m.sector] / 2 : 0
  const brand = Math.min(0.34, (c.brand[m.sector] + shared) * 0.012)
  const support = (c.rep - 20) * 0.006 + b.trade
  const distribution =
    m.license === 'open'
      ? 0.1 + b.open * 0.76
      : m.license === 'private'
        ? [0, 3].includes(m.sector)
          ? 0.22
          : -0.52
        : 0
  const obsolete = Math.max(0, g.industry.waves.filter((w) => w.turn > m.released).length - Number(m.refreshed !== undefined && g.industry.waves.some(w => w.turn > m.released && w.turn <= m.refreshed!)))
  const certificate = m.certified ? (sector.buyer.priority === 4 ? 0.32 : 0.14) : 0
  const base =
    perf +
    (longText(c, m) && (m.sector === 1 || m.sector === 3) ? 0.15 : 0) +
    programAppeal(g, c, m) +
    certificate +
    audienceFit(g, c, m.sector, m.license) +
    formatNetwork(g, c, m.license) -
    obsolete * 0.24 +
    promo +
    support +
    brand +
    distribution
  return {
    base, reference: sector.price, sensitivity: sector.sensitivity, age,
    ...(premiumUntil && { premiumUntil }),
    ...(facingMeta(g, m) && { rivalry: true }),
    ...(inStudio(g, m) && { studio: true }),
  }
}
function ratingAt({ base, reference, sensitivity, age, rivalry, studio, premiumUntil }: MarketReplay['appeal'], price: number) {
  const premium = price > reference
  // 达标旗舰只计超出客户接受价的部分。开放旗舰冲击仍以领域参考价为准。
  const delta = premium && premiumUntil ? Math.max(0, price - premiumUntil) / reference : price / reference - 1
  return base - delta * sensitivity * 0.98 * (studio && premium ? 0.5 : 1)
    - 0.08 * age - (rivalry && premium ? 0.15 : 0)
}
function appealWeight(rating: number, local: number) {
  // 热销产品进入饱和区后，吸引力按线性增加。降价或改进仍能抢到客户。
  const saturation = 4
  const appeal =
    rating > saturation ? Math.exp(saturation) * (1 + (rating - saturation)) : Math.exp(Math.max(-5, rating))
  return appeal * local
}
export function modelAppeal(g: Match, c: Company, m: Model, b = effects(g, c)) {
  return appealWeight(ratingAt(appealTerms(g, c, m, b), m.price), b.local[m.sector])
}
export function serviceRate(m: Model, b: Bonuses) {
  return unitRate(m, b)
}
// 每个在线版本都需要监控、机房与支持。私有客户分担一部分维护。
export function operatingFee(g: Match, m: Model) {
  return round(
    (0.36 + m.size * 0.78) * (1 + 0.024 * (yearOf(g) - 2012)) * (m.license === 'private' ? 0.68 : 1)
  )
}
// 共建机房只省按调用量计费的部分。用期初保留的上轮实绩说明投资规模。
export function dataCenterSaving(g: Match, c: Company) {
  const last = { ...g, turn: g.turn - 1 }
  const usage = sum(c.models.map((m) => {
    const sale = c.sales.find((s) => s.id === m.id)
    return sale ? sale.service - operatingFee(last, m) : 0
  }))
  return round(usage * DATA_SAVING / 100)
}
export function priceRate(m: Model, b: Bonuses) {
  return m.price * invoiceRate(b, m, b)
}
// 外部选项始终有权重。回放时改变一家公司的报价，其余公司的份额也要重新分配。
function allocate(field: MarketReplay['field'], seats: number) {
  // 不同运行环境的 Math.exp 末位可能不同，存档保留原始评分，权重只用于计算。
  const weights = field.map((x) => appealWeight(x.rating, x.local))
  const total = sum(weights) + 0.7 + 0.24 * seats
  const openPool = 1 - sum(field.map((x) => x.retained))
  const shares = field.map((x, i) => x.retained + (openPool * weights[i]) / total)
  return { weights, shares }
}
function deal(terms: Pick<MarketReplay, 'demand' | 'invoice' | 'rate' | 'unit' | 'fee'>, price: number, share: number) {
  const units = round(terms.demand * share)
  const revenue = round(units * (price * terms.invoice) * terms.rate)
  const service = round(units * terms.unit * terms.rate + terms.fee)
  return { units, revenue, service, share: round(share * 100) }
}
export function replayPrice(frame: MarketReplay, owner: number, price: number) {
  const field = frame.field.map((x) =>
    x.owner === owner ? { ...x, rating: ratingAt(frame.appeal, price) } : x
  )
  const { shares } = allocate(field, frame.seats)
  const own = deal(frame, price, shares[field.findIndex((x) => x.owner === owner)])
  const board = field.map((x, j) => ({ owner: x.owner, share: round(shares[j] * 100) }))
  return { ...own, board }
}
export function clearMarkets(g: Match, companies = g.companies, old?: Match) {
  const out: Sale[][] = companies.map(() => [])
  const perks = companies.map((c) => effects(g, c))
  for (let i = 0; i < 5; i++) {
    const items = companies.flatMap((c) =>
      c.models.filter((m) => m.sector === i).map((m) => ({
        c, m, b: perks[c.id], appeal: appealTerms(g, c, m, perks[c.id]),
      }))
    )
    const field = items.map(({ c, m, b, appeal }) => ({
      owner: c.id,
      rating: ratingAt(appeal, m.price),
      local: b.local[i],
      retained: retainedShare(old ?? g, c, m),
    }))
    const { weights, shares } = allocate(field, companies.length)
    for (let j = 0; j < items.length; j++) {
      const { c, m, b, appeal } = items[j]
      const terms = {
        demand: g.env.demand[i],
        rate: 0.065 / (1 + 0.055 * (yearOf(g) - 2012)),
        invoice: invoiceRate(b, m, b),
        unit: serviceRate(m, b),
        fee: operatingFee(g, m),
      }
      const sale = deal(terms, m.price, shares[j])
      const local = c.faction === 19 && (m.size === 0 || m.arch === 'edge')
      const load = round(((sale.units * terms.unit) / 36) * (local ? 0.35 : 1))
      out[c.id].push({
        id: m.id,
        owner: c.id,
        sector: i,
        load,
        ...sale,
        ...(m.provider !== undefined ? { authorFee: round(sale.units * m.price * terms.invoice * 0.25 * terms.rate) } : {}),
        rating: round(weights[j]),
        ...(old && !c.bot && {
          replay: { ...terms, field, seats: companies.length, appeal },
        }),
      })
    }
  }
  return out
}
export function forecast(g: Match, c: Company) {
  const b = effects(g, c),
    salesByCompany = clearMarkets(
      g,
      g.companies.map((x) => (x.id === c.id ? c : x))
    )
  const sales = salesByCompany[c.id]
  const authorIncome = round(sum(g.companies.flatMap(x => salesByCompany[x.id].map(s =>
    x.models.some(m => m.id === s.id && m.provider === c.id) ? s.authorFee ?? 0 : 0))))
  const revenue = round(sum(sales.map((s) => s.revenue))),
    service = round(sum(sales.map((s) => s.service)))
  const standard = standardFor(g, c)
  const royalty =
    standard?.family === 'api' ? (standard.founder === c.id ? members(g, standard).length - 1 : -1) : 0
  const gross = round(revenue + authorIncome - service - b.salary - b.upkeep + b.grant + royalty)
  const dividends = round((Math.max(0, gross) * c.equity) / 100)
  const profit = round(gross - dividends)
  return { sales, revenue, authorIncome, service, profit, dividends, royalty, ...b }
}
export const shareOf = (c: Company) => c.history.at(-1)?.share || 0
// 小局可独占更多首研和合同，大局更易找到伙伴和衍生用户。门槛在开局确定，整局固定。
// 各行依次为快速、标准、长局、黄金时代。各行从左到右对应 2 至 8 席。
// 三席已能同时签满两份合作，快速与标准局的治理门槛与四席相同。
const TARGETS: Record<Route, number[][]> = {
  tech: [
    [315, 289, 262, 249, 236, 232, 227],
    [509, 486, 465, 445, 423, 411, 402],
    [544, 526, 508, 492, 476, 463, 449],
    [340, 315, 295, 285, 278, 271, 265],
  ],
  market: [
    [134, 131, 127, 128, 129, 129, 129],
    [283, 281, 278, 280, 282, 281, 280],
    [468, 466, 464, 467, 470, 471, 471],
    [141, 135, 132, 132, 131, 132, 135],
  ],
  eco: [
    [210, 215, 220, 221, 221, 223, 225],
    [360, 372, 375, 376, 377, 382, 383],
    [504, 511, 517, 516, 515, 516, 517],
    [187, 190, 189, 193, 194, 195, 196],
  ],
  civic: [
    [155, 160, 160, 159, 158, 160, 161],
    [251, 278, 278, 277, 276, 275, 274],
    [355, 390, 398, 395, 392, 390, 388],
    [155, 159, 161, 159, 159, 158, 158],
  ],
}
export function goals(g: Match): Record<Route, number> {
  const { speed, seats, golden } = g.config
  const row = golden ? 3 : speed - 1,
    index = seats - 2
  return {
    tech: TARGETS.tech[row][index],
    market: TARGETS.market[row][index],
    eco: TARGETS.eco[row][index],
    civic: TARGETS.civic[row][index],
  }
}
// 工程名称只取决于建设方和路线，切换达标途径不改变在建工程。
export const COMPUTE_GRID = {
  name: '全球算力网络',
  stages: '一期部署超算集群，二期将各地的集群联网。',
}
export const isComputeGrid = (c: Company, path: Victory) => path === 'market' && factory(c)
export const projectName = (c: Company, path: Route) =>
  isComputeGrid(c, path) ? COMPUTE_GRID.name : ROUTES[path].project

export const projectCost: Record<Route, number> = { tech: 32, market: 75, eco: 28, civic: 36 }
// 第一项是必需条件，之后的成就达到任一项即可。界面和工程判定共用这一组数。
export type Requirement = {
  key:
    | 'level'
    | 'trials'
    | 'products'
    | 'tenders'
    | 'lead'
    | 'open'
    | 'meetups'
    | 'forks'
    | 'audit'
    | 'votes'
    | 'deals'
  label: string
  current: number
  goal: number
}
export function prerequisites(c: Company, path: Route): Requirement[] {
  switch (path) {
    case 'tech':
      return [
        {
          key: 'level',
          label: '研究至第 8 阶',
          current: Math.max(0, ...c.techs.map((k) => TECH[k].level + 1)),
          goal: 8,
        },
        { key: 'trials', label: '通过 AGI 试验', current: c.proofs.length, goal: 2 },
      ]
    case 'market':
      return [
        { key: 'products', label: '在售模型', current: c.models.length, goal: 4 },
        { key: 'tenders', label: '赢得采购合同', current: c.tenders, goal: 3 },
        { key: 'lead', label: '用户数领跑轮次', current: c.roundsLed, goal: 4 },
      ]
    case 'eco':
      return [
        { key: 'open', label: '生态覆盖领域', current: ecosystemCoverage(c), goal: 3 },
        { key: 'meetups', label: '举办开发者日', current: c.meetups, goal: 3 },
        {
          key: 'forks',
          label: '衍生成就（含项目折算）',
          current: c.forks + Math.floor(projectAdoptions(c) / 4),
          goal: 3,
        },
      ]
    case 'civic':
      return [
        { key: 'audit', label: '曾获认证的领域', current: c.sectorsAudited.length, goal: 3 },
        { key: 'votes', label: '支持的议案通过', current: c.votes, goal: 2 },
        { key: 'deals', label: '达成商业合作', current: c.deals, goal: 3 },
      ]
  }
}
export function finishedStage(c: Company, path: Route) {
  if (path === 'market' && metCardTarget(c)) return true
  const [first, ...other] = prerequisites(c, path)
  return first.current >= first.goal && other.some((item) => item.current >= item.goal)
}
export const regularWindow = (g: Match, path: Route) =>
  era(g) >= AGI_STAGE || (path !== 'tech' && yearOf(g) >= END_YEAR - 2)
export function fastTarget(g: Match, path: Route) {
  const premium =
    { tech: 6, market: 14, eco: 6, civic: 9 }[path] +
    (g.config.speed === 1 ? 3 : g.config.speed === 3 ? -2 : 0)
  return Math.ceil((goals(g)[path] * (100 + premium)) / 100)
}
export function projectWindow(g: Match, path: Route, c?: Company) {
  return (
    regularWindow(g, path) ||
    (!!c && (c.project[path] > 0 || (yearOf(g) >= 2028 && c[path] >= fastTarget(g, path))))
  )
}
export function projectFee(g: Match, c: Company, path: Route) {
  return Math.ceil(projectCost[path] * (!c.project[path] && !regularWindow(g, path) ? 1.5 : 1))
}
// 仅用于展示下一步的分数要求。综合分和同轮决胜始终按常规线计算。
export function projectProgress(g: Match, c: Company, path: Route) {
  const stage = c.project[path]
  const early = !stage && !regularWindow(g, path)
  const regular = goals(g)[path]
  const target = early ? fastTarget(g, path) : regular
  const gap = round(Math.max(0, target - c[path]))
  const phase = stage === 2 ? (g.finish ? '已通过验收' : '待验收')
    : stage === 1 ? (g.companies[c.id].project[path] ? '二期验收' : '一期已安排')
    : !early ? '常规立项'
    : yearOf(g) < 2028 ? '2028 年起提前立项' : '提前立项'
  const regularAt = path === 'tech' ? 'AGI 时代' : 'AGI 时代或 ' + (END_YEAR - 2) + ' 年'
  return {
    target, early, phase,
    difference: gap ? '还差 ' + gap + ' 分' : '分数已达标',
    alternative: early ? regularAt + '起，常规立项需 ' + regular + ' 分' : '',
  }
}
export const projectRatio = (g: Match, c: Company) => {
  const k = ROUTE_KEYS.find((path) => c.project[path] === 2)
  return k ? Math.round((1000 * c[k]) / goals(g)[k]) / 10 : 0
}
export function projectReason(g: Match, c: Company, path: Route, hearing = false) {
  if (hearing && (path !== 'civic' || !canHear(g, c))) return '没有符合听证条件的降价争议'
  if (c.project[path] >= 2) return '已落成'
  if (frozen(g, c)) return '紧急融资后暂停建设一轮'
  if (path === 'civic' && c.project.civic && civicWait(g, c, hearing))
    return '治理验收还需等 ' + civicWait(g, c, hearing) + ' 轮'
  if (!projectWindow(g, path, c))
    return yearOf(g) >= 2028
      ? '提前开工需 ' + fastTarget(g, path) + ' 分'
      : path === 'tech'
        ? 'AGI 时代或 2028 年起提前立项'
        : '2033 年、AGI 时代或提前立项'
  if (c[path] < goals(g)[path]) return '路线进度不足'
  if (!finishedStage(c, path)) return '尚缺前置成就'
  const fee = projectFee(g, c, path)
  if (c.cash < fee) return '需要 ' + fee + 'M'
  return ''
}
export function scoreParts(g: Match, c: Company) {
  const targets = goals(g),
    values = ROUTE_KEYS.map((k) => (c[k] / targets[k]) * 100)
      .map((v) => (v > 100 ? 100 + Math.sqrt(v - 100) * 2.8 : v))
      .sort((a, b) => b - a)
  return {
    主攻路线: values[0] * 5.8,
    其他路线: values[1] * 0.91 + values[2] * 0.5 + values[3] * 0.33,
    声誉: c.rep * 1.25,
    资金: Math.sqrt(Math.max(0, c.cash)) * 2.8,
    胜利工程: sum(Object.values(c.project)) * 40,
    里程碑: c.medals.length * 6,
    紧急融资: -c.rescued * 25,
    股权出让: -c.equity * 0.72,
  }
}
export function score(g: Match, c: Company) {
  return Math.round(sum(Object.values(scoreParts(g, c))))
}
export const ranking = (g: Match) =>
  [...g.companies].sort(
    (a, b) =>
      Number(!!g.finish?.shared.includes(b.id)) - Number(!!g.finish?.shared.includes(a.id)) ||
      projectRatio(g, b) - projectRatio(g, a) ||
      score(g, b) - score(g, a) ||
      b.rep - a.rep ||
      b.cash - a.cash ||
      a.id - b.id
  )
// 只看上次结算后公开的工程与达标情况，联机时不读取尚未揭晓的计划。
export function projectRivals(g: Match, id: number) {
  if (g.finish) return []
  return g.companies
    .filter((c) => c.id !== id)
    .flatMap((c) =>
      ROUTE_KEYS.filter(
        (k) => c.project[k] === 1 || (projectWindow(g, k, c) && finishedStage(c, k) && c[k] >= goals(g)[k])
      ).map((k) => ({ c, k, started: c.project[k] === 1 }))
    )
    .sort((a, b) => Number(b.started) - Number(a.started) || score(g, b.c) - score(g, a.c))
}
export const leadingRoute = (g: Match, c: Company) => maxBy(ROUTE_KEYS, (k) => c[k] / goals(g)[k])!
