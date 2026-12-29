// 普通难度标准四席。默认三家加一名随机对手，--others 只抽其余 27 家。
// npx tsx tests/partnerships.ts 240 0 [--others]
import assert from 'node:assert/strict'
import { FACTIONS, STANDARD } from '../src/game/catalog'
import { newMatch, resolve } from '../src/game/engine'
import { botOrders } from '../src/game/bot'
import { range, rng, shuffled } from '../src/game/math'
import { activePacts, meetupCost } from '../src/game/plan'
import { pactBetween } from '../src/game/relations'
import { dgxPower } from '../src/game/gpu'

const others = process.argv.includes('--others')
const [count = 40, first = 0] = process.argv.slice(2).filter(x => x !== '--others').map(Number)
if (!Number.isInteger(count) || count < 1 || !Number.isInteger(first) || first < 0) throw Error('参数为局数和起始编号')
const trio = [3, 15, 19]
const pool = range(FACTIONS.length).filter(f => !trio.includes(f))
for (let i = first; i < first + count; i++) {
  const seed = (others ? 'pact-others-' : 'pact-use-') + i
  const draw = shuffled(pool, rng(seed + '/other'))
  const lineup = shuffled(others ? draw.slice(0, 4) : [...trio, draw[0]], rng(seed + '/seats'))
  let g = newMatch({ ...STANDARD, speed: 2, seats: 4, seed },
    lineup.map(faction => ({ faction, name: FACTIONS[faction].name, bot: true })))
  let regular = 0, renew = 0, full = 0, max = 0, active = 0
  let hub = 0, hit = 0, credit = 0, ap = 0, dgx = 0
  const by = { research: 0, cloud: 0, channel: 0 }
  const streak = new Map<string, number>()
  while (!g.finish) {
    const old = g
    const orders = g.companies.map(c => botOrders(g, c.id))
    active += g.pacts.length
    g = resolve(g, orders)
    for (const p of g.pacts) {
      const prior = pactBetween(old, p.from, p.to)
      const pair = p.from + '-' + p.to
      if (!prior) {
        regular++
        streak.set(pair, 0)
      } else if (p.end > prior.end) {
        assert.deepEqual(p, { ...prior, end: prior.end + 3 })
        renew++
        by[p.deal]++
        if ([p.from, p.to].some(id => activePacts(old, id).length === 2)) full++
        const n = (streak.get(pair) ?? 0) + 1
        streak.set(pair, n)
        max = Math.max(max, n)
      }
    }
    for (const c of g.companies) {
      assert.ok(activePacts(g, c.id).length <= 2)
      if (c.faction !== 3 && dgxPower(c.cards ?? [])) dgx++
      if (c.faction === 19 && g.reports[c.id].advantages?.some(s => s.includes('端侧') && s.includes('老客户'))) ap++
      if (c.faction !== 15) continue
      const model = orders[c.id].find(a => a.kind === 'meetup')?.recommend
      if (!model || !old.companies.some(x => x.id !== c.id && x.opened.some(m => m.id === model))) continue
      hub++
      if (g.community?.some(w => w.turn === old.turn && w.model === model)) {
        hit++
        if (meetupCost(c) === 3) credit++
      }
    }
  }
  assert.equal(g.companies.reduce((n, c) => n + c.deals, 0), 2 * regular)
  console.log(JSON.stringify({ seed, lineup, rounds: g.turn + 1, victory: g.finish.victory,
    regular, renew, full, max, active, by, hub, hit, credit, ap, dgx }))
}
