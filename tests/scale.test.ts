import assert from 'node:assert/strict'
import { test } from 'node:test'
import { recipes } from '../src/game/advisor'
import { STANDARD } from '../src/game/catalog'
import { customers } from '../src/game/demand'
import {
  buildModel, customerMatch, effects, flagshipPrice, forecast, marketBaseline, modelAppeal, replayPrice, template,
} from '../src/game/economy'
import { newMatch, resolve } from '../src/game/engine'
import { preview } from '../src/game/plan'
import type { Design, Match, Model } from '../src/game/types'

function setup() {
  const g = newMatch({ ...STANDARD, seed: 'model-size-0', seats: 2 }, [{ faction: 0, name: 'OpenAI', bot: false }])
  const c = g.companies[0]
  c.cash = 450
  return { g, c }
}

test('规模只区分视觉、语言、推理的高分段，效率、可靠性与成本单独计算', () => {
  const { g, c } = setup()
  const fx = effects(g, c)
  for (const size of [0, 1, 2, 3]) {
    const d: Design = { ...template(g, c, 4, size), arch: 'mlp', method: 'basic', data: [0, 0, 0, 8] }
    const train = (bonus: number) => buildModel(g, c, d, 0, { ...fx, stat: [bonus, bonus, bonus, 0, 0] })
    const low = train(0), high = train(200)
    assert.deepEqual(low.stat.slice(0, 3), [20, 20, 19].map(n => n + size * 6))
    // 四档视觉原始分都约为 100，各有一半的高分空间。
    assert.equal(train(109 - size * 9).stat[0], [85, 90, 95, 100][size])
    assert.deepEqual(high.stat.slice(0, 3), Array(3).fill([90, 100, 110, 120][size]))
    assert.deepEqual(high.stat.slice(3), low.stat.slice(3))
    assert.deepEqual([high.unit, high.compute, high.cost], [low.unit, low.compute, low.cost])
    assert.deepEqual(buildModel(g, c, d, 0, { ...fx, stat: [0, 0, 0, 200, 200] }).stat.slice(3), [120, 120])
  }
})

test('精简方案保留低成本与盈利空间，冲击评测能用旗舰报价，手调与推荐同分', () => {
  const { g, c } = setup()
  c.techs = [...g.available]
  const [lean, top, open] = recipes(g, c, template(g, c, 2), 0)
  assert.ok(lean.m.size <= 1 && lean.m.cost < top.m.cost && lean.profit > 0)
  assert.equal(open.m.license, 'open')
  assert.equal(top.m.size, 3)
  assert.ok(top.m.quality > lean.m.quality)
  assert.equal(top.d.price, 10)
  for (const x of [lean, top, open]) assert.deepEqual(x.m, buildModel(g, c, x.d))
})

test('只有对应客户接受达标旗舰的加价，门槛看双档扣分后的客户匹配', () => {
  const { g, c } = setup()
  const m = buildModel(g, c, template(g, c, 2, 3))
  assert.deepEqual(customers(g).map(x => x.buyer.name), ['专业机构', '公共采购', '跨国集团', '教育网络', '开发者社群'])
  assert.deepEqual(customers(g).map((_, sector) => flagshipPrice(g, { ...m, sector })), [14, 11, 10, undefined, undefined])
  for (const size of [0, 1, 2]) assert.equal(flagshipPrice(g, { ...m, size }), undefined)
  const line = marketBaseline(g)
  const at = (n: number): Model => ({ ...m, stat: [n, n, n, n, n] })
  assert.equal(flagshipPrice(g, at(line - 1)), undefined)
  assert.equal(flagshipPrice(g, at(line)), 10)
  assert.equal(flagshipPrice(g, { ...at(line + 2), dual: true }), undefined)
  assert.equal(flagshipPrice(g, { ...at(line + 3), dual: true }), 10)
  assert.equal(customerMatch(g, { ...at(line + 3), dual: true }), line)
})

test('旗舰加价区间保留低价优势、开放旗舰冲击和专业制作锁价的独立效果', () => {
  const { g, c } = setup()
  const m = buildModel(g, c, template(g, c, 2, 3, 0, 'api'))
  const appeal = (price: number, extra: Partial<Model> = {}) => modelAppeal(g, c, { ...m, ...extra, price })
  assert.ok(appeal(7) > appeal(8))
  assert.equal(appeal(8), appeal(10))
  assert.ok(appeal(11) < appeal(10))
  assert.ok(appeal(10, { size: 2 }) < appeal(8, { size: 2 }))
  const studio = { lockedUntil: g.turn + 2 }
  assert.equal(appeal(10, studio), appeal(10))
  assert.ok(appeal(11, studio) > appeal(11))
  assert.ok(appeal(11, studio) < appeal(10))
  g.turn++
  g.flagships = [{ id: 'meta', sector: 2, quality: m.quality, stage: 0, turn: 0 }]
  assert.ok(appeal(9) < appeal(8))
  assert.equal(appeal(9), appeal(10))
})

test('旗舰成交与全档回放一致，换客户和读旧回放均不追溯改价', () => {
  const { g, c } = setup()
  const d = template(g, c, 2, 3, 0, 'api')
  const order = (price: number) => [{ kind: 'launch' as const, design: { ...d, price } }]
  const estimate = (price: number) => forecast(g, preview(g, 0, order(price)).me).sales[0]
  const settle = (price: number) => resolve(g, [order(price), []])
  const saved: Match = JSON.parse(JSON.stringify(settle(10)))
  const sale = saved.companies[0].sales[0], frame = sale.replay!
  assert.equal(frame.appeal.premiumUntil, 10)
  assert.equal(estimate(8).share, estimate(10).share)
  assert.equal(saved.reports[0].estimate?.shares[2], estimate(10).share)
  assert.ok(sale.revenue > settle(8).companies[0].sales[0].revenue)
  saved.industry.waves.push({ id: 0, turn: saved.turn, pioneer: 0, progress: 100, share: 0, members: [] })
  assert.equal(customers(saved)[2].buyer.name, '小微客户')
  assert.equal(flagshipPrice(saved, saved.companies[0].models[0]), undefined)
  for (let price = 3; price <= 28; price++) {
    const trial = replayPrice(frame, 0, price)
    const actual = settle(price).companies[0].sales[0]
    for (const key of ['share', 'units', 'revenue', 'service'] as const) assert.equal(trial[key], actual[key])
  }
  const old = { ...frame, appeal: { ...frame.appeal } }
  delete old.appeal.premiumUntil
  assert.deepEqual(replayPrice(old, 0, 8), replayPrice(frame, 0, 8))
  assert.ok(replayPrice(old, 0, 10).share < sale.share)
  assert.equal(replayPrice(old, 0, 9).share, replayPrice(frame, 0, 11).share)
})
