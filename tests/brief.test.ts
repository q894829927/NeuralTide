import { test } from 'node:test'
import assert from 'node:assert/strict'
import { marketStories, position, contribution } from '../src/game/brief'
import { FACTIONS, STANDARD } from '../src/game/catalog'
import { newMatch, resolve } from '../src/game/engine'
import { template, forecast, replayPrice } from '../src/game/economy'
import { preview } from '../src/game/plan'
import type { Action, Match, License } from '../src/game/types'

const match = () =>
  newMatch(
    { ...STANDARD, seats: 3, seed: 'RECAP' },
    [0, 2, 1].map((faction) => ({ name: FACTIONS[faction].name, faction, bot: false }))
  )
function release(g: Match, owner: number, sector: number, license: License, price: number): Action {
  return { kind: 'launch', design: { ...template(g, g.companies[owner], sector, 0, 0, license), price } }
}
const copy = (g: Match): Match => JSON.parse(JSON.stringify(g))

test('提交预估只用已公开的对手，三家公司同轮报价回放与实际成交逐档一致', () => {
  let g = match()
  for (const license of ['api', 'open', 'private'] as const) {
    const orders = [release(g, 0, 1, license, 12)]
    const pred = forecast(g, preview(g, 0, orders).me)
    const settle = (price: number) =>
      resolve(g, [
        [release(g, 0, 1, license, price)],
        [release(g, 1, 1, 'open', 8)],
        [release(g, 2, 1, 'api', 9)],
      ])
    const actual = settle(12)
    const saved = copy(actual)
    const me = saved.companies[0]
    const [story] = marketStories(saved, me)
    assert.equal(story.expected, pred.sales[0].share)
    assert.equal(saved.reports[0].estimate?.profit, pred.profit)
    assert.equal(story.launched, true)
    assert.equal(story.prior?.[1], g.companies[0].sales[0]?.share)
    assert.ok(story.sale.replay)
    for (let price = 3; price <= 28; price++) {
      const trial = replayPrice(story.sale.replay, 0, price)
      const result = settle(price)
      const sale = result.companies[0].sales[0]
      assert.equal(trial.share, sale.share)
      assert.equal(trial.units, sale.units)
      assert.equal(trial.revenue, sale.revenue)
      assert.equal(trial.service, sale.service)
      assert.equal(contribution(trial), result.companies[0].history.at(-1)!.sectors[1]![2])
      assert.deepEqual(
        trial.board,
        result.companies.map((x) => ({ owner: x.id, share: x.sales[0].share }))
      )
    }
    assert.deepEqual(saved, copy(actual))
    g = actual
  }
})

test('多款新品、跨轮易主、手动改价和重新读档均按成交版本复盘', () => {
  const g = match()
  const first = resolve(g, [
    [release(g, 0, 0, 'api', 15), release(g, 0, 1, 'api', 23)],
    [release(g, 1, 1, 'open', 6)],
    [],
  ])
  const stories = marketStories(first, first.companies[0])
  assert.equal(stories.length, 2)
  assert.ok(stories.every((s) => s.launched && s.sale.replay))
  assert.equal(stories.find((x) => x.sale.sector === 0)?.rival, undefined)
  assert.deepEqual(marketStories(first, first.companies[2]), [])
  const second = resolve(first, [[{ kind: 'price', sector: 1, value: 3 }], [], []])
  const [story] = marketStories(second, second.companies[0])
  assert.equal(story.launched, false)
  assert.equal(story.sale.sector, 1)
  assert.equal(story.tookLead, true)
  assert.equal(story.rank, 1)
  assert.equal(story.prior?.[0], 23)
  assert.equal(marketStories(second, second.companies[1])[0].lostLead, true)
  assert.equal(stories.find((s) => s.sale.sector === 1)?.model.price, 23)
  const old = copy(second)
  delete old.reports[0].estimate
  for (const sale of old.companies[0].sales) delete sale.replay
  const [legacy] = marketStories(old, old.companies[0])
  assert.equal(legacy.expected, undefined)
  assert.equal(legacy.rank, 1)
  assert.ok(resolve(old, [[], [], []]).companies[0].sales.every((s) => s.replay))
  assert.deepEqual(
    position(
      [
        { owner: 0, share: 20 },
        { owner: 1, share: 20 },
      ],
      20
    ),
    { rank: 1, tied: true }
  )
})
