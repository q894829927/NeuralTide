// 本地维护手册从正式规则取值。只替换明确标出的区域，正文和历史报告由维护者保留。
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { posix as path } from 'node:path'
import { version } from '../package.json'
import { BRANCHES, FACTIONS, LICENSE, PACTS, ROUTES, ROUTE_KEYS, SCENARIOS, SEAT_COUNTS, SECTORS, STANDARD, STATS } from '../src/game/catalog'
import { DOSSIERS } from '../src/game/dossiers'
import { AP, LEASE, MAX_ORDERS, TENURE } from '../src/game/plan'
import { EARLY_YEARS, END_YEAR, lengthOf } from '../src/game/history'
import { EPISODES, WINDOW } from '../src/game/episodes'
import { newMatch } from '../src/game/engine'
import { COMPUTE_GRID, fastTarget, goals, projectCost, projectFee } from '../src/game/economy'
import { reviewText } from '../src/game/review'
import { CENTERS, CENTER_PRICE, CENTER_UPKEEP } from '../src/game/products'
import { CLOUD_RATES } from '../src/game/cloud'
import { CITY_YEARS } from '../src/game/cities'
import { FRIEND_LIMIT, FRIEND_TURNS } from '../src/game/relations'
import { TRIALS } from '../src/game/future'
import { TECH, slotId } from '../src/game/research'
import { NET_PORT, TIME_OPTIONS } from '../src/protocol'
import { TERMS, term, type Term } from '../src/text/terms'

const check = process.argv.includes('--check')
const terms: [string, Term][] = Object.entries(TERMS)
const read = (file: string) => readFileSync(file, 'utf8')
function table(headers: string[], rows: (string | number)[][]) {
  return [headers, headers.map(() => '---'), ...rows]
    .map(row => '| ' + row.map(x => String(x).replaceAll('|', '\\|').replace(/\r?\n/g, ' ')).join(' | ') + ' |')
    .join('\n')
}

const g = newMatch({ ...STANDARD, seed: 'guide' }, [])
const count = (speed: number, golden = false) => lengthOf({ config: { speed, golden } })
const blocks: Record<string, string> = {
  '术语表': table(['ID', '标准中文', '预留英文', '单位', '释义', '禁用旧称'],
    terms.map(([id, t]) => [id, t.zh, t.en, t.unit ?? '—', t.tip, t.forbidden?.join('、') ?? '—'])),
  项目总览: `源码包版本 **${version}**，对局数据格式 **${g.version}**。${FACTIONS.length} 家公司原型，${SEAT_COUNTS[0]}–${SEAT_COUNTS.at(-1)} 席，支持单人对电脑和局域网联机。每轮 ${AP} 点常规行动。`,
  '游戏设计/核心玩法': [
    `经营局截至 ${END_YEAR} 年。快速、标准、长局分别为 ${[1, 2, 3].map(n => count(n)).join('、')} 轮。可选科研序章另有 ${EARLY_YEARS.length} 轮。黄金时代共 ${count(1, true)} 轮。每轮 ${AP} 点行动，计划上限 ${MAX_ORDERS} 条。`,
    table(['剧本', '开局差异'], Object.values(SCENARIOS).map(s => [s.name, s.desc])),
  ].join('\n\n'),
  '游戏设计/开局与历史': [
    `每关统计 ${WINDOW} 轮。下表列出挑战的复现条件。`,
    table(['挑战', '年份', '接手公司', '剧本', '种子'], EPISODES.map(e =>
      [e.title, e.year, FACTIONS[e.roster[0]].name, SCENARIOS[e.scenario].name, e.seed])),
  ].join('\n\n'),
  '游戏设计/公司与特长': table(['编号', '公司', '特长说明', '转型条件', '路线 0 / 1'], FACTIONS.map((f, i) => {
    const d = DOSSIERS[i]
    return [i, f.name, f.bonus, d.trigger, d.choices.map(c => c.name).join(' / ')]
  })),
  '游戏设计/科技与研究': [
    `分支为${BRANCHES.join('、')}。节点库共 ${Object.keys(TECH).length} 项，每局 ${g.available.length} 个槽位，其中 ${g.available.filter(k => k !== slotId(k)).length} 个采用备选，另标记 ${g.insights.length} 个热点。`,
    table(['AGI 试验', '成绩口径', '基础线（局内另有修正）'], TRIALS.map(t => [t.name, t.formula, t.base])),
  ].join('\n\n'),
  '游戏设计/市场与经济': [
    table(['领域', '参考价', '客户关注点', '权重（' + STATS.join(' / ') + '）'],
      SECTORS.map(s => [s.name, s.price, s.info, s.weights.join(' / ')])),
    table(['许可', '一般规则'], Object.values(LICENSE).map(l => [l.name, l.note])),
  ].join('\n\n'),
  '游戏设计/资源与人才': [
    `中心基础建设费 ${CENTER_PRICE}M，常规维护费每轮 ${CENTER_UPKEEP}M。专家常规合约 ${TENURE} 轮，竞拍算力租期 ${LEASE} 轮，分部租期 ${CITY_YEARS} 年。云算力挂牌档位为${term('spotPrice')}的 ${CLOUD_RATES.join('%、')}%。`,
    table(['中心', '效果'], Object.values(CENTERS).map(c => [c.name, c.note])),
  ].join('\n\n'),
  '游戏设计/外交与合作': [
    `每家公司最多同时与 ${FRIEND_LIMIT} 家友好，友好期 ${FRIEND_TURNS} 轮。`,
    table(['合作', '协议效果'], Object.values(PACTS).map(p => [p.name, p.desc])),
  ].join('\n\n'),
  '游戏设计/胜利条件': [
    `标准节奏样局，${g.config.seats} 席。`,
    table(['路线与工程', '常规分 / 提前分', '每期 / 提前一期', '成就', '二期验收'], ROUTE_KEYS.map(k => [
      ROUTES[k].name + ' · ' + ROUTES[k].project + (k === 'market' ? `（英伟达为${COMPUTE_GRID.name}）` : ''),
      goals(g)[k] + ' / ' + fastTarget(g, k),
      projectCost[k] + ' / ' + projectFee(g, g.companies[0], k), ROUTES[k].need, reviewText(g, k),
    ])),
  ].join('\n\n'),
  '技术规范/联机同步': `默认端口 ${NET_PORT}，可选倒计时为 ${TIME_OPTIONS.join('、')} 秒，0 表示关闭。`,
}

// 全部标记检查通过再写入，避免后面的专题格式错误导致只同步一半。
const updates = new Map<string, string>()
for (const [page, content] of Object.entries(blocks)) {
  const file = 'docs/' + page + '.md'
  const original = read(file)
  const start = '<!-- sync -->', end = '<!-- /sync -->'
  const before = original.indexOf(start), after = original.indexOf(end)
  if (before < 0 || after <= before || original.lastIndexOf(start) !== before || original.lastIndexOf(end) !== after)
    throw Error(file + ' 必须有且仅有一对有序的同步标记')
  const eol = original.includes('\r\n') ? '\r\n' : '\n'
  const block = ['', '', content, '', ''].join('\n').replaceAll('\n', eol)
  const next = original.slice(0, before + start.length) + block + original.slice(after)
  if (original !== next) updates.set(file, next)
}

if (check && updates.size) {
  console.error('源码数据已变，请运行 npm run docs:sync 更新以下页面\n' + [...updates.keys()].join('\n'))
  process.exitCode = 1
} else {
  for (const [file, next] of updates) {
    writeFileSync(file, next)
    console.log(file)
  }
  console.log(`源码数据核对 ${Object.keys(blocks).length} 页，更新 ${updates.size} 页。`)
}

if (check) checkManual()
else console.log('修改游戏后请同步相关专题正文和当前进度，再运行 npm run docs:check。')

function checkTerms() {
  const forbidden = terms.flatMap(([, t]) => (t.forbidden ?? []).map(word => ({ word, standard: t.zh })))
  const files = ['README.md', 'docs/guide-template.html', 'docs/开始游戏.txt']
  for (const dir of ['src', 'docs/游戏设计', 'docs/视觉与交互']) {
    for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
      if (entry.isFile() && /\.(?:[cm]?[jt]sx?|css|html?|json|md|txt)$/i.test(entry.name))
        files.push(path.join(entry.parentPath.replaceAll('\\', '/'), entry.name))
    }
  }
  for (const file of files) {
    const source = file.startsWith('src/')
    let content = read(file)
    // 词条本身也要检查，只跳过声明旧称的数组，保留原行号。
    if (file === 'src/text/terms.ts')
      content = content.replace(/forbidden:\s*\[[^\]]*\]/g, list => list.replace(/[^\r\n]/g, ''))
    content.split(/\r?\n/).forEach((line, index) => {
      if (source && (/^\s*(?:\/\/|\{?\/\*.*\*\/\}?\s*$)/.test(line) || /\/\/\s*terms-compat:\s*\S/.test(line))) return
      for (const { word, standard } of forbidden) {
        if (!line.includes(word)) continue
        console.error(`${file}:${index + 1} 禁用旧称「${word}」，请用「${standard}」`)
        process.exitCode = 1
      }
    })
  }
  console.log(`术语核对 ${files.length} 个文件，检查 ${forbidden.length} 个禁用旧称。`)
}

// 用专题里的相对链接反查受影响的页面，避免再维护一份路径清单。
function checkManual() {
  checkTerms()
  const pages = readdirSync('docs', { recursive: true, encoding: 'utf8' })
    .map(f => 'docs/' + f.replaceAll('\\', '/'))
    .filter(f => f.endsWith('.md') && !f.startsWith('docs/公司研究/'))
  const related = new Map<string, string[]>()
  for (const page of ['AGENTS.md', 'README.md', 'CLAUDE.md', 'GEMINI.md', '.github/copilot-instructions.md', ...pages]) {
    for (const [, href] of read(page).matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(?:[a-z]+:|#)/i.test(href)) continue
      const target = path.join(path.dirname(page), decodeURIComponent(href.split('#')[0]))
      if (!existsSync(target)) {
        console.error('失效链接', page, '→', href)
        process.exitCode = 1
      }
      if (page.startsWith('docs/')) {
        const list = related.get(target) ?? []
        if (!list.includes(page)) list.push(page)
        related.set(target, list)
      }
    }
  }
  console.log('已检查', pages.length, '篇手册文档的本地文件链接。')
  if (!existsSync('.git')) {
    console.log('当前副本无 Git 元数据，仅核对表格、术语与链接。')
    return
  }
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean)
  const changed = new Set([...git('diff', '--name-only', '--no-renames', '-z', 'HEAD', '--'),
    ...git('ls-files', '--others', '--exclude-standard', '-z')])
  const handoff = 'docs/当前进度.md'
  const note = changed.has(handoff) ? read(handoff) : ''
  const affected = new Set<string>()
  for (const file of changed) {
    if (!/^(src\/|server\/|desktop\/|public\/|tools\/|tests\/|package\.json$|docs\/(guide|report)-template\.html$)/.test(file)) continue
    const candidates = related.get(file) ?? related.get(path.dirname(file) + '/') ?? []
    for (const page of candidates) affected.add(path.basename(page, '.md'))
    if (candidates.some(p => changed.has(p)) || note.includes(path.basename(file))) continue
    console.error('待核对', file, '→', candidates.join('、') || '补充专题与源码链接', '或在当前进度说明该文件的影响。')
    process.exitCode = 1
  }
  if (affected.size) console.log('本工作树涉及的文档包括' + [...affected].sort().join('、') + '。')
}
