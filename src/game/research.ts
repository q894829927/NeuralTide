import type { Company, Effect, Match, Tech, Five } from './types'
import { friends } from './relations'
import { FRONTS } from './industry'
import { STATS } from './catalog'
import { rng, shuffled } from './math'
// 分支与阶数共同构成稳定的依赖槽位，替代节点仍可接入同一后续技术。
type Entry = [
  name: string,
  explanation: string,
  year: number,
  stats: Five,
  boost: string,
  perk?: Effect,
  unlock?: string,
]
const tree: Entry[][] = [
  [
    [
      '卷积网络',
      '逐层提取图像中的边缘、纹理和形状，识别零件表面的裂纹等缺陷。',
      2012,
      [9, 0, 0, 1, 0],
      'industry',
      {},
      '卷积网络',
    ],
    [
      '生成对抗网络',
      '生成器负责生成图像，判别器负责辨别真伪。两者交替训练，图像逐渐逼真。',
      2014,
      [7, 2, 0, 0, 0],
      'creative',
      {},
      '生成对抗网络',
    ],
    ['残差网络', '残差连接能跳过中间几层，直接传递输入信息，让深层网络更容易训练。', 2015, [8, 0, 1, 3, 0], 'scale'],
    [
      '特征金字塔',
      '结合不同尺度的图像特征，同时识别画面里的大卡车和小路牌。',
      2017,
      [6, 1, 1, 3, 1],
      'industry',
    ],
    [
      '扩散模型',
      '从随机噪声开始，逐步去噪，生成清晰的图像。',
      2020,
      [9, 2, 0, 0, 0],
      'creative',
      {},
      '扩散模型',
    ],
    [
      '图文对齐',
      '用成对的图像和文字训练模型，让它判断哪段描述与图片最相符。',
      2021,
      [7, 7, 0, 0, 1],
      'language',
      {},
      '多模态融合',
    ],
    [
      '视频时序建模',
      '分析连续几帧画面中物体的变化，识别动作及其先后顺序。',
      2024,
      [10, 2, 3, 0, 0],
      'record',
      { sales: 0.04 },
    ],
  ],
  [
    [
      '序列编码',
      '按顺序处理词语，区分“我帮你”和“你帮我”的含义。',
      2012,
      [0, 9, 1, 0, 0],
      'language',
      {},
      '循环神经网络',
    ],
    [
      '词向量',
      '用一组数字表示一个词。用法相近的词，如“轿车”和“汽车”，词向量通常也相近。',
      2013,
      [0, 6, 2, 2, 0],
      'language',
    ],
    ['注意力机制', '根据当前任务，给输入中更相关的部分分配更高的权重。', 2015, [1, 7, 3, 0, 0], 'multi'],
    [
      'Transformer',
      '用自注意力机制分析词语间的关系，识别相隔很远的词如何互相呼应。',
      2017,
      [0, 9, 2, 2, 0],
      'scale',
      {},
      'Transformer',
    ],
    ['双向预训练', '遮住句子中的部分词语，训练模型根据前后文补全。', 2018, [0, 7, 1, 1, 4], 'enterprise'],
    [
      '上下文学习',
      '在提示词里给出几个示例，模型就能照着完成类似任务，无需重新训练。',
      2020,
      [1, 7, 4, 1, 0],
      'tender',
      {},
      '少样本学习',
    ],
    [
      '长上下文',
      '让模型一次处理更多文字，便于核对长篇合同或查阅整本手册。',
      2023,
      [1, 9, 4, 2, 0],
      'record',
      { train: 0.05 },
    ],
  ],
  [
    ['树搜索', '像下棋一样往后多看几步，比较不同选择的结果。', 2012, [0, 0, 9, 0, 1], 'logic'],
    ['深度强化学习', '用神经网络学习行动策略，根据每次尝试得到的奖励改进决策。', 2013, [2, 0, 7, 0, 1], 'study'],
    [
      '自我对弈',
      '让模型与自己的不同版本对弈，根据胜负调整策略。',
      2016,
      [0, 0, 9, 1, 1],
      'logic',
      {},
      '策略网络',
    ],
    ['多智能体协作', '让多个模型共享线索，分工完成同一项任务。', 2018, [0, 2, 7, 0, 2], 'team', { lab: 1 }],
    ['程序合成', '根据几组输入和输出示例，自动写出能完成同类任务的程序。', 2020, [0, 3, 8, 1, 1], 'logic'],
    ['分步推理', '把复杂问题拆成小步骤，逐步得出答案。', 2022, [0, 2, 9, 0, 2], 'multi', {}, '分步推理'],
    [
      '测试时计算',
      '解题时投入更多算力，比较几种解法，再选出答案。',
      2024,
      [0, 2, 12, 0, 2],
      'record',
      {},
      '深度推理',
    ],
  ],
  [
    ['并行训练', '把训练任务分给多台机器并行处理，缩短训练时间。', 2012, [0, 0, 0, 6, 0], 'gpu', { extraGpu: 2 }],
    [
      '参数服务器',
      '各台机器分别训练。参数服务器汇总它们的更新，再分发最新参数。',
      2014,
      [1, 0, 0, 6, 0],
      'scale',
      { train: 0.08 },
    ],
    [
      '知识蒸馏',
      '用大模型的输出指导小模型训练，减少处理同类任务所需的算力。',
      2015,
      [0, 0, 1, 7, 0],
      'open',
      { serve: 0.06 },
      '知识蒸馏',
    ],
    [
      '混合精度',
      '按需选用不同的计算精度，在加快训练的同时减少精度损失。',
      2017,
      [0, 1, 0, 7, 0],
      'gpu',
      { train: 0.08 },
    ],
    [
      '模型量化',
      '用更少的位数存储模型参数，降低内存需求，方便在手机上运行。',
      2019,
      [0, 0, 1, 7, 1],
      'industry',
      { serve: 0.1 },
      '端侧网络',
    ],
    [
      '混合专家',
      '根据输入内容，只调用部分专家模块，减少每次推理的计算量。',
      2021,
      [1, 1, 1, 7, 0],
      'scale',
      { extraGpu: 3 },
      '混合专家',
    ],
    [
      '键值缓存',
      '缓存前文的键和值，生成后续内容时就不必重复计算。',
      2023,
      [0, 0, 1, 9, 1],
      'tender',
      { serve: 0.12 },
    ],
  ],
  [
    [
      '数据审核',
      '训练前检查数据，剔除不实内容，纠正错字和标注错误。',
      2012,
      [0, 1, 0, 0, 8],
      'enterprise',
      { tender: 2 },
    ],
    ['异常检测', '找出偏离正常规律的数据，例如设备故障前突然升高的温度。', 2014, [2, 0, 0, 0, 7], 'industry'],
    [
      '联邦学习',
      '各方只共享模型更新，训练所用的原始数据留在本地。',
      2016,
      [0, 1, 1, 0, 7],
      'team',
      { license: 0.06 },
    ],
    ['可解释性', '分析模型作出判断的依据，例如哪些图像特征影响了分类结果。', 2017, [0, 0, 3, 0, 7], 'logic', { tender: 3 }],
    [
      '检索增强',
      '先从资料库里找相关内容，再据此回答问题。',
      2020,
      [0, 3, 2, 0, 7],
      'enterprise',
      {},
      '检索增强',
    ],
    [
      '偏好学习',
      '请人比较多个回答的优劣，再用比较结果训练模型。',
      2022,
      [0, 2, 2, 0, 8],
      'open',
      {},
      '偏好对齐',
    ],
    ['自动评测', '用统一的测试题自动评分，尽早发现新版本在哪些任务上退步了。', 2024, [1, 1, 3, 1, 9], 'record', { lab: 1 }],
  ],
]
const frontier: Entry[][] = [
  [
    [
      '空间记忆',
      '记住物体的位置和房间布局，换个角度也能找到目标。',
      2026,
      [6, 1, 3, 1, 1],
      'multi',
      {},
      '空间网络',
    ],
    [
      '世界模型',
      '预测一个动作会怎样改变周围环境，比如推门后会看到什么。',
      2029,
      [8, 0, 4, 0, 2],
      'industry',
    ],
    [
      '领域自适应',
      '让模型适应新的使用环境，例如用白天的图像训练后，在夜间也能认出车辆。',
      2031,
      [8, 5, 4, 1, 2],
      'record',
      {},
      '跨域融合',
    ],
  ],
  [
    [
      '长期记忆',
      '保存早先对话中的约定，后续对话需要时再调取。',
      2026,
      [0, 6, 3, 2, 2],
      'language',
      { serve: 0.05 },
    ],
    ['交互学习', '根据用户的纠正改进后续回答。', 2028, [2, 6, 3, 1, 2], 'multi', {}, '持续学习'],
    [
      '概念抽象',
      '从不同例子中找出相同的规律，用来理解新问题。',
      2031,
      [3, 9, 5, 1, 2],
      'record',
      {},
      '跨域融合',
    ],
  ],
  [
    [
      '长程规划',
      '把复杂任务分成几个阶段，确定哪些步骤必须先完成。',
      2026,
      [0, 2, 7, 1, 2],
      'logic',
      {},
      '规划智能体',
    ],
    ['因果推断', '排除其他因素的干扰，估计改变某个条件会对结果产生多大影响。', 2029, [2, 2, 8, 1, 2], 'team'],
    [
      '自主验证',
      '让模型自行检验答案，发现错误后重新求解。',
      2031,
      [1, 4, 9, 2, 4],
      'record',
      {},
      '跨域融合',
    ],
  ],
  [
    ['动态算力预算', '简单问题少用算力，难题多算几步。', 2026, [0, 1, 2, 6, 0], 'gpu', { extraGpu: 5 }],
    [
      '异构调度',
      '根据任务特点选择合适的处理器，缩短等待时间。',
      2028,
      [1, 2, 1, 7, 1],
      'scale',
      { train: 0.1 },
      '弹性计算',
    ],
    [
      '分布式记忆',
      '把记录分散存储在多台机器上，需要时并行检索。',
      2031,
      [3, 3, 2, 7, 3],
      'tender',
      { extraGpu: 4 },
      '跨域融合',
    ],
  ],
  [
    [
      '行为审计',
      '记录模型执行的操作，方便事后查明问题出在哪一步。',
      2026,
      [0, 2, 2, 1, 6],
      'audit',
      { tender: 3 },
    ],
    ['多方复核', '让不同团队或模型分别检查同一个答案。', 2028, [1, 2, 2, 1, 8], 'team', {}, '交叉验证'],
    [
      '跨领域验证',
      '模型用于新行业前，重新检验原有方法在新环境中的可靠性。',
      2031,
      [2, 3, 4, 2, 8],
      'audit',
      { license: 0.06 },
      '跨域融合',
    ],
  ],
]
tree.forEach((row, i) => row.push(...frontier[i]))
const variants: Record<string, Entry> = {
  '0.8': [
    '实体交互',
    '让机器根据看到的环境调整动作，学会拿取和移动物品。',
    2028,
    [6, 1, 3, 4, 1],
    'gpu',
    { train: 0.05 },
  ],
  '1.7': [
    '检索记忆',
    '从历史记录中检索与当前问题相关的内容，减少重复处理。',
    2027,
    [2, 7, 0, 5, 0],
    'open',
    { serve: 0.07 },
  ],
  '2.8': [
    '实验编排',
    '让模型安排实验顺序，根据上一次的结果决定接下来测什么。',
    2028,
    [1, 2, 6, 3, 2],
    'study',
    { lab: 2 },
  ],
  '3.7': [
    '缓存压缩',
    '优先保留常用的计算结果，减少缓存占用。',
    2026,
    [0, 1, 3, 6, 0],
    'language',
    { serve: 0.13 },
  ],
  '4.7': [
    '责任归因',
    '核对各方的操作记录，查明错误最早出现在哪个环节。',
    2027,
    [0, 2, 4, 0, 7],
    'tender',
    { license: 0.05 },
  ],
  '0.2': [
    '空洞卷积',
    '在卷积核的采样点之间留出间隔，不增加参数就能看到更大范围的图像。',
    2015,
    [7, 0, 0, 5, 0],
    'gpu',
    { serve: 0.05 },
  ],
  '0.6': [
    '三维场景生成',
    '根据照片或文字生成三维场景，支持从不同角度观察。',
    2024,
    [8, 0, 3, 2, 0],
    'multi',
    { train: 0.08 },
  ],
  '1.1': [
    '子词切分',
    '把陌生词拆成常见的小片段，比如把 unhappy 拆成 un 和 happy。',
    2013,
    [0, 5, 0, 5, 0],
    'study',
  ],
  '1.4': [
    '跨语言迁移',
    '把模型在一种语言上学到的知识用于处理另一种语言。',
    2019,
    [1, 6, 2, 1, 2],
    'multi',
    { sales: 0.04 },
  ],
  '2.1': ['策略梯度', '根据奖励调整策略，让模型以后更可能选择回报较高的动作。', 2013, [0, 1, 7, 2, 0], 'logic'],
  '2.4': [
    '神经符号推理',
    '结合神经网络学到的特征和明确的逻辑规则进行推理。',
    2020,
    [0, 1, 7, 1, 4],
    'enterprise',
  ],
  '3.1': [
    '异步训练',
    '每台机器完成一批训练就提交参数更新，无需等待其他机器。',
    2014,
    [0, 0, 1, 5, 0],
    'team',
    { extraGpu: 2 },
  ],
  '3.3': [
    '算子融合',
    '把相邻的运算合并执行，减少中间结果的读写次数。',
    2017,
    [0, 0, 0, 8, 0],
    'industry',
    { serve: 0.09 },
  ],
  '4.1': [
    '数据溯源',
    '记录训练数据的来源，发现错误后可以追溯到原始资料。',
    2014,
    [0, 1, 0, 0, 7],
    'open',
    { tender: 2 },
  ],
  '4.3': [
    '模型校准',
    '调整模型的置信度。比如，在标为“九成把握”的预测中，实际答对的也应占九成。',
    2017,
    [1, 0, 1, 0, 8],
    'language',
    { license: 0.06 },
  ],
}
const bonusText: Record<string, (v: number) => string> = {
  extraGpu: (v) => '常驻算力 +' + v,
  lab: (v) => '每轮科研 +' + v,
  serve: (v) => '服务成本 −' + Math.round(v * 100) + '%',
  train: (v) => '训练成本 −' + Math.round(v * 100) + '%',
  license: (v) => '私有部署收入 +' + Math.round(v * 100) + '%',
  tender: (v) => '投标评分 +' + v,
  sales: (v) => '市场吸引力 +' + Math.round(v * 100) + '%',
}
// 复合技术在本领域基础上补充相邻研究。按槽位判断，备选技术可以承担相同前置。
const related: Record<string, string> = {
  '0.5': '1.0',
  '0.8': '2.0',
  '1.6': '1.3',
  '1.9': '2.1',
  '2.5': '1.0',
  '2.7': '1.0',
  '3.9': '1.2',
  '4.4': '1.2',
  '4.9': '2.0',
}
function makeTech(id: string, [name, explanation, year, stat, boost, perk = {}, unlock]: Entry): Tech {
  const [branch, level] = id.split('.').map(Number)
  const detail = [
    ...stat.map((x, i) => x && STATS[i] + ' +' + x),
    ...Object.entries(perk).map(([k, v]) => bonusText[k](v as number)),
    unlock && '解锁 ' + unlock,
  ]
    .filter(Boolean)
    .join(' · ')
  return {
    id,
    branch,
    level,
    name,
    explanation,
    year,
    cost: [10, 14, 18, 23, 29, 35, 42, 45, 49, 54][level],
    requires: level ? [branch + '.' + (level - 1), related[branch + '.' + level]].filter(Boolean) : [],
    effect: { stat, ...perk },
    detail,
    boost,
    option: id.split('.').length === 3,
  }
}
export const TECH: Record<string, Tech> = {}
tree.forEach((line, i) =>
  line.forEach((entry, j) => {
    const slot = i + '.' + j
    TECH[slot] = makeTech(slot, entry)
    if (variants[slot]) TECH[slot + '.1'] = makeTech(slot + '.1', variants[slot])
  })
)
export function paths(seed: string) {
  const random = rng(seed + '/research')
  const alt = new Set(shuffled(Object.keys(variants), random).slice(0, 8))
  const available = tree.flatMap((line, i) =>
    line.map((_, j) => {
      const k = i + '.' + j
      return alt.has(k) ? k + '.1' : k
    })
  )
  return { available, insights: shuffled(available, random).slice(0, 12) }
}
export const slotId = (id: string) => id.split('.').slice(0, 2).join('.')
export function knows(c: Company, key: string) {
  return c.techs.includes(key) || c.techs.includes(key + '.1')
}
export const BOOST: Record<string, [string, (c: Company) => boolean]> = {
  audit: ['获得 1 次可靠性认证', (c) => c.audits >= 1],
  industry: ['在售工业模型', (c) => c.models.some((m) => m.sector === 0)],
  language: ['在售搜索模型', (c) => c.models.some((m) => m.sector === 1)],
  creative: ['在售创作模型', (c) => c.models.some((m) => m.sector === 2)],
  enterprise: ['在售企业模型', (c) => c.models.some((m) => m.sector === 3)],
  logic: ['在售科研模型', (c) => c.models.some((m) => m.sector === 4)],
  gpu: ['扩建一次集群', (c) => c.cluster >= 1],
  team: ['聘有在职专家', (c) => c.team.length > 0],
  scale: ['在售大型或旗舰模型', (c) => c.models.some((m) => m.size >= 2)],
  open: ['开放 1 次模型权重', (c) => c.openCount >= 1],
  study: ['升级研究所', (c) => c.labLevel >= 1],
  multi: ['在售模型覆盖 2 个领域', (c) => c.models.length >= 2],
  tender: ['赢得一份合同', (c) => c.tenders >= 1],
  record: ['模型达到 60 分', (c) => c.best >= 60],
}
// 交叉研究可用同领域的早期技术和另一领域的先修替代直系前置，跳过的节点不会赠送。
export const BRIDGES: Record<string, string[]> = {
  '0.2': ['0.0', '3.0'],
  '3.2': ['3.0', '1.1'],
  '0.3': ['0.1', '3.2'],
  '4.4': ['4.1', '1.3'],
  '2.3': ['2.1', '0.2'],
  '3.3': ['3.1', '1.2'],
  '4.3': ['4.1', '2.2'],
  '0.5': ['0.2', '1.3'],
  '1.5': ['1.2', '4.3'],
  '2.5': ['2.2', '1.3'],
  '3.5': ['3.2', '2.3'],
  '4.5': ['4.2', '1.3'],
  '1.6': ['1.3', '3.3'],
  '0.7': ['0.4', '2.5'],
  '1.7': ['1.4', '3.5'],
  '2.7': ['2.4', '1.5'],
  '3.7': ['3.4', '0.5'],
  '4.7': ['4.4', '2.5'],
  '2.9': ['2.7', '4.6'],
}
// 研究条件来自已掌握技术、设施与模型留下的记录。历史型号下架后仍保留训练经验。
export const FIELD_QUALITY = 75
const metricNames = {
  vision: '视觉最高',
  language: '语言最高',
  logic: '推理最高',
  efficiency: '效率最高',
  trust: '最高可靠性',
  compute: '累计训练算力',
  lab: '研究所等级',
  cluster: '集群等级',
  techs: '掌握技术',
  models: '累计发布',
  quality: '最高评测',
  architectures: '用过的架构',
  experts: '在职专家',
  audits: '可靠性认证',
  open: '开源模型',
  review: '累计审校数据',
  fields: '进入过的领域',
  deals: '签约合作',
  teacher: '教师模型评测',
  strongFields: '评测达 ' + FIELD_QUALITY + ' 分的领域',
}
export type Metric = keyof typeof metricNames
type Threshold = [Metric, number]
// 图文对齐要求两项均达标，其余有两项则任选一项。技术与指标分别判定，交叉路线只替换前置技术。
const targets: Record<string, Threshold[]> = {
  '0.2': [
    ['vision', 45],
    ['lab', 2],
  ],
  '0.2.1': [
    ['vision', 45],
    ['compute', 18],
  ],
  '0.3': [
    ['vision', 56],
    ['techs', 5],
  ],
  '0.4': [
    ['vision', 64],
    ['compute', 43],
  ],
  '0.5': [
    ['vision', 55],
    ['language', 43],
  ],
  '0.6': [
    ['vision', 78],
    ['compute', 79],
  ],
  '0.6.1': [
    ['vision', 78],
    ['fields', 4],
  ],
  '0.7': [
    ['vision', 84],
    ['techs', 12],
  ],
  '0.8': [
    ['logic', 67],
    ['quality', 84],
  ],
  '0.8.1': [
    ['compute', 115],
    ['cluster', 4],
  ],
  '0.9': [
    ['quality', 96],
    ['strongFields', 3],
  ],
  '1.2': [
    ['language', 45],
    ['lab', 2],
  ],
  '1.3': [
    ['language', 56],
    ['compute', 35],
  ],
  '1.4': [
    ['language', 65],
    ['compute', 49],
  ],
  '1.4.1': [
    ['language', 63],
    ['architectures', 3],
  ],
  '1.5': [
    ['language', 73],
    ['models', 8],
  ],
  '1.6': [
    ['language', 79],
    ['compute', 82],
  ],
  '1.7': [
    ['language', 86],
    ['techs', 12],
  ],
  '1.7.1': [
    ['language', 86],
    ['open', 5],
  ],
  '1.8': [
    ['quality', 84],
    ['review', 14],
  ],
  '1.9': [
    ['logic', 90],
    ['techs', 22],
  ],
  '2.2': [
    ['logic', 42],
    ['compute', 18],
  ],
  '2.3': [
    ['logic', 51],
    ['experts', 1],
  ],
  '2.4': [
    ['logic', 60],
    ['lab', 3],
  ],
  '2.4.1': [
    ['logic', 60],
    ['techs', 7],
  ],
  '2.5': [
    ['logic', 68],
    ['quality', 61],
  ],
  '2.6': [
    ['compute', 78],
    ['cluster', 3],
  ],
  '2.7': [
    ['logic', 80],
    ['techs', 12],
  ],
  '2.8': [
    ['logic', 88],
    ['lab', 4],
  ],
  '2.8.1': [
    ['compute', 105],
    ['lab', 4],
  ],
  '2.9': [
    ['quality', 96],
    ['audits', 4],
  ],
  '3.2': [['teacher', 40]],
  '3.3': [
    ['compute', 31],
    ['cluster', 2],
  ],
  '3.3.1': [
    ['efficiency', 48],
    ['compute', 31],
  ],
  '3.4': [
    ['efficiency', 58],
    ['models', 6],
  ],
  '3.5': [
    ['compute', 64],
    ['cluster', 3],
  ],
  '3.6': [
    ['efficiency', 73],
    ['models', 10],
  ],
  '3.7': [
    ['efficiency', 80],
    ['techs', 12],
  ],
  '3.7.1': [
    ['efficiency', 80],
    ['compute', 98],
  ],
  '3.8': [
    ['cluster', 4],
    ['compute', 115],
  ],
  '3.9': [
    ['compute', 168],
    ['cluster', 5],
  ],
  '4.2': [
    ['trust', 39],
    ['deals', 1],
  ],
  '4.3': [
    ['trust', 47],
    ['review', 4],
  ],
  '4.3.1': [
    ['trust', 47],
    ['models', 4],
  ],
  '4.4': [
    ['language', 48],
    ['trust', 55],
  ],
  '4.5': [
    ['review', 7],
    ['audits', 1],
  ],
  '4.6': [
    ['trust', 68],
    ['models', 10],
  ],
  '4.7': [
    ['trust', 76],
    ['audits', 2],
  ],
  '4.7.1': [
    ['trust', 76],
    ['deals', 3],
  ],
  '4.8': [
    ['trust', 84],
    ['audits', 3],
  ],
  '4.9': [
    ['trust', 93],
    ['audits', 4],
  ],
}
export function researchRecords(g: Match, c: Company) {
  const records: Record<Metric, number> = {
    vision: 0,
    language: 0,
    logic: 0,
    efficiency: 0,
    trust: 0,
    compute: 0,
    lab: c.labLevel + 1,
    cluster: c.cluster + 1,
    techs: c.techs.length,
    models: c.count,
    quality: c.best,
    architectures: 0,
    experts: c.team.length,
    audits: c.audits,
    open: c.openCount,
    review: 0,
    fields: 0,
    deals: c.deals,
    teacher: c.best,
    strongFields: 0,
  }
  const archs = new Set<string>(),
    fields = new Set<number>(),
    strong = new Set<number>()
  for (const models of [c.models, c.retired])
    for (const m of models) {
      if (m.provider !== undefined) continue
      records.vision = Math.max(records.vision, m.stat[0])
      records.language = Math.max(records.language, m.stat[1])
      records.logic = Math.max(records.logic, m.stat[2])
      records.efficiency = Math.max(records.efficiency, m.stat[3])
      records.trust = Math.max(records.trust, m.stat[4])
      records.compute += m.compute
      records.review += m.data[3]
      archs.add(m.arch)
      fields.add(m.sector)
      if (m.quality >= FIELD_QUALITY) strong.add(m.sector)
    }
  records.architectures = archs.size
  records.fields = fields.size
  records.strongFields = strong.size
  for (const o of g.companies)
    if (o.id !== c.id) for (const m of o.opened) records.teacher = Math.max(records.teacher, m.quality)
  return records
}
const counted = new Set<Metric>(['compute', 'models', 'review', 'techs', 'audits', 'deals', 'open'])
const pace = {
  1: { starting: 0.81, advanced: 0.73, amount: 0.75, peak: -4 },
  2: { starting: 1, advanced: 1.09, amount: 1, peak: 0 },
  3: { starting: 1.24, advanced: 1.55, amount: 1.36, peak: 5 },
}
function milestones(t: Tech, records: Record<Metric, number>, speed: Match['config']['speed']) {
  const { amount, peak } = pace[speed]
  return (targets[t.id] || targets[slotId(t.id)] || []).map(([key, base]) => {
    let goal = base
    // 只缩放可重复积累的数量和第 10 阶能力要求，设施等级、领域数等有自然上限。
    if (counted.has(key)) goal = Math.max(1, Math.round(base * amount))
    else if (t.level === 9 && (key === 'quality' || key === 'logic' || key === 'trust')) goal += peak
    return { key, label: metricNames[key], current: records[key], goal, met: records[key] >= goal }
  })
}
export function techInfo(g: Match, c: Company, t: Tech, discount = 0, records?: Record<Metric, number>) {
  const inspired = BOOST[t.boost][1](c),
    hot = g.insights.includes(t.id)
  const learned = c.techs.includes(t.id)
  const followers = g.founders[t.id]?.length > 0
  const partner = followers ? friends(g, c.id).find((i) => g.companies[i].techs.includes(t.id)) : undefined
  const missing = t.requires.find((r) => !knows(c, r))
  const bridge = BRIDGES[slotId(t.id)] || []
  const cross = !!missing && !!bridge.length && bridge.every((s) => knows(c, s))
  const prior = missing && !cross ? TECH[g.available.find((k) => slotId(k) === missing)!].name : undefined
  const tests = t.level < 2 ? [] : milestones(t, records ?? researchRecords(g, c), g.config.speed)
  const requireBoth = slotId(t.id) === '0.5'
  const qualified = !tests.length || (requireBoth ? tests.every((q) => q.met) : tests.some((q) => q.met))
  const diffusion = followers
    ? Math.round(
        (16 * g.companies.filter((o) => o.id !== c.id && o.techs.includes(t.id)).length) /
          (g.companies.length - 1)
      ) / 100
    : 0
  const wave = g.industry.waves.some((w) => FRONTS[w.id].branches.includes(t.branch))
  const publication = g.publications?.[t.id]
  const follow = !followers || publication === 'private' ? 0 : publication ? 0.18 : 0.09
  const cut = Math.min(
    0.68,
    discount +
      (inspired ? 0.28 : 0) +
      (hot ? 0.15 : 0) +
      follow +
      (partner !== undefined ? 0.15 : 0) +
      diffusion +
      (wave ? 0.06 : 0)
  )
  const rate = pace[g.config.speed]
  const cost = Math.ceil(
    t.cost * (1 - cut) * (cross && c.faction !== 11 ? 1.12 : 1) * (t.level < 2 ? rate.starting : rate.advanced) - 1e-8
  )
  const reason = learned
    ? '已掌握'
    : prior
      ? '先研究「' + prior + '」'
      : !qualified
        ? '研究指标未达标'
        : c.science < cost
          ? '还需 ' + (cost - c.science) + ' 点科研'
          : ''
  return {
    learned,
    inspired,
    hot,
    followers,
    follow,
    partner,
    prior,
    cost,
    cut,
    reason,
    tests,
    qualified,
    requireBoth,
    wave,
    diffusion,
    bridge,
    cross,
  }
}
// 独立试验通过后可攻克一次前沿课题。同行公开的材料只影响下一轮的成本。
export const PAPERS: { name: string; focus: number[]; stat: Five; detail: string }[] = [
  { name: '跨域知识压缩', focus: [0, 1], stat: [5, 4, 0, 0, 0], detail: '后续训练积累　视觉 +5 · 语言 +4' },
  { name: '分层任务规划', focus: [2, 3], stat: [0, 0, 5, 4, 0], detail: '后续训练积累　推理 +5 · 效率 +4' },
  { name: '协同决策校验', focus: [4, 1], stat: [0, 4, 0, 0, 5], detail: '后续训练积累　可靠性 +5 · 语言 +4' },
]
export function paperInfo(g: Match, c: Company, i: number) {
  const topic = PAPERS[i],
    existing = c.papers.find((p) => p.topic === i)
  const resource = g.companies.find(
    (o) => o.id !== c.id && o.papers.some((t) => t.topic === i && t.published)
  )
  const science = resource ? 20 : 32,
    cash = 16
  const reason = existing
    ? existing.published
      ? '已公开'
      : '已完成'
    : !c.proofs.some((p) => p.test === i)
      ? '需先通过对应试验'
      : !c.techs.some((k) => TECH[k].level >= 7 && topic.focus.includes(TECH[k].branch))
        ? '需掌握对应分支第 8 阶或更高技术'
        : c.science < science
          ? '还需 ' + (science - c.science) + ' 点科研'
          : c.cash < cash
            ? '资金不足'
            : ''
  return { reason, science, resource, cash, existing }
}
