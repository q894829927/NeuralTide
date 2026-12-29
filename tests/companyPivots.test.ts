import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FACTIONS, STANDARD } from '../src/game/catalog'
import { botOrders } from '../src/game/bot'
import { newMatch, resolve } from '../src/game/engine'
import { buildModel, customerMatch, effects, forecast, template } from '../src/game/economy'
import { DOSSIERS } from '../src/game/dossiers'
import { AP, meetupCost, preview, queue, tenderScore } from '../src/game/plan'
import { cloudClient, nextPivotBenefits, serviceLoad } from '../src/game/pivots'
import { invoiceRate, retainedShare, unitRate } from '../src/game/products'
import { communityJobs, fitProject, programFee } from '../src/game/programs'
import { buyersMarket, cardChange, cardPower, currentGen, dgxPower, dgxPreview, installed, owned, scoreCards } from '../src/game/gpu'
import { slotId } from '../src/game/research'
import type { Action, Design, License, Match } from '../src/game/types'

function game(faction: number, pivot = -1) {
  const g = newMatch({ ...STANDARD, seats: 2, seed: 'company-rules' },
    [faction, 13].map(f => ({ faction: f, bot: false, name: FACTIONS[f].name })))
  for (const c of g.companies) {
    c.cash = 400
    c.science = 160
  }
  g.companies[0].pivot = pivot
  return g
}
function next(g: Match, ours: Action[] = [], theirs: Action[] = []) {
  const orders = [ours, theirs]
  for (const [id, actions] of orders.entries()) assert.equal(preview(g, id, actions).error, undefined)
  const snapshot = JSON.stringify(g)
  const result = resolve(g, orders)
  assert.equal(JSON.stringify(g) === snapshot, true, '预演和结算不得改写旧快照')
  return result
}
function design(g: Match, sector: number, size = 0, license: License = 'api', owner = 0) {
  return template(g, g.companies[owner], sector, size, 0, license)
}
const launch = (design: Design): Action => ({ kind: 'launch', design })
const invalid = (g: Match, ...actions: Action[]) => assert.ok(preview(g, 0, actions).error)
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.00001, a + ' ≠ ' + b)
const tech = (g: Match, slot: string) => g.available.find(k => slotId(k) === slot)!
const study = (g: Match, slot: string): Action => ({ kind: 'research', tech: tech(g, slot) })
const first: Action = { kind: 'pivot', index: 0 }
const second: Action = { kind: 'pivot', index: 1 }

test('五家转型以经营实绩解锁，保留互斥和 1 点行动，原有被动不再叠加', () => {
  for (const f of [3, 19, 16, 11, 15]) {
    const g = game(f)
    const c = g.companies[0]
    invalid(g, first)
    if (f === 3) c.sold = 2
    if (f === 19) c.models = [0, 1].map(i => buildModel(g, c, design(g, i, i)))
    if (f === 16) c.best = 50
    if (f === 11) c.techs = ['1.0', '1.1', '0.0', '4.0'].map(k => tech(g, k))
    if (f === 15) {
      c.openCount = 2
      invalid(g, second)
      c.communityForks = 1
    }
    for (const a of [first, second]) {
      const p = preview(g, 0, [a])
      assert.equal(p.error, undefined, FACTIONS[f].name)
      assert.equal(p.ap, AP - 1)
      assert.deepEqual(DOSSIERS[f].choices[p.me.pivot].effect, {})
      invalid(g, a, first)
    }
  }
})

const lot = (quantity: number, to = 1): Action => ({ kind: 'supply', quantity, to, use: 'training', price: 18 })
const buy = (slot: number): Action => ({ kind: 'buyCard', vendor: 0, slot })
const host = (units: number): Action => ({ kind: 'host', units, rate: 60 })
test('DGX 对外售罄按同一笔备货跟踪。双卡组合随换卡生效或消失', () => {
  const g = next(game(3, 0), [{ kind: 'supply', use: 'training', quantity: 2, to: 1, price: 18, develop: true }])
  const one = next(g, [], [buy(0)])
  assert.equal(one.companies[0].stock?.soldFromLot, 1)
  const buyer = one.companies[1]
  assert.equal(dgxPower(buyer.cards!), 0)
  assert.equal(cardChange(buyer, one.companies[0].stock!, 1).dgx, 2)
  assert.equal(dgxPreview(buyer, 0), '')
  assert.match(dgxPreview(buyer, 2), /组成.*\+2/)
  const two = next(one, [], [buy(1)])
  const [vendor, client] = two.companies
  assert.equal(vendor.stock, undefined)
  assert.equal(vendor.dgxRestock?.turn, two.turn)
  assert.equal(installed(client), client.cards!.reduce((n, x) => n + cardPower(x), 2))
  assert.equal(owned(client) - owned({ ...client, cards: [] }), installed(client))
  const upgrade = { generation: 1, use: 'service' as const }
  const upgraded = { ...client, cards: [client.cards![0], { ...upgrade, vendor: -1, turn: two.turn }] }
  assert.equal(cardChange(client, upgrade, 1).dgx, 0)
  assert.match(dgxPreview(client, cardChange(client, upgrade, 1).dgx), /保留.*2 点/)
  assert.equal(dgxPower(upgraded.cards), 2)
  assert.equal(cardChange(upgraded, upgrade, 0).dgx, -2)
  assert.match(dgxPreview(upgraded, cardChange(upgraded, upgrade, 0).dgx), /失去.*−2/)
  assert.equal(cardChange(client, { generation: 0, use: 'training', brand: 'ascend' }, 1).dgx, -2)
  const p = preview(two, 0, [lot(2)])
  assert.equal(p.ap, AP)
  assert.ok(p.me.cash < vendor.cash)
  assert.equal(preview(next(two), 0, [lot(2)]).ap, AP - 1)
  const again = next(next(next(two, [lot(2)]), [], [buy(0)]), [], [buy(1)])
  assert.equal(preview(again, 0, [lot(2)]).ap, AP - 1)
})
test('整机平台售罄后跳过一代。英伟达售满十批后才按外部订单计分，收入、批数和同行照旧', () => {
  let g = next(next(next(game(3, 0), [lot(2)]), [], [buy(0)]), [], [buy(1)])
  const earned = g.companies[0].dgxRestock!
  assert.equal(earned.generation, 0)
  while (currentGen(g) < 1) g = next(g)
  const listed = next(g, [lot(2, -1)])
  const order = buyersMarket(listed)
  assert.equal(order.quantity, 2)
  assert.equal(order.use, 'training')
  assert.ok(order.budget >= 18)
  assert.equal(listed.companies[0].stock?.generation, 1)
  const sold = next(listed)
  const [vendor, dealer] = sold.companies
  assert.equal(sold.reports[0].hardware, 36)
  assert.equal(vendor.sold, 4)
  near(vendor.market - listed.companies[0].market, 6.6)
  const early = structuredClone(listed)
  early.companies[0].sold = 9
  const crossed = next(early)
  near(crossed.companies[0].market - early.companies[0].market, 6.6)
  const split = next(early, [], [buy(0)])
  assert.equal(split.companies[0].sold, 11)
  assert.equal(split.reports[0].hardware, 36)
  near(split.companies[0].market - early.companies[0].market, 4.5 + 1.5)
  const late = structuredClone(listed)
  late.companies[0].sold = 10
  const mature = next(late)
  assert.equal(mature.reports[0].hardware, 36)
  assert.equal(mature.companies[0].sold, 12)
  near(mature.companies[0].market - late.companies[0].market, 1.5)
  assert.equal(scoreCards(mature.companies[0], 3, false), 1.5)
  assert.equal(scoreCards(mature.companies[0], 1, true), 4.5)
  assert.equal(scoreCards({ ...dealer, sold: 10 }, 2, false), 6.6)
  assert.equal(scoreCards(dealer, 2, false), 6.6)
  assert.equal(scoreCards(vendor, 1, true), 4.5)
  assert.equal(scoreCards(dealer, 1, true), 4.5)
  assert.deepEqual(vendor.dgxRestock, earned)
  assert.equal(preview(sold, 0, [lot(2)]).ap, AP - 1)
  assert.equal(currentGen(sold), 2)
  const eligible = next(next(next(sold, [lot(2)]), [], [buy(0)]), [], [buy(1)])
  assert.deepEqual(eligible.companies[0].dgxRestock, { generation: 2, turn: eligible.turn })
  assert.equal(preview(eligible, 0, [lot(2)]).ap, AP)
})
test('DGX 回收、自用或拆成两笔单批供货都不能获得售罄返还', () => {
  const single = next(next(game(3, 0), [lot(1)]), [], [buy(0)])
  const repeat = next(next(single, [lot(1)]), [], [buy(1)])
  assert.equal(repeat.companies[0].dgxRestock, undefined)
  const g = next(game(3, 0), [lot(3)])
  const w = next(next(g, [], [buy(0)]), [{ kind: 'withdraw' }], [buy(1)])
  assert.equal(w.companies[0].sold, 2)
  assert.equal(w.companies[0].dgxRestock, undefined)
  const self = next(game(3, 0), [lot(3, -1)])
  self.companies[0].stock!.price = 26
  const end = next(next(self, [buy(0)], [buy(0)]), [], [buy(1)])
  assert.equal(end.companies[0].stock, undefined)
  assert.equal(end.companies[0].dgxRestock, undefined)
})
test('DGX Cloud 合办不受顺序影响。只按实际出租和已装机续期，每轮最多免 1 点', () => {
  const g = next(game(3, 1), [lot(3, -1)])
  g.companies[0].stock!.price = 26
  g.env.infrastructure.units = 6
  for (const orders of [[host(6), buy(0)], [buy(0), host(6)]]) {
    const p = preview(g, 0, orders)
    assert.equal(p.error, undefined)
    assert.deepEqual(p.rows.map(r => r.ap), [1, 0])
    assert.equal(installed(p.me), 0)
  }
  const w = next(g, [buy(0), host(6)])
  assert.equal(w.companies[0].cloudRenewal, w.turn)
  assert.equal(preview(w, 0, [host(1)]).ap, AP)
  for (const orders of [[host(1), buy(1)], [buy(1), host(1)]]) {
    const p = preview(w, 0, orders)
    assert.equal(p.error, undefined)
    assert.equal(p.ap, AP - 1)
  }
  const noCard = next(g, [host(6)])
  assert.equal(preview(noCard, 0, [host(1)]).ap, AP - 1)
  g.env.infrastructure.units = 5
  const short = next(g, [buy(0), host(6)])
  assert.equal(preview(short, 0, [host(1)]).ap, AP - 1)
})

test('苹果免费适配每轮、每个独立基座各一次。免费版仍可普通衍生，下架后也不能接力免费适配', () => {
  const start = game(19, 0)
  const g = next(start, [launch(design(start, 0)), launch(design(start, 1))], [launch(design(start, 1, 0, 'open', 1))])
  const c = g.companies[0]
  const [a, b] = c.models
  const d = { ...design(g, 2), base: a.id }
  const adapt = launch(d)
  const p = preview(g, 0, [adapt, launch({ ...design(g, 3), base: b.id })])
  assert.equal(p.error, undefined)
  assert.deepEqual(p.rows.map(r => r.ap), [0, 1])
  const m = p.me.models.find(m => m.sector === d.sector)!
  assert.equal(m.stat[4], buildModel(g, { ...c, pivot: -1 }, d).stat[4] + 2)
  for (const other of [{ ...d, sector: 0 }, { ...d, size: 1 }, { ...d, base: g.companies[1].models[0].id }]) {
    const trial = preview(g, 0, [launch(other)])
    assert.equal(trial.error, undefined)
    assert.equal(trial.ap, AP - 1)
  }
  const w = next(g, [adapt])
  const retired = next(w, [{ kind: 'retire', sector: 2 }])
  const reuse = (g: Match, base: string) => preview(g, 0, [launch({ ...design(g, 4), base })])
  for (const h of [w, retired]) {
    assert.equal(reuse(h, b.id).ap, AP)
    for (const base of [a.id, m.id]) {
      const paid = reuse(h, base)
      assert.equal(paid.error, undefined)
      assert.equal(paid.ap, AP - 1)
      assert.equal(paid.me.models.find(v => v.sector === 4)?.adapted, undefined)
      const normal = buildModel(h, { ...h.companies[0], pivot: -1 }, { ...design(h, 4), base })
      assert.equal(paid.me.models.find(v => v.sector === 4)?.stat[4], normal.stat[4])
    }
  }
})

test('苹果端侧商业 API 按老客户续约，跨版本沿用，首次发布、换掉端侧或改变许可不享受，收费无额外加成', () => {
  const start = game(19)
  const g = next(start, [launch(design(start, 1))])
  const c = g.companies[0], m = c.models[0], share = c.sales[0].share / 100
  assert.ok(share > 0)
  assert.equal(invoiceRate(c, m, effects(g, c)), 1)
  assert.equal(retainedShare(start, c, m), 0)
  near(retainedShare(g, c, m), share * 0.18)
  const unsold = { ...c, sales: [{ ...c.sales[0], units: 0 }] }
  near(retainedShare({ ...g, companies: [unsold, g.companies[1]] }, c, m), share * 0.08)
  const edge = { ...m, id: 'next', size: 1, arch: 'edge' }
  near(retainedShare(g, c, edge), share * 0.18)
  near(retainedShare(g, c, { ...m, size: 1 }), share * 0.08)
  near(retainedShare(g, c, { ...m, license: 'open' }), share * 0.08)
  const change = next(g, [launch(design(g, 1))])
  assert.ok(change.reports[0].advantages?.some(s => s.includes('额外留住上轮 10%')))
  for (const prior of [{ ...m, size: 1 }, { ...m, license: 'open' as const }]) {
    const old = { ...g, companies: [{ ...c, models: [prior] }, g.companies[1]] }
    near(retainedShare(old, c, m), share * 0.08)
  }
})

test('苹果私密云仅服务一个本地版本，续约取高不叠加，认证失效挂起，重审恢复并受算力约束', () => {
  const start = game(19, 1)
  const g = next(start, [launch(design(start, 0)), launch(design(start, 1)), launch(design(start, 4, 2))])
  const c = g.companies[0]
  const on: Action = { kind: 'privateCloud', sector: 0 }
  const off: Action = { kind: 'privateCloud', sector: -1 }
  invalid(g, on)
  const server = c.models[2]
  server.certified = true
  server.license = 'private'
  invalid(g, on)
  server.license = 'api'
  const p = preview(g, 0, [on])
  assert.equal(p.error, undefined)
  assert.equal(p.ap, AP)
  assert.equal(effects(g, c).supply - effects(g, p.me).supply, 1)
  near(retainedShare(g, p.me, c.models[0]), 0.23 * c.sales[0].share / 100)
  near(retainedShare(g, c, c.models[0]), 0.18 * c.sales[0].share / 100)
  assert.equal(retainedShare(g, p.me, c.models[1]), retainedShare(g, c, c.models[1]))
  assert.equal(cloudClient(preview(g, 0, queue([on], { kind: 'privateCloud', sector: 1 })).me)?.sector, 1)
  invalid(g, host(effects(g, c).supply), on)
  const active = next(g, [on])
  assert.equal(serviceLoad(preview(active, 0, [off]).me), 0)
  const renewed = next(active, [launch({ ...design(active, 4, 2), data: [0, 0, 0, 8] })])
  assert.equal(serviceLoad(renewed.companies[0]), 0)
  renewed.companies[0].models.find(m => m.sector === 4)!.stat[4] = 99
  const audit = preview(renewed, 0, [{ kind: 'audit', sector: 4 }])
  assert.equal(audit.error, undefined)
  assert.equal(serviceLoad(audit.me), 1)
  const retired = next(active, [{ kind: 'retire', sector: 0 }])
  assert.equal(retired.companies[0].privateCloud, undefined)
})

test('苹果电脑在训练余量不足或本地老客太少时，先关端云协同再安排本轮行动', () => {
  const start = game(19, 1)
  const g = next(start, [launch(design(start, 0)), launch(design(start, 4, 2))])
  const apple = g.companies[0]
  apple.models[1].certified = true
  apple.privateCloud = 0
  const client = apple.sales.find(s => s.sector === 0)!
  for (const [inference, units] of [[30, 5], [0, 0.5]]) {
    g.env.inference[0] = inference
    client.units = units
    const orders = botOrders(g, 0)
    assert.equal(preview(g, 0, orders).error, undefined)
    assert.deepEqual(orders.filter(a => a.kind === 'privateCloud'), [{ kind: 'privateCloud', sector: -1 }])
    const train = orders.findIndex(a => a.kind === 'launch')
    assert.ok(train < 0 || orders.findIndex(a => a.kind === 'privateCloud') < train)
  }
})

const long = (g: Match, sector: number): Action => launch({ ...design(g, sector), data: [0, 6, 2, 0] })
test('Mooncake 只降低长文调用成本，按实际销量连续计数，断销与换代重置', () => {
  const start = game(16, 0)
  const g = next(start, [long(start, 1), launch({ ...design(start, 0), data: [6, 0, 0, 2] })])
  const c = g.companies[0], m = c.models[0]
  const b = effects(g, c)
  assert.equal(m.cacheStreak, 1)
  assert.equal(c.models[1].cacheStreak, undefined)
  near(unitRate(m, b), m.unit * b.serve / 1.1)
  const w = next(g)
  const last = w.companies[0].models[0]
  assert.equal(last.cacheStreak, 2)
  near(unitRate(last, b), last.unit * b.serve * 0.9 / 1.1)
  near(unitRate(last, { ...b, pivot: 1 }), last.unit * b.serve)
  const p = preview(w, 0, [])
  p.me.sales = []
  nextPivotBenefits(w, g, p)
  assert.equal(p.me.models[0].cacheStreak, undefined)
  const renewed = preview(w, 0, [long(w, 1)])
  assert.equal(renewed.me.models.find(x => x.sector === 1)?.cacheStreak, undefined)
})

test('Kimi 双模型协作共用一次算力支出，客户匹配与投标互斥，硬评测线和合同价不变', () => {
  const start = game(16, 1)
  const g = next(start, [long(start, 1), launch({ ...design(start, 4), data: [0, 1, 5, 2] })])
  const c = g.companies[0], m = c.models[1]
  const t = Object.assign(g.env.tenders[0], { sector: 4, threshold: 1 })
  const bid: Action = { kind: 'tender', id: 0, discount: 10, swarm: true }
  const assist: Action = { kind: 'swarm', sector: 4 }
  const deep = preview(g, 0, [assist])
  assert.equal(deep.error, undefined)
  assert.equal(deep.ap, AP)
  assert.equal(deep.used, 3)
  near(customerMatch(g, deep.me.models[1]) - customerMatch(g, m), 4)
  assert.equal(deep.me.models[1].quality, m.quality)
  assert.equal(preview(g, 0, [bid]).used, 3)
  const score = tenderScore(g, c, t, 10)
  const better = tenderScore(g, c, t, 10, false, true)
  near(better.value - score.value, 5)
  assert.equal(better.reward, score.reward)
  invalid(g, assist, bid)
  invalid(g, bid, assist)
  invalid(g, assist, { kind: 'retire', sector: 1 })
  invalid(g, assist, launch(design(g, 4)))
  invalid(g, host(effects(g, c).supply - 2), assist)
  const w = next(g, [assist])
  const after = w.companies[0].models[1]
  assert.equal(customerMatch(w, after), customerMatch(w, { ...after, swarmTurn: undefined }))
  assert.equal(next(g, [bid]).companies[0].tenders, 1)
  t.threshold = m.quality + 1
  invalid(g, bid)
  m.data[2] = 1
  invalid(g, assist)
})

test('智谱在研究次轮才可操作训练，交叉研究优先，少审校有代价且同轮只有首款可用', () => {
  const start = game(11, 0)
  const g = next(start, [launch(design(start, 0))])
  const c = g.companies[0]
  c.techs = ['0.0', '3.0'].map(k => tech(g, k))
  c.models[0].stat[0] = 50
  const train = (w: Match): Design => ({ ...design(w, 3), data: [0, 5, 2, 1], operation: true })
  invalid(g, study(g, '1.0'), launch(train(g)))
  const simple = next(g, [study(g, '1.0')])
  assert.equal(simple.companies[0].operationBonus, 3)
  const w = next(g, [study(g, '0.2'), study(g, '1.0')])
  assert.equal(w.companies[0].operationBonus, 6)
  for (const t of [simple, w]) {
    const co = t.companies[0]
    const d = train(t)
    const base = buildModel(t, co, { ...d, operation: undefined })
    const made = buildModel(t, co, d)
    assert.equal(made.stat[2] - base.stat[2], co.operationBonus)
    assert.equal(made.stat[4] - base.stat[4], -4)
    const safe: Design = { ...d, data: [0, 4, 2, 2] }
    assert.equal(buildModel(t, co, safe).stat[4], buildModel(t, co, { ...safe, operation: undefined }).stat[4])
    invalid(t, launch({ ...d, sector: 2 }))
    invalid(t, launch({ ...d, data: [0, 5, 1, 2] }))
    invalid(t, launch(design(t, 4)), launch(d))
    assert.equal(next(t, [launch(d)]).companies[0].operationBonus, undefined)
  }
})

test('GLM 迁移限定当前同领域私有基座，训练折扣可复用，认证客户额外保留每领域只给一次', () => {
  const start = game(11, 1)
  const g = next(start, [launch(design(start, 3, 1, 'private'))])
  const c = g.companies[0], m = c.models[0]
  const d = { ...design(g, 3, 2), base: m.id }
  const normal = { ...c, pivot: -1 }
  assert.ok(buildModel(g, c, d).cost < buildModel(g, normal, d).cost)
  assert.equal(buildModel(g, c, d).migrated, undefined)
  const other = { ...d, sector: 1 }
  assert.equal(buildModel(g, c, other).cost, buildModel(g, normal, other).cost)
  m.certified = true
  const migrated = buildModel(g, c, d)
  assert.ok(migrated.migrated && !migrated.certified)
  near(retainedShare(g, c, migrated), c.sales[0].share * 0.24 / 100)
  const w = next(g, [launch(d)])
  near(retainedShare(w, w.companies[0], w.companies[0].models[0]), w.companies[0].sales[0].share * 0.08 / 100)
  const back = next(w, [launch(design(w, 3, 1, 'private'))])
  const again = back.companies[0]
  again.models[0].certified = true
  const repeat = { ...design(back, 3, 2), base: again.models[0].id }
  assert.equal(buildModel(back, again, repeat).migrated, undefined)
  assert.ok(buildModel(back, again, repeat).cost < buildModel(back, { ...again, pivot: -1 }, repeat).cost)
})

test('Hugging Face 推荐同行不转移作者和采用归属，设备上限与年龄扣分仅改善一次', () => {
  const start = game(15, 0)
  const job = communityJobs({ ...start, turn: 1 })[0]
  const other = (job.sector + 1) % 5
  const g = next(start, [launch(design(start, other, 0, 'open'))], [launch(design(start, job.sector, 0, 'open', 1))])
  const [hub, author] = g.companies
  const m = author.opened[0]
  const standard = fitProject(g, author, m, job, false)!
  const featured = fitProject(g, author, m, job, false, m.id)!
  assert.ok(featured.value > standard.value)
  const large = { ...m, size: 1 }
  assert.equal(fitProject(g, author, large, { ...job, limit: 0 }, false), undefined)
  assert.ok(fitProject(g, author, large, { ...job, limit: 0 }, false, large.id))
  invalid(g, { kind: 'meetup', recommend: hub.opened[0].id })
  invalid(g, { kind: 'meetup', recommend: 'fake' })
  const regular = next(g, [{ kind: 'meetup' }])
  const w = next(g, [{ kind: 'meetup', recommend: m.id }])
  assert.equal(w.community?.at(-1)?.owner, 1)
  assert.equal(w.companies[1].communityForks, 1)
  assert.equal(w.companies[0].communityForks ?? 0, 0)
  assert.equal(meetupCost(regular.companies[0]), 9)
  assert.equal(meetupCost(w.companies[0]), 3)
  assert.equal(w.reports[0].spend, 9)
  assert.equal(w.companies[0].forks, 0)
  const later = next(w)
  const used = preview(later, 0, [{ kind: 'meetup' }])
  assert.equal(used.rows[0].cash, -3)
  assert.equal(meetupCost(used.me), 9)
  near(w.companies[0].eco - regular.companies[0].eco, 1)
  near(w.companies[0].science - regular.companies[0].science, 2)
  assert.equal(w.companies[1].science, regular.companies[1].science)
  const own = next(start, [launch(design(start, job.sector, 0, 'open'))])
  const picked = next(own, [{ kind: 'meetup', recommend: own.companies[0].opened[0].id }])
  const notPicked = next(own, [{ kind: 'meetup' }])
  assert.equal(picked.companies[0].science, notPicked.companies[0].science)
  assert.equal(picked.companies[0].eco, notPicked.companies[0].eco)
})

test('两条转型都能凭真实采用抵扣一场开发者日。多次采用只抵一次，未转型与其他公司保持原价', () => {
  const meet: Action = { kind: 'meetup' }
  for (const [f, pivot] of [[15, 0], [15, 1], [15, -1], [0, 0]]) {
    const start = game(f, pivot)
    const sector = communityJobs({ ...start, turn: 1 })[0].sector
    const g = next(start, [launch(design(start, sector, 0, 'open'))])
    const base = g.companies[0].models[0].id
    const fork = launch({ ...design(g, (sector + 1) % 5, 0, 'api', 1), base })
    const claimed = next(g, [], [fork])
    const c = claimed.companies[0]
    assert.equal(c.forks, 1)
    assert.equal(c.communityForks, 1)
    const price = f === 15 && pivot >= 0 ? 3 : 9
    assert.equal(meetupCost(c), price)
    const trial = preview(claimed, 0, [meet])
    assert.equal(trial.error, undefined)
    assert.equal(trial.rows[0].cash, -price)
    assert.equal(trial.rows[0].ap, 1)
    assert.equal(meetupCost(trial.me), 9)
    assert.equal(meetupCost(c), price)
    assert.equal(trial.me.meetups, 1)
    assert.equal(trial.me.nextMeet, claimed.turn + 2)
  }
})

test('开发者日优惠能跨筹备期保存，使用当轮有新衍生则再得一次，旧存档缺少标记仍按原价', () => {
  const start = game(15, 1)
  const sector = communityJobs({ ...start, turn: 1 })[0].sector
  const meet: Action = { kind: 'meetup' }
  const g = next(start, [launch(design(start, sector, 0, 'open'))])
  const adopted = next(g, [meet])
  assert.equal(adopted.reports[0].spend, 9)
  invalid(adopted, meet)
  const later = next(adopted)
  const saved: Match = JSON.parse(JSON.stringify(later))
  const c = saved.companies[0]
  assert.equal(meetupCost(c), 3)
  assert.equal(meetupCost({ ...c, meetupCredit: undefined }), 9)
  const fork = launch({ ...design(saved, (sector + 1) % 5, 0, 'api', 1), base: c.opened[0].id })
  const renewed = next(saved, [meet], [fork])
  assert.equal(renewed.reports[0].spend, 3)
  assert.equal(renewed.companies[0].forks, 1)
  assert.equal(meetupCost(renewed.companies[0]), 3)
})

test('同行衍生后两轮都能高级托管。同行撤下衍生版不缩短资格，期满仍在售也不自行续期', () => {
  const start = game(15, 1)
  const quiet = [1, 2, 3].map(turn => communityJobs({ ...start, turn })[0].sector)
  const sector = [0, 1, 2, 3, 4].find(i => !quiet.includes(i))!
  const g = next(start, [launch(design(start, sector, 0, 'open'))])
  const base = g.companies[0].models[0].id
  const target = (sector + 1) % 5
  const fork = launch({ ...design(g, target, 0, 'api', 1), base })
  const entitled = next(g, [], [fork])
  const upgrade: Action = { kind: 'program', service: 'support', sector, endpoint: true }
  const last = next(entitled, [upgrade], [{ kind: 'retire', sector: target }])
  assert.deepEqual(last.companies[0].endpointOffers, [base])
  assert.equal(last.companies[0].program?.endpoint, true)
  assert.equal(serviceLoad(last.companies[0]), 2)
  assert.equal(meetupCost(last.companies[0]), 3)
  const expired = next(last, [{ kind: 'meetup' }])
  assert.equal(expired.companies[0].endpointOffers, undefined)
  assert.equal(expired.companies[0].program?.service, 'support')
  assert.equal(expired.companies[0].program?.endpoint, undefined)
  assert.equal(serviceLoad(expired.companies[0]), 0)
  assert.equal(meetupCost(expired.companies[0]), 9)
  invalid(expired, upgrade)
})

test('高级托管由真实采用或衍生解锁。仅指定版本实收 82%，换代或到期回退普通维护', () => {
  const start = game(15, 1)
  const sector = communityJobs({ ...start, turn: 1 })[0].sector
  const g = next(start, [launch(design(start, sector, 0, 'open'))])
  const hostOpen: Action = { kind: 'program', service: 'support', sector, endpoint: true }
  invalid(g, hostOpen)
  const regular: Action = { kind: 'program', service: 'support', sector }
  const w = next(g, [regular])
  const c = w.companies[0], m = c.models[0]
  assert.deepEqual(c.endpointOffers, [m.id])
  const p = preview(w, 0, [hostOpen])
  assert.equal(p.error, undefined)
  assert.equal(p.ap, AP)
  assert.equal(programFee(p.me), 2)
  assert.equal(serviceLoad(p.me), 2)
  assert.equal(invoiceRate(p.me, m, effects(w, p.me)), 0.82)
  assert.equal(invoiceRate(c, m, effects(w, c)), 0.62)
  assert.ok(forecast(w, p.me).revenue > forecast(w, c).revenue)
  invalid(w, host(effects(w, c).supply), hostOpen)
  const renew = preview(w, 0, [hostOpen, launch(design(w, sector, 0, 'open'))])
  assert.equal(renew.error, undefined)
  assert.equal(renew.me.program?.endpoint, undefined)
  assert.equal(renew.me.program?.service, 'support')
  const ref = launch({ ...design(w, 4, 1, 'api', 1), base: m.id })
  let active = next(w, [hostOpen], [ref])
  assert.ok(active.companies[0].program?.endpoint)
  assert.equal(active.companies[0].forks, 1)
  for (let i = 0; i < 10 && active.companies[0].program?.endpoint; i++) active = next(active)
  assert.equal(active.companies[0].program?.endpoint, undefined)
  assert.equal(active.companies[0].program?.service, 'support')
  invalid(active, hostOpen)
})

test('已有联动推广和新品免行动可同时写入简报', () => {
  const g = game(0, 0)
  const w = next(g, [launch(design(g, 1)), launch(design(g, 3)), { kind: 'promote', sector: 3 }])
  const notes = w.reports[0].advantages ?? []
  assert.ok(notes.some(line => line.includes('联动推广')))
  assert.ok(notes.some(line => line === '新品推广免 1 点行动'))
})

test('旧档缺少附加字段可复算，其他席位不能伪造五家的专属选项', () => {
  for (const f of [3, 19, 16, 11, 15]) {
    const g = game(f, 1)
    assert.deepEqual(next(JSON.parse(JSON.stringify(g))), next(g))
  }
  const start = game(0, 1)
  const g = next(start, [launch(design(start, 1, 0, 'open')), launch(design(start, 4))])
  for (const a of [
    { kind: 'swarm', sector: 4 },
    { kind: 'privateCloud', sector: 1 },
    { kind: 'meetup', recommend: g.companies[0].opened[0].id },
    { kind: 'program', service: 'support', sector: 1, endpoint: true },
    launch({ ...design(g, 4), operation: true }),
  ] as Action[]) invalid(g, a)
})
