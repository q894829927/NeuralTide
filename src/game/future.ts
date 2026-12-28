import type { Company, Decision, Match, Model } from './types'
import { TERMS } from '../text/terms'
import { AGI_STAGE, HISTORY, LAST_REAL } from './history'
import { auditLine } from './products'
import { DATA_POWER, DATA_SAVING, FOUNDRY_SAVING } from './gpu'
import { round, rng } from './math'

// 逐年开会，议题同时影响领域热度。
export const ORIGINAL_FUTURE: Decision[] = [
  {
    year: 2027,
    title: '长任务的算力成本',
    text: '智能体执行一次任务就要占用服务器好几个小时，客户却只肯按完成的任务付费。',
    options: [
      { name: '预购闲时算力', detail: '资金 −12M，3 轮算力 +12', cash: -12, gpu: 12 },
      { name: '发布调度器', detail: '科研 +9，生态 +3', science: 9, eco: 3 },
      { name: '承诺透明账单', detail: '治理 +4，全领域品牌 +3', civic: 4, brand: 3 },
    ],
  },
  {
    year: 2028,
    title: '跨城港口调度',
    text: '两座城市的港口准备联合调度船舶。参与项目的几家公司对如何共享数据意见不一。',
    options: [
      { name: '建立互认规则', detail: '资金 −10M，治理 +6，声誉 +3', cash: -10, civic: 6, rep: 3 },
      { name: '分区运营', detail: '资金 +20M，全领域品牌 +1', cash: 20, brand: 1 },
      { name: '共享模拟器', detail: '科研 +8，生态 +4', science: 8, eco: 4 },
    ],
  },
  {
    year: 2029,
    title: '码头夜间识别失误',
    text: '物流系统通过了仿真测试，到了码头却在夜间认错了反光的集装箱。客户要求查明原因。',
    options: [
      { name: '补采夜间样本', detail: '资金 −9M，科研 +22', cash: -9, science: 22 },
      { name: '公开失效样本', detail: '治理 +3，生态 +4', civic: 3, eco: 4 },
      { name: '追加服务保障', detail: '资金 −8M，全领域品牌 +10', cash: -8, brand: 10 },
    ],
  },
  {
    year: 2030,
    title: '评测题库由谁管理',
    text: '几家公司准备联合开展跨任务评测。题库保密有助于防止泄题，但谁来监督出题的公司？',
    options: [
      { name: '独立公证题库', detail: '治理 +5，科研 +5', civic: 5, science: 5 },
      { name: '建设公共基准', detail: '资金 −12M，生态 +7，声誉 +2', cash: -12, eco: 7, rep: 2 },
      { name: '投资测试设施', detail: '资金 −8M，科研 +15，3 轮算力 +6', cash: -8, science: 15, gpu: 6 },
    ],
  },
  {
    year: 2031,
    title: '联合成果的归属',
    text: '研究人员用多家公司的工具完成了一项设计。现在有客户愿意买下使用权，授权费该怎么分？',
    options: [
      { name: '共建开源项目', detail: '生态 +6，科研 +4', eco: 6, science: 4 },
      { name: '平分收益', detail: '治理 +4，资金 +12M', civic: 4, cash: 12 },
      { name: '一次性买断', detail: '资金 +32M，声誉 −5', cash: 32, rep: -5 },
    ],
  },
  {
    year: 2032,
    title: '算法决策的人工复核',
    text: '市政府要求保留算法的决策记录，供居民查阅。居民对结果有异议，还可以申请人工复核。',
    options: [
      { name: '开放审计工具', detail: '治理 +5，生态 +3', civic: 5, eco: 3 },
      { name: '开发解释模块', detail: '科研 +17，声誉 +2', science: 17, rep: 2 },
      { name: '提供本地服务', detail: '资金 +22M，全领域品牌 +3', cash: 22, brand: 3 },
    ],
  },
  {
    year: 2033,
    title: '无人值守实验室',
    text: '园区只剩一间无人值守实验室可供预约。高校、企业和公共机构都递交了申请。',
    options: [
      { name: '支持基础研究', detail: '科研 +24', science: 24 },
      { name: '社区共享', detail: '生态 +6，治理 +2', eco: 6, civic: 2 },
      { name: '承接商用实验', detail: '资金 +25M，3 轮算力 +6', cash: 25, gpu: 6 },
    ],
  },
  {
    year: 2034,
    title: '跨境服务公约',
    text: '新一代模型即将在海外提供服务。合作方想知道，先协调标准、增加语种，还是建设海外节点？',
    options: [
      { name: '参与互认', detail: '治理 +6，声誉 +3', civic: 6, rep: 3 },
      { name: '开放语言包', detail: '生态 +5，全领域品牌 +4', eco: 5, brand: 4 },
      { name: '先建海外节点', detail: '3 轮算力 +12，科研 +10', gpu: 12, science: 10 },
    ],
  },
  {
    year: 2035,
    title: '最后一笔专项预算',
    text: '专项经费只够再投一个项目。董事会要在资助研究员、设立公共信托和签订长期授权协议之间做出选择。',
    options: [
      { name: '资助研究员', detail: '科研 +20，声誉 +4', science: 20, rep: 4 },
      { name: '设立公共信托', detail: '生态 +4，治理 +4', eco: 4, civic: 4 },
      { name: '签订长期授权', detail: '资金 +32M，全领域品牌 +4', cash: 32, brand: 4 },
    ],
  },
]
// 已保存的决策只记议题编号和选项序号。改版议题在 world 中另占新编号。
const investmentCost = 120
export const FOUNDRY = {
  name: '参股晶圆厂',
  detail: `资金 −${investmentCost}M，本轮起备货每批便宜 ${FOUNDRY_SAVING}M，最低 5M`,
  cash: -investmentCost,
  capacityInvestment: 'foundry' as const,
}
export const REVISED_FUTURE: Decision[] = [
  {
    year: 2027,
    title: '算力供应告急',
    text: '云厂商抢订芯片，算力供应吃紧。要一次出资锁定长期产能吗？',
    options: [
      {
        name: '共建数据中心',
        detail: `资金 −${investmentCost}M，常驻算力 +${DATA_POWER}，单位服务成本再降 ${DATA_SAVING}%`,
        cash: -investmentCost,
        capacityInvestment: 'dataCenter',
      },
      { name: '预购闲时算力', detail: '资金 −12M，3 轮算力 +12', cash: -12, gpu: 12 },
      { name: '开源调度器', detail: '科研 +9，生态 +3', science: 9, eco: 3 },
    ],
  },
  {
    year: 2030,
    title: '独立评测公司寻求收购',
    text: '一家评测公司准备出售团队和跨任务题库。收购能让研发提速，但客户更希望由独立机构主考。',
    options: [
      { name: '全资收购', detail: '资金 −150M，科研 +48，声誉 −4', cash: -150, science: 48, rep: -4 },
      { name: '联合建设公共题库', detail: '资金 −12M，生态 +7，声誉 +2', cash: -12, eco: 7, rep: 2 },
      { name: '委托独立评测', detail: '治理 +5，科研 +5', civic: 5, science: 5 },
    ],
  },
  {
    year: 2032,
    title: '跨境服务接受联合审查',
    text: '多地监管机构要求企业客户的数据留在当地，并允许用户申请人工复核。合作方希望尽快明确由谁运营。',
    options: [
      { name: '自建区域服务网', detail: '资金 −100M，治理 +9，全领域品牌 +12', cash: -100, civic: 9, brand: 12 },
      { name: '开放审计工具', detail: '治理 +5，生态 +3', civic: 5, eco: 3 },
      { name: '授权当地运营', detail: '资金 +22M，全领域品牌 +3', cash: 22, brand: 3 },
    ],
  },
]
export const FUTURE = ORIGINAL_FUTURE.map((d) => REVISED_FUTURE.find((x) => x.year === d.year) ?? d)

export function yearEntry(year: number): readonly [string, string, string, number] {
  if (year <= LAST_REAL) return HISTORY[year - 2012]
  const i = year - LAST_REAL - 1,
    d = FUTURE[i]
  return [d.title, d.text, '', [1, 0, 0, 4, 4, 3, 4, 1, 2][i]]
}
export const TRIALS = [
  {
    name: '跨域迁移',
    desc: '面对新任务，模型要读懂图文、推理并核对结果。',
    formula: '四项能力均值 × 70% + 最弱项 × 30%（不计效率）',
    base: 57,
    value: (m: Model) => {
      const [v, l, r, , s] = m.stat
      return (v + l + r + s) * 0.175 + Math.min(v, l, r, s) * 0.3
    },
  },
  {
    name: '长程自主',
    desc: '在有限的算力预算内，独立完成一连串相互关联的任务。',
    formula: '推理 45% + 语言 30% + 效率 25%',
    base: 65,
    value: (m: Model) => m.stat[2] * 0.45 + m.stat[1] * 0.3 + m.stat[3] * 0.25,
  },
  {
    name: '协作可靠性',
    desc: '处理团队成员之间相互冲突的指令，并保留可供核查的记录。',
    formula: '可靠性 55% + 语言 20% + 效率 25%，已认证 +5',
    base: 61,
    value: (m: Model) => m.stat[4] * 0.55 + m.stat[1] * 0.2 + m.stat[3] * 0.25 + (m.certified ? 5 : 0),
  },
]
export const TRIAL_COST = 14
export function trialThreshold(g: Match, test: number) {
  const variation = Math.floor(rng(g.config.seed + '/bench/' + test)() * 7) - 3
  // 过去行业选择会改变最受重视的试验。没有日期能替代提交通过验证的产品。
  const strengths = g.industry.waves.slice(0, 6).filter((w) => w.id % 3 === test).length
  return TRIALS[test].base + variation + Math.min(3, strengths)
}
export const testsComplete = (g: Match) =>
  TRIALS.filter((_, i) => g.companies.some((c) => c.proofs.some((p) => p.test === i))).length
export function trialInfo(g: Match, c: Company, test: number, m?: Model) {
  const value = m ? round(TRIALS[test].value(m)) : 0,
    required = trialThreshold(g, test)
  const reason =
    g.industry.waves.length < AGI_STAGE - 1
      ? '第 6 次变革后开放'
      : c.proofs.some((p) => p.test === test)
        ? '本公司已通过'
        : !m
          ? '请选择在售模型'
          : m.provider !== undefined ? '托管模型不可参加 AGI 试验'
          : value < required
            ? '试验成绩还差 ' + round(required - value) + ' 分'
            : c.cash < TRIAL_COST
              ? '还需 ' + Math.ceil(TRIAL_COST - c.cash) + 'M'
              : ''
  return { value, required, reason }
}
// 同一领域即使下架或换代，首次认证也只计一次。
export const auditPoints = (c: Company, sector: number) => (c.sectorsAudited.includes(sector) ? 3 : 4) + Number(c.faction === 4 && c.pivot === 0)
export function auditInfo(g: Match, c: Company, m?: Model) {
  const required = auditLine(g)
  const previous = m && c.retired.findLast((x) => x.sector === m.sector)
  const renewal = c.faction === 4 && (!!previous?.certified || (c.pivot === 0 && !!m && c.sectorsAudited.includes(m.sector)))
  const privateAudit = c.faction === 20 && m?.license === 'private'
  const cost = (8 + (m?.size || 0) * 2) * (renewal || privateAudit ? 0.5 : 1)
  const reason = !m
    ? '请选择在售模型'
    : m.provider !== undefined ? `托管模型不能申请${TERMS.certification.zh}`
    : m.certified
      ? '版本已认证'
      : m.stat[4] < required
        ? `${TERMS.reliability.zh}还差 ${required - m.stat[4]} ${TERMS.reliability.unit}`
        : c.cash < cost
          ? `认证需要 ${cost}${TERMS.cash.unit}，${TERMS.cash.zh}不足`
          : ''
  return { required, cost, reason, renewal, privateAudit, points: m ? auditPoints(c, m.sector) : 0 }
}
