import type { Action, Match, Design, Route } from './game/types'
import type { SessionInfo } from './protocol'
export type Prefs = {
  volume: number
  motion: boolean
  reports: boolean
  coach: boolean
  hints: boolean
  autoEnd: boolean
  expertStudio: boolean
}
export type Lesson = {
  state: 'active' | 'paused' | 'complete'
  goal?: Route
  draft?: Design
  reviewed?: string
  keptPrice?: string
  challenge?: { turn: number; sector: number; share: number }
  watchId?: string
}
export type Practice = { game: Match; orders: Action[]; lesson: Lesson }
export type Save = { game: Match; orders: Action[]; at: number; slot: number }
export const DEFAULT_PREFS: Prefs = {
  volume: 40,
  motion: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  reports: true,
  coach: true,
  hints: true,
  autoEnd: false,
  expertStudio: false,
}
const prefix = 'neural-tide:v1:'
export function load<T>(key: string, otherwise: T): T {
  try {
    const raw = localStorage.getItem(prefix + key)
    return raw ? JSON.parse(raw) : otherwise
  } catch {
    return otherwise
  }
}
export function save(key: string, data: unknown) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
export function checkpoint(game: Match, orders: Action[], slot = 0) {
  return save('save-' + slot, { game, orders, at: Date.now(), slot })
}
export function saves() {
  return Array.from({ length: 6 }, (_, i) => load<Save | null>('save-' + i, null))
}
export function sessions(): SessionInfo[] {
  const saved = load<SessionInfo[] | SessionInfo | null>('rejoin', null)
  if (!saved) return []
  return Array.isArray(saved) ? saved : [saved]
}
export function keepSeats(data: SessionInfo, remove = false) {
  // 每个连接只改动自己的席位，其他房间可在原设备继续。恢复凭据只进入本地存储。
  const remaining = sessions().filter((row) => row.token !== data.token)
  const next = remove ? remaining : [data, ...remaining].slice(0, 10)
  return { next, ok: save('rejoin', next) }
}
export function seed() {
  const b = crypto.getRandomValues(new Uint8Array(8))
  return [...b].map((i) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[i % 32]).join('')
}
export async function copyText(t: string) {
  if (navigator.clipboard)
    try {
      await navigator.clipboard.writeText(t)
      return true
    } catch {
      /* 非安全局域网页使用传统剪贴板。 */
    }
  const field = document.createElement('textarea')
  field.value = t
  field.style.position = 'fixed'
  field.style.opacity = '0'
  document.body.append(field)
  field.select()
  const ok = document.execCommand('copy')
  field.remove()
  return ok
}
declare global {
  interface Window {
    desktop?: { host: () => Promise<string>; fullscreen: () => void; quit: () => void }
  }
}
