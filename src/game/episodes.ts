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
    year: 2015,
    seed: 'BOARD-16',
    scenario: 'standard',
    roster: [1, 20, 0, 8],
    fact: fact(1, 0),
    question: '研究团队看好搜索与规划。你能否把一次公开演示变成有人付费的科研产品？',
    tip: '进入推理分支，试试策略网络和逻辑数据。赢下能力评测后，回到市场看看客户是否愿意接受你的定价。',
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
    year: 2016,
    seed: 'RACK-16',
    scenario: 'silicon',
    roster: [3, 1, 13, 21, 12, 19],
    fact: fact(3, 0),
    question: '芯片供给充裕，客户可以自建机房。把闲置算力卖给对手，会不会比自己训练更赚钱？',
    tip: '扩建后按低价挂牌试探需求，查看外部采购的出价上限。服务与训练都会占用算力，适合错峰安排。',
    objectives: [
      { title: '自有算力集群达到', target: 4, unit: '级', value: (p) => p.now.cluster + 1 },
      { title: '实际售出算力', target: 20, unit: '点', accumulate: true, value: sum('hosted') },
      { title: '营业利润为正', target: 5, unit: '轮', accumulate: true, value: (p) => Number(p.profit > 0) },
    ],
  },
  {
    title: '云上的盟友',
    year: 2019,
    seed: 'CLOUD-19',
    scenario: 'enterprise',
    roster: [13, 0, 1, 21, 20],
    fact: fact(0, 0),
    question: '算力平台与模型公司联手，最终客户到底归谁？试着同时在企业与科研两大市场站稳脚跟。',
    tip: '提前发出合作邀请或接受来信。看准采购合同的门槛和许可偏好，中标后要在下轮交付。',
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
    year: 2020,
    seed: 'PROMPT-20',
    scenario: 'standard',
    roster: [0, 1, 8, 13, 2, 9],
    fact: fact(0, 1),
    question: '从开发者接口走向大众产品。把一个基础语言模型拆成多个服务，还是集中预算占领搜索入口？',
    tip: '搜索助手重视语言和效率。先推出有优势的模型，再用它的权重降低下一轮的训练成本。渠道选择商业 API。',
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
    year: 2022,
    seed: 'TRUST-22',
    scenario: 'winter',
    roster: [4, 0, 1, 13, 22, 20],
    fact: fact(4, 0),
    question: '市场资金紧张。怎样向谨慎的客户证明，提高模型可靠性、通过审查也能带来商业回报？',
    tip: '先让模型的可靠性达标，再用行动点申请可靠性认证。认证仅对当前版本有效，及时调价比急于替换刚认证的产品更划算。',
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
    year: 2023,
    seed: 'COMMONS-23',
    scenario: 'public',
    roster: [2, 0, 1, 7, 15, 6, 11, 18],
    fact: fact(2, 1),
    question: '八家公司共用一个开发者社区。怎样让开发者持续使用你的开源模型，同时留够训练下一代模型的资金？',
    tip: '同时提供多个开源版本，只把有需求的产品留在线上。开发者日需要 1 轮筹备，期间可以开放旧版。',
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
    year: 2024,
    seed: 'SIZES-24',
    scenario: 'enterprise',
    roster: [6, 8, 9, 10, 11, 12, 16],
    fact: fact(6, 1),
    question: '同一系列模型既要照顾端侧的小预算，又要拿下大客户，该如何搭配参数规模与部署方式？',
    tip: '先推广现有热销产品再迭代，用微型和标准版适配不同预算。私有部署适合企业与工业客户。',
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
    year: 2025,
    seed: 'PRICE-25',
    scenario: 'winter',
    roster: [5, 0, 1, 2, 4, 6, 7, 14],
    fact: fact(5, 1),
    question: '推理能力下放到小模型后，同行势必掀起价格战。你能否兼顾低价服务与高能力？',
    tip: '推理能力和低价份额可以分轮达成。可以先发布高能力版本，再基于它训练小模型。注意服务成本和对手报价。',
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
