import type { City, Company, Effect, Match } from './types'
import { yearOf, lengthOf } from './history'
import { round, range, shuffled, rng } from './math'
import { SECTORS } from './catalog'

// 地标所在的城市固定。行业与分部类型按种子分配，线路是合作关系，不表示地理距离。
export const CITIES = [
  '西雅图',
  '多伦多',
  '伦敦',
  '北京',
  '首尔',
  '旧金山',
  '蒙特利尔',
  '巴黎',
  '杭州',
  '东京',
  '洛杉矶',
  '波士顿',
  '慕尼黑',
  '深圳',
  '新加坡',
]
export const CITY_COLUMNS = 5
export const CITY_YEARS = 12
export const CITIES_OPEN = [2016, 2021, 2026]
export const INVESTMENTS = ['基础预算', '追加 25%', '追加 50%']
type Branch = { name: string; short: string; summary: [string, string]; effects: [Effect, Effect] }
export const BRANCHES: Branch[] = [
  {
    name: '联合实验室',
    short: '实验室',
    summary: ['每轮科研 +2', '每轮科研 +3'],
    effects: [{ lab: 2 }, { lab: 3 }],
  },
  {
    name: '区域算力站',
    short: '算力',
    summary: ['常驻算力 +4', '常驻算力 +6'],
    effects: [{ extraGpu: 4 }, { extraGpu: 6 }],
  },
  {
    name: '技术服务中心',
    short: '服务',
    summary: ['服务成本 −6%，投标评分 +1', '服务成本 −10%，投标评分 +2'],
    effects: [
      { serve: 0.06, tender: 1 },
      { serve: 0.1, tender: 2 },
    ],
  },
  {
    name: '开发者学院',
    short: '社区',
    summary: ['开源吸引力 +10%', '开源吸引力 +16%，每轮科研 +1'],
    effects: [{ open: 0.1 }, { open: 0.16, lab: 1 }],
  },
  {
    name: '合规评测站',
    short: '评测',
    summary: ['新模型可靠性 +4，投标评分 +1', '新模型可靠性 +6，投标评分 +2'],
    effects: [
      { stat: [0, 0, 0, 0, 4], tender: 1 },
      { stat: [0, 0, 0, 0, 6], tender: 2 },
    ],
  },
]
export function cityLayout(seed: string): City[] {
  const random = rng(seed + '/cities')
  const types = shuffled(range(5), random),
    offsets = shuffled(range(5), random)
  // 每个领域有三种不同机会，每种分部也恰好有三座城市。
  const choices = range(15).map((i) => ({
    sector: i % 5,
    type: types[((i % 5) + offsets[Math.floor(i / 5)]) % 5],
  }))
  return shuffled(choices, random).map((item, index) => ({ ...item, index, owner: -1, end: 0 }))
}
export const ADJACENT = CITIES.map((_, i) =>
  range(CITIES.length).filter(
    (j) =>
      Math.abs(j - i) === CITY_COLUMNS ||
      (Math.abs(j - i) === 1 && Math.floor(i / CITY_COLUMNS) === Math.floor(j / CITY_COLUMNS))
  )
)
export const cityLimit = (g: Match) => CITIES_OPEN.filter((y) => yearOf(g) >= y).length
export const offices = (g: Match, owner: number) => g.cities.filter((site) => site.owner === owner)
export function connected(g: Match, owner: number, other: number) {
  return (
    owner >= 0 &&
    other >= 0 &&
    (owner === other ||
      g.pacts.some((p) => (p.from === owner && p.to === other) || (p.from === other && p.to === owner)))
  )
}
export function linked(g: Match, site: City, owner = site.owner) {
  return ADJACENT[site.index].some((k) => connected(g, owner, g.cities[k].owner))
}
export const branchAppeal = (links: boolean) => (links ? 1.2 : 1.1)
export const investmentCost = (g: Match, held: number, tier: number) => {
  const phase = g.industry.phase
  const cycle = phase === 'winter' ? 0.8 : phase === 'bubble' ? 1.2 : 1
  return Math.round([26, 52, 88][Math.min(held, 2)] * cycle * (0.6 + g.config.speed * 0.4) * (1 + 0.25 * tier))
}
export function cityOffer(g: Match, c: Company, site: City, tier: number) {
  const held = offices(g, c.id),
    limit = cityLimit(g)
  const model = c.models.find((m) => m.sector === site.sector)
  const cost = investmentCost(g, held.length, tier)
  // 预算分有上限。更强的在售模型有机会以较低预算胜出。
  const value = round((model?.quality || 0) + tier * 5)
  const reason =
    site.owner >= 0
      ? '已有公司入驻'
      : lengthOf(g) - g.turn < 2 || g.finish
        ? (g.finish ? '经营已结束' : '已到最后一轮，分部来不及生效')
        : held.length >= limit
          ? limit === 3
            ? '已拥有三处分部'
            : CITIES_OPEN[limit] + ' 年开放' + (limit === 0 ? '首个' : '下个') + '名额'
          : held.some((x) => x.sector === site.sector)
            ? '本公司已在该领域设立分部'
            : !model
              ? '需有在售的' + SECTORS[site.sector].name + '模型'
              : cost > c.cash
                ? '资金还差 ' + Math.ceil(cost - c.cash) + 'M'
                : ''
  return { value, reason, model, cost }
}
