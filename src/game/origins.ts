import type { Action, Company, Effect, Match, Origins, Quad, Style } from './types'
import { EARLY_YEARS } from './history'
import { maxBy, range, rng, round, shuffled, sum } from './math'

export const OPENING_ECO = 0.3
export const TRADITIONS: { name: string; point: string; bonus: string; effect: Effect; sector: number }[] = [
  {
    name: '基础研究',
    point: '每积累 1 点，开局科研 +1',
    bonus: '研究消耗 −6%',
    effect: { research: 0.06 },
    sector: 4,
  },
  { name: '计算工程', point: '每积累 1 点，开局资金 +1.5M', bonus: '常驻算力 +2', effect: { extraGpu: 2 }, sector: 0 },
  {
    name: '开放协作',
    point: '每积累 1 点，开局生态分 +' + OPENING_ECO,
    bonus: '开源吸引力 +10%',
    effect: { open: 0.1 },
    sector: 2,
  },
  {
    name: '可靠验证',
    point: '每积累 1 点，开局声誉 +0.6',
    bonus: '可靠性 +4，投标评分 +2',
    effect: { stat: [0, 0, 0, 0, 4], tender: 2 },
    sector: 3,
  },
]
type OriginCard = {
  title: string
  fact: string
  source: string
  context: string
  choices: [name: string, tradition: number, detail: string][]
}
export const ORIGINS: OriginCard[] = [
  {
    title: '一个夏天的研究计划',
    fact: '1956 年夏，研究者在达特茅斯学院讨论机器能否模拟人类智能。会议以人工智能命名。',
    source: 'https://ai.dartmouth.edu/our-story',
    context: '校园借给你们一间教室和少量机器时间。夏天结束时，你想留下什么？',
    choices: [
      ['研究符号推理', 0, '把解题步骤写成能被检验的规则。'],
      ['组装演示机', 1, '用有限的机时展示能运行的原型。'],
      ['邀请外校联研', 2, '共享笔记，让各地团队继续参加。'],
    ],
  },
  {
    title: '一份翻译账单',
    fact: '1966 年，美国自动语言处理咨询委员会（ALPAC）公布报告，审视机器翻译的质量、成本和研究方向。',
    source: 'https://nap.nationalacademies.org/resource/alpac_lm/ARC000005.pdf',
    context: '资助方要看到翻译项目的实际用途。只剩一次拨款申请机会。',
    choices: [
      ['建设平行语料库', 2, '联合院校对齐多种语言的译文。'],
      ['让译员盲评', 3, '测量可读性、错误及修订时间。'],
      ['回到句法研究', 0, '研究文法和歧义，不急着交付。'],
    ],
  },
  {
    title: '拨款削减的冬天',
    fact: '1973 年，英国科学研究委员会委托的莱特希尔报告批评人工智能在扩大问题规模时碰到的局限。',
    source: 'https://www.aiai.ed.ac.uk/events/lighthill1973/lighthill.pdf',
    context: '实验室的年度经费被削减一半。只能保住一组设备和它背后的团队。',
    choices: [
      ['收缩为工业项目', 1, '集中算力解决一种明确的检验任务。'],
      ['保留独立评测组', 3, '主动公布现有方法无法解决的问题。'],
      ['共同使用机房', 2, '和邻校共享剩余设备与维护人员。'],
    ],
  },
  {
    title: '误差向后传递',
    fact: '1986 年，Rumelhart、Hinton 和 Williams 的论文展示了如何用误差反向传播学习内部表征。',
    source: 'https://www.nature.com/articles/323533a0',
    context: '小规模实验已经跑通。下一学年要把有限的机器时间花在哪里？',
    choices: [
      ['分析隐藏层', 0, '研究网络学到了怎样的表征。'],
      ['优化矩阵运算', 1, '把重复计算交给专用电路。'],
      ['建立留出测试', 3, '检查模型在陌生样本上的可靠性。'],
    ],
  },
  {
    title: '棋盘上的机房',
    fact: '1997 年，IBM 的深蓝在标准比赛时限下战胜在任世界国际象棋冠军。',
    source: 'https://www.ibm.com/history/deep-blue',
    context: '公众想知道下一次演示会是什么。是造更强的机器，还是想办法让更多人参与？',
    choices: [
      ['研究通用搜索', 0, '寻找能够迁移到其他任务的策略。'],
      ['扩建并行系统', 1, '让更多处理器同时评估候选局面。'],
      ['开放比赛记录', 2, '发布棋谱、基准与复盘工具。'],
    ],
  },
  {
    title: '一百万张照片之后',
    fact: '2009 年，ImageNet 团队发表大规模分层图像数据库的研究，展示如何组织和标注大量图像。',
    source: 'https://image-net.org/static_files/papers/imagenet_cvpr09.pdf',
    context: '新的图像基准正在形成。实验室准备把数十年的积累交给一家初创公司。',
    choices: [
      ['审查标注偏差', 3, '保留分层抽样与多人复核流程。'],
      ['分享标注工具', 2, '把管理数据集的方法交给社区使用。'],
      ['实验深层网络', 0, '尝试从更多样本中学习视觉特征。'],
    ],
  },
]
export function startOrigins(n: number): Origins {
  return { records: [], points: range(n).map(() => [0, 0, 0, 0]), leaders: [], trend: -1 }
}
export function priority(g: Match) {
  return Math.floor(rng(g.config.seed + '/foundation/' + g.turn)() * 3)
}
export const originStep = (g: Match) => g.turn + EARLY_YEARS.length
export function tradition(g: Match, c: Company) {
  const theme = g.origins?.leaders[c.id]
  return theme !== undefined ? TRADITIONS[theme] : undefined
}
export function originOrder(g: Match, c: Company): Action {
  const f = ORIGINS[originStep(g)],
    past = g.origins!.points[c.id]
  const preferred: Record<Style, number> = { invent: 0, sell: 1, share: 2, guard: 3, adapt: -1 }
  const roll = rng(g.config.seed + '/founder/' + g.turn + '/' + c.id)
  const index = maxBy([0, 1, 2], (i) => {
    const theme = f.choices[i][1]
    const likely = g.origins!.points.filter(
      (points, j) => c.id !== j && points[theme] > 0 && Math.max(...points) === points[theme]
    ).length
    return (
      roll() * 2 +
      (preferred[c.style] === theme ? 1.6 : 0) +
      (priority(g) === i ? 0.95 : 0) +
      Math.min(0.8, past[theme] * 0.13) -
      likely * 0.31
    )
  })!
  return { kind: 'origin', index }
}
export function resolveOrigin(g: Match, orders: Action[][]): Match {
  const prev = g.origins!,
    step = originStep(g),
    event = ORIGINS[step]
  const picks = orders.map((list) => {
    const a = list?.[0]
    if (!Array.isArray(list) || list.length !== 1 || a?.kind !== 'origin' || ![0, 1, 2].includes(a.index))
      throw Error('每家实验室需选择一个研究计划')
    return a.index
  })
  const points = prev.points.map((p) => p.slice() as Quad)
  const gains = picks.map((p, index) => {
    const rivals = picks.filter((x) => x === p).length
    const value = 2 + (p === priority(g) ? 1 : 0) + (rivals === 1 ? 1 : rivals > picks.length / 2 ? -1 : 0)
    points[index][event.choices[p][1]] += value
    return value
  })
  const records = prev.records.concat({ picks, gains })
  const next = { ...g, turn: g.turn + 1, origins: { ...prev, points, records } }
  if (next.turn < 0) return next
  // 最高积累相同时，用最近的选择决胜。实验室传统决定永久能力，全行业另计一次市场转向。
  next.origins.leaders = points.map((p, j) => {
    const theme = records.map((row, i) => ORIGINS[i].choices[row.picks[j]][1]).reverse()
    return theme.find((k) => p[k] === Math.max(...p))!
  })
  next.origins.trend = maxBy(shuffled(range(4), rng(g.config.seed + '/discipline')), (i) =>
    sum(points.map((p) => p[i]))
  )!
  const boost = TRADITIONS[next.origins.trend].sector
  next.demandBase = g.demandBase.map((x, i) => (i === boost ? x * 1.12 : x))
  next.companies = g.companies.map((c, j) => {
    const [research, hardware, open, trust] = points[j]
    return {
      ...c,
      science: c.science + research,
      cash: round(c.cash + hardware * 1.5),
      eco: round(c.eco + open * OPENING_ECO),
      rep: round(c.rep + trust * 0.6),
    }
  })
  return next
}
