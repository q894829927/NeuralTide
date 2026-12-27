// 打印和离线阅读用。史实、公司差异与工程数字直接取自游戏数据。
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { buildSync } from 'esbuild'
import { EPISODES } from '../src/game/episodes'
import { FACTIONS, ROUTE_KEYS, ROUTES, SEAT_COUNTS, STANDARD } from '../src/game/catalog'
import { DOSSIERS } from '../src/game/dossiers'
import { ORIGINS } from '../src/game/origins'
import { EARLY_YEARS, HISTORY } from '../src/game/history'
import { COMPUTE_GRID, fastTarget, goals, projectCost, projectFee } from '../src/game/economy'
import { reviewText } from '../src/game/review'
import { version } from '../package.json'
import { newMatch } from '../src/game/engine'

const path = process.argv[2] || 'docs'
mkdirSync(path, { recursive: true })
const harbor = readFileSync('public/art/harbor.png').toString('base64')
const profiles = FACTIONS.map((f, i) => {
  const { theme, facts, lesson, risk, trigger, choices } = DOSSIERS[i]
  return { ...f, theme, facts, lesson, risk, trigger, choices }
})
const all: Record<string, Record<string, number | string>> = {}
const opening = newMatch({ ...STANDARD, seats: 4, seed: 'guide' }, [])
for (const seats of SEAT_COUNTS)
  for (const mode of [1, 2, 3, 4] as const) {
    const g = newMatch(
      { ...STANDARD, speed: mode === 4 ? 1 : mode, golden: mode === 4, seed: 'guide', seats },
      []
    )
    const data: Record<string, number | string> = goals(g)
    for (const k of ROUTE_KEYS) {
      data[k + '-early'] = fastTarget(g, k)
      data[k + '-review'] = reviewText(g, k)
    }
    all[seats + '-' + mode] = data
  }
const references = [
  ...ORIGINS.map((o, i) => [EARLY_YEARS[i], o.title, o.fact, o.source]),
  ...HISTORY.map(([title, fact, url], i) => [i + 2012, title, fact, url]),
]
const options = FACTIONS.map((f, i) => '<option value="' + i + '">' + f.name + '</option>').join('')
const t = readFileSync('docs/guide-template.html', 'utf8')
const pages: Record<string, string> = {
  VERSION: version,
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
    const data = all['4-2']
    return `<tr>
      <th scope="row" style="color:${r.color}">${r.name}<small>${r.project}</small>${k === 'market' ? `<small>英伟达 · ${COMPUTE_GRID.name}</small>` : ''}</th>
      <td data-label="路线分">常规 <b id="${k}">${data[k]}</b><small>提前 <b id="${k}-early">${data[k + '-early']}</b></small></td>
      <td data-label="前置成就">${r.need}</td>
      <td data-label="每期费用">${projectCost[k]}M<small>提前立项 ${projectFee(opening, opening.companies[0], k)}M</small></td>
      <td data-label="二期验收" id="${k}-review">${data[k + '-review']}</td>
    </tr>`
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
