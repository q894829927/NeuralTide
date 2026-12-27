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
    info: '预算有限，希望 API 价格低、响应快。',
  },
  {
    name: '公共采购',
    license: 'private',
    priority: 4,
    sensitivity: 0.91,
    info: '采购前要做合规审查，看重可靠性，偏好私有部署。',
  },
  { name: '开发者社群', license: 'open', priority: 2, sensitivity: 1.17, info: '看重推理能力，希望拿到模型权重，方便自行修改。' },
  { name: '跨国集团', license: 'api', priority: 1, sensitivity: 0.75, info: '需要通过 API 提供多语言服务，愿意为语言能力多付费。' },
  { name: '创客联盟', license: 'open', priority: 0, sensitivity: 1.36, info: '预算有限，需要能自行调整的开源视觉模型。' },
  {
    name: '硬件集成商',
    license: 'private',
    priority: 3,
    sensitivity: 1.13,
    info: '偏好私有部署，尤其在意模型在设备上的运行效率。',
  },
  {
    name: '专业机构',
    license: 'private',
    priority: 2,
    sensitivity: 0.72,
    info: '偏好私有部署，愿意为处理复杂推理任务的能力多付费。',
  },
  { name: '教育网络', license: 'open', priority: 4, sensitivity: 1.04, info: '看重可靠性，希望能用开源模型复现实验结果。' },
  { name: '内容平台', license: 'api', priority: 0, sensitivity: 1.12, info: '需要通过 API 批量处理图像。' },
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
