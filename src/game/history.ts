// 年份按论文首次公开或产品发布计。游戏效果是对史实的演绎。
export const HISTORY = [
  [
    '卷积网络崭露头角',
    'AlexNet 在 ImageNet 图像分类比赛中取得突破，GPU 训练走到聚光灯下。',
    'https://papers.nips.cc/paper_files/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html',
    0,
  ],
  [
    '词语有了坐标',
    'Word2Vec 相关研究展示了高效训练词向量的方法，语义相似度可以在向量空间里比较。',
    'https://arxiv.org/abs/1301.3781',
    1,
  ],
  [
    '生成与判别',
    '生成对抗网络论文提出，让两个网络在对抗中学习生成逼真的样本。',
    'https://arxiv.org/abs/1406.2661',
    2,
  ],
  [
    '网络可以更深',
    'ResNet 论文公开。残差连接让更深层的视觉网络也能有效训练。',
    'https://arxiv.org/abs/1512.03385',
    0,
  ],
  [
    '棋盘上的转折',
    'AlphaGo 以 4 比 1 战胜李世石，深度学习与搜索的结合引发瞩目。',
    'https://deepmind.google/research/alphago/',
    4,
  ],
  [
    '注意力的时代',
    'Transformer 论文公开。以注意力为核心的架构为并行处理序列打开新路。',
    'https://arxiv.org/abs/1706.03762',
    1,
  ],
  [
    '双向预训练',
    'BERT 利用双向上下文预训练，再用小规模标注数据适应不同语言任务。',
    'https://arxiv.org/abs/1810.04805',
    3,
  ],
  [
    '文本生成走向大众',
    'GPT-2 展示了大规模语言模型延续文本的能力，也引发有关发布方式的讨论。',
    'https://openai.com/index/better-language-models/',
    2,
  ],
  [
    '少样本学习',
    'GPT-3 论文展示了在提示中提供少量示例、无需更新参数就能完成多类任务的可能性。',
    'https://arxiv.org/abs/2005.14165',
    3,
  ],
  [
    '图像与文字相遇',
    'CLIP 从图文配对中学习视觉概念，把语言变成连接不同识别任务的桥梁。',
    'https://arxiv.org/abs/2103.00020',
    2,
  ],
  [
    '对话窗口打开',
    'ChatGPT 以研究预览形式上线。接续追问、修正错误成为大众体验 AI 的入口。',
    'https://openai.com/index/chatgpt/',
    1,
  ],
  [
    '开放权重的浪潮',
    'LLaMA 论文发表，较小的基础模型也能以更充分的训练获得有竞争力的表现。',
    'https://arxiv.org/abs/2302.13971',
    4,
  ],
  [
    '多花时间来思考',
    'OpenAI 发布 o1 系列，让模型在回答前投入更多计算来处理复杂的推理任务。',
    'https://openai.com/index/learning-to-reason-with-llms/',
    4,
  ],
  [
    '推理成果扩散',
    'DeepSeek-R1 论文公开，强化学习与蒸馏让推理能力向更小的模型扩散。',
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
  { year: 2012, name: '深度学习', text: '图像识别走出论文，工厂和搜索引擎在寻找第一批客户。' },
  { year: 2015, name: '感知突破', text: '更深的网络改变视觉，规划与决策正从实验走向应用。' },
  { year: 2018, name: '预训练浪潮', text: '语言模型开始通用化，抓住下一轮企业采购。' },
  { year: 2021, name: '多模态融合', text: '文本、图像与代码汇合，创作市场迎来新的增长。' },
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
