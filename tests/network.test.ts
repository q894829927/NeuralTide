import { test } from 'node:test'
import assert from 'node:assert/strict'
import { WebSocket } from 'ws'
import { mkdtempSync, rmSync, realpathSync, lstatSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { serve } from '../server/host'
import type { Command, RoomSnapshot, ServerMessage } from '../src/protocol'
import { STANDARD, FACTIONS } from '../src/game/catalog'
import { mergePresence } from '../src/protocol'
import { lengthOf } from '../src/game/history'
import { botOrders } from '../src/game/bot'
import { template } from '../src/game/economy'
import { communityJobs, apiAdoptions } from '../src/game/programs'
import type { Action } from '../src/game/types'

async function client(url: string) {
  const socket = new WebSocket(url.replace('http', 'ws') + '/match')
  const pending: ServerMessage[] = []
  let latest: RoomSnapshot | undefined
  let closed = 0
  socket.on('close', (code) => {
    closed = code
  })
  const stats = { complete: 0, patches: 0, initialBytes: 0, deltaBytes: 0 }
  socket.on('message', (m) => {
    const msg = JSON.parse(m.toString()) as ServerMessage
    if (msg.type === 'presence') {
      stats.patches++
      stats.deltaBytes += Buffer.byteLength(m.toString())
      latest = mergePresence(latest!, msg)
      pending.push(latest)
    } else {
      if (msg.type === 'room') {
        latest = msg
        if (msg.state.game) {
          stats.complete++
          stats.initialBytes += Buffer.byteLength(m.toString())
        }
      }
      pending.push(msg)
    }
  })
  await new Promise<void>((ok, fail) => {
    socket.once('open', ok)
    socket.once('error', fail)
  })
  async function next<T extends ServerMessage['type']>(
    type: T,
    predicate: (s: Extract<ServerMessage, { type: T }>) => boolean = () => true
  ) {
    const start = Date.now()
    while (Date.now() - start < 4000) {
      const i = pending.findIndex((s) => s.type === type && predicate(s as Extract<ServerMessage, { type: T }>))
      if (i >= 0) return pending.splice(0, i + 1)[i] as Extract<ServerMessage, { type: T }>
      if (closed) throw Error('连接已关闭，状态 ' + closed)
      await new Promise((ok) => setTimeout(ok, 6))
    }
    throw Error('未收到 ' + type + ' ' + pending.map((x) => (x.type === 'error' ? x.message : x.type)))
  }
  return {
    stats,
    send: (a: Command) => socket.send(JSON.stringify(a)),
    next,
    socket,
    room: (p?: (x: RoomSnapshot) => boolean) => next('room', p),
  }
}
for(const golden of [false,true])test((golden?'黄金时代':'快速局')+' · 两台客户端、秘密提交、断线重连、主机重启、代管与终局', async () => {
  const root = resolve('dist/site'),
    tmp = realpathSync(process.env.NT_TESTS || process.cwd())
  const data = mkdtempSync(join(tmp, 'net-test-'))
  let h = await serve({ root, port: 0, data })
  try {
    const one = await client(h.url),
      two = await client(h.url)
    one.send({
      type: 'create',
      name: '北方',
      config: { ...STANDARD, seed: 'net-loop', speed: 1, seats: 3, golden },
      faction: 0,
    })
    const t1 = await one.next('token')
    const code = t1.code
    two.send({ type: 'enter', name: '南方', faction: 0, code })
    const t2 = await two.next('token')
    assert.notEqual(t1.token, t2.token)
    const lobby = await two.room()
    assert.equal(lobby.me, 1)
    assert.equal(lobby.state.members[1].faction, 1)
    assert.equal(JSON.stringify(lobby).includes(t1.token), false)
    one.send({ type: 'start' })
    assert.match((await one.next('error')).message, /未准备/)
    two.send({ type: 'set', name: '南方', ready: true, faction: 1 })
    await one.room((s) => !!s.state.members[1]?.ready)
    one.send({ type: 'start' })
    const a = await one.room((s) => !!s.state.game),
      b = await two.room((s) => !!s.state.game)
    assert.deepEqual(a.state.game, b.state.game)
    one.send({ type: 'submit', turn: 0, orders: [{ kind: 'expand' }, { kind: 'expand' }] })
    assert.match((await one.next('error')).message, /一次/)
    one.send({ type: 'submit', turn: 0, orders: [{ kind: 'expand' }] })
    const hidden = await two.room((s) => s.state.submitted.length === 1)
    assert.equal(hidden.mine, undefined)
    assert.equal(hidden.state.game!.companies[0].cluster, golden ? 2 : 0)
    one.send({ type: 'withdraw', turn: 0 })
    await two.room((s) => !s.state.submitted.length)
    two.send({ type: 'chat', text: '一起研究？' })
    assert.equal((await one.room((s) => !!s.state.chat.length)).state.chat[0].text, '一起研究？')
    two.send({
      type: 'submit',
      turn: 0,
      orders: golden
        ? [{ kind: 'pricing', sector: b.state.game!.companies[1].models[0].sector, policy: 'premium' }]
        : [{ kind: 'research', tech: '0.0' }],
    })
    await one.room((s) => s.state.submitted.includes(1))
    two.socket.close()
    await one.room((s) => !s.state.members[1].online)
    one.send({ type: 'submit', turn: 0, orders: [] })
    await one.room((s) => s.state.game?.turn === 1)
    one.send({ type: 'submit', turn: 0, orders: [] })
    assert.match((await one.next('error')).message, /回合已结束，操作未生效/)
    const tx = await client(h.url)
    tx.send({ type: 'resume', code, token: 'bad' })
    await tx.next('error')
    tx.send({ type: 'resume', code, token: t2.token })
    const restored = await tx.room()
    if (golden) {
      assert.equal(restored.state.game?.companies[1].models[0].pricing, 'premium')
      assert.equal(restored.state.game?.companies[1].techs.length, 10)
    } else assert.deepEqual(restored.state.game?.companies[1].techs, ['0.0'])
    tx.socket.close()
    await one.room((s) => s.state.game?.turn === 1 && !s.state.members[1].online)
    one.send({ type: 'delegate', id: 1, enabled: true })
    await one.room((s) => s.state.members[1].auto)
    one.send({ type: 'submit', turn: 1, orders: [] })
    const previous = (await one.room((s) => s.state.game?.turn === 2)).state.game!
    one.socket.close()
    await h.close()
    // 同一旧房间里有一份合法计划、一份不再有效的计划。恢复时按席位重新核验。
    const file = join(data, code + '.json')
    const disk = JSON.parse(readFileSync(file, 'utf8'))
    disk.seats[0].plan = [{ kind: 'consult' }]
    disk.seats[1].plan = [{ kind: 'project', path: 'market' }]
    disk.seats[1].auto = false
    writeFileSync(file, JSON.stringify(disk))
    h = await serve({ root, port: 0, data })
    const c = await client(h.url),
      d = await client(h.url)
    c.send({ type: 'resume', code, token: t1.token })
    d.send({ type: 'resume', code, token: t2.token })
    const reload = await c.room((s) => s.state.members[1].online)
    let game = reload.state.game!
    assert.deepEqual(game, previous)
    assert.deepEqual(reload.mine, [{ kind: 'consult' }])
    assert.deepEqual(reload.state.submitted, [0])
    const peer = await d.room()
    assert.equal(peer.mine, undefined)
    assert.deepEqual(peer.state.submitted, [0])
    c.send({ type: 'withdraw', turn: game.turn })
    await d.room((s) => !s.state.submitted.length)
    while (!game.finish) {
      const t = game.turn
      c.send({ type: 'submit', turn: t, orders: botOrders(game, 0) })
      d.send({ type: 'submit', turn: t, orders: botOrders(game, 1) })
      const done = (s: RoomSnapshot) => s.state.game!.turn > t || !!s.state.game?.finish
      const [r1, r2] = await Promise.all([c.room(done), d.room(done)])
      game = r1.state.game!
      assert.deepEqual(game, r2.state.game)
      assert.ok(game.turn < lengthOf(game))
    }
    assert.ok(game.finish.winner >= 0)
    c.socket.close()
    d.socket.close()
  } finally {
    await h.close()
    if (
      !lstatSync(data).isSymbolicLink() &&
      dirname(realpathSync(data)) === tmp &&
      data.startsWith(join(tmp, 'net-test-'))
    )
      rmSync(data, { recursive: true })
  }
})
test('黄金时代两席同轮转型后定向供货，主机拒绝经销商研发，双方收到同一批昇腾卡', async () => {
  const host = await serve({root:resolve('dist/site'),port:0})
  try {
    const hw = await client(host.url), buyer = await client(host.url)
    hw.send({ type:'create', name:'甲', faction:12,
      config:{ ...STANDARD, seed:'atlas-room', speed:1, seats:2, golden:true } })
    const {code} = await hw.next('token')
    buyer.send({type:'enter', code, name:'乙', faction:13})
    await buyer.next('token')
    buyer.send({type:'set', name:'乙', faction:13, ready:true})
    await hw.room(s=>!!s.state.members[1]?.ready)
    hw.send({type:'start'})
    await buyer.room(s=>!!s.state.game)
    const shipment = {kind:'supply',use:'training',brand:'ascend',design:'industry',price:25,quantity:1,to:1} as const
    buyer.send({type:'submit',turn:0,orders:[{...shipment,to:0}]})
    assert.match((await buyer.next('error')).message,/华为/)
    hw.send({type:'submit',turn:0,orders:[{kind:'pivot',index:0},shipment]})
    buyer.send({type:'submit',turn:0,orders:[]})
    const listed = (await buyer.room(s=>s.state.game?.turn===1)).state.game!
    assert.equal(listed.companies[0].stock?.design,'industry')
    hw.send({type:'submit',turn:1,orders:[]})
    buyer.send({type:'submit',turn:1,orders:[{kind:'buyCard',vendor:0,slot:0}]})
    const sold = (await hw.room(s=>s.state.game?.turn===2)).state.game!
    assert.deepEqual((await buyer.room(s=>s.state.game?.turn===2)).state.game,sold)
    assert.equal(sold.companies[1].cards?.[0].brand,'ascend')
    assert.equal(sold.companies[1].cards?.[0].design,'industry')
    assert.equal(sold.companies[0].sold,1)
    hw.socket.close()
    buyer.socket.close()
  } finally {
    await host.close()
  }
})
test('苹果端云协同与 Hugging Face 高级托管由主机按席位和最近两轮实际衍生校验', async () => {
  const host = await serve({ root: resolve('dist/site'), port: 0 })
  try {
    const apple = await client(host.url), hub = await client(host.url)
    apple.send({ type: 'create', name: '甲', faction: 19, config: { ...STANDARD, seed: 'pivots-room', seats: 2 } })
    const { code } = await apple.next('token')
    hub.send({ type: 'enter', code, name: '乙', faction: 15 })
    await hub.next('token')
    hub.send({ type: 'set', name: '乙', faction: 15, ready: true })
    await apple.room(s => !!s.state.members[1]?.ready)
    apple.send({ type: 'start' })
    let g = (await hub.room(s => !!s.state.game)).state.game!
    const advance = async (phone: Action[], repository: Action[]) => {
      const turn = g.turn
      apple.send({ type: 'submit', turn, orders: phone })
      hub.send({ type: 'submit', turn, orders: repository })
      g = (await apple.room(s => s.state.game?.turn === turn + 1)).state.game!
      assert.deepEqual((await hub.room(s => s.state.game?.turn === turn + 1)).state.game, g)
    }
    const [a, h] = g.companies
    await advance([
      { kind: 'launch', design: template(g, a, 0, 0, 0, 'api') },
      { kind: 'launch', design: { ...template(g, a, 4, 2, 0, 'api'), data: [0, 0, 0, 8] } },
      { kind: 'audit', sector: 4 },
    ], [
      { kind: 'launch', design: template(g, h, 3, 0, 0, 'open') },
      { kind: 'meetup' }, { kind: 'pivot', index: 1 },
    ])
    const endpoint: Action = { kind: 'program', service: 'support', sector: 3, endpoint: true }
    const connect: Action = { kind: 'privateCloud', sector: 0 }
    hub.send({ type: 'submit', turn: g.turn, orders: [endpoint] })
    assert.match((await hub.next('error')).message, /过去两轮/)
    hub.send({ type: 'submit', turn: g.turn, orders: [connect] })
    assert.match((await hub.next('error')).message, /私密云计算/)
    const base = g.companies[1].opened[0].id
    await advance([
      { kind: 'pivot', index: 1 }, connect,
      { kind: 'launch', design: { ...template(g, g.companies[0], 2, 0, 0, 'api'), base } },
    ], [])
    assert.equal(g.companies[0].privateCloud, 0)
    assert.equal(g.companies[1].forks, 1)
    assert.deepEqual(g.companies[1].endpointOffers, [base])
    assert.equal(g.companies[1].meetupCredit, true)
    await advance([], [])
    assert.deepEqual(g.companies[1].endpointOffers, [base])
    await advance([], [endpoint, { kind: 'meetup' }])
    const hosted = g.companies[1].models.find(m => m.sector === endpoint.sector)!
    const income = (hosted.price * 0.82).toLocaleString('zh-CN')
    assert.ok(g.reports[1].advantages?.some(line => line.includes('预留 2 点算力　收入 ¥' + income + '/次')))
    assert.ok(g.reports[1].lines.some(line => line.text.includes('企业办公「高级托管」本轮维护费为 2M')))
    const invite: Action = { kind: 'propose', to: 1, deal: 'research' }
    const accept: Action = { kind: 'accept', from: 0 }
    await advance([invite], [])
    await advance([], [accept])
    await advance([], [])
    apple.send({ type: 'submit', turn: g.turn, orders: [{ ...invite, bonus: 6 }] })
    assert.match((await apple.next('error')).message, /续约/)
    await advance([invite], [])
    assert.equal(g.pacts[0].end - g.turn, 1)
    await advance([], [accept])
    assert.equal(g.pacts.length, 1)
    assert.equal(g.pacts[0].end - g.turn, 3)
    assert.deepEqual(g.companies.map(c => c.deals), [1, 1])
    // 两端收到同一次接入。固定种子的项目与对手的开源办公模型分属不同领域。
    const job = communityJobs(g)[0]
    assert.notEqual(job.sector, 3)
    const design = template(g, g.companies[0], job.sector, 0, 0, 'api')
    await advance([{ kind: 'launch', design }, { kind: 'meetup' }], [])
    assert.equal(apiAdoptions(g.companies[0]), 1)
    assert.equal(g.community?.at(-1)?.api, true)
    assert.equal(g.companies[0].openCount, 0)
    apple.send({ type: 'submit', turn: g.turn, orders: [{ kind: 'meetup' }] })
    assert.match((await apple.next('error')).message, /筹备/)
    apple.socket.close()
    hub.socket.close()
  } finally {
    await host.close()
  }
})
test('八个独立席位完成科研序章和整局对战，拒绝第九人，轮内只传房间变更', async () => {
  const host = await serve({ root: resolve('dist/site'), port: 0 })
  const players: Awaited<ReturnType<typeof client>>[] = []
  try {
    for (let i = 0; i < 9; i++) players.push(await client(host.url))
    const party = players.slice(0, 8),
      extra = players[8]
    const config = { ...STANDARD, seed: 'Eight-players', origins: true, speed: 2 as const, seats: 8 }
    extra.send({ type: 'create', config: { ...config, seats: 9 }, name: '测试', faction: 2 })
    assert.match((await extra.next('error')).message, /设置/)
    const names = [0, 1, 2, 3, 4, 5, 28, 29].map((faction) => ({ name: FACTIONS[faction].name, faction }))
    party[0].send({ type: 'create', ...names[0], config })
    const token = await party[0].next('token'),
      code = token.code
    const credentials = [token.token]
    for (let i = 1; i < 8; i++) {
      party[i].send({ type: 'enter', code, ...names[i] })
      credentials.push((await party[i].next('token')).token)
      party[i].send({ type: 'set', ...names[i], ready: true })
    }
    const lobby = await party[0].room(
      (r) => r.state.members.length === 8 && r.state.members.every((m) => m.ready)
    )
    assert.deepEqual(
      lobby.state.members.map((m) => m.name),
      names.map((m) => m.name)
    )
    assert.equal(new Set(credentials).size, 8)
    extra.send({ type: 'enter', name: '第九席', faction: 12, code })
    assert.match((await extra.next('error')).message, /已满/)
    party[0].send({ type: 'start' })
    const screens = await Promise.all(party.map((p) => p.room((x) => !!x.state.game)))
    let g = screens[0].state.game!,
      turns = 0
    assert.equal(g.turn, -6)
    assert.ok(g.companies.every((c) => !c.bot))
    screens.forEach((m, i) => assert.equal(m.me, i))
    party[7].send({ type: 'submit', orders: [], turn: g.turn })
    assert.match((await party[7].next('error')).message, /研究计划/)
    while (!g.finish) {
      // 主机限制每个连接每秒 25 条命令，测试程序也遵守相同限制。
      await new Promise((done) => setTimeout(done, 55))
      const t = g.turn,
        plans = party.map((_, i) => botOrders(g, i))
      const commit = (i: number) => party[i].send({ type: 'submit', orders: plans[i], turn: t })
      for (let i = 0; i < 7; i++) commit(i)
      if (t === -6 || t === 1) {
        const hidden = await party[7].room((s) => s.state.submitted.length === 7)
        assert.equal(hidden.mine, undefined)
        assert.deepEqual(hidden.state.game, g)
        assert.equal(
          credentials.some((secret) => JSON.stringify(hidden).includes(secret)),
          false
        )
        const copy = await party[6].room((s) => s.state.submitted.length === 7)
        assert.deepEqual(copy.mine, plans[6])
        party[6].send({ type: 'withdraw', turn: t })
        await party[7].room((s) => s.state.submitted.length === 6 && !s.state.submitted.includes(6))
        commit(6)
      }
      commit(7)
      const next = await Promise.all(
        party.map((p) => p.room((s) => s.state.game!.turn > t || !!s.state.game?.finish))
      )
      turns++
      g = next[0].state.game!
      const snapshot = JSON.stringify(g)
      for (const [i, m] of next.entries()) {
        assert.equal(m.me, i)
        assert.equal(m.state.submitted.length, 0)
        assert.equal(JSON.stringify(m.state.game), snapshot)
      }
      assert.ok(turns <= 54)
    }
    const { complete, patches, initialBytes, deltaBytes } = party[7].stats
    assert.equal(complete, 1 + turns)
    assert.ok(patches >= 7 * turns - 1)
    assert.ok(deltaBytes < initialBytes)
    console.log(
      '八端同步',
      turns,
      '轮，完整快照',
      complete,
      '次，增量',
      patches,
      '次，单端总字节',
      initialBytes + deltaBytes,
      '胜利方式',
      g.finish.victory
    )
  } finally {
    for (const p of players) p.socket.close()
    await host.close()
  }
})
test('限时房从首份真人提交开始，撤销清空计时，超时只代行一轮', async () => {
  const h = await serve({ root: resolve('dist/site'), port: 0 })
  try {
    const one = await client(h.url),
      two = await client(h.url)
    const config = { ...STANDARD, seed: 'grace', origins: true, seats: 2 }
    one.send({ type: 'create', name: '房主', faction: 0, config: { ...config, grace: 3 } })
    assert.match((await one.next('error')).message, /计时/)
    one.send({ type: 'create', name: '房主', faction: 0, config: { ...config, grace: 60 } })
    const { code } = await one.next('token')
    two.send({ type: 'enter', code, name: '伙伴', faction: 1 })
    await two.next('token')
    two.send({ type: 'set', name: '伙伴', faction: 1, ready: true })
    await one.room((s) => !!s.state.members[1]?.ready)
    one.send({ type: 'start' })
    const start = await two.room((s) => !!s.state.game)
    assert.equal(start.state.clock?.remaining, 0)
    h.rooms.tick(Date.now() + 90000)
    const turn = start.state.game!.turn
    const chosen: Command = { type: 'submit', turn, orders: [{ kind: 'origin', index: 1 }] }
    one.send(chosen)
    const timed = await two.room((s) => !!s.state.clock?.remaining)
    assert.equal(timed.state.game!.turn, turn)
    assert.equal(timed.mine, undefined)
    assert.ok(timed.state.clock!.remaining <= 60000)
    one.send({ type: 'withdraw', turn })
    await two.room((s) => s.state.clock?.remaining === 0)
    h.rooms.tick(Date.now() + 90000)
    one.send(chosen)
    await two.room((s) => !!s.state.clock?.remaining)
    h.rooms.tick(Date.now() + 90000)
    const after = await two.room((s) => s.state.game?.turn === turn + 1)
    assert.deepEqual(after.state.clock, { remaining: 0, late: [1] })
    assert.equal(after.state.game!.origins!.records[0].picks[0], 1)
    assert.ok(!after.state.members[1].auto)
    // 无真人提交时，即使主机随后很久无人操作也不能再次结算。
    h.rooms.tick(Date.now() + 900000)
    two.send({ ...chosen, turn: turn + 1 })
    one.send({ ...chosen, turn: turn + 1 })
    const back = await two.room((s) => s.state.game?.turn === turn + 2)
    assert.deepEqual(back.state.clock, { remaining: 0, late: [] })
    assert.equal(back.state.game!.origins!.records[1].picks[1], 1)
  } finally {
    await h.close()
  }
})
