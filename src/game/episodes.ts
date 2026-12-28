import { DOSSIERS } from './dossiers'
import { round } from './math'
import type { Company, Episode, Match, Model, Scenario } from './types'

// 每个挑战都从正常世界的某一轮接手，不修改角色加成或胜利规则。
// 同一条件在多轮内反复达到仍只计一星，已达标不会因版本下架而丢失。
export const WINDOW = 6
type Point = { was: Company; now: Company; newModels: Model[]; profit: number }
export type Objective = {
  title: string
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
  tip: string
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
    tip: '先研究推理分支的策略网络和逻辑数据。发布模型后，对照能力评测和客户份额，看看报价是否合适。',
    objectives: [
      {
        title: '新模型的最高推理能力',
        target: 76,
        value: (p) => Math.max(0, ...p.newModels.map((m) => m.stat[2])),
      },
      { title: '接手后新增技术分', target: 32, accumulate: true, value: sum('tech') },
      { title: '单轮科研编程客户份额', target: 38, unit: '%', value: (p) => share(p, 4) },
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
    tip: '扩建集群后，先查看外部采购的出价上限，再以较低的价格挂牌试卖。训练和服务都占用算力，记得错开高峰。',
    objectives: [
      { title: '自有算力集群达到', target: 4, unit: '级', value: (p) => p.now.cluster + 1 },
      { title: '实际售出算力', target: 20, unit: '点', accumulate: true, value: sum('hosted') },
      { title: '营业利润为正', target: 5, unit: '轮', accumulate: true, value: (p) => Number(p.profit > 0) },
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
    tip: '尽早发出合作邀请，也可以接受对方的邀约。投标前核对采购门槛和许可偏好，中标后要在下轮交付。',
    objectives: [
      { title: '新达成的商业合作', target: 2, unit: '份', accumulate: true, value: sum('deals') },
      {
        title: '企业办公、科研编程同时在售新版本',
        target: 2,
        unit: '款',
        value: (p) => breadth(p.newModels.filter((m) => m.sector >= 3)),
      },
      { title: '新赢得的采购合同', target: 2, unit: '份', accumulate: true, value: sum('tenders') },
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
    tip: '搜索助手客户看重语言和效率。先通过商业 API 推出一款模型，再用它的权重训练下一款，节省训练成本。',
    objectives: [
      {
        title: '新搜索助手的最高语言能力',
        target: 85,
        value: (p) => Math.max(0, ...p.newModels.filter((m) => m.sector === 1).map((m) => m.stat[1])),
      },
      {
        title: '同时经营的新版 API',
        target: 3,
        unit: '款',
        value: (p) => breadth(p.newModels.filter((m) => m.license === 'api')),
      },
      { title: '单轮搜索助手客户份额', target: 42, unit: '%', value: (p) => share(p, 1) },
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
    tip: '模型达到可靠性要求后，花行动点申请可靠性认证。认证只对当前版本有效，刚通过认证的产品可以先调价，晚些再换代。',
    objectives: [
      {
        title: '新模型的最高可靠性',
        target: 100,
        value: (p) => Math.max(0, ...p.newModels.map((m) => m.stat[4])),
      },
      { title: '新增可靠性认证', target: 3, unit: '次', accumulate: true, value: sum('audits') },
      { title: '接手后新增治理分', target: 40, accumulate: true, value: sum('civic') },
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
    tip: '同时推出几款开源模型，根据需求决定哪些继续在售。开发者日需要 1 轮筹备，期间可以开放旧版。',
    objectives: [
      {
        title: '同时提供的新版开源模型',
        target: 3,
        unit: '款',
        value: (p) => breadth(p.newModels.filter((m) => m.license === 'open')),
      },
      { title: '新举办的开发者日', target: 2, unit: '次', accumulate: true, value: sum('meetups') },
      { title: '接手后新增生态分', target: 40, accumulate: true, value: sum('eco') },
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
    tip: '先推广现有的热销产品，再考虑换代。用微型和标准版满足不同预算，面向企业和工业客户时可以选择私有部署。',
    objectives: [
      {
        title: '新版产品同时在售的参数规模',
        target: 3,
        unit: '种',
        value: (p) => new Set(p.newModels.map((m) => m.size)).size,
      },
      {
        title: '同时在售的新版私有部署产品',
        target: 2,
        unit: '款',
        value: (p) => breadth(p.newModels.filter((m) => m.license === 'private')),
      },
      { title: '单轮营业利润', target: 50, unit: 'M', value: (p) => p.profit },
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
    tip: '推理能力和低价份额两项目标可以分轮完成。先推出推理能力强的模型，再用它训练小模型。降价前先看服务成本和对手报价。',
    objectives: [
      {
        title: '新科研编程模型的推理能力',
        target: 110,
        value: (p) => Math.max(0, ...p.newModels.filter((m) => m.sector === 4).map((m) => m.stat[2])),
      },
      {
        title: '新版科研编程报价 ≤ ¥7 时的份额',
        target: 32,
        unit: '%',
        value: (p) => (p.newModels.some((m) => m.sector === 4 && m.price <= 7) ? share(p, 4) : 0),
      },
      { title: '公司营业利润为正', target: 4, unit: '轮', accumulate: true, value: (p) => Number(p.profit > 0) },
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
