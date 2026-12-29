import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newMatch, resolve } from '../src/game/engine'
import { addLegacy, ending, summarize } from '../src/game/legacy'
import { preview, queue, AP, LEASE, TENURE } from '../src/game/plan'
import { FACTIONS, STANDARD, TALENTS, ROUTE_KEYS } from '../src/game/catalog'
import { DOSSIERS } from '../src/game/dossiers'
import {
  ADJACENT,
  cityOffer,
  cityLayout,
  linked,
  offices,
  CITIES,
  cityLimit,
  CITY_YEARS,
} from '../src/game/cities'
import { ORIGINS, priority, TRADITIONS } from '../src/game/origins'
import { yearOf, lengthOf, EARLY_YEARS, END_YEAR } from '../src/game/history'
import { TECH, techInfo, slotId } from '../src/game/research'
import { buildModel, template, openBases, effects, goals, projectReason, forecast } from '../src/game/economy'
import { yearEntry, TRIALS, testsComplete } from '../src/game/future'
import { botOrders, playTurn } from '../src/game/bot'
import { customers } from '../src/game/demand'
import { era } from '../src/game/industry'
import { recipes } from '../src/game/advisor'
import { createRound } from '../src/game/world'
import { range, round } from '../src/game/math'
import type { Match, Action, Design } from '../src/game/types'

const init = (seed = 'seed') =>
  newMatch(
    { ...STANDARD, seed, seats: 2, speed: 1 },
    [0, 1].map((i) => ({ name: FACTIONS[i].name, faction: i, bot: false }))
  )
const pass = (g: Match) =>
  resolve(
    g,
    g.companies.map(() => [])
  )
const run = (g: Match, p: Action[], q: Action[] = []) => resolve(g, [p, q])
const launch = (design: Design): Action => ({ kind: 'launch', design })
function toYear(g: Match, year: number) {
  while (yearOf(g) < year && !g.finish) g = pass(g)
  return g
}
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x))

test('30 家原型、两条转型、三种节奏和年表完整', () => {
  assert.equal(FACTIONS.length, 30)
  assert.equal(Object.keys(TECH).length, 65)
  assert.ok(Object.values(TECH).every((t) => t.explanation.trim() && t.detail))
  assert.equal(DOSSIERS.length, FACTIONS.length)
  for (const [i, d] of DOSSIERS.entries()) {
    assert.equal(d.choices.length, 2)
    assert.ok(d.facts.length >= 2)
    for (const [year, fact, source] of d.facts)
      assert.ok(year <= 2026 && fact && source.startsWith('https://'))
    const g = newMatch({ ...STANDARD, seed: 'D' + i, seats: 6 }, [
      { faction: i, name: FACTIONS[i].name, bot: false },
    ])
    assert.equal(g.companies[0].name, FACTIONS[i].name)
    assert.equal(new Set(g.companies.map((c) => c.faction)).size, 6)
    assert.equal(g.available.length, 50)
    assert.equal(new Set(g.available.map(slotId)).size, 50)
    assert.ok(g.available.every((k) => TECH[k]))
    assert.equal(g.available.filter((k) => TECH[k].option).length, 8)
    assert.equal(new Set(g.insights).size, 12)
    assert.ok(g.insights.every((k) => g.available.includes(k)))
    assert.ok(!preview(g, 0, [launch(template(g, g.companies[0], 0))]).error)
  }
  for (let y = 2012; y <= END_YEAR; y++) {
    const row = yearEntry(y)
    assert.ok(row[0])
    assert.equal(!!row[2], y <= 2026)
  }
  for (const speed of [1, 2, 3] as const) assert.equal(lengthOf({ config: { speed } }), 24 * speed)
})
test('同种子能复现，旧轮次快照不被试算、电脑决策或结算篡改', () => {
  let g = init('双盲'),
    h = init('双盲')
  assert.deepEqual(g, h)
  assert.notDeepEqual(customers(g), customers(init('另一座城')))
  assert.notDeepEqual(g.available, init('另一座城').available)
  while (!g.finish) {
    const before = copy(g)
    const a = playTurn(g)
    assert.deepEqual(copy(a), copy(playTurn(h)))
    const next = resolve(g, a)
    assert.deepEqual(copy(g), before)
    h = resolve(copy(h), copy(a))
    g = next
    assert.deepEqual(copy(g), copy(h))
    assert.ok(g.turn < lengthOf(g))
  }
  assert.throws(() => pass(g))
})
test('计划原子结算、行动预算、可撤销依赖和配置边界', () => {
  const g = init(),
    c = g.companies[0],
    d = template(g, c, 0)
  assert.ok(
    preview(g, 0, [
      { kind: 'consult' },
      { kind: 'study' },
      { kind: 'research', tech: '0.0' },
      { kind: 'expand' },
    ]).error
  )
  const invalid: Action[] = [
    launch({ ...d, data: [1, 1, 1, 1] }),
    launch({ ...d, data: [3, -1, 2, 4] }),
    launch({ ...d, arch: 'cnn' }),
    launch({ ...d, price: 0 }),
    launch({ ...d, base: '不存在' }),
    { kind: 'audit', sector: 3 },
    { kind: 'research', tech: '2.9' },
    { kind: 'trial', sector: 0, test: 6 },
    { kind: 'choice', index: 2 },
    { kind: 'bid', which: 'compute', target: 0, amount: 999 },
  ]
  for (const a of invalid) assert.ok(preview(g, 0, [a]).error, JSON.stringify(a))
  const p = preview(g, 0, [{ kind: 'research', tech: '0.0' }, launch({ ...d, arch: 'cnn' })])
  assert.equal(p.ap, AP - 2)
  assert.ok(!p.error)
  assert.equal(p.me.models[0].arch, 'cnn')
  assert.ok(p.me.cash < c.cash)
  assert.ok(!p.me.models[0].certified)
  assert.throws(() => run(g, [{ kind: 'consult' }], [launch({ ...d, price: 100 })]))
  assert.equal(c.techs.length, 0)
  const locked = preview(g, 0, [launch({ ...d, certified: true } as Design)])
  assert.equal(locked.me.models[0].certified, undefined)
})
test('新一轮经营方针免费，财务和行动预算随计划顺序重算', () => {
  const g = init(),
    a: Action = { kind: 'policy', value: 'focus' }
  const p = preview(g, 0, queue([{ kind: 'consult' }], a))
  assert.equal(p.ap, 2)
  assert.equal(p.me.policy, 'focus')
  const next = pass(g)
  assert.equal(preview(next, 0, [a]).ap, 2)
  const money = preview(g, 0, [{ kind: 'finance' }])
  assert.ok(money.me.equity > 0 && money.me.cash > g.companies[0].cash)
  const q = run(g, [{ kind: 'finance' }])
  assert.ok(preview(q, 0, [{ kind: 'finance' }]).error)
  assert.equal(q.reports[0].delta, Math.round((q.companies[0].cash - g.companies[0].cash) * 10) / 10)
})
test('人才与算力保密竞价，同价可复现，未中标不扣费，租约到期', () => {
  let g = init('密封')
  const t = g.env.talent[0],
    talent: Action = { kind: 'bid', which: 'talent', amount: TALENTS[t].base + 1, target: t }
  const gpu: Action = { kind: 'bid', which: 'compute', amount: g.env.floor, target: 0 }
  const fixed = g.env.lot,
    spy = run(g, [talent, gpu], [talent, gpu])
  g = run(g, [talent, gpu], [talent, gpu])
  assert.deepEqual(spy, g)
  assert.equal(g.companies.flatMap((c) => c.team).length, 1)
  assert.equal(g.companies.flatMap((c) => c.leased).length, 1)
  assert.equal(g.companies.flatMap((c) => c.leased)[0].units, fixed)
  const signer = g.companies.find((c) => c.team.length)!
  const buyer = g.companies.find((c) => c.leased.length)!
  const signed = signer.name + ' 以 ' + talent.amount + 'M 签下' + TALENTS[t].name
  const bought = buyer.name + ' 以 ' + gpu.amount + 'M 拍下 ' + fixed + ' 点算力'
  assert.equal(g.log.find((e) => e.title === '人才签约')?.text, signed)
  assert.equal(g.log.find((e) => e.title === '算力竞拍')?.text, bought)
  assert.ok(g.reports[1 - signer.id].lines.some((l) => l.text === signed + '。你收回 ' + talent.amount + 'M，并获得 2 点科研。'))
  assert.ok(g.reports[1 - buyer.id].lines.some((l) => l.text === bought + '。你收回 ' + gpu.amount + 'M，并获得 2 点科研。'))
  assert.equal(g.reports[0].bids + g.reports[1].bids, gpu.amount + talent.amount)
  for (const r of g.reports) assert.equal(r.delta, r.profit - r.bids)
  assert.equal(g.env.talent.includes(t), false)
  for (let i = 1; i <= TENURE; i++) {
    assert.equal(g.companies.flatMap((c) => c.leased).length, Number(i <= LEASE))
    assert.equal(g.companies.flatMap((c) => c.team).length, 1)
    g = pass(g)
  }
  assert.equal(g.companies.flatMap((c) => c.team).length, 0)
})
test('权重开放在下一轮可见，衍生节约算力、贡献给原作者，下架不撤回开放权重', () => {
  let g = init('开放')
  const d = template(g, g.companies[0], 0, 1, 0, 'open')
  g = run(g, [launch(d)])
  const base = openBases(g, g.companies[1])[0]
  assert.equal(base.owner, 0)
  const fresh = template(g, g.companies[1], 0),
    derivative = { ...fresh, base: base.id }
  const x = buildModel(g, g.companies[1], fresh),
    y = buildModel(g, g.companies[1], derivative)
  assert.ok(x.compute > y.compute && x.cost > y.cost)
  assert.ok(preview(g, 0, [{ kind: 'release', sector: 0 }]).error)
  g = run(g, [{ kind: 'retire', sector: 0 }], [launch(derivative)])
  assert.equal(g.companies[0].forks, 1)
  assert.equal(g.companies[0].models.length, 0)
  assert.ok(openBases(g, g.companies[1]).some((m) => m.id === base.id))
  assert.equal(g.companies[1].licensed, 1)
})
test('市场报价、重复调价、可信认证、版本迭代与财报', () => {
  let g = init('账本')
  const d = { ...template(g, g.companies[0], 3), data: [0, 1, 1, 6] as Design['data'] }
  const launchAndReview: Action[] = [launch(d), { kind: 'audit', sector: 3 }]
  g = run(g, launchAndReview)
  const c = g.companies[0],
    m = c.models[0]
  assert.equal(c.audits, 1)
  assert.ok(m.certified && c.civic >= 4)
  const change: Action = { kind: 'price', sector: 3, value: 6 }
  const plan = preview(g, 0, queue([change], { ...change, value: 5 }))
  assert.equal(plan.rows.length, 1)
  assert.equal(plan.ap, AP)
  assert.ok(forecast(g, plan.me).sales[0].share > forecast(g, c).sales[0].share)
  assert.ok(!preview(g, 0, [launch({ ...d, base: m.id })]).me.models[0].certified)
  g = run(g, [change, { kind: 'release', sector: 3 }])
  assert.equal(g.log.find((e) => e.title === '开放权重')?.text, 'OpenAI 开放了「' + m.name + '」的权重')
  assert.ok(g.companies[0].opened.length === 1 && g.companies[0].cuts === 1)
})
test('招标优胜者获奖、次轮交付，合作和议案从下轮生效', () => {
  let g = init('订单')
  const t = g.env.tenders[0]
  t.threshold = 1
  const design = template(g, g.companies[0], t.sector, 0)
  const tp: Action = { kind: 'tender', id: t.id, discount: 0 }
  g = run(g, [launch(design), tp, { kind: 'propose', to: 1, deal: 'research' }])
  assert.equal(g.companies[0].tenders, 1)
  assert.equal(g.reports[0].orders, t.reward)
  assert.ok(preview(g, 0, [tp]).error)
  assert.equal(g.offers[0].to, 1)
  g = run(g, [], [{ kind: 'accept', from: 0 }])
  assert.equal(g.pacts.length, 1)
  assert.equal(g.companies[0].deals, 1)
  assert.ok(g.env.ballot.length)
  const key = g.env.ballot[1]
  g = run(g, [{ kind: 'vote', value: key }])
  assert.equal(g.rule, key)
  assert.ok(g.companies[0].votes)
  g = pass(pass(g))
  assert.equal(g.pacts.length, 0)
})
test('同一种子改变课题投入足以改写时代变革与客户，默认科研不会虚报公司领衔', () => {
  const start = init('路线')
  function invest(index: number) {
    let g = start
    while (!era(g)) g = run(g, [{ kind: 'sponsor', index }])
    return g
  }
  const a = invest(0),
    b = invest(2)
  assert.equal(a.industry.waves[0].id, 0)
  assert.equal(b.industry.waves[0].id, 2)
  assert.equal(a.industry.waves[0].pioneer, 0)
  assert.notDeepEqual(customers(a), customers(b))
  const h = toYear(start, 2035)
  assert.equal(era(h), 6)
  assert.ok(h.industry.waves.every((w) => w.pioneer === -1))
  const f = pass(h)
  assert.equal(f.finish?.victory, 'score')
  assert.equal(f.turn + 1, lengthOf(f))
})
test('标准被采用并固化，成员获得兼容增益', () => {
  let g = init('标准')
  const design = template(g, g.companies[0], 3, 1, 0, 'open')
  g = run(g, [launch(design), { kind: 'createStandard', name: '公共权重', family: 'open' }])
  assert.equal(g.industry.standards[0].name, '公共权重')
  g = run(g, [{ kind: 'sponsor', index: 2 }], [{ kind: 'join', founder: 0 }])
  while (!era(g)) g = pass(g)
  assert.equal(g.industry.waves[0].standard?.name, '公共权重')
  assert.deepEqual(g.industry.waves[0].members, [0, 1])
  assert.equal(g.companies[0].standard, 0)
  assert.equal(g.industry.standards[0].terms, 1)
  assert.ok(g.industry.standards[0].strength < g.industry.waves[0].share)
})
test('跨线技术可跳过前置但不会赠送，模型配置可负担且可验证', () => {
  const g = toYear(init('交叉'), 2019),
    c = g.companies[0]
  const slot = (s: string) => g.available.find((k) => slotId(k) === s)!
  c.techs = ['0.0', '0.1', '3.0', slot('3.1'), '3.2']
  c.science = 200
  assert.ok(techInfo(g, c, TECH['0.3']).cross)
  const p = preview(g, 0, [{ kind: 'research', tech: '0.3' }])
  assert.ok(!p.error && !p.me.techs.includes(slot('0.2')))
  const r = recipes(g, c, template(g, c, 2), 0)
  assert.equal(r.length, 3)
  for (const x of r) {
    assert.ok(!preview(g, 0, [launch(x.d)]).error)
    assert.ok(x.m.cost <= c.cash)
  }
})
test('AGI 需要三类实际试验，允许多家公司合力完成，四路线可各自完工', () => {
  let g = toYear(init('终局'), 2031)
  assert.equal(era(g), 6)
  for (const c of g.companies) {
    c.cash = 1000
    c.science = 500
    c.techs = g.available.slice()
    for (let i = 0; i < 5; i++) {
      const d = template(g, c, i, 3, 0, 'open')
      const m = buildModel(g, c, d)
      c.models.push(m)
      c.opened.push(m)
      c.count++
    }
  }
  const testFor = (test: number, id: number): Action => {
    const model = g.companies[id].models
      .slice()
      .sort((a, b) => TRIALS[test].value(b) - TRIALS[test].value(a))[0]
    return { kind: 'trial', test, sector: model.sector }
  }
  g = run(g, [testFor(0, 0), { kind: 'sponsor', index: 0 }], [testFor(1, 1)])
  assert.equal(testsComplete(g), 2)
  assert.equal(era(g), 6)
  g = run(g, [testFor(2, 0), { kind: 'sponsor', index: 0 }], [{ kind: 'sponsor', index: 0 }])
  assert.equal(era(g), 7)
  for (const path of ROUTE_KEYS) {
    const v = copy(g),
      c = v.companies[0]
    c.sectorsAudited = [0, 1, 2]
    c.deals = 4
    c.tenders = 4
    c.forks = 3
    c[path] = goals(v)[path] + 10
    const a: Action = { kind: 'project', path }
    assert.equal(projectReason(v, c, path), '')
    assert.ok(preview(v, 0, [a, a]).error)
    const w = run(run(v, [a]), [a])
    assert.equal(w.finish?.victory, path)
    assert.equal(w.finish?.winner, 0)
  }
})
test('算力交易优先低价、超额预留、无买家到期、两端流水守恒', () => {
  const g = newMatch(
    { ...STANDARD, seed: 'cloud', seats: 4 },
    [0, 1, 2, 3].map((i) => ({ faction: i, name: FACTIONS[i].name, bot: false }))
  )
  g.env.spot = 4
  g.env.infrastructure.units = 0
  for (const c of g.companies) c.cash = 500
  const cheap: Action = { kind: 'host', units: 4, rate: 60 },
    high: Action = { kind: 'host', units: 7, rate: 90 }
  const buyer = (i: number) => launch({ ...template(g, g.companies[i], 0, 2), arch: 'mlp', method: 'basic' })
  const p = preview(g, 0, [buyer(0)]),
    q = preview(g, 1, [buyer(1)])
  assert.equal(p.overflow, 4)
  assert.equal(q.overflow, 4)
  assert.ok(preview(g, 0, [cheap, buyer(0)]).error)
  assert.ok(preview(g, 0, [buyer(0), cheap]).error)
  assert.ok(preview(g, 0, [{ kind: 'lease' }, cheap]).error)
  assert.ok(preview(g, 0, [cheap, { kind: 'lease' }]).error)
  assert.ok(preview(g, 0, [{ kind: 'host', units: 8, rate: 60 }]).error)
  assert.ok(preview(g, 0, [cheap, high]).error)
  const next = resolve(g, [[buyer(0)], [buyer(1)], [high], [cheap]])
  const grid = next.industry.grid[0]
  assert.deepEqual(grid, { spot: 4, demand: 8, external: 0, offered: 11, filled: 8, peer: 8, price: 3 })
  assert.equal(next.companies[3].hosted, 4)
  assert.equal(next.companies[2].hosted, 4)
  assert.equal(next.reports[0].discount, 4)
  assert.equal(next.reports[1].discount, 4)
  assert.equal(next.reports[2].hosting, 11.6)
  assert.equal(next.reports[3].hosting, 7.6)
  for (const r of next.reports) assert.equal(r.delta, +(r.profit - r.spend + r.discount).toFixed(1))
  const none = resolve(g, [[], [], [high], [cheap]])
  assert.equal(none.industry.grid[0].filled, 0)
  assert.equal(none.companies[3].hosted, 0)
  assert.equal(g.industry.grid.length, 0)
})
test('试验后的前沿研究有互斥收益，公开材料只能从下轮起复用', () => {
  const g = init('课题')
  const a: Action = { kind: 'paper', topic: 2, published: true }
  assert.ok(preview(g, 0, [a]).error)
  for (const c of g.companies) {
    c.proofs.push({ turn: 0, model: '测试模型', test: 2, value: 92 })
    c.science = 50
    c.cash = 85
    c.techs = g.available.slice()
  }
  const own = { ...a, published: false }
  const off = preview(g, 0, [own]),
    on = preview(g, 0, [a])
  assert.equal(off.me.tech - on.me.tech, 5)
  assert.equal(on.me.eco - off.me.eco, 6)
  assert.equal(effects(g, off.me).stat[4] - effects(g, on.me).stat[4], 5)
  assert.equal(on.me.science, 18)
  assert.ok(preview(g, 0, [a, own]).error)
  const next = run(g, [a])
  const x = preview(next, 1, [own])
  assert.ok(!x.error)
  assert.equal(next.companies[1].science - x.me.science, 20)
  next.companies[1].science = 17
  assert.equal(preview(next, 1, [own]).error, '还需 3 点科研')
  assert.ok(preview(next, 0, [own]).error)
  assert.equal(g.companies[0].papers.length, 0)
})
test('序章密封选题，过半拥挤与独选奖励，空提交和非法计划不结算', () => {
  const g = newMatch({ ...STANDARD, seed: 'ORIGIN', seats: 4, origins: true }, [])
  const a = (index: number): Action => ({ kind: 'origin', index })
  const hot = priority(g),
    cool = (hot + 1) % 3
  assert.equal(yearOf(g), 1956)
  assert.equal(g.turn, -6)
  const single = preview(g, 0, [a(hot)])
  assert.ok(!single.error)
  assert.equal(single.rows.length, 1)
  assert.ok(preview(g, 0, [a(0), a(1)]).error)
  assert.ok(preview(g, 0, [a(3)]).error)
  assert.ok(preview(g, 0, [{ kind: 'expand' }]).error)
  assert.throws(() => resolve(g, [[], [], [], []]))
  const voted = resolve(
    g,
    [hot, hot, hot, cool].map((x) => [a(x)])
  )
  assert.deepEqual(voted.origins!.records[0].gains, [2, 2, 2, 3])
  assert.equal(g.origins!.records.length, 0)
  assert.ok(g.origins!.points.flat().every((v) => !v))
  const divided = resolve(
    g,
    [hot, hot, cool, cool].map((x) => [a(x)])
  )
  assert.deepEqual(divided.origins!.records[0].gains, [3, 3, 2, 2])
})
test('重读 6 轮科研选择后，传承加成、四项起始资源和客户需求同步兑现', () => {
  // 固定序章的四种研究偏好，避免随默认经营策略改变传承领跑者。
  const players = [0, 1, 15, 19].map((i, j) => ({
    name: FACTIONS[i].name, faction: i, bot: j !== 0, style: (['adapt', 'invent', 'share', 'guard'] as const)[j],
  }))
  const config = { ...STANDARD, seed: 'MOONTOUR', speed: 1 as const, difficulty: 'easy' as const, seats: 4 }
  const base = newMatch(config, players)
  let g = newMatch({ ...config, origins: true }, players)
  assert.equal(ORIGINS.length, EARLY_YEARS.length)
  for (const [i, year] of EARLY_YEARS.entries()) {
    assert.equal(yearOf(g), year)
    assert.equal(g.origins!.records.length, i)
    assert.ok(ORIGINS[i].source.startsWith('https://'))
    const orders = g.companies.map((c): Action[] =>
      c.id === 0 ? [{ kind: 'origin', index: [0, 2, 0, 0, 0, 2][i] }] : botOrders(g, c.id)
    )
    const next = resolve(g, orders)
    assert.deepEqual(copy(resolve(copy(g), copy(orders))), copy(next))
    g = next
  }
  assert.equal(yearOf(g), 2012)
  assert.equal(g.turn, 0)
  assert.equal(g.origins!.records.length, 6)
  assert.ok(preview(g, 0, [{ kind: 'origin', index: 0 }]).error)
  assert.deepEqual(g.origins!.leaders, [0, 1, 2, 3])
  for (const [i, c] of g.companies.entries()) {
    const p = g.origins!.points[i],
      prior = base.companies[i]
    assert.equal(c.science, prior.science + p[0])
    assert.equal(c.cash, round(prior.cash + p[1] * 1.5))
    assert.equal(c.eco, round(p[2] * 0.3))
    assert.equal(c.rep, round(prior.rep + p[3] * 0.6))
    const a = effects(base, prior),
      b = effects(g, c)
    assert.equal(b.supply, a.supply + (i === 1 ? 2 : 0))
    assert.equal(b.research, a.research + (i === 0 ? 0.06 : 0))
    assert.equal(b.open, a.open + (i === 2 ? 0.1 : 0))
    assert.equal(b.stat[4], a.stat[4] + (i === 3 ? 4 : 0))
    assert.equal(b.tender, a.tender + (i === 3 ? 2 : 0))
  }
  const sector = TRADITIONS[g.origins!.trend].sector
  assert.deepEqual(
    g.demandBase,
    base.demandBase.map((x, i) => (i === sector ? x * 1.12 : x))
  )
  assert.deepEqual(g.env, createRound(g))
  assert.equal(resolve(g, playTurn(g)).turn, 1)
})
test('城市布局可复现，领域与分部均匀分布，边缘不错误相连', () => {
  const sites = cityLayout('archipelago')
  assert.deepEqual(sites, cityLayout('archipelago'))
  assert.notDeepEqual(sites, cityLayout('other'))
  assert.equal(sites.length, CITIES.length)
  assert.equal(new Set(sites.map((s) => s.sector + '-' + s.type)).size, 15)
  for (const i of range(5)) {
    assert.equal(sites.filter((s) => s.sector === i).length, 3)
    assert.equal(sites.filter((s) => s.type === i).length, 3)
  }
  assert.deepEqual(ADJACENT[4], [3, 9])
  assert.deepEqual(ADJACENT[5], [0, 6, 10])
  assert.equal(cityLimit(init()), 0)
  const g = toYear(init(), 2016)
  assert.equal(cityLimit(g), 1)
  assert.equal(cityLimit(toYear(g, 2026)), 3)
  assert.ok(preview(g, 0, [{ kind: 'city', index: 0, tier: 0 }]).error)
  assert.ok(preview(g, 0, [{ kind: 'city', index: 15, tier: 0 }]).error)
  assert.ok(preview(g, 0, [{ kind: 'city', index: 1, tier: 3 }]).error)
})
test('城市竞标用当前产品，预算只扣赢家，专项增益与十二年合约准确生效', () => {
  let g = toYear(init('station'), 2016)
  const site = g.cities.find((s) => s.type === 0)!,
    sector = site.sector
  const low: Action = { kind: 'city', index: site.index, tier: 0 },
    high: Action = { ...low, tier: 2 }
  const d = template(g, g.companies[0], sector, 0)
  assert.ok(!preview(g, 0, [launch(d), low]).error)
  g = run(g, [launch(d)], [launch({ ...d, name: '对照产品' })])
  assert.ok(preview(g, 0, [low, { kind: 'retire', sector }]).error)
  assert.ok(preview(g, 0, [low, launch(d)]).error)
  const offers = g.companies.map((c, i) => cityOffer(g, c, site, i * 2))
  const saved = copy(g),
    next = run(g, [low], [high]),
    base = pass(g)
  assert.deepEqual(copy(g), saved)
  assert.ok(offers[1].value > offers[0].value)
  assert.equal(next.cities[site.index].owner, 1)
  assert.equal(next.companies[0].cash, base.companies[0].cash)
  assert.equal(next.companies[0].science, base.companies[0].science + 2)
  assert.equal(next.companies[1].cash, round(base.companies[1].cash - offers[1].cost))
  assert.equal(next.reports[1].bids, offers[1].cost)
  assert.equal(next.reports[1].spend, 0)
  assert.equal(effects(next, next.companies[1]).lab, effects(base, base.companies[1]).lab + 2)
  assert.equal(effects(next, next.companies[1]).local[sector], 1.1)
  assert.ok(preview(next, 0, [low]).error)
  const end = next.turn + CITY_YEARS
  let h = next
  while (h.turn < end) h = pass(h)
  assert.equal(h.cities[site.index].owner, -1)
  assert.equal(
    h.reports[1].lines.some((l) => l.text.includes('分部合约到期')),
    true
  )
})
test('相邻分部可借合作协议连通，合约到期后解除联动，不按邻居个数重复叠加', () => {
  const g = toYear(init('routes'), 2022)
  const site = g.cities.find((s) => s.type === 1)!
  site.owner = 0
  site.end = g.turn + 8
  const [i, j] = ADJACENT[site.index]
  for (const k of [i, j]) Object.assign(g.cities[k], { owner: 1, end: g.turn + 8 })
  assert.equal(offices(g, 0).length, 1)
  assert.ok(!linked(g, site))
  const contract: Match = { ...g, pacts: [{ from: 1, to: 0, deal: 'channel', end: g.turn + 1 }] }
  assert.ok(linked(contract, site))
  assert.equal(effects(contract, contract.companies[0]).local[site.sector], 1.2)
  assert.equal(effects(contract, contract.companies[0]).supply, effects(g, g.companies[0]).supply + 2)
  assert.ok(!linked(pass(contract), site))
  g.cities[j].owner = 0
  assert.ok(linked(g, site))
})
test('同一领域先下架再发布时，提示撤销下架', () => {
  const start = init('retire-before-launch')
  const design = template(start, start.companies[0], 2, 0, 0, 'api')
  const g = run(start, [launch(design)])
  const retire: Action = { kind: 'retire', sector: design.sector }
  const next = launch({ ...design, name: '第二版' })
  assert.equal(preview(g, 0, [retire, next]).error, '该领域已安排下架，请先撤销')
  assert.ok(!preview(g, 0, [next]).error)
})
test('模型替换保留经营数据和自有权重，旧版开源不会影响在售许可或提前泄露', () => {
  const start = init('versions')
  const first = template(start, start.companies[0], 2, 0, 0, 'api')
  const g = run(start, [launch(first)]),
    one = g.companies[0].models[0]
  assert.equal(one.margin, round(g.companies[0].sales[0].revenue - g.companies[0].sales[0].service))
  const next = { ...first, name: '第二版', base: one.id }
  const publication: Action = { kind: 'publishArchive', model: one.id }
  assert.ok(preview(g, 0, [launch(next), publication]).error)
  const h = run(g, [launch(next)])
  const c = h.companies[0]
  assert.equal(c.retired[0].margin, one.margin)
  assert.equal(c.retired[0].reach, one.reach)
  assert.equal(c.retired[0].retired, g.turn)
  assert.equal(c.models[0].base, one.id)
  assert.ok(!openBases(h, h.companies[1]).some((m) => m.id === one.id))
  assert.ok(openBases(h, c).some((m) => m.id === one.id))
  assert.ok(preview(h, 1, [launch(next)]).error)
  const test = preview(h, 0, [publication])
  assert.ok(!test.error)
  assert.equal(test.me.openCount, 1)
  assert.equal(test.me.retired[0].license, 'open')
  assert.equal(test.me.models[0].license, 'api')
  assert.equal(c.retired[0].license, 'api')
  assert.ok(!openBases(h, h.companies[1]).some((m) => m.id === one.id))
  const open = run(h, [publication])
  assert.equal(open.log.find((e) => e.title === '开放权重')?.text, 'OpenAI 开放了旧版「' + one.name + '」的权重')
  assert.equal(openBases(open, open.companies[1]).filter((m) => m.id === one.id).length, 1)
  assert.ok(preview(open, 0, [publication]).error)
  const fork = run(open, [], [launch(next)])
  assert.equal(fork.companies[0].forks, 1)
  assert.equal(fork.companies[1].models[0].base, one.id)
  const gone = run(fork, [{ kind: 'retire', sector: 2 }])
  assert.equal(gone.companies[0].retired.length, 2)
  assert.equal(openBases(gone, gone.companies[0]).length, 2)
  assert.equal(openBases(gone, gone.companies[1]).filter((m) => m.owner === 0).length, 1)
})
test('七、八人单人局可由不重复的公司补满，目标数值有限，人数上限严格为八', () => {
  for (const seats of [7, 8])
    for (const speed of [1, 2, 3] as const) {
      const g = newMatch({ ...STANDARD, seed: 'eight-solo', speed, seats }, [
        { name: '小米', faction: 28, bot: false },
      ])
      assert.equal(g.companies.filter((c) => c.bot).length, seats - 1)
      assert.equal(new Set(g.companies.map((c) => c.faction)).size, seats)
      assert.equal(g.env.tenders.length, 4)
      assert.equal(g.env.talent.length, 4)
      for (const k of ROUTE_KEYS) assert.ok(Number.isInteger(goals(g)[k]) && goals(g)[k] > 0)
      const next = resolve(g, playTurn(g))
      assert.equal(next.reports.length, seats)
      assert.ok(next.companies.every((c) => Number.isFinite(c.history[0].score)))
    }
  for (const seats of [0, 1, 2.5, 9]) assert.throws(() => newMatch({ ...STANDARD, seed: 'cap', seats }, []))
})
test('同一轮建成治理工程且路线达标率相同时，综合分决胜，领先数与胜者一致', () => {
  const g = toYear(init('同轮'), 2033)
  for (const c of g.companies) {
    c.rep = 55
    c.civic = goals(g).civic + 3
    c.deals = 4
    c.sectorsAudited = [0, 1, 2]
    c.cash = 170
  }
  g.companies[1].tech = 200
  const project: Action = { kind: 'project', path: 'civic' }
  const first = run(g, [project], [project])
  assert.equal(first.finish, undefined)
  assert.deepEqual(
    first.companies.map((c) => c.project.civic),
    [1, 1]
  )
  const w = run(first, [project], [project])
  assert.deepEqual(w.finish, { winner: 1, victory: 'civic', shared: [1] })
  const top = summarize(w, 1, false),
    second = summarize(w, 0, false)
  assert.equal(top.place, 1)
  assert.equal(second.place, 2)
  assert.ok(top.won && !second.won)
  assert.ok(ending(w).includes('领先 ' + second.name + ' ' + (top.score - second.score) + ' 分'))
})

test('6 轮序章计入生涯，同局重读不重复计数，最近50 局可重演', () => {
  let g = newMatch({ ...STANDARD, seed: '生涯', origins: true, seats: 2, speed: 1 }, [
    { name: FACTIONS[3].name, faction: 3, bot: false },
  ])
  while (g.turn < 0)
    g = resolve(
      g,
      g.companies.map((c) => botOrders(g, c.id))
    )
  while (!g.finish) g = pass(g)
  const item = summarize(g, 0, false)
  assert.equal(item.turns, 30)
  const restarted = newMatch(item.config, item.chosen)
  assert.deepEqual(
    restarted.companies.map((c) => c.faction),
    g.companies.map((c) => c.faction)
  )
  assert.equal(restarted.turn, -6)
  const existing = addLegacy([], item)
  assert.equal(addLegacy(existing, copy(item)), existing)
  const list = range(52).reduce(
    (all, i) => addLegacy(all, { ...item, config: { ...item.config, seed: 'a' + i } }),
    existing
  )
  assert.equal(list.length, 50)
  assert.equal(list[0].config.seed, 'a51')
  assert.equal(list.at(-1)?.config.seed, 'a2')
})

test('对局记录按赛果去重，旧结语和字段顺序变化不增加胜场', () => {
  let g = init('copy-proof')
  while (!g.finish) g = pass(g)
  const current = summarize(g, 0, false)
  const { seed, ...settings } = current.config
  const old = { ...current, config: { ...settings, seed }, scene: '旧版终局故事' }
  const other = { ...current, revenue: current.revenue + 1 }
  const saved = copy([other, old])
  assert.equal(addLegacy(saved, current), saved)
  assert.equal(saved[1].scene, old.scene)

  const duplicates = [current, other, old, copy(current)]
  const cleaned = addLegacy(duplicates)
  assert.deepEqual(cleaned, [current, other])
  assert.equal(addLegacy(cleaned, old), cleaned)
  assert.equal(duplicates.length, 4)
})

test('对局记录保留同种子下不同的阵容、接手信息、挑战、产业历程和赛果', () => {
  let g = init('same-seed')
  while (!g.finish) g = pass(g)
  const item = summarize(g, 0, false)
  const records = [item]
  for (const other of [
    { ...item, online: true },
    { ...item, chosen: [...item.chosen].reverse() },
    { ...item, handoff: { seat: 1, year: 2020, mode: 'history' as const } },
    { ...item, episode: { id: 0, stars: 2 } },
    { ...item, history: [...item.history, { id: 5, date: item.date, pioneer: item.name, format: '' }] },
    { ...item, medals: [...item.medals, '开发者之选'] },
    { ...item, score: item.score + 1 },
    { ...item, share: item.share + 0.1 },
  ]) {
    assert.deepEqual(addLegacy(records, other), [other, item])
  }
})

test('头部产品仍可靠价格和推广争取客户，低价的服务净额随之降低', () => {
  const g = init('price-race')
  for (const c of g.companies) {
    const d = template(g, c, 4, 1, 0, 'api')
    c.models = [{ ...buildModel(g, c, d), price: 7, stat: [120, 120, 120, 120, 120] }]
  }
  const c = g.companies[0]
  const first = forecast(g, c).sales[0]
  const cheap = preview(g, 0, [{ kind: 'price', sector: 4, value: 3 }])
  const next = forecast(g, cheap.me).sales[0]
  const plan = preview(g, 0, [
    { kind: 'price', sector: 4, value: 3 },
    { kind: 'promote', sector: 4 },
  ])
  assert.equal(plan.error, undefined)
  const promoted = forecast(g, plan.me).sales[0]
  assert.ok(next.share > first.share && promoted.share > next.share)
  assert.ok(next.revenue - next.service < first.revenue - first.service)
})
