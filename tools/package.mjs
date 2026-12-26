// Windows x64 便携发行版。使用本机 Electron 缓存，或通过第二个参数指定官方压缩包。
import { createPackage } from '@electron/asar'
import { rcedit } from 'rcedit'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, createReadStream } from 'node:fs'
import { mkdir, readdir, writeFile, readFile, rename, copyFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(project)
if (process.platform !== 'win32') throw Error('请在 Windows 上构建桌面包')
const appVersion = JSON.parse(await readFile('package.json', 'utf8')).version + '.0'
const version = '44.4.3',
  name = '智潮纪元'
const out = path.resolve(process.argv[2] || 'release/NeuralTide')
const exe = path.join(out, name + '.exe')
const cache = path.join(process.env.LOCALAPPDATA, 'electron', 'Cache')
const archive = 'electron-v' + version + '-win32-x64.zip'
const expected = '790a355b684d5c7cc8dc3cdd8c4cca7c4b2d054685427c7554a956879a82e70b'
if (!existsSync('dist/site/app.js')) throw Error('先运行 npm run build')
const licenses = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  'qrcode.react',
  'ws',
  '@fontsource-variable/space-grotesk',
  '@fontsource/ibm-plex-mono',
  '@fontsource/fusion-pixel-12px-proportional-sc',
]
const texts = await Promise.all(
  licenses.map(async (pkg) => {
    const folder = path.join('node_modules', pkg)
    const meta = JSON.parse(await readFile(path.join(folder, 'package.json'), 'utf8'))
    return (
      '----------------------------------------------\n' +
      pkg +
      '  ' +
      meta.version +
      '\n' +
      (await readFile(path.join(folder, 'LICENSE'), 'utf8'))
    )
  })
)
const notices =
  '智潮纪元  ·  第三方组件\nElectron ' +
  version +
  ' 及 Chromium 的许可另见 LICENSE 和 LICENSES.chromium.html。\n\n' +
  texts.join('\n\n')
await mkdir(out, { recursive: true })
if (!existsSync(exe)) {
  if ((await readdir(out)).length) throw Error('请使用空目录')
  const zip =
    process.argv[3] ||
    process.env.NT_ELECTRON_ZIP ||
    (await readdir(cache)).map((k) => path.join(cache, k, archive)).find((s) => existsSync(s))
  if (!zip) throw Error('找不到 ' + archive + '。请设置 NT_ELECTRON_ZIP 或指定完整文件路径。')
  const hash = createHash('sha256')
  for await (const part of createReadStream(zip)) hash.update(part)
  if (hash.digest('hex') !== expected) throw Error('Electron 压缩包与锁定版本不符')
  execFileSync('tar.exe', ['-xf', path.resolve(zip), '--exclude', 'resources/default_app.asar', '-C', out], {
    windowsHide: true,
  })
  const target = path.join(out, 'electron.exe')
  await rcedit(target, {
    'file-version': appVersion,
    'product-version': appVersion,
    icon: path.resolve('dist/site/icon.ico'),
    'version-string': {
      CompanyName: 'Neural Tide',
      FileDescription: name + ' · AI 产业回合策略',
      ProductName: name,
      InternalName: 'NeuralTide',
      OriginalFilename: name + '.exe',
      LegalCopyright: 'Neural Tide',
    },
  })
  await rename(target, exe)
} else if (
  (await readFile(path.join(out, 'version'), 'utf8')).trim().replace(/^v/, '') !== version ||
  !existsSync(path.join(out, 'THIRD_PARTY.txt'))
)
  throw Error('目录已有其他内容，请更换输出路径')
const resources = path.join(out, 'resources')
await mkdir(resources, { recursive: true })
await writeFile(path.join(out, 'THIRD_PARTY.txt'), '\uFEFF' + notices, 'utf8')
for (const doc of ['开局指南与公司对照.html', '开始游戏.txt']) {
  await copyFile(path.join('docs', doc), path.join(out, doc))
}
await createPackage('dist', path.join(resources, 'app.asar.new'))
await rename(path.join(resources, 'app.asar.new'), path.join(resources, 'app.asar'))
console.log('桌面应用已打包', exe)
