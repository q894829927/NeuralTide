import type { Action, Match, License, PactKind, Player, Plan, Handoff, Service, Company } from './types'
import { newMatch, resolve } from './engine'
import { FACTIONS, LICENSE, PACTS, SECTORS, STANDARD } from './catalog'
import { template, buildModel } from './economy'
import { preview, queue } from './plan'
import { botOrders } from './bot'
import { TECH, slotId, knows, BRIDGES } from './research'
import { yearOf, LAST_REAL, HISTORY } from './history'
import { GPUS, buyersMarket, budgetFor, bounds, cardTerms } from './gpu'
import { source, CASES } from './dossiers'
import { DECISIONS } from './world'
import { clamp, sum, round } from './math'
import { availableProgram } from './programs'

// 固定席序和经营偏好。中途接手也不交换席位，确保同一份历史可以从八家公司分别重玩。
export const ROSTER = [3, 1, 0, 13, 2, 4, 6, 5]
export function archiveMatch(seed: string) {
  const team: Player[] = ROSTER.map((faction) => ({
    name: FACTIONS[faction].name,
    faction,
    style: FACTIONS[faction].style,
    bot: true,
  }))
  return newMatch({ ...STANDARD, seed, seats: team.length, speed: 2 }, team)
}
type Target =
  | { type: 'model'; sector: number; license: License; price?: number }
  | { type: 'compute' }
  | { type: 'research'; tech: string }
  | { type: 'choice'; index: number }
  | { type: 'pact'; other: number; deal: PactKind }
export type Step = { faction: number; year: number; half: number; name: string; url: string; target: Target }
const steps: Step[] = []
function mark(faction: number, when: number, name: string, url: string, target: Target) {
  steps.push({ faction, year: Math.floor(when), half: Number(!Number.isInteger(when)), name, url, target })
}
function issue(
  f: number,
  when: number,
  name: string,
  sector: number,
  license: License,
  link: string,
  price?: number
) {
  mark(f, when, name, link, { type: 'model', sector, license, price })
}
function board(f: number, y: number, index: number) {
  const e = CASES.find((x) => x.year === y)!
  mark(f, y, e.title, e.source!, { type: 'choice', index })
}
for (const x of GPUS) if (x.source) mark(3, x.year, x.name, x.source, { type: 'compute' })
issue(3, 2024, 'Nemotron-4 340B', 3, 'open', source.nemotron)
issue(
  3,
  2025.5,
  'Nemotron 3 Nano',
  4,
  'open',
  'https://nvidianews.nvidia.com/news/nvidia-debuts-nemotron-3-family-of-open-models'
)
mark(1, 2016, 'AlphaGo', HISTORY[4][2], { type: 'research', tech: '2.2' })
mark(1, 2017, 'Transformer', HISTORY[5][2], { type: 'research', tech: '1.3' })
mark(1, 2018.5, 'BERT', HISTORY[6][2], { type: 'research', tech: '1.4' })
issue(1, 2020.5, 'AlphaFold', 4, 'private', source.fold)
issue(
  1,
  2023.5,
  'Gemini Pro',
  1,
  'api',
  'https://blog.google/innovation-and-ai/technology/ai/google-gemini-ai/'
)
issue(
  1,
  2024,
  'Gemini 1.5 Pro',
  3,
  'api',
  'https://blog.google/innovation-and-ai/products/google-gemini-next-generation-model-february-2024/'
)
issue(
  1,
  2025,
  'Gemini 2.5 Pro',
  1,
  'api',
  'https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-model-thinking-updates-march-2025/'
)
issue(
  1,
  2025,
  'Gemini 2.5 Flash',
  4,
  'api',
  'https://blog.google/products-and-platforms/products/gemini/gemini-2-5-model-family-expands/'
)
issue(
  1,
  2026,
  'Gemini 3.1 Pro',
  3,
  'api',
  'https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-1-pro/'
)
issue(
  1,
  2026.5,
  'Gemini 4 Neon',
  1,
  'api',
  'https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/'
)
board(0, 2019, 1)
mark(0, 2019, 'OpenAI × Microsoft', source.ms, { type: 'pact', other: 13, deal: 'cloud' })
issue(0, 2019.5, 'GPT-2', 1, 'open', HISTORY[7][2])
issue(0, 2020, 'GPT-3 API', 3, 'api', source.api)
issue(0, 2022.5, 'ChatGPT', 1, 'api', HISTORY[10][2])
issue(0, 2023.5, 'GPT-4 API', 4, 'api', 'https://openai.com/index/gpt-4-api-general-availability/')
issue(0, 2024, 'GPT-4o', 1, 'api', 'https://openai.com/index/hello-gpt-4o/')
issue(0, 2024.5, 'o1', 4, 'api', HISTORY[12][2])
issue(0, 2025, 'Codex', 4, 'api', 'https://openai.com/index/introducing-codex/')
issue(0, 2025.5, 'GPT-5', 1, 'api', 'https://openai.com/index/introducing-gpt-5/')
board(0, 2026, 1)
issue(0, 2026, 'GPT-5.4', 3, 'api', 'https://openai.com/index/introducing-gpt-5-4/')
issue(0, 2026.5, 'GPT-6.3 Astra', 1, 'api', 'https://openai.com/index/gpt-6-astra/')
issue(
  13,
  2022,
  'GitHub Copilot',
  4,
  'api',
  'https://github.blog/changelog/2022-06-21-github-copilot-is-now-available-to-individual-developers/'
)
issue(
  13,
  2023,
  'Microsoft 365 Copilot',
  3,
  'private',
  'https://blogs.microsoft.com/blog/2023/03/16/introducing-microsoft-365-copilot-your-copilot-for-work/'
)
issue(
  13,
  2026.5,
  'Copilot Code',
  4,
  'api',
  'https://blogs.microsoft.com/blog/2026/09/25/introducing-the-new-copilot-with-home-code-and-autopilot/'
)
board(2, 2015, 0)
mark(2, 2023, 'Meta × Microsoft', source.llama, { type: 'pact', other: 13, deal: 'channel' })
issue(2, 2023.5, 'Llama 2', 1, 'open', source.llama)
issue(2, 2024, 'Llama 3', 1, 'open', 'https://ai.meta.com/blog/meta-Llama-3/')
issue(
  2,
  2024.5,
  'Llama 3.2',
  0,
  'open',
  'https://ai.meta.com/blog/llama-3-2-connect-2024-vision-edge-mobile-devices/'
)
issue(2, 2025, 'Llama 4 Maverick', 2, 'open', 'https://ai.meta.com/blog/llama-4-multimodal-intelligence/')
issue(2, 2026.5, 'Muse Wonder', 4, 'api', 'https://about.fb.com/news/2026/10/introducing-muse-wonder-models/')
mark(4, 2022.5, 'Constitutional AI', source.cai, { type: 'research', tech: '4.5' })
issue(4, 2023, 'Claude', 1, 'api', 'https://www.anthropic.com/news/introducing-claude')
issue(4, 2024, 'Claude 3.5 Sonnet', 4, 'api', 'https://www.anthropic.com/news/claude-3-5-sonnet')
issue(4, 2024.5, 'Claude for Enterprise', 3, 'private', source.enterprise)
issue(4, 2025, 'Claude Code', 4, 'api', 'https://www.anthropic.com/news/claude-4')
issue(4, 2025, 'Claude Opus 4', 3, 'api', 'https://www.anthropic.com/news/claude-4')
issue(4, 2026, 'Claude Opus 4.6', 4, 'api', 'https://www.anthropic.com/news/claude-opus-4-6')
issue(4, 2026.5, 'Claude Opus 5.6', 4, 'api', 'https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6')
issue(4, 2026.5, 'Claude Sonnet 5.6', 3, 'api', 'https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6')
issue(6, 2023, '通义千问', 3, 'api', source.qw)
issue(6, 2023.5, 'Qwen-VL', 0, 'open', 'https://qwenlm.github.io/blog/qwen-vl/')
issue(6, 2024, 'Qwen1.5', 1, 'open', source.qw15)
issue(6, 2024.5, 'Qwen2.5-Coder', 4, 'open', 'https://qwenlm.github.io/blog/qwen2.5-coder/')
issue(6, 2025, 'Qwen3', 1, 'open', 'https://qwenlm.github.io/blog/qwen3/')
issue(6, 2025, 'Qwen2.5-Omni', 2, 'open', 'https://qwenlm.github.io/blog/qwen2.5-omni/')
issue(6, 2025.5, 'Qwen3-Coder', 4, 'open', 'https://qwenlm.github.io/blog/qwen3-coder/')
issue(6, 2026.5, 'Qwen3.8', 1, 'open', 'https://qwen.ai/blog?id=qwen3.8')
issue(
  5,
  2023.5,
  'DeepSeek Coder',
  4,
  'open',
  'https://huggingface.co/deepseek-ai/deepseek-coder-33b-instruct'
)
issue(5, 2024, 'DeepSeek-V2', 1, 'open', source.v2, 6)
issue(5, 2025, 'DeepSeek-R1', 4, 'open', HISTORY[13][2], 6)
issue(5, 2025.5, 'DeepSeek-V3.2', 1, 'open', 'https://api-docs.deepseek.com/news/news251201/', 6)
issue(5, 2026, 'DeepSeek-V4-Pro', 1, 'open', 'https://api-docs.deepseek.com/news/news260424/', 6)
issue(5, 2026.5, 'DeepSeek-V4.1-Flash-1214', 4, 'open', 'https://api-docs.deepseek.com/news/news261214/', 6)
export const MILESTONES = steps.sort((a, b) => a.year - b.year || a.half - b.half || a.faction - b.faction)
export function mapping(m: Step) {
  const t = m.target
  switch (t.type) {
    case 'choice':
      return '董事会选「' + CASES.find((e) => e.year === m.year)!.options[t.index].name + '」'
    case 'pact':
      return '双方签订' + PACTS[t.deal].name + '协议'
    case 'research':
      return '掌握' + TECH[t.tech].name
    case 'compute':
      return '委托生产并公开报价'
    case 'model':
      return SECTORS[t.sector].name + ' · ' + LICENSE[t.license].name + (t.price ? ' · ¥' + t.price : '')
  }
}

export type Progress = { turn: number; state: 'done' | 'prior' | 'miss'; reason: string }
export type Notebook = Array<Progress | undefined>
const schedule = Array.from({ length: (LAST_REAL - 2012 + 1) * 2 }, (_, turn) =>
  MILESTONES.map((m, i) => ({ ...m, i })).filter(
    (m) => m.year === 2012 + Math.floor(turn / 2) && m.half <= turn % 2
  )
)
const seat = (f: number) => ROSTER.indexOf(f)
const booked = (g: Match, a: number, b: number, deal: PactKind) =>
  g.pacts.some((p) => p.deal === deal && ((p.from === a && p.to === b) || (p.from === b && p.to === a)))
// 原有股东、客户、合作、库存和对手行为均由实际对局决定。
function intervention(g: Match, id: number, book: Notebook): Action[] {
  const c = g.companies[id],
    normal = botOrders(g, id)
  const items = schedule[g.turn].filter(
    ({ i, faction, target }) =>
      !book[i] && (faction === c.faction || (target.type === 'pact' && target.other === c.faction))
  )
  if (!items.length) return normal
  let orders: Action[] = []
  let p: Plan = preview(g, id, [])
  const add = (a: Action) => {
    const next = queue(orders, a)
    if (orders.some((old) => !next.includes(old))) return false
    const check = preview(g, id, next)
    if (check.error) return false
    orders = next
    p = check
    return true
  }
  const locked = new Set<number>()
  const protect = new Set<number>()
  const research = (id: string): boolean => {
    if (knows(p.me, id)) return true
    const key = g.available.find((v) => slotId(v) === id)
    if (!key) return false
    const node = TECH[key]
    // 先用已满足的直系或交叉前置，条件不足再安排缺少的技术。
    if (add({ kind: 'research', tech: key })) return true
    const pending = (slots: string[]) => slots.filter((s) => !knows(p.me, s))
    const direct = pending(node.requires)
    const bridge = BRIDGES[id] && pending(BRIDGES[id])
    const missing = bridge && bridge.length < direct.length ? bridge : direct
    if (!missing.length) return false
    for (const dep of missing) if (!research(dep)) return false
    return add({ kind: 'research', tech: key })
  }
  // 产业合作留出两个半年的传递时间。双方只按上轮实际收到的邀请作答。
  for (const m of items) {
    const t = m.target
    if (t.type !== 'pact') continue
    const a = seat(m.faction),
      b = seat(t.other)
    if (booked(g, a, b, t.deal)) continue
    protect.add(id === a ? b : a)
    if (id === a && g.turn % 2 === 0) add({ kind: 'propose', to: b, deal: t.deal })
    if (id === b && g.turn % 2 === 1 && g.offers.some((x) => x.from === a && x.to === b && x.deal === t.deal))
      add({ kind: 'accept', from: a })
  }
  for (const m of items) {
    const t = m.target
    if (t.type === 'choice' && DECISIONS[g.env.decision]?.year === m.year)
      add({ kind: 'choice', index: t.index })
  }
  let pending = items.filter((m) => m.target.type === 'model').length
  if (pending && p.me.cash < 12 * pending) {
    if (!add({ kind: 'finance' })) add({ kind: 'consult' })
  }
  for (const m of items) {
    const t = m.target
    if (t.type === 'research' && g.available.includes(t.tech)) research(t.tech)
    if (t.type === 'compute') {
      if (c.stock) {
        if (c.stock.to !== -1 || GPUS[c.stock.generation].name !== m.name) add({ kind: 'withdraw' })
        continue
      }
      const buyer = buyersMarket(g, g.turn + 1)
      const terms = cardTerms(g, c, buyer.use),
        limit = bounds(terms)
      const price = clamp(
        Math.min(terms.reference, budgetFor(buyer, { use: buyer.use, generation: terms.generation })),
        limit.min,
        limit.max
      )
      for (let n = Math.min(terms.limit, buyer.quantity); n > 0; n--)
        if (add({ kind: 'supply', use: buyer.use, price, to: -1, quantity: n })) break
    }
    if (t.type === 'model') {
      // 使用模型工坊同款配方，优先训练旗舰，资金或算力不足时依次缩小规模。
      const recent = p.me.models.find((x) => x.sector === t.sector)
      pending--
      for (let size = 3; size >= 0; size--) {
        const d = template(g, p.me, t.sector, size, p.used, t.license)
        d.name = m.name
        if (t.price !== undefined) d.price = t.price
        const launch = (base?: string) => {
          const design = base ? { ...d, base } : d
          const budget = p.me.cash - pending * 10
          if (size && buildModel(g, p.me, design, p.used).cost > budget) return false
          return add({ kind: 'launch', design })
        }
        if (launch() || (recent && launch(recent.id))) {
          locked.add(t.sector)
          break
        }
      }
    }
  }
  for (const a of normal) {
    if ('sector' in a && locked.has(a.sector) && ['retire', 'release', 'price'].includes(a.kind)) continue
    if (a.kind === 'statement' && protect.has(a.to) && (a.move === 'denounce' || a.move === 'sever')) continue
    if (
      a.kind === 'launch' &&
      (locked.has(a.design.sector) || p.me.models.some((x) => x.name === a.design.name))
    )
      continue
    add(a)
  }
  return orders
}
function record(old: Match, next: Match, plans: Action[][], book: Notebook) {
  for (const { i, year, faction, target: t, name } of schedule[old.turn]) {
    if (book[i]) continue
    const id = seat(faction),
      c = next.companies[id],
      before = old.companies[id],
      orders = plans[id]
    let success = false,
      prior = false,
      reason = ''
    switch (t.type) {
      case 'research':
        prior = before.techs.includes(t.tech)
        success = c.techs.includes(t.tech)
        reason = old.available.includes(t.tech) ? '前置、研究指标或科研预算不足' : '该节点被其他技术替换'
        break
      case 'choice':
        success =
          DECISIONS[old.env.decision]?.year === year &&
          orders.some((a) => a.kind === 'choice' && a.index === t.index)
        reason = '董事会当轮未选择这项方案'
        break
      case 'pact':
        prior = booked(old, id, seat(t.other), t.deal)
        success = prior || booked(next, id, seat(t.other), t.deal)
        reason = '合作席位或双方关系限制'
        break
      case 'model':
        success = c.models.some(
          (x) =>
            x.released === old.turn &&
            x.name === name &&
            x.license === t.license &&
            x.sector === t.sector &&
            (t.price === undefined || x.price === t.price)
        )
        reason = '计划预算或可用行动不足'
        break
      case 'compute':
        success =
          !!c.stock &&
          c.stock.turn === old.turn &&
          GPUS[c.stock.generation].name === name &&
          c.stock.to === -1
        reason = before.stock ? '前代库存占用' : '未能支付当代备货款'
        break
    }
    if (success || old.turn % 2 === 1 || t.type === 'choice')
      book[i] = {
        turn: old.turn,
        state: success ? (prior ? 'prior' : 'done') : 'miss',
        reason: success ? '' : reason,
      }
  }
}
// 另一组只改变三家晚成立公司的入场时间，开局至指定年份前每轮提交空计划。
export const ENTRY: Record<number, number> = { 0: 2015.5, 4: 2021, 5: 2023.5 }
export type Behavior = Handoff['mode']
export const POLICIES: Record<Behavior, [string, string]> = {
  history: ['产业里程碑', '各公司优先完成当年的研究、发布和合作，剩余行动自行决定。'],
  strategy: ['产品运营', '按里程碑经营，同时争夺个人用户、企业合同和开发者支持。'],
  auto: ['自由经营', '八家公司从 2012 年起自由决策，沿着各自擅长的方向发展。'],
  entry: [
    '分期入场',
    '按里程碑经营。OpenAI、Anthropic、DeepSeek 分别从 2015 年下半年、2021 年和 2023 年下半年开始行动。等待期间照常结算。',
  ],
  hold: ['转折之年', '沿里程碑经营到 2025 年末，2026 年起自由决策。'],
}
// 运营方案只使用公开的产品类型、发布时间和适用渠道，不读取名次。
export const CAMPAIGNS: {
  faction: number
  when: number
  name: string
  service: Service
  sector: number
  url: string
}[] = [
  {
    faction: 0,
    when: 2023,
    name: 'ChatGPT 免费版与 Plus',
    service: 'free',
    sector: 1,
    url: 'https://openai.com/index/chatgpt-plus/',
  },
  {
    faction: 4,
    when: 2023.5,
    name: 'Claude 免费版与 Pro',
    service: 'free',
    sector: 1,
    url: 'https://www.anthropic.com/news/claude-pro',
  },
  {
    faction: 1,
    when: 2024,
    name: 'Gemini 与 Advanced',
    service: 'free',
    sector: 1,
    url: 'https://blog.google/products-and-platforms/products/gemini/bard-gemini-advanced-app/',
  },
  {
    faction: 13,
    when: 2024,
    name: 'GitHub Copilot Enterprise',
    service: 'priority',
    sector: 4,
    url: 'https://github.blog/changelog/2024-02-27-copilot-enterprise-is-now-generally-available/',
  },
  {
    faction: 2,
    when: 2024.5,
    name: 'Llama 3.2 设备端支持',
    service: 'support',
    sector: 0,
    url: 'https://ai.meta.com/blog/llama-3-2-connect-2024-vision-edge-mobile-devices/',
  },
  {
    faction: 5,
    when: 2025,
    name: 'DeepSeek-R1 蒸馏模型',
    service: 'support',
    sector: 4,
    url: 'https://huggingface.co/deepseek-ai/DeepSeek-R1',
  },
  {
    faction: 6,
    when: 2025,
    name: 'Qwen3 多规模部署',
    service: 'support',
    sector: 1,
    url: 'https://qwenlm.github.io/blog/qwen3/',
  },
  {
    faction: 4,
    when: 2025.5,
    name: 'Claude Code 企业团队服务',
    service: 'priority',
    sector: 4,
    url: 'https://www.anthropic.com/news/claude-code-on-team-and-enterprise',
  },
  {
    faction: 3,
    when: 2025.5,
    name: 'Nemotron 3 Nano 开放部署',
    service: 'support',
    sector: 4,
    url: 'https://nvidianews.nvidia.com/news/nvidia-debuts-nemotron-3-family-of-open-models',
  },
]
function operationsPlan(g: Match, c: Company, orders: Action[]) {
  const at = yearOf(g) + (g.turn % 2) / 2
  const campaign = CAMPAIGNS.findLast((x) => x.faction === c.faction && x.when <= at)
  if (!campaign) return orders
  const { service, sector } = campaign
  const rest = orders.filter((a) => a.kind !== 'program')
  const p = preview(g, c.id, rest)
  if (p.error || availableProgram(p.me, sector) !== service) return orders
  if (p.me.program?.sector === sector && p.me.program.service === service) return rest
  const withPlan = queue(rest, { kind: 'program', sector, service })
  return preview(g, c.id, withPlan).error ? orders : withPlan
}
export function replayTurn(g: Match, policy: Behavior, book: Notebook) {
  const auto = policy === 'auto' || yearOf(g) > LAST_REAL || (policy === 'hold' && yearOf(g) >= LAST_REAL)
  const plans = g.companies.map((c) => {
    if (auto) return botOrders(g, c.id)
    if (policy === 'entry' && yearOf(g) + (g.turn % 2) / 2 < (ENTRY[c.faction] || 2012)) return []
    const actions = intervention(g, c.id, book)
    return policy === 'strategy' ? operationsPlan(g, c, actions) : actions
  })
  const next = resolve(g, plans)
  if (!auto) record(g, next, plans, book)
  return { next, plans }
}
const apiRevenue = (c: Company) =>
  sum(
    c.sales
      .filter((s) => s.sector >= 3 && c.models.find((m) => m.id === s.id)?.license === 'api')
      .map((s) => s.revenue)
  )
export function annualStandings(end: Match, half: Match) {
  const cos = end.companies
  const units = cos.map((c) => c.sales.find((s) => s.sector === 1)?.units || 0)
  const api = cos.map((c, i) => round(apiRevenue(c) + apiRevenue(half.companies[i])))
  const cards = cos.map((c) => c.sold || 0)
  const forks = cos.map((c) => c.forks),
    community = cos.map((c) => c.communityForks || 0)
  return { units, api, forks, cards, community, allForks: forks.map((n, i) => n + community[i]) }
}
export function takeOver(g: Match, seat: number, mode: Behavior): Match {
  if (!g.companies[seat] || g.turn % 2 !== 0) throw Error('请选择接手公司和年份')
  const choose = <T extends Player>(p: T, i: number) => ({ ...p, bot: i !== seat })
  return {
    ...g,
    companies: g.companies.map(choose),
    chosen: g.chosen.map(choose),
    handoff: { seat, year: yearOf(g) - 1, mode },
  }
}
