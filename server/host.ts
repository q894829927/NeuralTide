import { createServer } from 'node:http'
import { readFile } from 'node:fs'
import { join, extname } from 'node:path'
import { networkInterfaces } from 'node:os'
import { WebSocketServer } from 'ws'
import { Rooms } from './rooms'
import { NET_PORT } from '../src/protocol'

type HostConfig = { root: string; data?: string; port?: number; lan?: boolean }
const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
}
function localAddresses() {
  const interfaces = Object.values(networkInterfaces())
    .flatMap((n) => n || [])
    .filter((n) => !n.internal && n.family === 'IPv4')
    .map((n) => n.address)
  return interfaces.sort((a, b) => Number(!a.startsWith('192.168')) - Number(!b.startsWith('192.168')))
}
export async function serve({ root, data, port = NET_PORT, lan = false }: HostConfig) {
  const http = createServer((req, res) => {
    const url = (req.url || '').split('?')[0],
      file = url === '/' ? 'index.html' : url.slice(1)
    const type = mime[extname(file)]
    if (
      !type ||
      !/^([a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(file) ||
      (req.method !== 'GET' && req.method !== 'HEAD')
    ) {
      res.writeHead(404)
      res.end()
      return
    }
    readFile(join(root, file), (err, body) => {
      if (err) {
        res.writeHead(404)
        res.end()
        return
      }
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Length': body.length,
        'Cache-Control': file.endsWith('.html') || type.startsWith('text') ? 'no-cache' : 'public, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
      })
      res.end(req.method === 'HEAD' ? undefined : body)
    })
  })
  const wss = new WebSocketServer({ noServer: true, maxPayload: 24000, perMessageDeflate: false })
  const urls: string[] = [],
    rooms = new Rooms(data, urls)
  http.on('upgrade', (request, socket, head) => {
    const origin = request.headers.origin
    if (
      request.url !== '/match' ||
      (origin &&
        origin !== 'null' &&
        origin !== 'file://' &&
        origin !== 'http://' + request.headers.host &&
        origin !== 'https://' + request.headers.host)
    ) {
      socket.destroy()
      return
    }
    wss.handleUpgrade(request, socket, head, (ws) => wss.emit('connection', ws, request))
  })
  const alive = new Set<import('ws').WebSocket>()
  wss.on('connection', (socket) => {
    alive.add(socket)
    let time = 0,
      count = 0
    socket.on('pong', () => alive.add(socket))
    socket.on('message', (buf, binary) => {
      if (binary) {
        socket.close(1003)
        return
      }
      if (Date.now() - time >= 1000) {
        count = 0
        time = Date.now()
      }
      if (++count > 25) {
        socket.close(1008)
        return
      }
      rooms.receive(socket, buf.toString())
    })
    socket.on('close', () => {
      alive.delete(socket)
      rooms.disconnect(socket)
    })
    socket.on('error', () => socket.terminate())
  })
  await new Promise<void>((ok, fail) => {
    http.once('error', fail)
    http.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
      http.off('error', fail)
      ok()
    })
  })
  const address = http.address()
  if (!address || typeof address === 'string') throw Error('主机端口不可用')
  const url = 'http://127.0.0.1:' + address.port
  urls.push(...(lan ? localAddresses().map((ip) => 'http://' + ip + ':' + address.port) : []), url)
  const timer = setInterval(() => {
    for (const s of wss.clients) {
      if (!alive.has(s)) {
        s.terminate()
        continue
      }
      alive.delete(s)
      s.ping()
    }
  }, 18000)
  timer.unref()
  const clock = setInterval(() => rooms.tick(), 500)
  clock.unref()
  return {
    url,
    urls,
    rooms,
    port: address.port,
    close: () =>
      new Promise<void>((ok) => {
        clearInterval(timer)
        clearInterval(clock)
        for (const s of wss.clients) s.terminate()
        wss.close(() => {
          http.closeAllConnections()
          http.close(() => ok())
        })
      }),
  }
}
