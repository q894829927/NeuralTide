import { test } from 'node:test'
import assert from 'node:assert/strict'
import { botOrders } from '../src/game/bot'
import { newMatch, resolve } from '../src/game/engine'
import { DOSSIERS } from '../src/game/dossiers'
import { FACTIONS, STANDARD } from '../src/game/catalog'
import {
  buildModel,
  clearMarkets,
  effects,
  fastTarget,
  finishedStage,
  goals,
  projectCost,
  projectFee,
  projectName,
  projectProgress,
  projectReason,
  projectRatio,
  projectWindow,
  score,
  template,
  prerequisites,
} from '../src/game/economy'
import { frontGoal, formatNetwork } from '../src/game/industry'
import { ending, epilogue, summarize, winningProject } from '../src/game/legacy'
import { createRound } from '../src/game/world'
import { actionCost, preview, queue, tenderScore } from '../src/game/plan'
import {
  firstTurnOf,
  lengthOf,
  turnLabel,
  yearOf,
  yearsAfter,
  yearsSince,
  AGI_STAGE,
} from '../src/game/history'
import {
  apiAdoptions, apiDayBonus, canMeetDevelopers, communityJobs, ecosystemCoverage, ecosystemUsers,
  fitProject, projectAdoptions, proposal,
} from '../src/game/programs'
import { canHear, frozen, review, reviewText, sanctioned } from '../src/game/review'
import { dispute, friendly, grievanceText, isSeverGrievance, priceWarning, relation } from '../src/game/relations'
import { round, sum } from '../src/game/math'
import { buyersMarket, generation, canSell } from '../src/game/gpu'
import { auditInfo } from '../src/game/future'
import {
  auditLine,
  feedback,
  quoteFor,
  ratedQuality,
  retainedShare,
  riskFor,
  unitRate,
  invoiceRate,
} from '../src/game/products'
import { openSeats, reserveBid } from '../src/game/recruitment'
import type { Action, Company, License, Match, Model, Route } from '../src/game/types'

function match(factions = [0, 1], year = 2012, golden = false) {
  const g = newMatch(
    { ...STANDARD, seed: 'counterplay', speed: 1, seats: factions.length, golden },
    factions.map((faction) => ({ name: FACTIONS[faction].name, faction, bot: false }))
  )
  g.turn = firstTurnOf(g, year)
  if (!golden && year !== 2012) g.industry.start = g.turn
  g.env = createRound(g)
  return g
}
function play(g: Match, ...orders: Action[][]) {
  return resolve(
    g,
    g.companies.map((c) => orders[c.id] ?? [])
  )
}
function addModel(g: Match, c: Company, sector = 1, license: License = 'api', size = 1) {
  const m = buildModel(g, c, template(g, c, sector, size, 0, license))
  m.released = g.turn - 1
  c.count++
  c.models.push(m)
  if (license === 'open') {
    c.opened.push({ ...m })
    c.openCount++
  }
  return m
}
function waves(g: Match, n: number) {
  g.industry.waves = Array.from({ length: n }, (_, i) => ({
    id: 3 * i,
    turn: i + 1,
    pioneer: -1,
    progress: 0,
    members: [],
    share: 0,
  }))
  g.industry.start = g.turn
}
function prepare(g: Match, c: Company, route: Route) {
  c[route] = goals(g)[route]
  c.cash = 260
  c.rep = 56
  c.project[route] = 1
  if (route === 'civic') {
    c.sectorsAudited = [0, 1, 2]
    c.votes = 2
  } else if (route === 'tech') {
    c.techs.push(g.available.find((t) => t.startsWith('1.7'))!)
    c.proofs = [0, 1].map((test) => ({ test, model: 'model', turn: g.turn - 1, value: 99 }))
  } else if (route === 'market') {
    c.tenders = 3
    for (let i = 0; i < 4; i++) addModel(g, c, i)
  } else {
    c.meetups = 3
    for (let i = 0; i < 3; i++) addModel(g, c, i, 'open')
  }
  assert.ok(finishedStage(c, route))
}
const build = (path: Route): Action => ({ kind: 'project', path })
const denounce: Action = { kind: 'statement', move: 'denounce', to: 0 }
const charge = (g: Match) =>
  g.reports.forEach((r) => {
    assert.equal(
      r.delta,
      round(
        r.profit +
          r.orders +
          r.hardware +
          r.discount -
          r.bids -
          r.spend +
          (r.transfers ?? 0) +
          (r.emergency ?? 0)
      )
    )
  })

test('技术工程可被当轮新品反超，保留一期，退款后下一轮仍可追赶', () => {
  const g = match([0, 1], 2033)
  waves(g, AGI_STAGE)
  const [a, b] = g.companies
  prepare(g, a, 'tech')
  const m = addModel(g, a)
  const high = template(g, b, 0, 3, 0, 'api')
  const competitor = buildModel(g, b, high)
  m.quality = competitor.quality - 3.1
  assert.equal(play(g, [build('tech')]).finish?.winner, 0)
  const next = play(g, [build('tech')], [{ kind: 'launch', design: high }])
  assert.ok(!next.finish)
  assert.equal(next.companies[0].project.tech, 1)
  assert.equal(next.reports[0].spend, 32 - Math.floor(32 * 0.8))
  assert.ok(next.log.some((r) => r.title === '验收推迟'))
  assert.equal(a.cash, 260)
  charge(next)
  m.quality = competitor.quality - 3
  assert.equal(play(g, [build('tech')], [{ kind: 'launch', design: high }]).finish?.winner, 0)
})

test('工程同时通过，完工路线达成率优先于综合分，完全相同才共享', () => {
  const g = match([0, 1], 2033)
  const [a, b] = g.companies
  prepare(g, a, 'civic')
  prepare(g, b, 'civic')
  b.civic += 10
  a.cash = 5000
  const win = play(g, [build('civic')], [build('civic')])
  assert.ok(score(win, win.companies[0]) > score(win, win.companies[1]))
  assert.ok(projectRatio(win, win.companies[1]) > projectRatio(win, win.companies[0]))
  assert.deepEqual(win.finish?.shared, [1])
  a.cash = b.cash
  a.civic = b.civic
  assert.deepEqual(play(g, [build('civic')], [build('civic')]).finish?.shared, [0, 1])
})

test('胜局进度随立项窗口和工程阶段切换，常规分与决胜比例保持独立', () => {
  const g = match([0, 1, 2, 3])
  g.config.speed = 2
  const c = g.companies[0]
  const progress = (k: Route = 'market') => projectProgress(g, c, k)
  c.market = 288.9
  assert.match(progress().phase, /2028 年起/)
  g.turn = 35
  assert.equal(progress().phase, '提前立项')
  assert.equal(progress().target, 317)
  assert.equal(progress().difference, '还差 28.1 分')
  assert.match(progress().alternative, /AGI 时代或 2033 年起，常规立项需 278 分/)
  assert.equal(goals(g).market, 278)
  assert.match(projectReason(g, c, 'market'), /317 分/)
  c.market = 317
  assert.equal(progress().difference, '分数已达标')
  assert.match(projectReason(g, c, 'market'), /前置成就/)
  c.sold = 10
  c.cash = 200
  const planned = preview(g, 0, [build('market')])
  assert.equal(projectProgress(g, planned.me, 'market').phase, '一期已安排')
  assert.equal(progress().target, 317)
  c.project.market = 1
  assert.equal(progress().target, 278)
  assert.equal(progress().phase, '二期验收')
  assert.equal(progress().alternative, '')
  c.project.market = 2
  assert.equal(projectRatio(g, c), 114)
  c.project.market = 0
  g.turn = firstTurnOf(g, 2033)
  assert.equal(progress().target, 278)
  assert.equal(progress().phase, '常规立项')
  assert.ok(progress('tech').early)
  waves(g, AGI_STAGE)
  assert.equal(progress('tech').target, goals(g).tech)
  g.turn = firstTurnOf(g, 2030)
  assert.equal(progress().target, 278)
})

test('商业验收简述与详述共用同一条排名或结余条件，双人局须第一', () => {
  for (const seats of [[0, 1], [0, 1, 2], [0, 1, 2, 3]]) {
    const g = match(seats)
    const short = reviewText(g, 'market', true)
    const full = reviewText(g, 'market')
    assert.ok(full.startsWith(short))
    assert.match(short, seats.length === 2 ? /有用户时，用户数第一或产品结余为正/ : /有用户时，用户数排前二或产品结余为正/)
    assert.match(short, /售卡满 10 批.*本轮售卡.*营业不亏/)
    assert.match(full, /累计出租满 36 点算力.*出租净收入/)
    assert.match(full, /售卡收入不计入营业利润/)
    const c = g.companies[0]
    assert.equal(reviewText(g, 'market', true, { ...c, sold: 9 }), short)
    const supplier = reviewText(g, 'market', true, { ...c, sold: 10 })
    assert.match(supplier, /^本轮售出显卡，营业利润 ≥ 0。/)
    assert.ok(supplier.includes(short.split('即可')[0]))
  }
})

test('提前立项按分数和成就，2028 前不可抢跑，二期恢复原价', () => {
  const g = match([0, 1], 2028),
    a = g.companies[0]
  prepare(g, a, 'civic')
  a.project.civic = 0
  const target = fastTarget(g, 'civic')
  a.civic = target - 0.1
  assert.match(projectReason(g, a, 'civic'), /提前开工/)
  a.civic = target
  assert.ok(!projectWindow({ ...g, turn: g.turn - 1 }, 'civic', a))
  a.votes = 1
  assert.match(projectReason(g, a, 'civic'), /前置/)
  a.votes = 2
  assert.equal(projectFee(g, a, 'civic'), 54)
  const next = play(g, [build('civic')])
  assert.equal(next.reports[0].spend, 54)
  assert.equal(projectFee(next, next.companies[0], 'civic'), projectCost.civic)
  assert.equal(play(next, [build('civic')]).finish?.victory, 'civic')
})

test('商业工程在验收时重查在售产品和客户，双人局须第一，十批供应商可凭售卡通过', () => {
  const g = match([0, 1], 2033),
    [a, b] = g.companies
  prepare(g, a, 'market')
  const w = play(g, [build('market'), { kind: 'retire', sector: 0 }])
  assert.equal(w.companies[0].project.market, 1)
  assert.equal(w.reports[0].spend, 15)
  const m = addModel(g, b)
  const sale = (x: Model, units: number) => ({
    id: x.id,
    owner: x.owner,
    sector: x.sector,
    units,
    share: units,
    revenue: 0,
    service: 0,
    load: 0,
    rating: 0,
  })
  b.sales = [sale(m, 55)]
  a.sales = [sale(a.models[0], 44)]
  const state = { profit: 0, forks: 0, sold: 0 }
  const finalDetail = (settled = state) => review(
    { ...g, finish: { winner: 0, shared: [0], victory: 'market' } },
    { ...a, project: { ...a.project, market: 2 } }, 'market', settled
  ).detail
  assert.equal(review(g, a, 'market', state).met, false)
  assert.equal(review(g, a, 'market', { ...state, profit: 0.1 }).met, false)
  const report = (g.reports[0] = {
    ...w.reports[0],
    revenue: 20,
    service: 7,
    salary: 5,
    upkeep: 8,
    grant: 8,
    hosting: 20,
  })
  assert.equal(review(g, a, 'market', { ...state, profit: 28 }).met, false)
  a.hosted = 35
  assert.ok(!review(g, a, 'market', { ...state, profit: 28 }).met)
  a.hosted = 36
  assert.ok(review(g, a, 'market', { ...state, profit: 28 }).met)
  assert.match(finalDetail(), /计入出租净收入后结余达标/)
  report.hosting = 0
  assert.ok(!review(g, a, 'market', { ...state, profit: 8 }).met)
  report.revenue += 0.1
  assert.equal(review(g, a, 'market', { ...state, profit: 0.1 }).met, true)
  assert.match(finalDetail(), /产品结余达标/)
  report.revenue = 0
  a.sold = 10
  assert.equal(review(g, a, 'market', { ...state, sold: 1, profit: -0.1 }).met, false)
  assert.equal(review(g, a, 'market', { ...state, sold: 1 }).met, true)
  assert.match(finalDetail({ ...state, sold: 1 }), /显卡销售达标/)
  assert.doesNotMatch(finalDetail({ ...state, sold: 1 }), /用户数|产品结余/)
  a.sales[0].units = 55
  assert.equal(review(g, a, 'market', { ...state, profit: -4 }).met, true)
  assert.match(finalDetail(), /用户排名达标/)
  assert.doesNotMatch(finalDetail(), /未售卡/)
})

test('全球算力网络共用商业工程的提前立项、退款和验收。同行实际购卡后才算成交', () => {
  const g = match([0, 3], 2030)
  const nv = g.companies[1]
  Object.assign(nv, { name: '海湾芯片', cash: 480, sold: 10, cardRevenue: 212, market: fastTarget(g, 'market') })
  const project = build('market')
  const supply: Action = { kind: 'supply', use: 'training', quantity: 1, price: 35, to: 0, develop: true }
  const plan = preview(g, 1, [project])
  assert.equal(plan.rows[0].label, '开建 全球算力网络')
  assert.equal(plan.rows[0].cash, -projectFee(g, g.companies[0], 'market'))
  assert.equal(plan.ap, 2)
  assert.equal(nv.project.market, 0)
  const first = play(g, [], [project, supply])
  assert.equal(first.companies[1].project.market, 1)
  assert.ok(first.reports[0].lines.some(l => l.text.includes('海湾芯片 开建「全球算力网络」')))
  assert.ok(first.reports[1].lines.some(l => l.text.includes('一期完成，超算集群已部署')))
  assert.equal(preview(first, 1, [project]).rows[0].label, '二期验收 · 全球算力网络')
  const delay = play(first, [], [project])
  assert.equal(delay.finish, undefined)
  assert.equal(delay.companies[1].project.market, 1)
  assert.equal(delay.reports[1].spend, 15)
  assert.ok(delay.reports[1].lines.some(l => /全球算力网络」验收未通过。未售卡.*退回 60M/.test(l.text)))
  const end = play(delay, [{ kind: 'buyCard', vendor: 1, slot: 0 }], [project])
  assert.deepEqual(end.finish, { winner: 1, victory: 'market', shared: [1] })
  assert.equal(end.reports[1].spend, projectCost.market)
  assert.ok(end.log.some(l => l.text.includes('全球算力网络 2/2 · 全网接通')))
  assert.match(ending(end), /全球算力网络/)
  assert.match(epilogue(end), /海湾芯片.*全球算力网络.*11 批显卡.*247M.*R200 Ultra 训练增强版/)
  assert.doesNotMatch(epilogue(end), /全球云平台|用户数/)
  assert.equal(summarize(end, 0, true).scene, summarize(end, 1, false).scene)
})

test('工程按公司和路线区分，英伟达经营模型也能获胜，其他公司售卡仍建设全球云平台', () => {
  const g = match([3, 12], 2033)
  const [nv, other] = g.companies
  assert.equal(projectName(nv, 'tech'), '通用智能实验室')
  Object.assign(other, { name: '英伟达', sold: 12, pivot: 0 })
  assert.equal(projectName(other, 'market'), '全球云平台')
  prepare(g, nv, 'market')
  const end = play(g, [build('market')])
  assert.equal(end.finish?.victory, 'market')
  assert.equal(review(end, end.companies[0], 'market').basis, '用户排名达标')
  assert.match(epilogue(end), /全球算力网络.*自建集群.*4 款在售模型/)
  assert.doesNotMatch(epilogue(end), /售出|显卡销售额/)
})

test('跨路线并列时按本席实际完工的工程展示，旁观席跟随首位赢家', () => {
  const g = match([0, 3, 12], 2033)
  g.companies[0].project.eco = 2
  g.companies[1].project.market = 2
  g.companies[1].sold = 14
  g.finish = { winner: 0, victory: 'eco', shared: [0, 1] }
  assert.match(summarize(g, 1, true).scene, /全球算力网络.*14 批显卡/)
  assert.match(epilogue(g, 0), /全球开发者网络/)
  assert.equal(epilogue(g, 2), epilogue(g, 0))
  assert.equal(winningProject(g, 1).contested, true)
  assert.equal(winningProject(g, 2).path, 'eco')
})

test('社区采用产生科研、生态和里程碑，每四次折算一个工程成就', () => {
  for (const f of [0, 15]) {
    const g = match([f, 1], 2013),
      a = g.companies[0]
    const job = communityJobs(g)[0]
    addModel(g, a, job.sector, 'open', 0)
    a.models = []
    a.communityForks = 11
    assert.equal(prerequisites(a, 'eco')[2].current, 2)
    const next = play(g)
    const winner = next.companies[0]
    assert.equal(winner.communityForks, 12)
    assert.equal(prerequisites(winner, 'eco')[2].current, 3)
    assert.equal(winner.eco - a.eco, 0.5)
    assert.equal(winner.science - a.science, effects(g, a).lab + (f === 15 ? 2 : 1))
    assert.ok(winner.medals.includes('开发者之选'))
    assert.equal(review(next, winner, 'eco').met, true)
    winner.lastPenalty = next.turn
    assert.equal(review(next, winner, 'eco').met, false)
  }
})

test('只有自研在售 API 或开放过权重才能举办开发者日，接入资格由本轮项目决定', () => {
  const g = match([19, 1], 2013)
  const a = g.companies[0], job = communityJobs(g)[0]
  const event: Action = { kind: 'meetup' }
  const m = addModel(g, a, job.sector, 'private', 0)
  assert.match(preview(g, 0, [event]).error!, /自研商业 API/)
  assert.equal(proposal(g, a, job, true), undefined)
  m.license = 'api'
  m.provider = 1
  assert.equal(canMeetDevelopers(a), false)
  assert.equal(proposal(g, a, job, true), undefined)
  delete m.provider
  const plan = preview(g, 0, [event])
  assert.equal(plan.error, undefined)
  assert.equal(plan.ap, 2)
  assert.equal(a.cash - plan.me.cash, 9)
  assert.match(preview(g, 0, [event, { kind: 'retire', sector: m.sector }]).error!, /撤销开发者日/)
  assert.equal(proposal(g, a, job), undefined)
  assert.equal(proposal(g, a, job, true)?.model, m)
  const ordinary = play(g).companies[0]
  assert.ok(ordinary.sales[0].units > 0)
  assert.equal(ecosystemUsers(ordinary), 0)
  assert.equal(ecosystemCoverage(ordinary), 0)
  const before = JSON.stringify(g)
  const next = play(g, [event]), c = next.companies[0]
  assert.equal(JSON.stringify(g), before)
  assert.deepEqual(play(JSON.parse(before), [event]), next)
  assert.equal(next.community?.[0].api, true)
  assert.equal(c.models[0].apiAdoptions, 1)
  assert.equal(c.openCount + c.opened.length + c.forks + (c.communityForks ?? 0), 0)
  assert.equal(ecosystemUsers(c), c.sales[0].units)
  assert.equal(ecosystemCoverage(c), 1)
  assert.match(preview(next, 0, [event]).error!, /筹备/)
  const later = play(next).companies[0]
  assert.equal(apiAdoptions(later), 1)
  assert.equal(ecosystemUsers(later), later.sales[0].units)
  const replacement = template(next, c, job.sector, 0, 0, 'api')
  const forged = { ...replacement, apiAdoptions: 100 }
  const changed = play(next, [{kind:'launch',design:forged}]).companies[0]
  assert.equal(changed.models[0].apiAdoptions, undefined)
  assert.equal(ecosystemUsers(changed), 0)
  assert.equal(apiAdoptions(changed), 1)
  assert.equal(ecosystemCoverage(changed), 1)
  const retired = play(next, [{ kind: 'retire', sector: m.sector }]).companies[0]
  assert.equal(ecosystemUsers(retired), 0)
  assert.equal(apiAdoptions(retired), 1)
  assert.equal(ecosystemCoverage(retired), 1)
  assert.equal(canMeetDevelopers(retired), false)
  assert.equal(apiDayBonus(retired), 0)
})

test('开发者日有一次接入即可按全部在售自研 API 领域计奖，四个领域封顶', () => {
  const g = match([19, 2], 2013)
  const a = g.companies[0], sector = communityJobs(g)[0].sector
  assert.equal(apiDayBonus(a), 0)
  for (const [i, points] of [6, 8, 10, 11, 11].entries()) {
    addModel(g, a, (sector + i) % 5, 'api', 0)
    const next = play(g, [{ kind: 'meetup' }])
    assert.equal(apiAdoptions(next.companies[0]), 1)
    assert.equal(apiDayBonus(a), points)
    assert.ok(next.reports[0].lines.some(l => l.text.includes('另获 ' + points + ' 点生态分')))
  }
})

test('活动按本轮最终阵容计奖，开源、私有部署和托管的同行模型不占自研 API 领域', () => {
  const g = match([19, 2], 2013)
  const a = g.companies[0], sector = communityJobs(g)[0].sector
  addModel(g, a, sector, 'api', 0)
  addModel(g, a, (sector + 1) % 5, 'open', 0)
  addModel(g, a, (sector + 2) % 5, 'private', 0)
  addModel(g, a, (sector + 3) % 5, 'api', 0).provider = 1
  assert.equal(apiDayBonus(a), 6)
  const event: Action = { kind: 'meetup' }
  const launch: Action = { kind: 'launch', design: template(g, a, (sector + 4) % 5, 0, 0, 'api') }
  for (const actions of [[event, launch], [launch, event]]) {
    const plan = preview(g, 0, actions)
    assert.equal(plan.error, undefined)
    assert.equal(apiDayBonus(plan.me), 8)
    const next = play(g, actions)
    assert.equal(apiAdoptions(next.companies[0]), 1)
    assert.ok(next.reports[0].lines.some(l => l.text.includes('另获 8 点生态分')))
  }
})

test('同一项目只有一个赢家，设备超限或落选不接入，开源新品从下轮起自动参选', () => {
  const g = match([19, 2], 2013)
  const [a, b] = g.companies, job = communityJobs(g)[0]
  const api = addModel(g, a, job.sector, 'api', 1)
  const open = addModel(g, b, job.sector, 'open', 0)
  assert.equal(proposal(g, a, { ...job, limit: 0 }, true), undefined)
  api.size = 0
  api.stat.fill(1)
  open.stat.fill(95)
  const event: Action = { kind: 'meetup' }
  const next = play(g, [event])
  assert.equal(next.community?.length, 1)
  assert.equal(next.community?.[0].owner, b.id)
  assert.equal(next.companies[1].communityForks, 1)
  assert.equal(apiAdoptions(next.companies[0]), 0)
  assert.equal(next.companies[0].eco - a.eco, 2.5)
  const clean = match([19, 2], 2013)
  const launch = (license: License): Action =>
    ({ kind:'launch', design:template(clean,clean.companies[0],job.sector,0,0,license) })
  assert.equal(play(clean, [launch('open'), event]).community?.length ?? 0, 0)
  assert.equal(play(clean, [launch('api'), event]).community?.[0].api, true)
})

test('同场多次接入只发一次活动奖励，转为开源不重复计用户、领域、项目或公司专属权益', () => {
  for (const f of [19, 15, 6]) {
    const g = match([f, 1, 2, 3], 2013)
    const a = g.companies[0]
    if (f === 15) a.pivot = 1
    const jobs = communityJobs(g)
    for (const job of jobs) addModel(g, a, job.sector, 'api', 0)
    const next = play(g, [{ kind: 'meetup' }])
    const c = next.companies[0]
    assert.equal(apiAdoptions(c), 2)
    assert.equal(c.communityForks ?? 0, 0)
    assert.ok(!c.meetupCredit && !c.endpointOffers?.length && !c.deployment)
    const users = sum(c.sales.map(s => s.units))
    const scale = Math.min(3.7, Math.sqrt(users / (sum(g.env.demand) / g.config.seats)) * 3.15)
    assert.equal(ecosystemUsers(c), users)
    assert.equal(c.eco, round(a.eco + 2.5 + 2 * 0.5 + 8 + scale))
    assert.equal(next.reports[0].lines.filter(l => l.text.includes('另获 8 点生态分')).length, 1)
    assert.equal(c.science - a.science, effects(g,a).lab + 2)
    const switched = preview(next, 0, [{kind:'release',sector:jobs[0].sector}])
    assert.equal(switched.error, undefined)
    assert.equal(ecosystemUsers(switched.me), users)
    assert.equal(ecosystemCoverage(switched.me), 2)
    assert.equal(projectAdoptions(switched.me), 2)
    const after = play(next, [{kind:'release',sector:jobs[0].sector}]).companies[0]
    assert.ok(!after.endpointOffers?.length)
    after.communityForks = 2
    after.forks = 2
    addModel(next, after, [0,1,2,3,4].find(i => jobs.every(j => j.sector !== i))!, 'open')
    assert.equal(ecosystemCoverage(after), 3)
    assert.equal(prerequisites(after, 'eco')[2].current, 3)
    assert.equal(finishedStage(after, 'eco'), true)
  }
})

test('封闭平台可独立完工，验收按生态用户或近两轮项目处理谴责和到期', () => {
  const g = match([19, 2], 2033)
  const a = g.companies[0]
  a.cash = 260
  a.eco = goals(g).eco
  a.meetups = 3
  a.project.eco = 1
  for (let i = 0; i < 3; i++) addModel(g, a, i, 'api', 0).apiAdoptions = 1
  a.lastPenalty = g.turn
  const end = play(g, [build('eco')])
  assert.equal(end.finish?.victory, 'eco')
  assert.equal(end.companies[0].openCount, 0)
  assert.match(epilogue(end, 0), /全球开发者网络.*API 3 次/)
  assert.doesNotMatch(epilogue(end, 0), /累计开放/)
  const match2 = match([19, 2], 2013)
  addModel(match2, match2.companies[0], communityJobs(match2)[0].sector, 'api', 0)
  const after = play(match2, [{kind: 'meetup'}])
  const c = after.companies[0]
  c.sales = []
  assert.ok(review(after, c, 'eco').met)
  assert.ok(!review(after, { ...c, lastPenalty:after.turn - 1 }, 'eco').met)
  assert.ok(!review({ ...after, turn:after.turn + 1 }, c, 'eco').met)
})

test('本轮刚接入可在用户落后时通过二期，受谴责则保留一期', () => {
  const g = match([19, 2], 2033)
  const [a, b] = g.companies, job = communityJobs(g)[0]
  a.cash = 260
  a.eco = goals(g).eco
  a.meetups = 3
  a.project.eco = 1
  const api = addModel(g, a, job.sector, 'api', 0)
  api.price = 28
  // 三个领域曾接入，现已下架。对手占据其他四个市场，无法参与本轮唯一项目。
  for (let i = 0; i < 5; i++) {
    if (i === job.sector) continue
    addModel(g, b, i, 'open', 0).price = 3
    if (a.retired.length < 3) {
      const old = addModel(g, a, i, 'api', 0)
      a.retired.push({ ...old, retired: g.turn - 2, released: g.turn - 3, apiAdoptions: 1 })
      a.models.pop()
    }
  }
  const orders: Action[] = [{ kind: 'meetup' }, build('eco')]
  assert.ok(!review(g, a, 'eco').met)
  const end = play(g, orders)
  assert.ok(ecosystemUsers(end.companies[0]) < ecosystemUsers(end.companies[1]))
  assert.equal(end.finish?.victory, 'eco')
  assert.equal(end.companies[0].project.eco, 2)
  a.lastPenalty = g.turn - 1
  const blocked = play(g, orders)
  assert.equal(blocked.companies[0].project.eco, 1)
  assert.equal(apiAdoptions(blocked.companies[0]), 4)
  assert.equal(blocked.finish, undefined)
})

test('资金不足不能靠紧急融资完工，出让股权并暂停工程与竞拍一轮', () => {
  const g = match([0, 1], 2033),
    a = g.companies[0]
  prepare(g, a, 'civic')
  a.cash = 36
  a.labLevel = 4
  a.cluster = 5
  a.team = [4, 6, 8].map((talent) => ({ talent, end: g.turn + 4 }))
  a.center = 'lab'
  a.cards = [0, 1].map(() => ({ vendor: 1, generation: 1, use: 'service', turn: g.turn - 1 }))
  g.rule = 'balance'
  a.equity = 88
  const w = play(g, [build('civic')])
  const b = w.companies[0]
  assert.ok(!w.finish)
  assert.equal(b.cash, 22)
  assert.equal(b.equity, 90)
  assert.equal(b.project.civic, 1)
  assert.equal(b.rescued, 1)
  assert.ok(frozen(w, b))
  assert.match(projectReason(w, b, 'civic'), /暂停/)
  for (const kind of ['bid', 'tender', 'city', 'recruit'])
    assert.match(preview(w, 0, [{ kind } as Action]).error!, /暂停/)
  assert.ok(!preview(w, 0, [{ kind: 'consult' }]).error)
  assert.equal(frozen({ ...w, turn: w.turn + 1 }, b), false)
  charge(w)
})

test('有据谴责免行动，并能在同一轮阻止治理验收，扣分不重复叠加', () => {
  const g = match([0, 1, 2], 2033),
    a = g.companies[0]
  prepare(g, a, 'civic')
  assert.equal(actionCost(denounce, g, g.companies[1]), 1)
  assert.equal(play(g, [build('civic')], [denounce]).finish?.winner, 0)
  g.relations = [1, 2].map((b) => ({
    a: 0,
    b,
    status: 'neutral',
    until: 0,
    grievance: { by: 0, turn: g.turn - 1, reason: '撕毁协议' },
  }))
  assert.equal(actionCost(denounce, g, g.companies[1]), 0)
  const w = play(g, [build('civic')], [denounce], [denounce])
  const c = w.companies[0]
  assert.equal(c.rep, a.rep - 2)
  assert.equal(c.project.civic, 1)
  assert.ok(sanctioned(w, c))
  const offer = w.env.tenders[0]
  addModel(w, c, offer.sector)
  const base = tenderScore(w, { ...c, lastPenalty: undefined }, offer, 0).value
  for (const dt of [1, 2, 3, 4])
    assert.equal(tenderScore({ ...w, turn: g.turn + dt }, c, offer, 0).value, round(base - (dt <= 3 ? 6 : 0)))
  const clear = { ...w, turn: g.turn + 2 }
  assert.equal(sanctioned(clear, c), false)
  assert.ok(review(clear, c, 'civic').met)
  assert.ok(!review(clear, { ...c, lastBreach: g.turn }, 'civic').met)
  assert.ok(review({ ...clear, turn: g.turn + 3 }, { ...c, lastBreach: g.turn }, 'civic').met)
})

test('降价时已认证且能覆盖成本，可在谴责当轮或下一轮多花 1 点行动听证', () => {
  const g = match([0, 1], 2031)
  const model = addModel(g, g.companies[0])
  model.price = 26
  model.certified = true
  const competitor = addModel(g, g.companies[1])
  competitor.price = 12
  for (const product of [model, competitor]) {
    product.stat = [86, 86, 86, 86, 86]
    product.quality = 86
  }
  const prior = play(g)
  const low: Action = { kind: 'price', sector: 1, value: 11 }
  const opened = play(prior, [low])
  const owner = opened.companies[0]
  prepare(opened, owner, 'civic')
  const hearing: Action = { kind: 'project', path: 'civic', hearing: true }
  const normal = build('civic')
  assert.match(dispute(opened, 1, 0), /降价抢客/)
  assert.ok(canHear(opened, owner))
  const p = preview(opened, 0, [hearing])
  assert.equal(p.error || '', '')
  assert.equal(p.ap, 1)
  assert.equal(p.me.cash, owner.cash - projectCost.civic)
  assert.equal(actionCost(hearing, opened, owner), 2)
  assert.ok(preview(opened, 0, [{ kind: 'consult' }, { kind: 'finance' }, hearing]).error)
  assert.ok(botOrders(opened, 0, 'civic').some((o) => o.kind === 'project' && o.hearing))
  assert.match(preview(opened, 0, [{ ...hearing, path: 'eco' }]).error!, /听证/)
  assert.match(preview(opened, 0, [{ ...hearing, hearing: 1 } as unknown as Action]).error!, /听证/)
  const blocked = play(opened, [normal], [denounce])
  assert.equal(blocked.companies[0].project.civic, 1)
  assert.match(preview(blocked, 0, [normal]).error!, /等 1 轮/)
  assert.equal(play(blocked, [hearing]).finish?.winner, 0)
  const cleared = play(opened, [hearing], [denounce])
  const winner = cleared.companies[0]
  assert.equal(cleared.finish?.winner, 0)
  assert.equal(winner.rep, blocked.companies[0].rep)
  assert.equal(winner.lastPenalty, opened.turn)
  assert.ok(sanctioned(cleared, winner))
  assert.ok(review(cleared, winner, 'civic').met)
  assert.ok(cleared.reports[0].lines.some((l) => l.text.includes('听证通过')))
  assert.equal(canHear(opened, { ...owner, lastBreach: opened.turn - 2 }), false)
  prior.companies[0].models[0].certified = false
  const noAudit = play(prior, [low])
  prepare(noAudit, noAudit.companies[0], 'civic')
  assert.match(dispute(noAudit, 1, 0), /降价抢客/)
  assert.match(preview(noAudit, 0, [hearing]).error!, /没有符合/)
})

test('低于成本、撕毁协议与多家公司同时举证时，听证不能消除其他处罚', () => {
  const g = match([0, 1, 2], 2033)
  const c = g.companies[0]
  prepare(g, c, 'civic')
  const hearing: Action = { kind: 'project', path: 'civic', hearing: true }
  g.relations = [
    {
      a: 0,
      b: 1,
      status: 'neutral',
      until: 0,
      grievance: { by: 0, turn: g.turn - 1, reason: '搜索助手领域降价抢客', covered: false },
    },
    { a: 0, b: 2, status: 'neutral', until: 0, grievance: { by: 0, turn: g.turn - 2, reason: '撕毁协议' } },
  ]
  assert.match(preview(g, 0, [hearing]).error!, /没有符合/)
  g.relations[0].grievance!.covered = true
  for (const [a, b] of [
    [1, 2],
    [2, 1],
  ]) {
    g.relations[0].b = a
    g.relations[1].b = b
    const next = play(g, [hearing], [denounce], [denounce])
    assert.equal(next.companies[0].project.civic, 1)
    assert.equal(canHear(next, next.companies[0]), false)
    assert.equal(next.companies[0].rep, c.rep - 2)
  }
  c.project.civic = 0
  assert.match(preview(g, 0, [hearing]).error!, /没有符合/)
})

test('外交争议优先按类型判定和显示，旧存档保留原始原因', () => {
  const g = match([0, 1], 2022)
  const legacy = { by: 0, turn: g.turn - 1, reason: '撕毁协议' }
  g.relations = [{ a: 0, b: 1, status: 'neutral', until: 0, grievance: legacy }]
  assert.equal(isSeverGrievance(undefined), false)
  assert.equal(isSeverGrievance(legacy), true)
  assert.equal(dispute(g, 1, 0), '撕毁协议')
  const price = { ...legacy, reason: '搜索助手领域降价抢客' }
  assert.equal(isSeverGrievance(price), false)
  assert.equal(grievanceText(price), price.reason)
  assert.equal(grievanceText({ ...price, kind: 'undercut' }), price.reason)

  const edge = g.relations[0]
  edge.grievance = { ...price, kind: 'sever' }
  assert.equal(isSeverGrievance(edge.grievance), true)
  assert.equal(dispute(g, 1, 0), '撕毁协议')
  edge.grievance = { ...legacy, kind: 'undercut', sector: 0 }
  assert.equal(isSeverGrievance(edge.grievance), false)
  assert.equal(dispute(g, 1, 0), '工业视觉领域降价抢客')
  assert.equal(dispute(g, 0, 1), '')
  g.turn += 4
  assert.equal(dispute(g, 1, 0), '')
})

test('撕毁协议同时保存争议类型和旧版可读的原因', () => {
  const g = match([0, 1], 2022)
  g.relations = [{ a: 0, b: 1, status: 'friend', until: g.turn + 6 }]
  const next = play(g, [{ kind: 'statement', move: 'sever', to: 1 }])
  assert.deepEqual(relation(next, 0, 1)?.grievance, { by: 0, turn: g.turn, kind: 'sever', reason: '撕毁协议' })
})

test('自动定价避让友好公司，手调覆盖当轮，降价确实抢走份额才违约', () => {
  const g = match([0, 1], 2022)
  const [a, b] = g.companies
  const m = addModel(g, a),
    other = addModel(g, b)
  m.price = 26
  other.price = 9
  const last = play(g)
  last.relations = [{ a: 0, b: 1, status: 'friend', until: last.turn + 6 }]
  const promised = last.companies[0]
  assert.ok(friendly(last, 0, 1))
  assert.equal(priceWarning(last, 0, 1, 9), '')
  assert.match(priceWarning(last, 0, 1, 8), /谷歌 DeepMind/)
  assert.ok(friendly(play(last, [{ kind: 'price', sector: 1, value: 25 }]), 0, 1))
  const auto: Action = { kind: 'pricing', policy: 'undercut', sector: 1 }
  const manual: Action = { kind: 'price', sector: 1, value: 8 }
  const safe = play(last, [auto])
  assert.equal(safe.companies[0].models[0].price, 9)
  assert.ok(friendly(safe, 0, 1))
  assert.equal(safe.companies[0].lastBreach, undefined)
  for (const orders of [[manual], [auto, manual]]) {
    const next = play(last, orders)
    const grievance = relation(next, 0, 1)!.grievance!
    assert.equal(grievance.kind, 'undercut')
    assert.equal(grievance.sector, 1)
    assert.equal(grievance.reason, '搜索助手领域降价抢客')
    assert.equal(dispute(next, 1, 0), '搜索助手领域降价抢客')
    assert.match(next.log.find((e) => e.title === '友好破裂')!.text, /^OpenAI 在搜索助手领域降价抢客，/)
    assert.equal(friendly(next, 0, 1), false)
    assert.equal(next.companies[0].rep, promised.rep - 4)
    assert.equal(next.companies[0].lastBreach, last.turn)
  }
})

test('第三家抢走双方份额时，降价方没有抢客，不中断友好', () => {
  const g = match([0, 1, 2], 2022)
  const [a, b, c] = g.companies
  addModel(g, a).price = 12
  addModel(g, b).price = 11
  const last = play(g)
  last.relations = [{ a: 0, b: 1, status: 'friend', until: last.turn + 6 }]
  const third = addModel(last, last.companies[c.id])
  third.stat = [100, 100, 100, 100, 100]
  third.quality = 100
  third.price = 3
  const next = play(last, [{ kind: 'price', sector: 1, value: 10 }])
  const lost = (i: number) => last.companies[i].sales[0].share - next.companies[i].sales[0].share
  assert.ok(lost(0) > 0 && lost(1) >= 4)
  assert.equal(dispute(next, 1, 0), '')
  assert.ok(friendly(next, 0, 1))
})

test('跨代标准保留成员、折半影响力，其他成员能另发协议，连任不叠加历史红利', () => {
  const g = match([0, 1], 2013)
  const [a, b] = g.companies
  for (const c of [a, b]) {
    c.standard = 0
    addModel(g, c)
  }
  g.industry.standards = [
    { name: '互联', founder: 0, family: 'api', strength: 100, installed: 50, established: 0 },
  ]
  g.industry.race[0][0] = 200
  const w = play(g)
  const s = w.industry.standards[0]
  assert.equal(w.industry.waves.length, 1)
  assert.equal(s.terms, 1)
  assert.equal(s.strength, 50)
  assert.deepEqual(
    w.companies.map((c) => c.standard),
    [0, 0]
  )
  const own: Action = { kind: 'createStandard', family: 'api', name: '新接口' }
  assert.ok(!preview(w, 1, [own]).error)
  assert.ok(preview(w, 0, [own]).error)
  w.turn = firstTurnOf(w, 2016)
  w.industry.race[0][0] = 200
  const again = play(w)
  assert.equal(again.industry.standards[0].terms, 2)
  assert.equal(formatNetwork(again, { ...a, standard: -1 }, 'api'), 0.06)
})

test('AGI 可在 2028 年通过高投入触发，仍需三个公开试验', () => {
  const g = match([0, 1], 2027)
  waves(g, AGI_STAGE - 1)
  const gate = frontGoal(g)
  assert.equal(gate.earliest, 2028)
  assert.equal(gate.target, Math.ceil(gate.normalTarget * 1.66))
  g.industry.race[0][0] = 500
  assert.equal(play(g).industry.waves.length, AGI_STAGE - 1)
  g.companies[0].proofs = [0, 1, 2].map((test) => ({ test, model: 'X', turn: g.turn, value: 100 }))
  const next = play(g)
  assert.equal(next.industry.waves.length, AGI_STAGE)
  assert.equal(yearOf(next), 2028)
})

test('自动定价使用上轮公开价，手调只覆盖当轮，重复设置可以撤销和替换', () => {
  const g = match([0, 1, 2], 2020),
    [a, b, c] = g.companies
  const m = addModel(g, a)
  addModel(g, b).price = 8
  addModel(g, c).price = 12
  const fx = effects(g, a)
  assert.equal(quoteFor(g, a, m, fx, 'median'), 10)
  assert.equal(quoteFor(g, a, m, fx, 'premium'), 12)
  assert.equal(quoteFor(g, a, m, fx, 'undercut'), 7)
  const margin = quoteFor(g, a, m, fx, 'margin')
  assert.ok(margin * 0.8 >= unitRate(m, fx))
  const auto: Action = { kind: 'pricing', policy: 'median', sector: 1 }
  assert.equal(queue([auto], { ...auto, policy: 'margin' }).length, 1)
  const first = preview(g, 0, [auto])
  assert.equal(first.ap, 3)
  assert.equal(first.me.models[0].price, 10)
  const w = play(
    g,
    [auto, { kind: 'price', sector: 1, value: 20 }],
    [{ kind: 'price', sector: 1, value: 16 }]
  )
  assert.equal(w.companies[0].models[0].price, 20)
  assert.equal(preview(w, 0, []).me.models[0].price, 14)
  assert.equal(preview(w, 0, [{ ...auto, policy: 'manual' }]).me.models[0].price, 20)
  assert.equal(play(w).companies[0].models[0].price, 14)
  assert.equal(m.pricing, undefined)
})

test('蒸馏双档降本与评测同步，私有部署和同标准的续约份额没有重复分配', () => {
  const g = match([0, 1], 2021),
    [a, b] = g.companies
  const m = addModel(g, a, 3, 'private', 2)
  addModel(g, b, 3)
  const dual: Action = { kind: 'routing', sector: 3, dual: true }
  assert.match(preview(g, 0, [dual]).error!, /蒸馏/)
  a.techs.push(g.available.find((x) => x.startsWith('3.2'))!)
  const p = preview(g, 0, [dual])
  assert.equal(p.error, undefined)
  assert.equal(p.ap, 3)
  const switched = p.me.models[0]
  const fx = effects(g, p.me)
  assert.equal(ratedQuality(switched), round(m.quality - 3))
  assert.ok(Math.abs(unitRate(switched, fx) / unitRate(m, fx) - 0.7) < 1e-6)
  assert.equal(m.dual, undefined)
  const w = play(g, [dual])
  const current = w.companies[0]
  const fraction = current.sales[0].share / 100
  assert.ok(Math.abs(retainedShare(w, current, switched) - fraction * 0.24) < 1e-6)
  current.standard = 0
  w.industry.standards = [
    { name: '接口', family: 'private', strength: 20, founder: 0, installed: 2, established: g.turn },
  ]
  assert.ok(Math.abs(retainedShare(w, current, switched) - fraction * 0.31) < 1e-6)
  const next = clearMarkets(w).flat()
  assert.ok(sum(next.map((s) => s.share)) <= 100)
  assert.ok(sum(next.map((s) => s.units)) <= w.env.demand[3] + 0.1)
  const t = { ...w.env.tenders[0], sector: 3, threshold: m.quality - 1 }
  assert.equal(tenderScore(w, current, t, 0).reason, '通用评测不足')
})

test('历史用户、联合研究和实验室分享三份额外数据，两款新品不能重复消费', () => {
  const g = match([0, 1], 2021),
    a = g.companies[0]
  const last = addModel(g, a)
  a.cash = 500
  last.reach = 79.9
  assert.equal(feedback(g, a).available, 0)
  last.reach = 80
  assert.equal(feedback(g, a).available, 1)
  last.reach = 320
  assert.equal(feedback(g, a).available, 2)
  a.center = 'lab'
  g.pacts = [{ from: 0, to: 1, deal: 'research', end: g.turn + 1 }]
  assert.equal(feedback(g, a).available, 3)
  const launch = (sector: number, n: number): Action => ({
    kind: 'launch',
    design: { ...template(g, a, sector, 0, 0, 'api'), data: [n, 0, 0, 0] },
  })
  const p = preview(g, 0, [launch(1, 10)])
  assert.equal(p.error, undefined)
  assert.equal(feedback(g, p.me).available, 1)
  assert.ok(preview(g, 0, [launch(1, 10), launch(0, 10)]).error)
  assert.ok(!preview(g, 0, [launch(1, 10), launch(0, 9)]).error)
  assert.ok(preview(g, 0, [launch(0, 7)]).error)
  assert.ok(preview(g, 0, [launch(0, 12)]).error)
})

test('专项中心开放需技术或行业进度，3 轮后可改建，奖励不能并存', () => {
  const g = match([0, 1], 2022),
    a = g.companies[0]
  const center: Action = { kind: 'center', option: 'lab' }
  assert.ok(preview(g, 0, [center]).error)
  a.techs.push(g.available.find((x) => x.startsWith('0.7'))!)
  const baseline = effects(g, a)
  const p = preview(g, 0, [center])
  assert.equal(p.me.cash, a.cash - 34)
  assert.equal(effects(g, p.me).upkeep, baseline.upkeep + 4)
  assert.equal(effects(g, p.me).lab, baseline.lab + 4)
  const w = play(g, [center])
  const grid: Action = { kind: 'center', option: 'grid' }
  assert.match(preview(w, 0, [grid]).error!, /改建/)
  w.turn = g.turn + 3
  const q = preview(w, 0, [grid])
  assert.ok(!q.error)
  assert.equal(effects(w, q.me).lab, effects(w, w.companies[0]).lab - 4)
  assert.equal(effects(w, q.me).supply, effects(w, w.companies[0]).supply + 10)
  assert.equal(feedback(w, q.me).lab, 0)
  waves(g, 5)
  assert.ok(!preview(g, 1, [grid]).error)
})

test('事故由种子决定，认证可在同轮消除风险，低可信旗舰承担附加费', () => {
  const g = match([0, 1], 2026),
    a = g.companies[0]
  a.cash = 500
  a.brand = [16, 16, 16, 16, 16]
  const design = { ...template(g, a, 0, 3, 0, 'api'), data: [8, 0, 0, 0] as [number, number, number, number] }
  const m = buildModel(g, a, design)
  assert.ok(m.stat[4] < auditLine(g))
  assert.ok(riskFor(g, a, m) > 0)
  assert.equal(riskFor(g, a, { ...m, size: 1 }), 0)
  assert.equal(riskFor(g, a, { ...m, certified: true }), 0)
  assert.equal(riskFor(g, { ...a, center: 'review' }, m), Math.ceil(riskFor(g, a, m) / 2))
  g.rule = 'review'
  assert.equal(buildModel(g, a, design).cost, m.cost + 12)
  g.industry.phase = 'bubble'
  const release: Action = { kind: 'launch', design }
  let seen = false
  for (let n = 0; n < 100; n++) {
    g.config.seed = 'incident-' + n
    const w = play(g, [release])
    if (!w.companies[0].incidents) continue
    assert.equal(w.companies[0].models[0].incident, true)
    assert.equal(w.companies[0].brand[1], 10)
    assert.deepEqual(play(g, [release]), w)
    seen = true
    break
  }
  assert.ok(seen)
  a.center = 'review'
  const safe = { ...design, data: [0, 0, 0, 8] as [number, number, number, number] }
  a.techs = g.available.filter((id) => id.startsWith('4.'))
  const model = buildModel(g, a, safe)
  assert.ok(model.stat[4] >= auditLine(g))
  assert.equal(riskFor(g, a, model), 0)
  model.stat[4] = auditLine(g)
  assert.equal(riskFor(g, a, model), 0)
  model.stat[4] -= 1
  assert.ok(riskFor(g, a, model) > 0)
  const w = play(g, [
    { kind: 'launch', design: safe },
    { kind: 'audit', sector: 0 },
  ])
  assert.equal(w.companies[0].models[0].certified, true)
  assert.ok(!w.companies[0].incidents)
})

test('动态议案对局势作出反应，算力税按期初集群征收且资金守恒', () => {
  const g = match([0, 1, 2, 3, 4], 2022)
  const [a, b] = g.companies
  assert.ok(g.env.ballot.length)
  assert.ok(!g.env.ballot.includes('balance') && !g.env.ballot.includes('review'))
  a.cluster = b.cluster = 3
  addModel(g, b, 1, 'api', 3)
  g.env = createRound(g)
  assert.ok(g.env.ballot.includes('balance') || g.env.ballot.includes('review'))
  assert.equal(g.env.ballot.filter((k) => ['review', 'balance', 'buffer'].includes(k)).length, 1)
  const grants = g.companies.map((c) => effects(g, c).grant)
  g.rule = 'balance'
  const net = g.companies.map((c) => round(effects(g, c).grant - grants[c.id]))
  assert.deepEqual(net.slice(0, 2), [-4, -4])
  assert.equal(round(sum(net)), 0)
  assert.ok(net.slice(2).every((v) => v === 2.6 || v === 2.7))
  const plans = play(g, [], [], [{ kind: 'expand' }])
  assert.equal(plans.reports[2].grant, effects(g, g.companies[2]).grant)
})

test('签约金只划拨一次，未签约退还，附款共享集群优先于友好购卡', () => {
  const g = match([0, 3, 1], 2020)
  const offer: Action = { kind: 'propose', to: 1, deal: 'cloud', bonus: 12 }
  const open = play(g, [offer])
  assert.equal(open.reports[0].transfers, -12)
  assert.equal(open.offers[0].bonus, 12)
  assert.ok(open.reports[1].lines.some((l) => l.text === 'OpenAI 邀请你签订「共享集群」协议，签约后你将收到 12M 签约金，下轮可答复。'))
  const declined = play(open)
  assert.equal(declined.reports[0].transfers, 12)
  assert.equal(declined.offers.length, 0)
  assert.equal(play(declined).reports[0].transfers, 0)
  const signed = play(open, [], [{ kind: 'accept', from: 0 }])
  assert.equal(signed.reports[1].transfers, 12)
  assert.ok(signed.reports[1].lines.some((l) => l.text === '收到 OpenAI 支付的签约金 12M。'))
  assert.equal(signed.reports[0].transfers, 0)
  assert.equal(signed.pacts[0].bonus, 12)
  for (const w of [open, declined, signed]) charge(w)
  signed.companies[1].stock = {
    generation: 1,
    use: 'training',
    cost: 12,
    price: 18,
    quantity: 1,
    to: -1,
    turn: signed.turn - 1,
  }
  signed.relations = [{ a: 1, b: 2, status: 'friend', until: signed.turn + 5 }]
  const buy: Action = { kind: 'buyCard', vendor: 1, slot: 0 }
  const done = play(signed, [buy], [], [buy])
  assert.equal(done.companies[0].cards?.[0].vendor, 1)
  assert.equal(done.reports[2].bids, 0)
  charge(done)
})

test('高价竞聘冻结岗位，原公司可同价续约，放弃后人才只在新公司服务 5 轮', () => {
  const g = match([0, 1, 2], 2020)
  g.companies[0].team = [{ talent: 1, end: g.turn + 1 }]
  const bid = reserveBid(1)
  const offer: Action = { kind: 'recruit', talent: 1, amount: bid }
  assert.match(preview(g, 1, [{ ...offer, amount: bid - 1 }]).error!, /报价/)
  const pending = play(g, [], [offer], [{ ...offer, amount: bid + 3 }])
  assert.equal(pending.recruiting?.[0].bidder, 2)
  assert.equal(pending.reports[1].transfers, 0)
  assert.equal(pending.reports[2].transfers, -bid - 3)
  assert.equal(openSeats(pending, pending.companies[2]), 2)
  const retain: Action = { kind: 'retain', talent: 1 }
  assert.equal(preview(pending, 0, [retain]).ap, 3)
  const kept = play(pending, [retain])
  assert.equal(kept.reports[2].transfers, bid + 3)
  const renewal = 'OpenAI 与马库斯同价续约 5 轮。'
  assert.ok(kept.reports[0].lines.some((l) => l.text === renewal))
  assert.ok(kept.reports[2].lines.some((l) => l.text === renewal + `你收回 ${bid + 3}M 签约金，并获得 2 点科研。`))
  assert.equal(kept.companies[0].team[0].end, kept.turn + 5)
  assert.equal(kept.companies[2].team.length, 0)
  assert.ok(kept.companies[0].team[0].renewed)
  assert.equal(pending.companies[1].science, play(g).companies[1].science + 2)
  assert.equal(kept.companies[2].science, play(pending).companies[2].science + 2)
  assert.equal(openSeats(kept, kept.companies[2]), 3)
  let renewed = kept
  for (let i = 0; i < 3; i++) renewed = play(renewed)
  assert.match(preview(renewed, 1, [offer]).error!, /公开人才池/)
  renewed = play(play(renewed))
  assert.ok(!renewed.companies[0].team.length)
  let joined = play(pending)
  assert.ok(joined.reports[0].lines.some((l) => l.text === '马库斯转投 Meta，新合约为期 5 轮。'))
  assert.equal(joined.companies[0].team.length, 0)
  assert.equal(joined.companies[2].team[0].end, joined.turn + 5)
  assert.equal(joined.reports[2].spend, bid + 3)
  assert.equal(joined.recruiting?.length, 0)
  for (const w of [pending, kept, joined]) charge(w)
  for (let i = 0; i < 5; i++) joined = play(joined)
  assert.equal(joined.companies[2].team.length, 0)
})

test('黄金时代八席各带一款产品和 10 项技术，前 8 年逐年、后 8 年按半年推进', () => {
  const g = match([0, 1, 2, 3, 4, 5, 6, 7], 2020, true)
  assert.equal(lengthOf(g), 24)
  assert.equal(g.turn, 0)
  for (const c of g.companies) {
    assert.equal(c.techs.length, 10)
    assert.equal(c.cluster, 2)
    assert.equal(c.models.length, 1)
  }
  assert.equal(g.industry.waves.length, 2)
  for (let t = 0; t < 24; t++) {
    g.turn = t
    const year = t < 8 ? 2020 + t : 2028 + Math.floor((t - 8) / 2)
    assert.equal(yearOf(g), year)
    assert.equal(buyersMarket(g).generation, generation(year))
    assert.equal(firstTurnOf(g, year), t < 8 ? t : t - (t % 2))
    if (t >= 8) assert.match(turnLabel(g), t % 2 ? /下半年/ : /上半年/)
  }
  assert.equal(yearsAfter(g, 1, 12), 18)
  assert.equal(yearsSince(g, 7), 8.5)
  assert.throws(() => newMatch({ ...g.config, origins: true }, []))
  assert.throws(() => newMatch({ ...g.config, speed: 2 }, []))
})

test('首屏八家公司各自改变发布、试验、开源、显卡、认证、蒸馏、出租或设备门槛', () => {
  const g = match([0, 1, 2, 3, 4, 5, 6, 7], 2020)
  const [open, google, meta, nvidia, anthropic, deepseek, alibaba, mistral] = g.companies
  const product = addModel(g, open)
  product.released = g.turn
  assert.equal(actionCost({ kind: 'promote', sector: 1 }, g, open), 0)
  assert.equal(actionCost({ kind: 'trial', sector: 1, test: 0 }, g, google), 0)
  google.proofs = [{ turn: g.turn - 1, model: 'X', value: 100, test: 1 }]
  assert.equal(actionCost({ kind: 'trial', sector: 1, test: 0 }, g, google), 1)
  const old = addModel(g, meta)
  old.released = g.turn - 2
  assert.equal(actionCost({ kind: 'release', sector: 1 }, g, meta), 0)
  assert.ok(canSell(nvidia) && !canSell(open))
  const privateModel = addModel(g, anthropic, 0, 'private', 3)
  g.industry.phase = 'bubble'
  privateModel.stat[4] = auditLine(g) - 1
  assert.equal(riskFor(g, anthropic, privateModel), 0)
  assert.ok(riskFor(g, open, privateModel) > 0)
  anthropic.retired.push({ ...privateModel, certified: true })
  assert.equal(auditInfo(g, anthropic, privateModel).cost, 7)
  const draft = { ...template(g, deepseek, 0, 1, 0, 'api'), method: 'lite' }
  const raw = buildModel(g, deepseek, draft)
  const base = addModel(g, deepseek, 1)
  base.stat = [1, 1, 1, 1, 1]
  assert.deepEqual(buildModel(g, deepseek, { ...draft, base: base.id }).stat, raw.stat)
  addModel(g, alibaba, 0, 'private')
  assert.equal(actionCost({ kind: 'host', units: 1, rate: 60 }, g, alibaba), 0)
  const meet = addModel(g, mistral, 0, 'open', 1)
  const job = { sector: 0, name: '本地工具', limit: 0, weight: 0.15 }
  assert.ok(fitProject(g, mistral, meet, job, false))
  assert.equal(fitProject(g, open, meet, job, false), undefined)
})

test('IBM 可以通过一次认证或中标转型，同行基础模型和端侧模型保留公司特色', () => {
  const g = match([20, 15, 23, 19], 2020)
  const [ibm, hugging, search, apple] = g.companies
  assert.equal(FACTIONS[ibm.faction].name, 'IBM')
  assert.equal(DOSSIERS[20].ready(ibm), false)
  assert.equal(DOSSIERS[20].ready({ ...ibm, tenders: 1 }), true)
  assert.equal(DOSSIERS[20].ready({ ...ibm, audits: 1 }), true)
  const design = { ...template(g, ibm, 3, 0, 0, 'private'), arch: 'trust' }
  assert.ok(preview(g, 0, [{ kind: 'launch', design }]).error)
  ibm.techs.push('4.0')
  assert.ok(!preview(g, 0, [{ kind: 'launch', design }]).error)
  assert.equal(auditInfo(g, ibm, buildModel(g, ibm, design)).cost, 4)
  assert.equal(auditInfo(g, ibm, buildModel(g, ibm, { ...design, license: 'api' })).cost, 8)
  const origin = addModel(g, hugging, 1, 'open')
  assert.equal(actionCost({ kind: 'publishArchive', model: '1-0' }, g, hugging), 0)
  const product = template(g, search, 1, 3, 0, 'api')
  const m = buildModel(g, search, product),
    derivative = buildModel(g, search, { ...product, base: origin.id })
  assert.equal(m.compute - derivative.compute, 4)
  assert.ok(derivative.stat[1] >= m.stat[1] + 2 && derivative.stat[4] >= m.stat[4] + 2)
  addModel(g, apple, 0, 'api', 0)
  const local = clearMarkets(g)[3][0]
  const ordinary = clearMarkets(
    g,
    g.companies.map((c) => (c.id === 3 ? { ...apple, faction: 0 } : c))
  )[3][0]
  assert.ok(local.load <= ordinary.load)
})

test('企业订阅增加办公和编程的续约，讯飞转型需要覆盖两个认证领域或赢得一次采购', () => {
  const g = match([13, 26], 2022)
  const [ms, fly] = g.companies
  assert.equal(DOSSIERS[26].ready({ ...fly, sectorsAudited: [0] }), false)
  assert.equal(DOSSIERS[26].ready({ ...fly, sectorsAudited: [0, 1] }), true)
  assert.equal(DOSSIERS[26].ready({ ...fly, tenders: 1 }), true)
  for (const sector of [1, 3, 4]) addModel(g, ms, sector)
  const w = play(g)
  const company = w.companies[0]
  for (const m of company.models) {
    const share = company.sales.find((s) => s.id === m.id)!.share / 100
    assert.ok(Math.abs(retainedShare(w, company, m) - share * (m.sector === 1 ? 0.08 : 0.2)) < 0.0001)
  }
})

test('百度用搜索反馈训练，腾讯联动推广，商汤可借工业视觉产品建设中心', () => {
  const g = match([8, 9, 25], 2022)
  const [baidu, tencent, sense] = g.companies
  addModel(g, baidu)
  addModel(g, tencent, 2)
  addModel(g, tencent, 3)
  assert.equal(feedback(g, baidu).search, 0)
  const after = play(g, [], [{ kind: 'promote', sector: 2 }])
  assert.equal(feedback(after, after.companies[0]).search, 1)
  assert.deepEqual(after.companies[1].campaigns, [0, 0, g.turn + 3, g.turn + 3, 0])
  assert.equal(after.reports[1].spend, 7)
  waves(g, 5)
  const center: Action = { kind: 'center', option: 'lab' }
  assert.equal(preview(g, 2, [center]).ap, 2)
  addModel(g, sense, 0)
  assert.equal(preview(g, 2, [center]).ap, 3)
  const withCenter = preview(g, 2, [center]).me
  assert.equal(withCenter.cash, sense.cash - 34)
  assert.equal(effects(g, withCenter).upkeep, effects(g, sense).upkeep)
  const noVision = preview(g, 2, [center, { kind: 'retire', sector: 0 }]).me
  assert.equal(effects(g, noVision).upkeep, effects(g, sense).upkeep + 4)
})

test('联机拒绝虚构的中心、负签约金和畸形路由，不改动原局', () => {
  const g = match([0, 1], 2020, true)
  const before = JSON.stringify(g)
  for (const action of [
    { kind: 'center', option: '__proto__' },
    { kind: 'propose', to: 1, deal: 'cloud', bonus: -1 },
    { kind: 'propose', to: 1, deal: 'channel', bonus: 100 },
    { kind: 'pricing', policy: 'free', sector: g.companies[0].models[0].sector },
    { kind: 'routing', dual: 'yes', sector: g.companies[0].models[0].sector },
    { kind: 'recruit', talent: -1, amount: 60 },
    { kind: 'retain', talent: 0 },
  ] as unknown as Action[]) {
    assert.ok(preview(g, 0, [action]).error)
    assert.throws(() => play(g, [action]))
    assert.equal(JSON.stringify(g), before)
  }
})

test('换代和下架保留历代用户，开放旧版不重复累计', () => {
  const g = match([15, 1], 2020)
  const a = g.companies[0]
  a.cash = 500
  const old = addModel(g, a, 1, 'api')
  old.reach = 320
  const generation = play(g, [{ kind: 'launch', design: template(g, a, 1, 0, 0, 'api') }])
  const c = generation.companies[0]
  const total = round(320 + c.models[0].reach)
  assert.equal(feedback(generation, c).reach, total)
  assert.equal(feedback(generation, c).feedback, 2)
  const off = play(generation, [
    { kind: 'retire', sector: 1 },
    { kind: 'publishArchive', model: old.id },
  ])
  assert.equal(off.companies[0].opened.length, 1)
  assert.equal(feedback(off, off.companies[0]).reach, total)
  assert.equal(feedback(off, off.companies[0]).available, 2)
  assert.equal(feedback(g, a).reach, 320)
})

test('换代后的同行衍生仍计入 2 轮验收窗口，过期或受谴责后失效', () => {
  const g = match([0, 1, 2], 2024)
  const [a, b] = g.companies
  const base = addModel(g, a, 1, 'open')
  const child = addModel(g, b, 1)
  child.base = base.id
  const settled = { forks: 0, profit: 0, sold: 0 }
  assert.ok(review(g, a, 'eco', settled).met)
  b.models = []
  b.retired = [{ ...child, retired: g.turn }]
  assert.ok(review(g, a, 'eco', settled).met)
  assert.ok(!review(g, { ...a, lastPenalty: g.turn - 1 }, 'eco', settled).met)
  assert.ok(!review({ ...g, turn: g.turn + 1 }, a, 'eco', settled).met)
  assert.ok(review({ ...g, turn: g.turn + 1 }, a, 'eco', { ...settled, forks: 1 }).met)
})

test('三项压力同时出现仍有两项常规议案，旧事故 4 轮后退出议程', () => {
  const g = match([0, 1, 2], 2022)
  const a = g.companies[0]
  const m = addModel(g, a, 1, 'api', 3)
  m.incident = true
  a.incidents = 1
  a.cluster = 3
  g.industry.risk = 60
  const ballot = createRound(g).ballot
  assert.deepEqual(ballot, createRound(g).ballot)
  assert.ok(ballot.includes('buffer'))
  assert.equal(new Set(ballot).size, 3)
  assert.ok(!ballot.includes('balance') && !ballot.includes('review'))
  g.rule = 'buffer'
  assert.ok(createRound(g).ballot.includes('review'))
  g.industry.risk = 0
  a.cluster = 0
  m.incident = false
  assert.ok(createRound(g).ballot.includes('review'))
  a.models = []
  a.retired = [{ ...m, incident: true, released: g.turn - 4, retired: g.turn - 1 }]
  assert.ok(createRound(g).ballot.includes('review'))
  a.retired[0].released--
  assert.ok(!createRound(g).ballot.includes('review'))
  g.rule = 'open'
  for (let i = 0; i < 40; i++) {
    g.config.seed = '议会-' + i
    const keys = createRound(g).ballot
    assert.equal(keys.length, 3)
    assert.equal(new Set(keys).size, 3)
    assert.ok(!keys.some((k) => ['open', 'balance', 'review', 'buffer'].includes(k)))
  }
})

test('4 种自动定价规则都避开最贵的友好伙伴，原价偏低时每轮仍可降 ¥1', () => {
  const g = match([0, 1, 2, 3], 2020)
  const [a, b, c, d] = g.companies
  const m = addModel(g, a)
  m.price = 18
  addModel(g, b).price = 13
  const top = addModel(g, c)
  top.price = 17
  addModel(g, d).price = 3
  g.relations = [1, 2].map((b) => ({ a: 0, b, status: 'friend', until: g.turn + 2 }))
  for (const policy of ['undercut', 'margin', 'median', 'premium'] as const) {
    const action: Action = { kind: 'pricing', policy, sector: 1 }
    assert.equal(preview(g, 0, [action]).me.models[0].price, 17)
  }
  top.price = 24
  m.price = 9
  const fx = effects(g, a)
  assert.equal(quoteFor(g, a, m, fx, 'undercut'), 8)
  assert.equal(quoteFor(g, a, m, fx, 'manual'), 9)
  assert.ok(quoteFor({ ...g, turn: g.turn + 2 }, a, m, fx, 'undercut') < 8)
})

test('电脑会在行动用尽后安排新 API 推广，也能免费开放旧版', () => {
  const g = match([0, 15, 1, 2])
  const [open, hub] = g.companies
  const old = addModel(g, hub)
  old.released = -2
  hub.retired = [{ ...old, retired: -1 }]
  hub.models = []
  hub.cash = open.cash = 160
  let promoted = false
  for (let i = 0; i < 50; i++) {
    g.config.seed = 'promote-' + i
    g.env = createRound(g)
    const list = botOrders(g, 0, 'tech')
    const plan = preview(g, 0, list)
    assert.ok(!plan.error)
    const j = plan.rows.findIndex((r) => r.action.kind === 'promote' && r.ap === 0)
    if (j >= 0 && sum(plan.rows.slice(0, j).map((r) => r.ap)) === 3) {
      promoted = true
      break
    }
  }
  assert.ok(promoted)
  const plan = preview(g, 1, botOrders(g, 1, 'eco'))
  assert.ok(!plan.error)
  assert.equal(plan.rows.filter((r) => r.action.kind === 'publishArchive' && r.ap === 0).length, 1)
  assert.equal(hub.retired[0].license, 'api')
})

test('开发者中心提高开源吸引力，与开源维护各放宽一档设备限制', () => {
  const g = match([0, 1], 2026)
  waves(g, 5)
  const a = g.companies[0]
  a.cash = 96
  const model = addModel(g, a, 1, 'open', 2)
  const job = { name: '语音项目', sector: 1, limit: 0, weight: 0.15 }
  const center: Action = { kind: 'center', option: 'hub' }
  const program: Action = { kind: 'program', sector: 1, service: 'support' }
  const p = preview(g, 0, [center])
  assert.equal(p.error, undefined)
  assert.ok(Math.abs(effects(g, p.me).open - effects(g, a).open - 0.12) < 1e-8)
  assert.equal(fitProject(g, p.me, model, job, false), undefined)
  assert.ok(fitProject(g, p.me, model, { ...job, limit: 1 }, false))
  const together = preview(g, 0, [center, program])
  assert.ok(!together.error)
  assert.ok(fitProject(g, together.me, model, job, false))
  assert.equal(fitProject(g, a, model, job, false), undefined)
  assert.equal(feedback(g, together.me).lab, 0)
})

test('字节的免费体验、MiniMax 的跨产品研究和快手的创作用户留存各有触发条件', () => {
  const g = match([10, 17, 27, 0], 2022)
  const [byte, mini, video, open] = g.companies
  for (const c of [byte, open]) {
    const m = addModel(g, c, 2)
    c.program = { sector: 2, service: 'free', start: g.turn }
    assert.equal(invoiceRate(c, m, effects(g, c)), c === byte ? 0.75 : 0.7)
    assert.equal(invoiceRate(c, addModel(g, c, 1), effects(g, c)), 1)
  }
  const before = effects(g, mini).lab
  addModel(g, mini, 2)
  const lab = effects(g, mini).lab
  assert.equal(lab, before + 1)
  addModel(g, mini, 3)
  assert.equal(effects(g, mini).lab, lab + 1)
  addModel(g, mini, 1)
  assert.equal(effects(g, mini).lab, lab + 1)
  const off = preview(g, mini.id, [{ kind: 'retire', sector: 2 }])
  assert.equal(effects(g, off.me).lab, lab)
  addModel(g, video, 2)
  addModel(g, video, 1)
  const next = play(g)
  const owner = next.companies[2]
  for (const m of owner.models) {
    const fraction = owner.sales.find((s) => s.id === m.id)!.share / 100
    assert.ok(Math.abs(retainedShare(next, owner, m) - fraction * (m.sector === 2 ? 0.24 : 0.08)) < 1e-6)
  }
})

test('阿里巴巴有开放权重或私有部署时挂牌 6 点以内免行动，超额挂牌正常计费', () => {
  const g = match([6, 1])
  const a = g.companies[0]
  const host: Action = { kind: 'host', rate: 75, units: 5 }
  assert.equal(preview(g, 0, [host]).ap, 2)
  addModel(g, a, 3, 'private')
  assert.equal(preview(g, 0, [host]).ap, 3)
  assert.equal(preview(g, 0, [{ ...host, units: 6 }]).ap, 3)
  assert.equal(preview(g, 0, [{ ...host, units: 7 }]).ap, 2)
  a.models = []
  a.openCount = 1
  assert.equal(preview(g, 0, [host]).ap, 3)
})

test('认证奖励按领域计首发，随后看新版本与实际用户', () => {
  for (const [history, points] of [
    [[], 4],
    [[0], 4],
    [[1], 3],
  ] as const) {
    const g = match()
    const c = g.companies[0]
    const m = addModel(g, c, 1)
    m.stat[4] = auditLine(g)
    c.sectorsAudited = [...history]
    c.audits = history.length
    const action: Action = { kind: 'audit', sector: 1 }
    const p = preview(g, c.id, [action])
    assert.equal(p.error, undefined)
    assert.equal(auditInfo(g, c, m).points, points)
    assert.equal(p.me.civic - c.civic, points)
    assert.deepEqual(p.me.sectorsAudited, [...new Set([...history, 1])])
    const next = play(g, [action])
    const company = next.companies[0]
    const users = sum(company.sales.map((s) => s.units))
    assert.ok(users > 0)
    const coverage = users / (sum(g.env.demand) / g.config.seats)
    assert.equal(round(company.civic - c.civic), round(points + Math.min(4.1, Math.sqrt(coverage) * 3.8)))
    assert.ok(next.reports[0].lines.some((l) => l.text.includes('通过可靠性认证。你获得 ' + points + ' 点治理分和 1 点声誉。')))
    assert.equal(m.certified ?? false, false)
  }
})
