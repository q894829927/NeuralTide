import type { Match, News, Decision, Round, Tender, License } from './types'
import { phaseInfo, sectorMultiplier } from './industry'
import { CASES } from './dossiers'
import { yearEntry, ORIGINAL_FUTURE, REVISED_FUTURE, FOUNDRY } from './future'
import { GROWTH, MATURE } from './board'
import { ascendFactory, canSell, factory, metCardTarget } from './gpu'
import { rng, pick, shuffled, range, clamp, round, sum } from './math'
import { yearOf, eraAt, lengthOf, firstTurnOf, LAST_REAL } from './history'
import { gridPressure, inferenceReserve, publicDemand } from './cloud'
import { SECTORS, TALENTS, RULES } from './catalog'
export const NEWS: News[] = [
  { title: '工厂升级质检设备', text: '工厂集中改造检测线，工业视觉需求增加 55%。', sector: 0, factor: 1.55 },
  { title: '手机搜索竞争加剧', text: '手机厂商争夺默认搜索入口，搜索助手需求增加 50%。', sector: 1, factor: 1.5 },
  { title: '创作者开拓海外市场', text: '小型工作室批量采购创作工具，创意内容需求增加 65%。', sector: 2, factor: 1.65 },
  { title: '办公软件集中采购', text: '企业批量更新办公软件，企业办公需求增加 60%。', sector: 3, factor: 1.6 },
  {
    title: '高校采购季',
    text: '科研编程需求增加 60%。各公司本轮训练的新模型推理能力提高 3 分。',
    sector: 4,
    factor: 1.6,
    perk: { stat: [0, 0, 3, 0, 0] },
  },
  { title: '芯片供应增加', text: '芯片和云算力价格下调 28%。', chip: 0.72 },
  { title: '芯片供货延误', text: '芯片和云算力价格上涨 38%。', chip: 1.38 },
  { title: '开源平台补贴', text: '开源模型对客户的吸引力提高 30%。', perk: { open: 0.3 } },
  { title: '企业收紧数据权限', text: '私有部署收入提高 28%，其他渠道的收入不受影响。', perk: { license: 0.28 } },
  { title: '重要论文公开', text: '本轮研究技术所需的科研减少 15%。', perk: { research: 0.15 } },
  { title: '云平台优化调度', text: '各公司的单位服务成本降低 28%。', perk: { serve: 0.28 } },
  {
    title: '开发者大会',
    text: '所有公司的产品吸引力提高 15%，创意内容需求增加 20%。',
    sector: 2,
    factor: 1.2,
    perk: { sales: 0.15 },
  },
  { title: '夜间错峰用电', text: '机房在用电低谷时段开放闲置设备，每家公司本轮多出 5 点可用算力。', perk: { extraGpu: 5 } },
  { title: '区域电力检修', text: '服务成本上浮 18%，算力租价上涨 12%。', chip: 1.12, perk: { serve: -0.18 } },
  { title: '可靠性评测集公开', text: '研究团队公布了测试样本，本轮训练的新模型可靠性提高 6 分。', perk: { stat: [0, 0, 0, 0, 6] } },
  {
    title: '海外订单回落',
    text: '工业视觉需求下降 30%。更多企业选择在本地运行模型，私有部署收入提高 15%。',
    sector: 0,
    factor: 0.7,
    perk: { license: 0.15 },
  },
  {
    title: '问答应用降温',
    text: '搜索助手需求下降 25%。高校提供研究资助，每家公司本轮多得 3 点科研。',
    sector: 1,
    factor: 0.75,
    perk: { lab: 3 },
  },
  { title: '训练框架更新', text: '新版框架优化了反向传播算法，本轮基础训练成本降低 15%。', perk: { train: 0.15 } },
  {
    title: '跨国合作项目',
    text: '企业办公需求增加 35%，所有公司的投标评分提高 3 分。',
    sector: 3,
    factor: 1.35,
    perk: { tender: 3 },
  },
  {
    title: '编程竞赛开幕',
    text: '科研编程需求增加 45%。各公司本轮训练的新模型效率提高 4 分。',
    sector: 4,
    factor: 1.45,
    perk: { stat: [0, 0, 0, 4, 0] },
  },
]
export const DECISIONS: Decision[] = [
  {
    title: '意外的实验发现',
    text: '实习生在训练日志里发现了异常。论文投稿明天截止，团队还来得及复核一次。',
    options: [
      { name: '加班复核', detail: '资金 −6M，科研 +12', cash: -6, science: 12 },
      { name: '开源实验记录', detail: '生态 +3，声誉 +2', eco: 3, rep: 2 },
      { name: '授权给供应商', detail: '资金 +10M', cash: 10 },
    ],
  },
  {
    title: '临时空出的算力',
    text: '有客户临时退单。云服务商愿意折价出租这批算力，条件是天亮前答复。',
    options: [
      { name: '接下算力', detail: '资金 −4M，3 轮算力 +6', cash: -4, gpu: 6 },
      { name: '转介同行', detail: '声誉 +4', rep: 4 },
      { name: '帮忙调试', detail: '资金 +7M，科研 +3', cash: 7, science: 3 },
    ],
  },
  {
    title: '匿名评测',
    text: '匿名评测中有个模型的得分异常高，合作团队要求复测。',
    options: [
      { name: '独立审查', detail: '资金 −4M，声誉 +6', cash: -4, rep: 6 },
      { name: '公开误差样本', detail: '科研 +5，生态 +2', science: 5, eco: 2 },
      { name: '暂缓参评', detail: '资金 +8M，声誉 −1', cash: 8, rep: -1 },
    ],
  },
  {
    title: '母校筹建研究中心',
    text: '校友来信，邀请你的公司参与筹建联合研究中心。',
    options: [
      { name: '捐建实验室', detail: '资金 −10M，科研 +16', cash: -10, science: 16 },
      { name: '开设公开课', detail: '声誉 +2，生态 +3', rep: 2, eco: 3 },
      { name: '交换实习名额', detail: '科研 +6，声誉 +1', science: 6, rep: 1 },
    ],
  },
  {
    title: '发布会的最后五分钟',
    text: '上一位嘉宾提前结束了发言。发布会还剩五分钟，主持人请你安排这段时间。',
    options: [
      { name: '演示新品', detail: '全领域品牌 +4', brand: 4 },
      { name: '介绍技术细节', detail: '科研 +4，声誉 +3', science: 4, rep: 3 },
      { name: '让给合作伙伴', detail: '资金 +10M', cash: 10 },
    ],
  },
  {
    title: '开发文档翻译计划',
    text: '社区志愿者准备把开发文档翻译成六种语言，想请公司帮忙。',
    options: [
      { name: '支付翻译费', detail: '资金 −5M，生态 +5', cash: -5, eco: 5 },
      { name: '派工程师协助', detail: '科研 −4，全领域品牌 +6', science: -4, brand: 6 },
      { name: '整理词表', detail: '科研 +5，生态 +1', science: 5, eco: 1 },
    ],
  },
  {
    title: '旧服务器的去向',
    text: '仓库要腾空，里面存放的旧服务器还能用。你打算怎么处理？',
    options: [
      { name: '拆解回收', detail: '资金 +11M', cash: 11 },
      { name: '捐赠社区', detail: '生态 +2，声誉 +3', eco: 2, rep: 3 },
      { name: '改造为实验集群', detail: '3 轮算力 +4，科研 +5', gpu: 4, science: 5 },
    ],
  },
  {
    title: '提前收工的一周',
    text: '团队提前一周完成了这期任务。空出来的时间怎么安排？',
    options: [
      { name: '举办黑客松', detail: '科研 +8，生态 +1', science: 8, eco: 1 },
      { name: '走访大客户', detail: '资金 +4M，全领域品牌 +3', cash: 4, brand: 3 },
      { name: '全员充电', detail: '声誉 +4，科研 +2', rep: 4, science: 2 },
    ],
  },
  {
    title: '附带条件的投资',
    text: '天使投资人愿意出资，条件是用自己的名字为发布会冠名。',
    options: [
      { name: '接受冠名', detail: '资金 +17M，声誉 −4', cash: 17, rep: -4 },
      { name: '换成联合赞助', detail: '资金 +6M，生态 +2', cash: 6, eco: 2 },
      { name: '独立发布', detail: '全领域品牌 +3，声誉 +1', brand: 3, rep: 1 },
    ],
  },
  {
    title: '跨海光缆接通',
    text: '园区首批高速端口已经开通。哪个项目先用？',
    options: [
      { name: '支持远程训练', detail: '3 轮算力 +5，科研 +3', gpu: 5, science: 3 },
      { name: '赞助镜像站', detail: '生态 +4', eco: 4 },
      { name: '拓展海外客户', detail: '全领域品牌 +5', brand: 5 },
    ],
  },
]
const SIDE_COUNT = DECISIONS.length
// 旧档 0–28 的来信及三个选项保持原义。新议题只追加，生成新回合时优先同年新版。
DECISIONS.push(...CASES, ...ORIGINAL_FUTURE, ...REVISED_FUTURE, ...GROWTH, ...MATURE)

// 使用期初公司，不能因本轮先排了转型或出售集群而改变已经选中的方案。
export function decisionFor(g: Match, id: number): Decision | undefined {
  const event = DECISIONS[g.env.decision]
  if (event?.options[0].capacityInvestment !== 'dataCenter') return event
  const c = g.companies[id]
  if (factory(c) || ascendFactory(g, c) || (metCardTarget(c) && canSell(c, g)))
    return { ...event, options: [FOUNDRY, ...event.options.slice(1)] }
  return event
}
const CLIENTS = [
  [
    ['白鹭精工', '瑕疵检测'],
    ['北桥物流', '仓库分拣'],
    ['经纬设备', '装配定位'],
    ['远湾船务', '货物盘点'],
  ],
  [
    ['问路地图', '语义导航'],
    ['文津书库', '馆藏检索'],
    ['风铃电商', '商品搜索'],
    ['桥语翻译', '跨语问答'],
  ],
  [
    ['浮岛动画', '分镜预览'],
    ['夏禾唱片', '专辑封面'],
    ['鹿角传媒', '广告创意'],
    ['蓝鲸出版', '绘本制作'],
  ],
  [
    ['海港电信', '客服工单'],
    ['初阳商社', '会议记录'],
    ['桥港集团', '文档归档'],
    ['溪山物业', '合同检索'],
  ],
  [
    ['新港大学', '研究助理'],
    ['方格软件', '代码审查'],
    ['凌云实验室', '实验规划'],
    ['赤道天文台', '数据分析'],
  ],
]
export const barAt = (year: number) =>
  31 + (Math.min(year, 2025) - 2012) * 2.85 + Math.max(0, year - 2025) * 1.9
export function isCongress(g: Match) {
  const next = yearOf({ ...g, turn: g.turn + 1 })
  return g.turn + 1 < lengthOf(g) && eraAt(next) !== eraAt(yearOf(g))
}
function annualDecision(g: Match) {
  const year = yearOf(g)
  return g.turn === firstTurnOf(g, year) ? DECISIONS.findLastIndex((d) => d.year === year) : -1
}
function boardAgenda(g: Match) {
  const { seed, speed } = g.config
  const annual = annualDecision(g)
  if (annual >= 0) return annual
  const trigger = speed === 1 ? 2 : speed === 2 ? 3 : 4
  if (g.turn % trigger !== 1 || isCongress(g)) return -1
  const year = yearOf(g)
  if (year < 2018)
    return shuffled(range(SIDE_COUNT), rng(seed + '/decision'))[Math.floor(g.turn / trigger)]

  // 只数本阶段真正发过的临时来信，跳过年度会议和议会占用的轮次。无需保存抽取历史。
  const mature = year > LAST_REAL
  const start = firstTurnOf(g, mature ? LAST_REAL + 1 : 2018)
  let index = 0
  for (let turn = 1; turn < g.turn; turn += trigger) {
    if (turn < start) continue
    const past = { ...g, turn }
    if (annualDecision(past) < 0 && !isCongress(past)) index++
  }
  const deck = shuffled(mature ? MATURE : GROWTH, rng(seed + (mature ? '/mature' : '/growth')))
  return DECISIONS.indexOf(deck[index])
}
function congressBallot(g: Match) {
  const draw = rng(g.config.seed + '/congress/' + g.turn)
  const ordinary = Object.keys(RULES).filter(
    (k) => k !== g.rule && k !== 'balance' && k !== 'review' && k !== 'buffer'
  )
  const ballot = shuffled(ordinary, draw).slice(0, 3)
  // 风险过高时优先救市。其余局势议案共享一席，已有政策不重复上会。
  if (g.industry.risk >= 60 && g.rule !== 'buffer') {
    ballot[0] = 'buffer'
  } else if (yearOf(g) >= 2022) {
    const mixed = g.companies.some((c) => c.cluster >= 3) && g.companies.some((c) => c.cluster < 3)
    const incident = g.companies.some((c) =>
      [...c.models, ...c.retired].some((m) => m.incident && g.turn - m.released <= 4)
    )
    const flagship = g.companies.some((c) => c.models.some((m) => m.size === 3 && !m.certified))
    const balance = mixed && g.rule !== 'balance'
    const review = (incident || flagship) && g.rule !== 'review'
    if (review && (incident || !balance || draw() < 0.5)) ballot[0] = 'review'
    else if (balance) ballot[0] = 'balance'
  }
  return ballot
}
export function createRound(g: Match): Round {
  const {
      turn: t,
      config: { seed, seats, scenario },
    } = g,
    year = yearOf(g)
  const random = rng(seed + '/round/' + t)
  const news = shuffled(range(NEWS.length), rng(seed + '/events/' + Math.floor(t / NEWS.length)))[
    t % NEWS.length
  ]
  const event = NEWS[news],
    focus = yearEntry(year)[3]
  // 以同一时间点的产业规模校正玩家人数。热度和上一轮价格变化都参与需求。
  const demand = SECTORS.map((s, i) => {
    const growth = Math.min(1.28, (year - 2012) / 13)
    const interest = (s.interest + growth * s.growth) * phaseInfo(g).demand * sectorMultiplier(g, i)
    const trend = 1 + 0.12 * Math.sin(t * 0.83 + i * 3 + g.demandBase[i] * 11)
    const scenarioBoost = scenario === 'enterprise' && (i === 0 || i === 3) ? 1.35 : 1
    const hasProduct = g.companies.flatMap((c) => c.models.filter((m) => m.sector === i))
    const priceChange = hasProduct.length
      ? clamp((1 - sum(hasProduct.map((m) => m.price)) / hasProduct.length / s.price) * 0.25, -0.1, 0.15)
      : 0
    return round(
      (4.7 * seats + 5) *
        interest *
        g.demandBase[i] *
        trend *
        (0.9 + 0.2 * random()) *
        (i === focus ? 1.2 : 1) *
        (event.sector === i ? event.factor! : 1) *
        scenarioBoost *
        (g.expansion?.sector === i && g.expansion.turn + 1 === t ? 1.15 : 1) *
        (1 + priceChange)
    )
  })
  const usage = sum(g.companies.map((c) => c.models.reduce((s, m) => s + m.size, 0))) / seats
  const supply =
    phaseInfo(g).cost *
    gridPressure(g) *
    (0.91 + random() * 0.2 + Math.min(0.25, usage * 0.021)) *
    (event.chip || 1)
  const hardware = round(supply),
    spot = round((scenario === 'winter' ? 3.8 : 2.8) * supply)
  const employed = g.companies.flatMap((c) => c.team.map((e) => e.talent))
  const talent = shuffled(
    range(TALENTS.length).filter((i) => !employed.includes(i)),
    random
  ).slice(0, seats <= 3 ? 2 : seats >= 7 ? 4 : 3)
  const lot = 5 + Math.floor(random() * 5),
    floor = Math.round(lot * 1.25 * hardware)
  const tenders = shuffled(range(5), random)
    .slice(0, seats >= 7 ? 4 : seats >= 5 ? 3 : 2)
    .map((sector, id): Tender => {
      const [client, description] = pick(CLIENTS[sector], random)
      const bonus = pick<License>(
        sector === 0 || sector === 3 ? ['private', 'private', 'api', 'open'] : ['api', 'open', 'private'],
        random
      )
      const threshold = Math.floor(barAt(year) - 5 + random() * 9)
      return {
        id,
        sector,
        client,
        description,
        bonus,
        threshold,
        reward: Math.round(15 + random() * 8 + (year - 2012) * 0.6),
      }
    })
  const ballot = isCongress(g) ? congressBallot(g) : []
  return {
    infrastructure: publicDemand(g),
    inference: g.companies.map(inferenceReserve),
    news,
    demand,
    hardware,
    spot,
    lot,
    floor,
    talent,
    tenders,
    ballot,
    decision: boardAgenda(g),
  }
}
