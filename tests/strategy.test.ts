import { test } from 'node:test'
import assert from 'node:assert/strict'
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
  projectReason,
  projectRatio,
  projectWindow,
  score,
  template,
  prerequisites,
} from '../src/game/economy'
import { frontGoal, formatNetwork } from '../src/game/industry'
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
import { communityJobs, fitProject } from '../src/game/programs'
import { frozen, review, sanctioned } from '../src/game/review'
import { dispute, friendly, priceWarning } from '../src/game/relations'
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
  assert.equal(review(g, a, 'market', state).met, false)
  assert.equal(review(g, a, 'market', { ...state, profit: 0.1 }).met, true)
  a.sold = 10
  assert.equal(review(g, a, 'market', { ...state, sold: 1 }).met, true)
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
    assert.equal(winner.eco - a.eco, f === 15 ? 0.6 : 0.5)
    assert.equal(winner.science - a.science, effects(g, a).lab + (f === 15 ? 2 : 1))
    assert.ok(winner.medals.includes('开发者之选'))
    assert.equal(review(next, winner, 'eco').met, true)
    winner.lastPenalty = next.turn
    assert.equal(review(next, winner, 'eco').met, false)
  }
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
  assert.equal(sanctioned({ ...w, turn: g.turn + 3 }, c), false)
})

test('友好期降价须确实抢走份额才违约，自动报价和手调均会触发', () => {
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
  assert.match(priceWarning(last, 0, 1, 8), /Google DeepMind/)
  assert.ok(friendly(play(last, [{ kind: 'price', sector: 1, value: 25 }]), 0, 1))
  for (const move of [
    { kind: 'pricing', policy: 'undercut', sector: 1 },
    { kind: 'price', sector: 1, value: 8 },
  ] as Action[]) {
    const next = play(last, [move])
    assert.match(dispute(next, 1, 0), /降价抢客/)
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

test('定价托管使用上轮公开价，手调只覆盖当轮，重复设置可以撤销和替换', () => {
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
  assert.equal(tenderScore(w, current, t, 0).reason, '模型未达标')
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

test('专项中心开放需技术或行业进度，三轮后可改建，奖励不能并存', () => {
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
  assert.equal(riskFor(g, a, model), 3)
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
  assert.ok(g.env.ballot.includes('balance') && g.env.ballot.includes('review'))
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
  const declined = play(open)
  assert.equal(declined.reports[0].transfers, 12)
  assert.equal(declined.offers.length, 0)
  assert.equal(play(declined).reports[0].transfers, 0)
  const signed = play(open, [], [{ kind: 'accept', from: 0 }])
  assert.equal(signed.reports[1].transfers, 12)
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

test('高价竞聘冻结岗位，原公司可同价留任，放弃后人才只在新公司服务五轮', () => {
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
  assert.equal(kept.companies[0].team[0].end, kept.turn + 5)
  assert.equal(kept.companies[2].team.length, 0)
  let joined = play(pending)
  assert.equal(joined.companies[0].team.length, 0)
  assert.equal(joined.companies[2].team[0].end, joined.turn + 5)
  assert.equal(joined.reports[2].spend, bid + 3)
  assert.equal(joined.recruiting?.length, 0)
  for (const w of [pending, kept, joined]) charge(w)
  for (let i = 0; i < 5; i++) joined = play(joined)
  assert.equal(joined.companies[2].team.length, 0)
})

test('黄金时代八席各带一款产品和十项技术，前八年逐年、后八年按半年推进', () => {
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

test('IBM 可以通过一次认证或中标转型，同行底座和端侧模型保留公司特色', () => {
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

test('企业订阅增加办公和编程的续约，讯飞转型需要覆盖两个认证赛道或赢得一次采购', () => {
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
  assert.equal(preview(g, 2, [center]).me.cash, sense.cash - 34)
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
