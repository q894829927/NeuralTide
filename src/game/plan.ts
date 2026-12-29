import { term } from '../text/terms'
import { availableHosts, deliveryIncome, inStudio, panguProject, platformFee, platformLoad, repeatAudit, smallPartner } from './traits'
import { industrialVision,promotionPartner,applyPricing,CENTERS,CENTER_PRICE,centerReason,feedback,PRICING,ratedQuality } from './products'
import {openSeats,recruitReason} from './recruitment'
import { frozen } from './review'
import {programTitle,programReason,reconcile,recommendedModel,communityJobs,canMeetDevelopers} from './programs'
import { cloudServer, deviceAdaptation, dgxFree, localDevice, migrationSource, operationReady, pivotNote,
  PRIVATE_CLOUD_LOAD, PROJECT_BONUS, RESEARCH_MATCH, serviceLoad, SWARM_COST, swarmReason, swarmUsed } from './pivots'
import { ORIGINS, originStep } from './origins'
import { cardReason, canSupplyAtlas, canDesignAtlas, ascendFactory, canSell, cardTerms, cardUses, factory, researchGeneration, GPU_RESEARCH, listing, quoteReason, cardName, supplyTarget, SLOTS, sellerName, specs } from './gpu'
import { MOVES, statementReason, estranged, hostileOrder, dispute, pactBetween, canRenewPact } from './relations'
import { CLOUD_RATES, FREE_HOST_LIMIT, idleCompute } from './cloud'
import { AGI_STAGE, lengthOf } from './history'
import { CITIES, cityOffer } from './cities'
import { TRIALS, trialInfo, TRIAL_COST, auditInfo } from './future'
import { financeOffer, era, FORMATS, FRONTS, transitionalFree } from './industry'
import { DOSSIERS } from './dossiers'
import { TECH, techInfo, PAPERS, paperInfo, knows } from './research'
import { clamp, round, safeName, sum } from './math'
import { effects, buildModel, openBases, METHODS, ARCH, toolOk, projectReason, projectFee, projectName } from './economy'
import { SECTORS, ROUTE_KEYS, RULES, POLICIES, PACTS, TALENTS, LICENSE } from './catalog'
import { decisionFor } from './world'
import type { Match, Company, Plan, Action, Design, Tender, Model } from './types'

export const AP = 3
export const MAX_ORDERS = 18
export const TENURE = 5
export const LEASE = 3
export const METRIC = { consult: 13, study: 10, studyCost: 7, meetup: 9, promo: 7 }
export const MEETUP_SAVING = 6
export const meetupCost = (c: Company) =>
  METRIC.meetup - (c.faction === 15 && c.pivot >= 0 && c.meetupCredit ? MEETUP_SAVING : 0)
const FREE = new Set([
  'pricing',
  'privateCloud',
  'swarm',
  'routing',
  'retain',
  'program',
  'quote',
  'withdraw',
  'price',
  'retire',
  'accept',
  'propose',
  'vote',
  'choice',
])
export function actionCost(a: Action, g?: Match, c?: Company, rows: Plan['rows'] = []) {
  if (a.kind === 'project' && a.hearing) return 2
  if (FREE.has(a.kind) || (g && transitionalFree(g, a))) return 0
  if (a.kind === 'statement' && (a.move !== 'denounce' || (g && c && dispute(g, c.id, a.to)))) return 0
  if (c && g) {
    if (dgxFree(g,c,a,rows) || (a.kind === 'launch' && deviceAdaptation(g, c, a.design))) return 0
    if (
      a.kind === 'promote' &&
      c.faction === 0 &&
      c.models.some((m) => m.sector === a.sector && m.released === g.turn && m.license === 'api')
    )
      return 0
    if (a.kind === 'listModel' && c.faction === 21 && c.pivot === 1) {
      const src = availableHosts(g,c).find(m => m.id === a.source)
      if (src && c.models.some(m => m.provider !== undefined && m.sector !== src.sector)) return 0
    }
    if (a.kind === 'audit' && c.faction === 20 && c.models.some(m => m.sector === a.sector && repeatAudit(g, c, m))) return 0
    if (a.kind === 'trial' && c.faction === 1 && c.proofs.length === 0) return 0
    if (
      a.kind === 'release' &&
      c.faction === 2 &&
      c.models.some((m) => m.sector === a.sector && m.released <= g.turn - 2)
    )
      return 0
    if (a.kind === 'host' && c.faction === 6 && a.units <= FREE_HOST_LIMIT && (c.openCount > 0 || c.models.some((m) => m.license === 'private'))) return 0
    if (a.kind === 'publishArchive' && c.faction === 15) return 0
    if (a.kind === 'center' && industrialVision(c)) return 0
  }
  return 1
}
const legalInt = (i: number, min: number, max: number) => Number.isInteger(i) && i >= min && i <= max
const validKey = (s: string, o: object) => typeof s === 'string' && Object.hasOwn(o, s)
export const activePacts = (g: Match, id: number) => g.pacts.filter((p) => p.from === id || p.to === id)
export const TENDER_RATE = 0.42
export function tenderScore(g: Match, c: Company, o: Tender, discount: number, showcase = false, swarm = false) {
  const m = c.models.find((m) => m.sector === o.sector)
  const client = m && panguProject(c,m) ? m.benchmark : undefined
  const caseBonus = client && discount < 30 ? 10 : 0
  const scoredDiscount = discount + (showcase ? caseBonus : 0)
  const projectBonus = swarm && !swarmReason(c, o.sector) ? PROJECT_BONUS : 0
  const value = m
    ? round(
        ratedQuality(m) -
          (g.turn - (c.lastPenalty ?? -10) <= 3 ? 6 : 0) +
          (m.license === o.bonus ? 6 : 0) +
          (m.certified ? 3 : 0) +
          c.rep * 0.095 +
          scoredDiscount * TENDER_RATE + projectBonus +
          effects(g, c).tender
      )
    : 0
  const reward = Math.round(o.reward * (1 - discount / 100))
  return {
    m,
    client,
    casePoints: caseBonus * TENDER_RATE,
    scoredDiscount,
    value,
    reward,
    reason: !m
      ? '需有在售的' + SECTORS[o.sector].name + '模型'
      : ratedQuality(m) < o.threshold
        ? '模型评测未达标'
        : '',
  }
}
function designError(g: Match, c: Company, d: Design): string {
  if (!d || typeof d.name !== 'string' || !d.name || safeName(d.name, 24) !== d.name)
    return '请填写 1 至 24 个字符的模型名称'
  if (
    !legalInt(d.sector, 0, 4) ||
    !legalInt(d.size, 0, 3) ||
    !legalInt(d.price, 3, 28) ||
    !validKey(d.license, LICENSE)
  )
    return '模型配置超出范围'
  if (
    !Array.isArray(d.data) ||
    d.data.length !== 4 ||
    !d.data.every((n) => legalInt(n, 0, 11)) ||
    sum(d.data) < 8 ||
    sum(d.data) > 8 + feedback(g, c).available
  )
    return '需分配 8 份基础数据，可追加 ' + feedback(g, c).available + ' 份'
  if (
    !ARCH.some((x) => x.id === d.arch && toolOk(x, c)) ||
    !METHODS.some((x) => x.id === d.method && toolOk(x, c))
  )
    return '需要先研究该架构或方法'
  if (d.operation !== undefined && (d.operation !== true || !operationReady(g,c,d) || d.data[2] < 2))
    return '上轮须研究语言或推理技术，或完成交叉研究。本轮仅首款办公或编程模型可做操作训练，需至少 2 份逻辑数据'
  if (d.base !== undefined && !openBases(g, c).some((x) => x.id === d.base)) return '此基础模型不可用'
  return ''
}
function apply(g: Match, p: Plan, a: Action) {
  if (!a || typeof a.kind !== 'string') return '无效指令'
  const c = p.me,
    cash = c.cash,
    science = c.science,
    ap = actionCost(a, g, c, p.rows)
  const done = p.rows.map((r) => r.action)
  const has = (key: Action['kind']) => done.some((o) => o.kind === key)
  if (p.rows.length >= MAX_ORDERS) return '计划已满'
  if (p.ap < ap) return p.ap ? '还需 ' + (ap - p.ap) + ' 点行动' : '行动点已用完'
  if (frozen(g, c) && ['bid', 'tender', 'recruit', 'city', 'project'].includes(a.kind))
    return '紧急融资后暂停一轮'
  if (g.turn + 1 >= lengthOf(g)) {
    if (a.kind==='supply'||a.kind==='quote'||a.kind==='buyCard')return '已到最后一轮，新订单来不及交付'
    if (a.kind==='propose')return '已到最后一轮，对方来不及答复'
  }
  const b = effects(g, c)
  // 同轮后续操作可能补齐常规前置或再上架产品，按行动发生时的条件记录特长。
  let advantage: string | undefined
  if (dgxFree(g,c,a,p.rows)) advantage = pivotNote(c, (a.kind === 'supply' ? '本次备货' : '自用与出租') + '省 1 点行动')
  const useSwarm = (sector: number) => {
    if (swarmUsed(p.rows)) return '每轮只能安排一次多智能体协作'
    const reason = swarmReason(c, sector)
    if (reason) return reason
    if (b.supply - p.used < SWARM_COST) return '协作还需 ' + SWARM_COST + ' 点可用算力'
    p.used += SWARM_COST
    return ''
  }
  let label = '',
    cost = 0
  if (
    ![
      'research',
      'launch',
      'price',
      'pricing',
      'routing',
      'retain',
      'bid',
      'tender',
      'release',
      'promote',
    ].includes(a.kind) &&
    has(a.kind)
  )
    return '每轮限一次'
  switch (a.kind) {
    case 'research': {
      if (!g.available.includes(a.tech)) return '此技术未进入本局路线'
      const tech = TECH[a.tech],
        q = techInfo(g, c, tech, b.research)
      if (q.reason) return q.reason
      if (a.publish !== undefined && (c.faction !== 1 || typeof a.publish !== 'boolean' || g.founders[a.tech]))
        return '只有谷歌 DeepMind 可为尚未首研的技术安排发表'
      label = '研究 ' + tech.name + (a.publish ? ' · 独立首研即发表' : '')
      if (c.faction === 11) {
        if (q.cross) advantage = '交叉研究「' + tech.name + '」免除 12% 额外消耗'
        if (q.cross) p.nextOperation = 6
        else if (tech.branch === 1 || tech.branch === 2) p.nextOperation ??= 3
      }
      c.science -= q.cost
      c.techs.push(tech.id)
      break
    }
    case 'reserveCluster': {
      if (c.faction !== 12) return '仅华为可预订集群扩建'
      if (has('expand') || has('sellCluster') || c.cluster >= 5) return '本轮无法预订扩建'
      if (g.turn + 1 >= lengthOf(g)) return '最后一轮来不及交付'
      cost = b.reservePrice
      label = '预订集群扩建至 ' + (c.cluster + 2) + ' 级 · 下轮交付'
      break
    }
    case 'refresh': {
      const m = c.models.find(m => m.sector === a.sector)
      if (c.faction !== 22 || !m || m.license !== 'private') return '仅 Cohere 的私有部署模型可更新知识库'
      if (m.released >= g.turn) return '本轮发布的版本要到下轮才能更新知识库'
      if (m.refreshed !== undefined) return '该版本已更新过知识库'
      cost = 4
      m.refreshed = g.turn
      label = '更新知识库 · ' + m.name
      break
    }
    case 'listModel': {
      const src = availableHosts(g, c).find(m => m.id === a.source)
      if (c.faction !== 21 || !src || !legalInt(a.price, 3, 28)) return '请选择可托管的同行开放模型和有效报价'
      if (done.some(o => ('sector' in o && o.sector === src.sector) ||
          (o.kind === 'tender' && g.env.tenders[o.id].sector === src.sector) ||
          (o.kind === 'city' && g.cities[o.index].sector === src.sector))) return '本轮已安排该领域行动'
      const previous = c.models.find(m => m.sector === src.sector)
      const other = c.models.filter(m => m.provider !== undefined && m.sector !== src.sector)
      if (other.length >= 2) return '最多同时托管 2 个领域，先下架其他托管版本'
      if (previous?.sourceId === src.id || previous?.released === g.turn) return '该领域已有相同模型或本轮已发布'
      if (previous) c.retired.push({ ...previous, retired: g.turn })
      cost = platformFee(c)
      const hosted: Model = {
        name: src.name, arch: src.arch, method: src.method, data: [...src.data], size: src.size, sector: src.sector,
        id: c.id + '-cloud-' + g.turn + '-' + src.sector, stat: [...src.stat], quality: src.quality, unit: src.unit,
        cost, compute: 0, license: 'api', provider: src.owner, sourceId: src.id, owner: c.id, price: a.price,
        released: g.turn, reach: 0, margin: 0,
      }
      c.models = c.models.filter(m => m.sector !== src.sector).concat(hosted)
      reconcile(c)
      const available = b.supply + b.reserved - g.env.inference[c.id] - platformLoad(c)
      if (available < Math.max(2, p.used - p.overflow)) return '托管预留算力不足，请调整训练或挂牌计划'
      label = '托管 ' + src.name + ' · 原作者分成 20%'
      break
    }
    case 'launch': {
      const d = a.design
      if (c.models.some(m => m.sector === d?.sector && inStudio(g,m))) return '专业制作锁价期间不能换代'
      if (c.models.some(m => m.sector === d?.sector && m.provider !== undefined && m.released === g.turn))
        return '该领域已安排托管'
      const err = designError(g, c, d)
      if (err) return err
      if (done.some((o) => o.kind === 'retire' && o.sector === d.sector))
        return '该领域已安排下架，请先撤销'
      if (done.some((o) => (o.kind === 'audit' || o.kind === 'trial') && o.sector === d.sector))
        return '该模型已送检，请先撤销'
      if (done.some((o) => o.kind === 'city' && g.cities[o.index].sector === d.sector))
        return '已用该模型申请设立分部'
      if (done.some((o) => o.kind === 'launch' && o.design.sector === d.sector)) return '同领域每轮只能发布一款'
      if (
        done.some(
          (o) =>
            (o.kind === 'price' ||
              o.kind === 'release' ||
              o.kind === 'pricing' ||
              o.kind === 'routing' ||
              o.kind === 'refresh' ||
              o.kind === 'promote') &&
            o.sector === d.sector
        )
      )
        return '该领域已调整旧版本，请先撤销'
      if (done.some((o) => o.kind === 'tender' && g.env.tenders[o.id].sector === d.sector))
        return '已用该模型投标，请先撤销投标'
      const m = buildModel(g, c, d, p.used, b)
      cost = m.cost
      if (cost > c.cash) return '训练还差 ' + Math.ceil(cost - c.cash) + 'M'
      const extra = Math.max(0, m.compute - Math.max(0, b.supply - p.used))
      if (extra && has('host')) return '已挂牌闲置算力，本轮不能同时补租'
      p.overflow += extra
      if (m.adapted) advantage = pivotNote(c,'跨领域适配省 1 点行动，免去可靠性扣减')
      if (m.operation) advantage = pivotNote(c, '操作训练 · 推理 +' + c.operationBonus + (m.data[3] < 2 ? '，可靠性 −4' : ''))
      if (migrationSource(c,d)) advantage = pivotNote(c,'基础训练成本再降 15%' + (m.migrated ? '，额外留住上轮 16% 的客户' : ''))
      const previous = c.models.find((x) => x.sector === m.sector)
      if (previous?.benchmark && m.license === 'private') m.benchmark = previous.benchmark
      if (previous) c.retired.push({ ...previous, retired: g.turn })
      c.models = c.models.filter((x) => x.sector !== m.sector).concat(m)
      p.used += m.compute
      reconcile(c)
      if(done.some(o=>o.kind==='program'&&o.service!=='off'&&o.sector===d.sector)&&!c.program)return '请先撤销这款产品的专项计划'
      c.count++
      c.best = Math.max(c.best, m.quality)
      if (m.license === 'open') {
        c.openCount++
        c.opened.push({ ...m })
      }
      label = '发布 ' + m.name + ' · ' + SECTORS[m.sector].short
      break
    }
    case 'retire': {
      const m = c.models.find((m) => m.sector === a.sector)
      if (!m) return '产品不在销售中'
      if (inStudio(g,m) || (m.provider !== undefined && m.released === g.turn)) return '请先撤销托管或等待锁价结束'
      if (done.some((o) => o.kind === 'city' && g.cities[o.index].sector === a.sector))
        return '已用该模型申请设立分部'
      if (
        done.some(
          (o) =>
            ('sector' in o && o.sector === a.sector) ||
            (o.kind === 'launch' && o.design.sector === a.sector) ||
            (o.kind === 'tender' && g.env.tenders[o.id].sector === a.sector)
        )
      )
        return '请先撤销与该产品相关的行动'
      c.retired.push({ ...m, retired: g.turn })
      c.models = c.models.filter((x) => x !== m)
      reconcile(c)
      label = '下架 ' + m.name
      break
    }
    case 'publishArchive': {
      const index = c.retired.findIndex((m) => m.id === a.model)
      if (index < 0) return '请先选择已下架的自研版本'
      const model = c.retired[index]
      if (model.provider !== undefined) return '托管模型不能开放权重'
      if (model.retired === g.turn) return '下架后的下一轮起可开放权重'
      if (model.license === 'open') return '该模型已开放权重'
      const released: Model = { ...model, license: 'open' }
      c.retired[index] = released
      c.opened.push(released)
      c.openCount++
      label = '开放旧版「' + model.name + '」的权重'
      break
    }
    case 'audit': {
      const m = c.models.find((m) => m.sector === a.sector)
      const info = auditInfo(g, c, m)
      if (!m || info.reason) return info.reason
      label = '可靠性认证 · ' + m.name
      cost = info.cost
      m.certified = true
      c.audits++
      if (!c.sectorsAudited.includes(m.sector)) c.sectorsAudited.push(m.sector)
      c.civic += info.points
      c.rep = clamp(c.rep + 1, 0, 100)
      break
    }
    case 'paper': {
      if (!legalInt(a.topic, 0, PAPERS.length - 1) || typeof a.published !== 'boolean')
        return '未知课题或发表方式'
      const info = paperInfo(g, c, a.topic)
      if (info.reason) return info.reason
      cost = info.cash
      c.science -= info.science
      c.papers.push({ topic: a.topic, published: a.published })
      c.tech += a.published ? 7 : 12
      if (a.published) {
        c.eco += 6
        c.rep = clamp(c.rep + 2, 0, 100)
      }
      label = (a.published ? '公开 ' : '内部 ') + PAPERS[a.topic].name
      break
    }
    case 'trial': {
      if (!legalInt(a.test, 0, TRIALS.length - 1)) return '试验项目不存在'
      const m = c.models.find((m) => m.sector === a.sector)
      const result = trialInfo(g, c, a.test, m)
      if (!m || result.reason) return result.reason
      cost = TRIAL_COST
      label = '试验 · ' + TRIALS[a.test].name
      c.proofs.push({ test: a.test, model: m.name, value: result.value, turn: g.turn })
      c.tech += 5
      c.civic += 2
      c.rep = clamp(c.rep + 2, 0, 100)
      break
    }
    case 'center': {
      const reason=centerReason(g,c,a.option)
      if(reason)return reason
      cost=CENTER_PRICE
      label=(c.center?'改建':'建设')+CENTERS[a.option].name
      c.center=a.option
      c.centerTurn=g.turn
      break
    }
    case 'pricing':
    case 'routing':{
      const m=c.models.find(m=>m.sector===a.sector)
      if(!m)return '请先发布对应模型'
      if(done.some(o=>o.kind===a.kind&&'sector' in o&&o.sector===a.sector))return '该领域已安排此行动'
      if(a.kind==='pricing'){
        if(inStudio(g,m))return '专业制作锁价中'
        if(a.policy==='studio'){
          if(c.faction!==24 || m.sector!==2 || m.license!=='api')return '仅 Runway 创意内容 API 可选专业制作'
          if(c.program?.sector===2 && c.program.service==='free')return '请先停止免费体验'
          m.lockedUntil=g.turn+2
        }
        if(!validKey(a.policy,PRICING))return `无效的${term('pricingPolicy')}`
        if((m.pricing??'manual')===a.policy)return `${term('pricingPolicy')}未改变`
        m.pricing=a.policy
        label=m.name+' · '+PRICING[a.policy]
      }else{
        if(typeof a.dual!=='boolean'||!!m.dual===a.dual)return '请选择新的服务方式'
        if(m.provider !== undefined)return '托管模型不能切换双档服务'
        if(!knows(c,'3.2'))return '先研究知识蒸馏'
        if(m.size===0)return '微型模型已是最低档'
        if(done.some(o=>o.kind==='tender'&&g.env.tenders[o.id].sector===a.sector))return '本轮已投标'
        m.dual=a.dual
        label=m.name+(a.dual?' · 蒸馏双档':' · 恢复单档')
      }
      break
    }
    case 'price':
    case 'release':
    case 'promote': {
      const m = c.models.find((m) => m.sector === a.sector)
      if (!m) return '请先发布对应模型'
      if (done.some((o) => o.kind === a.kind && 'sector' in o && o.sector === a.sector))
        return '该领域已安排此行动'
      if (a.kind !== 'promote' && inStudio(g,m)) return '专业制作锁价中'
      if (a.kind === 'price') {
        if (!legalInt(a.value, 3, 28)) return '价格应在 3 至 28 之间'
        if (a.value === m.price && (!m.pricing || m.pricing === 'manual')) return '报价未改变'
        if (a.value < m.price) c.cuts++
        m.price = a.value
        label = m.name + ' 调价至 ¥' + m.price
      } else if (a.kind === 'release') {
        if (m.provider !== undefined) return '托管模型不能开放权重'
        if (done.some(o=>o.kind==='refresh' && o.sector===a.sector)) return '本轮已更新知识库'
        if (m.license === 'open') return '已开源'
        if (m.released === g.turn) return '请在发布时选择开源'
        if (done.some((o) => o.kind === 'tender' && g.env.tenders[o.id].sector === a.sector)) return '本轮已投标'
        if(done.some(o=>o.kind==='program'&&o.service!=='off'&&o.sector===a.sector))return '请先撤销这款产品的专项计划'
        m.license = 'open'
        delete m.benchmark
        reconcile(c)
        c.opened.push({ ...m })
        c.openCount++
        label = '开放「' + m.name + '」的权重'
      } else {
        if (c.campaigns[a.sector] > g.turn) return '推广仍在进行'
        cost = METRIC.promo
        c.campaigns[a.sector] = g.turn + 3
        label = '推广 ' + SECTORS[a.sector].name
        const linked = promotionPartner(c, a.sector)
        if (linked !== undefined) {
          c.campaigns[linked] = g.turn + 3
          label += '与' + SECTORS[linked].name
          advantage = '联动推广 · 同时推广' + SECTORS[linked].name + '产品'
        }
      }
      break
    }
    case 'policy':
      if (!validKey(a.value, POLICIES)) return '经营方针无效'
      if (p.rows.length > 0) return '请在其他行动前选择方针'
      if (c.policy === a.value) return '正在执行此方针'
      c.policy = a.value
      label = '方针 · ' + POLICIES[a.value].name
      break
    case 'expand':
      if (has('reserveCluster')) return '已预订下轮扩建'
      if (has('sellCluster')) return '已出售集群'
      if (c.cluster >= 5) return '集群已满级'
      cost = b.expand
      c.cluster++
      label = '自建集群升至 ' + (c.cluster + 1) + ' 级'
      break
    case 'lab':
      if (c.labLevel >= 4) return '研究所已满级'
      cost = b.upgrade
      c.labLevel++
      label = '研究所升至 ' + (c.labLevel + 1) + ' 级'
      break
    case 'privateCloud': {
      if (c.faction !== 19 || c.pivot !== 1) return '需要转型为私密云计算'
      if (a.sector === -1 && c.privateCloud !== undefined) {
        delete c.privateCloud
        label = '关闭端云协同'
        break
      }
      if (!c.models.some(m => m.sector === a.sector && localDevice(m))) return '请选择微型或端侧产品'
      if (a.sector === c.privateCloud) return '该产品已选端云协同'
      if (!c.models.some(cloudServer)) return '需要已认证且非端侧的大型或旗舰商业 API'
      c.privateCloud = a.sector
      label = '端云协同 · ' + SECTORS[a.sector].short + ' · 预留 ' + PRIVATE_CLOUD_LOAD + ' 点算力'
      break
    }
    case 'swarm': {
      const reason = useSwarm(a.sector)
      if (reason) return reason
      c.models.find(m => m.sector === a.sector)!.swarmTurn = g.turn
      label = '深度研究 · ' + SECTORS[a.sector].short + ' · 算力 −' + SWARM_COST
      advantage = pivotNote(c, '深度研究 · 客户匹配 +' + RESEARCH_MATCH)
      break
    }
    case 'program':{
      const reason=programReason(c,a.sector,a.service,a.endpoint)
      if(reason)return reason
      if(a.service==='off'){
        label='结束专项计划 · '+SECTORS[a.sector].short
        delete c.program
      }else{
        c.program={sector:a.sector,service:a.service,start:g.turn,...(a.endpoint?{endpoint:true}:{})}
        label = programTitle(c, a.service, a.endpoint) + ' · ' +
          (a.endpoint ? SECTORS[a.sector].name + ' · 预留 2 点算力' : SECTORS[a.sector].short)
      }
      break
    }
    case 'statement': {
      const reason=statementReason(g,c,a)
      if(reason)return reason
      if(hostileOrder(a,a.to)&&done.some(o=>(o.kind==='accept'&&o.from===a.to)||(o.kind==='propose'&&o.to===a.to)||((o.kind==='supply'||o.kind==='quote')&&o.to===a.to)))return '不能一边邀请合作或定向供货，一边中断关系'
      label=MOVES[a.move]+' · '+g.companies[a.to].name
      break
    }
    case 'supply': {
      if(a.brand!==undefined&&a.brand!=='nvidia'&&a.brand!=='ascend')return '显卡品牌无效'
      const atlas=a.brand==='ascend'
      if(atlas&&!canSupplyAtlas(g,c))return '当前无法供应昇腾显卡'
      if(!atlas&&!canSell(c))return '先将集群升至 3 级或掌握 2 项计算系统技术'
      if(c.stock)return '先处理已有库存'
      if(!cardUses.includes(a.use))return '用途无效'
      if(a.design!==undefined){
        if(!atlas||(a.design!=='link'&&a.design!=='industry'))return '昇腾研发方向无效'
        if(!canDesignAtlas(g,c))return '仅转型供货的华为可在本代昇腾首次备货时选择研发方向'
      }
      if(a.develop!==undefined){
        if(a.develop!==true||!factory(c))return '仅英伟达可在首批备货时研发显卡'
        if(researchGeneration(g,c)===undefined)return '本代显卡已定型'
      }
      const terms=cardTerms(g,c,a.use,a.develop,a)
      if(!legalInt(a.quantity,1,terms.limit))return '备货数量超出范围'
      const reason=quoteReason(g,c,terms,a.price,a.to)
      if(reason)return reason
      if(done.some(o=>hostileOrder(o,a.to)))return '请先撤销中断关系的行动'
      const research=a.develop||a.design
      cost=terms.cost*a.quantity+(research?GPU_RESEARCH:0)
      if(cost>c.cash)return '还差 '+Math.ceil(cost-c.cash)+'M'
      if((factory(c)||atlas&&ascendFactory(g,c))&&c.gpuDesign?.generation!==terms.generation)
        c.gpuDesign={generation:terms.generation,focus:a.develop?a.use:a.design??'standard'}
      p.production={...specs(terms),cost:terms.cost,quantity:a.quantity,price:a.price,to:a.to,turn:g.turn}
      label=(research?'研发并备货 ':'备货 ')+cardName(terms)+' × '+a.quantity+' · '+supplyTarget(g,a.to)
      break
    }
    case 'quote': {
      if(!c.stock||has('withdraw'))return '没有可调整的库存'
      const reason=quoteReason(g,c,c.stock,a.price,a.to)
      if(reason)return reason
      if(done.some(o=>hostileOrder(o,a.to)))return '请先撤销中断关系的行动'
      if(a.price===c.stock.price&&a.to===c.stock.to)return '报价和客户未改变'
      label='下轮报价 '+a.price+'M · '+supplyTarget(g,a.to)
      break
    }
    case 'withdraw':
      if(!c.stock||has('quote'))return '没有可回收的库存，或本轮已调整报价'
      label='回收成交后的剩余显卡'
      break
    case 'buyCard': {
      const reason=cardReason(g,c.id,a.vendor)
      if(reason)return reason
      if(!legalInt(a.slot,0,Math.min(SLOTS-1,c.cards?.length||0)))return '请指定有效机位'
      const lot=listing(g,a.vendor)!
      const own=a.vendor===c.id
      cost=own?0:lot.price
      label = own ? '库存转自用 · ' + cardName(lot) : '向 ' + sellerName(g, a.vendor) + ' 购买 ' + cardName(lot)
      break
    }
    case 'host': {
      if (has('lease') || p.overflow) return '补租或短租后不能挂牌'
      if (!legalInt(a.units, 1, idleCompute(c, p.used, b.supply))) return '闲置自有算力不足'
      if (!CLOUD_RATES.includes(a.rate)) return '请选择有效的报价档位'
      p.used += a.units
      label = `挂牌出售 ${a.units} 点${term('compute')} · 租价 ${a.rate}%`
      break
    }
    case 'lease':
      if (has('host')) return '挂牌算力后不能同时短租'
      cost = Math.round(4 * g.env.spot)
      label = '短租 6 点算力 · 本轮'
      c.leased.push({ units: 6, end: g.turn + 1 })
      break
    case 'study':
      cost = METRIC.studyCost
      c.science += METRIC.study
      label = '专项实验'
      break
    case 'consult':
      cost = -METRIC.consult
      label = '承接技术咨询'
      break
    case 'meetup': {
      if (c.nextMeet > g.turn) return '还需 ' + (c.nextMeet - g.turn) + ' 轮筹备'
      c.nextMeet = g.turn + 2
      if (!canMeetDevelopers(c)) return '需要开放过权重或有自研商业 API 在售'
      cost = meetupCost(c)
      if (cost < METRIC.meetup) delete c.meetupCredit
      c.meetups++
      label = '举办开发者日'
      if (a.recommend !== undefined) {
        if (c.faction !== 15 || c.pivot !== 0) return '仅全球模型仓库可以推荐模型'
        const model = recommendedModel(g,a.recommend)
        if (!model || !communityJobs(g).some(j => j.sector === model.sector)) return '请选择本轮有社区项目的已开放版本'
        label += ' · 推荐「' + model.name + '」'
        advantage = pivotNote(c, '推荐「' + model.name + '」，因版本较早而扣的分数减半，设备上限放宽一档')
      }
      c.rep = clamp(c.rep + 2, 0, 100)
      break
    }
    case 'recruit':{
      const reason=recruitReason(g,c,a.talent,a.amount)
      if(reason)return reason
      if(done.some(x=>x.kind==='bid'&&x.which==='talent'))return '每轮限竞聘一名专家'
      cost=a.amount
      label='提前竞聘 '+TALENTS[a.talent].name
      break
    }
    case 'retain':{
      const offer=g.recruiting?.find(o=>o.owner===c.id&&o.talent===a.talent)
      if(!offer||done.some(x=>x.kind==='retain'&&x.talent===a.talent))return '没有待答复的竞聘'
      cost=offer.amount
      label='同价续约 '+TALENTS[a.talent].name
      break
    }
    case 'bid': {
      if (done.some((o) => o.kind === 'bid' && o.which === a.which)) return '同类竞价每轮限一次'
      if (a.which === 'talent') {
        if (has('recruit')) return '每轮限竞聘一名专家'
        if (!g.env.talent.includes(a.target) || openSeats(g, c) <= 0) return '人选不可用或团队已满'
        const who = TALENTS[a.target]
        if (!legalInt(a.amount, who.base, 60)) return '签约金超出范围'
        label = '竞聘 ' + who.name
      } else if (a.which === 'compute' && a.target === 0) {
        if (!legalInt(a.amount, g.env.floor, 60)) return '报价超出范围'
        label = '竞拍 ' + g.env.lot + ' 点算力'
      } else return '无效的竞拍'
      cost = a.amount
      break
    }
    case 'city': {
      if (!legalInt(a.index, 0, CITIES.length - 1) || !legalInt(a.tier, 0, 2)) return '分部或预算不存在'
      const info = cityOffer(g, c, g.cities[a.index], a.tier)
      if (info.reason) return info.reason
      cost = info.cost
      label = '申请入驻' + CITIES[a.index] + ' · ' + info.value + ' 分'
      break
    }
    case 'tender': {
      if (has('tender')) return '每轮限投一份采购合同'
      if (c.nextBid > g.turn) return '正在交付上轮订单，本轮暂停投标'
      if (!legalInt(a.id, 0, g.env.tenders.length - 1) || ![0, 10, 20, 30].includes(a.discount))
        return '投标参数不符'
      if (done.some((o) => o.kind === 'tender' && o.id === a.id)) return '已参与该投标'
      const o = g.env.tenders[a.id],
        q = tenderScore(g, c, o, a.discount, a.showcase, a.swarm)
      if (q.reason) return q.reason
      if (a.swarm !== undefined) {
        if (a.swarm !== true) return '项目攻关选项无效'
        const reason = useSwarm(o.sector)
        if (reason) return reason
        advantage = pivotNote(c,'项目攻关 · 投标评分 +' + PROJECT_BONUS)
      }
      if (a.outsource !== undefined && (c.faction !== 26 || typeof a.outsource !== 'boolean')) return '委托交付选项无效'
      if (a.showcase !== undefined) {
        if (a.showcase !== true || !q.client) return '需要同领域已认证的盘古标杆项目'
        if (!q.casePoints) return '让价已达上限，无需使用案例'
        q.m!.caseBidTurn = g.turn
      }
      label = '竞标' + o.client + '的订单 · ' + deliveryIncome(q.reward, a.outsource) + 'M' + (a.outsource ? ' · 委托交付' : a.showcase ? ' · 带案例投标' : a.swarm ? ' · 项目攻关，算力 −' + SWARM_COST : '')
      break
    }
    case 'propose': {
      if (!legalInt(a.to, 0, g.companies.length - 1) || a.to === c.id || !validKey(a.deal, PACTS))
        return '合作内容不符'
      if(estranged(g,c.id,a.to)||done.some(o=>hostileOrder(o,a.to)))return '争端期间暂停合作'
      if (done.some((o) => o.kind === 'accept' && o.from === a.to)) return '已接受该公司邀请'
      if (a.bonus !== undefined && ![0, 6, 12].includes(a.bonus)) return '签约金须为 0、6 或 12M'
      const pact = pactBetween(g, c.id, a.to)
      if (pact) {
        if (!canRenewPact(g, pact)) return '仅在协议剩余 2 轮且到期后仍可合作时邀请续约'
        if (a.deal !== pact.deal || a.bonus) return '续约沿用原协议，不再支付签约金'
        label = '邀请 ' + g.companies[a.to].name + ' 续约「' + PACTS[pact.deal].name + '」3 轮'
        break
      }
      if (activePacts(g, c.id).length >= 2 || activePacts(g, a.to).length >= 2) return '合作席位已满'
      cost = a.bonus ?? 0
      label =
        '邀请 ' +
        g.companies[a.to].name +
        ' · ' +
        PACTS[a.deal].name +
        (cost ? ' · 签约金 ' + cost + 'M' : '')
      break
    }
    case 'accept': {
      const offer = g.offers.find((o) => o.to === c.id && o.from === a.from)
      if (!offer) return '邀请已失效'
      if(estranged(g,c.id,a.from)||done.some(o=>hostileOrder(o,a.from)))return '争端期间暂停合作'
      if (done.some((o) => o.kind === 'propose' && o.to === a.from)) return '已向该公司发出邀请'
      const pact = pactBetween(g, c.id, a.from)
      if (pact) {
        if (pact.end !== g.turn + 1 || pact.deal !== offer.deal || offer.bonus) return '续约邀请已失效'
        label = '与 ' + g.companies[a.from].name + ' 续约「' + PACTS[pact.deal].name + '」3 轮'
        break
      }
      if (activePacts(g, c.id).length >= 2 || activePacts(g, a.from).length >= 2) return '合作席位已满'
      label = '接受 ' + g.companies[a.from].name + ' 的「' + PACTS[offer.deal].name + '」邀请'
      break
    }
    case 'vote':
      if (!g.env.ballot.includes(a.value)) return '当前无此议案'
      label = '表决 · ' + RULES[a.value].name
      break
    case 'choice': {
      const event = decisionFor(g, c.id)
      if (!event || !legalInt(a.index, 0, 2)) return '本轮没有这项事件'
      const opt = event.options[a.index]
      if (c.science + (opt.science || 0) < 0) return '科研不足'
      cost = -(opt.cash || 0)
      if (cost > c.cash) return '还差 ' + round(cost - c.cash) + 'M'
      if (opt.capacityInvestment) c.capacityInvestment = opt.capacityInvestment
      c.science += opt.science || 0
      c.rep = clamp(c.rep + (opt.rep || 0), 0, 100)
      c.eco += opt.eco || 0
      c.civic += opt.civic || 0
      if (opt.gpu) c.leased.push({ units: opt.gpu, end: g.turn + LEASE })
      if (opt.brand) c.brand = c.brand.map((n) => n + opt.brand!)
      label = '决策 · ' + opt.name
      break
    }
    case 'finance': {
      const offer = financeOffer(g, c)
      if (offer.reason) return offer.reason
      c.equity += offer.share
      if (c.fundingBoost) delete c.fundingBoost
      c.financing++
      c.nextRaise = g.turn + 4
      label = ['', 'A', 'B', 'C'][c.financing] + ' 轮融资 · 出让 ' + offer.share + '%'
      cost = -offer.cash
      break
    }
    case 'sellCluster':
      if (has('host')) return '本轮自有算力已挂牌'
      if (c.cluster < 1 || has('expand') || has('reserveCluster')) return '没有可出售的集群'
      c.cluster--
      cost = -Math.round((19 + c.cluster * 8) * 0.52)
      label = '出售一组集群'
      break
    case 'sponsor':
      if (era(g) >= AGI_STAGE || !legalInt(a.index, 0, 2)) return '当前无此产业课题'
      if (c.science < 6) return '至少需要 6 点科研'
      label = '攻关 ' + FRONTS[era(g) * 3 + a.index].name
      cost = 10
      c.science -= 6
      break
    case 'createStandard':
      if (c.standard === c.id || has('join')) return '当前已发起或加入标准'
      if (c.standard !== -1 && !g.industry.standards.find((s) => s.founder === c.standard)?.terms)
        return '本时代已接入新标准'
      if (
        !validKey(a.family, FORMATS) ||
        typeof a.name !== 'string' ||
        safeName(a.name, 26) !== a.name ||
        !a.name
      )
        return '请输入 1 至 26 个字符的名称'
      if (!c.models.some((m) => m.license === a.family)) return '需有采用相同许可的在售模型'
      c.standard = c.id
      cost = 6
      label = '发起标准 ' + a.name
      break
    case 'join': {
      const s = g.industry.standards.find((x) => x.founder === a.founder)
      if (!s || s.founder === c.standard || c.standard === c.id || has('createStandard'))
        return '无法更换或重复加入'
      cost = c.standard < 0 ? 0 : 5
      label = '接入 ' + s.name
      c.standard = s.founder
      break
    }
    case 'pivot': {
      const d = DOSSIERS[c.faction]
      if (c.pivot !== -1) return '本局已转型，不能改选'
      if (!legalInt(a.index, 0, 1)) return '请选择一项公司专长'
      if (!d.ready(c)) return '尚未达标，转型要求：' + d.trigger
      label = '战略转型 · ' + d.choices[a.index].name
      c.pivot = a.index
      break
    }
    case 'project': {
      if (!ROUTE_KEYS.includes(a.path)) return '未找到这一工程'
      if (a.hearing !== undefined && typeof a.hearing !== 'boolean') return '听证选项无效'
      const reason = projectReason(g, c, a.path, a.hearing)
      if (reason) return reason
      cost = projectFee(g, c, a.path)
      label = (a.hearing ? '公开听证并验收 · ' : c.project[a.path] ? '二期验收 · ' : '开建 ') + projectName(c, a.path)
      c.project[a.path]++
      break
    }
    default:
      return '未知行动'
  }
  if (c.faction === 16 && (a.kind === 'retire' || a.kind === 'launch')) {
    for (const o of done) {
      const sector = o.kind === 'swarm' ? o.sector : o.kind === 'tender' && o.swarm ? g.env.tenders[o.id].sector : undefined
      if (sector !== undefined && (swarmReason(c,sector) || (a.kind === 'launch' && a.design.sector === sector)))
        return '请先撤销多智能体协作'
    }
  }
  if (c.faction === 19 || c.faction === 15) {
    if (c.privateCloud !== undefined && !c.models.some(m=>m.sector===c.privateCloud && localDevice(m))) delete c.privateCloud
    if (serviceLoad(c) && effects(g,c).supply < p.used - p.overflow) return '服务预留算力不足，请调整训练或挂牌计划'
  }
  if (c.faction === 4 && (a.kind === 'program' || a.kind === 'audit')) {
    const supply = effects(g,c).supply
    if (supply < b.supply && p.used - p.overflow > supply) return '专业工作流需要额外算力，请先调整训练或挂牌计划'
  }
  if ((a.kind === 'retire' || a.kind === 'launch' || a.kind === 'listModel') && has('meetup') && !canMeetDevelopers(c))
    return '请先撤销开发者日，或保留一款自研商业 API'
  if (cost > c.cash) return '还差 ' + Math.ceil(cost - c.cash) + 'M'
  c.cash = round(c.cash - cost)
  p.rows.push({ action: a, label, cash: round(c.cash - cash), science: c.science - science, ap, advantage })
  p.ap -= ap
  return ''
}
// 预演和权威结算使用同一入口。失败计划整体作废，不将半成品写回比赛。
export function preview(g: Match, id: number, actions: Action[]): Plan {
  // 历次财报与已开放的权重不可变。保留快照，只复制可能变化的数组和在售版本。
  const c = g.companies[id]
  const me: Company = {
    ...c,
    techs: c.techs.slice(),
    models: c.models.map((m) => ({ ...m })),
    retired: c.retired.slice(),
    opened: c.opened.slice(),
    team: c.team.slice(),
    leased: c.leased.slice(),
    sales: c.sales.slice(),
    campaigns: c.campaigns.slice(),
    sectorsAudited: c.sectorsAudited.slice(),
    proofs: c.proofs.slice(),
    papers: c.papers.slice(),
    brand: c.brand.slice(),
    history: c.history.slice(),
    medals: c.medals.slice(),
    project: { ...c.project },
  }
  const p: Plan = { me, ap: AP, rows: [], used: 0, overflow: 0 }
  if (g.finish) {
    if (actions.length) p.error = '比赛已结束'
    return p
  }
  if (!Array.isArray(actions) || actions.length > MAX_ORDERS) {
    p.error = '计划格式有误'
    return p
  }
  if (g.turn < 0) {
    const a = actions[0]
    if (actions.length === 1 && a?.kind === 'origin' && legalInt(a.index, 0, 2)) {
      p.rows.push({ label: ORIGINS[originStep(g)].choices[a.index][0], action: a, ap: 1, cash: 0, science: 0 })
      p.ap = 0
    } else if (actions.length) p.error = '请选择一个研究计划'
    return p
  }
  for (const a of actions) {
    const error = apply(g, p, a)
    if (error) {
      p.error = error
      break
    }
  }
  if (smallPartner(me)) for (const m of me.models) if (m.size === 1) m.compact = true
  if (!p.error && me.models.some((m) => m.pricing && m.pricing !== 'manual'))
    applyPricing(g, p, effects(g, me))
  return p
}
export function queue(actions: Action[], a: Action) {
  const keep = actions.filter(
    (old) =>
      !(
        ((a.kind === 'price'||a.kind==='pricing'||a.kind==='routing') && old.kind===a.kind && 'sector' in old && a.sector===old.sector) ||
        (['policy', 'vote', 'choice', 'propose', 'accept','statement','quote','program','privateCloud'].includes(a.kind) && old.kind === a.kind)
      )
  )
  if (a.kind === 'policy') return [a, ...keep]
  if (a.kind === 'choice')
    return [...keep.filter((o) => o.kind === 'policy'), a, ...keep.filter((o) => o.kind !== 'policy')]
  return [...keep, a]
}
