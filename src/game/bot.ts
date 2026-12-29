import { feedback, centerReady, promotionPartner, CENTER_PRICE, riskFor, ratedQuality, deviceRetention, CLOUD_RETENTION } from './products'
import { review, productBalance, canHear } from './review'
import { reserveBid } from './recruitment'
import { availableHosts, facingMeta, inStudio, signatureData } from './traits'
import { canMeetDevelopers, communityJobs, developerApi, ecosystemModel, fitProject, recommendProgram, proposal } from './programs'
import { cloudServer, deviceAdaptation, localDevice, operationReady, PRIVATE_CLOUD_LOAD, serviceLoad, SWARM_COST, swarmReason, swarmUsed } from './pivots'
import { suggestedName } from './modelNames'
import type { Action, Company, Design, License, Match, Model, PactKind, Plan, Policy, Route, Style } from './types'
import { dealerPlan, hardwarePlans, factory, metCardTarget, FOUNDRY_SAVING, DATA_POWER } from './gpu'
import { diplomaticOrder, estranged, attitude, hostileOrder, friendly, friendlyFloor, pactBetween, canRenewPact } from './relations'
import { originOrder } from './origins'
import { ADJACENT, linked, offices, cityLimit, cityOffer, investmentCost } from './cities'
import { idleCompute, cloudRate, FREE_HOST_LIMIT, CLOUD_TARGET } from './cloud'
import { AP, MAX_ORDERS, METRIC, meetupCost, actionCost, preview, queue, tenderScore, activePacts } from './plan'
import { ROUTE_KEYS, FACTIONS, SECTORS, TALENTS } from './catalog'
import { BRIDGES, TECH, techInfo, researchRecords, knows, slotId, PAPERS, paperInfo } from './research'
import {
  template,
  forecast,
  buildModel,
  flagshipPrice,
  effects,
  dataCenterSaving,
  openBases,
  projectReason,
  goals,
  projectCost,
  projectFee,
  projectWindow,
  finishedStage,
  leadingRoute,
  score,
  priceRate,
  serviceRate,
} from './economy'
import { TRIALS, TRIAL_COST, trialInfo, auditInfo } from './future'
import { yearOf, yearsSince, lengthOf, AGI_STAGE } from './history'
import { decisionFor, barAt } from './world'
import { majorInvestment } from './board'
import { customers } from './demand'
import { DOSSIERS } from './dossiers'
import {
  era,
  FRONTS,
  financeOffer,
  pivotReady,
  researchEffort,
  frontGoal,
  influencers,
  standardFor,
} from './industry'
import { maxBy, clamp, sum, range, pick, rng } from './math'

const sectorBranch = [0, 1, 0, 4, 2]
const licenseFor = (sector: number): License => ([0, 3].includes(sector) ? 'private' : 'api')
const favored: Record<Style, Route> = {
  invent: 'tech',
  share: 'eco',
  sell: 'market',
  adapt: 'market',
  guard: 'civic',
}
// 不读取本轮未提交的行动。每个时代根据买家、已知竞品、可用合作和自身积累重新判断。
export function focus(g: Match, c: Company) {
  const target = goals(g),
    base = favored[c.style],
    b = effects(g, c)
  const others = g.companies.filter((r) => r.id !== c.id)
  const phase = g.turn / lengthOf(g),
    clients = customers(g),
    total = sum(g.env.demand)
  const niches = (lic: License) =>
    sum(g.env.demand.map((v, i) => (clients[i].buyer.license === lic ? v / total : 0)))
  const task = era(g) >= AGI_STAGE - 1
  const platform = ecoApproach(c) === 'api'
  const context: Record<Route, number> = {
    tech:
      b.lab * 0.014 +
      b.research * 0.35 +
      (c.firsts >= 3 ? 0.06 : 0) +
      (g.industry.phase === 'winter' ? 0.08 : 0) +
      (c.proofs.length >= 2 ? 0.06 : 0),
    eco:
      niches(platform ? 'api' : 'open') * 0.25 +
      (platform && base === 'eco' ? 0.09 : 0) +
      b.open * 0.42 +
      Math.min(0.1, c.openCount * 0.02) +
      (c.forks > 1 ? 0.04 : 0) +
      Math.min(0.18, c.models.filter(m => m.apiAdoptions).length * 0.08),
    market:
      niches('api') * 0.16 +
      b.trade * 0.54 +
      (g.industry.phase === 'boom' || g.industry.phase === 'bubble' ? 0.1 : 0) +
      b.tender * 0.006 +
      (c.tenders > 1 ? 0.04 : 0),
    civic:
      niches('private') * 0.22 +
      Math.min(10, b.stat[4]) * 0.008 +
      Math.min(0.1, c.sectorsAudited.length * 0.04) +
      activePacts(g, c.id).length * 0.03,
  }
  const noise = rng(g.config.seed + '/focus/' + c.faction + '/' + era(g))
  return maxBy(ROUTE_KEYS, (k) => {
    const closeness = c[k] / target[k]
    const established = others.filter((o) => o[k] / target[k] > Math.max(0.1, phase * 0.88)).length
    const opportunity = (context[k] - 0.042 * established + noise() * 0.084) * (1.18 - phase * 0.65)
    const preference = c.style === 'adapt' ? 0 : k === base ? 0.16 * (1.18 - phase * 0.33) : 0
    const progress = closeness * (0.6 + phase * 0.5) + (task && finishedStage(c, k) ? 0.2 : 0)
    return opportunity + preference + progress + (c.project[k] ? 0.85 : 0) + (projectReason(g, c, k) ? 0 : 1)
  })!
}
// 用公开需求、既有产品和可用资源比较经营路线，仍保留原来的种子扰动。
function pivotBias(g: Match, c: Company, route: Route) {
  switch (c.faction) {
    case 3: return (g.env.infrastructure.units >= 6 || c.cloudRenewal === g.turn ? 0.24 : -0.14) -
      ((c.sold ?? 0) >= 2 ? 0.13 : 0)
    case 19: return c.models.some(cloudServer) ? 0.34 : route === 'civic' ? 0.18 : -0.2
    case 16: return (route === 'civic' || g.env.tenders.some(t => t.sector >= 3) ? 0.25 : -0.12)
      - (c.sales.some(s => s.service > 8) ? 0.2 : 0)
    case 11: return (c.models.some(m => m.license === 'private') ? 0.22 : -0.08)
      - (route === 'tech' || c.operationBonus ? 0.32 : 0)
    case 15: return (c.endpointOffers?.length ? 0.22 : -0.17) - (route === 'eco' ? 0.28 : 0)
    default: return 0
  }
}

// 只用公开的上轮权重估算项目。优先争取原本拿不到的采用，不为已稳居第一的版本反复花钱办活动。
function meetupPick(g: Match, c: Company) {
  if (c.faction !== 15 || c.pivot !== 0) return
  const candidates = communityJobs(g).flatMap(job => {
    const own = proposal(g, c, job)
    const rivals = g.companies.filter(o => o.id !== c.id)
    const best = Math.max(0, ...rivals.map(o => proposal(g, o, job)?.value ?? 0))
    return g.companies.flatMap(author => author.opened.flatMap(m => {
      const home = author.id === c.id
      const boosted = fitProject(g, home ? c : author, m, job, home, m.id)
      if (!boosted || boosted.value < best || (own && own.value > best)) return []
      if (!home && (own || author.project.eco > 0)) return []
      return [{ id: m.id, weight: home ? 10 : 8 }]
    }))
  })
  return maxBy(candidates, x => x.weight)
}

// 保留低价抢客的意图，也不为提价主动撞上开放旗舰冲击。
function offerPrice(g: Match, m: Model, price = m.price) {
  const reference = SECTORS[m.sector].price
  if (m.size !== 3 || price < reference || (price === reference && facingMeta(g, m))) return price
  return Math.max(price, flagshipPrice(g, m) ?? price)
}
type EcoApproach = 'open' | 'api' | 'mixed'
function ecoApproach(c: Company): EcoApproach {
  if ([19, 0, 4, 13].includes(c.faction)) return 'api'
  if (FACTIONS[c.faction].perk.open || c.faction === 6) return 'open'
  return 'mixed'
}
function ecoLicense(approach: EcoApproach, sector: number) {
  return approach === 'mixed' ? (sector === 0 || sector === 4 ? 'open' : 'api') : approach
}

function selectLaunch(g: Match, p: Plan, route: Route, random: () => number, approach?: EcoApproach): Design | undefined {
  const c = p.me,
    b = effects(g, c),
    fact = FACTIONS[c.faction],
    bar = barAt(yearOf(g))
  const aggressive = g.config.difficulty === 'hard'
  const market = g.companies.flatMap((o) => (o.id !== c.id ? o.models : []))
  const opportunities = range(5).filter((i) => !c.models.some((m) => m.sector === i && (m.released === g.turn || inStudio(g,m))))
  // 在即将举行活动的轮次对照设备上限，尽量让同领域新品有机会接替已接入的旧版。
  const jobs = approach && approach !== 'open' && c.nextMeet <= g.turn ? communityJobs(g) : []
  const sector = maxBy(opportunities, (i) => {
    const own = c.models.find((m) => m.sector === i)
    const count = market.filter((m) => m.sector === i).length
    const overlap = sectorBranch[i]
    const productGap = own
      ? (bar - own.quality) * 0.055 + yearsSince(g, own.released) * 0.26 - 2.2 - (own.certified ? 0.55 : 0)
      : 0
    const demand = g.env.demand[i] / (4 * g.config.seats + 5)
    return (
      demand / (1 + 0.34 * count) +
      productGap +
      (approach && own?.apiAdoptions && !jobs.some(j => j.sector === i) ? -1.5 : 0) +
      (!own && jobs.some(j => j.sector === i) ? 0.8 : 0) +
      (i === fact.sector ? 0.63 : 0) +
      b.stat[overlap] * 0.023 +
      (g.env.tenders.some((t) => t.sector === i) ? 0.3 : 0) +
      (c.faction === 4 && (i === 3 || i === 4) ? 0.65 : 0) +
      (c.faction === 9 && !own && (i === 2 || i === 3) ? 0.8 : 0) +
      (c.faction === 22 && (i === 0 || i === 3) ? 0.7 : 0) +
      (c.faction === 16 && (i === 1 || i === 3) ? 0.65 : 0) +
      (c.faction === 11 && c.pivot === 0 && c.operationBonus && i >= 3 ? 1.25 : 0) +
      ((c.faction === 18 || c.faction === 24) && i === 2 ? 1.5 : 0) +
      random() * (aggressive ? 0.2 : 0.66)
    )
  })
  if (sector === undefined) return
  const open = route === 'eco' || ((c.faction === 2 || c.faction === 7) && c.openCount === 0)
  const family = standardFor(g, c)?.family
  let license: License = open ? 'open' : licenseFor(sector)
  if (!open && random() < (aggressive ? 0.69 : 0.4)) license = customers(g)[sector].buyer.license
  if (family && random() < 0.48) license = family
  if (c.faction === 7 && c.openCount > 0 && !c.models.some((x) => x.license !== 'open') && sector === 3)
    license = 'api'
  if (c.style === 'adapt' && !open && random() < 0.17) license = 'open'
  if ((c.faction === 4 && sector >= 3) || (c.faction === 24 && sector === 2)) license = 'api'
  if (c.faction === 10 && [1,2].includes(sector) && route !== 'eco') license = 'api'
  if ((c.faction === 22 && (sector === 0 || sector === 3)) || (c.faction === 20 && openBases(g,c).some(m => m.license === 'open'))) license = 'private'
  if (c.faction === 12 && c.pivot === 1 && c.models.some(m => m.sector === sector && m.benchmark)) license = 'private'
  if ((sector === 2 && c.faction === 18) || ([6, 28].includes(c.faction) && !c.openCount) ||
      (c.faction === 2 && c.cash >= 50 && !g.flagships?.some(f => f.stage === g.industry.waves.length))) license = 'open'
  if (approach) license = ecoLicense(approach, sector)
  // 开源模型服务单价较低，社区也更容易采用小模型。留足运营费用再上旗舰。
  const flagshipBudget = license === 'open' && route === 'eco' ? 100 : 62
  const scale = ((c.faction === 28 && !c.openCount) || (c.faction === 19 && !c.count)) ? 0 :
    c.cash >= flagshipBudget && (b.supply - p.used >= 14 || (era(g) >= 5 && c.cash >= 105))
      ? 3
      : c.cash >= 36 && b.supply - p.used >= 9
        ? 2
        : c.cash >= 15
          ? 1
          : 0
  const localBase = c.faction === 19 && c.pivot === 0 && !c.models.some(m => m.sector === sector)
    ? [...c.models, ...c.retired].find(m => deviceAdaptation(g,c,{...m, sector, size:0, base:m.id})) : undefined
  const oldLocal = c.faction === 11 && c.pivot === 1 && !open
    ? c.models.find(m => m.sector === sector && m.license === 'private' && m.released < g.turn) : undefined
  if (oldLocal && (oldLocal.certified || customers(g)[sector].buyer.license !== 'private')) license = 'api'
  const job = license === 'api' && jobs.find(j => j.sector === sector)
  const size = job ? Math.min(scale, job.limit + Number(c.center === 'hub')) : scale
  const d = template(g, c, sector, localBase ? 0 : size, p.used, license)
  const data = feedback(g, c).available
  if (data > 0) {
    const priority = customers(g)[sector].buyer.priority
    const slot = priority === 3 ? sectorBranch[sector] : priority
    const part = slot === 4 ? 3 : slot
    d.data[part] += data
    if (d.size >= 2 && part !== 3 && riskFor(g, c, buildModel(g, c, d, p.used, b))) {
      d.data[part] -= data
      d.data[3] += data
    }
  }
  if (c.faction === 22 && license === 'private' && knows(c, '4.4')) d.method = 'rag'
  if (c.faction === 29 || (c.faction === 16 && [1,3].includes(sector))) d.data = signatureData(c, d.data).at(-1)!
  if (operationReady(g,c,d)) {
    if (d.data[2] < 2) {
      const transfer = Math.min(2 - d.data[2], Math.max(0, d.data[3]-2))
      d.data[3] -= transfer
      d.data[2] += transfer
    }
    if (d.data[2] >= 2 && d.data[3] >= 2) d.operation = true
  }
  const bases = openBases(g, c)
  const base = maxBy(bases, (x) => sum(x.stat.map((v, i) => v * SECTORS[sector].weights[i])) + Number(c.faction === 20 && x.license === 'open') * 8)
  if (c.faction === 5 && base && d.size <= 1 && knows(c,'3.2')) d.method = 'lite'
  const baseModel = buildModel(g, c, d, p.used, b)
  if (base) {
    const derived = buildModel(g, c, { ...d, base: base.id }, p.used, b)
    if (derived.quality - derived.cost * 0.25 > baseModel.quality - baseModel.cost * 0.25 + 0.2)
      d.base = base.id
  }
  if (localBase) d.base = localBase.id
  if (oldLocal && license === 'api') d.base = oldLocal.id
  while (d.size > 0 && buildModel(g, c, d, p.used, b).cost > c.cash) d.size--
  if (d.size !== scale) d.name = suggestedName(g, c, d)
  if (buildModel(g, c, d, p.used, b).cost > c.cash) d.method = 'basic'
  if (buildModel(g, c, d, p.used, b).cost > c.cash) return
  const reference = SECTORS[sector].price
  d.price = clamp(
    Math.round(
      reference * (license === 'open' ? 0.93 : approach ? 0.8 : 1.07) + (route === 'market' ? 1 : 0) + random() * 2 - 1
    ),
    4,
    24
  )
  return d
}
function administrative(g: Match, c: Company, route: Route, random: () => number, approach?: EcoApproach) {
  const list: Action[] = []
  const invent = route === 'tech',
    share = route === 'eco',
    guard = route === 'civic'
  const high = g.config.difficulty === 'hard'
  if (pivotReady(g) && c.cash >= 24) {
    const policy: Policy = invent
      ? 'focus'
      : share
        ? approach === 'api' ? 'service' : 'commons'
        : guard
          ? 'lean'
          : c.cluster === 0 && c.models.length < 3
            ? 'lean'
            : 'service'
    if (c.policy !== policy) list.push({ kind: 'policy', value: policy })
  }
  const event = decisionFor(g, c.id)
  if (event) {
    const index = maxBy([0, 1, 2], (i) => {
      const o = event.options[i]
      const cash = o.cash ?? 0
      if (c.science + (o.science || 0) < 0 || c.cash + cash < 0) return -1e4
      let cashWeight = c.cash < 28 ? 1 : 0.22
      let savings = 0
      if (majorInvestment(o)) {
        // 大额出资先留出工程与日常周转金。长期投资只按已有业务估算，不能预知订单。
        const building = ROUTE_KEYS.find((k) => c.project[k] === 1)
        const reserve = building
          ? projectCost[building]
          : c[route] >= goals(g)[route] * 0.91
            ? projectFee(g, c, route) + projectCost[route]
            : 0
        if (c.cash + cash < reserve + 20) return -1e4
        const left = lengthOf(g) - g.turn
        if (o.capacityInvestment === 'foundry')
          savings = ((c.sold ?? 0) / g.turn) * left * FOUNDRY_SAVING
        if (o.capacityInvestment === 'dataCenter') {
          savings = dataCenterSaving(g, c) * left
          // 缺算力时，把可替代的集群扩建和每轮维护费也计入。
          const b = effects(g, c)
          if (c.leased.length || c.models.some((m) => m.compute > b.supply))
            savings += (DATA_POWER / 4) * (b.expand + left * 2)
        }
        if (!o.capacityInvestment) cashWeight = 0.08
      }
      return (
        (cash + savings) * cashWeight +
        (o.science || 0) * (invent ? 0.68 : 0.26) +
        (o.eco || 0) * (share ? 2.4 : 0.35) +
        (o.civic || 0) * (guard ? 2.4 : 0.25) +
        (o.rep || 0) * 0.42 +
        (o.gpu || 0) * (c.cluster ? 0.47 : 0.92) +
        (o.brand || 0) * (route === 'market' ? 0.83 : 0.28) +
        random() * 2
      )
    })!
    list.push({ kind: 'choice', index })
  }
  if (g.env.ballot.length) {
    const prefs = guard
      ? ['audit', 'energy', 'trade']
      : invent
        ? ['fund', 'compute', 'energy']
        : share
          ? ['open', 'fund', 'trade']
          : ['trade', 'audit', 'energy']
    if (c.cluster < 3) prefs.unshift('balance')
    if (guard || c.models.some((m) => m.certified && m.size === 3)) prefs.unshift('review')
    if (g.industry.risk >= 70 && (guard || c.equity > 16 || c.cash > 60)) prefs.unshift('buffer')
    list.push({
      kind: 'vote',
      value: prefs.find((k) => g.env.ballot.includes(k)) || pick(g.env.ballot, random),
    })
  }
  for (const o of g.recruiting ?? [])
    if (
      o.owner === c.id &&
      c.cash >= o.amount + 18 &&
      (c.cash >= 90 || (TALENTS[o.talent].perk.lab && invent) || random() < 0.5)
    )
      list.push({ kind: 'retain', talent: o.talent })
  const outgoing = dealerPlan(g, c)
  if (outgoing) list.push(outgoing)
  const statement = diplomaticOrder(g, c.id)
  if (statement) list.push(statement)
  const allows = (other: number) => !estranged(g, c.id, other) && !list.some((a) => hostileOrder(a, other))
  const pacts = activePacts(g, c.id)
  const needNew = guard && c.deals < 3 && c.votes < 2
  const offers = g.offers.filter(
    (o) => o.to === c.id && allows(o.from) && attitude(g, c.id, o.from).value >= -2 &&
      !(needNew && pactBetween(g, c.id, o.from))
  )
  const borders = new Set(
    offices(g, c.id).flatMap((site) => ADJACENT[site.index].map((j) => g.cities[j].owner))
  )
  const desired: PactKind = invent ? 'research' : share ? 'cloud' : 'channel'
  const accept = maxBy(
    offers,
    (o) =>
      (desired === o.deal ? 1.3 : 0) +
      (o.bonus ?? 0) / 8 +
      (borders.has(o.from) ? 0.9 : 0) +
      random() -
      0.001 * score(g, g.companies[o.from])
  )
  if (accept && random() < 0.93) list.push({ kind: 'accept', from: accept.from })
  // 现有协议本身就提供 3 点好感。续约还要有供货、友好或技术复用等额外往来。
  const renewal = !needNew && pacts.find(p => {
    if (p.deal !== desired || !canRenewPact(g, p)) return false
    const other = p.from === c.id ? p.to : p.from
    return allows(other) && attitude(g, c.id, other).value >= 5
  })
  const vacancy = pacts.length + (accept && !pactBetween(g, c.id, accept.from) ? 1 : 0) < 2
  const chance = guard ? 0.74 : [...borders].some(id => id >= 0 && id !== c.id) ? 0.6 : high ? 0.58 : 0.32
  // 满席时原本不会抽取邀请意愿，额外的续约判断不能改变其他经营决策的随机序列。
  const invite = vacancy && random() < chance
  if (renewal && (invite || (!vacancy && rng(g.config.seed + '/renew/' + g.turn + '/' + c.id)() < chance))) {
    list.push({ kind: 'propose', to: renewal.from === c.id ? renewal.to : renewal.from, deal: renewal.deal })
  } else if (invite) {
    const possible = g.companies.filter(
      (o) =>
        o.id !== c.id &&
        o.id !== accept?.from &&
        allows(o.id) &&
        activePacts(g, o.id).length < 2 &&
        !activePacts(g, o.id).some((x) => x.from === c.id || x.to === c.id)
    )
    const to = maxBy(
      possible,
      (o) =>
        random() +
        (borders.has(o.id) ? 0.6 : 0) +
        (o.bot ? 0 : 0.23) +
        attitude(g, c.id, o.id).value * 0.12 -
        0.0008 * score(g, o)
    )
    if (to)
      list.push({
        kind: 'propose',
        to: to.id,
        deal: desired,
        ...(desired === 'cloud' && to.stock && c.cash > 55 ? { bonus: 6 } : {}),
      })
  }
  return list
}
type Candidate = { a: Action; weight: number }
export function botOrders(g: Match, id: number, fixed?: Route, forcedApproach?: EcoApproach): Action[] {
  if (g.turn < 0) return [originOrder(g, g.companies[id])]
  const start = g.companies[id],
    random = rng(g.config.seed + '/cpu/' + g.turn + '/' + id)
  const easy = g.config.difficulty === 'easy',
    hard = g.config.difficulty === 'hard'
  const route = fixed || focus(g, start),
    preferred = favored[start.style]
  const tech = route === 'tech',
    eco = route === 'eco',
    sales = route === 'market',
    guard = route === 'civic'
  const approach = eco ? forcedApproach ?? ecoApproach(start) : undefined
  // 领先者有时只是某一领域的特例。多家同行拉开差距且预算充足时，商业路线先补研发。
  const catchingUp =
    sales &&
    !easy &&
    start.cash >= 42 &&
    g.companies.filter((o) => o.best > start.best + 5).length * 2 >= g.companies.length
  const years = yearOf(g),
    left = lengthOf(g) - g.turn
  let orders: Action[] = [],
    p = preview(g, id, [])
  function submit(a: Action) {
    if (a.kind === 'launch') {
      const floor = friendlyFloor(g, id, a.design.sector)
      if (a.design.price < floor) a = { ...a, design: { ...a.design, price: floor } }
    }
    const next = queue(orders, a),
      test = preview(g, id, next)
    if (test.error) return false
    // 资金吃紧时先估算本轮营业结果，避免用完行动才发现还得融资。
    if (
      !easy &&
      test.me.cash < 18 &&
      test.me.cash < p.me.cash &&
      test.ap === 0 &&
      test.me.cash + forecast(g, test.me).profit < 1
    )
      return false
    orders = next
    p = test
    return true
  }
  for (const a of administrative(g, start, route, random, approach)) submit(a)
  // 算力紧张时先释放预留，避免排完训练才关闭服务，已经支付了补租费用。
  if (start.faction === 19 && start.pivot === 1 && start.privateCloud !== undefined &&
      (effects(g, start).supply <= 2 || (start.sales.find(s => s.sector === start.privateCloud)?.units ?? 0) < 1))
    submit({ kind: 'privateCloud', sector: -1 })
  const n = easy && random() < 0.72 ? 2 : 3
  const used = (k: Action['kind']) => orders.some((a) => a.kind === k)
  const target = goals(g)
  for (let step = 0; step < MAX_ORDERS; step++) {
    const extra = p.ap <= AP - n
    const choices: Candidate[] = []
    const c = p.me,
      b = effects(g, c)
    const option = (a: Action, weight: number, noise = 1) => {
      const free = actionCost(a, g, c, p.rows) === 0
      if (extra && !free) return
      const bonus = free && a.kind !== 'host' ? 2 : 0
      choices.push({ a, weight: weight + bonus + random() * (hard ? 0.85 : easy ? 3.4 : 1.83) * noise })
    }
    const choose = () => choices.sort((a, b) => b.weight - a.weight).some((x) => submit(x.a))
    const almost = projectWindow(g, route, c) && c[route] >= target[route] * 0.91
    const reserve = almost
      ? c.project[route] === 2
        ? 4
        : projectFee(g, c, route) + projectCost[route] * (1 - c.project[route])
      : 6
    // 行动用尽后仍可执行公司特长。费用、在售条件与工程预算照常检查。
    if (
      !used('center') &&
      !c.center &&
      left >= 4 &&
      centerReady(g, c) &&
      c.cash > CENTER_PRICE + reserve + 22
    )
      option(
        {
          kind: 'center',
          option: eco && (c.opened.length >= 2 || c.models.filter(developerApi).length >= 2) ? 'hub' : tech || eco ? 'lab' : guard ? 'review' : 'grid',
        },
        c.cash > 110 ? 11.4 : 8.5
      )
    if (era(g) >= AGI_STAGE - 1 && !used('trial') && (!extra || c.cash >= reserve + TRIAL_COST)) {
      for (const [test, t] of TRIALS.entries()) {
        const model = maxBy(c.models, (m) => m.provider !== undefined ? -1 : t.value(m))
        if (model && !trialInfo(g, c, test, model).reason) {
          const missing = !g.companies.some((o) => o.proofs.some((x) => x.test === test))
          option(
            { kind: 'trial', test, sector: model.sector },
            missing ? 17 : tech && c.proofs.length < 2 ? 15 : tech || guard ? 9.4 : 5
          )
        }
      }
    }
    if (!used('release') && (eco || (extra && c.faction === 2))) {
      for (const m of c.models) {
        const last = c.sales.find((s) => s.id === m.id)
        const retiring = last && last.revenue <= last.service && !m.certified
        if (approach && ecoLicense(approach, m.sector) === 'api') continue
        if ((eco || retiring) && m.license !== 'open' && m.released < g.turn)
          option(
            { kind: 'release', sector: m.sector },
            8.3 + (!c.opened.some((d) => d.sector === m.sector) ? 1.8 : 0)
          )
      }
    }
    if (c.faction === 15 && approach !== 'api' && !used('publishArchive')) {
      const archive = maxBy(
        c.retired.filter((m) => m.license !== 'open' && m.retired! < g.turn),
        (m) => m.quality + (c.opened.some((x) => x.sector === m.sector) ? 0 : 6)
      )
      if (archive) option({ kind: 'publishArchive', model: archive.id }, 6)
    }
    if (c.faction === 21 && !used('listModel') && c.cash > 12) {
      const hosted = c.models.filter(m => m.provider !== undefined)
      const src = maxBy(availableHosts(g,c).filter(m => (hosted.length < 2 || hosted.some(x => x.sector === m.sector)) && !c.models.some(x => x.sector === m.sector &&
        (x.quality >= m.quality - 2 || x.released === g.turn))), m => m.quality - m.unit * 1.5)
      if (src && src.quality >= barAt(years) - 12)
        option({kind:'listModel', source:src.id, price:SECTORS[src.sector].price + 2}, sales ? 12 : 9)
    }
    if (c.faction === 22 && c.cash >= 18 && !used('refresh')) {
      const old = c.models.find(m => m.license === 'private' && m.refreshed === undefined && yearsSince(g,m.released) >= 2)
      if (old) option({kind:'refresh',sector:old.sector}, old.certified ? 11 : 8)
    }
    if (!used('host') && !p.overflow && !used('lease')) {
      const available = Math.min(extra ? FREE_HOST_LIMIT : Infinity, idleCompute(c, p.used, b.supply))
      if (c.deployment && available > 0) option({kind:'host',units:Math.min(c.deployment,available),rate:75}, 12)
      const recent = g.industry.grid.slice(-3)
      const contract = g.env.infrastructure
      const demand =
        contract.units + (recent.length ? sum(recent.map((x) => x.demand - x.external)) / recent.length : 0)
      const supply = recent.length ? sum(recent.map((x) => x.offered)) / recent.length : 0
      const platform = [3, 6, 9, 12, 13, 21, 25].includes(c.faction)
      const sellCloud =
        c.project.market === 2 && (c.hosted >= CLOUD_TARGET || (metCardTarget(c) && !!c.stock))
      if ((available >= 5 || ((extra || sellCloud) && available > 0)) && demand > 1) {
        const cap = contract.units ? contract.ceiling : 90
        const pressure = supply > demand * 0.8
        const rate =
          sellCloud || cap === 60 || (pressure && (cap === 75 || c.faction === 21))
            ? 60
            : cap === 75 || pressure
              ? 75
              : 90
        const est = Math.min(available, demand / (1 + supply / 16)) * cloudRate(g, rate).net
        if (sellCloud || est > 7 || (platform && c.cash < 36) || extra)
          option(
            { kind: 'host', units: available, rate },
            (sellCloud ? 15 : Math.min(10.5, 2.3 + est * 0.36)) +
              (sales ? 0.7 : 0) +
              (platform ? (c.faction === 21 ? 2.0 : c.cash < 110 ? 0.9 : 0) : 0)
          )
      }
    }
    if ((!used('promote') || extra) && c.cash >= Math.max(12, reserve + METRIC.promo))
      for (const m of c.models) {
        if (c.campaigns[m.sector] > g.turn) continue
        const partner = c.faction === 9 ? promotionPartner(c, m.sector) : undefined
        option(
          { kind: 'promote', sector: m.sector },
          (catchingUp ? 6.1 : sales ? 7.9 : 4.8) + g.env.demand[m.sector] / 50 +
            (partner !== undefined && c.campaigns[partner] <= g.turn ? 2 : 0)
        )
      }
    if (extra && c.faction === 3 && left >= 3)
      for (const h of hardwarePlans(g,p,route,b.supply,reserve)) option(h.action,h.weight)
    if (extra && c.faction === 19 && c.pivot === 0 && !used('launch') && c.cash >= reserve + 8) {
      const design = selectLaunch(g,p,route,random,approach)
      if (design && deviceAdaptation(g,c,design)) option({kind:'launch',design},9)
    }
    if (extra) {
      if (!choose()) break
      continue
    }
    for (const path of ROUTE_KEYS) {
      if (c.project[path] > start.project[path] || (fixed && fixed !== path)) continue
      const hearing = path === 'civic' && p.ap >= 2 && canHear(g, c)
      if (projectReason(g, c, path, hearing)) continue
      if (c.project[path] === 1) {
        if (path === 'civic' && c.rep < 40) continue
        if (
          path === 'market' &&
          metCardTarget(c) &&
          !c.stock &&
          left > 1 &&
          c.hosted < CLOUD_TARGET &&
          !review(g, start, path).met &&
          productBalance(forecast(g, c)) < -3
        )
          continue
        if (path === 'tech' && !review(g, c, path).met && p.ap > 1 && !used('launch')) continue
      }
      option(
        hearing ? { kind: 'project', path, hearing } : { kind: 'project', path },
        100 + c.project[path] * 15
      )
    }
    const sprint = tech && c.project.tech === 1 && !review(g, c, 'tech').met
    const contest = g.companies.some((x) => x.id !== id && x.project.tech === 1)
    if ((sprint || contest) && !used('launch') && c.cash > 20) {
      const top = Math.max(...g.companies.flatMap((x) => x.models.map(ratedQuality)), 0)
      const candidates = range(5).flatMap((sector) => {
        const d = template(g, c, sector, 3, p.used, approach ? ecoLicense(approach, sector) : licenseFor(sector))
        const extra = feedback(g, c).available
        d.data[sectorBranch[sector] === 4 ? 3 : sectorBranch[sector]] += extra
        const m = buildModel(g, c, d, p.used, b)
        d.price = offerPrice(g, m)
        return m.cost + reserve <= c.cash && m.quality >= top + (sprint ? -3 : 1) ? [{ m, d }] : []
      })
      const best = maxBy(candidates, (x) => x.m.quality)
      if (best) option({ kind: 'launch', design: best.d }, sprint ? 40 : 13)
    }
    if (
      !used('recruit') &&
      left >= 4 &&
      c.team.length < 3 &&
      c.cash > reserve + 33 &&
      !g.recruiting?.some((x) => x.bidder === id)
    ) {
      const candidates = g.companies
        .filter((x) => x.id !== id && !friendly(g, c.id, x.id))
        .flatMap((o) =>
          o.team.filter(
            (t) => !t.renewed && t.end <= g.turn + 2 && !g.recruiting?.some((o) => o.talent === t.talent)
          )
        )
      const best = maxBy(
        candidates,
        (t) =>
          Number(TALENTS[t.talent].perk.lab ?? 0) * Number(tech) +
          Number(TALENTS[t.talent].perk.tender ?? 0) * Number(guard || sales) +
          Number(TALENTS[t.talent].perk.open ?? 0) * 10 * Number(eco)
      )
      if (best && rng(g.config.seed + '/head/' + g.turn + '/' + id)() < 0.28)
        option(
          {
            kind: 'recruit',
            talent: best.talent,
            amount: reserveBid(best.talent) + Math.floor(random() * 6),
          },
          9.7
        )
    }
    const need = c.cash < Math.max(17, reserve)
    if (!used('finance') && !financeOffer(g, c).reason && left > 1)
      option(
        { kind: 'finance' },
        need ? 22 : c.cash < 35 ? 9 : g.industry.phase === 'bubble' && c.cash < 105 ? 8 : 1
      )
    if (!used('consult')) option({ kind: 'consult' }, need ? 16 : c.cash < 33 ? 7.8 : left === 1 ? 4 : 2.4)
    if (c.cash < 10 && c.cluster > 1 && !used('expand')) option({ kind: 'sellCluster' }, 11)
    if (c.pivot < 0 && DOSSIERS[c.faction].ready(c)) {
      const index = maxBy([0, 1], (i) => {
        const e = DOSSIERS[c.faction].choices[i].effect
        const preferred = c.faction === 0 ? Number(c.program?.service === 'free' || (sales && c.models.some(m => m.sector === 1 || m.sector === 2))) :
          c.faction === 1 ? Number(!eco && (!tech || c.firsts < 2)) : c.faction === 2 ? Number(!eco) :
          c.faction === 4 ? Number(!guard) : c.faction === 6 ? Number(guard) :
          c.faction === 12 ? Number(guard && (c.tenders > 0 || c.models.some(m=>m.certified && m.license==='private'))) :
          c.faction === 21 ? Number(availableHosts(g,c).length > 0) : -1
        const production = (e.train || 0) * 8 + (e.serve || 0) * 6 + (e.extraGpu || 0) * 0.23
        const expertise = (e.stat?.[sectorBranch[FACTIONS[c.faction].sector]] || 0) * 0.09
        return (
          random() * 0.85 +
          production + Number(i === preferred) * 1.25 + i * pivotBias(g,c,route) +
          expertise +
          (tech
            ? (e.lab || 0) * 0.6 + (e.research || 0) * 15
            : eco
              ? (e.open || 0) * 11
              : guard
                ? (e.stat?.[4] || 0) * 0.24
                : (e.tender || 0) * 0.22 + (e.sales || 0) * 10 + (e.license || 0) * 9 + (e.grant || 0) * 0.22)
        )
      })!
      option({ kind: 'pivot', index }, 12)
    }
    if (c.proofs.length && !used('paper') && c.cash >= 16 + reserve) {
      for (const [topic] of PAPERS.entries())
        if (!paperInfo(g, c, topic).reason) {
          const published = eco || (!tech && c.models.some((m) => m.license === 'open'))
          option({ kind: 'paper', topic, published }, tech && c.tech < target.tech ? 14 : eco ? 10 : 5.9)
        }
    }
    if (!used('audit') && c.cash > 14) {
      for (const m of c.models) {
        if (!auditInfo(g, c, m).reason) {
          const novel = !c.sectorsAudited.includes(m.sector)
          option(
            { kind: 'audit', sector: m.sector },
            (guard || m.benchmark ? 10.2 : 6.1) +
              (m.released === g.turn && riskFor(g, c, m) > 0 ? 4 : 0) +
              (novel ? 0.9 : 0) +
              (customers(g)[m.sector].buyer.priority === 4 ? 0.75 : 0)
          )
        }
      }
    }
    const records = researchRecords(g, c)
    const wantBranch = guard && b.stat[4] < 38 ? 4 : sectorBranch[FACTIONS[c.faction].sector]
    const gaps = new Set<string>()
    const shortcuts = new Set<string>()
    // 先补齐第 3 阶视觉交叉路线的两项前置，保留研究指标要求。
    const bridgeStart = c.faction === 11 && !knows(c, '0.1') && !knows(c, '0.2')
    const techs = g.available
      .filter((k) => !c.techs.includes(k))
      .map((id) => TECH[id])
      .filter((t) => {
        const info = techInfo(g, c, t, b.research, records)
        if (info.cross) shortcuts.add(t.id)
        if (
          info.prior &&
          info.qualified &&
          t.level >= 2 &&
          (t.branch === wantBranch || (tech && t.level >= 6))
        ) {
          for (const route of [t.requires, info.bridge]) {
            const pending = route.filter((k) => !knows(c, k))
            if (pending.length === 1) gaps.add(pending[0])
          }
        }
        return !info.reason
      })
    for (const t of techs) {
      const first = !g.founders[t.id],
        branch = t.branch
      const w =
        t.level * 0.49 +
        (c.faction === 11 && shortcuts.has(t.id) ? 2.4 : 0) +
        (bridgeStart && BRIDGES['0.2'].includes(slotId(t.id)) ? 1.6 : 0) +
        ([5,28].includes(c.faction) && branch === 3 && t.level <= 2 ? 2.1 : 0) +
        (gaps.has(slotId(t.id)) ? 1.2 : 0) +
        (first ? 1 : 0) +
        (branch === wantBranch ? 1.1 : 0) +
        (branch === 3 && c.cluster < 2 ? 1 : 0) +
        (c.techs.length === 0 ? 4 : 0)
      const master = !c.techs.some((id) => TECH[id].level >= 7) && t.level >= 5
      option(
        { kind: 'research', tech: t.id, ...(c.faction === 1 && !g.founders[t.id] && (eco || c.pivot === 0 || (!almost && t.level < 6)) ? {publish:true} : {}) },
        (tech ? 8.8 : catchingUp ? 9 : sales ? 8.1 : 7.65) +
          w +
          (master && tech ? 2 : 0) -
          (used('research') ? 1.6 : 0)
      )
    }
    if (
      !used('study') &&
      techs.length === 0 &&
      c.techs.length < g.available.length &&
      c.science < 25 &&
      c.cash >= 7
    )
      option({ kind: 'study' }, tech ? 9 : 5.5)
    if (!used('lab') && left >= 6 && c.labLevel < (tech ? 4 : eco ? 1 : 2) && c.cash >= b.upgrade + 8)
      option({ kind: 'lab' }, (tech ? 10.3 : catchingUp ? 10 : 7.2) - c.labLevel + (!c.count ? -4 : 0))
    const ship = c.project.market === 1 && metCardTarget(c)
    if (left >= 3 || (ship && left >= 2))
      for (const h of hardwarePlans(g, p, route, b.supply, reserve))
        option(h.action, ship && h.action.kind === 'supply' ? 18 : h.weight)
    if (c.faction === 12 && !used('reserveCluster') && left >= 3 && c.cluster < 4 &&
        b.reservePrice < b.expand && c.cash >= b.reservePrice + 8)
      // 首次扩建优先锁价，之后按普通扩建的优先级保留经营预算。
      option({ kind: 'reserveCluster' }, c.cluster === 0 ? 12 : 6.8)
    if (
      !used('expand') &&
      !used('buyCard') &&
      left >= 4 &&
      c.cluster < (factory(c) ? 2 : 3) &&
      c.cash >= b.expand + 10
    )
      option(
        { kind: 'expand' },
        (c.cluster === 0 ? 9.6 : 6.8) + (c.faction === 14 && !c.cluster ? 2.5 : 0) + (factory(c) && !c.cluster ? 0.5 : 0) - (g.env.hardware > 1.25 ? 2 : 0)
      )
    if ((!used('launch') || g.config.speed === 1) && c.cash >= 5) {
      const design = selectLaunch(g, p, route, random, approach)
      if (design) {
        const own = c.models.find((m) => m.sector === design.sector),
          m = buildModel(g, c, design, p.used, b)
        design.price = offerPrice(g, m)
        const freshness = own ? (m.quality - own.quality) * 0.18 + yearsSince(g, own.released) * 0.67 : 0
        const urgency = !c.count
          ? 20
          : !own
            ? 10.7 + (sales ? 1.1 : eco ? 0.8 : 0)
            : 5 + clamp(freshness, -4, 7)
        if (!own || own.released < g.turn - 1 || m.quality > own.quality + 5)
          option({ kind: 'launch', design }, urgency - (almost && c.cash - m.cost < reserve ? 6 : 0))
      }
    }
    if (!used('tender') && c.nextBid <= g.turn)
      for (const t of g.env.tenders) {
        if (orders.some((o) => o.kind === 'tender' && o.id === t.id)) continue
        const discount = hard && c.cash > 30 ? 20 : random() > 0.52 ? 10 : 0
        const swarm = c.faction === 16 && c.pivot === 1 && b.supply - p.used >= SWARM_COST &&
          !swarmReason(c,t.sector) && g.companies.some(r=>r.id!==id&&!tenderScore(g,r,t,0).reason)
        const info = tenderScore(g, c, t, discount, false, swarm)
        if (!info.reason)
          option(
            { kind: 'tender', id: t.id, discount, ...(swarm ? {swarm:true} : {}), ...(c.faction === 26 && left > 1 && !need ? {outsource:true} : {}),
              ...(info.client && g.companies.some(r=>r.id!==id && !tenderScore(g,r,t,0).reason) ? {showcase:true} : {}) },
            (need ? 18 : catchingUp ? 10.1 : sales ? 11 : 7.9) + (info.m!.license === t.bonus ? 1 : 0)
          )
      }
    if (!used('city') && !almost && left >= 3 && years >= 2016) {
      const held = offices(g, id).length
      if (held < cityLimit(g) && c.cash >= investmentCost(g, held, 0) + 12) {
        const network = rng(g.config.seed + '/network/' + g.turn + '/' + id)
        const sites = g.cities.filter((s) => s.owner < 0 && !cityOffer(g, c, s, 0).reason)
        const rated = sites.map((site) => {
          const fit = [
            tech ? 2 : c.labLevel < 2 ? 1 : 0,
            b.supply < 13 ? 1.7 : 0.3,
            sales ? 2 : 1,
            eco ? 2.3 : 0,
            guard ? 2.1 : 0.55,
          ][site.type]
          const link = linked(g, site, id) ? 1.9 : 0
          const prospects = ADJACENT[site.index].filter(
            (k) => g.cities[k].owner < 0 && g.cities[k].sector !== site.sector
          ).length
          return {
            site,
            priority: fit + link + prospects * 0.22 + g.env.demand[site.sector] / 65 + network() * 1.1,
          }
        })
        const best = maxBy(rated, (x) => x.priority)
        if (best) {
          const { site, priority } = best
          const rival = g.companies.some((o) => o.id !== id && !cityOffer(g, o, site, 0).reason)
          const tier = rival ? (network() < 0.45 ? 2 : 1) : 0
          const budget = c.cash - Math.max(12, reserve)
          const amount = investmentCost(g, held, tier) <= budget ? tier : 0
          const utility = 7.55 + priority * 0.55 + (c.cash > 150 ? 1.35 : 0) + (held === 0 ? 0.5 : 0)
          option({ kind: 'city', index: site.index, tier: amount }, utility)
        }
      }
    }
    if (!used('meetup') && c.nextMeet <= g.turn && canMeetDevelopers(c) && c.cash >= meetupCost(c)) {
      const pick = meetupPick(g, c)
      const connect = eco && communityJobs(g).some(job => {
        const best = proposal(g, c, job, true, pick?.id)
        // 只参考已公开的开源版本，不读取同行本轮计划。无望胜出的 API 留到下次活动。
        return best && developerApi(best.model) &&
          !g.companies.some(o => o.id !== id && (proposal(g, o, job)?.value ?? 0) > best.value)
      })
      if (connect || c.openCount)
        option({ kind: 'meetup', ...(pick && { recommend: pick.id }) }, Math.max(pick?.weight ?? 0, connect ? 12 : eco ? 9.2 : 3.2))
    }
    if (
      c.team.length < 3 &&
      left >= 3 &&
      c.cash > 19 &&
      !orders.some((a) => a.kind === 'bid' && a.which === 'talent')
    ) {
      for (const idx of g.env.talent) {
        const t = TALENTS[idx],
          f = t.perk,
          value = (tech && f.lab) || (eco && f.open) || (sales && (f.sales || f.tender))
        const amount = t.base + (hard ? 3 : 0) + Math.floor(random() * 7)
        option(
          { kind: 'bid', which: 'talent', target: idx, amount },
          (value ? 9.6 : 6.4) + (c.team.length === 0 ? 1 : -1)
        )
      }
    }
    if (
      left >= 3 &&
      b.supply < 14 &&
      c.cash >= 22 &&
      !orders.some((a) => a.kind === 'bid' && a.which === 'compute')
    )
      option(
        { kind: 'bid', which: 'compute', target: 0, amount: g.env.floor + Math.floor(random() * 6) },
        7.7
      )
    if (era(g) < AGI_STAGE && left > 1) {
      const { offset } = frontGoal(g)
      const idx = maxBy([0, 1, 2], (k) => {
        const f = FRONTS[offset + k],
          standing = influencers(g, k)[0].value - g.industry.race[k][c.id]
        return (
          (f.branches.includes(wantBranch) ? 3 : 0) + researchEffort(g, k) * 0.09 - standing * 0.13 + random()
        )
      })!
      if (!used('sponsor') && c.cash >= 16 && c.science >= 6) {
        const favored = tech || start.style === 'adapt'
        option(
          { kind: 'sponsor', index: idx },
          (favored ? 8 : 7.2) + (years >= frontGoal(g).earliest ? 1.5 : 0)
        )
      }
      if ((c.standard < 0 || (c.standard !== c.id && standardFor(g, c)?.terms)) && c.models.length > 0) {
        const mode: License = approach === 'api' ? 'api' : eco ? 'open' : sales || guard ? 'private' : 'api'
        const family = c.models.some((x) => x.license === mode) ? mode : c.models.at(-1)!.license
        const available = maxBy(
          g.industry.standards.filter((s) => s.family === family),
          (s) => s.strength
        )
        if (available && available.founder !== c.standard)
          option({ kind: 'join', founder: available.founder }, 9.5 + (available.strength > 18 ? 1 : 0))
        if (c.cash >= 12 && (!available || c.standard < 0))
          option(
            { kind: 'createStandard', family, name: FACTIONS[c.faction].models + '规范 ' + (era(g) + 1) },
            available ? 6.9 : 9.6
          )
      }
    }
    if (!used('policy') && c.cash < 23 && c.policy !== 'normal')
      option({ kind: 'policy', value: 'normal' }, 5.8)
    if (!choose()) break
  }
  if (!easy || random() < 0.65) {
    const c = p.me,
      b = effects(g, c)
    for (const m of c.models) {
      if (m.released === g.turn || random() > (hard ? 0.9 : 0.45)) continue
      const sec = SECTORS[m.sector],
        sale = c.sales.find((s) => s.sector === m.sector)
      const rivals = g.companies
        .filter((o) => o.id !== id)
        .flatMap((o) => o.models.filter((x) => x.sector === m.sector))
      const pressure = rivals.some((r) => r.price < m.price && r.quality >= m.quality - 5)
      const power = clamp((m.quality - barAt(years)) / 25, -1, 1)
      const cut = pressure && sale && sale.share < 29 ? 0.16 : 0
      const price = Math.round(
        sec.price *
          (1.02 +
            power * 0.17 -
            cut +
            (preferred === 'market' ? 0.06 : 0) -
            (m.license === 'open' ? 0.12 : eco && developerApi(m) ? 0.24 : 0))
      )
      const min = Math.ceil((serviceRate(m, b) * m.price) / priceRate(m, b))
      const war = g.companies.some(
        (x) =>
          x.id !== id &&
          !friendly(g, id, x.id) &&
          x.project.market === 1 &&
          x.models.some((y) => y.sector === m.sector)
      )
      const floor = friendlyFloor(g, id, m.sector)
      const studio = p.me.faction === 24 && m.sector === 2 && m.license === 'api' && !inStudio(g,m) && left >= 2
      const quote = offerPrice(g, m, price - (war ? 2 : 0))
      const value = clamp(Math.max(floor, min + 1, quote, studio ? SECTORS[2].price + 4 : 0), 3, 28)
      if (value !== m.price) submit({ kind: 'price', sector: m.sector, value })
      if (studio) submit({kind:'pricing',sector:2,policy:'studio'})
    }
  }
  if (!easy && !tech && knows(p.me, '3.2'))
    for (const m of p.me.models) {
      if (m.dual || m.size === 0 || m.released === g.turn || (!m.compact && m.unit < 3.5) || m.quality < barAt(years) + (m.compact ? 1 : 6))
        continue
      const recent = p.me.sales.find((s) => s.id === m.id)
      if (m.compact || recent && recent.service > 4 && recent.service > recent.revenue * 0.32)
        submit({ kind: 'routing', sector: m.sector, dual: true })
    }
  if (p.me.faction === 16 && p.me.pivot === 1 && !swarmUsed(p.rows)) {
    const best = maxBy(p.me.models.filter(m=>!swarmReason(p.me,m.sector)),m=>g.env.demand[m.sector])
    if (best) submit({kind:'swarm',sector:best.sector})
  }
  if (p.me.faction === 19 && p.me.pivot === 1 && !used('privateCloud') && p.me.models.some(cloudServer)) {
    // 先安排正常研发和认证。只用余量服务已有客户，不为凑齐端云组合降低新品规格。
    const available = effects(g, p.me).supply + serviceLoad(p.me) - p.used
    const clients = (m: Model) => p.me.sales.find(s => s.sector === m.sector)?.units ?? 0
    const best = maxBy(p.me.models.filter(localDevice), m => clients(m) * (CLOUD_RETENTION - deviceRetention(start, m)))
    const sector = best && clients(best) >= 1 && available >= PRIVATE_CLOUD_LOAD ? best.sector : -1
    if (sector !== (p.me.privateCloud ?? -1)) submit({ kind: 'privateCloud', sector })
  }
  const ops = recommendProgram(g, p.me, route)
  if (ops) submit(ops)
  if (!easy && p.me.project.eco === 2 && !review(g, start, 'eco').met) {
    // 暂无近期采用时争夺生态用户。保留服务成本与友好底价。
    const b = effects(g, p.me)
    for (const m of p.me.models) {
      if (!ecosystemModel(m)) continue
      const floor = Math.ceil((serviceRate(m, b) * m.price) / priceRate(m, b))
      const value = Math.max(friendlyFloor(g, id, m.sector), floor, Math.round(SECTORS[m.sector].price * 0.7))
      if (value < m.price) submit({ kind: 'price', sector: m.sector, value })
    }
  }
  if (!easy && p.me.project.market === 2 && !review(g, start, 'market').met) {
    // 已进入二期且上轮未达标时，按公开报价试算各条产品线的盈亏。
    for (const m of p.me.models) {
      const former = forecast(g, p.me)
      if (productBalance(former) >= 3) break
      const base = SECTORS[m.sector].price
      const prices = [m.price, base, Math.round(base * 1.4), Math.round(base * 1.8)]
      const options = prices.filter((v) => v <= 28 && v >= friendlyFloor(g, id, m.sector))
      const value = maxBy(options, (v) => {
        if (v === m.price) return productBalance(former)
        const models = p.me.models.map((x) => (x.id === m.id ? { ...x, price: v } : x))
        return productBalance(forecast(g, { ...p.me, models }))
      })
      if (value && value !== m.price) submit({ kind: 'price', sector: m.sector, value })
    }
  }
  return orders
}
export const playTurn = (g: Match, human: Record<number, Action[]> = {}) =>
  g.companies.map((c) => human[c.id] ?? botOrders(g, c.id))
export const adviseRoute = (g: Match, c: Company) =>
  c.history.length ? leadingRoute(g, c) : favored[c.style]
