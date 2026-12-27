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
    title: '达特茅斯之夏',
    fact: '1956 年夏，一批学者齐聚达特茅斯学院，探讨机器能否模拟人类智能，“人工智能”一词由此确立。',
    source: 'https://ai.dartmouth.edu/our-story',
    context: '学院批了一间教室和有限机时。这个夏天结束前，你想留下什么？',
    choices: [
      ['研究符号推理', 0, '把解题步骤写成可验证的规则。'],
      ['组装演示机', 1, '趁着有限机时，做出能跑通的原型。'],
      ['跨校联合研究', 2, '公开研究笔记，让各地团队一同推进。'],
    ],
  },
  {
    title: '机器翻译的账单',
    fact: '1966 年，美国自动语言处理咨询委员会（ALPAC）发布报告，质疑机器翻译的成效与开销，相关经费随之收紧。',
    source: 'https://nap.nationalacademies.org/resource/alpac_lm/ARC000005.pdf',
    context: '资助方要求拿出实效，实验室只剩最后一次申请拨款的机会。',
    choices: [
      ['建设平行语料库', 2, '联合院校对齐多种语言的译文。'],
      ['组织译员盲评', 3, '核查译文的可读性、错漏与修订耗时。'],
      ['回归句法研究', 0, '深耕文法与语义歧义，不急于交付。'],
    ],
  },
  {
    title: '经费寒冬',
    fact: '1973 年，英国科学研究委员会发布莱特希尔报告，直指当时的人工智能难以应对大规模现实问题。',
    source: 'https://www.aiai.ed.ac.uk/events/lighthill1973/lighthill.pdf',
    context: '实验室年度经费被砍掉一半，只能保住一套设备和对应团队。',
    choices: [
      ['转向工业项目', 1, '集中算力攻克一项具体的检测任务。'],
      ['保留独立评测组', 3, '如实公开现有方法的局限与短板。'],
      ['共用机房', 2, '与邻校共用剩余设备，分摊运维人力。'],
    ],
  },
  {
    title: '误差反向传播',
    fact: '1986 年，Rumelhart、Hinton 与 Williams 发表论文，证明用误差反向传播训练多层网络，能够自动学出内部表征。',
    source: 'https://www.nature.com/articles/323533a0',
    context: '小规模实验已经跑通，下一学年该把有限的机时投向哪里？',
    choices: [
      ['分析隐藏层', 0, '探究网络在隐藏层学到了怎样的表征。'],
      ['优化矩阵运算', 1, '把重复计算交给专用电路。'],
      ['设立独立测试集', 3, '检验模型在未见过样本上的可靠性。'],
    ],
  },
  {
    title: '深蓝战胜棋王',
    fact: '1997 年，IBM 的“深蓝”在标准赛制下击败卫冕国际象棋世界冠军卡斯帕罗夫。',
    source: 'https://www.ibm.com/history/deep-blue',
    context: '公众都在期待下一次重磅演示。继续造更强的专用机器，还是想办法让更多人参与进来？',
    choices: [
      ['研究通用搜索', 0, '寻找能够迁移到其他任务的策略。'],
      ['扩建并行系统', 1, '让更多处理器同时评估候选局面。'],
      ['开放比赛记录', 2, '发布棋谱、基准与复盘工具。'],
    ],
  },
  {
    title: '大规模图像数据集',
    fact: '2009 年，ImageNet 团队公开大规模分层图像数据库，为计算机视觉带来海量标注样本。',
    source: 'https://image-net.org/static_files/papers/imagenet_cvpr09.pdf',
    context: '新的图像基准正在成形，实验室准备把几十年的积累交给一家初创公司。',
    choices: [
      ['审查标注偏差', 3, '保留分层抽样与多人复核流程。'],
      ['开放标注工具', 2, '把数据集管理工具交给社区使用。'],
      ['训练深层网络', 0, '尝试从海量样本中学习视觉特征。'],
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
