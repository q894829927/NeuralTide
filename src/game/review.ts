import type { Company, Match, Route } from './types'
import { term } from '../text/terms'
import { ratedQuality } from './products'
import { round, sum } from './math'
import { CARD_TARGET, metCardTarget } from './gpu'
import { censureCases } from './relations'
import { CLOUD_TARGET } from './cloud'

const modelRule = (rank: string) => `有用户时，用户数${rank}或${term('productBalance')}为正`
export const SUPPLY_RULE = '本轮售卡且营业利润不为负'
function marketReview(rank: string, compact = false, supplier = false) {
  const model = modelRule(rank)
  const rule = supplier
    ? SUPPLY_RULE + '即可。' + model + '也可通过'
    : model + '即可。累计售卡满 ' + CARD_TARGET + ' 批，本轮售卡且营业不亏也可通过'
  if (compact) return rule
  return `${rule}。售卡收入不计入${term('operatingProfit')}。${term('productBalance')}为产品收入减去${term('serviceCost')}、工资和${term('upkeep')}。累计出租满 ${CLOUD_TARGET} 点算力后，验收时还可计入本轮出租净收入`
}
export const REVIEW: Record<Route, string> = {
  tech: '只看非托管的在售模型，最高评测距榜首不超过 3 分',
  market: marketReview('排前二（双人局第一）'),
  eco: '有开源用户且人数排名第一即可。也可凭近期采用或衍生通过。近 2 轮内须有社区采用你的模型或同行用它训练新模型，且这 2 轮内你未受有效谴责',
  civic: '声誉至少 45，近 3 轮无违约，近 2 轮无有效谴责',
}
export const REVIEW_RULE =
  '二期按本轮结算结果验收。须保有前置成就，期末资金不能为负。未通过则保留一期，退回二期费用的 80%（向下取整）。'
export const TIE_RULE =
  '同轮通过先比完工路线得分占常规门槛的百分比，再比综合分、声誉、资金。2035 年末无人完工，从综合分开始比较。'
export const frozen = (g: Match, c: Company) => (c.freezeUntil ?? 0) > g.turn
export const sanctioned = (g: Match, c: Company) => g.turn - (c.lastPenalty ?? -10) < 2
const appealable = (c: Company) => c.lastPenalty !== undefined && c.lastAppealable === c.lastPenalty
export const HEARING_RULE =
  '降价时产品已获认证且收入覆盖服务成本，可多用 1 点行动公开听证。听证只解除这次降价谴责对治理验收的限制。'
export function canHear(g: Match, c: Company) {
  if (c.project.civic !== 1 || g.turn - (c.lastBreach ?? -10) < 3) return false
  if (sanctioned(g, c)) return appealable(c)
  return censureCases(g, c).some((claim) => claim.covered)
}
export const civicWait = (g: Match, c: Company, hearing = false) =>
  Math.max(
    0,
    hearing && appealable(c) ? 0 : (c.lastPenalty ?? -10) + 2 - g.turn,
    (c.lastBreach ?? -10) + 3 - g.turn
  )
export const productBalance = (r: { revenue: number; service: number; salary: number; upkeep: number }) =>
  round(r.revenue - r.service - r.salary - r.upkeep)
const volume = (c: Company, open = false) =>
  round(
    sum(
      c.sales
        .filter((s) => !open || c.models.some((m) => m.id === s.id && m.license === 'open'))
        .map((s) => s.units)
    )
  )

// 预览仅代入本公司的计划与上轮公开结果。结算时传入全部已成交的销量、利润与衍生量。
export function review(
  g: Match,
  c: Company,
  path: Route,
  settled?: { profit: number; forks: number; sold: number; hearing?: boolean }
) {
  const rivals = g.companies.filter((x) => x.id !== c.id)
  if (path === 'tech') {
    const high = Math.max(0, ...c.models.filter(m=>m.provider===undefined).map((m) => ratedQuality(m)))
    const best = Math.max(high, ...rivals.flatMap((x) => x.models.filter(m=>m.provider===undefined).map((m) => ratedQuality(m))))
    const gap = round(best - high)
    return {
      met: high > 0 && gap <= 3,
      detail: high ? '在售最高 ' + high + ' 分 · 距榜首 ' + gap + ' 分' : '需要非托管的在售模型',
    }
  }
  if (path === 'market') {
    const units = volume(settled ? c : g.companies[c.id])
    const rank = 1 + rivals.filter((x) => volume(x) > units).length
    const report = g.reports[c.id]
    const profit = settled?.profit ?? report?.profit ?? 0
    const margin = report ? productBalance(report) : 0
    const hosting = c.hosted >= CLOUD_TARGET ? (report?.hosting ?? 0) : 0
    const supplier = metCardTarget(c)
    const sold =
      settled?.sold ??
      (g.trades || []).filter((t) => t.vendor === c.id && t.turn === (g.finish ? g.turn : g.turn - 1)).length
    const byCards = supplier && sold > 0 && profit >= 0
    const byRank = units > 0 && rank <= Math.min(2, g.config.seats - 1)
    const byModels = byRank || (units > 0 && round(margin + hosting) > 0)
    // 达标后只展示足以通过的途径，避免把另一条路径的亏损或缺项也标绿。
    let basis = ''
    if (g.finish && c.project.market === 2) {
      if (byCards) basis = '显卡销售达标'
      else if (byRank) basis = '用户排名达标'
      else if (byModels) basis = margin > 0 ? '产品结余达标' : '计入出租净收入后结余达标'
    }
    const details = []
    if (basis) details.push(basis)
    if (supplier && (byCards || !byModels)) details.push(sold ? '已售卡' : '未售卡', '营业利润 ' + profit + 'M')
    if (!byCards && (units > 0 || !supplier)) {
      details.push(units > 0 ? '用户数第 ' + rank + ' 名' : '暂无用户', '产品结余 ' + margin + 'M')
      if (hosting > 0) details.push('出租算力 +' + hosting + 'M')
    }
    return { met: byCards || byModels, basis, detail: details.join(' · ') }
  }
  if (path === 'eco') {
    const users = volume(settled ? c : g.companies[c.id], true)
    const rank = 1 + rivals.filter((x) => volume(x, true) > users).length
    // 验收时计本轮和上一轮。规划时只展示能带入本轮的上轮成果。
    const history = (turn: number) =>
      (g.community ?? []).filter((w) => w.owner === c.id && w.turn === turn).length +
      sum(
        rivals.map(
          (r) =>
            [...r.models, ...r.retired].filter(
              (m) => m.released === turn && m.base && c.opened.some((b) => b.id === m.base)
            ).length
        )
      )
    const forks = history(g.turn - 1) + (settled?.forks ?? (g.finish ? history(g.turn) : 0))
    const leader = users > 0 && rank === 1
    return {
      met: leader || (!sanctioned(g, c) && forks > 0),
      detail:
        (users ? '开源用户数第 ' + rank + ' 名' : '暂无开源用户') +
        ' · ' +
        (settled || g.finish ? '近 2 轮' : '') +
        '同行衍生与社区采用共 ' +
        forks +
        ' 次' +
        (sanctioned(g, c) ? ' · 受谴责' : ''),
    }
  }
  const heard = settled?.hearing || (!!g.finish && c.project.civic === 2 && appealable(c))
  const wait = civicWait(g, c, heard)
  return {
    met: c.rep >= 45 && !wait,
    detail:
      '声誉 ' +
      c.rep +
      ' / 45 · ' +
      (wait ? '还需等 ' + wait + ' 轮' : heard && sanctioned(g, c) ? '听证通过' : '信用正常'),
  }
}
export const reviewText = (g: Match, k: Route, compact = false, company?: Company) =>
  k === 'market' ? marketReview(g.config.seats === 2 ? '第一' : '排前二', compact, company && metCardTarget(company)) : REVIEW[k]
// 界面只突出当前途径，完整规则仍用于手册与结算消息。
export const focusedReview = (g: Match, k: Route, c?: Company) =>
  k !== 'market' ? REVIEW[k] : c && metCardTarget(c) ? SUPPLY_RULE : modelRule(g.config.seats === 2 ? '第一' : '排前二')
const counters: Record<Route, string> = {
  tech: '发布新模型，争取在评测中取得超过 3 分的领先优势。',
  market: '争取对方的主要客户，降低对方的利润和用户排名。',
  eco: '争夺开源用户和开发者项目，留意本轮的设备上限。',
  civic: '有据谴责可推迟验收。降价产品已认证且收入覆盖服务成本时，对方可申请听证。',
}
export const counterPlay = (path: Route, rival: Company) =>
  path === 'market' && metCardTarget(rival) ? '采购显卡时，可改向其他供应商下单。' : counters[path]
