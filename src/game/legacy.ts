import type { Company, Match, Config, Victory, Player } from './types'
import { ROUTE_KEYS, ROUTES } from './catalog'
import { apiAdoptions, ecosystemCoverage } from './programs'
import { COMPUTE_GRID, isComputeGrid, projectName, projectRatio, ranking, score, shareOf } from './economy'
import { APPLICATIONS, GPUS } from './gpu'
import { FRONTS } from './industry'
import { turnLabel } from './history'
import { stars } from './episodes'

// 对局记录只保留赛果和公开里程碑。每次打开同一存档不重复计算胜场。
export type Legacy = {
  handoff?:Match['handoff']
  episode?: { id: number; stars: number }
  config: Config
  chosen: Player[]
  date: string
  faction: number
  name: string
  score: number
  place: number
  online: boolean
  winner: string
  victory: Victory
  won: boolean
  history: { id: number; date: string; pioneer: string; format: string }[]
  medals: string[]
  throughput: number
  revenue: number
  leads: number
  share: number
  turns: number
  scene: string
}
// 并列获胜时，各自回顾自己建成的工程。其他席位跟随赛果中的首位赢家。
export function winningProject(g: Match, viewer: number) {
  const { shared, winner, victory } = g.finish!
  const company = g.companies[shared.includes(viewer) ? viewer : winner]
  const path = company.id === winner ? victory : ROUTE_KEYS.find((k) => company.project[k] === 2) ?? 'score'
  const contested = g.companies.filter((c) => ROUTE_KEYS.some((k) => c.project[k] === 2)).length > 1
  return { company, path, contested }
}

export function gridRecord(c: Company) {
  // 成交列表只保留最近 40 笔，整局业绩用公司的累计数。
  if (!c.sold)
    return `自建集群达到 ${c.cluster + 1} 级，${c.models.length} 款在售模型合计占本轮用户数的 ${shareOf(c)}%。`
  const sales = c.cardRevenue === undefined ? '' : `，销售额 ${c.cardRevenue}M`
  const design = c.gpuDesign
  const summary = `本局累计售出 ${c.sold} 批显卡${sales}。`
  if (!design || design.focus === 'link' || design.focus === 'industry') return summary
  const edition = design.focus === 'standard' ? '标准版' : APPLICATIONS[design.focus] + '增强版'
  return summary + `最后定型的是 ${GPUS[design.generation].name} ${edition}。`
}

export function ending(g: Match) {
  const finish = g.finish!
  const winners = finish.shared.map((i) => g.companies[i].name).join('、')
  if (finish.shared.length > 1) return winners + ' 的决胜指标全部相同，并列获胜。'
  const win = g.companies[finish.winner],
    order = ranking(g)
  const built = order.filter((c) => ROUTE_KEYS.some((k) => c.project[k] === 2))
  if (built.length === 1 && finish.victory !== 'score')
    return win.name + ' 是本轮唯一完成胜利工程的公司，凭「' + projectName(win, finish.victory) + '」获胜。'
  const prefix = built.length ? built.length + ' 家公司同轮完工。' : '2035 年结束，仍没有公司完成工程。'
  const second = (built.length ? built : order)[1],
    top = score(g, win),
    next = score(g, second)
  if (built.length && projectRatio(g, win) !== projectRatio(g, second))
    return (
      prefix +
      win.name +
      ' 的完工路线得分达到常规门槛的 ' +
      projectRatio(g, win) +
      '%，高于 ' +
      second.name +
      ' 的 ' +
      projectRatio(g, second) +
      '%。'
    )
  if (next !== top)
    return prefix + win.name + ' 以 ' + top + ' 分胜出，领先 ' + second.name + ' ' + (top - next) + ' 分。'
  if (win.rep !== second.rep)
    return prefix + `综合分同为 ${top} 分。${win.name} 的声誉为 ${win.rep} 点，高于 ${second.name} 的 ${second.rep} 点。`
  return prefix + `综合分和声誉均相同。${win.name} 的资金为 ${win.cash}M，多于 ${second.name} 的 ${second.cash}M。`
}
export function epilogue(g: Match, viewer = g.finish!.winner) {
  const { company: c, path: victory } = winningProject(g, viewer)
  const n = c.name
  const era = g.industry.waves[6]
  const future = era
    ? turnLabel(g, era.turn) + '，行业进入「' + FRONTS[era.id].era + '」时代。'
    : '本局结束时，行业尚未进入 AGI 时代。'
  if (isComputeGrid(c, victory))
    return future + `${n} 建成了「${COMPUTE_GRID.name}」，各地的超算集群开始协同运行。` + gridRecord(c)
  const result: Record<Victory, string> = {
    tech:
      n +
      ' 建成了通用智能实验室。本局共取得 ' +
      c.firsts +
      ' 项首研成果。',
    market:
      n +
      ` 建成了${ROUTES.market.project}。最后一轮，该公司的用户数占所有参赛公司用户总数的 ` +
      shareOf(c) +
      '%。',
    eco:
      n +
      ` 建成了${ROUTES.eco.project}，覆盖 ${ecosystemCoverage(c)} 个领域。` +
      (c.openCount ? `累计开放 ${c.openCount} 份模型权重，同行衍生 ${c.forks} 次，开源采用 ${c.communityForks ?? 0} 次。` : '') +
      (apiAdoptions(c) ? `开发者项目接入商业 API ${apiAdoptions(c)} 次。` : ''),
    civic:
      n +
      ' 牵头制定了全球可靠性公约。该公司已有 ' +
      c.sectorsAudited.length +
      ' 个领域的产品通过可靠性认证。',
    score: n + ' 最终凭综合成绩获胜。',
  }
  return future + result[victory]
}
export function summarize(g: Match, id: number, online: boolean): Legacy {
  const c = g.companies[id],
    f = g.finish!
  const history = g.industry.waves.map((w) => ({
    id: w.id,
    date: turnLabel(g, w.turn),
    pioneer: w.pioneer >= 0 ? g.companies[w.pioneer].name : '公共科研联盟',
    format: w.standard?.name || '',
  }))
  return {
    ...(g.handoff?{handoff:g.handoff}:{}),
    ...(g.episode ? { episode: { id: g.episode.id, stars: stars(g.episode) } } : {}),
    config: g.config,
    chosen: g.chosen,
    date: turnLabel(g),
    faction: c.faction,
    name: c.name,
    score: score(g, c),
    place: f.shared.includes(id) ? 1 : ranking(g).findIndex((q) => q.id === id) + 1,
    online,
    winner: f.shared.map((i) => g.companies[i].name).join('、'),
    victory: f.victory,
    won: f.shared.includes(id),
    history,
    medals: c.medals,
    throughput: c.count,
    revenue: c.revenue,
    leads: history.filter((_, i) => g.industry.waves[i].pioneer === id).length,
    share: shareOf(c),
    turns: g.turn + 1 + (g.origins?.records.length ?? 0)-(g.handoff?(g.handoff.year-2011)*g.config.speed:0),
    scene: epilogue(g, id),
  }
}
// 结语会随版本改写。其余字段全部参与比较，忽略对象键的写入顺序，保留席位和里程碑的顺序。
function legacyKey({ scene: _scene, ...record }: Legacy) {
  return JSON.stringify(record, (_, value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, value[key]]))
  })
}

export function addLegacy(list: Legacy[], entry?: Legacy) {
  // 记录按时间倒序保存。旧列表已有重复时，只保留最靠前的一条及其原文。
  const seen = new Set<string>()
  const records = list.filter((item) => {
    const key = legacyKey(item)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  if (entry && !seen.has(legacyKey(entry))) return [entry, ...records.slice(0, 49)]
  return records.length === list.length ? list : records
}
