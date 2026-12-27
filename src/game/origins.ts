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
    fact: '1956 年夏，学者们在达特茅斯学院讨论如何用机器模拟人类智能。“人工智能”由此成为一个研究领域的名称。',
    source: 'https://ai.dartmouth.edu/our-story',
    context: '学院安排了教室，可用的上机时间却不多。暑假结束前，你们打算完成哪项工作？',
    choices: [
      ['研究符号推理', 0, '把解题步骤写成可验证的规则。'],
      ['组装演示机', 1, '用有限的上机时间做出能现场演示的原型机。'],
      ['跨校联合研究', 2, '公开研究笔记，邀请其他学校的同行一起验证。'],
    ],
  },
  {
    title: '机器翻译的账单',
    fact: '1966 年，美国自动语言处理咨询委员会（ALPAC）发布报告，质疑机器翻译能否节省时间和费用。此后，相关研究经费缩减。',
    source: 'https://nap.nationalacademies.org/resource/alpac_lm/ARC000005.pdf',
    context: '实验室只剩最后一次申请拨款的机会。资助方想知道，机器翻译究竟能帮译员做什么？',
    choices: [
      ['建设平行语料库', 2, '和其他院校合作，把原文和各语种的译文逐句对齐。'],
      ['组织译员盲评', 3, '请译员在不知道译文来源的情况下评判质量，记录修改用时。'],
      ['回归句法研究', 0, '研究同一句话为什么会有几种不同的解读。'],
    ],
  },
  {
    title: '经费寒冬',
    fact: '1973 年，英国科学研究委员会发布莱特希尔报告，指出当时的人工智能方法很难解决大规模的实际问题。',
    source: 'https://www.aiai.ed.ac.uk/events/lighthill1973/lighthill.pdf',
    context: '实验室今年的经费减半，只够维持一个研究组。你打算保留哪项工作？',
    choices: [
      ['转向工业项目', 1, '集中使用现有设备，帮工厂检测产品缺陷。'],
      ['保留独立评测组', 3, '公布测试结果，说明现有方法在哪些情况下会失效。'],
      ['共用机房', 2, '与邻校共用设备，双方轮流维护。'],
    ],
  },
  {
    title: '误差反向传播',
    fact: '1986 年，Rumelhart、Hinton 与 Williams 发表论文，证明用误差反向传播训练多层网络，能够自动学出内部表征。',
    source: 'https://www.nature.com/articles/323533a0',
    context: '小规模实验已经成功。下学年的上机时间有限，你想优先做哪项研究？',
    choices: [
      ['分析隐藏层', 0, '分析网络在不同层学到了哪些特征。'],
      ['优化矩阵运算', 1, '把重复计算交给专用电路。'],
      ['设立独立测试集', 3, '用没有参与训练的样本检验模型的泛化能力。'],
    ],
  },
  {
    title: '深蓝战胜棋王',
    fact: '1997 年，IBM 的“深蓝”在标准赛制下击败了国际象棋世界冠军卡斯帕罗夫。',
    source: 'https://www.ibm.com/history/deep-blue',
    context: '比赛结束后，研究人员提出了不同的后续计划。你想改进搜索算法、升级硬件，还是公开棋谱供同行研究？',
    choices: [
      ['研究通用搜索', 0, '试试下棋时用的搜索方法能否解决其他问题。'],
      ['扩建并行系统', 1, '用多个处理器同时评估不同走法下的局面。'],
      ['开放比赛记录', 2, '公开棋谱、测试基准和复盘工具，供同行研究。'],
    ],
  },
  {
    title: '大规模图像数据集',
    fact: '2009 年，ImageNet 团队公布了按类别分层整理的大规模图像数据库，研究人员可以用这些标注图像训练和评测模型。',
    source: 'https://image-net.org/static_files/papers/imagenet_cvpr09.pdf',
    context: '实验室准备把多年的研究成果交给一家初创公司。临交接前，你想再做哪项工作？',
    choices: [
      ['审查标注偏差', 3, '从各类图像中抽取样本，安排多人复核标注。'],
      ['开放标注工具', 2, '向社区开放整理图像和管理标注的工具。'],
      ['训练深层网络', 0, '用标注图像训练网络，让它自己学会提取视觉特征。'],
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
