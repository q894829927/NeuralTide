import { readFileSync, writeFileSync } from 'node:fs'
import { buildSync } from 'esbuild'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { MILESTONES, ROSTER, mapping, POLICIES, CAMPAIGNS } from '../src/game/chronicle'
import { FACTIONS, SECTORS } from '../src/game/catalog'
import { SERVICES } from '../src/game/programs'
import { paths, TECH } from '../src/game/research'
import { summary, type BatchRow } from '../tests/history'
const dir = process.argv[2] || 'docs'
const read = (name: string) =>
  JSON.parse(readFileSync(join(dir, 'data', name + '.json'), 'utf8')) as BatchRow[]
const reference = read('initial'),
  seeds = read('sample'),
  check = read('holdout')
for (const [list, first] of [
  [reference, 0],
  [seeds, 0],
  [check, 1000],
] as const) {
  assert.equal(list.length, 200)
  list.forEach((x, i) => {
    assert.equal(x.seed, 'history-' + (first + i))
    for (const group of list === reference ? [x.history, x.entry] : [x.history, x.entry, x.strategy]) {
      assert.match(group.milestones, /^[012]+$/)
      assert.equal(group.milestones.length, MILESTONES.length)
    }
    for (const t of [
      x.history.y25,
      x.history.y26,
      x.history.hold!,
      x.auto.y25,
      x.auto.y26,
      x.entry.y25,
      x.entry.y26,
      ...(list === reference ? [] : [x.strategy.y25, x.strategy.y26]),
    ]) {
      for (const col of [
        t.api,
        t.units,
        t.cards,
        t.forks,
        t.peer,
        t.external,
        t.yearly,
        ...(list === reference ? [] : [t.community, t.allForks]),
      ]) {
        assert.equal(col.length, 8)
        assert.ok(col.every((n) => Number.isFinite(n) && n >= 0))
      }
      for (const j of ROSTER.keys()) {
        assert.equal(t.cards[j], t.peer[j] + t.external[j])
        if (list !== reference) assert.equal(t.allForks[j], t.forks[j] + t.community[j])
      }
    }
  })
}
const firstPass = {
  years: [summary(reference.map((x) => x.history.y25)), summary(reference.map((x) => x.history.y26))],
  steps: reference.reduce((n, x) => n + x.history.milestones.replaceAll('0', '').length, 0),
  suppliers: reference.filter((x) => x.history.y26.cards.filter((v) => v > 0).length > 1).length,
}
// 标出世界生成时被替换的研究节点，和经营过程中错过的里程碑分开显示。
const substitutes = Object.fromEntries(
  [...seeds, ...check].map((row) => {
    const { available } = paths(row.seed)
    return [
      row.seed,
      Object.fromEntries(
        MILESTONES.flatMap(({ target }, i) =>
          target.type === 'research' && !available.includes(target.tech)
            ? [[i, TECH[target.tech + '.1'].name]]
            : []
        )
      ),
    ] as const
  })
)
const payload = {
  substitutes,
  sample: seeds,
  holdout: check,
  firstPass,
  firms: ROSTER.map((i) => ({ name: FACTIONS[i].name, color: FACTIONS[i].color })),
  policies: POLICIES,
  steps: MILESTONES.map((m) => ({
    firm: ROSTER.indexOf(m.faction),
    year: m.year,
    half: m.half,
    title: m.name,
    action: mapping(m),
    url: m.url,
  })),
  campaigns: CAMPAIGNS.map((m) => ({
    firm: ROSTER.indexOf(m.faction),
    year: Math.floor(m.when),
    half: +!Number.isInteger(m.when),
    title: m.name,
    action: SECTORS[m.sector].name + ' · ' + SERVICES[m.service].title,
    url: m.url,
  })),
}
export type Report = typeof payload
const view = buildSync({
  entryPoints: ['tools/report-view.tsx'],
  write: false,
  bundle: true,
  charset: 'utf8',
  minify: true,
  format: 'iife',
  target: 'es2022',
  platform: 'browser',
  jsx: 'automatic',
  legalComments: 'inline',
  define: { 'process.env.NODE_ENV': '"production"' },
}).outputFiles[0].text
const html = readFileSync('docs/report-template.html', 'utf8')
  .replace('@@DATA@@', () => JSON.stringify(payload).replaceAll('<', '\\u003c'))
  .replace('@@SCRIPT@@', () => view.replaceAll('</script', '<\\/script'))
assert.doesNotMatch(html, /@@(?:SCRIPT|DATA)@@/)
writeFileSync(join(dir, '2026产业格局对照.html'), html)
console.log('对照报告生成完成', seeds.length, check.length, firstPass)
