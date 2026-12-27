// 同一世界保留公司和座次，只互换两家的经营路线。
import { newMatch, resolve } from '../src/game/engine'
import { botOrders } from '../src/game/bot'
import { ROUTE_KEYS, SCENARIOS } from '../src/game/catalog'
import type { Match, Route, Scenario } from '../src/game/types'

const first = Number(process.argv[2] ?? 0)
const worlds = Number(process.argv[3] ?? 50)
const environments = Object.keys(SCENARIOS) as Scenario[]

function contest(start: Match, left: Route, right: Route) {
  let g = start
  while (!g.finish) g = resolve(g, [botOrders(g, 0, left), botOrders(g, 1, right)])
  return g.finish.shared.includes(0) ? 1 / g.finish.shared.length : 0
}

const pairs = ROUTE_KEYS.flatMap((a, i) =>
  ROUTE_KEYS.slice(i + 1).map((b) => ({
    a,
    b,
    winsA: 0,
    winsB: 0,
    sweepA: 0,
    sweepB: 0,
  }))
)

for (let i = first; i < first + worlds; i++) {
  const seed = 'duel-' + i
  const scenario = environments[i % environments.length]
  const start = newMatch({ seed, scenario, speed: 2, seats: 2, difficulty: 'normal' }, [])
  for (const pair of pairs) {
    const { a, b } = pair
    const won = contest(start, a, b) + (1 - contest(start, b, a))
    pair.winsA += won
    pair.winsB += 2 - won
    if (won === 2) pair.sweepA++
    if (won === 0) pair.sweepB++
  }
}
console.log(JSON.stringify({ first, worlds, pairs }))
