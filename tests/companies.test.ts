import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newMatch, resolve } from '../src/game/engine'
import { FACTIONS, STANDARD, SECTORS } from '../src/game/catalog'
import { preview, actionCost } from '../src/game/plan'
import {
  effects,
  forecast,
  buildModel,
  clearMarkets,
  openBases,
  replayPrice,
  template,
} from '../src/game/economy'
import { createRound } from '../src/game/world'
import { researchRecords, TECH, techInfo, slotId } from '../src/game/research'
import { invoiceRate, retainedShare, ratedQuality } from '../src/game/products'
import { auditInfo } from '../src/game/future'
import { financeOffer } from '../src/game/industry'
import { challengeFor, signatureData, workflowLoad } from '../src/game/traits'
import { round } from '../src/game/math'
import type { Action, Design, Match, License } from '../src/game/types'

function game(...lineup: number[]) {
  const g = newMatch(
    { ...STANDARD, seats: lineup.length, seed: 'company-rules' },
    lineup.map((faction) => ({ name: FACTIONS[faction].name, bot: false, faction }))
  )
  for (const c of g.companies) {
    c.cash = 400
    c.science = 160
  }
  return g
}
const next = (g: Match, ...orders: Action[][]) =>
  resolve(
    g,
    g.companies.map((c) => orders[c.id] ?? [])
  )
function launch(
  g: Match,
  id: number,
  sector: number,
  license: License,
  size = 1,
  patch: Partial<Design> = {}
): Action {
  return { kind: 'launch', design: { ...template(g, g.companies[id], sector, size, 0, license), ...patch } }
}
const study = (tech: string, publish = false): Action => ({
  kind: 'research',
  tech,
  ...(publish ? { publish } : {}),
})
const techAt = (g: Match, slot: string) => g.available.find((k) => slotId(k) === slot)!
const audit = (sector: number): Action => ({ kind: 'audit', sector })

test('公开体验可覆盖办公 API，独占第一只扩张一轮，融资加成只用一次', () => {
  const g = game(0, 10)
  const c = g.companies[0]
  c.pivot = 0
  const play: Action = { kind: 'program', sector: 3, service: 'free' }
  const a = next(g, [launch(g, 0, 3, 'api'), play])
  const me = a.companies[0]
  assert.equal(invoiceRate(me, me.models[0], effects(a, me)), 0.7)
  assert.equal(invoiceRate({ ...me, pivot: 1 }, me.models[0], effects(a, me)), 0.8)
  assert.equal(a.expansion?.sector, 3)
  assert.ok(a.env.demand[3] > createRound({ ...a, expansion: undefined }).demand[3])
  assert.ok(me.brand[3] >= 6)
  assert.ok(me.fundingBoost)
  assert.ok(financeOffer(a, me).cash > financeOffer(a, { ...me, fundingBoost: false }).cash)
  const b = next(a, [{ kind: 'finance' }])
  assert.equal(b.companies[0].fundingBoost, undefined)
  assert.equal(b.expansion?.turn, 0)
  assert.deepEqual(b.env.demand, createRound({ ...b, expansion: undefined }).demand)
  assert.match(preview(g, 1, [launch(g, 1, 3, 'api'), play]).error!, /商业 API/)
})

test('独立首研才可发表或保密，并列不覆盖，引用仅奖励一次且每轮至多两篇', () => {
  const g = game(1, 11, 2)
  const tech = techAt(g, '0.0')
  const open = next(g, [study(tech, true)])
  const secret = next(g, [study(tech)])
  const joint = next(g, [study(tech, true)], [study(tech)])
  assert.equal(joint.publications?.[tech], undefined)
  assert.deepEqual(joint.founders[tech], [0, 1])
  assert.equal(techInfo(joint, joint.companies[2], TECH[tech], 0).follow, 0.09)
  assert.equal(techInfo(secret, secret.companies[1], TECH[tech], 0).follow, 0)
  assert.equal(techInfo(open, open.companies[1], TECH[tech], 0).follow, 0.18)
  const used = next(open, [], [study(tech)], [study(tech)])
  assert.equal(open.publications![tech], 'public')
  assert.equal(used.publications![tech], 'cited')
  assert.equal(used.reports[0].science, next(open).reports[0].science + 4)
  assert.ok(!next(used).reports[0].advantages?.some((x) => x.includes('引用')))
  assert.ok(preview(g, 1, [study(tech, true)]).error)
  const list = ['0.0', '1.0', '2.0'].map((k) => techAt(g, k))
  const papers = next(
    g,
    list.map((t) => study(t, true))
  )
  const cited = next(
    papers,
    [],
    list.map((t) => study(t))
  )
  assert.equal(cited.reports[0].science, next(papers).reports[0].science + 8)
  assert.ok(!next(cited).reports[0].advantages?.some((x) => x.includes('引用')))
})

test('开放旗舰按结算后两轮和参考价生效，报价回放与实时市场一致，首次衍生才减算力', () => {
  const g = game(2, 13)
  const price = SECTORS[2].price
  const a = next(g, [launch(g, 0, 2, 'open', 3)], [launch(g, 1, 2, 'api', 0, { price: price + 3 })])
  const src = a.companies[0].models[0]
  assert.equal(challengeFor(a, 2)?.id, src.id)
  assert.equal(a.companies[1].sales[0].replay?.appeal.rivalry, undefined)
  const c = a.companies[1]
  const d = { ...template(a, c, 1, 2), base: src.id }
  const normal = buildModel({ ...a, flagships: [] }, c, d)
  assert.equal(buildModel(a, c, d).compute, normal.compute - 2)
  const b = next(a)
  const s = b.companies[1].sales[0]
  assert.equal(s.replay!.appeal.rivalry, true)
  assert.ok(s.units < clearMarkets({ ...a, flagships: [] })[1][0].units)
  const compare = next(a, [], [{ kind: 'price', sector: 2, value: price }])
  assert.equal(replayPrice(s.replay!, 1, price).revenue, compare.companies[1].sales[0].revenue)
  assert.ok(challengeFor(b, 2))
  assert.equal(challengeFor(next(b), 2), undefined)
  const fork = next(a, [], [{ kind: 'launch', design: d }])
  assert.equal(buildModel(fork, fork.companies[1], d).compute, normal.compute)
})

test('Anthropic 只有认证的企业专享才预留额外算力，换代回退，转型影响复审和编程', () => {
  const g = game(4, 13)
  const a = next(g, [launch(g, 0, 4, 'api')])
  const c = a.companies[0]
  c.models[0].stat[4] = 100
  const service: Action = { kind: 'program', sector: 4, service: 'priority' }
  const basic = preview(a, 0, [service]).me
  assert.equal(workflowLoad(basic), 0)
  const pro = preview(a, 0, [service, audit(4)]).me
  assert.equal(workflowLoad(pro), 2)
  assert.equal(workflowLoad({ ...pro, pivot: 1 }), 1)
  assert.equal(invoiceRate(pro, pro.models[0], effects(a, pro)), 1.25)
  assert.ok(retainedShare(a, pro, pro.models[0]) > retainedShare(a, basic, basic.models[0]))
  const b = next(a, [service, audit(4)])
  const replaced = preview(b, 0, [launch(b, 0, 4, 'api')]).me
  assert.equal(workflowLoad(replaced), 0)
  assert.equal(auditInfo(b, { ...replaced, pivot: 0 }, replaced.models[0]).points, 4)
})

test('阿里巴巴的专属部署需求独立结算，低价竞争者不能截走，高价或错过一轮失效', () => {
  const g = game(6, 21)
  const a = next(g, [launch(g, 0, 0, 'open')])
  const b = next(a, [], [launch(a, 1, 0, 'api', 1, { base: a.companies[0].models[0].id })])
  const units = b.companies[0].deployment!
  assert.ok(units >= 2)
  b.env.infrastructure.units = 0
  const sell: Action = { kind: 'host', units, rate: 75 }
  const low: Action = { ...sell, rate: 60 }
  const c = next(b, [sell], [low])
  assert.equal(c.companies[0].hosted, units)
  assert.equal(c.companies[1].hosted, 0)
  assert.equal(c.industry.grid.at(-1)!.filled, units)
  assert.equal(c.industry.grid.at(-1)!.peer, 0)
  assert.equal(next(b, [{ ...sell, rate: 90 }], [low]).reports[0].hosting, 0)
  assert.ok(!b.companies[1].deployment)
  assert.equal(actionCost({ ...sell, units: 6 }, b, b.companies[0]), 0)
})

test('原作者在 0 号席位也能收到托管分成，托管不计自研、评测纪录、衍生或训练数据', () => {
  const g = game(2, 21)
  const a = next(g, [launch(g, 0, 4, 'open', 2)])
  const src = a.companies[0].models[0]
  const host: Action = { kind: 'listModel', source: src.id, price: 16 }
  assert.ok(preview(g, 1, [host]).error)
  assert.ok(preview(a, 0, [host]).error)
  const p = preview(a, 1, [host])
  assert.equal(p.error, undefined)
  assert.equal(p.used, 0)
  assert.equal(effects(a, p.me).reserved - effects(a, a.companies[1]).reserved, src.size + 2)
  assert.equal(p.rows[0].cash, -6)
  const b = next(a, [], [host])
  const [owner, platform] = b.companies
  assert.equal(platform.count, 0)
  assert.equal(platform.best, 0)
  assert.equal(owner.forks, 0)
  assert.equal(researchRecords(b, platform).vision, 0)
  assert.equal(
    openBases(b, platform).some((x) => x.provider !== undefined),
    false
  )
  assert.ok(preview(b, 1, [audit(4)]).error)
  assert.ok(preview(b, 1, [{ kind: 'release', sector: 4 }]).error)
  const s = platform.sales[0]
  assert.equal(s.replay!.invoice, 0.8)
  assert.ok(s.authorFee! > 0)
  assert.equal(b.reports[0].authorIncome, s.authorFee)
  assert.equal(forecast(a, p.me).revenue, s.revenue)
  assert.equal(replayPrice(s.replay!, 1, 16).revenue, s.revenue)
  assert.equal(forecast(b, owner).authorIncome, next(b).reports[0].authorIncome)
  const old = next(b, [], [{ kind: 'retire', sector: 4 }])
  assert.ok(preview(old, 1, [{ kind: 'publishArchive', model: platform.models[0].id }]).error)
})

test('华为的预付扩建本轮不增算力，只在下轮交付，预订和即时扩建互斥', () => {
  const g = game(12, 6)
  g.env.hardware = 1.8
  const book: Action = { kind: 'reserveCluster' }
  const p = preview(g, 0, [book])
  const fx = effects(g, g.companies[0])
  assert.equal(p.me.cluster, 0)
  assert.equal(p.rows[0].cash, -fx.reservePrice)
  assert.ok(fx.reservePrice < fx.expand)
  assert.ok(preview(g, 0, [book, { kind: 'expand' }]).error)
  assert.ok(preview(g, 1, [book]).error)
  assert.equal(next(g, [book]).companies[0].cluster, 1)
})

test('智谱的交叉路线仍要满足指标，只免除额外的研究消耗', () => {
  const g = game(11, 0)
  const a = g.companies[0]
  a.techs = ['0.0', '3.0'].map((k) => techAt(g, k))
  const t = TECH[techAt(g, '0.2')]
  const info = techInfo(g, a, t, 0)
  assert.ok(info.cross)
  assert.ok(info.cost < techInfo(g, { ...a, faction: 0 }, t, 0).cost)
})

test('文本、审校、视觉开源和私有检索按各自的配置生效', () => {
  const g = game(16, 29, 18, 22)
  const [kimi, bc, sd, co] = g.companies
  const text = template(g, kimi, 1)
  text.data = signatureData(kimi, [1, 4, 1, 2]).at(-1)!
  assert.equal(text.data[1], 6)
  const noText = buildModel(g, kimi, { ...text, data: [0, 5, 1, 2] })
  const long = buildModel(g, kimi, text)
  assert.ok(long.stat[1] >= noText.stat[1] + 6 && long.unit > noText.unit)
  const d = template(g, bc, 3)
  const good = buildModel(g, bc, { ...d, data: [1, 2, 2, 3] })
  assert.equal(good.stat[2], buildModel(g, bc, { ...d, data: [1, 3, 2, 2] }).stat[2] + 5)
  const art = template(g, sd, 2, 2)
  assert.ok(
    buildModel(g, sd, { ...art, license: 'open' }).cost < buildModel(g, sd, { ...art, license: 'api' }).cost
  )
  const rag = { ...template(g, co, 3), method: 'rag' }
  assert.equal(
    buildModel(g, co, { ...rag, license: 'private' }).compute,
    buildModel(g, co, { ...rag, license: 'api' }).compute - 2
  )
  const a = next(g, [], [], [], [launch(g, 3, 3, 'private')])
  a.companies[3].models[0].certified = true
  const b = next(a, [], [], [], [{ kind: 'refresh', sector: 3 }])
  assert.ok(b.companies[3].models[0].certified)
  assert.equal(b.companies[3].models[0].refreshed, a.turn)
  assert.ok(preview(b, 3, [{ kind: 'refresh', sector: 3 }]).error)
})

test('Runway 创意 API 锁价两轮，不能通过换代、下架或免费体验绕过', () => {
  const g = game(24, 0)
  const lock: Action = { kind: 'pricing', sector: 2, policy: 'studio' }
  const api = launch(g, 0, 2, 'api', 1, { price: 20 })
  const a = next(g, [api, lock])
  assert.ok(a.companies[0].sales[0].share > next(g, [api]).companies[0].sales[0].share)
  const price: Action = { kind: 'price', sector: 2, value: 10 }
  for (const action of [
    price,
    launch(a, 0, 2, 'api'),
    { kind: 'retire', sector: 2 },
    { kind: 'program', sector: 2, service: 'free' },
  ] as Action[])
    assert.ok(preview(a, 0, [action]).error)
  assert.ok(preview(g, 1, [launch(g, 1, 2, 'api'), lock]).error)
  const b = next(a)
  assert.equal(preview(b, 0, [price]).error, undefined)
})

test('科大讯飞仅中标后结算委托费用，下轮可以继续投标', () => {
  const g = game(26, 0)
  const t = g.env.tenders[0]
  t.threshold = 1
  const product = launch(g, 0, t.sector, 'api')
  const bid: Action = { kind: 'tender', id: t.id, discount: 0 }
  const other = next(g, [product, bid])
  const a = next(g, [product, { ...bid, outsource: true }])
  assert.equal(a.reports[0].orders, round(other.reports[0].orders * 0.75))
  assert.equal(a.companies[0].nextBid, a.turn)
  assert.equal(other.companies[0].nextBid, a.turn + 1)
  assert.ok(preview(g, 1, [launch(g, 1, t.sector, 'api'), { ...bid, outsource: true }]).error)
})

test('小米开放微型模型可改善在售标准模型双档，IBM 同源私有版本复审免行动', () => {
  const g = game(28, 20)
  g.companies[0].techs = [techAt(g, '3.2')]
  const a = next(g, [launch(g, 0, 2, 'api'), launch(g, 0, 1, 'open', 0)])
  const base = a.companies[0].opened[0].id
  const m = preview(a, 0, [{ kind: 'routing', sector: 2, dual: true }]).me.models[0]
  assert.equal(ratedQuality(m), round(m.quality - 1))
  const b = next(a, [], [launch(a, 1, 3, 'private', 1, { base })])
  b.companies[1].models[0].certified = true
  const nextVersion = preview(b, 1, [launch(b, 1, 3, 'private', 1, { base })])
  assert.equal(actionCost(audit(3), b, nextVersion.me), 0)
  const changed = preview(b, 1, [launch(b, 1, 3, 'private', 1, { base: b.companies[1].models[0].id })])
  assert.equal(actionCost(audit(3), b, changed.me), 1)
})

test('开发者平台推广另一款 API，应用转化只降低自己首研工具的训练成本', () => {
  const g = game(0, 1)
  const a = next(g, [launch(g, 0, 1, 'api'), launch(g, 0, 3, 'api')], [study(techAt(g, '0.0'))])
  const promote: Action = { kind: 'promote', sector: 1 }
  const platform = preview(a, 0, [{ kind: 'pivot', index: 0 }, promote])
  const app = preview(a, 0, [{ kind: 'pivot', index: 1 }, promote])
  assert.ok(platform.me.campaigns[3] > a.turn)
  assert.equal(app.me.campaigns[3], 0)
  const c = a.companies[1]
  const d = { ...template(a, c, 0, 2), arch: 'cnn', method: 'basic' }
  const applied = { ...c, pivot: 1 }
  assert.ok(buildModel(a, applied, d).cost < buildModel(a, c, d).cost)
  assert.equal(buildModel({ ...a, founders: {} }, applied, d).cost, buildModel(a, c, d).cost)
})

test('Meta 的社交应用只在搜索和创意间共享品牌，开放生态按实际同行衍生奖励', () => {
  const g = game(2, 1)
  const a = next(g, [launch(g, 0, 2, 'open')])
  const c = a.companies[0]
  c.brand[1] = 30
  const social = forecast(a, { ...c, pivot: 1 })
  assert.ok(social.sales[0].share > forecast(a, c).sales[0].share)
  const fork = launch(a, 1, 1, 'api', 1, { base: c.models[0].id })
  const regular = next(a, [], [fork])
  c.pivot = 0
  const eco = next(a, [], [fork])
  assert.equal(eco.companies[0].science, regular.companies[0].science + 1)
  assert.equal(eco.companies[0].forks, 1)
})

test('平台转型省一次跨领域上架行动，有两款在售时须先腾出名额，芯片路线按集群减耗', () => {
  const g = game(6, 21)
  const a = next(g, [launch(g, 0, 1, 'open', 0), launch(g, 0, 2, 'open', 0), launch(g, 0, 3, 'open', 0)])
  const [ali, aws] = a.companies
  const d = { ...template(a, ali, 0, 2, 0, 'private'), base: ali.opened[0].id }
  assert.ok(buildModel(a, { ...ali, pivot: 1 }, d).cost < buildModel(a, ali, d).cost)
  const hosted = (i: number): Action => ({ kind: 'listModel', source: ali.opened[i].id, price: 12 })
  aws.cluster = 2
  const chip = preview(a, 1, [{ kind: 'pivot', index: 0 }])
  assert.ok(effects(a, chip.me).serve < effects(a, aws).serve)
  const b = next(a, [], [{ kind: 'pivot', index: 1 }, hosted(0)])
  const listing = preview(b, 1, [hosted(1)])
  assert.equal(listing.rows[0].cash, -3)
  assert.equal(listing.rows[0].ap, 0)
  assert.ok(preview(b, 1, [hosted(1), hosted(2)]).error)
  const c = next(b, [], [hosted(1)])
  assert.match(preview(c, 1, [hosted(2)]).error!, /最多同时托管/)
  assert.equal(preview(c, 1, [{ kind: 'retire', sector: 1 }, hosted(2)]).error, undefined)
})
