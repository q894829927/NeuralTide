import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startEpisode } from '../src/game/scenarioStart'
import { EPISODES, stars, WINDOW } from '../src/game/episodes'
import type { Action, Route, Match, License, Design } from '../src/game/types'
import { template, effects, openBases } from '../src/game/economy'
import { idleCompute } from '../src/game/cloud'
import { slotId } from '../src/game/research'
import { preview, queue, tenderScore } from '../src/game/plan'
import { botOrders } from '../src/game/bot'
import { pactBetween } from '../src/game/relations'
import { resolve } from '../src/game/engine'
import { yearOf } from '../src/game/history'

// 每一关都从正式开局运行。优先做本关相关的决策，剩余行动交给经营 AI 补足。
// 只采用合法计划，和真人一样不能看其他公司的未提交动作。
function play(g: Match) {
  const { id, elapsed: t } = g.episode!
  const routes: Route[] = ['tech', 'eco', 'market', 'market', 'civic', 'eco', 'market', 'market']
  const ai = botOrders(g, 0, routes[id])
  const c = g.companies[0]
  let orders: Action[] = []
  function tryActions(...actions: Action[]) {
    for (const action of actions) {
      const next = queue(orders, action)
      if (!preview(g, 0, next).error) orders = next
    }
  }
  function launch(sector: number, size: number, mode: License, extras: Partial<Design> = {}): Action {
    const p = preview(g, 0, orders)
    return { kind: 'launch', design: { ...template(g, p.me, sector, size, p.used, mode), ...extras } }
  }
  const promote = (sector: number): Action => ({ kind: 'promote', sector })
  const base = (stat: number) => openBases(g, c).sort((a, b) => b.stat[stat] - a.stat[stat])[0].id
  const study = (slot: string): Action => ({
    kind: 'research',
    tech: g.available.find((k) => slotId(k) === slot)!,
  })
  function host(rate: 60 | 75 | 90 = 60) {
    const p = preview(g, 0, orders)
    tryActions({ kind: 'host', units: idleCompute(p.me, p.used, effects(g, p.me).supply), rate })
  }
  const follow = (...kinds: Action['kind'][]) => tryActions(...ai.filter((a) => kinds.includes(a.kind)))
  switch (id) {
    case 1: {
      if (!t) tryActions({ kind: 'choice', index: 0 }, { kind: 'retire', sector: 0 }, promote(3))
      if (c.cluster < 3) tryActions({ kind: 'expand' })
      host()
      if (t === 4) tryActions(promote(3))
      break
    }
    case 2: {
      follow('choice', 'vote')
      // 挑战只算新签。让原约到期，答复新伙伴，避免向等待答复的对象重复发邀请。
      for (const o of g.offers)
        if (o.to === 0 && !pactBetween(g, 0, o.from)) tryActions({ kind: 'accept', from: o.from })
      if (t < 5 && g.episode!.progress[0] < 2)
        for (const { id: to } of g.companies.slice(1)) {
          if (g.offers.some(o => o.from === 0 && o.to === to)) continue
          tryActions({ kind: 'propose', to, deal: 'channel', bonus: 12 })
          if (orders.some(o => o.kind === 'propose')) break
        }
      if (t < 2) tryActions(launch(4 - t, 3, 'private'))
      const current = preview(g, 0, orders).me
      const offers = g.env.tenders
        .map((o) => ({ o, q: tenderScore(g, current, o, 30) }))
        .filter(({ q }) => !q.reason)
        .sort((a, b) => b.q.value - a.q.value)
      if (offers.length) tryActions({ kind: 'tender', id: offers[0].o.id, discount: 30 })
      follow('research', 'audit')
      break
    }
    case 3:
      if (t === 0) tryActions(
        launch(1, 2, 'api', { price: 4 }), promote(1), { kind: 'program', sector: 1, service: 'free' }
      )
      if (t === 1) tryActions(launch(2, 0, 'api'))
      if (t === 1 && c.cash < 45) tryActions({ kind: 'finance' })
      if (t === 2 || (t > 2 && g.episode!.progress[1] < 3)) {
        tryActions({ kind: 'consult' })
        tryActions(launch(4, 0, 'api', { method: 'basic' }))
      }
      if (t < 4) tryActions({ kind: 'consult' })
      if (t === 3) tryActions(promote(1))
      if (t < 3)
        tryActions(...ai.filter((a) => a.kind === 'choice' || a.kind === 'accept' || a.kind === 'propose'))
      break
    case 4: {
      follow('choice', 'vote', 'accept', 'propose')
      // 先用小模型积累认证，保留后 2 轮的行动发布高可信旗舰。
      if (!t) tryActions({ kind: 'finance' }, study('1.0'), study('1.1'))
      if (t === 1 || t === 2) {
        if (t === 1) tryActions({ kind: 'study' }, study('1.2'))
        else tryActions(study('4.4'), { kind: 'audit', sector: 0 })
        tryActions(launch(t - 1, 0, 'private'))
      }
      if (t === 3) tryActions(study('4.5'), { kind: 'audit', sector: 1 }, { kind: 'study' })
      if (t === 4 || t === 5) {
        if (!c.techs.some((id) => slotId(id) === '4.5')) tryActions(study('4.5'))
        tryActions(launch(t - 2, 3, 'private', { arch: 'trust', method: 'align', data: [0, 0, 0, 8] }), {
          kind: 'audit',
          sector: t - 2,
        })
        if (!orders.some((o) => o.kind === 'audit')) tryActions({ kind: 'audit', sector: 1 })
        if (!c.techs.some((k) => slotId(k) === '4.6')) tryActions(study('4.6'))
      }
      break
    }
    case 5:
      follow('choice', 'vote')
      if (c.nextMeet <= g.turn) tryActions({ kind: 'meetup' })
      if (c.cash < 30) tryActions({ kind: 'consult' })
      // 覆盖三类项目，微型模型也能参与设备门槛最低的社区任务。
      if (t >= 1 && t <= 4) tryActions(launch([2, 2, 0, 1, 4][t], 0, 'open', { price: 5 }))
      break
    case 6:
      if (t === 0) {
        // 先用咨询费补足双旗舰的启动资金，第二轮再扩建挂牌。
        tryActions({ kind: 'choice', index: 0 }, { kind: 'retire', sector: 2 }, { kind: 'consult' })
        tryActions(launch(0, 3, 'private', { base: base(0), price: 10 }))
        tryActions(launch(4, 3, 'private', { base: base(2), arch: 'moe', method: 'lite', price: 14 }))
      }
      if (t === 1) {
        tryActions(
          { kind: 'choice', index: 2 },
          { kind: 'retire', sector: 1 },
          { kind: 'price', sector: 0, value: 13 },
          { kind: 'price', sector: 4, value: 13 },
          { kind: 'expand' }
        )
        // 先按 75% 挂牌，再用余下的行动推广刚发布的工业旗舰。
        host(75)
        tryActions(promote(0))
      }
      if (t === 2) tryActions({kind:'audit',sector:4}, launch(3, 0, 'private'))
      if (t === 3) tryActions(launch(1, 1, 'api'))
      break
    case 7:
      // 先把推理新品交给企业客户，靠推广和认证冲份额，达标后再提价。
      if (!t) tryActions(
        { kind: 'choice', index: 1 },
        launch(4, 2, 'api', { price: 4, method: 'cot' }),
        { kind: 'program', sector: 4, service: 'priority' }
      )
      if (t === 1) tryActions({ kind: 'policy', value: 'service' }, promote(4))
      if (t === 2) tryActions({ kind: 'audit', sector: 4 })
      if (t === 3 && g.episode!.progress[1] >= 32) tryActions({ kind: 'price', sector: 4, value: 14 })
      if (t >= 1 && t <= 3) tryActions({ kind: 'retire', sector: [2, 3, 1][t - 1] })
      tryActions({ kind: 'consult' })
      host()
      break
  }
  if (id === 0 || id === 5) tryActions(...ai)
  return resolve(
    g,
    g.companies.map((c) => (c.id === 0 ? orders : botOrders(g, c.id)))
  )
}

test('历史挑战均可在 6 轮内三星通关，继续游戏不会重算成绩', () => {
  for (const [id, s] of EPISODES.entries()) {
    const initial = startEpisode(id)
    assert.equal(yearOf(initial), s.year)
    assert.deepEqual(
      initial.companies.map((c) => c.faction),
      s.roster
    )
    assert.ok(s.fact[2].startsWith('https://'))
    let g = initial
    for (let t = 0; t < WINDOW; t++) {
      const last = stars(g.episode!)
      g = play(g)
      assert.equal(g.episode?.elapsed, t + 1)
      assert.ok(stars(g.episode!) >= last)
      assert.equal(g.finish, undefined)
    }
    assert.equal(stars(g.episode!), 3, s.title + ' 进度 ' + g.episode?.progress.join('/'))
    assert.equal(initial.episode?.elapsed, 0)
    assert.deepEqual(play(g).episode, g.episode)
    console.log(s.title, g.episode?.progress)
  }
})
test('历史前史和同一组动作可重演，星级独立于主线的胜负', () => {
  const a = startEpisode(0),
    b = startEpisode(0)
  assert.deepEqual(a, b)
  let w = a
  for (let i = 0; i < WINDOW; i++)
    w = resolve(
      w,
      w.companies.map(() => [])
    )
  assert.ok(stars(w.episode!) < 3)
  assert.equal(w.finish, undefined)
  assert.equal(w.companies[0].history.length, w.turn)
})
