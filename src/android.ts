// 仅 Android 应用在打包的主页面注入此消息通道。普通网页和桌面端继续用浏览器 WebSocket。
type AndroidBridge = {
  postMessage: (text: string) => void
  onmessage: ((event: MessageEvent<string>) => void) | null
}
declare global {
  interface Window {
    neuralTideAndroid?: AndroidBridge
  }
}
export const android = globalThis.window?.neuralTideAndroid

export type GameSocket = {
  readyState: number
  onopen: ((event: Event) => void) | null
  onmessage: ((event: MessageEvent) => void) | null
  onclose: ((event: CloseEvent) => void) | null
  send(text: string): void
  close(): void
}

let nextId = 0
export function gameSocket(address: string): GameSocket {
  if (!android) return new WebSocket(address.replace(/^http/, 'ws') + '/match')
  const id = ++nextId
  const socket: GameSocket = {
    readyState: WebSocket.CONNECTING,
    onopen: null,
    onmessage: null,
    onclose: null,
    send: (text) => android.postMessage(JSON.stringify({ id, type: 'send', text })),
    close() {
      if (socket.readyState >= WebSocket.CLOSING) return
      socket.readyState = WebSocket.CLOSING
      android.postMessage(JSON.stringify({ id, type: 'close' }))
    },
  }
  android.onmessage = ({ data }) => {
    const packet = JSON.parse(data)
    if (packet.id !== id) return
    if (packet.type === 'close') {
      socket.readyState = WebSocket.CLOSED
      android.onmessage = null
      socket.onclose?.(new CloseEvent('close', { code: packet.value }))
    } else if (packet.type === 'open' && socket.readyState === WebSocket.CONNECTING) {
      socket.readyState = WebSocket.OPEN
      socket.onopen?.(new Event('open'))
    } else if (packet.type === 'message' && socket.readyState === WebSocket.OPEN) {
      socket.onmessage?.(new MessageEvent('message', { data: packet.value }))
    }
  }
  android.postMessage(JSON.stringify({ id, type: 'open', address }))
  return socket
}
