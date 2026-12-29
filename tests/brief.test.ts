import { test } from 'node:test'
import assert from 'node:assert/strict'
import { marketStories, position, contribution, reportEvents } from '../src/game/brief'
import { FACTIONS, STANDARD } from '../src/game/catalog'
import { newMatch, resolve } from '../src/game/engine'
import { template, forecast, replayPrice, goals, fastTarget } from '../src/game/economy'
import { firstTurnOf, lengthOf } from '../src/game/history'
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

test('普通简报显示当前门槛并保留邀约，末轮去掉后续提示，读档内容不变', () => {
  const g = match()
  g.turn = firstTurnOf(g, 2030)
  g.companies[0].market = goals(g).market - 0.1
  const orders: Action[][] = [
    [release(g, 0, 0, 'api', 12)],
    [{ kind: 'statement', move: 'friend', to: 0 }],
    [],
  ]
  const active = resolve(g, orders)
  const events = reportEvents(active, active.companies[0])
  const messages = events.lines.map((l) => l.text).join(' ')
  assert.ok(messages.includes(' / ' + fastTarget(active, 'market') + ' 分，还差'))
  assert.match(messages, /下轮可在商务会馆答复/)
  // 赛季最后一轮不能发邀约，工程提前完工的回合仍会收到。
  const c = g.companies[0]
  Object.assign(c, { civic: goals(g).civic, cash: 300, rep: 60, sectorsAudited: [0, 1, 2], votes: 2 })
  c.project.civic = 1
  orders[0].push({ kind: 'project', path: 'civic' })
  const last = copy(resolve(g, orders))
  assert.equal(last.finish?.victory, 'civic')
  assert.ok(last.reports[0].lines.some((line) => line.text.includes('希望与你宣布友好')))
  last.reports[0].lines.push(
    { kind: 'good', text: '甲 × 乙 · 联合研究，下轮起 3 轮，治理 +1.5' },
    { kind: 'good', text: '甲 与 乙 签订了「共享集群」协议，下轮起生效，持续 3 轮，双方各获 1.5 点治理分' },
    { kind: 'info', text: '乙 邀请你联合研究，下轮可答复。' },
    { kind: 'info', text: '乙 为你预留了显卡，每批 20M。下轮到显卡市场下单。' },
    { kind: 'info', text: '乙 为 专家 报价 15M，下轮可同价续约。' },
    { kind: 'info', text: '甲 销量排名第一，该领域下轮需求 +15%，品牌 +6' },
    { kind: 'info', text: '乙 销量排名第一，该领域下轮需求提高 15%。你在该领域的品牌值提高 6 点。' }
  )
  last.reports[0].advantages = ['下轮专属部署需求 4 点', '已预付集群扩建费，下轮交付']
  last.log.push({ turn: last.turn, who: 1, title: '达成和解', text: '甲 与 乙 达成和解，下轮起恢复合作和显卡交易。' })
  const saved = copy(last)
  const facts = reportEvents(last, last.companies[0])
  assert.doesNotMatch(JSON.stringify(facts), /下轮|可再次申请|查看胜利工程|希望与你宣布友好|邀请你|预留了显卡/)
  assert.equal(facts.ownReview, undefined)
  assert.ok(!facts.lines.some((l) => l.text.includes('通过验收')))
  assert.ok(facts.lines.some((l) => l.text.includes('联合研究，治理 +1.5')))
  assert.ok(facts.lines.some((l) => l.text === '甲 与 乙 签订了「共享集群」协议，双方各获 1.5 点治理分'))
  assert.ok(facts.news.some((l) => l.text === '甲 与 乙 达成和解。'))
  assert.ok(facts.lines.some((l) => l.text === '甲 销量排名第一，品牌 +6'))
  assert.ok(facts.lines.some((l) => l.text === '乙 销量排名第一。你在该领域的品牌值提高 6 点。'))
  assert.deepEqual(facts.advantages, ['已预付集群扩建费。'])
  assert.deepEqual(last, saved)
})

test('对手同轮胜出时，末轮摘要保留我方验收依据或失败退款，正文不重复', () => {
  const g = match()
  g.turn = firstTurnOf(g, 2033)
  for (const c of g.companies.slice(0, 2)) {
    Object.assign(c, { civic: goals(g).civic + c.id * 10, cash: 300, rep: 60, sectorsAudited: [0, 1, 2], votes: 2 })
    c.project.civic = 1
  }
  const bid: Action = { kind: 'project', path: 'civic' }
  for (const rep of [38, 56]) {
    g.companies[0].rep = rep
    const last = resolve(g, [[bid], [bid], []])
    assert.deepEqual(last.finish?.shared, [1])
    const { ownReview, lines } = reportEvents(last, last.companies[0])
    assert.match(ownReview!, rep < 45 ? /验收未通过。声誉 38.*退回 28M。$/ : /通过验收。声誉 56/)
    assert.ok(!lines.some((l) => l.text.includes('验收')))
  }
})

test('赛季到期无工程完工时，综合胜利简报不再催促进入市场', () => {
  const g = match()
  g.turn = lengthOf(g) - 1
  const last = resolve(g, [[], [], []])
  assert.equal(last.finish?.victory, 'score')
  assert.doesNotMatch(JSON.stringify(reportEvents(last, last.companies[0])), /前往模型工坊|下轮/)
})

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
