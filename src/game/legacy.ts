import type { Match, Config, Victory, Player } from './types'
import { ROUTE_KEYS, ROUTES } from './catalog'
import { projectRatio, ranking, score, shareOf } from './economy'
import { FRONTS } from './industry'
import { turnLabel } from './history'
import { stars } from './episodes'

// 生涯页只保留赛果和公开里程碑。每次打开同一存档不重复计算胜场。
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
export function ending(g: Match) {
  const finish = g.finish!
  const winners = finish.shared.map((i) => g.companies[i].name).join('、')
  if (finish.shared.length > 1) return winners + ' 的决胜指标全部相同，共同引领下一段产业史。'
  const win = g.companies[finish.winner],
    order = ranking(g)
  const built = order.filter((c) => ROUTE_KEYS.some((k) => c.project[k] === 2))
  if (built.length === 1 && finish.victory !== 'score')
    return win.name + ' 率先完成「' + ROUTES[finish.victory].project + '」，成为唯一在本轮竣工的公司。'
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
      '%，领先' +
      second.name +
      ' 的 ' +
      projectRatio(g, second) +
      '%。'
    )
  if (next !== top)
    return prefix + win.name + ' 以 ' + top + ' 分胜出，领先' + second.name + ' ' + (top - next) + ' 分。'
  if (win.rep !== second.rep)
    return (
      prefix +
      '综合分同为 ' +
      top +
      '，' +
      win.name +
      ' 以 ' +
      win.rep +
      ' 比 ' +
      second.rep +
      ' 的声誉领先' +
      second.name +
      '。'
    )
  return (
    prefix + '综合分和声誉都相同，' + win.name + ' 以 ' + win.cash + 'M 对 ' + second.cash + 'M 的资金优势胜出。'
  )
}
export function epilogue(g: Match) {
  const { victory, winner } = g.finish!,
    c = g.companies[winner]
  const n = c.name
  const era = g.industry.waves[6]
  const future = era
    ? turnLabel(g, era.turn) + '，行业走进「' + FRONTS[era.id].era + '」时代。'
    : '直到赛季结束，各家公司仍在争论通用智能的实现路径。'
  const result: Record<Victory, string> = {
    tech:
      n +
      ' 的通用智能实验室获得持续研究经费。' +
      c.firsts +
      ' 项首研成果写进了研究生教材，下一代研究员开始挑战这些成果的适用边界。',
    market:
      n +
      ' 将分散的产品接入全球云平台。终局时它服务了参赛企业合计用户的 ' +
      shareOf(c) +
      '%，下游团队纷纷围绕它的接口开发新业务。',
    eco:
      n +
      ' 把 ' +
      c.openCount +
      ' 份开放权重交给基金会维护，同行衍生 ' +
      c.forks +
      ' 次，社区采用 ' +
      (c.communityForks ?? 0) +
      ' 次。社区开始投票决定下一次发布的方向。',
    civic:
      n +
      ' 主导的全球可靠性公约成为公共采购的参照。' +
      c.sectorsAudited.length +
      ' 个领域积累的认证经验写进了新协议，后来者必须回答同样的问题。',
    score: n + ' 凭借跨领域经营保住领先，企业、实验室和开发社区仍在争夺下一代智能的主导权。',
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
    scene: epilogue(g),
  }
}
export function addLegacy(list: Legacy[], entry: Legacy) {
  const key = JSON.stringify(entry)
  if (list.some((e) => JSON.stringify(e) === key)) return list
  return [entry, ...list.slice(0, 49)]
}
