import { newMatch, resolve } from '../src/game/engine'
import { botOrders, focus } from '../src/game/bot'
import { goals, score, finishedStage, regularWindow } from '../src/game/economy'
import { FACTIONS, ROUTE_KEYS, SCENARIOS } from '../src/game/catalog'
import type { Action, Config, Match, Scenario, Route } from '../src/game/types'
import { ADJACENT, connected } from '../src/game/cities'
import { yearOf, turnLabel, AGI_STAGE } from '../src/game/history'
import { AP, preview } from '../src/game/plan'
import { feedback, auditLine } from '../src/game/products'
import { sanctioned } from '../src/game/review'
import { round, rng, shuffled, sum } from '../src/game/math'

const n = Number(process.argv[2] || 30),
  speed = Number(process.argv[3] || 2) as Config['speed']
const first = Number(process.env.FROM || 0),
  fixed = process.argv.includes('fixed')
const seats = Number(process.argv[5] || 4),
  origins = process.argv.includes('origins'),
  golden = process.argv.includes('golden'),
  explain = process.argv.includes('explain')
if (fixed && seats !== 4) throw Error('强制路线对照需要四个席位')
let size = 0
const scenarios = Object.keys(SCENARIOS) as Scenario[]
const all: any[] = [],
  calendar: Record<string, number> = {},
  results: Record<string, number> = {}
let cities = 0,
  links = 0,
  alliances = 0,
  contests = 0,
  rescued = 0,
  winter = 0,
  bubble = 0,
  changes = 0,
  changed = 0
const stamps = new Set<string>()
const reviewsByPath = Object.fromEntries(
  ROUTE_KEYS.map((path) => [path, { early: 0, attempts: 0, failed: 0, reversible: 0, decisive: 0 }])
)
const recruitment = { bids: 0, pending: 0, answered: 0, stayed: 0, moved: 0, repeated: 0 }
const hearings = { requested: 0, cleared: 0, failed: 0 }
const products = { drops: 0, zero: 0, incidents: 0, aboveLine: 0 }
const congress = { meetings: 0, dynamicSeats: [0, 0, 0, 0] }
const perks: Record<string, { turns: number; afterAP: number }> = {}
const signature: Partial<Record<number, Action['kind']>> = {
  0: 'promote',
  1: 'trial',
  2: 'release',
  6: 'host',
  15: 'publishArchive',
  25: 'center',
}
const projects = {
  first: {} as Record<number, number>,
  early: 0,
  reviews: 0,
  blocked: 0,
  multiple: 0,
  nextTurn: 0,
  emergencyWins: 0,
}
let reversible = 0,
  decisive = 0

// 保留全桌其余行动，只撤去对手的一步。同一项验收可有多种撤法，汇总时只记一次。
function replayReview(before: Match, after: Match, plans: Action[][], id: number, path: Route) {
  const winners = (g: Match) => g.finish?.shared.map((k) => g.companies[k].name) ?? []
  let passed = false,
    won = false
  for (const [rival, list] of plans.entries()) {
    if (rival === id) continue
    for (const [index, action] of list.entries()) {
      const rest = list.filter((_, j) => j !== index)
      if (preview(before, rival, rest).error) continue
      const alternative = resolve(
        before,
        plans.map((v, j) => (j === rival ? rest : v))
      )
      if (alternative.companies[id].project[path] !== 2) continue
      passed = true
      if (alternative.finish?.shared.includes(id) && !after.finish?.shared.includes(id)) won = true
      console.log(
        JSON.stringify({
          seed: before.config.seed,
          speed,
          seats,
          turn: turnLabel(before),
          applicant: before.companies[id].name,
          path,
          rival: before.companies[rival].name,
          removed: action,
          profit: [after.reports[id].profit, alternative.reports[id].profit],
          index: index + 1,
          actual: after.reports[id].lines.find((l) => l.text.includes('验收未通过'))?.text,
          replay: alternative.reports[id].lines.find((l) => l.text.includes('通过验收'))?.text,
          actualWinners: winners(after),
          replayWinners: winners(alternative),
        })
      )
    }
  }
  if (passed) {
    reversible++
    reviewsByPath[path].reversible++
  }
  if (won) {
    decisive++
    reviewsByPath[path].decisive++
  }
}

let firmsIn2028 = 0,
  allMaxed = 0,
  tenth = 0
for (let i = first; i < n + first; i++) {
  const seed = 'replay-' + i,
    sc = scenarios[i % scenarios.length]
  const intent = shuffled(ROUTE_KEYS, rng(seed + '/intent'))
  let g = newMatch({ origins, golden, scenario: sc, seed, speed, seats, difficulty: 'normal' }, [])
  while (g.turn < 0)
    g = resolve(
      g,
      g.companies.map((c) => botOrders(g, c.id))
    )
  const strategies = g.companies.map(() => [] as Route[]),
    initial = g.companies.map((c) => c.style)
  let launchTurn = -1
  while (!g.finish) {
    const plans = g.companies.map((c, j) => {
      const route = fixed ? intent[j] : focus(g, c),
        past = strategies[j].at(-1)
      if (past !== route) strategies[j].push(route)
      return botOrders(g, j, fixed ? route : undefined)
    })
    const applications = plans
      .flat()
      .filter((a) => a.kind === 'city')
      .map((a) => a.index)
    cities += applications.length
    contests += applications.length - new Set(applications).size
    const year = yearOf(g)
    if (year === 2028 && yearOf({ config: g.config, turn: g.turn - 1 }) < year) {
      for (const c of g.companies) {
        firmsIn2028++
        const top = c.techs.some((t) => t.split('.')[1] === '9')
        if (top) tenth++
        if (
          top &&
          c.cluster >= 5 &&
          c.labLevel >= 4 &&
          c.team.length === 3 &&
          g.cities.filter((x) => x.owner === c.id).length >= 3 &&
          c.cards?.length === 2 &&
          c.pivot >= 0
        )
          allMaxed++
      }
    }
    const previous = g
    if (year >= 2022 && g.env.ballot.length) {
      congress.meetings++
      const count = g.env.ballot.filter((k) => ['review', 'balance', 'buffer'].includes(k)).length
      congress.dynamicSeats[count]++
    }
    for (const o of g.recruiting ?? []) {
      recruitment.answered++
      if (plans[o.owner].some((a) => a.kind === 'retain' && a.talent === o.talent)) {
        recruitment.stayed++
        if (previous.companies[o.owner].team.some((t) => t.talent === o.talent && t.renewed))
          recruitment.repeated++
      } else recruitment.moved++
    }
    g = resolve(g, plans)
    recruitment.pending += g.recruiting?.length ?? 0
    plans.forEach((orders, id) => {
      const company = previous.companies[id]
      const current = g.companies[id]
      if (current.retired.length > company.retired.length) {
        const level = feedback(g, current).feedback
        if (level < feedback(previous, company).feedback) {
          products.drops++
          if (level === 0) products.zero++
        }
      }
      for (const m of current.models) {
        if (!m.incident || m.released !== previous.turn) continue
        products.incidents++
        if (m.stat[4] >= auditLine(previous)) products.aboveLine++
      }
      const perk = signature[company.faction]
      if (perk && orders.some((a) => a.kind === perk)) {
        const usage = (perks[FACTIONS[company.faction].name] ??= { turns: 0, afterAP: 0 })
        let spent = 0,
          activated = false,
          late = false
        for (const row of preview(previous, id, orders).rows) {
          if (row.action.kind === perk && !row.ap) {
            activated = true
            if (spent === AP) late = true
          }
          spent += row.ap
        }
        if (activated) usage.turns++
        if (late) usage.afterAP++
      }
      for (const a of orders) {
        if (a.kind === 'recruit') recruitment.bids++
        if (a.kind !== 'project') continue
        const path = reviewsByPath[a.path]
        if (launchTurn < 0) {
          launchTurn = previous.turn
          projects.first[year] = (projects.first[year] ?? 0) + 1
        }
        const c = g.companies[id],
          old = previous.companies[id]
        if (old.project[a.path] === 1) {
          projects.reviews++
          path.attempts++
          if (a.hearing) {
            hearings.requested++
            if (c.project.civic === 1) hearings.failed++
            else if (sanctioned(previous, c)) hearings.cleared++
          }
          if (c.project[a.path] === 1) {
            projects.blocked++
            path.failed++
            if (explain) replayReview(previous, g, plans, id, a.path)
          }
          if (c.rescued > old.rescued && c.project[a.path] === 2) projects.emergencyWins++
        } else if (!regularWindow(previous, a.path)) {
          projects.early++
          path.early++
        }
      }
    })
    for (const site of g.cities)
      if (site.owner >= 0)
        for (const j of ADJACENT[site.index]) {
          if (j > site.index && connected(g, site.owner, g.cities[j].owner)) {
            links++
            if (site.owner !== g.cities[j].owner) alliances++
          }
        }
  }
  if (g.companies.filter((c) => ROUTE_KEYS.some((k) => c.project[k] === 2)).length > 1) projects.multiple++
  if (g.finish.victory !== 'score' && g.turn === launchTurn + 1) projects.nextTurn++
  size = Math.max(size, JSON.stringify(g).length)
  const when = g.industry.waves[AGI_STAGE - 1]
  const year = when ? yearOf({ turn: when.turn, config: g.config }) : '未进入'
  calendar[year] = (calendar[year] || 0) + 1
  results[g.finish.victory] = (results[g.finish.victory] || 0) + 1
  const timeline = g.industry.waves.map((w) => w.id % 3).join('')
  stamps.add(timeline)
  winter += Number(g.industry.diagram.some((d) => d.phase === 'winter'))
  bubble += Number(g.industry.diagram.some((d) => d.phase === 'bubble'))
  for (const c of g.companies) {
    const won = g.finish.shared.includes(c.id),
      route = strategies[c.id].at(-1)!
    const fractions = ROUTE_KEYS.map((k) => c[k] / goals(g)[k])
    rescued += c.rescued
    changes += strategies[c.id].length - 1
    changed += Number(strategies[c.id].length > 1)
    all.push({
      route,
      sc,
      style: initial[c.id],
      f: c.faction,
      win: +won,
      early: yearOf(g),
      rescue: c.rescued,
      tech: c.tech,
      market: c.market,
      eco: c.eco,
      civic: c.civic,
      tests: c.proofs.length,
      ready: +finishedStage(c, route),
      top: Math.max(...fractions) * 100,
      cash: c.cash,
      income: c.profits / (g.turn + 1),
      score: score(g, c),
      offers: c.count,
    })
  }
}
const rows = (items: any[]) => {
  const total = items.length
  return [
    total,
    ...[
      'win',
      'early',
      'rescue',
      'tech',
      'market',
      'eco',
      'civic',
      'tests',
      'ready',
      'top',
      'cash',
      'income',
      'score',
      'offers',
    ].map((k) =>
      round((sum(items.map((x) => x[k])) * (k === 'win' || k === 'ready' ? 100 : 1)) / Math.max(total, 1))
    ),
  ].join(' ')
}
console.log(
  '速度 场次 固定路线 冬天 泡沫 紧急融资 改线公司数 转向次数 历史组合',
  speed,
  n,
  fixed,
  winter,
  bubble,
  rescued,
  changed,
  changes,
  stamps.size
)
console.log(
  JSON.stringify({
    results,
    calendar,
    seats,
    golden,
    origins,
    projects,
    reviewsByPath: explain
      ? reviewsByPath
      : Object.fromEntries(
          ROUTE_KEYS.map((k) => {
            const { early, attempts, failed } = reviewsByPath[k]
            return [k, { early, attempts, failed }]
          })
        ),
    hearings,
    products,
    recruitment,
    congress,
    perks,
    ...(explain ? { reversible, decisive } : {}),
    firmsIn2028,
    tenth,
    allMaxed,
    maxSaveChars: size,
    cities,
    contests,
    links,
    alliances,
  })
)
console.log('分组 N 胜率% 年 紧急融资 技术 商业 生态 治理 试验 前置% 强项% 资金 利润 综合 发布数')
console.log('全部', rows(all))
for (const k of ['route', 'sc', 'style', 'f']) {
  if (k === 'style' && fixed) continue
  for (const v of [...new Set(all.map((x) => x[k]))].sort((a, b) => a - b)) {
    console.log(k === 'f' ? FACTIONS[v].name : v, rows(all.filter((x) => x[k] === v)))
  }
}
