import { useEffect, useRef, useState } from 'react'
import type { Command, RoomSnapshot, ServerMessage, SessionInfo } from './protocol'
import { NET_PORT, mergePresence } from './protocol'
import { keepSeats, sessions } from './storage'
import { turnLabel } from './game/history'
import { android, gameSocket, type GameSocket } from './android'
type Join = Extract<Command, { type: 'enter' | 'create' | 'resume' }>
type Connect = { address: string; packet: Join; host: boolean; name: string }
export type Net = ReturnType<typeof useNetwork>
export const defaultAddress = () => (android || location.protocol === 'file:' ? '' : location.origin)
function parseAddress(value: string) {
  const raw = value.trim().replace(/^(ws|http)s?:\/\//, '')
  if (!raw) throw Error('请输入房主给出的地址')
  const scheme = /^(wss|https):/.test(value) ? 'https:' : 'http:'
  const url = new URL(scheme + '//' + raw)
  if (url.username || url.password) throw Error('无需在地址中填写密码')
  if (!url.port && !value.includes('://')) url.port = String(NET_PORT)
  return url.origin
}
export function useNetwork() {
  const [room, setRoom] = useState<RoomSnapshot | null>(null)
  const [busy, setBusy] = useState(false),
    [status, setStatus] = useState('')
  const [error, setError] = useState(''),
    [recent, setRecent] = useState(sessions)
  const [read, setRead] = useState(0)
  const [deadline, setDeadline] = useState(0)
  const chat = room?.state.chat
  const last = chat?.at(-1)?.seq ?? 0
  const unread = last > read
  const attempt = useRef(0)
  function markRead() {
    setRead(last)
  }
  function remember(data: SessionInfo, remove = false) {
    const { next, ok } = keepSeats(data, remove)
    setRecent(next)
    if (!ok) setError('无法在本机保存重连信息，请检查存储空间。')
  }
  const ref = useRef<GameSocket | null>(null),
    info = useRef<SessionInfo | null>(null)
  const timer = useRef<number>(0),
    retries = useRef(0)
  function reset(clear = false) {
    ++attempt.current
    clearTimeout(timer.current)
    const current = info.current
    if (ref.current) {
      ref.current.onclose = null
      ref.current.close()
      ref.current = null
    }
    setRoom(null)
    setBusy(false)
    setError('')
    setStatus('')
    info.current = null
    retries.current = 0
    setRead(0)
    setDeadline(0)
    if (clear && current) remember(current, true)
  }
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      if (ref.current) {
        ref.current.onclose = null
        ref.current.close()
      }
    },
    []
  )
  async function connect(request: Connect, resuming = false) {
    const active = ++attempt.current
    clearTimeout(timer.current)
    if (ref.current) {
      ref.current.onclose = null
      ref.current.close()
    }
    if (!resuming) {
      info.current = null
      setRoom(null)
      setRead(0)
      retries.current = 0
    }
    setBusy(true)
    setStatus(resuming ? '正在重连…' : '正在连接主机…')
    setError('')
    try {
      const address = request.host && window.desktop ? await window.desktop.host() : parseAddress(request.address)
      if (active !== attempt.current) return
      let joined = false,
        initial = true
      let latest: RoomSnapshot | undefined
      const socket = gameSocket(address)
      ref.current = socket
      const timeout = setTimeout(() => {
        if (ref.current === socket && socket.readyState !== 1) socket.close()
      }, 8500)
      socket.onopen = () => {
        clearTimeout(timeout)
        if (ref.current === socket) socket.send(JSON.stringify(request.packet))
      }
      socket.onmessage = (e) => {
        if (ref.current !== socket) return
        const packet = JSON.parse(e.data) as ServerMessage
        const m = packet.type === 'presence' ? mergePresence(latest!, packet) : packet
        if (m.type === 'token') {
          const data = { address, host: request.host, code: m.code, token: m.token, name: request.name }
          joined = true
          info.current = data
          retries.current = 0
        } else if (m.type === 'room') {
          latest = m
          const current = info.current,
            g = m.state.game
          const progress = g ? (g.finish ? '已完结 · ' : '') + turnLabel(g) : '等待开局'
          const name = m.state.members[m.me].name
          if (current && (initial || current.name !== name || current.progress !== progress)) {
            info.current = { ...current, name, progress }
            remember(info.current)
          }
          if (initial && !resuming) setRead(m.state.chat.at(-1)?.seq ?? 0)
          initial = false
          const duration = m.state.clock?.remaining || 0
          setDeadline(duration ? performance.now() + duration : 0)
          setRoom(m)
          setStatus('')
          setBusy(false)
        } else if (m.type === 'error') {
          setError(m.message)
          setBusy(false)
          if (!joined) {
            setStatus(resuming ? '重连失败，请确认主机已恢复房间' : '')
            socket.onclose = null
            socket.close()
          }
        } else if (m.type === 'left') reset(true)
      }
      socket.onclose = (e) => {
        if (ref.current !== socket) return
        clearTimeout(timeout)
        setBusy(false)
        if (android && e.code === 1008) {
          setStatus('')
          setError('请填写电脑房主的局域网 IP 地址或邀请链接。')
          return
        }
        if (e.code === 4001) {
          setStatus('已在其他窗口重连')
          return
        }
        const data = info.current
        if (data && retries.current < 6) {
          retries.current++
          setStatus('与主机连接中断，正在重连 ' + retries.current + '/6')
          timer.current = window.setTimeout(() => void resume(data, true), Math.min(5000, retries.current * 950))
        } else if (data) setStatus('主机暂时离线，请手动重连')
        else {
          setError('未能连接房间。请核对主机地址、端口与网络。')
          setStatus('')
        }
      }
    } catch (e) {
      if (active !== attempt.current) return
      setBusy(false)
      setStatus(resuming ? '无法连接主机，请手动重连' : '')
      setError(e instanceof Error ? e.message : '连接失败')
    }
  }
  function resume(data: SessionInfo | null = info.current || recent[0] || null, retry = false) {
    if (!retry) retries.current = 0
    if (data)
      return connect({ ...data, packet: { type: 'resume', code: data.code, token: data.token } }, retry || !!room)
  }
  function send(a: Command) {
    if (ref.current?.readyState === 1) {
      setError('')
      ref.current.send(JSON.stringify(a))
      return true
    }
    setError('连接已断开')
    return false
  }
  function leave() {
    if (!send({ type: 'leave' })) reset()
  }
  return {
    room,
    deadline,
    busy,
    status,
    error,
    setError,
    recent,
    connect,
    resume,
    reset,
    send,
    leave,
    unread,
    markRead,
  }
}
