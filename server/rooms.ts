import type { WebSocket } from 'ws'
import { randomBytes, randomInt } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Action, Config, Match } from '../src/game/types'
import type { ChatLine, Command, Member, ServerMessage } from '../src/protocol'
import { TIME_OPTIONS } from '../src/protocol'
import { resolve, newMatch } from '../src/game/engine'
import { botOrders } from '../src/game/bot'
import { preview } from '../src/game/plan'
import { FACTIONS, SCENARIOS, SEAT_COUNTS } from '../src/game/catalog'
import { safeName } from '../src/game/math'

type Seat = {
  name: string
  faction: number
  ready: boolean
  auto: boolean
  key: string
  socket?: WebSocket
  plan?: Action[]
}
type Room = {
  code: string
  config: Config
  seats: Seat[]
  game?: Match
  chat: ChatLine[]
  host: number
  active: number
  deadline?: number
  late?: number[]
}
type Client = { room: Room; seat: Seat; lastGame?: Match }
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const id = () => Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('')
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message)
}
function config(raw: Config) {
  check(
    raw &&
      [1, 2, 3].includes(raw.speed) &&
      (raw.golden === undefined ||
        raw.golden === false ||
        (raw.golden === true && raw.speed === 1 && !raw.origins)) &&
      ['easy', 'normal', 'hard'].includes(raw.difficulty) &&
      typeof raw.scenario === 'string' &&
      Object.hasOwn(SCENARIOS, raw.scenario) &&
      SEAT_COUNTS.includes(raw.seats),
    '房间设置有误'
  )
  check(raw.grace === undefined || TIME_OPTIONS.includes(raw.grace), '计时设置有误')
  const seed = (typeof raw.seed === 'string' && safeName(raw.seed, 24)) || id()
  return {
    seed,
    ...(raw.origins === true ? { origins: true } : {}),
    ...(raw.golden === true ? { golden: true } : {}),
    ...(raw.grace ? { grace: raw.grace } : {}),
    speed: raw.speed,
    scenario: raw.scenario,
    seats: raw.seats,
    difficulty: raw.difficulty,
  }
}
function profile(room: Room, name: string, faction: number, self?: Seat) {
  check(typeof name === 'string' && safeName(name), '请填写公司名')
  name = safeName(name)
  check(Number.isInteger(faction) && FACTIONS[faction], '请选择公司原型')
  check(!room.seats.some((x) => x !== self && x.faction === faction), '该原型已被选择')
  check(!room.seats.some((x) => x !== self && x.name === name), '公司名已被占用')
  return { name, faction }
}
function send(socket: WebSocket | undefined, message: ServerMessage) {
  if (socket?.readyState === 1) socket.send(JSON.stringify(message))
}
export class Rooms {
  public rooms = new Map<string, Room>()
  clients = new Map<WebSocket, Client>()
  constructor(
    readonly dir: string | undefined,
    readonly urls: string[]
  ) {
    if (dir) mkdirSync(dir, { recursive: true })
  }
  private save(room: Room) {
    if (!this.dir || !room.game) return
    const path = join(this.dir, room.code + '.json')
    writeFileSync(
      path + '.tmp',
      JSON.stringify({ ...room, seats: room.seats.map(({ socket, ...rest }) => rest) })
    )
    renameSync(path + '.tmp', path)
  }
  private lookup(code: string, hydrate = false) {
    check(typeof code === 'string' && /^[A-Z2-9]{6}$/.test(code), '房间码应为 6 位')
    if (hydrate && this.dir && !this.rooms.has(code)) {
      const file = join(this.dir, code + '.json')
      if (existsSync(file)) {
        const room: Room = JSON.parse(readFileSync(file, 'utf8'))
        check(room.game?.version === 1 && room.code === code, '联机存档版本不兼容')
        room.deadline = undefined
        // 更新后的规则若使某席计划失效，退回该席重新规划，其他席的密封计划不变。
        const game = room.game!
        room.seats.forEach((seat, id) => {
          if (seat.plan && preview(game, id, seat.plan).error) seat.plan = undefined
        })
        this.rooms.set(code, room)
      }
    }
    const room = this.rooms.get(code)
    check(room, '房间不存在，请检查地址和房间码')
    return room
  }
  private broadcast(r: Room, save = true) {
    r.active = Date.now()
    // 真人首次提交才开始计时。全部撤回或所有人离线时停止，避免房间无人却自行推进。
    const timed = r.game && !r.game.finish && r.config.grace
    if (!timed || !r.seats.some((s) => s.socket) || !r.seats.some((s) => s.plan && !s.auto))
      r.deadline = undefined
    else r.deadline ??= r.active + timed * 1000
    const clock =
      r.config.grace && r.game
        ? { remaining: r.deadline ? Math.max(0, r.deadline - r.active) : 0, late: r.late || [] }
        : undefined
    if (save)
      try {
        this.save(r)
      } catch (err) {
        console.error('联机存档无法写入', err)
        for (const s of r.seats)
          send(s.socket, { type: 'error', message: '主机存档写入失败，本局仍在内存中运行' })
      }
    const members = r.seats.map(({ name, faction, auto, ready, socket }, id): Member => ({
      id,
      name,
      faction,
      auto,
      ready,
      online: !!socket,
    }))
    const submitted = members.filter((m) => r.seats[m.id].plan !== undefined || m.auto).map((m) => m.id)
    const { code, config, host, game, chat } = r
    r.seats.forEach((seat, me) => {
      const socket = seat.socket
      if (!socket) return
      const client = this.clients.get(socket)!
      if (game && client.lastGame === game) {
        send(socket, {
          type: 'presence',
          code,
          state: { host, members, submitted, chat, clock },
          mine: seat.plan,
        })
      } else {
        send(socket, {
          type: 'room',
          state: { code, config, host, members, submitted, game, chat, clock, urls: this.urls },
          me,
          mine: seat.plan,
        })
        client.lastGame = game
      }
    })
  }
  private link(socket: WebSocket, room: Room, seat: Seat) {
    if (seat.socket) {
      this.clients.delete(seat.socket)
      seat.socket.close(4001, 'session replaced')
    }
    seat.socket = socket
    if (!room.seats[room.host]?.socket) room.host = room.seats.indexOf(seat)
    this.clients.set(socket, { room, seat })
    send(socket, { type: 'token', token: seat.key, code: room.code })
    this.broadcast(room)
  }
  tick(now = Date.now()) {
    for (const r of this.rooms.values()) {
      if (!r.deadline || now < r.deadline) continue
      this.advance(r, true)
      this.broadcast(r)
    }
  }
  private advance(r: Room, expired = false) {
    const g = r.game
    if (!g || g.finish || r.seats.every((s) => s.auto) || (!expired && r.seats.some((s) => !s.auto && !s.plan)))
      return
    // 未提交的真人计划从不离开其客户端。机器人只读取上轮已经公开的世界。
    const orders = g.companies.map((c) => r.seats[c.id]?.plan ?? botOrders(g, c.id))
    r.game = resolve(g, orders)
    r.deadline = undefined
    if (r.config.grace) r.late = r.seats.flatMap((s, i) => (s.auto || s.plan ? [] : [i]))
    for (const s of r.seats) s.plan = undefined
  }
  disconnect(socket: WebSocket, leave = false) {
    const link = this.clients.get(socket)
    if (!link) return
    this.clients.delete(socket)
    const { room: r, seat } = link
    seat.socket = undefined
    if (leave && !r.game) {
      const host = r.seats[r.host]
      r.seats.splice(r.seats.indexOf(seat), 1)
      r.host = r.seats.indexOf(host)
    } else if (leave && r.game) {
      seat.auto = true
      this.advance(r)
    } else if (!r.game) seat.ready = false
    if (!r.seats[r.host]?.socket) {
      const next = r.seats.findIndex((s) => s.socket)
      if (next >= 0) r.host = next
    }
    if (!r.seats.length) this.rooms.delete(r.code)
    else this.broadcast(r)
  }
  receive(socket: WebSocket, data: string) {
    try {
      const a = JSON.parse(data) as Command
      check(a && typeof a.type === 'string', '消息不完整')
      if (a.type === 'ping') {
        send(socket, { type: 'pong' })
        return
      }
      const link = this.clients.get(socket)
      if (a.type === 'resume' || a.type === 'enter' || a.type === 'create') {
        check(!link, '已加入其他房间')
        if (a.type === 'resume') {
          const room = this.lookup(a.code, true)
          const seat = room.seats.find((s) => s.key === a.token)
          check(seat, '此设备没有该席位的恢复凭据')
          this.link(socket, room, seat)
          return
        }
        let r: Room
        if (a.type === 'create') {
          for (const [key, v] of this.rooms)
            if (!v.seats.some((s) => s.socket) && Date.now() - v.active > 86400000) this.rooms.delete(key)
          check(this.rooms.size < 96, '主机房间已满')
          let code = id()
          while (this.rooms.has(code) || (this.dir && existsSync(join(this.dir, code + '.json')))) code = id()
          r = { code, config: config(a.config), seats: [], chat: [], host: 0, active: Date.now() }
        } else r = this.lookup(a.code)
        check(!r.game, '对局已经开始，请使用断线重连')
        check(r.seats.length < r.config.seats, '房间已满')
        const alt = r.seats.find((s) => s.faction === a.faction)
          ? FACTIONS.findIndex((_, i) => !r.seats.some((s) => s.faction === i))
          : a.faction
        const name =
          typeof a.name === 'string' &&
          r.seats.some((s) => s.name === a.name) &&
          a.name === FACTIONS[a.faction]?.name
            ? FACTIONS[alt].name
            : a.name
        const seat: Seat = {
          ...profile(r, name, alt),
          auto: false,
          ready: !r.seats.length,
          key: randomBytes(22).toString('hex'),
        }
        r.seats.push(seat)
        this.rooms.set(r.code, r)
        this.link(socket, r, seat)
        return
      }
      check(link, '尚未加入房间')
      const { room: r, seat: s } = link
      if (r.deadline && Date.now() >= r.deadline) this.tick()
      const host = r.seats[r.host] === s
      switch (a.type) {
        case 'set':
          check(!r.game, '比赛已经开始')
          Object.assign(s, profile(r, a.name, a.faction, s), { ready: host || !!a.ready })
          break
        case 'start':
          check(host && !r.game, '仅房主可开始新对局')
          check(r.seats.length >= 2, '还需一位玩家，单人请回主菜单开局')
          check(
            r.seats.every((x) => x === s || (x.socket && x.ready)),
            '尚有玩家未准备'
          )
          r.game = newMatch(
            r.config,
            r.seats.map((m) => ({ name: m.name, faction: m.faction, bot: false }))
          )
          break
        case 'delegate': {
          const other = r.seats[a.id]
          check(
            Number.isInteger(a.id) && other && (s === other || (host && !other.socket)),
            '只能为自己启用电脑代管，房主也可为离线玩家启用代管'
          )
          if (!r.game) {
            check(host && !other.socket, '仅能移出已离线玩家')
            r.seats.splice(a.id, 1)
            r.host = r.seats.indexOf(s)
            break
          }
          check(!r.game.finish, '比赛已经结束')
          other.auto = !!a.enabled
          if (r.seats.every((z) => z.auto)) {
            other.auto = false
            throw Error('至少留一位手动玩家')
          }
          if (other.auto) other.plan = undefined
          this.advance(r)
          break
        }
        case 'submit':
        case 'withdraw': {
          check(r.game && !r.game.finish && a.turn === r.game.turn, '轮次已变更，请刷新计划')
          check(!s.auto, '请先取消代管')
          if (a.type === 'withdraw') {
            s.plan = undefined
            break
          }
          check(!s.plan, '已提交，修改前请先撤回')
          if (r.game.turn < 0) check(Array.isArray(a.orders) && a.orders.length === 1, '请先选择一项研究计划')
          const p = preview(r.game, r.seats.indexOf(s), a.orders)
          check(!p.error, p.error || '无效计划')
          s.plan = a.orders
          this.advance(r)
          break
        }
        case 'chat':
          check(typeof a.text === 'string' && safeName(a.text, 120), '消息为空')
          r.chat.push({
            name: s.name,
            text: safeName(a.text, 120),
            turn: r.game?.turn ?? -1,
            seq: (r.chat.at(-1)?.seq ?? r.chat.length) + 1,
          })
          if (r.chat.length > 50) r.chat.shift()
          break
        case 'leave':
          this.disconnect(socket, true)
          send(socket, { type: 'left' })
          return
        default:
          throw Error('未知操作')
      }
      this.broadcast(r)
    } catch (error) {
      const message =
        error instanceof Error && !(error instanceof SyntaxError || error instanceof TypeError)
          ? error.message
          : '消息格式错误'
      send(socket, { type: 'error', message: message.slice(0, 120) })
    }
  }
}
