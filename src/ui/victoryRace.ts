import { ROUTES, ROUTE_KEYS } from '../game/catalog'
import { clearMarkets, CORE_LIMIT, finishedStage, prerequisites, projectFee, projectName, projectProgress, projectRatio, projectReason, projectRivals } from '../game/economy'
import { metCardTarget } from '../game/gpu'
import { CLOUD_TARGET } from '../game/cloud'
import { lengthOf } from '../game/history'
import { maxBy, round } from '../game/math'
import { preview } from '../game/plan'
import { ratedQuality } from '../game/products'
import { canHear, civicWait, focusedReview, productBalance, review, sanctioned, SUPPLY_RULE } from '../game/review'
import type { Action, Company, Match, Route } from '../game/types'
import { activeEpisode } from './Episodes'
import type { GameUI } from './game'

// 只比较结算前后的实际立项资格。读档没有上轮快照时，只认可成绩表能证实的跨线。
export function victoryMilestone({ g, original: c, previous, focusPath, adviceTurns }: GameUI) {
  if (g.finish || activeEpisode(g) || g.turn + 1 >= lengthOf(g)) return
  const before = previous?.turn === g.reports[c.id]?.turn ? previous : undefined
  const past = c.history.at(-2)
  const opened = ROUTE_KEYS.filter(k => {
    const first = adviceTurns.get('project:' + k)
    if (first !== undefined) return first === g.turn
    if (c.project[k] || projectReason(g, c, k)) return false
    return before ? !!projectReason(before, before.companies[c.id], k)
      : past && past[k] < projectProgress(g, c, k).target
  })
  const path = opened.find(k => k === focusPath) ?? opened[0]
  if (path) {
    const { target } = projectProgress(g, c, path)
    const route = ROUTES[path].name
    return { key: 'project:' + path, route, text: `${route} ${c[path]} / ${target} 分 · 可立项 · ${projectName(c, path)} ${projectFee(g, c, path)}M` }
  }
  // 前置成就不等于可立项。缺少上轮快照时，不能仅凭分数推断何时达成。
  if (!before) return
  const achieved = ROUTE_KEYS.filter(k => {
    const seen = adviceTurns.get('stage:' + k)
    return !c.project[k] && (seen === undefined || seen === g.turn) &&
      finishedStage(c, k) && !finishedStage(before.companies[c.id], k)
  })
  const stage = achieved.find(k => k === focusPath) ?? achieved[0]
  if (!stage) return
  const route = ROUTES[stage].name
  const { phase, target } = projectProgress(g, c, stage)
  return { key: 'stage:' + stage, route, text: `${route}胜利 · 前置成就达成 · ${phase} ${c[stage]} / ${target} 分` }
}

// 规划和结束确认都只代入公开竞品。未知的售卡、出租与衍生不提前记账。
function projectedReview(g: Match, me: Company, fx: GameUI['fx'], path: Route, hearing?: boolean) {
  let projected = g
  if (path === 'market' || path === 'eco') {
    const roster = g.companies.map(c => c.id === me.id ? me : c)
    const sales = clearMarkets(g, roster)
    const companies = roster.map(c => ({ ...c, sales: sales[c.id] }))
    const reports = g.reports.slice()
    const { revenue, service, salary, upkeep } = fx
    reports[me.id] = { ...reports[me.id], revenue, service, salary, upkeep, hosting: 0 }
    projected = { ...g, companies, reports }
  }
  return review(projected, { ...me, sales: fx.sales }, path,
    { profit: fx.profit, sold: 0, forks: 0, hearing })
}

// 售满 10 批只解锁另一种途径。按模型经营就能通过时，不要求再售卡。
export function commercialReview(g: Match, me: Company, fx: GameUI['fx']) {
  const supplier = metCardTarget(me)
  const [products, ...options] = prerequisites(me, 'market')
  const modelsReady = products.current >= products.goal && options.some(t => t.current >= t.goal)
  const estimate = !g.finish && (supplier || me.project.market)
    ? projectedReview(g, me, fx, 'market') : undefined
  const cards = supplier && !estimate?.met && (!me.models.length || (!!me.stock && fx.profit >= 0))
  const achievement = !supplier ? '模型经营已达标，无需售卡'
    : modelsReady ? '模型经营与显卡供应均已达标' : '显卡供应商已达标，无需额外发布模型'
  return { estimate, cards, modelsReady, achievement, rule: cards ? SUPPLY_RULE : focusedReview(g, 'market') }
}

export function reviewRisk(g: Match, me: Company, fx: GameUI['fx'], orders: Action[], commercial: GameUI['commercial']) {
  const action = orders.find(a => a.kind === 'project')
  if (!action || me.project[action.path] !== 2 || g.finish) return
  const { path, hearing } = action
  if (me.cash + fx.profit < 0) return { path, detail: '预计期末资金为负，可能触发紧急融资' }
  if (!finishedStage(me, path)) return { path, detail: '按当前计划，立项成就将失效' }

  const state = path === 'market' && commercial.estimate ? commercial.estimate : projectedReview(g, me, fx, path, hearing)
  if (state.met) return
  if (path === 'market') {
    if (commercial.cards && g.companies[me.id].stock)
      return { path, detail: fx.profit < 0 ? '预计营业利润 ' + fx.profit + 'M，售卡回款不计入营业利润'
        : '按当前预估，还需本轮售出显卡' }
    const host = orders.find(a => a.kind === 'host')
    if (host && me.hosted + host.units >= CLOUD_TARGET)
      return { path, detail: '预计产品结余 ' + productBalance(fx) + 'M，出租净收入待结算' }
  }
  return { path, detail: '按当前计划估算 · ' + state.detail }
}

// 沿用验收结果和排名，不因另一项指标亏损而掩盖已满足的条件。
function marketEvidence(g: Match, c: Company, detail: string, period: string) {
  if (detail.startsWith('已售卡')) return period + '已售卡且营业不亏'
  const rank = detail.split(' · ')[0]
  if (productBalance(g.reports[c.id]) > 0) return period + rank + '，产品结余为正'
  if (!detail.includes('出租算力')) return period + rank + '，排名达标'
  return period + '达标 · ' + detail
}

// 只看已结算的公司。能申请、上轮满足条件和真正通过验收是三件事。
function rivalStatus(g: Match, c: Company, k: Route, when: '本轮' | '下轮') {
  const hearing = k === 'civic' && sanctioned(g, c) && canHear(g, c)
  const blocked = projectReason(g, c, k, hearing)
  const { met, detail } = review(g, c, k)
  const route = ROUTES[k].name
  const label = blocked ? route + '工程暂不能验收'
    : when + (hearing ? '可听证并申请治理验收' : met ? '可能获得' + route + '胜利' : '可申请' + route + '验收')
  const cap = k === 'tech' && c.models.some(m => m.provider === undefined && ratedQuality(m) >= Math.max(...CORE_LIMIT) - 3)
  const period = when === '下轮' ? '本轮' : k === 'market' || k === 'eco' ? '上轮' : '当前'
  const evidence = hearing ? '声誉 ' + c.rep + ' / 45 · 不听证还需等 ' + civicWait(g, c) + ' 轮'
    : period + (met ? '达标' : '未达标') + ' · ' + detail
  const summary = blocked || (cap ? '对方评测距上限不超过 3 分' :
    k === 'market' && met ? marketEvidence(g, c, detail, period) : evidence)
  const readiness = blocked ? '暂不能验收' : hearing ? '需听证后验收' : '可申请验收'
  return { blocked, met, readiness, title: c.name + ' · ' + label, evidence, summary }
}

export function rivalProjects(g: Match, id: number, when: '本轮' | '下轮' = '本轮') {
  if (activeEpisode(g)) return []
  const priority = (s?: ReturnType<typeof rivalStatus>) => !s ? 0 : s.blocked ? 1 : s.met ? 3 : 2
  return projectRivals(g, id)
    .filter(r => r.started || !projectReason(g, r.c, r.k))
    .map(r => ({ ...r, status: r.started ? rivalStatus(g, r.c, r.k, when) : undefined }))
    .sort((a, b) => priority(b.status) - priority(a.status))
}

export function ourTiming({ g, original, me }: GameUI) {
  if (ROUTE_KEYS.some(k => original.project[k])) return ''
  if (g.turn + 1 >= lengthOf(g)) return '仅剩 1 轮，我方已来不及完成两期'
  return ROUTE_KEYS.some(k => me.project[k]) ? '我方已安排一期，最快下轮验收' : '我方尚未开工，至少还需 2 轮'
}

export function rivalBrief(ctx: GameUI, status: ReturnType<typeof rivalStatus>) {
  const timing = !status.blocked && ourTiming(ctx)
  return status.summary + (timing ? '。' + timing : '')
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

export function reviewRace(ctx: GameUI, rivals: ReturnType<typeof rivalProjects>, selected?: ReturnType<typeof nextProject>) {
  if (!rivals.some(r => r.started)) return
  const project = selected ?? nextProject(ctx)
  const { g, me, original } = ctx
  if (!project || original.project[project.path] !== 1) return
  const path = project.path
  // 只在副本上用完工口径读取达成率。对手只取上次结算后的公开信息。
  const ratio = (c: Company, k: Route) => projectRatio(g, { ...c, project: { ...c.project, [k]: 2 } })
  const rival = maxBy(rivals.filter(r => r.status && !r.status.blocked), ({ c, k }) => ratio(c, k))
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
