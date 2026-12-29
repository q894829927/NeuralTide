// 与上次苹果复测使用相同的世界。每局输出一行，切换打法只影响测试席。
// npx tsx tests/ecosystems.ts 100 2 4 0 19 auto
import { newMatch, resolve } from '../src/game/engine'
import { botOrders } from '../src/game/bot'
import { FACTIONS, STANDARD, SEAT_COUNTS } from '../src/game/catalog'
import { finishedStage } from '../src/game/economy'
import { range, rng, shuffled } from '../src/game/math'
import type { Config } from '../src/game/types'

const [size = '40', pace = '2', players = '4', start = '0', target = '19', mode = 'auto'] = process.argv.slice(2)
const [count, speed, seats, first] = [size, pace, players, start].map(Number)
const roster = [19, 2, 15, 0]
const table = target === 'table', field = target === 'field', faction = Number(target)
if (![count, speed, seats, first].every(Number.isInteger) || count < 1 || first < 0 ||
    !SEAT_COUNTS.includes(seats) || ![1, 2, 3].includes(speed) ||
    (table ? seats !== roster.length : !field && !FACTIONS[faction]) ||
    !['auto', 'open', 'api', 'mixed'].includes(mode) || ((table || field) && mode !== 'auto'))
  throw Error('参数为局数、节奏、席位、起始组、公司编号（或 table / field）、打法（auto / open / api / mixed）')
const forced = mode === 'auto' ? undefined : mode as 'open' | 'api' | 'mixed'
const pool = range(FACTIONS.length).filter(f => ![3, 19, 16, 11, 15, faction].includes(f))
for (let i = first; i < first + count; i++) {
  const seed = (table ? 'eco-table-' : field ? 'eco-field-' : 'pivots-') + speed + '-' + seats + '-' + i
  const seat = i % seats
  const lineup = table ? shuffled(roster, rng(seed + '/order')) :
    field ? shuffled(range(FACTIONS.length), rng(seed + '/order')).slice(0, seats) :
      shuffled(pool, rng(seed + '/others')).slice(0, seats - 1)
  if (!field && !table) lineup.splice(seat, 0, faction)
  let g = newMatch({ ...STANDARD, seed, speed: speed as Config['speed'], seats },
    lineup.map(f => ({ faction: f, name: FACTIONS[f].name, bot: true })))
  while (!g.finish) {
    const orders = g.companies.map(c => c.id === seat && forced
      ? botOrders(g, c.id, 'eco', forced) : botOrders(g, c.id))
    g = resolve(g, orders)
  }
  const { victory, shared } = g.finish
  const rows = g.companies.filter(c => table || field || c.id === seat).map(c => {
    const versions = [...c.models, ...c.retired]
    const connected = versions.filter(m => m.apiAdoptions)
    const api = connected.reduce((n, m) => n + (m.apiAdoptions ?? 0), 0)
    const opened = new Set(c.opened.map(m => m.sector)).size
    const linked = new Set(connected.map(m => m.sector)).size
    return { faction: c.faction, seat: c.id, pivot: c.pivot, style: c.style, eco: c.eco, civic: c.civic,
      win: shared.includes(c.id) ? 1 / shared.length : 0, ready: finishedStage(c, 'eco'),
      project: c.project.eco, days: c.meetups, opened, linked, api, versions: connected.length,
      open: c.openCount, community: c.communityForks ?? 0, forks: c.forks, rescues: c.rescued }
  })
  console.log(JSON.stringify({ seed, lineup, mode, rounds: g.turn + 1, victory, rows }))
}
