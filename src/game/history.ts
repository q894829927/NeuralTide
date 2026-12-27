// 年份按论文首次公开或产品发布计。游戏效果是对史实的演绎。
export const HISTORY = [
  [
    '卷积网络崭露头角',
    'AlexNet 在 ImageNet 图像分类竞赛中大幅领先，GPU 训练由此成为主流。',
    'https://papers.nips.cc/paper_files/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html',
    0,
  ],
  [
    '词向量兴起',
    'Word2Vec 提出了高效的词向量训练方法，让机器能在向量空间里衡量词义远近。',
    'https://arxiv.org/abs/1301.3781',
    1,
  ],
  [
    '生成对抗网络',
    '生成对抗网络（GAN）问世，两个网络相互博弈，不断提升生成样本的逼真度。',
    'https://arxiv.org/abs/1406.2661',
    2,
  ],
  [
    '突破深度瓶颈',
    'ResNet 提出残差连接，解决了深层视觉网络难以训练的瓶颈。',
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
    'Transformer 论文发表，纯注意力架构打破了序列串行计算的局限，支持大规模并行训练。',
    'https://arxiv.org/abs/1706.03762',
    1,
  ],
  [
    '双向预训练',
    'BERT 通过双向上下文预训练，只需少量标注数据微调，就能适配多种语言任务。',
    'https://arxiv.org/abs/1810.04805',
    3,
  ],
  [
    '文本生成走向大众',
    'GPT-2 展现出惊人的长文本续写能力，也让业界开始争论大模型该如何对外发布。',
    'https://openai.com/index/better-language-models/',
    2,
  ],
  [
    '少样本学习',
    'GPT-3 论文表明，无需更新参数，只要在提示词里给出几个示例，模型就能处理多种任务。',
    'https://arxiv.org/abs/2005.14165',
    3,
  ],
  [
    '图文跨模态对齐',
    'CLIP 通过海量图文配对学习视觉概念，让自然语言直接驱动各类图像识别任务。',
    'https://arxiv.org/abs/2103.00020',
    2,
  ],
  [
    '对话成为入口',
    'ChatGPT 以研究预览版上线，能连续追问、随时纠错的对话方式，成了大众接触 AI 的入口。',
    'https://openai.com/index/chatgpt/',
    1,
  ],
  [
    '开放权重浪潮',
    'LLaMA 论文发表，证明较小规模的基础模型只要训练充分，同样具备强劲竞争力。',
    'https://arxiv.org/abs/2302.13971',
    4,
  ],
  [
    '推理模型登场',
    'OpenAI 发布 o1 系列，让模型在作答前投入更多推理算力，攻克复杂难题。',
    'https://openai.com/index/learning-to-reason-with-llms/',
    4,
  ],
  [
    '推理能力普及',
    'DeepSeek-R1 论文发表，强化学习与蒸馏让小模型也具备了强推理能力。',
    'https://arxiv.org/abs/2501.12948',
    4,
  ],
  [
    '新一代 AI 服务器交付',
    '英伟达 11 月披露，Vera Rubin NVL72 系统与 Vera CPU 已在第三季度开始批量交付。',
    'https://nvidianews.nvidia.com/news/nvidia-expands-commitments-with-supply-chain-partners-to-support-ai-infrastructure-buildout',
    3,
  ],
] as const
export const ERAS = [
  { year: 2012, name: '深度学习', text: '图像识别走出论文，从工业质检和搜索引擎找到了第一批落地场景。' },
  { year: 2015, name: '感知突破', text: '更深的网络重塑机器视觉，规划与决策技术正从实验走向应用。' },
  { year: 2018, name: '预训练浪潮', text: '语言模型走向通用，成了新一轮企业采购的焦点。' },
  { year: 2021, name: '多模态融合', text: '文本、图像与代码融为一体，内容创作市场迎来新一轮增长。' },
  { year: 2023, name: '推理竞赛', text: '开放权重与推理计算重塑竞争。胜利工程所需的能力将从这里起步。' },
  { year: 2027, name: '智能体应用', text: '新一代助手能调用工具，连续完成多步任务。' },
  { year: 2030, name: '自主系统', text: '各家实验室把跨领域的验证结果带回通用智能研究。' },
  { year: 2032, name: 'AGI 时代', text: '全行业合力通过三项公开试验，通用智能的大门随之开启。' },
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
