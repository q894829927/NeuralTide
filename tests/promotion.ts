// 固定初始局面，只撤去 OpenAI 用完 3 点行动后追加的免费推广。下一轮起所有公司重新决策。
import assert from 'node:assert/strict'
import { newMatch, resolve } from '../src/game/engine'
import { botOrders } from '../src/game/bot'
import { FACTIONS, SCENARIOS } from '../src/game/catalog'
import { AP, preview } from '../src/game/plan'
import type { Match, Scenario } from '../src/game/types'

const first = Number(process.argv[2] ?? 7300)
const count = Number(process.argv[3] ?? 100)
const scenarios = Object.keys(SCENARIOS) as Scenario[]
const company = FACTIONS.findIndex((f) => f.name === 'OpenAI')

function play(initial: Match, id: number, remove: boolean) {
  let g = initial
  let rounds = 0
  while (!g.finish) {
    const plans = g.companies.map((c) => botOrders(g, c.id))
    if (plans[id].some((a) => a.kind === 'promote')) {
      const plan = preview(g, id, plans[id])
      assert(!plan.error)
      let spent = 0
      const kept = plan.rows.filter(({ action, ap }) => {
        const drop = action.kind === 'promote' && !ap && spent === AP
        spent += ap
        return !drop
      })
      if (kept.length < plan.rows.length) {
        rounds++
        if (remove) {
          plans[id] = kept.map((r) => r.action)
          assert(!preview(g, id, plans[id]).error)
        }
      }
    }
    g = resolve(g, plans)
  }
  return { rounds, win: g.finish.shared.includes(id) ? 1 / g.finish.shared.length : 0 }
}

const results = { games: 0, affected: 0, withPromotion: 0, withoutPromotion: 0, gained: 0, lost: 0 }
for (let i = first; i < first + count; i++) {
  const seed = 'replay-' + i
  const scenario = scenarios[i % scenarios.length]
  for (const speed of [1, 2, 3] as const) {
    for (const origins of [false, true]) {
      const start = newMatch({ seed, scenario, speed, seats: 8, difficulty: 'normal', origins }, [])
      const id = start.companies.findIndex((c) => c.faction === company)
      if (id < 0) continue
      const normal = play(start, id, false)
      const alt = normal.rounds ? play(start, id, true) : normal
      results.games++
      if (normal.rounds) results.affected++
      results.withPromotion += normal.win
      results.withoutPromotion += alt.win
      if (normal.win > alt.win) results.gained++
      if (normal.win < alt.win) results.lost++
      console.log(JSON.stringify({ seed, speed, origins, normal, alt }))
    }
  }
}
console.log(JSON.stringify(results))
