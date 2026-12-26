import { newMatch, resolve } from './engine'
import { botOrders } from './bot'
import { EPISODES } from './episodes'
import { FACTIONS, STANDARD } from './catalog'

// 只在单人菜单调用。接手前的经营也使用正式结算引擎，保留真实的版本、合作和采购记录。
export function startEpisode(id: number) {
  const item = EPISODES[id]
  const { seed, scenario, roster } = item
  const g0 = newMatch(
    { ...STANDARD, seed, scenario, seats: roster.length, speed: 2 },
    roster.map((faction, i) => ({ faction, name: FACTIONS[faction].name, bot: i !== 0 }))
  )
  let g = g0
  const first = (item.year - 2012) * g.config.speed
  while (g.turn < first)
    g = resolve(
      g,
      g.companies.map((c) => botOrders(g, c.id))
    )
  g.episode = { id, first, elapsed: 0, progress: item.objectives.map(() => 0) }
  return g
}
