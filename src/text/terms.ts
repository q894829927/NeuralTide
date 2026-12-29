export type Term = {
  zh: string
  en: string
  unit?: string
  tip: string
  forbidden?: readonly string[]
}

// 键是稳定的术语 ID。英文供本地化参考，显示名称不参与规则判断。
export const TERMS = {
  science: { zh: '科研', en: 'Research', unit: '点', tip: '研究技术和开展科研项目时消耗的资源。' },
  compute: { zh: '算力', en: 'Compute', unit: '点', tip: '训练模型和提供服务所需的计算资源。' },
  reliability: { zh: '可靠性', en: 'Reliability', unit: '分', tip: '模型属性之一，影响认证资格和发布事故风险。' },
  reputation: { zh: '声誉', en: 'Reputation', unit: '点', tip: '影响客户选择、投标评分和终局排名的公司属性。' },
  cash: { zh: '资金', en: 'Cash', unit: 'M', tip: '公司可支配的资金，M 表示百万。' },
  ap: { zh: '行动', en: 'Action points', unit: '点', tip: '本轮可用于安排计划的行动额度。' },

  spotPrice: {
    zh: '算力租价', en: 'Compute rental rate', unit: 'M/点',
    tip: '补租算力的基准单价。挂牌价按它的百分比计算，紧凑按钮可写「租价」。',
    forbidden: ['外部租价', '市价'],
  },
  serviceCost: {
    zh: '服务成本', en: 'Service cost', unit: 'M',
    tip: '为用户提供模型服务的成本，含版本维护费。', forbidden: ['服务费'],
  },
  upkeep: {
    zh: '设施维护费', en: 'Facility upkeep', unit: 'M',
    tip: '公司每轮维持集群、研究所、显卡、专项计划和中心等运转的支出。',
    forbidden: ['设施与运营', '设施费用', '运营费'],
  },
  contribution: { zh: '产品贡献', en: 'Product contribution', unit: 'M', tip: '产品收入减去服务成本。' },
  generalScore: { zh: '通用评测', en: 'General score', unit: '分', tip: '按领域固定权重计算的综合评分，用于招标门槛、部分研究指标和行业纪录。' },
  clientFit: { zh: '客户匹配', en: 'Customer fit', unit: '分', tip: '按当前买方的偏好计算的匹配分，直接影响市场份额。' },
  serviceReserve: { zh: '服务算力预留', en: 'Service compute reserve', unit: '点', tip: '按上轮调用量和单位服务成本预留，基础预留最多 13 点。模型托管和专业工作流另占算力。' },
  derivative: { zh: '衍生模型', en: 'Derivative model', tip: '在已有模型的基础上继续训练得到的新模型。你可以使用自研模型或同行开放的权重。' },
  productBalance: { zh: '产品结余', en: 'Product surplus', unit: 'M', tip: '产品收入扣除服务成本、工资和设施维护费后的余额。' },
  operatingProfit: {
    zh: '营业利润', en: 'Operating profit', unit: 'M',
    tip: '本轮经营收入扣除经营支出和分红后的利润。含算力出租净收入，不含售卡收入。',
  },
  netCash: { zh: '资金净变化', en: 'Net change in cash', unit: 'M', tip: '期末资金与期初资金的差额，计入经营和其他收支。' },
  autoPricing: { zh: '自动定价', en: 'Automatic pricing', tip: '系统按选定的定价策略调整产品报价。', forbidden: ['自动报价'] },
  pricingPolicy: { zh: '定价策略', en: 'Pricing policy', tip: '决定产品如何定价的规则。', forbidden: ['报价策略'] },
  flagshipPrice: {
    zh: '旗舰价', en: 'Flagship price', unit: '¥',
    tip: '部分客户愿为达标旗舰接受的较高报价。超出部分才计入常规加价影响。',
  },

  bidBonus: { zh: '竞拍加成', en: 'Bid bonus', unit: '分', tip: '竞拍算力或竞聘人才时，加在出价上的分数。', forbidden: ['竞拍评分'] },
  tenderScore: { zh: '投标评分', en: 'Tender score', unit: '分', tip: '招标大厅比较合格投标方案时使用的总分。' },
  cityScore: { zh: '评标分', en: 'City bid score', unit: '分', tip: '城市分部申请的竞争得分。' },
  expertRenewal: { zh: '专家续约', en: 'Expert contract renewal', tip: '原公司与在职专家续签合约。', forbidden: ['专家留任'] },

  sector: { zh: '领域', en: 'Market sector', tip: '按客户需求划分的产品市场。', forbidden: ['赛道'] },
  eraShift: { zh: '时代变革', en: 'Era transition', tip: '行业研究取得突破，进入下一个产业阶段。', forbidden: ['技术革命'] },
  civic: { zh: '治理', en: 'Governance', unit: '点', tip: '通过认证、合作和参与议会等方式积累的胜利路线分。' },
  agiTrial: { zh: 'AGI 试验', en: 'AGI trial', tip: '检验模型能力、推进通用人工智能研究的公开试验。', forbidden: ['通用试验'] },
  certification: { zh: '可靠性认证', en: 'Reliability certification', tip: '为符合可靠性要求的在售模型版本申请的认证。', forbidden: ['自研认证'] },
  openWeights: { zh: '开放权重', en: 'Open weights', tip: '公开模型权重，让其他公司从下一轮起也能用它训练衍生模型。自用无需公开。' },
  openHosting: { zh: '开源托管', en: 'Open-source hosting', tip: '开放模型权重并向用户收取托管费的许可方式。' },
  modelHosting: { zh: '模型托管', en: 'Model hosting', tip: '托管同行的开放模型，按约定与原作者分成。' },
  proWorkflow: { zh: '专业工作流', en: 'Professional workflow', tip: 'Anthropic 为已认证的办公或编程 API 提供的企业专享服务。' },
  researchCenter: { zh: '研发中心', en: 'Research center', tip: '提供科研和额外训练数据的专项中心。' },
  reviewCenter: { zh: '评测中心', en: 'Evaluation center', tip: '降低事故风险，提高新模型可靠性和投标评分的专项中心。', forbidden: ['审查中心'] },
  devCenter: { zh: '开发者中心', en: 'Developer center', tip: '提高开源吸引力并放宽社区项目设备限制的专项中心。' },
  supercomputeCenter: { zh: '超算中心', en: 'Supercomputing center', tip: '增加常驻算力、降低服务成本的专项中心。' },
  noExtraCost: { zh: '无额外算力与成本', en: 'No additional compute or cost', tip: '与标准训练相比，不增加算力需求和训练成本。', forbidden: ['额外开销为零', '零额外开销'] },
} as const satisfies Record<string, Term>

export type TermId = keyof typeof TERMS
export function term(id: TermId, language: 'zh' | 'en' = 'zh') {
  return TERMS[id][language]
}
