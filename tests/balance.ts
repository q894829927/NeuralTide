import { newMatch, resolve } from '../src/game/engine'
import { botOrders, focus } from '../src/game/bot'
import { goals, score, finishedStage } from '../src/game/economy'
import { FACTIONS, ROUTE_KEYS, SCENARIOS } from '../src/game/catalog'
import type { Config, Scenario, Route } from '../src/game/types'
import { ADJACENT, connected } from '../src/game/cities'
import { yearOf, AGI_STAGE } from '../src/game/history'
import { round, rng, shuffled, sum } from '../src/game/math'

const n = Number(process.argv[2] || 30),
  speed = Number(process.argv[3] || 2) as Config['speed']
const first = Number(process.env.FROM || 0),
  fixed = process.argv.includes('fixed')
const seats = Number(process.argv[5] || 4),
  origins = process.argv.includes('origins')
if (fixed && seats !== 4) throw Error('强制路线对照需要四个席位')
let size = 0
const scenarios = Object.keys(SCENARIOS) as Scenario[]
const all: any[] = [],
  calendar: Record<string, number> = {},
  results: Record<string, number> = {}
let cities = 0,
  links = 0,
  alliances = 0,
  contests = 0,
  rescued = 0,
  winter = 0,
  bubble = 0,
  changes = 0,
  changed = 0
const stamps = new Set<string>()
for (let i = first; i < n + first; i++) {
  const seed = 'replay-' + i,
    sc = scenarios[i % scenarios.length]
  const intent = shuffled(ROUTE_KEYS, rng(seed + '/intent'))
  let g = newMatch({ origins, scenario: sc, seed, speed, seats, difficulty: 'normal' }, [])
  while (g.turn < 0)
    g = resolve(
      g,
      g.companies.map((c) => botOrders(g, c.id))
    )
  const strategies = g.companies.map(() => [] as Route[]),
    initial = g.companies.map((c) => c.style)
  while (!g.finish) {
    const plans = g.companies.map((c, j) => {
      const route = fixed ? intent[j] : focus(g, c),
        past = strategies[j].at(-1)
      if (past !== route) strategies[j].push(route)
      return botOrders(g, j, fixed ? route : undefined)
    })
    const applications = plans
      .flat()
      .filter((a) => a.kind === 'city')
      .map((a) => a.index)
    cities += applications.length
    contests += applications.length - new Set(applications).size
    g = resolve(g, plans)
    for (const site of g.cities)
      if (site.owner >= 0)
        for (const j of ADJACENT[site.index]) {
          if (j > site.index && connected(g, site.owner, g.cities[j].owner)) {
            links++
            if (site.owner !== g.cities[j].owner) alliances++
          }
        }
  }
  size = Math.max(size, JSON.stringify(g).length)
  const when = g.industry.waves[AGI_STAGE - 1]
  const year = when ? 2012 + Math.floor(when.turn / speed) : '未进入'
  calendar[year] = (calendar[year] || 0) + 1
  results[g.finish.victory] = (results[g.finish.victory] || 0) + 1
  const timeline = g.industry.waves.map((w) => w.id % 3).join('')
  stamps.add(timeline)
  winter += Number(g.industry.diagram.some((d) => d.phase === 'winter'))
  bubble += Number(g.industry.diagram.some((d) => d.phase === 'bubble'))
  for (const c of g.companies) {
    const won = g.finish.shared.includes(c.id),
      route = strategies[c.id].at(-1)!
    const fractions = ROUTE_KEYS.map((k) => c[k] / goals(g)[k])
    rescued += c.rescued
    changes += strategies[c.id].length - 1
    changed += Number(strategies[c.id].length > 1)
    all.push({
      route,
      sc,
      style: initial[c.id],
      f: c.faction,
      win: +won,
      early: yearOf(g),
      rescue: c.rescued,
      tech: c.tech,
      market: c.market,
      eco: c.eco,
      civic: c.civic,
      tests: c.proofs.length,
      ready: +finishedStage(c, route),
      top: Math.max(...fractions) * 100,
      cash: c.cash,
      income: c.profits / (g.turn + 1),
      score: score(g, c),
      offers: c.count,
    })
  }
}
const rows = (items: any[]) => {
  const total = items.length
  return [
    total,
    ...[
      'win',
      'early',
      'rescue',
      'tech',
      'market',
      'eco',
      'civic',
      'tests',
      'ready',
      'top',
      'cash',
      'income',
      'score',
      'offers',
    ].map((k) =>
      round((sum(items.map((x) => x[k])) * (k === 'win' || k === 'ready' ? 100 : 1)) / Math.max(total, 1))
    ),
  ].join(' ')
}
console.log(
  '速度 场次 固定路线 冬天 泡沫 紧急融资 改线公司数 转向次数 历史组合',
  speed,
  n,
  fixed,
  winter,
  bubble,
  rescued,
  changed,
  changes,
  stamps.size
)
console.log(JSON.stringify({ results, calendar, seats, maxSaveChars: size, cities, contests, links, alliances }))
console.log('分组 N 胜率% 年 过桥 技术 商业 生态 治理 试验 前置% 强项% 资金 利润 综合 发布数')
console.log('全部', rows(all))
for (const k of ['route', 'sc', 'style', 'f']) {
  if (k === 'style' && fixed) continue
  for (const v of [...new Set(all.map((x) => x[k]))].sort((a, b) => a - b)) {
    console.log(k === 'f' ? FACTIONS[v].name : v, rows(all.filter((x) => x[k] === v)))
  }
}
