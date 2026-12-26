import { programRate, programFee, programAppeal } from './programs'
import { suggestedName } from './modelNames'
import type { Effect, Five, Match, Company, Sale, Model, Route, Design, Quad, License } from './types'
import { installed, cardUpkeep, cardBonus, CARD_TARGET } from './gpu'
import { tradition } from './origins'
import { linked, branchAppeal, BRANCHES as OFFICES } from './cities'
import { FRONTS, standardFor, formatNetwork, phaseInfo, era, members } from './industry'
import { customers, weightedAccuracy, audienceFit } from './demand'
import { DOSSIERS } from './dossiers'
import { FACTIONS, TALENTS, SECTORS, POLICIES, PACTS, SCENARIOS, RULES, ROUTE_KEYS } from './catalog'
import { TECH, knows, PAPERS } from './research'
import { yearOf, AGI_STAGE, END_YEAR } from './history'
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
    7 + c.cluster * 4 + installed(c) + add('extraGpu') + sum(c.leased.map((x) => x.units))
  const reserved = Math.min(infrastructure - 2, g.env.inference[c.id])
  const supply = infrastructure - reserved
  const upkeep = 5 + c.cluster * 2 + c.labLevel * 2 + cardUpkeep(c) + programFee(c)
  const salary = sum(c.team.map((t) => TALENTS[t.talent].salary))
  const grant = 8 + phaseInfo(g).grant + add('grant'),
    lab = 6 + 2 * c.labLevel + add('lab')
  const train = clamp(1 - add('train'), 0.44, 1.8),
    serve = clamp(1 - add('serve') - cardBonus(c), 0.35, 2)
  const build = Math.max(0.4, 1 - add('build'))
  return {
    stat,
    local,
    program: c.program,
    supply,
    reserved,
    upkeep,
    salary,
    grant,
    lab,
    train,
    serve,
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
  { id: 'mlp', name: '多层感知机', stat: [3, 3, 3, 4, 3], load: 0, desc: '通用基础架构，轻量省钱' },
  { id: 'cnn', name: '卷积网络', tech: '0.0', stat: [14, 0, 1, 4, 1], load: 1, desc: '擅长图像识别' },
  { id: 'rnn', name: '循环网络', tech: '1.0', stat: [0, 14, 2, 1, 2], load: 1, desc: '适合序列数据' },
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
    desc: '低算力、低服务费',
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
    desc: '综合表现与能耗平衡',
    power: 0.72,
  },
  {
    id: 'reason',
    name: '深度推理',
    tech: '2.6',
    stat: [3, 11, 25, -2, 10],
    load: 6,
    desc: '复杂问题和严谨任务',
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
    desc: '长程决策',
    power: 1.18,
  },
  {
    id: 'fusion',
    name: '跨域融合',
    tech: 'fusion',
    stat: [18, 18, 18, 7, 14],
    load: 10,
    desc: '任一第十阶技术解锁，适合跨域试验',
    power: 1.35,
  },
]
export const METHODS: Tool[] = [
  { id: 'basic', name: '标准训练', stat: [0, 0, 0, 0, 0], load: 0, desc: '额外开销为零' },
  { id: 'fine', name: '领域精调', stat: [2, 2, 2, -1, 5], load: 2, desc: '增强可信与三项能力' },
  {
    id: 'lite',
    name: '知识蒸馏',
    tech: '3.2',
    stat: [-1, -1, -1, 12, 2],
    load: -2,
    desc: '精度略降，显著节能',
    power: 0.67,
  },
  { id: 'few', name: '少样本适配', tech: '1.5', stat: [3, 6, 5, 3, 0], load: 1, desc: '低成本适配场景' },
  { id: 'rag', name: '检索增强', tech: '4.4', stat: [0, 6, 4, 1, 10], load: 2, desc: '用外部知识提升可信' },
  { id: 'align', name: '偏好对齐', tech: '4.5', stat: [3, 5, 5, 0, 13], load: 4, desc: '优先减少错误与偏差' },
  {
    id: 'cot',
    name: '分步推演',
    tech: '2.5',
    stat: [0, 3, 12, -2, 5],
    load: 3,
    desc: '推理与可信提升',
    power: 1.15,
  },
  { id: 'lifelong', name: '连续学习', tech: '1.8', stat: [4, 8, 8, 5, 4], load: 4, desc: '综合语言与推理' },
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
    desc: '以多模型复核提高可信度',
  },
]
export const SCALE = ['微型', '标准', '大型', '旗舰']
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
  // 退役不删除权重。使用对手的模型时只取上一回合已经公开的版本。
  return [
    ...c.models,
    ...c.retired,
    ...g.companies.filter((x) => x.id !== c.id).flatMap((x) => x.opened),
  ].filter((m) => m.released < g.turn)
}
export function buildModel(g: Match, c: Company, d: Design, used = 0, fx = effects(g, c)): Model {
  const a = ARCH.find((x) => x.id === d.arch)!,
    method = METHODS.find((x) => x.id === d.method)!
  const base = d.base ? openBases(g, c).find((m) => m.id === d.base) : undefined
  const compute = Math.max(1, NEED[d.size] + a.load + method.load - (base ? 3 : 0))
  const extra = Math.max(0, compute - Math.max(0, fx.supply - used))
  const cost =
    Math.max(
      3,
      Math.ceil((SIZE_COST[d.size] + (a.load + method.load) * 1.35) * fx.train * (base ? 0.76 : 1))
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
    if (base) value += Math.max(0, base.stat[i] - value) * 0.44 - (i === 3 ? 0 : 2)
    return clamp(Math.round(value), 1, 120)
  }) as Five
  const quality = round(sum(stat.map((v, i) => SECTORS[d.sector].weights[i] * v)) / 100)
  const unit = round(
    [1.25, 2.15, 3.9, 6.5][d.size] *
      (a.power || 1) *
      (method.power || 1) *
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
    id: c.id + '-' + (c.count + 1),
    owner: c.id,
    released: g.turn,
    stat,
    quality,
    unit,
    cost,
    compute,
    reach: 0,
    margin: 0,
  }
}
// 模板只替玩家选架构和配方，报价、规模、许可与数据仍可自由改动。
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
export function modelAppeal(g: Match, c: Company, m: Model, b = effects(g, c)) {
  const sector = customers(g)[m.sector]
  const age = (g.turn - m.released) / g.config.speed
  const price = m.price / sector.price
  const perf = (weightedAccuracy(g, m.sector, m.stat) - barAt(yearOf(g))) * 0.066
  const promo = c.campaigns[m.sector] > g.turn ? 0.48 : 0
  const brand = Math.min(0.34, c.brand[m.sector] * 0.012)
  const support = (c.rep - 20) * 0.006 + b.trade
  const distribution =
    m.license === 'open'
      ? 0.1 + b.open * 0.76
      : m.license === 'private'
        ? [0, 3].includes(m.sector)
          ? 0.22
          : -0.52
        : 0
  const obsolete = g.industry.waves.filter((w) => w.turn > m.released).length
  const certificate = m.certified ? (sector.buyer.priority === 4 ? 0.32 : 0.14) : 0
  const rating =
    perf +
    programAppeal(g, c, m) +
    certificate +
    audienceFit(g, c, m.sector, m.license) +
    formatNetwork(g, c, m.license) -
    obsolete * 0.24 +
    promo +
    support +
    brand +
    distribution -
    (price - 1) * sector.sensitivity * 0.98 -
    0.08 * age
  // 热销产品进入饱和区后，吸引力按线性增加。降价或改进仍能抢到客户。
  const saturation = 4
  const appeal =
    rating > saturation ? Math.exp(saturation) * (1 + (rating - saturation)) : Math.exp(Math.max(-5, rating))
  return appeal * b.local[m.sector]
}
export function serviceRate(m: Model, b: Bonuses) {
  return m.unit * b.serve * (m.license === 'private' ? 0.5 : 1)
}
// 每个在线版本都需要监控、机房与支持。私有客户分担一部分维护。
export function operatingFee(g: Match, m: Model) {
  return round(
    (0.36 + m.size * 0.78) * (1 + 0.024 * (yearOf(g) - 2012)) * (m.license === 'private' ? 0.68 : 1)
  )
}
export function priceRate(m: Model, b: Bonuses) {
  return (
    m.price *
    programRate(b.program, m) *
    (m.license === 'open' ? 0.62 : m.license === 'private' ? 1.12 + b.license : 1)
  )
}
// 市场的外部选项始终有权重。竞争者空缺时，也不会白送整片市场。
export function clearMarkets(g: Match, companies = g.companies) {
  const out: Sale[][] = companies.map(() => [])
  const perks = companies.map((c) => effects(g, c))
  for (let i = 0; i < 5; i++) {
    const items = companies.flatMap((c) =>
      c.models.filter((m) => m.sector === i).map((m) => ({ c, m, b: perks[c.id] }))
    )
    const weights = items.map((x) => modelAppeal(g, x.c, x.m, x.b))
    const total = sum(weights) + 0.7 + 0.24 * companies.length
    for (let j = 0; j < items.length; j++) {
      const { c, m, b } = items[j],
        share = weights[j] / total,
        units = round(g.env.demand[i] * share)
      const rate = 0.065 / (1 + 0.055 * (yearOf(g) - 2012))
      const revenue = round(units * priceRate(m, b) * rate)
      const service = round(units * serviceRate(m, b) * rate + operatingFee(g, m))
      const load = round((units * serviceRate(m, b)) / 36)
      out[c.id].push({
        id: m.id,
        owner: c.id,
        sector: i,
        load,
        share: round(share * 100),
        units,
        revenue,
        service,
        rating: round(weights[j]),
      })
    }
  }
  return out
}
export function forecast(g: Match, c: Company) {
  const b = effects(g, c),
    sales = clearMarkets(
      g,
      g.companies.map((x) => (x.id === c.id ? c : x))
    )[c.id]
  const revenue = round(sum(sales.map((s) => s.revenue))),
    service = round(sum(sales.map((s) => s.service)))
  const standard = standardFor(g, c)
  const royalty =
    standard?.family === 'api' ? (standard.founder === c.id ? members(g, standard).length - 1 : -1) : 0
  const gross = round(revenue - service - b.salary - b.upkeep + b.grant + royalty)
  const dividends = round((Math.max(0, gross) * c.equity) / 100)
  const profit = round(gross - dividends)
  return { sales, revenue, service, profit, dividends, royalty, ...b }
}
export const shareOf = (c: Company) => c.history.at(-1)?.share || 0
// 小局可独占更多首研和合同，大局更易找到伙伴和衍生用户。门槛在开局确定，整局固定。
const TARGETS: Record<Route, number[][]> = {
  // 每档按双人、四人、六人、八人给出基准，奇数席位取相邻均值。
  tech: [
    [315, 262, 235, 230],
    [517, 468, 422, 402],
    [544, 514, 475, 460],
  ],
  market: [
    [130, 126, 132, 132],
    [271, 267, 273, 271],
    [442, 442, 440, 434],
  ],
  eco: [
    [209, 216, 216, 217],
    [353, 366, 363, 369],
    [498, 506, 500, 496],
  ],
  civic: [
    [168, 171, 167, 162],
    [273, 294, 297, 292],
    [375, 410, 412, 405],
  ],
}
export function goals(g: Match): Record<Route, number> {
  const { speed, seats } = g.config
  function value(route: Route) {
    const levels = TARGETS[route][speed - 1],
      j = (seats - 2) / 2
    return Math.round((levels[Math.floor(j)] + levels[Math.ceil(j)]) / 2)
  }
  return { tech: value('tech'), market: value('market'), eco: value('eco'), civic: value('civic') }
}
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
          label: '最高技术阶位',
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
        { key: 'open', label: '开源覆盖赛道', current: new Set(c.opened.map((m) => m.sector)).size, goal: 3 },
        { key: 'meetups', label: '举办开发者日', current: c.meetups, goal: 3 },
        { key: 'forks', label: '同行衍生次数', current: c.forks, goal: 3 },
      ]
    case 'civic':
      return [
        { key: 'audit', label: '曾获认证的赛道', current: c.sectorsAudited.length, goal: 3 },
        { key: 'votes', label: '支持的议案通过', current: c.votes, goal: 2 },
        { key: 'deals', label: '达成商业合作', current: c.deals, goal: 3 },
      ]
  }
}
export function finishedStage(c: Company, path: Route) {
  if (path === 'market' && (c.sold || 0) >= CARD_TARGET) return true
  const [first, ...other] = prerequisites(c, path)
  return first.current >= first.goal && other.some((item) => item.current >= item.goal)
}
export function projectWindow(g: Match, path: Route) {
  return era(g) >= AGI_STAGE || (path !== 'tech' && yearOf(g) >= END_YEAR - 2)
}
export function projectReason(g: Match, c: Company, path: Route) {
  if (c.project[path] >= 2) return '已落成'
  if (!projectWindow(g, path)) return path === 'tech' ? 'AGI 时代开放' : 'AGI 时代或 2033 年开放'
  if (c[path] < goals(g)[path]) return '路线进度不足'
  if (!finishedStage(c, path)) return '尚缺前置成就'
  if (c.cash < projectCost[path]) return '需要 ' + projectCost[path] + 'M'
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
        (k) => c.project[k] === 1 || (projectWindow(g, k) && finishedStage(c, k) && c[k] >= goals(g)[k])
      ).map((k) => ({ c, k, started: c.project[k] === 1 }))
    )
    .sort((a, b) => Number(b.started) - Number(a.started) || score(g, b.c) - score(g, a.c))
}
export const leadingRoute = (g: Match, c: Company) => maxBy(ROUTE_KEYS, (k) => c[k] / goals(g)[k])!
