import { build } from 'esbuild'
import { mkdir, copyFile, cp, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import pngToIco from 'png-to-ico'
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const site = 'dist/site'
await mkdir(site, { recursive: true })
await cp('public', site, { recursive: true })
const pixels = await sharp('public/logo.svg').resize(256, 256).png().toBuffer()
await writeFile(site + '/icon.ico', await pngToIco(pixels))
const config = {
  bundle: true,
  logLevel: 'warning',
  minify: !process.env.NT_DEV,
  legalComments: 'eof',
  charset: 'utf8',
}
const server = {
  ...config,
  external: ['utf-8-validate', 'bufferutil'],
  platform: 'node',
  target: 'node22',
  format: 'cjs',
}
await Promise.all([
  build({
    ...config,
    entryPoints: ['src/main.tsx'],
    outfile: site + '/app.js',
    platform: 'browser',
    target: 'es2022',
    jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"' },
    loader: { '.woff2': 'file', '.woff': 'file' },
    assetNames: 'fonts/[name]-[hash]',
    external: ['./art/*', './logo.svg'],
  }),
  build({ ...server, entryPoints: ['server/main.ts'], outfile: 'dist/server.cjs' }),
  build({ ...server, entryPoints: ['server/host.ts'], outfile: 'dist/host.cjs' }),
  copyFile('desktop/main.cjs', 'dist/main.cjs'),
  copyFile('desktop/preload.cjs', 'dist/preload.cjs'),
  writeFile(
    'dist/package.json',
    JSON.stringify({ name: 'neural-tide', productName: '智潮纪元', version, main: 'main.cjs' })
  ),
])
console.log('智潮纪元 · 游戏和对战主机构建完成')
