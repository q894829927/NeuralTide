import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Action, Match } from '../src/game/types'
import { FACTIONS, STANDARD } from '../src/game/catalog'
import { newMatch, resolve } from '../src/game/engine'
import { firstTurnOf, lengthOf, yearOf } from '../src/game/history'
import { createRound, DECISIONS, decisionFor } from '../src/game/world'
import { GROWTH, MATURE } from '../src/game/board'
import { AP, preview, queue } from '../src/game/plan'
import { dataCenterSaving, effects, forecast, operatingFee } from '../src/game/economy'
import { cardTerms, GPU_RESEARCH, owned } from '../src/game/gpu'
import { botOrders } from '../src/game/bot'

const players = [3, 0].map(faction => ({ faction, name: FACTIONS[faction].name, bot: false }))
const choice = (index: number): Action => ({ kind: 'choice', index })
function meeting(year = 2027) {
  const g = newMatch({ ...STANDARD, seed: 'board-11', seats: 2, speed: 1, golden: true }, players)
  g.turn = firstTurnOf(g, year)
  g.env = createRound(g)
  for (const c of g.companies) c.cash = 600
  return g
}

test('董事会沿用四种节奏的会期，按年代换信，天使投资人不再于 2030 年回访', () => {
  for (const [speed, golden, count] of [[1, false, 21], [2, false, 28], [3, false, 29], [1, true, 22]] as const) {
    const g = newMatch({ ...STANDARD, seed: 'board-11', speed, golden }, players)
    const seen = new Set<number>()
    for (g.turn = 0; g.turn < lengthOf(g); g.turn++) {
      const { decision, ballot } = createRound(g)
      const year = yearOf(g)
      if (speed === 2 && g.turn === 7) assert.equal(decision, 8)
      if (speed === 2 && g.turn === 37) assert.ok(MATURE.includes(DECISIONS[decision]))
      if (decision < 0) continue
      const d = DECISIONS[decision]
      assert.ok(!seen.has(decision))
      seen.add(decision)
      assert.equal(d.options.length, 3)
      assert.ok(d.options.some(o => (o.cash ?? 0) >= 0 && (o.science ?? 0) >= 0))
      if (d.year) {
        assert.equal(d.year, year)
        assert.equal(g.turn, firstTurnOf(g, year))
      } else {
        assert.equal(ballot.length, 0)
        assert.ok(year < 2018 ? decision < 10 : (year < 2027 ? GROWTH : MATURE).includes(d))
      }
    }
    assert.equal(seen.size, count)
  }
})

test('旧档已发的来信和已排的选项仍按旧编号结算', () => {
  const g = meeting()
  const c = g.companies[0]
  g.env.decision = 8
  const sponsor = preview(g, 0, [choice(0)]).me
  assert.deepEqual([sponsor.cash, sponsor.rep], [c.cash + 17, c.rep - 4])
  g.env.decision = 20
  const old = resolve(g, [[choice(0)], []])
  assert.equal(old.reports[0].spend, 12)
  assert.deepEqual(old.companies[0].leased, [{ units: 12, end: g.turn + 3 }])
  assert.equal(old.companies[0].capacityInvestment, undefined)
  g.env.decision = 23
  const judge = preview(g, 0, [choice(0)]).me
  assert.deepEqual([judge.cash, judge.civic, judge.science], [c.cash, c.civic + 5, c.science + 5])
})

test('同一场会议按期初主营业务提供产能选项，三选一免行动，只扣一次，读档后仍有效', () => {
  const g = meeting()
  const before = structuredClone(g)
  const expected = ['foundry', 'dataCenter']
  const next = resolve(g, [[choice(0)], [choice(0)]])
  const saved: Match = JSON.parse(JSON.stringify(next))
  for (const c of g.companies) {
    const p = preview(g, c.id, [choice(0)])
    assert.equal(p.ap, AP)
    assert.equal(p.me.cash, c.cash - 120)
    assert.equal(p.me.capacityInvestment, expected[c.id])
    assert.equal(saved.reports[c.id].spend, 120)
    const notes = saved.reports[c.id].lines.filter(l => l.text.startsWith('董事会 · '))
    assert.equal(notes.length, 1)
    assert.ok(notes[0].text.includes(decisionFor(g, c.id)!.options[0].name))
  }
  const later = resolve(saved, [[], []])
  assert.deepEqual(later.companies.map(c => c.capacityInvestment), expected)
  assert.deepEqual(later.reports.map(r => r.spend), [0, 0])
  assert.deepEqual(g, before)
})

test('参股不倒改库存和研发费，同轮备货享受折扣，改选后按原价重算', () => {
  const g = meeting()
  const c = g.companies[0]
  const base = cardTerms(g, c, 'training', true)
  const supply: Action = { kind: 'supply', use: 'training', quantity: 2, price: base.reference, to: -1, develop: true }
  const orders = queue([supply], choice(0))
  const plan = preview(g, 0, orders)
  assert.equal(plan.error, undefined)
  assert.equal(plan.production!.cost, base.cost - 10)
  assert.equal(plan.me.cash, c.cash - 120 - 2 * (base.cost - 10) - GPU_RESEARCH)
  const swap = preview(g, 0, queue(orders, choice(1)))
  assert.equal(swap.me.capacityInvestment, undefined)
  assert.equal(swap.me.cash, c.cash - 12 - 2 * base.cost - GPU_RESEARCH)
  c.stock = swap.production
  g.env.hardware = 0.75
  const investor = preview(g, 0, [choice(0)]).me
  assert.equal(investor.stock!.cost, base.cost)
  assert.equal(cardTerms(g, investor, 'training').cost, 5)
})

test('共建增加自有算力，仅按调用量计算节省，版本维护和集群开支不变', () => {
  const g = meeting()
  const c = g.companies[1]
  const last = { ...g, turn: g.turn - 1 }
  c.sales = forecast(last, c).sales
  c.sales[0].service = operatingFee(last, c.models[0]) + 12
  assert.equal(dataCenterSaving(g, c), 3)
  const me = preview(g, 1, [choice(0)]).me
  const b = effects(g, c), after = effects(g, me)
  assert.equal(owned(me), owned(c) + 8)
  assert.equal(after.supply, b.supply + 8)
  assert.equal(after.serve, b.serve * 0.75)
  assert.equal(after.upkeep, b.upkeep)
  assert.equal(operatingFee(g, me.models[0]), operatingFee(g, c.models[0]))
})

test('转型供货的华为和仍有供货能力且已售满 10 批的经销商可参股', () => {
  const g = meeting(), c = g.companies[1]
  const offer = () => decisionFor(g, c.id)!.options[0].capacityInvestment
  c.sold = 9
  assert.equal(offer(), 'dataCenter')
  c.sold++
  assert.equal(offer(), 'foundry')
  c.cluster = 0
  c.techs = []
  assert.equal(offer(), 'dataCenter')
  c.faction = 12
  c.sold = 0
  assert.equal(offer(), 'dataCenter')
  c.pivot = 0
  assert.equal(offer(), 'foundry')
})

test('非法、重复或超支不获得产能，没钱也能回应董事会', () => {
  const g = meeting()
  g.companies[0].cash = 0
  assert.throws(() => resolve(g, [[choice(3)], []]), /没有这项事件/)
  assert.throws(() => resolve(g, [[choice(2), choice(2)], []]), /每轮限一次/)
  const p = preview(g, 0, [choice(0)])
  assert.match(p.error!, /还差 120M/)
  assert.equal(p.me.capacityInvestment, undefined)
  assert.equal(preview(g, 0, [choice(2)]).error, undefined)
  g.companies[0].cash = 119.9
  assert.equal(preview(g, 0, [choice(0)]).error, '还差 0.1M')
  g.companies[0].cash = 120
  assert.equal(preview(g, 0, [choice(0)]).me.cash, 0)
})

test('2030 年收购以声誉换科研，2032 年区域服务网提升治理和全领域品牌', () => {
  const g = meeting(2030), c = g.companies[0]
  const deal = preview(g, 0, [choice(0)]).me
  assert.deepEqual([deal.cash, deal.science, deal.rep], [c.cash - 150, c.science + 48, c.rep - 4])
  const h = meeting(2032), d = h.companies[0]
  const network = preview(h, 0, [choice(0)]).me
  assert.deepEqual([network.cash, network.civic], [d.cash - 100, d.civic + 9])
  assert.deepEqual(network.brand, d.brand.map(n => n + 12))
})

test('电脑会按已有销量评估晶圆厂，并为周转和在建工程留钱', () => {
  const g = meeting(), c = g.companies[0]
  const invests = () => botOrders(g, 0, 'market').some(a => a.kind === 'choice' && a.index === 0)
  assert.equal(invests(), false)
  c.sold = 12
  assert.equal(invests(), true)
  c.cash = 130
  assert.equal(invests(), false)
  c.cash = 160
  c.project.market = 1
  assert.equal(invests(), false)
})
