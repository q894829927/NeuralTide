import type { Company, Design, Match, Model, Quad } from './types'
import { round } from './math'

// 专属规则使用已结算的公开信息。开放权重从下一轮起对其他席位可见。
export const availableHosts = (g: Match, c: Company) =>
  g.companies.filter((x) => x.id !== c.id).flatMap((x) => x.opened)

export const platformFee = (c: Company) => (c.pivot === 1 ? 3 : 6)
export const platformLoad = (c: Company) =>
  c.models.reduce((n, m) => n + (m.provider === undefined ? 0 : m.size + 2), 0)
export const deploymentLimit = (c: Company) => (c.pivot === 0 ? 8 : 6)
export const deliveryIncome = (reward: number, outsource = false) =>
  outsource ? round(reward * 0.75) : reward
export const industryModel = (m: Model) => m.license === 'private' && (m.sector === 0 || m.sector === 3)
export const panguProject = (c: Company, m: Model) =>
  c.faction === 12 && c.pivot === 1 && m.license === 'private' && m.certified
export const PANGU_KEEP = 0.16
export const panguRenewal = (g: Match, c: Company, m: Model) =>
  panguProject(c,m) && m.benchmark && m.caseBidTurn !== g.turn ? PANGU_KEEP : 0
export const inStudio = (g: Match, m: Model) => (m.lockedUntil ?? 0) > g.turn
export const professional = (c: Company, m: Model) =>
  c.faction === 4 &&
  (m.sector === 3 || m.sector === 4) &&
  m.certified &&
  m.license === 'api' &&
  c.program?.service === 'priority' &&
  c.program.sector === m.sector

export const workflowLoad = (c: Company) => {
  const m = c.models.find((m) => professional(c, m))
  return m ? (m.sector === 4 && c.pivot === 1 ? 1 : 2) : 0
}

export const challengeFor = (g: Match, sector: number) =>
  g.flagships?.findLast((x) => x.sector === sector && x.turn < g.turn && g.turn <= x.turn + 2)
export const facingMeta = (g: Match, m: Model) => {
  const x = challengeFor(g, m.sector)
  return !!x && m.license === 'api' && round(m.quality - dualLoss(m)) <= x.quality
}
export const firstDerivative = (g: Match, c: Company, id: string) =>
  !!g.flagships?.some((f) => f.id === id) &&
  !c.opened.some((m) => m.id === id) &&
  ![...c.models, ...c.retired].some((m) => m.base === id)

export const dualLoss = (m: Model) => (m.dual ? (m.compact ? 1 : 3) : 0)
export const smallPartner = (c: Company) => c.faction === 28 && c.opened.some((m) => m.size === 0)
export const longText = (c: Company, d: Design) => c.faction === 16 && d.data[1] >= 6
export const specialist = (c: Company, d: Design) => c.faction === 29 && d.data[3] >= 3
export const enterpriseBase = (c: Company, d: Design) =>
  c.faction === 20 && d.license === 'private' && d.base !== undefined
export function repeatAudit(g: Match, c: Company, m: Model) {
  return (
    enterpriseBase(c, m) &&
    [...c.opened, ...availableHosts(g, c)].some((x) => x.id === m.base) &&
    c.retired.some(
      (x) => x.sector === m.sector && x.base === m.base && x.license === 'private' && x.certified
    )
  )
}

// 比较原始配置和满足专长门槛的最小调整，保持数据总量不变。
export function signatureData(c: Company, original: Quad): Quad[] {
  const slot: number = c.faction === 16 ? 1 : c.faction === 29 ? 3 : -1
  const min = slot === 1 ? 6 : 3
  if (slot < 0 || original[slot] >= min) return [original]
  const data: Quad = [...original]
  while (data[slot] < min) {
    const donor = data.reduce((best, n, k) => (k !== slot && (best === slot || n > data[best]) ? k : best), 0)
    if (!data[donor]) return [original]
    data[donor]--
    data[slot]++
  }
  return [original, data]
}
