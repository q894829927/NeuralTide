import type { Action, Config, Match } from './game/types'
export const NET_PORT = 17862
export const TIME_OPTIONS = [0, 60, 120, 180, 300]
export type TurnClock = { remaining: number; late: number[] }
export type Member = { name: string; faction: number; ready: boolean; online: boolean; auto: boolean; id: number }
export type ChatLine = { name: string; text: string; turn: number; seq: number }
export type RoomState = {
  code: string
  config: Config
  host: number
  members: Member[]
  game?: Match
  submitted: number[]
  chat: ChatLine[]
  urls: string[]
  clock?: TurnClock
}
export type RoomSnapshot = { type: 'room'; state: RoomState; me: number; mine?: Action[] }
// 同一回合只同步房间成员、公开的就绪状态、聊天与接收者自己的提交。
// WebSocket 保序。新连接和每轮结算都先发一份完整的世界。
export type Presence = {
  type: 'presence'
  code: string
  state: Pick<RoomState, 'host' | 'members' | 'submitted' | 'chat' | 'clock'>
  mine?: Action[]
}
export function mergePresence(previous: RoomSnapshot, packet: Presence): RoomSnapshot {
  if (!previous.state.game || previous.state.code !== packet.code) throw new Error('房间状态不同步，请重新连接')
  return { ...previous, state: { ...previous.state, ...packet.state }, mine: packet.mine }
}
export type Command =
  | { type: 'create'; config: Config; name: string; faction: number }
  | { type: 'enter'; code: string; name: string; faction: number }
  | { type: 'resume'; code: string; token: string }
  | { type: 'set'; ready: boolean; name: string; faction: number }
  | { type: 'start' | 'leave' | 'ping' }
  | { type: 'submit'; turn: number; orders: Action[] }
  | { type: 'withdraw'; turn: number }
  | { type: 'chat'; text: string }
  | { type: 'delegate'; id: number; enabled: boolean }
export type ServerMessage =
  | { type: 'token'; token: string; code: string }
  | { type: 'error'; message: string }
  | { type: 'left' | 'pong' }
  | RoomSnapshot
  | Presence
export type SessionInfo = {
  code: string
  token: string
  address: string
  host: boolean
  name: string
  progress?: string
}
