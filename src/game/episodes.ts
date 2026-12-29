import { DOSSIERS } from './dossiers'
import { round } from './math'
import type { Company, Episode, Match, Model, Scenario } from './types'

// 每个挑战都从正常世界的某一轮接手，不修改角色加成或胜利规则。
// 同一条件在多轮内反复达到仍只计一星，已达标不会因版本下架而丢失。
export const WINDOW = 6
type Point = { was: Company; now: Company; newModels: Model[]; profit: number }
export type Objective = {
  title: string
  tip: string
  target: number
  unit?: string
  accumulate?: boolean
  value: (p: Point) => number
}
type EpisodeSpec = {
  tier: 'intro' | 'standard' | 'challenge'
  focus: string
  title: string
  year: number
  seed: string
  scenario: Scenario
  roster: number[]
  fact: [number, string, string]
  question: string
  objectives: Objective[]
}
const fact = (f: number, i: number) => DOSSIERS[f].facts[i]
const share = (p: Point, sector: number) => p.now.sales.find((s) => s.sector === sector)?.share || 0
const breadth = (xs: Model[]) => new Set(xs.map((m) => m.sector)).size
const sum =
  (key: 'tech' | 'civic' | 'eco' | 'meetups' | 'deals' | 'tenders' | 'hosted' | 'audits') =>
  ({ now, was }: Point) =>
    Math.max(0, now[key] - was[key])
export const EPISODES: EpisodeSpec[] = [
  {
    title: '棋盘之外',
    tier: 'intro',
    focus: '技术研究与产品定价',
    year: 2015,
    seed: 'BOARD-16',
    scenario: 'standard',
    roster: [1, 20, 0, 8],
    fact: fact(1, 0),
    question: '研究团队在围棋比赛中验证了搜索算法。接下来，怎样把搜索和规划技术用于科研编程，吸引付费客户？',
    objectives: [
      {
        title: '新模型的最高推理能力',
        tip: '在模型工坊选择科研编程，试试「冲击评测」。看雷达图上的推理分，再决定是否发布。',
        target: 76,
        value: (p) => Math.max(0, ...p.newModels.map((m) => m.stat[2])),
      },
      { title: '接手后新增技术分', tip: '去研究院完成研究，首次攻克一项技术还能多得技术分。', target: 32, accumulate: true, value: sum('tech') },
      { title: '单轮科研编程客户份额', tip: '查看科研编程的竞品报价，试算降价或推广对份额的影响。', target: 38, unit: '%', value: (p) => share(p, 4) },
    ],
  },
  {
    title: '集群生意',
    tier: 'standard',
    focus: '算力扩建与交易',
    year: 2016,
    seed: 'RACK-16',
    scenario: 'silicon',
    roster: [3, 1, 13, 21, 12, 19],
    fact: fact(3, 0),
    question: '芯片供应充足，客户也能自建机房。你会把闲置算力租给同行，还是留给自己训练模型？',
    objectives: [
      { title: '自有算力集群达到', tip: '在算力中心扩建自有集群，短租不会提高集群等级。', target: 4, unit: '级', value: (p) => p.now.cluster + 1 },
      { title: '实际售出算力', tip: '对照外部采购的出价上限，将闲置的自有算力挂牌出售。', target: 20, unit: '点', accumulate: true, value: sum('hosted') },
      { title: '营业利润为正', tip: '在资金页核对营业利润，优先调整亏损产品的报价。', target: 5, unit: '轮', accumulate: true, value: (p) => Number(p.profit > 0) },
    ],
  },
  {
    title: '云上的盟友',
    tier: 'standard',
    focus: '商业合作与招标',
    year: 2019,
    seed: 'CLOUD-19',
    scenario: 'enterprise',
    roster: [13, 0, 1, 21, 20],
    fact: fact(0, 0),
    question: '云服务商和模型公司准备联手。你能找到合适的伙伴，在企业办公和科研编程两个领域同时推出新产品吗？',
    objectives: [
      { title: '新达成的商业合作', tip: '在商务会馆发出合作邀请，也可以直接接受同行的邀约。', target: 2, unit: '份', accumulate: true, value: sum('deals') },
      {
        title: '企业办公、科研编程同时在售新版本',
        tip: '分别发布企业办公和科研编程模型，保留两个领域的新版本。',
        target: 2,
        unit: '款',
        value: (p) => breadth(p.newModels.filter((m) => m.sector >= 3)),
      },
      { title: '新赢得的采购合同', tip: '在招标大厅核对评测门槛和许可偏好，调整让价比例比较胜算。', target: 2, unit: '份', accumulate: true, value: sum('tenders') },
    ],
  },
  {
    title: '对话窗口',
    tier: 'intro',
    focus: '产品迭代与市场竞争',
    year: 2020,
    seed: 'PROMPT-20',
    scenario: 'standard',
    roster: [0, 1, 8, 13, 2, 9],
    fact: fact(0, 1),
    question: '对话产品开始流行。你打算用同一个基础模型推出多款 API，还是先集中预算做好搜索助手？',
    objectives: [
      {
        title: '新搜索助手的最高语言能力',
        tip: '选择搜索助手，比较各方案的语言分。需要时可在专家微调中增加文本数据。',
        target: 85,
        value: (p) => Math.max(0, ...p.newModels.filter((m) => m.sector === 1).map((m) => m.stat[1])),
      },
      {
        title: '同时经营的新版 API',
        tip: '选择商业 API，在不同领域发布新版本并保持在售。',
        target: 3,
        unit: '款',
        value: (p) => breadth(p.newModels.filter((m) => m.license === 'api')),
      },
      { title: '单轮搜索助手客户份额', tip: '在市场对照搜索助手的竞品报价，试算不同价格下的份额。', target: 42, unit: '%', value: (p) => share(p, 1) },
    ],
  },
  {
    title: '可靠性的代价',
    tier: 'standard',
    focus: '可靠性认证与治理',
    year: 2022,
    seed: 'TRUST-22',
    scenario: 'winter',
    roster: [4, 0, 1, 13, 22, 20],
    fact: fact(4, 0),
    question: '资金紧张，客户又看重可靠性。你会先为哪些模型申请认证？怎样收回这笔投入？',
    objectives: [
      {
        title: '新模型的最高可靠性',
        tip: '在专家微调中多分配审校数据，发布前核对可靠性分数。',
        target: 100,
        value: (p) => Math.max(0, ...p.newModels.map((m) => m.stat[4])),
      },
      { title: '新增可靠性认证', tip: '去交易市场为达标的产品申请可靠性认证。换代后新版本需要重新认证。', target: 3, unit: '次', accumulate: true, value: sum('audits') },
      { title: '接手后新增治理分', tip: '争取更多客户使用已认证产品，也可通过签约合作获得治理分。', target: 40, accumulate: true, value: sum('civic') },
    ],
  },
  {
    title: '开放权重',
    tier: 'standard',
    focus: '开源生态与社区',
    year: 2023,
    seed: 'COMMONS-23',
    scenario: 'public',
    roster: [2, 0, 1, 7, 15, 6, 11, 18],
    fact: fact(2, 1),
    question: '八家公司都想吸引同一批开发者。怎样让他们持续使用你的开源模型，又能留够资金训练下一代模型？',
    objectives: [
      {
        title: '同时提供的新版开源模型',
        tip: '在不同领域选择「开源扩散」，保留已发布的开源版本。',
        target: 3,
        unit: '款',
        value: (p) => breadth(p.newModels.filter((m) => m.license === 'open')),
      },
      { title: '新举办的开发者日', tip: '在商务会馆的开发者社区举办开发者日，注意下次可举办的时间。', target: 2, unit: '次', accumulate: true, value: sum('meetups') },
      { title: '接手后新增生态分', tip: '吸引更多开源用户，也可以在模型谱系中开放旧版的权重。', target: 40, accumulate: true, value: sum('eco') },
    ],
  },
  {
    title: '一族多型',
    tier: 'challenge',
    focus: '多规格与私有部署',
    year: 2024,
    seed: 'SIZES-24',
    scenario: 'enterprise',
    roster: [6, 8, 9, 10, 11, 12, 16],
    fact: fact(6, 1),
    question: '同一系列的模型既要适合预算有限的设备厂商，也要满足大客户的部署要求。你会怎样搭配参数规模和部署方式？',
    objectives: [
      {
        title: '新版产品同时在售的参数规模',
        tip: '在专家微调中为不同领域选用不同规模。换代前检查会不会失去一种规模。',
        target: 3,
        unit: '种',
        value: (p) => new Set(p.newModels.map((m) => m.size)).size,
      },
      {
        title: '同时在售的新版私有部署产品',
        tip: '在两个不同领域选择私有部署，让两个新版本同时在售。',
        target: 2,
        unit: '款',
        value: (p) => breadth(p.newModels.filter((m) => m.license === 'private')),
      },
      { title: '单轮营业利润', tip: '在市场试算不同报价，优先提高热销产品的贡献。', target: 50, unit: 'M', value: (p) => p.profit },
    ],
  },
  {
    title: '推理降价战',
    tier: 'challenge',
    focus: '成本控制与价格竞争',
    year: 2025,
    seed: 'PRICE-25',
    scenario: 'winter',
    roster: [5, 0, 1, 2, 4, 6, 7, 14],
    fact: fact(5, 1),
    question: '小模型也能处理复杂的推理任务，同行开始降价。你能靠低价争取科研编程客户，同时保持盈利吗？',
    objectives: [
      {
        title: '新科研编程模型的推理能力',
        tip: '先发布推理能力强的科研编程模型，低价份额可以留到下一轮争取。',
        target: 110,
        value: (p) => Math.max(0, ...p.newModels.filter((m) => m.sector === 4).map((m) => m.stat[2])),
      },
      {
        title: '新版科研编程报价 ≤ ¥7 时的份额',
        tip: '试试用知识蒸馏降低成本，在目标报价下比较科研编程的预计份额。',
        target: 32,
        unit: '%',
        value: (p) => (p.newModels.some((m) => m.sector === 4 && m.price <= 7) ? share(p, 4) : 0),
      },
      { title: '公司营业利润为正', tip: '在资金页核对营业利润，降价时留意服务成本。', target: 4, unit: '轮', accumulate: true, value: (p) => Number(p.profit > 0) },
    ],
  },
]
export function advanceEpisode(prev: Match, next: Match) {
  const e = prev.episode
  if (!e || e.elapsed >= WINDOW) return
  const was = prev.companies[0],
    now = next.companies[0]
  const point = {
    was,
    now,
    newModels: now.models.filter((m) => m.released >= e.first),
    profit: next.reports[0].profit,
  }
  const progress = EPISODES[e.id].objectives.map((obj, i) => {
    const value = obj.value(point)
    return round(obj.accumulate ? e.progress[i] + value : Math.max(e.progress[i], value))
  })
  next.episode = { ...e, elapsed: e.elapsed + 1, progress }
}
export function stars(e: Episode) {
  return EPISODES[e.id].objectives.filter((goal, i) => e.progress[i] >= goal.target).length
}
