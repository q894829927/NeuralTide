import type { Match, License, Sector, Five, Company } from './types'
import { SECTORS } from './catalog'
import { rng, shuffled } from './math'

// 同一局在阶段内公开、稳定的采购偏好。新阶段改变采购渠道与预算方，现有产品保留技术能力。
export const BUYERS: { name: string; license: License; priority: number; sensitivity: number; info: string }[] = [
  {
    name: '小微客户',
    license: 'api',
    priority: 3,
    sensitivity: 1.52,
    info: '在意单价和速度，偏好开箱即用的接口。',
  },
  {
    name: '公共采购',
    license: 'private',
    priority: 4,
    sensitivity: 0.91,
    info: '关心可审查的交付，偏好本地运行。',
  },
  { name: '开发者社群', license: 'open', priority: 2, sensitivity: 1.17, info: '希望能改造基础模型，偏好开放权重。' },
  { name: '跨国集团', license: 'api', priority: 1, sensitivity: 0.75, info: '需要多语言服务，能接受溢价。' },
  { name: '创客联盟', license: 'open', priority: 0, sensitivity: 1.36, info: '重视图像与改造自由，预算有限。' },
  {
    name: '硬件集成商',
    license: 'private',
    priority: 3,
    sensitivity: 1.13,
    info: '优先考虑在终端运行成本与独立部署。',
  },
  {
    name: '专业机构',
    license: 'private',
    priority: 2,
    sensitivity: 0.72,
    info: '偏好独立交付，愿为复杂推理付费。',
  },
  { name: '教育网络', license: 'open', priority: 4, sensitivity: 1.04, info: '偏好结果可复现、可靠性高的开放模型。' },
  { name: '内容平台', license: 'api', priority: 0, sensitivity: 1.12, info: '用接口支撑大批量图像业务。' },
]
export type Customer = Sector & { buyer: (typeof BUYERS)[number] }
let lastKey = '',
  current: Customer[] = []
export function customers(g: Match) {
  const key = g.config.seed + '/buyers/' + g.industry.waves.map((w) => w.id).join('-')
  if (lastKey !== key) {
    const random = rng(key),
      pool = shuffled(BUYERS, random)
    current = SECTORS.map((s, i) => {
      const buyer = pool[i],
        weights = s.weights.map((n) => Math.floor(n * 0.78)) as Five
      weights[buyer.priority] += 100 - weights.reduce((a, b) => a + b, 0)
      return { ...s, buyer, sensitivity: s.sensitivity * buyer.sensitivity, weights }
    })
    lastKey = key
  }
  return current
}
export function weightedAccuracy(g: Match, sector: number, stat: Five) {
  return Math.round(customers(g)[sector].weights.reduce((n, w, i) => n + w * stat[i], 0) / 10) / 10
}
export function audienceFit(g: Match, c: Company, i: number, license: License) {
  const audience = customers(g)[i]
  const rivals = g.companies.filter(
    (o) => o.id !== c.id && o.models.some((m) => m.sector === i && m.license === license)
  ).length
  // 相同渠道互相分流，允许小公司通过切换交付方式切入市场。
  return (license === audience.buyer.license ? 0.42 : 0) - Math.min(0.34, 0.105 * rivals)
}
