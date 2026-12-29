import { ROUTES, ROUTE_KEYS } from '../game/catalog'
import { CORE_LIMIT, projectRatio, projectReason, type projectRivals } from '../game/economy'
import { maxBy, round } from '../game/math'
import { preview } from '../game/plan'
import { ratedQuality } from '../game/products'
import { canHear, counterPlay, sanctioned } from '../game/review'
import type { Action, Company, Match, Route } from '../game/types'
import { activeEpisode } from './Episodes'
import type { GameUI } from './game'

export function rivalAdvice(g: Match, k: Route, c: Company) {
  const blocked = projectReason(g, c, k, k === 'civic' && canHear(g, c))
  if (blocked) return '对方暂不能验收，' + blocked + '。'
  if (k === 'tech' && c.models.some(m => m.provider === undefined && ratedQuality(m) >= Math.max(...CORE_LIMIT) - 3))
    return '对方评测距上限不超过 3 分，优先提升自己的路线分。'
  return counterPlay(k, c)
}

// 先看已安排的工程，再看已完成一期的路线。刚排入计划的一期不能在本轮验收。
export function nextProject({ g, me, original, orders, focusPath, can }: GameUI) {
  if (g.finish || activeEpisode(g)) return
  const queued = orders.find(a => a.kind === 'project')
  if (queued) return queued
  const paths = focusPath ? [focusPath, ...ROUTE_KEYS.filter(k => k !== focusPath)] : [...ROUTE_KEYS]
  for (const path of paths.sort((a, b) => original.project[b] - original.project[a])) {
    const hearing = path === 'civic' && canHear(g, me) && sanctioned(g, me)
    const action = { kind: 'project' as const, path, hearing }
    if (!projectReason(g, me, path, hearing) && !can(action)) return action
  }
}

export function reviewRace(ctx: GameUI, rivals: ReturnType<typeof projectRivals>, selected?: ReturnType<typeof nextProject>) {
  if (!rivals.some(r => r.started)) return
  const project = selected ?? nextProject(ctx)
  const { g, me, original } = ctx
  if (!project || original.project[project.path] !== 1) return
  const path = project.path
  // 只在副本上用完工口径读取达成率。对手只取上次结算后的公开信息。
  const ratio = (c: Company, k: Route) => projectRatio(g, { ...c, project: { ...c.project, [k]: 2 } })
  const rival = maxBy(rivals.filter(({ c, k, started }) =>
    started && !projectReason(g, c, k, k === 'civic' && canHear(g, c))
  ), ({ c, k }) => ratio(c, k))
  if (!rival) return
  const mine = ratio(me, path), theirs = ratio(rival.c, rival.k), gap = round(mine - theirs)
  const lead = gap ? (gap > 0 ? '领先 ' : '落后 ') + Math.abs(gap) + ' 个百分点' : '达成率持平，再比综合分'
  const comparison = me.name + ' ' + ROUTES[path].name + ' ' + mine + '% · ' +
    rival.c.name + ' ' + ROUTES[rival.k].name + ' ' + theirs + '%'
  return { rival, project, lead, comparison, gap }
}

// 为验收留出行动点和资金后，只列出本轮仍能安排的加分机会。
export function commercialOptions({ g, me, orders }: GameUI, project: Action) {
  const plan = orders.some(a => a.kind === 'project') ? orders : [...orders, project]
  const available = (a: Action) => !preview(g, me.id, [...plan, a]).error
  const options = []
  if (g.env.tenders.some(t => available({ kind: 'tender', id: t.id, discount: 0 }))) options.push('采购中标')
  if (!orders.some(a => a.kind === 'promote') && me.models.some(m => available({ kind: 'promote', sector: m.sector })))
    options.push('推广')
  if (available({ kind: 'host', units: 1, rate: 60 })) options.push('出租算力')
  return options.length ? options.join('、') + '可增加商业分。' : ''
}
