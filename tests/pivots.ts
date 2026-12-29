// 同一世界、席位和对手轮换五家公司。示例：npx tsx tests/pivots.ts 40 2 4
import { FACTIONS, STANDARD, SEAT_COUNTS } from '../src/game/catalog'
import { newMatch, resolve } from '../src/game/engine'
import { botOrders } from '../src/game/bot'
import { rng, shuffled, range } from '../src/game/math'
import { DOSSIERS } from '../src/game/dossiers'
import { preview } from '../src/game/plan'
import type { Action, Config, Match } from '../src/game/types'

// 追加 --paired 可对每次实际转型再跑一次另一条路线。
// --trio 保留五家测试的对手池和席位，只跑英伟达、苹果和 Hugging Face。
const trio = process.argv.includes('--trio')
const paired = process.argv.includes('--paired')
const together = process.argv.includes('--together')
const hold = process.argv.includes('--hold')
const [count = 40, speed = 2, seats = 4, first = 0] = process.argv.slice(2)
  .filter(s => !['--paired', '--together', '--hold', '--trio'].includes(s)).map(Number)
if (![count, speed, seats, first].every(Number.isInteger) || count < 1 || first < 0 ||
    !SEAT_COUNTS.includes(seats) || ![1, 2, 3].includes(speed)) throw Error('参数为样本组数、局速、席位数和起始组号')
const firms = [3, 19, 16, 11, 15]
const tested = trio ? [3, 19, 15] : firms
const pool = range(FACTIONS.length).filter(f => !firms.includes(f))
if (together && (seats !== tested.length || paired)) throw Error(`同场请用 ${tested.length} 席，不叠加单席换线`)
// 独立的“不转型”对照。只在这个实验进程屏蔽被测公司的转型选项，让电脑正常安排省下的行动。
if (hold && paired) throw Error('不转型对照不能同时换线')
const canPivot = DOSSIERS.map(d => d.ready)
if (hold) for (const f of tested) DOSSIERS[f] = { ...DOSSIERS[f], ready: () => false }
function startGame(seed: string, lineup: number[]) {
  return newMatch({ ...STANDARD, seed, seats, speed: speed as Config['speed'] },
    lineup.map(faction => ({ faction, name: FACTIONS[faction].name, bot: true })))
}
for (let i = first; i < first + count; i++) {
  const seed = 'pivots-' + speed + '-' + seats + '-' + i
  if (together) {
    // 三家每六局遍历全部座次。五家沿用原来的循环顺序，便于与历史记录配对。
    const order = trio && Math.floor(i / 3) % 2 ? [...tested].reverse() : tested
    const offset = i % order.length
    let g = startGame(seed, [...order.slice(offset), ...order.slice(0, offset)])
    while (!g.finish) g = resolve(g, g.companies.map(c => botOrders(g, c.id)))
    const { shared, victory } = g.finish
    for (const c of g.companies) console.log(JSON.stringify({ seed, faction: c.faction, seat: c.id,
      pivot: c.pivot, win: shared.includes(c.id) ? 1 / shared.length : 0, victory, rounds: g.turn }))
    continue
  }
  const others = shuffled(pool, rng(seed + '/others')).slice(0, seats - 1)
  const seat = i % seats
  for (const faction of tested) {
    const lineup = others.slice()
    lineup.splice(seat, 0, faction)
    const start = startGame(seed, lineup)
    let alternate: ReturnType<typeof finish> | undefined
    // 从转型前的同一快照只改一次选择。其他席位原封不动，本席后续动作只移除不再合法的部分。
    function finish(g: Match, compare: boolean, initial?: Action[][]) {
      let ready = 0, turn = 0, active = 0
      while (!g.finish) {
        const round = g.turn + 1
        const orders = initial ?? g.companies.map(c => botOrders(g, c.id))
        initial = undefined
        if (compare && g.companies[seat].pivot < 0) {
          const at = orders[seat].findIndex(a => a.kind === 'pivot')
          const pick = orders[seat][at]
          if (pick?.kind === 'pivot') {
            const other = orders.slice()
            const plan = orders[seat].slice(0, at)
            plan.push({ kind: 'pivot', index: 1 - pick.index })
            for (const a of orders[seat].slice(at + 1))
              if (!preview(g, seat, [...plan, a]).error) plan.push(a)
            other[seat] = plan
            alternate = finish(g, false, other)
          }
        }
        g = resolve(g, orders)
        const c = g.companies[seat]
        if (!ready && (c.pivot >= 0 || canPivot[faction](c))) ready = round
        if (c.pivot < 0) continue
        if (!turn) turn = round
        const name = DOSSIERS[faction].choices[c.pivot].name
        if (g.reports[seat].advantages?.some(line => line.startsWith(name + ' · '))) active++
      }
      const c = g.companies[seat], { shared, victory } = g.finish
      return { ready, turn, pivot: c.pivot, active, win: shared.includes(seat) ? 1 / shared.length : 0,
        victory, rounds: g.turn, rescues: c.rescued }
    }
    const result = finish(start, paired)
    if (alternate && (result.pivot === alternate.pivot || result.turn !== alternate.turn))
      throw Error('分支与原局转型轮次或选项不匹配')
    console.log(JSON.stringify({ seed, faction, seat, others, ...result, alternate }))
  }
}
