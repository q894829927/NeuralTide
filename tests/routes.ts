// 同一初始局面轮换第一个席位的策略。其他席位不知道哪套策略被指定，按局势自行决策。
// n 为每家公司的世界数。第一个席位每组打五次，每组平分最佳名次，不偏向排在前面的策略。
import { newMatch, resolve } from '../src/game/engine'
import { botOrders } from '../src/game/bot'
import { FACTIONS, ROUTE_KEYS, SCENARIOS, SEAT_COUNTS } from '../src/game/catalog'
import type { Config, Route, Scenario } from '../src/game/types'
import { finishedStage, goals, score } from '../src/game/economy'
import { TECH } from '../src/game/research'
import { yearOf } from '../src/game/history'
const n = Number(process.argv[2] || 5),
  pace = Number(process.argv[3] || 2),
  golden = pace === 4,
  speed = (golden ? 1 : pace) as Config['speed']
const arg = process.argv[4] || 'mix',
  offset = Number(process.argv[5] || 0),
  seats = Number(process.argv[6] || 4),
  player = process.argv[7]
const companies = FACTIONS.map((f, i) => ({ name: f.name, i })).filter((f) => !player || f.name === player)
if (
  (!(arg in SCENARIOS) && arg !== 'mix') ||
  ![1, 2, 3].includes(speed) ||
  !SEAT_COUNTS.includes(seats) ||
  !companies.length ||
  n < 1
)
  throw Error('worlds speed(1–4) mix|scenario offset seats [玩家公司名]')
const routes: (Route | undefined)[] = [...ROUTE_KEYS, undefined]
const scenarios = Object.keys(SCENARIOS) as Scenario[]
const columns = (v: number[]) =>
  Object.fromEntries(routes.map((r, k) => [r || 'dynamic', Number(v[k].toFixed(2))]))
const blank = () => routes.map(() => 0)
const byScenario = scenarios.map(() => blank()),
  wins = FACTIONS.map(blank),
  best = blank(),
  unique = blank(),
  outcomes = blank()
const ninth = blank(),
  tenth = blank()
const firstTenth: number[][] = routes.map(() => [])
// 跟踪首席公司在指定路线上的实际进度。终局成绩可以区分差在前置、总分还是二期。
const stages = Object.fromEntries(
  ROUTE_KEYS.map((path) => [
    path,
    { prerequisites: 0, threshold: 0, started: 0, completed: 0, repeatAudits: 0 },
  ])
)
function median(values: number[]) {
  if (!values.length) return null
  const sorted = values.slice().sort((a, b) => a - b)
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2
}
const tops = FACTIONS.map(() => new Set<number>()),
  distinct = FACTIONS.map(() => new Set<number>())
let varies = 0,
  split = 0
for (const { name, i: f } of companies)
  for (let i = offset; i < n + offset; i++) {
    const sc = arg === 'mix' ? (i + f) % scenarios.length : scenarios.indexOf(arg as Scenario)
    const initial = newMatch(
      { scenario: scenarios[sc], seed: 'matchup-' + f + '-' + i, speed, golden, seats, difficulty: 'normal' },
      [{ name, faction: f, bot: !player }]
    )
    const scores = routes.map((route, j) => {
      let g = initial
      let highest = 0
      while (!g.finish) {
        const actions = g.companies.map((x) => botOrders(g, x.id, x.id === 0 ? route : undefined))
        for (const a of actions[0])
          if (a.kind === 'research' && highest < 10) {
            highest = Math.max(highest, TECH[a.tech].level + 1)
            if (highest === 10) firstTenth[j].push(yearOf(g))
          }
        g = resolve(g, actions)
      }
      if (highest >= 9) ninth[j]++
      if (highest === 10) tenth[j]++
      if (route) {
        const c = g.companies[0]
        const row = stages[route]
        if (finishedStage(c, route)) row.prerequisites++
        if (c[route] >= goals(g)[route]) row.threshold++
        if (c.project[route] >= 1) row.started++
        if (c.project[route] === 2) row.completed++
        row.repeatAudits += c.audits - c.sectorsAudited.length
      }
      const won = g.finish.shared.includes(0),
        credit = won ? 1 / g.finish.shared.length : 0
      if (won) {
        wins[f][j] += credit
        byScenario[sc][j] += credit
        outcomes[j] += credit
      }
      if (player)
        console.log(
          initial.config.seed,
          route || 'dynamic',
          g.finish.shared.map((k) => g.companies[k].name).join(' / '),
          g.finish.victory,
          yearOf(g)
        )
      return { won, total: score(g, g.companies[0]) }
    })
    const winning = scores.some((s) => s.won)
    if (winning && scores.some((s) => !s.won)) varies++
    const max = Math.max(...scores.filter((s) => s.won === winning).map((s) => s.total))
    const tie = scores.flatMap((s, j) => (s.won === winning && s.total === max ? [j] : []))
    if (tie.length > 1) split++
    else {
      unique[tie[0]]++
      distinct[f].add(tie[0])
    }
    for (const j of tie) {
      best[j] += 1 / tie.length
      tops[f].add(j)
    }
  }
const worlds = companies.length * n
console.log(
  JSON.stringify({
    speed,
    golden,
    seats,
    offset,
    worlds,
    battles: worlds * routes.length,
    worldsWithChangedOutcome: varies,
    tiedBest: split,
    companiesWithDifferentLeaders: tops.filter((x) => x.size > 1).length,
    companiesWithDistinctLeaders: distinct.filter((x) => x.size > 1).length,
    wins: columns(outcomes),
    stages,
    reachedIX: columns(ninth),
    reachedX: columns(tenth),
    medianYearX: Object.fromEntries(routes.map((r, j) => [r || 'dynamic', median(firstTenth[j])])),
    best: columns(best),
    unique: columns(unique),
    scenarios: Object.fromEntries(scenarios.map((s, i) => [s, columns(byScenario[i])])),
  })
)
console.table(
  companies.map(({ name, i }) => ({ name, worlds: n, ...columns(wins[i]), bestRoutes: tops[i].size }))
)
