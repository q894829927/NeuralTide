import { newMatch, resolve } from '../src/game/engine'
import { botOrders } from '../src/game/bot'
import { score } from '../src/game/economy'
import { FACTIONS } from '../src/game/catalog'
import { round, sum } from '../src/game/math'
import { lengthOf, turnLabel } from '../src/game/history'
import { FRONTS } from '../src/game/industry'
import type { Config } from '../src/game/types'

const count = +(process.argv[2] || 6),
  quiet = count > 2
const samples: any[] = []
const wins: Record<string, number> = {},
  paths: Record<string, number> = {},
  counts: Record<string, number> = {}
const actual = Array(7).fill(0)
let pioneer = 0,
  dates: Record<string, number> = {}
let winter = 0,
  bubble = 0,
  early = 0,
  missed = 0,
  standards = 0
const start = Date.now()
let firstSeed = Number(process.env.FROM || 0)
for (let i = 0; i < count; i++) {
  const speed = +(process.argv[3] || 2) as 1 | 2 | 3,
    seats = +(process.argv[4] || 4)
  const difficulty = (process.argv[5] || 'normal') as Config['difficulty']
  let g = newMatch(
    {
      scenario: (process.argv[6] || 'standard') as Config['scenario'],
      seed: 'NT-' + (firstSeed + i),
      speed,
      seats,
      difficulty,
    },
    []
  )
  while (!g.finish) {
    const orders = g.companies.map((c) => botOrders(g, c.id))
    for (const a of orders.flat()) {
      counts[a.kind] = (counts[a.kind] || 0) + 1
    }
    const last = g
    g = resolve(g, orders)
    if (!quiet)
      console.log(
        turnLabel(last),
        g.industry.phase,
        g.industry.heat,
        g.industry.risk,
        g.industry.waves.length,
        g.companies
          .map((c) =>
            [c.cash, c.history.at(-1)?.profit, c.techs.length, c.count, c.tech, c.market, c.eco].join('/')
          )
          .join(' | '),
        orders[0].map((x) => x.kind).join(' ')
      )
    if (g.turn >= lengthOf(g)) throw Error('Turn overrun')
  }
  const w = g.companies[g.finish.winner],
    v = g.finish.victory
  if (!quiet)
    console.log(
      g.companies.map((c) => [
        c.name,
        c.style,
        c.tech,
        c.market,
        c.eco,
        c.models.length,
        c.tenders,
        c.firsts,
        c.pivot,
        c.rescued,
        score(g, c),
      ]),
      g.finish,
      g.industry.waves.map((x) => [FRONTS[x.id].name, x.turn, x.pioneer, x.standard?.name])
    )
  for (const x of g.industry.waves) {
    paths[FRONTS[x.id].name] = (paths[FRONTS[x.id].name] || 0) + 1
    actual[Math.floor(x.id / 3)] += x.progress
    pioneer += Number(x.pioneer >= 0)
    const key = String(x.turn / speed)
    dates[key] = (dates[key] || 0) + 1
    standards += Number(!!x.standard)
  }
  winter += Number(g.industry.diagram.some((x) => x.phase === 'winter'))
  bubble += Number(g.industry.diagram.some((x) => x.phase === 'bubble'))
  early += Number(g.turn + 1 < lengthOf(g))
  missed += Number(g.industry.waves.length < 7)
  wins[v] = (wins[v] || 0) + 1
  for (const c of g.companies) {
    samples.push({
      f: c.faction,
      w: c.id === w.id ? 1 : 0,
      win: c.id === w.id ? v : '',
      turn: g.turn + 1,
      cash: c.cash,
      profit: c.profits / (g.turn + 1),
      score: score(g, c),
      invest: c.invested,
      tech: c.tech,
      market: c.market,
      eco: c.eco,
      civic: c.civic,
      proofs: c.proofs.length,
      audits: c.audits,
      models: c.count,
      stock: c.equity,
      users: c.history.at(-1)?.share,
      rescue: c.rescued,
      firsts: c.firsts,
      techs: c.techs.length,
      pivot: c.pivot >= 0 ? 1 : 0,
    })
  }
}
const fields = [
  'w',
  'turn',
  'cash',
  'profit',
  'score',
  'tech',
  'market',
  'eco',
  'civic',
  'proofs',
  'audits',
  'models',
  'stock',
  'users',
  'rescue',
  'firsts',
  'techs',
  'pivot',
]
function stats(a: any[]) {
  return {
    N: a.length,
    ...Object.fromEntries(
      fields.map((k) => [k, Math.round((sum(a.map((s) => s[k])) / (a.length || 1)) * 100) / 100])
    ),
  }
}
console.table(
  Object.fromEntries([
    ['全部', stats(samples)],
    ...FACTIONS.map((f, i) => [f.name, stats(samples.filter((s) => s.f === i))]),
  ])
)
console.log({
  count,
  wins,
  winter,
  bubble,
  early,
  missed,
  standards,
  pioneer,
  actual: actual.map((x) => round(x / count)),
  dates,
  paths,
  counts,
  ms: Date.now() - start,
})
