// 年份按论文首次公开或产品发布计。游戏效果是对史实的演绎。
export const HISTORY = [
  [
    '卷积网络崭露头角',
    'AlexNet 是用 GPU 训练的深度卷积网络。它在 ImageNet 图像分类竞赛中以明显优势夺冠。',
    'https://papers.nips.cc/paper_files/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html',
    0,
  ],
  [
    '词向量兴起',
    'Word2Vec 能根据上下文高效地训练词向量。用法相近的词，在向量空间里往往也离得近。',
    'https://arxiv.org/abs/1301.3781',
    1,
  ],
  [
    '生成对抗网络',
    '生成对抗网络（GAN）由生成器和判别器组成。训练时，生成器模仿真实样本，判别器学习辨别真伪。',
    'https://arxiv.org/abs/1406.2661',
    2,
  ],
  [
    '突破深度瓶颈',
    'ResNet 引入残差连接，缓解了网络层数增加后训练效果反而变差的问题。',
    'https://arxiv.org/abs/1512.03385',
    0,
  ],
  [
    '棋盘上的转折',
    'AlphaGo 以 4 比 1 击败李世石，深度学习与搜索技术的结合轰动业界。',
    'https://deepmind.google/research/alphago/',
    4,
  ],
  [
    'Transformer 问世',
    'Transformer 用自注意力机制分析词语之间的关系，训练时可以并行处理句中的各个词。',
    'https://arxiv.org/abs/1706.03762',
    1,
  ],
  [
    '双向预训练',
    'BERT 在预训练时结合前后文理解词义。经过微调，同一个模型就能用于问答、文本分类等任务。',
    'https://arxiv.org/abs/1810.04805',
    3,
  ],
  [
    '文本生成与发布争议',
    'GPT-2 能根据简短的提示续写长文。公开这类模型有哪些风险，成了业界争论的话题。',
    'https://openai.com/index/better-language-models/',
    2,
  ],
  [
    '少样本学习',
    '在提示词里给出几个示例，GPT-3 就能照着完成新任务，无需更新模型参数。',
    'https://arxiv.org/abs/2005.14165',
    3,
  ],
  [
    '图文跨模态对齐',
    'CLIP 从成对的图像和文字中学习。给出几段描述，它就能判断哪一段最符合图片内容。',
    'https://arxiv.org/abs/2103.00020',
    2,
  ],
  [
    '对话成为入口',
    'ChatGPT 研究预览版上线。用户可以在同一段对话里向 AI 连续追问，也可以指出错误，让它重新作答。',
    'https://openai.com/index/chatgpt/',
    1,
  ],
  [
    '开放权重浪潮',
    'LLaMA 的实验结果表明，经过充分训练，参数较少的模型也能在多项测试中赶上更大的模型。',
    'https://arxiv.org/abs/2302.13971',
    4,
  ],
  [
    '推理模型登场',
    'OpenAI 发布 o1 系列。模型在作答前用更多算力推理，在数学和编程等任务上表现更好。',
    'https://openai.com/index/learning-to-reason-with-llms/',
    4,
  ],
  [
    '推理能力普及',
    '研究团队用强化学习提高 DeepSeek-R1 的推理能力，再通过知识蒸馏让小模型学会类似的解题方法。',
    'https://arxiv.org/abs/2501.12948',
    4,
  ],
  [
    '新一代 AI 服务器交付',
    '英伟达 11 月披露，Vera Rubin NVL72 系统和 Vera CPU 已于第三季度开始批量交付。',
    'https://nvidianews.nvidia.com/news/nvidia-expands-commitments-with-supply-chain-partners-to-support-ai-infrastructure-buildout',
    3,
  ],
] as const
export const ERAS = [
  { year: 2012, name: '深度学习', text: '工厂用图像识别检查产品缺陷，搜索引擎也开始支持以图搜图。' },
  { year: 2015, name: '感知突破', text: '更深的网络提高了图像识别精度。研究团队也开始用深度学习规划行动、辅助决策。' },
  { year: 2018, name: '预训练浪潮', text: '同一个预训练模型经过微调，就能处理多种语言任务。企业开始采购这类工具。' },
  { year: 2021, name: '多模态融合', text: '模型能看图、写代码，还能按文字描述生成图像。创作者对这类工具的需求随之增加。' },
  { year: 2023, name: '推理竞赛', text: '越来越多的团队开放模型权重。各家公司竞相提升推理能力，开始为胜利工程做准备。' },
  { year: 2027, name: '智能体应用', text: '助手能调用工具，按步骤完成从查找资料到整理报告的整项工作。' },
  { year: 2030, name: '自主系统', text: '各家实验室开始检验自主系统能否把在一个领域学到的方法用到另一个领域。' },
  { year: 2032, name: 'AGI 时代', text: '全行业已通过三项公开试验，研究进度也已达标，产业进入 AGI 时代。' },
]
export const EARLY_YEARS = [1956, 1966, 1973, 1986, 1997, 2009]
export const LAST_REAL = 2026
export const END_YEAR = 2035
export const AGI_STAGE = ERAS.length - 1
export const eraAt = (year: number) => ERAS.findLastIndex((e) => year >= e.year)
type Calendar = { config: { speed: number; golden?: boolean } }
// 黄金时代前 8 年逐年经营，2028 年起每半年结算，合计 24 轮。
export const turnsPerYear = (g: Calendar & { turn: number }) =>
  g.config.golden ? (g.turn < 8 ? 1 : 2) : g.config.speed
// 2028 年开始按半年计时。模型寿命、专项计划和分部租期按历年计算。
export function yearsSince(g: Calendar & { turn: number }, start: number) {
  if (!g.config.golden) return (g.turn - start) / g.config.speed
  const elapsed = (t: number) => (t < 8 ? t : 8 + (t - 8) / 2)
  return elapsed(g.turn) - elapsed(start)
}
export function yearsAfter(g: Calendar, turn: number, years: number) {
  const end = turn + years
  if (!g.config.golden) return turn + years * g.config.speed
  if (turn >= 8) return turn + years * 2
  return end <= 8 ? end : 8 + (end - 8) * 2
}
export const yearOf = (g: Calendar & { turn: number }) =>
  g.config.golden
    ? g.turn < 8
      ? 2020 + g.turn
      : 2028 + Math.floor((g.turn - 8) / 2)
    : g.turn < 0
      ? EARLY_YEARS[g.turn + EARLY_YEARS.length]
      : 2012 + Math.floor(g.turn / g.config.speed)
export const firstTurnOf = (g: Calendar, year: number) =>
  g.config.golden ? (year < 2028 ? year - 2020 : 8 + 2 * (year - 2028)) : (year - 2012) * g.config.speed
export const turnLabel = (g: Calendar & { turn: number }, t = g.turn) => {
  if (t < 0 && !g.config.golden) return EARLY_YEARS[t + EARLY_YEARS.length] + ' 年 · 科研序章'
  const speed = turnsPerYear({ config: g.config, turn: t })
  return (
    yearOf({ config: g.config, turn: t }) +
    ' 年' +
    (speed === 1 ? '' : speed === 2 ? ['上半年', '下半年'][t % 2] : ['初', '中', '末'][t % 3])
  )
}
export const lengthOf = (g: Calendar) => firstTurnOf(g, END_YEAR + 1)
export const campusAt = (year: number, stage = 0) =>
  stage === AGI_STAGE ? 4 : year > LAST_REAL ? 3 : year >= 2022 ? 2 : year >= 2017 ? 1 : 0
