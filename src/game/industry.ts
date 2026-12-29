import { term } from '../text/terms'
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
    tail: '工厂开始用摄像头筛查次品，工作室用图像识别整理素材。',
  },
  {
    name: '神经语言',
    era: '语义网络',
    branches: [1, 4],
    sectors: [1, 3],
    license: 'api',
    impact: '新模型语言 +4',
    perk: { stat: [0, 4, 0, 0, 0] },
    tail: '办公软件开始接受文字指令。用户写下要做的事，就能调用原先分散在各级菜单里的功能。',
  },
  {
    name: '强化决策',
    era: '博弈智能',
    branches: [2, 3],
    sectors: [4, 0],
    license: 'open',
    impact: '每轮科研 +1',
    perk: { lab: 1 },
    tail: '研究人员把对弈时用的决策算法用于生产排程，比较不同工序安排的耗时。',
  },
  {
    name: '注意力架构',
    era: '预训练浪潮',
    branches: [1, 2],
    sectors: [1, 4],
    license: 'api',
    impact: '全行业训练成本 −6%',
    perk: { train: 0.06 },
    tail: '翻译、检索和问答团队开始共用同一个预训练模型，再分别用各自的数据微调。',
  },
  {
    name: '端侧智能',
    era: '边缘计算',
    branches: [3, 0],
    sectors: [0, 1],
    license: 'private',
    impact: '服务成本 −10%',
    perk: { serve: 0.1 },
    tail: '越来越多的手机能在本地运行模型。设备厂商开始比较同一项任务的耗时和耗电量。',
  },
  {
    name: '可靠数据网络',
    era: '可靠计算',
    branches: [4, 1],
    sectors: [3, 4],
    license: 'open',
    impact: '新模型可靠性 +5',
    perk: { stat: [0, 0, 0, 0, 5] },
    tail: '多家公司开始共用一套评测标准。采购方可以对照测试记录，核实厂商公布的成绩。',
  },
  {
    name: '跨模态生成',
    era: '多模态融合',
    branches: [0, 1],
    sectors: [2, 1],
    license: 'api',
    impact: '新模型视觉、语言各 +3',
    perk: { stat: [3, 3, 0, 0, 0] },
    tail: '创作者写好脚本，就能在同一套工具里生成画面、配音，再按文字说明修改。',
  },
  {
    name: '共享基础模型',
    era: '开放基础模型',
    branches: [3, 1],
    sectors: [4, 2],
    license: 'open',
    impact: '开源吸引力 +14%',
    perk: { open: 0.14 },
    tail: '创业团队从模型仓库下载开放权重，用自己的数据训练新版本，省去了从头预训练的开销。',
  },
  {
    name: '企业知识库',
    era: '行业智能',
    branches: [4, 2],
    sectors: [3, 0],
    license: 'private',
    impact: '私有部署收入 +9%',
    perk: { license: 0.09 },
    tail: '员工可以在公司内网上向助手提问，查找内部文件、核对合同条款或起草报告。',
  },
  {
    name: '深度推理',
    era: '推理竞赛',
    branches: [2, 4],
    sectors: [4, 3],
    license: 'api',
    impact: '新模型推理 +6',
    perk: { stat: [0, 0, 6, 0, 0] },
    tail: '研究人员愿意多等几分钟，让模型试算几种解法，再核对结果。',
  },
  {
    name: '普惠小模型',
    era: '普惠智能',
    branches: [3, 2],
    sectors: [1, 4],
    license: 'open',
    impact: '新模型效率 +6，常驻算力 +2',
    perk: { extraGpu: 2, stat: [0, 0, 0, 6, 0] },
    tail: '普通电脑也能运行小模型。小团队可以先在本地试验，确定方案后再租用算力。',
  },
  {
    name: '具身感知',
    era: '具身智能',
    branches: [0, 4],
    sectors: [0, 2],
    license: 'private',
    impact: '新模型视觉、可靠性各 +4',
    perk: { stat: [4, 0, 0, 0, 4] },
    tail: '工厂把视觉识别接入机械臂控制系统。零件位置稍有变化，机械臂也能调整抓取角度。',
  },
  {
    name: '桌面智能体',
    era: '工作流革命',
    branches: [1, 2],
    sectors: [3, 1],
    license: 'api',
    impact: '语言 +4，推理 +4',
    perk: { stat: [0, 4, 4, 0, 0] },
    tail: '用户给出一条指令，桌面智能体就能从邮件中提取数据，填入表格并生成报告。',
  },
  {
    name: '本地机器人',
    era: '机器协作',
    branches: [0, 3],
    sectors: [0, 4],
    license: 'private',
    impact: '效率 +5，服务成本 −8%',
    perk: { stat: [0, 0, 0, 5, 0], serve: 0.08 },
    tail: '码头的搬运机器人在本地识别障碍、调整路线，减少了等待远程指令的时间。',
  },
  {
    name: '开放工具协议',
    era: '互联智能体',
    branches: [4, 1],
    sectors: [2, 4],
    license: 'open',
    impact: '开源吸引力 +10%，科研 +2',
    perk: { open: 0.1, lab: 2 },
    tail: '不同厂商采用统一的工具接口后，用户可以让一家公司的助手调用另一家公司的服务。',
  },
  {
    name: '自主实验室',
    era: '自动科研',
    branches: [2, 3],
    sectors: [4, 0],
    license: 'api',
    impact: '科研 +3，推理 +4',
    perk: { lab: 3, stat: [0, 0, 4, 0, 0] },
    tail: '研究人员设定实验条件后，系统能连夜安排多组实验，控制仪器并记录结果。',
  },
  {
    name: '现实模拟器',
    era: '世界模型',
    branches: [0, 2],
    sectors: [0, 2],
    license: 'open',
    impact: '视觉 +6，推理 +3',
    perk: { stat: [6, 0, 3, 0, 0] },
    tail: '工程师先在模拟环境中测试方案，找出可能出错的步骤，再到现场试验。',
  },
  {
    name: '责任验证网络',
    era: '可靠自治',
    branches: [4, 1],
    sectors: [3, 1],
    license: 'private',
    impact: '可靠性 +7，投标评分 +2',
    perk: { stat: [0, 0, 0, 0, 7], tender: 2 },
    tail: '审查人员可以沿着操作记录，查清系统在每一步用了哪些数据、做了什么决定。',
  },
  {
    name: '跨域认知',
    era: 'AGI · 融合',
    branches: [0, 1],
    sectors: [2, 3],
    license: 'api',
    impact: '全能力 +4',
    perk: { stat: [4, 4, 4, 4, 4] },
    tail: '同一套系统能读懂工程图纸、核算材料成本，还能根据预算调整设计方案。',
  },
  {
    name: '自主发现',
    era: 'AGI · 探索',
    branches: [2, 3],
    sectors: [0, 4],
    license: 'private',
    impact: '推理 +8，常驻算力 +6',
    perk: { stat: [0, 0, 8, 0, 0], extraGpu: 6 },
    tail: '通用智能系统能自行设计实验、操作仪器并复核数据。研究人员可以按实验记录逐项核查。',
  },
  {
    name: '分布式共智',
    era: 'AGI · 协作',
    branches: [1, 4],
    sectors: [1, 4],
    license: 'open',
    impact: '可靠性 +7，开源吸引力 +15%',
    perk: { stat: [0, 0, 0, 0, 7], open: 0.15 },
    tail: '多个智能体分头检索文献、计算和验证结果。遇到结论不一致的地方，它们会重新核对原始数据。',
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
    desc: '订单减少，芯片滞销，融资条件收紧。可以缩减产能，也可以趁低价购入算力。',
  },
  steady: {
    name: '平稳复苏',
    color: '#71d9bf',
    demand: 1,
    cost: 1,
    grant: 0,
    raise: 1,
    share: 12,
    desc: '订单逐渐恢复。生产效率提高、用户增加，都有助于吸引下一轮投资。',
  },
  boom: {
    name: '资本繁荣',
    color: '#f6c36e',
    demand: 1.16,
    cost: 1.13,
    grant: 1,
    raise: 1.28,
    share: 10,
    desc: '投资增加，订单增多，硬件价格也在上涨。扩建前先算好成本。',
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
    desc: '成员的商业 API 更容易吸引客户。除发起公司外，每家成员公司每轮向发起公司支付 1M。',
    legacy: '商业 API 吸引力 +6%',
  },
  open: {
    name: '权重格式',
    desc: '成员的开源服务更容易吸引用户，每家成员公司每轮多得 1 点科研。其他成员越多，发起公司每轮获得的生态分越多。',
    legacy: '开源吸引力 +6%',
  },
  private: {
    name: '部署规范',
    desc: '成员的私有部署产品更受客户欢迎，投标评分提高 3 分。其他成员越多，发起公司每轮获得的商业分越多。',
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
      ? '投资人仍在观望，订单减少，硬件价格下跌。'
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
  log(g, term('eraShift'), text, pioneer)
  announce(g, text, 'star')
  if (pioneer >= 0) {
    const c = g.companies[pioneer]
    c.tech = round(c.tech + 5)
    c.rep = clamp(c.rep + 3, 0, 100)
    g.reports[c.id].lines.push({ kind: 'good', text: `你主导了本次${term('eraShift')}，获得 5 点技术分和 3 点声誉。` })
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
      '现有成员继续沿用该标准，标准的影响力减半。'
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
