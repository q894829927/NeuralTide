import type { Company, Decision, Match, Model } from './types'
import { AGI_STAGE, HISTORY, LAST_REAL } from './history'
import { auditLine } from './products'
import { round, rng } from './math'

// 逐年开会，议题同时影响领域热度。
export const FUTURE: Decision[] = [
  {
    year: 2027,
    title: '超长任务的账单',
    text: '客户只愿按完成的结果付费，长达数小时的自主运行却占满了服务器。',
    options: [
      { name: '预购闲时算力', detail: '资金 −12M，3 轮算力 +12', cash: -12, gpu: 12 },
      { name: '发布调度器', detail: '科研 +9，生态 +3', science: 9, eco: 3 },
      { name: '承诺透明账单', detail: '治理 +4，全领域品牌 +3', civic: 4, brand: 3 },
    ],
  },
  {
    year: 2028,
    title: '跨城港口调度',
    text: '港口邀请多家公司联合优化调度方案，跨城数据该如何交换成了争论焦点。',
    options: [
      { name: '建立互认规则', detail: '资金 −10M，治理 +6，声誉 +3', cash: -10, civic: 6, rep: 3 },
      { name: '分区运营', detail: '资金 +20M，全领域品牌 +1', cash: 20, brand: 1 },
      { name: '共享模拟器', detail: '科研 +8，生态 +4', science: 8, eco: 4 },
    ],
  },
  {
    year: 2029,
    title: '模拟世界的偏差',
    text: '一套物流系统在仿真环境里表现稳定，到了真实码头却认错了反光的货柜，客户要求给出解释。',
    options: [
      { name: '补采夜间样本', detail: '资金 −9M，科研 +22', cash: -9, science: 22 },
      { name: '公开失效样本', detail: '治理 +3，生态 +4', civic: 3, eco: 4 },
      { name: '追加服务保障', detail: '资金 −8M，全领域品牌 +10', cash: -8, brand: 10 },
    ],
  },
  {
    year: 2030,
    title: '没有标准答案的考试',
    text: '行业联合制定跨任务评测。有人提议保密题库，有人担心评测会被少数公司控制。',
    options: [
      { name: '独立公证题库', detail: '治理 +5，科研 +5', civic: 5, science: 5 },
      { name: '建设公共基准', detail: '资金 −12M，生态 +7，声誉 +2', cash: -12, eco: 7, rep: 2 },
      { name: '投资测试设施', detail: '资金 −8M，科研 +15，3 轮算力 +6', cash: -8, science: 15, gpu: 6 },
    ],
  },
  {
    year: 2031,
    title: '联合成果的归属',
    text: '一家研究团队借助多家公司的工具做出了亮眼设计，第一笔授权费该归谁？',
    options: [
      { name: '共建开源项目', detail: '生态 +6，科研 +4', eco: 6, science: 4 },
      { name: '平分收益', detail: '治理 +4，资金 +12M', civic: 4, cash: 12 },
      { name: '一次性买断', detail: '资金 +32M，声誉 −5', cash: 32, rep: -5 },
    ],
  },
  {
    year: 2032,
    title: '算法的解释权',
    text: '城市管理者要求在关键决策中保留人工复核的入口，并允许居民查看记录。',
    options: [
      { name: '开放审计工具', detail: '治理 +5，生态 +3', civic: 5, eco: 3 },
      { name: '开发解释模块', detail: '科研 +17，声誉 +2', science: 17, rep: 2 },
      { name: '提供本地服务', detail: '资金 +22M，全领域品牌 +3', cash: 22, brand: 3 },
    ],
  },
  {
    year: 2033,
    title: '无人值守实验室',
    text: '自动化科研设施只剩最后一间实验室，学界、企业和公共机构都在争相申请。',
    options: [
      { name: '支持基础研究', detail: '科研 +24', science: 24 },
      { name: '社区共享', detail: '生态 +6，治理 +2', eco: 6, civic: 2 },
      { name: '承接商用实验', detail: '资金 +25M，3 轮算力 +6', cash: 25, gpu: 6 },
    ],
  },
  {
    year: 2034,
    title: '跨境服务公约',
    text: '新一代模型服务准备推向海外市场，合作方请你敲定优先投入的交付方式。',
    options: [
      { name: '参与互认', detail: '治理 +6，声誉 +3', civic: 6, rep: 3 },
      { name: '开放语言包', detail: '生态 +5，全领域品牌 +4', eco: 5, brand: 4 },
      { name: '先建海外节点', detail: '3 轮算力 +12，科研 +10', gpu: 12, science: 10 },
    ],
  },
  {
    year: 2035,
    title: '留给下一代的接口',
    text: '董事会商议公司的长远布局，最后一笔专项预算只能投给一个项目。',
    options: [
      { name: '资助研究员', detail: '科研 +20，声誉 +4', science: 20, rep: 4 },
      { name: '设立公共信托', detail: '生态 +4，治理 +4', eco: 4, civic: 4 },
      { name: '签订长期授权', detail: '资金 +32M，全领域品牌 +4', cash: 32, brand: 4 },
    ],
  },
]
export function yearEntry(year: number): readonly [string, string, string, number] {
  if (year <= LAST_REAL) return HISTORY[year - 2012]
  const i = year - LAST_REAL - 1,
    d = FUTURE[i]
  return [d.title, d.text, '', [1, 0, 0, 4, 4, 3, 4, 1, 2][i]]
}
export const TRIALS = [
  {
    name: '跨域迁移',
    desc: '在陌生任务上综合处理图文、推理和审校。',
    formula: '四项能力均值 × 70% + 最弱项 × 30%（不计效率）',
    base: 57,
    value: (m: Model) => {
      const [v, l, r, , s] = m.stat
      return (v + l + r + s) * 0.175 + Math.min(v, l, r, s) * 0.3
    },
  },
  {
    name: '长程自主',
    desc: '在有限计算预算下，完成连续、多步的工作。',
    formula: '推理 45% + 语言 30% + 效率 25%',
    base: 65,
    value: (m: Model) => m.stat[2] * 0.45 + m.stat[1] * 0.3 + m.stat[3] * 0.25,
  },
  {
    name: '协作可靠性',
    desc: '在团队中处理指令冲突，保持结果可追溯。',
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
    : m.provider !== undefined ? '托管模型不能申请可靠性认证'
    : m.certified
      ? '版本已认证'
      : m.stat[4] < required
        ? '可靠性还差 ' + (required - m.stat[4]) + ' 点'
        : c.cash < cost
          ? '认证需要 ' + cost + 'M，资金不足'
          : ''
  return { required, cost, reason, renewal, privateAudit, points: m ? auditPoints(c, m.sector) : 0 }
}
