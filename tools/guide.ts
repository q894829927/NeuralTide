// 打印和离线阅读用。史实、公司差异与工程数字直接取自游戏数据。
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { buildSync } from 'esbuild'
import { EPISODES } from '../src/game/episodes'
import { FACTIONS, ROUTE_KEYS, ROUTES, SEAT_COUNTS, STANDARD } from '../src/game/catalog'
import { DOSSIERS } from '../src/game/dossiers'
import { ORIGINS } from '../src/game/origins'
import { EARLY_YEARS, HISTORY } from '../src/game/history'
import { goals, projectCost } from '../src/game/economy'
import { newMatch } from '../src/game/engine'

const path = process.argv[2] || 'docs'
mkdirSync(path, { recursive: true })
const harbor = readFileSync('public/art/harbor.png').toString('base64')
const profiles = FACTIONS.map((f, i) => {
  const { theme, facts, lesson, risk, trigger, choices } = DOSSIERS[i]
  return { ...f, theme, facts, lesson, risk, trigger, choices }
})
const all: Record<string, ReturnType<typeof goals>> = {}
for (const seats of SEAT_COUNTS)
  for (const speed of [1, 2, 3] as const) {
    const g = newMatch({ ...STANDARD, speed, seed: 'guide', seats }, [])
    all[seats + '-' + speed] = goals(g)
  }
const references = [
  ...ORIGINS.map((o, i) => [EARLY_YEARS[i], o.title, o.fact, o.source]),
  ...HISTORY.map(([title, fact, url], i) => [i + 2012, title, fact, url]),
]
const options = FACTIONS.map((f, i) => '<option value="' + i + '">' + f.name + '</option>').join('')
const t = readFileSync('docs/guide-template.html', 'utf8')
const pages: Record<string, string> = {
  HARBOR: harbor,
  REF_COUNT: String(references.length),
  WORLD_JS: buildSync({
    entryPoints: ['tools/worlds.ts'],
    bundle: true,
    write: false,
    platform: 'browser',
    format: 'iife',
    minify: true,
    charset: 'utf8',
    target: 'es2022',
  }).outputFiles[0].text.replace(/<\/script/gi, '<\\/script'),
  FIRMS: options,
  PROFILES: JSON.stringify(profiles).replaceAll('<', '\\u003c'),
  TARGETS: JSON.stringify(all),
  SEATS: SEAT_COUNTS.map(
    (n) => '<option ' + (n === 4 ? 'selected' : '') + ' value="' + n + '">' + n + ' 席</option>'
  ).join(''),
  VICTORY: ROUTE_KEYS.map((k) => {
    const r = ROUTES[k]
    return `<tr><th style="color:${r.color}">${r.name}<small>${r.project}</small></th><td id="${k}">${all['4-2'][k]}</td><td>${r.need}</td><td>${projectCost[k]}M</td></tr>`
  }).join(''),
  EPISODES: EPISODES.map((x) => `<li><b>${x.year} · ${FACTIONS[x.roster[0]].name}</b>${x.title}</li>`).join(
    ''
  ),
  TIMELINE: references
    .map(
      ([year, title, summary, url]) =>
        `<article><b>${year}</b><div><a target="_blank" rel="noreferrer" href="${url}">${title} ↗</a><p>${summary}</p></div></article>`
    )
    .join(''),
}
const html = t.replace(/@@(\w+)@@/g, (_, key: string) => {
  if (!(key in pages)) throw Error('未知字段 ' + key)
  return pages[key]
})
writeFileSync(join(path, '开局指南与公司对照.html'), html)
console.log(
  '已生成离线指南',
  profiles.length,
  '家公司，',
  references.length,
  '项史料，',
  Object.keys(all).length,
  '组工程门槛'
)
