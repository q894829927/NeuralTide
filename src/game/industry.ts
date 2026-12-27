import type {
  Action,
  Company,
  Config,
  Cycle,
  Effect,
  Industry,
  License,
  Match,
  Plan,
  Standard,
} from './types'
import { clamp, maxBy, range, rng, round, sum } from './math'
import { testsComplete, TRIALS } from './future'
import { yearOf, ERAS, lengthOf, AGI_STAGE, END_YEAR } from './history'
import { SECTORS } from './catalog'

// 史实日历与行业阶段分开。产业是否转向由局内投入和真实采用量共同决定。
type Revolution = {
  name: string
  era: string
  branches: number[]
  sectors: number[]
  license: License
  impact: string
  perk: Effect
  tail: string
}
export const FRONTS: Revolution[] = [
  {
    name: '深层感知',
    era: '感知突破',
    branches: [0, 3],
    sectors: [0, 2],
    license: 'private',
    impact: '新模型视觉 +4',
    perk: { stat: [4, 0, 0, 0, 0] },
    tail: '机器视觉最早在车间和工作室里站稳脚跟。',
  },
  {
    name: '神经语言',
    era: '语义网络',
    branches: [1, 4],
    sectors: [1, 3],
    license: 'api',
    impact: '新模型语言 +4',
    perk: { stat: [0, 4, 0, 0, 0] },
    tail: '自然语言早早取代菜单，成了办公软件的入口。',
  },
  {
    name: '强化决策',
    era: '博弈智能',
    branches: [2, 3],
    sectors: [4, 0],
    license: 'open',
    impact: '每轮科研 +1',
    perk: { lab: 1 },
    tail: '决策系统从棋盘走到生产线，改变了科研投入的方向。',
  },
  {
    name: '注意力架构',
    era: '预训练浪潮',
    branches: [1, 2],
    sectors: [1, 4],
    license: 'api',
    impact: '全行业训练成本 −6%',
    perk: { train: 0.06 },
    tail: '通用预训练取代大量专用模型，算法团队开始共享同一个基础模型。',
  },
  {
    name: '端侧智能',
    era: '边缘计算',
    branches: [3, 0],
    sectors: [0, 1],
    license: 'private',
    impact: '服务成本 −10%',
    perk: { serve: 0.1 },
    tail: '本地芯片先于云端平台普及，廉价终端成了主战场。',
  },
  {
    name: '可靠数据网络',
    era: '可靠计算',
    branches: [4, 1],
    sectors: [3, 4],
    license: 'open',
    impact: '新模型可靠性 +5',
    perk: { stat: [0, 0, 0, 0, 5] },
    tail: '行业率先建立共享评估机制，采购者开始追问每一个结论的来历。',
  },
  {
    name: '跨模态生成',
    era: '多模态融合',
    branches: [0, 1],
    sectors: [2, 1],
    license: 'api',
    impact: '新模型视觉、语言各 +3',
    perk: { stat: [3, 3, 0, 0, 0] },
    tail: '生成工具把图像、文字与声音的生产流程合为一体。',
  },
  {
    name: '共享基础模型',
    era: '开放基础模型',
    branches: [3, 1],
    sectors: [4, 2],
    license: 'open',
    impact: '开源吸引力 +14%',
    perk: { open: 0.14 },
    tail: '创业者利用开放权重开发新产品，行业中心转向模型仓库与开发者网络。',
  },
  {
    name: '企业知识库',
    era: '行业智能',
    branches: [4, 2],
    sectors: [3, 0],
    license: 'private',
    impact: '私有部署收入 +9%',
    perk: { license: 0.09 },
    tail: '企业内网先于消费互联网迎来生成式应用的繁荣。',
  },
  {
    name: '深度推理',
    era: '推理竞赛',
    branches: [2, 4],
    sectors: [4, 3],
    license: 'api',
    impact: '新模型推理 +6',
    perk: { stat: [0, 0, 6, 0, 0] },
    tail: '人们开始愿意为求解难题多等几分钟。',
  },
  {
    name: '普惠小模型',
    era: '普惠智能',
    branches: [3, 2],
    sectors: [1, 4],
    license: 'open',
    impact: '新模型效率 +6，常驻算力 +2',
    perk: { extraGpu: 2, stat: [0, 0, 0, 6, 0] },
    tail: '小模型能在普通设备上部署，算力不再只属于大型实验室。',
  },
  {
    name: '具身感知',
    era: '具身智能',
    branches: [0, 4],
    sectors: [0, 2],
    license: 'private',
    impact: '新模型视觉、可靠性各 +4',
    perk: { stat: [4, 0, 0, 0, 4] },
    tail: '视觉和控制走向一体化，下一批客户来自现实世界的工厂。',
  },
  {
    name: '桌面智能体',
    era: '工作流革命',
    branches: [1, 2],
    sectors: [3, 1],
    license: 'api',
    impact: '语言 +4，推理 +4',
    perk: { stat: [0, 4, 4, 0, 0] },
    tail: '零散的软件服务被串成工作流，独立开发者也能交付整套应用。',
  },
  {
    name: '本地机器人',
    era: '机器协作',
    branches: [0, 3],
    sectors: [0, 4],
    license: 'private',
    impact: '效率 +5，服务成本 −8%',
    perk: { stat: [0, 0, 0, 5, 0], serve: 0.08 },
    tail: '现场计算取代远程操控，码头与车间成了训练新技能的课堂。',
  },
  {
    name: '开放工具协议',
    era: '互联智能体',
    branches: [4, 1],
    sectors: [2, 4],
    license: 'open',
    impact: '开源吸引力 +10%，科研 +2',
    perk: { open: 0.1, lab: 2 },
    tail: '统一接口让不同公司的模型能够互相委托任务。',
  },
  {
    name: '自主实验室',
    era: '自动科研',
    branches: [2, 3],
    sectors: [4, 0],
    license: 'api',
    impact: '科研 +3，推理 +4',
    perk: { lab: 3, stat: [0, 0, 4, 0, 0] },
    tail: '自动仪器和规划模型相连，一夜之间可以测试上百种假设。',
  },
  {
    name: '现实模拟器',
    era: '世界模型',
    branches: [0, 2],
    sectors: [0, 2],
    license: 'open',
    impact: '视觉 +6，推理 +3',
    perk: { stat: [6, 0, 3, 0, 0] },
    tail: '人们开始在模拟环境中预演行动，模型出错的代价随之下降。',
  },
  {
    name: '责任验证网络',
    era: '可靠自治',
    branches: [4, 1],
    sectors: [3, 1],
    license: 'private',
    impact: '可靠性 +7，投标评分 +2',
    perk: { stat: [0, 0, 0, 0, 7], tender: 2 },
    tail: '每一步决策都能回溯到数据和操作记录，更多行业愿意交出复杂任务。',
  },
  {
    name: '跨域认知',
    era: 'AGI · 融合',
    branches: [0, 1],
    sectors: [2, 3],
    license: 'api',
    impact: '全能力 +4',
    perk: { stat: [4, 4, 4, 4, 4] },
    tail: '一个系统接手了原先需要多个专家协作的任务。人们重新讨论教育与创造力。',
  },
  {
    name: '自主发现',
    era: 'AGI · 探索',
    branches: [2, 3],
    sectors: [0, 4],
    license: 'private',
    impact: '推理 +8，常驻算力 +6',
    perk: { stat: [0, 0, 8, 0, 0], extraGpu: 6 },
    tail: '通用系统开始独立设计、执行和校验实验。人与机器共同选择值得追问的问题。',
  },
  {
    name: '分布式共智',
    era: 'AGI · 协作',
    branches: [1, 4],
    sectors: [1, 4],
    license: 'open',
    impact: '可靠性 +7，开源吸引力 +15%',
    perk: { stat: [0, 0, 0, 0, 7], open: 0.15 },
    tail: '众多可互相校验的智能体协同工作。通用能力属于整个网络。',
  },
]
export const CYCLES: Record<
  Cycle,
  {
    name: string
    color: string
    demand: number
    cost: number
    grant: number
    raise: number
    share: number
    desc: string
  }
> = {
  winter: {
    name: 'AI 寒冬',
    color: '#89c4ff',
    demand: 0.72,
    cost: 0.73,
    grant: -3,
    raise: 0.65,
    share: 17,
    desc: '订单收缩，芯片滞销。资方压价，适合精简产能或逆势收购算力。',
  },
  steady: {
    name: '平稳复苏',
    color: '#71d9bf',
    demand: 1,
    cost: 1,
    grant: 0,
    raise: 1,
    share: 12,
    desc: '订单与真实需求同步。生产率和用户增长能带动下一轮投资。',
  },
  boom: {
    name: '资本繁荣',
    color: '#f6c36e',
    demand: 1.16,
    cost: 1.13,
    grant: 1,
    raise: 1.28,
    share: 10,
    desc: '资本追逐增长，订单增加，硬件也更贵。注意扩张速度。',
  },
  bubble: {
    name: '估值泡沫',
    color: '#ff846f',
    demand: 1.3,
    cost: 1.31,
    grant: 2,
    raise: 1.6,
    share: 8,
    desc: '融资条件优厚。风险达到 90，订单缩水或价格战可能引发崩盘。',
  },
}
export const FORMATS: Record<License, { name: string; desc: string; legacy: string }> = {
  api: {
    name: '接口协议',
    desc: '商业 API 加速获客。其他成员每轮向发起者支付 1M。',
    legacy: '商业 API 吸引力 +6%',
  },
  open: {
    name: '权重格式',
    desc: '开源服务加速扩散。成员每轮科研 +1。其他成员越多，发起者每轮获得的生态分越多。',
    legacy: '开源吸引力 +6%',
  },
  private: {
    name: '部署规范',
    desc: '私有部署加速落地。成员投标评分 +3。其他成员越多，发起者每轮获得的商业分越多。',
    legacy: '私有部署吸引力 +6%',
  },
}
const CLIMATE = [
  {
    name: '长期资本',
    description: '偏好稳定回报。旧风险每轮消退 22%，融资额为常规的 90%。',
    decay: 0.78,
    raise: 0.9,
    stress: 0.88,
  },
  {
    name: '成长资本',
    description: '关注用户扩张。旧风险每轮消退 5%，融资条件随景气浮动。',
    decay: 0.95,
    raise: 1,
    stress: 1,
  },
  {
    name: '短线资本',
    description: '追逐技术热点。融资额提高 12%，风险积累更快且很难自行消退。',
    decay: 0.99,
    raise: 1.12,
    stress: 1.13,
  },
]
export const fundingClimate = (g: Match) =>
  CLIMATE[Math.floor(rng(g.config.seed + '/capitalStyle')() * CLIMATE.length)]
export const freshIndustry = (config: Config): Industry => ({
  grid: [],
  waves: [],
  race: range(3).map(() => range(config.seats).map(() => 0)),
  standards: [],
  start: 0,
  adoption: range(5).map(() => 1),
  phase: config.scenario === 'winter' ? 'winter' : 'steady',
  heat: config.scenario === 'winter' ? 18 : 43,
  risk: config.scenario === 'winter' ? 5 : 17,
  age: 0,
  cause:
    config.scenario === 'winter'
      ? '投资人观望，订单与硬件价格同步收缩。'
      : '首批风投进入产业，芯片价格平稳。',
  diagram: [],
})
export function era(g: Match) {
  return g.industry.waves.length
}
export function eraName(g: Match) {
  return era(g) ? FRONTS[g.industry.waves.at(-1)!.id].era : ERAS[0].name
}
export const phaseInfo = (g: Match) => CYCLES[g.industry.phase]
export function sectorMultiplier(g: Match, i: number) {
  return (
    g.industry.adoption[i] *
    Math.pow(1.18, g.industry.waves.filter((w) => FRONTS[w.id].sectors.includes(i)).length)
  )
}
export function frontGoal(g: Match) {
  const idx = era(g)
  const base = ERAS[idx + 1]?.year || END_YEAR
  const speed = g.config.speed
  const hurdle =
    (rng(g.config.seed + '/pace/' + idx)() - 0.5) * (idx === AGI_STAGE - 1 ? 13 : idx >= 4 ? 10 : 6)
  const participation =
    idx === AGI_STAGE - 1
      ? 1 - (g.config.seats - 4) * 0.082 - (speed > 1 && g.config.seats >= 4 ? 0.08 : 0)
      : 1
  const target = Math.round(
    (([13.9, 16.8, 17.4, 12.2, 25, 19.6, 20.5][idx] || 9) + hurdle) * speed * participation + 2
  )
  // 大幅超出常规进度的行业可以抢先换代。显示和结算统一看下轮的年份。
  const normal = base - 1
  const earliest = normal - (idx >= 4 ? 3 : idx === 3 ? 1 : 0)
  const ahead = Math.max(0, normal - yearOf({ ...g, turn: g.turn + 1 }))
  const required = Math.ceil(target * (1 + Math.min(ahead, normal - earliest) * 0.22))
  return {
    target: required,
    normalTarget: target,
    normal,
    base,
    earliest,
    latest: idx === AGI_STAGE - 1 ? END_YEAR : base + 1,
    offset: idx * 3,
  }
}
export function researchEffort(g: Match, k: number) {
  return round(sum(g.industry.race[k]) / g.companies.length + (g.turn - g.industry.start) * 1.25)
}
export function influencers(g: Match, k: number) {
  return g.companies.map((c) => ({ c, value: g.industry.race[k][c.id] })).sort((a, b) => b.value - a.value)
}
export const standardFor = (g: Match, c: Company) =>
  g.industry.standards.find((s) => s.founder === c.standard)
export const members = (g: Match, s: Standard) => g.companies.filter((c) => c.standard === s.founder)
export function formatNetwork(g: Match, c: Company, lic: License) {
  const standard = standardFor(g, c)
  const legacy = g.industry.waves.filter((w) => w.standard?.family === lic && !w.standard.terms).length * 0.06
  if (!standard || standard.family !== lic) return legacy
  return legacy + 0.1 + Math.min(0.33, standard.strength * 0.0033)
}
export function financeOffer(g: Match, c: Company) {
  const market = phaseInfo(g),
    value = Math.round(31 + c.rep * 0.42 + c.best * 0.25 + c.models.length * 4 + c.financing * 6)
  const cash = Math.round(value * market.raise * fundingClimate(g).raise * (c.fundingBoost ? 1.2 : 1))
  const reason =
    c.financing >= 3
      ? '已完成 3 轮融资'
      : c.nextRaise > g.turn
        ? '冷静期还剩 ' + (c.nextRaise - g.turn) + ' 轮'
        : ''
  return {
    cash,
    share: market.share,
    reason: reason || (c.equity + market.share > 90 ? '创始团队需保留 10% 股权' : ''),
  }
}
export const pivotReady = (g: Match) => g.turn === g.industry.start
export const transitionalFree = (g: Match, a: Action) => a.kind === 'policy' && pivotReady(g)
export function copyIndustry(x: Industry): Industry {
  return {
    ...x,
    grid: x.grid.slice(),
    waves: x.waves.slice(),
    standards: x.standards.map((s) => ({ ...s })),
    race: x.race.map((a) => a.slice()),
    adoption: x.adoption.slice(),
    diagram: x.diagram.slice(),
  }
}
function log(g: Match, title: string, text: string, who = -1) {
  g.log.push({ title, text, who, turn: g.turn })
}
function announce(g: Match, text: string, kind: 'star' | 'info' | 'warn') {
  for (const r of g.reports) r.lines.push({ text, kind })
}
function settleStandards(g: Match, plans: Plan[]) {
  const w = g.industry
  for (const p of plans)
    for (const { action: a } of p.rows)
      if (a.kind === 'createStandard') {
        w.standards.push({
          name: a.name,
          family: a.family,
          founder: p.me.id,
          installed: 0,
          strength: 0,
          established: g.turn,
        })
        log(g, '提出标准', p.me.name + ' 推出 ' + a.name + ' · ' + FORMATS[a.family].name, p.me.id)
      }
  const v = sum(g.companies.flatMap((c) => c.sales.map((s) => s.units)))
  for (const s of w.standards) {
    const users = members(g, s)
    const volume = sum(
      users.flatMap((c) =>
        c.sales.map((x) => x.units * (c.models.find((m) => m.id === x.id)?.license === s.family ? 1 : 0.25))
      )
    )
    s.installed = round(s.installed * 0.62 + volume)
    const raw = v ? (volume / v) * 100 : 0
    s.strength = round(s.strength * 0.52 + raw * 0.48)
    const c = g.companies[s.founder],
      others = users.filter((x) => x.id !== s.founder).length
    if (c) {
      const bonus = others * (s.terms ? 0.38 : 0.75)
      if (s.family === 'open') c.eco = round(c.eco + bonus)
      if (s.family === 'private') c.market = round(c.market + bonus)
      if (s.strength >= 25) c.tech = round(c.tech + (s.terms ? 0.3 : 0.6))
    }
  }
}
function race(g: Match, plans: Plan[]) {
  if (era(g) >= AGI_STAGE || g.turn + 1 >= lengthOf(g)) return false
  const w = g.industry,
    { target, base, earliest, latest, offset } = frontGoal(g)
  const year = yearOf({ ...g, turn: g.turn + 1 })
  for (let k = 0; k < 3; k++) {
    const f = FRONTS[offset + k]
    for (const p of plans) {
      const c = p.me
      let points = 0
      for (const { action: a } of p.rows) {
        if (a.kind === 'research' && f.branches.includes(Number(a.tech[0]))) points += 4
        if (a.kind === 'launch' && f.sectors.includes(a.design.sector))
          points += a.design.license === f.license ? 6 : 4
        if (a.kind === 'sponsor' && a.index === k) points += 14
        if (a.kind === 'trial' && a.test === k) points += 18
        if (a.kind === 'audit' && f.branches.includes(4)) points += 3
      }
      points += Math.min(
        2,
        sum(c.sales.filter((s) => f.sectors.includes(s.sector)).map((s) => s.share)) * 0.025
      )
      if (standardFor(g, c)?.family === f.license) points += 1
      w.race[k][c.id] = round(w.race[k][c.id] + points)
    }
  }
  const random = rng(g.config.seed + '/front/' + offset)
  const k = maxBy(range(3), (i) => researchEffort(g, i) + random() * 0.001)!
  const progress = round(researchEffort(g, k) + 1.25)
  const final = era(g) === AGI_STAGE - 1
  if (year < earliest || (progress < target && (final || year < latest))) return false
  if (final && testsComplete(g) < TRIALS.length) return false
  const pioneer =
    progress < target || !w.race[k].some((v) => v > 0)
      ? -1
      : maxBy(g.companies, (c) => w.race[k][c.id] + random() * 0.001)!.id
  const f = FRONTS[offset + k]
  const standing = maxBy(w.standards, (s) => s.strength + random() * 0.001)
  const standard = standing && standing.strength >= 18 ? { ...standing } : undefined
  const who = pioneer < 0 ? '公共科研联盟' : g.companies[pioneer].name
  const timing =
    year === base
      ? '如期突破'
      : year < base
        ? '提前 ' + (base - year) + ' 年突破'
        : '比预期晚 ' + (year - base) + ' 年实现突破'
  const text =
    who +
    ' 推动「' +
    f.name +
    '」，' +
    timing +
    '。' +
    (final ? '三项公开试验全部通过，世界进入 AGI 时代。' : '')
  log(g, '时代变革', text, pioneer)
  announce(g, text, 'star')
  if (pioneer >= 0) {
    const c = g.companies[pioneer]
    c.tech = round(c.tech + 5)
    c.rep = clamp(c.rep + 3, 0, 100)
    g.reports[c.id].lines.push({ kind: 'good', text: '主导技术革命，技术 +5，声誉 +3。' })
  }
  const ids = standard ? members(g, standard).map((c) => c.id) : []
  if (standard) {
    const leader = g.companies[standard.founder]
    const retained = !!standard.terms
    leader.rep = clamp(leader.rep + (retained ? 1 : 3), 0, 100)
    const path = standard.family === 'open' ? 'eco' : standard.family === 'private' ? 'market' : 'tech'
    leader[path] = round(leader[path] + (retained ? 2 : 5))
    leader.civic = round(leader.civic + (retained ? 1 : 2))
    const line =
      leader.name +
      ' 的「' +
      standard.name +
      (retained ? '」延续为行业标准。' : '」成为行业标准。' + FORMATS[standard.family].legacy + '。') +
      '成员保留，影响力减半。'
    log(g, '标准确立', line, leader.id)
    announce(g, line, 'info')
  }
  w.waves.push({
    id: offset + k,
    turn: g.turn + 1,
    pioneer,
    progress,
    standard,
    share: standard?.strength || 0,
    members: ids,
  })
  w.race = w.race.map((row) => row.map(() => 0))
  w.start = g.turn + 1
  w.standards = standard
    ? [
        {
          ...standard,
          terms: (standard.terms ?? 0) + 1,
          strength: round(standard.strength * 0.5),
          installed: round(standard.installed * 0.5),
        },
      ]
    : []
  for (const c of g.companies) {
    if (c.standard !== standard?.founder) c.standard = -1
    c.science += pioneer === c.id ? 2 : 6
  }
  return true
}
function capital(g: Match, old: Match, plans: Plan[], breakthrough: boolean) {
  const w = g.industry,
    n = g.companies.length
  const actions = plans.flatMap((p) => p.rows.map((r) => r.action))
  const count = (kind: Action['kind']) => actions.filter((a) => a.kind === kind).length
  const major = sum(g.companies.map((c, i) => c.firsts - old.companies[i].firsts))
  const cuts = sum(g.companies.map((c, i) => c.cuts - old.companies[i].cuts))
  const volume = round(sum(g.companies.flatMap((c) => c.sales.map((s) => s.units))))
  const last = w.diagram.at(-1)?.volume || 0
  const demandTrend = last ? clamp((volume - last) / last, -0.55, 0.55) : 0.18
  const financing = count('finance')
  const investment = sum(g.reports.map((r) => Math.max(0, r.spend - r.discount) + r.bids))
  const expansion = (count('expand') + count('lab') + financing * 1.35) / n
  const launches = count('launch') / n
  const operation = sum(g.reports.map((r) => r.profit)) / n
  const shock = rng(g.config.seed + '/capital/' + g.turn)() * 13 - 6.5
  const climate = rng(g.config.seed + '/capitalCycle')() * 6 - 4.6
  const fund = fundingClimate(g),
    buffer = old.rule === 'buffer'
  const euphoria = w.phase === 'bubble' || w.phase === 'boom'
  let heat =
    w.heat * 0.93 +
    1.5 +
    launches * 4.8 +
    expansion * 6 +
    (major / n) * 1.45 +
    demandTrend * 12 +
    (breakthrough ? 10 : 0) +
    shock +
    climate
  let risk = w.risk * fund.decay + (w.phase === 'bubble' ? 9 : euphoria ? 4 : -3) + climate - demandTrend * 8
  risk += fund.stress * (expansion * 8 + (cuts / n) * 5 + Math.max(0, investment / n - operation) * 0.32)
  if (buffer) risk -= 12
  if (operation > 12) risk -= Math.min(6, operation / 7)
  if (w.phase === 'winter') {
    heat += 6
    risk -= 16
  }
  let phase: Cycle = w.phase
  const crash =
    euphoria && (risk >= 100 || (risk >= 90 && (demandTrend < -0.04 || cuts > 0 || operation < 4)))
  if (crash) {
    phase = 'winter'
    heat = 15
    risk = 18
  } else if (w.phase === 'winter') {
    if (w.age >= 2 && (heat > 41 || w.age >= 4)) phase = 'steady'
  } else if ((heat >= 78 && risk >= 48) || (w.phase === 'bubble' && risk >= 60)) phase = 'bubble'
  else if (heat >= 59) phase = 'boom'
  else if (heat < 26 && w.age >= 2) phase = 'winter'
  else phase = 'steady'
  const reason = crash
    ? '投资预期超过了实际订单，资金链收紧。'
    : breakthrough
      ? '新技术打开了增长预期。'
      : expansion >= 0.65
        ? '融资与扩建密集，资本加速涌入。'
        : cuts >= n * 0.5
          ? '多家公司降价，市场担心利润缩水。'
          : demandTrend < -0.08
            ? '订单回落，投资人重新估值。'
            : demandTrend > 0.1
              ? '用户增长支撑了信心。'
              : operation > 10
                ? '营业利润支撑了估值。'
                : '资本正在观察新模型的表现。'
  w.cause = reason + (buffer ? '稳定基金使风险降低了 12 点。' : '')
  w.age = phase === w.phase ? w.age + 1 : 0
  if (phase !== w.phase) {
    log(g, '资本周期', CYCLES[w.phase].name + ' → ' + CYCLES[phase].name + '。' + reason)
    announce(g, '资本市场进入' + CYCLES[phase].name + '。' + reason, phase === 'winter' ? 'warn' : 'info')
  }
  w.phase = phase
  w.heat = clamp(Math.round(heat), 0, 100)
  w.risk = clamp(Math.round(risk), 0, 100)
  w.diagram.push({ phase, heat: w.heat, risk: w.risk, volume, investment: round(investment), cuts })
  for (let i = 0; i < SECTORS.length; i++) {
    const filled =
      sum(g.companies.flatMap((c) => c.sales.filter((s) => s.sector === i).map((s) => s.share))) / 100
    w.adoption[i] = clamp(w.adoption[i] * 0.83 + 0.17 * (0.74 + filled * 0.49), 0.75, 1.24)
  }
}
export function advanceIndustry(g: Match, old: Match, plans: Plan[]) {
  settleStandards(g, plans)
  const transition = race(g, plans)
  capital(g, old, plans, transition)
  return transition
}
