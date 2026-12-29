import { DOSSIERS } from './dossiers'
import { longText } from './traits'
import type { Action, Company, Design, Match, Model, Plan } from './types'

export const pivotNote = (c: Company, message: string) =>
  DOSSIERS[c.faction].choices[c.pivot].name + ' · ' + message

// 两笔行动按实际排单顺序合办。续租已免挂牌时，转自用仍收 1 点。
export function dgxFree(g: Match, c: Company, a: Action, rows: Plan['rows']) {
  if (c.faction !== 3) return false
  if (c.pivot === 0) return a.kind === 'supply' && c.dgxRestock?.turn === g.turn
  if (c.pivot !== 1) return false
  const own = (x: Action) => x.kind === 'buyCard' && x.vendor === c.id
  if (a.kind === 'host') return rows.some(r => own(r.action)) ||
    (c.cloudRenewal === g.turn && !!c.cards?.some(x => x.brand !== 'ascend'))
  return own(a) && rows.some(r => r.action.kind === 'host' && r.ap > 0)
}

export const localDevice = (m: Design) => m.size === 0 || m.arch === 'edge'
// 免费适配版仍能作为普通训练的基座，但不能继续传递免费资格。
export function deviceAdaptation(g: Match, c: Company, d: Design) {
  if (c.faction !== 19 || c.pivot !== 0 || !d?.base || !localDevice(d)) return false
  const versions = [...c.models, ...c.retired]
  return versions.some(m => m.id === d.base && m.released < g.turn && m.owner === c.id &&
    m.provider === undefined && m.sector !== d.sector && localDevice(m) && !m.adapted) &&
    !versions.some(m => m.adapted && (m.base === d.base || m.released === g.turn))
}

export const PRIVATE_CLOUD_LOAD = 1
export const cloudServer = (m: Model) =>
  m.license === 'api' && m.size >= 2 && !localDevice(m) && m.certified
export function cloudClient(c: Company) {
  if (c.faction !== 19 || c.pivot !== 1 || c.privateCloud === undefined || !c.models.some(cloudServer)) return
  return c.models.find(m => m.sector === c.privateCloud && localDevice(m))
}

export const SWARM_COST = 3
export const RESEARCH_MATCH = 4
export const PROJECT_BONUS = 5
export function swarmReason(c: Company, sector: number) {
  if (c.faction !== 16 || c.pivot !== 1) return '需要转型为 Kimi 多智能体'
  const m = c.models.find(x => x.sector === sector)
  if (!m || sector < 3) return '需要在售的办公或编程产品'
  if (m.data[2] < 2) return '主模型至少需要 2 份逻辑数据'
  if (!c.models.some(other => other.sector !== sector && longText(c, other))) return '另一领域需要在售的长文模型'
  return ''
}
export const swarmUsed = (rows: Plan['rows']) =>
  rows.some(({ action: a }) => a.kind === 'swarm' || (a.kind === 'tender' && a.swarm))

export function operationReady(g: Match, c: Company, d: Design) {
  return c.faction === 11 && c.pivot === 0 && !!c.operationBonus && d.sector >= 3 &&
    !c.models.some(m => m.sector >= 3 && m.released === g.turn)
}
export function migrationSource(c: Company, d: Design) {
  if (c.faction !== 11 || c.pivot !== 1 || d.license !== 'api' || !d.base) return
  return c.models.find(m => m.id === d.base && m.sector === d.sector && m.license === 'private')
}

// 用结算时的在售版本核对衍生。下一轮同行即使换代，也不会抹掉上轮的真实使用记录。
export function endpointUsed(g: Match, m: Model, turn: number) {
  return g.community?.some(w => !w.api && w.turn === turn && w.model === m.id) ||
    g.companies.some(o => o.id !== m.owner && o.models.some(x => x.released === turn && x.base === m.id))
}

export const endpointEligible = (c: Company, m: Model) =>
  c.faction === 15 && c.pivot === 1 && m.license === 'open' && !!c.endpointOffers?.includes(m.id)
export const serviceLoad = (c: Company) => cloudClient(c) ? PRIVATE_CLOUD_LOAD : c.program?.endpoint ? 2 : 0

// 在本轮市场、采购和工程都结算完后再更换次轮权益，不改旧快照或开放权重副本。
export function nextPivotBenefits(g: Match, old: Match, plan: Plan) {
  const c = plan.me
  switch (c.faction) {
    case 3:
      if (c.hosted - old.companies[c.id].hosted >= 6) c.cloudRenewal = g.turn + 1
      else delete c.cloudRenewal
      break
    case 11:
      if (plan.nextOperation) c.operationBonus = plan.nextOperation
      else delete c.operationBonus
      break
    case 15: {
      const offers = c.models.filter(m => m.license === 'open' &&
        (endpointUsed(g, m, g.turn) || endpointUsed(old, m, g.turn - 1))).map(m => m.id)
      if (offers.length) c.endpointOffers = offers
      else delete c.endpointOffers
      if (c.program?.endpoint && !c.models.some(m => m.sector === c.program!.sector && endpointEligible(c, m)))
        c.program = { service: 'support', sector: c.program.sector, start: c.program.start }
      break
    }
    case 16:
      for (const m of c.models) {
        if (!longText(c, m)) continue
        if (c.sales.some(s => s.id === m.id && s.units > 0)) m.cacheStreak = Math.min(2, (m.cacheStreak ?? 0) + 1)
        else delete m.cacheStreak
      }
      break
  }
}
