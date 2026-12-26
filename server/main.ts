import { join } from 'node:path'
import { serve } from './host'
import { NET_PORT } from '../src/protocol'
const port = Number(process.env.PORT || NET_PORT)
serve({
  port,
  lan: process.argv.includes('--lan'),
  root: join(__dirname, 'site'),
  data: process.env.NT_DATA || join(__dirname, '..', 'saves', 'rooms'),
})
  .then((server) => {
    console.log('智潮纪元 · 对战主机已启动')
    console.log(server.urls.join('\n'))
    console.log('在以上地址进入游戏。关闭窗口或按 Ctrl+C 结束本次服务。')
    process.on('SIGINT', () => {
      void server.close()
    })
  })
  .catch((e) => {
    console.error('启动失败', e.message)
    process.exitCode = 1
  })
