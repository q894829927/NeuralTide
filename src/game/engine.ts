import type { Action, Bid, Company, Config, Match, Player, Ledger, Plan, Pact, SectorSnapshot } from './types'
import { rng, shuffled, range, round, sum, clamp, maxBy, safeName } from './math'
import { settleCommunity, openRewards, SERVICES } from './programs'
import {clearCards} from './gpu'
import {settleRelations, estranged, hostileOrder} from './relations'
import { FACTIONS, SEAT_COUNTS, TALENTS, SECTORS, PACTS, RULES, ROUTES, ROUTE_KEYS, SCENARIOS } from './catalog'
import { freshIndustry, advanceIndustry, copyIndustry, standardFor, members } from './industry'
import { ORIGINS, startOrigins, resolveOrigin } from './origins'
import { clearCloud, CLOUD_TARGET } from './cloud'
import { advanceEpisode } from './episodes'
import { CITIES, CITY_YEARS, cityLayout, cityOffer, BRANCHES as OFFICE_TYPES } from './cities'
import { TRIALS, auditPoints } from './future'
import { DOSSIERS } from './dossiers'
import { yearOf, eraAt, lengthOf, ERAS, firstTurnOf, yearsAfter } from './history'
import { createRound, barAt } from './world'
import { paths, TECH, PAPERS } from './research'
import { preview, tenderScore, TENURE, LEASE, activePacts } from './plan'
import { settleRecruitment } from './recruitment'
import { settleRisk } from './products'
import { review, reviewText } from './review'
import {
  effects,
  forecast,
  ranking,
  score,
  clearMarkets,
  goals,
  projectRatio,
  finishedStage,
  buildModel,
  template,
} from './economy'

function company(config: Config, p: Player, id: number): Company {
  const f = FACTIONS[p.faction]
  const teaching = !p.bot && config.difficulty === 'easy'
  return {
    name: safeName(p.name) || f.name,
    faction: p.faction,
    bot: p.bot,
    id,
    style: p.style || f.style,
    cash: 82 + (f.perk.cash || 0) + (SCENARIOS[config.scenario].perk.cash || 0) + (teaching ? 24 : 0),
    science: 16 + (teaching ? 5 : 0),
    cluster: 0,
    labLevel: 0,
    rep: 20 + (f.perk.trust || 0),
    team: [],
    leased: [],
    techs: [],
    firsts: 0,
    models: [],
    retired: [],
    opened: [],
    policy: 'normal',
    sales: [],
    campaigns: [0, 0, 0, 0, 0],
    tech: 0,
    market: 0,
    eco: 0,
    civic: 0,
    audits: 0,
    sectorsAudited: [],
    papers: [],
    hosted: 0,
    votes: 0,
    deals: 0,
    meetups: 0,
    proofs: [],
    profits: 0,
    revenue: 0,
    tenders: 0,
    forks: 0,
    licensed: 0,
    roundsLed: 0,
    count: 0,
    openCount: 0,
    best: 0,
    cuts: 0,
    invested: 0,
    brand: [0, 0, 0, 0, 0],
    history: [],
    rescued: 0,
    medals: [],
    pivot: -1,
    standard: -1,
    equity: 0,
    financing: 0,
    nextRaise: 0,
    nextMeet: 0,
    nextBid: 0,
    project: { tech: 0, market: 0, eco: 0, civic: 0 },
  }
}
export function newMatch(config: Config, players: Player[]): Match {
  if (
    ![1, 2, 3].includes(config.speed) ||
    (config.golden !== undefined &&
      (typeof config.golden !== 'boolean' || (config.golden && (config.speed !== 1 || config.origins)))) ||
    !SEAT_COUNTS.includes(config.seats) ||
    !config.seed ||
    !Object.hasOwn(SCENARIOS, config.scenario)
  )
    throw Error('设置不完整')
  if (
    players.length > config.seats ||
    new Set(players.map((p) => p.faction)).size !== players.length ||
    players.some((p) => !Number.isInteger(p.faction) || !FACTIONS[p.faction])
  )
    throw Error('公司原型不能重复')
  const random = rng(config.seed + '/world')
  const other = shuffled(
    range(FACTIONS.length).filter((i) => !players.some((p) => p.faction === i)),
    random
  )
  const lineup = players.slice()
  while (lineup.length < config.seats) {
    const faction = other.pop()!
    let name = FACTIONS[faction].name
    if (lineup.some((p) => p.name === name)) name += '集团'
    lineup.push({ name, faction, bot: true })
  }
  const companies = lineup.map((p, i) => {
    const c = company(config, p, i)
    if (c.bot && !p.style) {
      const roll = rng(config.seed + '/strategy/' + p.faction)
      if (roll() < 0.44)
        c.style = (['invent', 'sell', 'share', 'guard', 'adapt'] as const)[Math.floor(roll() * 5)]
    }
    return c
  })
  const g: Match = {
    version: 1,
    chosen: players.map((p) => ({ ...p })),
    config,
    turn: 0,
    companies,
    env: null!,
    ...paths(config.seed),
    founders: {},
    cities: cityLayout(config.seed),
    industry: freshIndustry(config),
    demandBase: range(5).map(() => 0.78 + random() * 0.44),
    pacts: [],
    offers: [],
    rule: '',
    ruleEnd: 0,
    log: [],
    reports: [],
  }
  g.env = createRound(g)
  if (config.golden) goldenStart(g)
  if (config.origins) {
    g.origins = startOrigins(companies.length)
    g.turn = -ORIGINS.length
  }
  return g
}
function goldenStart(g: Match) {
  const roll = rng(g.config.seed + '/gold')
  g.industry.waves = [2015, 2018].map((year, i) => ({
    id: i * 3 + Math.floor(roll() * 3),
    turn: firstTurnOf(g, year),
    pioneer: -1,
    progress: 0,
    share: 0,
    members: [],
  }))
  const common = g.available.filter((id) => TECH[id].level < 2)
  for (const id of common) g.founders[id] = g.companies.map((c) => c.id)
  for (const c of g.companies) {
    c.cluster = 2
    c.labLevel = 1
    c.science += 12
    c.cash += 25
    c.techs = common.slice()
    const sector = FACTIONS[c.faction].sector
    const license = c.style === 'share' ? 'open' : sector === 3 || sector === 0 ? 'private' : 'api'
    const m = buildModel(g, c, template(g, c, sector, 2, 0, license))
    m.released = -1
    c.models = [m]
    c.count = 1
    c.best = m.quality
    if (license === 'open') {
      c.opened = [{ ...m }]
      c.openCount = 1
    }
  }
  g.env = createRound(g)
  record(g, '黄金时代', '2020 年，10 项基础技术普及。各家公司带着主力产品进入新一轮竞争。')
}
function ledger(g: Match, p: Plan): Ledger {
  // 必须早于首研、事故和其他公司的结算，与提交前的计划栏使用相同的公开信息。
  const predicted = p.me.bot ? undefined : forecast(g, p.me)
  const deposits = p.rows.filter((r) => r.action.kind === 'propose' || r.action.kind === 'recruit')
  const transfers = round(sum(deposits.map((r) => r.cash)))
  const spend = round(
    sum(
      p.rows
        .filter(
          (r) =>
            r.action.kind !== 'bid' &&
            r.action.kind !== 'city' &&
            r.action.kind !== 'buyCard' &&
            !deposits.includes(r)
        )
        .map((r) => -r.cash)
    )
  )
  return {
    turn: g.turn,
    ...(predicted && {
      estimate: {
        profit: predicted.profit,
        shares: Object.fromEntries(predicted.sales.map((s) => [s.sector, s.share])),
      },
    }),
    hosting: 0,
    hardware: 0,
    discount: 0,
    revenue: 0,
    service: 0,
    salary: 0,
    upkeep: 0,
    grant: 0,
    dividends: 0,
    royalty: 0,
    profit: 0,
    orders: 0,
    spend,
    transfers,
    bids: 0,
    delta: 0,
    science: 0,
    lines: [],
  }
}
function note(g: Match, c: Company, text: string, kind: Ledger['lines'][number]['kind'] = 'info') {
  g.reports[c.id].lines.push({ text, kind })
}
function record(g: Match, title: string, text: string, who = -1) {
  g.log.push({ title, text, who, turn: g.turn })
}
function addMedal(g: Match, c: Company, k: string) {
  if (c.medals.includes(k)) return
  c.medals.push(k)
  note(g, c, '里程碑 · ' + k, 'star')
}
function innovations(g: Match, old: Match, plans: Plan[]) {
  const cs = g.companies
  for (const id of g.available) {
    if (g.founders[id]) continue
    const list = cs.filter((c) => c.techs.includes(id))
    if (!list.length) continue
    g.founders[id] = list.map((c) => c.id)
    const title = TECH[id].name
    for (const c of list) {
      c.firsts++
      c.tech += list.length === 1 ? 2 : 1
      c.rep += list.length === 1 ? 2 : 1
      note(
        g,
        c,
        (list.length === 1 ? '全球首研 ' : '同期首研 ') + title + '，技术 +' + (list.length === 1 ? 2 : 1),
        'star'
      )
    }
    record(
      g,
      '技术突破',
      list.map((c) => c.name).join('、') + ' 首次掌握' + title,
      list.length === 1 ? list[0].id : -1
    )
  }
  const previousHigh = Math.max(0, ...old.companies.map((x) => x.best)),
    top = Math.max(...cs.map((x) => x.best))
  for (const c of cs) {
    const was = old.companies[c.id]
    if (c.financing > was.financing)
      record(
        g,
        '融资',
        c.name + ' 完成 ' + ['', 'A', 'B', 'C'][c.financing] + ' 轮融资，累计出让 ' + c.equity + '% 股权',
        c.id
      )
    if (was.pivot < 0 && c.pivot >= 0)
      record(g, '战略转型', c.name + ' · ' + DOSSIERS[c.faction].choices[c.pivot].name, c.id)
    const delta = c.techs.slice(was.techs.length)
    for (const id of delta) {
      c.tech += 5 + TECH[id].level * 0.48
      if (TECH[id].branch === 4) c.civic += 1.8
    }
    for (const a of plans[c.id].rows.map((r) => r.action)) {
      if (a.kind === 'paper') {
        const topic = PAPERS[a.topic]
        const text = (a.published ? '公开了「' : '自主完成「') + topic.name + '」'
        note(
          g,
          c,
          text + (a.published ? '，技术 +7，生态 +6，声誉 +2' : '，技术 +12，后续训练获得专项能力'),
          'star'
        )
        record(g, '前沿研究', c.name + ' ' + text, c.id)
        if (c.papers.length === 3) addMedal(g, c, '跨学科学者')
      }
      if (a.kind === 'audit') {
        const m = c.models.find((m) => m.sector === a.sector)!
        note(g, c, m.name + ' 获可信认证，治理 +' + auditPoints(was, a.sector) + '，声誉 +1', 'good')
        record(g, '可信认证', c.name + ' · ' + m.name + ' 通过独立审查', c.id)
      }
      if (a.kind === 'trial') {
        const proof = c.proofs.at(-1)!
        note(g, c, proof.model + ' 通过「' + TRIALS[a.test].name + '」，技术 +5，治理 +2', 'star')
        record(
          g,
          'AGI 试验',
          c.name + ' · ' + proof.model + ' 以 ' + proof.value + ' 分通过' + TRIALS[a.test].name,
          c.id
        )
      }
    }
    if (delta.length) note(g, c, '掌握 ' + delta.map((id) => TECH[id].name).join('、'), 'good')
    const newProducts = c.models.filter((m) => m.released === g.turn)
    for (const m of newProducts) {
      const sector = SECTORS[m.sector].short
      const star = m.quality === top && top > previousHigh
      const line = m.name + ' · ' + sector + ' ' + m.quality.toFixed(1) + ' 分'
      if (star) {
        const records = g.reports[c.id].records ??= []
        records.push(m.id)
        c.rep += 2
        c.tech += 2.5
        note(g, c, '刷新行业纪录！' + line, 'star')
      } else note(g, c, '成功发布 ' + line, 'good')
      if (m.quality >= barAt(yearOf(g)) + 5) c.rep += 1
      if (m.base) {
        const owner = cs.find((o) => o.id !== c.id && o.opened.some((v) => v.id === m.base))
        if (owner) {
          owner.forks++
          const { peer, peerResearch } = openRewards(owner)
          owner.eco += peer
          owner.science += peerResearch
          g.reports[owner.id].science += peerResearch
          owner.rep += 0.5
          c.licensed++
          note(
            g,
            owner,
            c.name + ' 采用你的权重，生态 +' + peer + (peerResearch ? '，科研 +' + peerResearch : ''),
            'good'
          )
        }
      }
      record(g, star ? '评测新高' : m.license === 'open' ? '开源发布' : '新品发布', c.name + ' · ' + line, c.id)
    }
    for (const m of c.opened.slice(was.opened.length)) {
      const quality = clamp((m.quality - barAt(yearOf(g))) / 15, 0, 1)
      c.eco += 1.25 + quality * 0.75
      c.rep++
      if (m.released !== g.turn) {
        const message = c.name + ' 开放了' + (m.retired !== undefined ? '旧版' : '') + m.name + ' 的权重'
        record(g, '开放权重', message, c.id)
        note(g, c, message + '，下轮起可供其他团队使用。', 'good')
      }
    }
    if (plans[c.id].rows.some((r) => r.action.kind === 'meetup')) {
      c.eco += 2.5
      note(g, c, '开发者日 · 生态 +2.5', 'good')
    }
    if (c.cuts > was.cuts) record(g, '降价', c.name + ' 下调了 ' + (c.cuts - was.cuts) + ' 款产品的价格', c.id)
    if (c.sectorsAudited.length >= 3) addMedal(g, c, '可信供应商')
    if (c.proofs.length === 3) addMedal(g, c, '通用智能先行者')
    if (c.best >= 65) addMedal(g, c, '六十五分俱乐部')
    if (c.models.length === 5) addMedal(g, c, '全线出击')
    if (c.firsts >= 5) addMedal(g, c, '技术先驱')
    if (c.cluster >= 4) addMedal(g, c, '算力巨头')
    if (c.openCount >= 4) addMedal(g, c, '代码无界')
    if (c.licensed >= 3) addMedal(g, c, '站在巨人肩上')
    if (c.team.length >= 3) addMedal(g, c, '群星荟萃')
    if (c.cuts >= 3) addMedal(g, c, '价格猎手')
    c.rep = clamp(c.rep, 0, 100)
  }
}
function auctions(g: Match, plans: Plan[]) {
  type Entry = { c: Company; a: Bid; score: number }
  const groups = new Map<string, Entry[]>()
  for (const p of plans)
    for (const r of p.rows)
      if (r.action.kind === 'bid') {
        const a = r.action,
          key = a.which + a.target,
          c = p.me,
          list = groups.get(key) || []
        list.push({ c, a, score: a.amount + effects(g, c).bid })
        groups.set(key, list)
      }
  // 评标时使用统一的轮次快照。中标的人才、算力下一轮才生效。
  const awards: (() => void)[] = []
  for (const [key, items] of groups) {
    const win = maxBy(shuffled(items, rng(g.config.seed + '/bid/' + g.turn + '/' + key)), (o) => o.score)!
    const { a, c } = win,
      gpu = a.which === 'compute'
    const title = gpu ? g.env.lot + ' 算力' : TALENTS[a.target].name
    for (const o of items)
      if (o !== win) {
        o.c.cash = round(o.c.cash + o.a.amount)
        o.c.science += 2
        note(
          g,
          o.c,
          title + ' 由' + c.name + ' 以 ' + a.amount + 'M 获得，退回 ' + o.a.amount + 'M，科研 +2',
          'warn'
        )
      }
    if (gpu) awards.push(() => c.leased.push({ units: g.env.lot, end: g.turn + 1 + LEASE }))
    else awards.push(() => c.team.push({ talent: a.target, end: g.turn + 1 + TENURE }))
    g.reports[c.id].bids += a.amount
    note(g, c, '竞得 ' + title + '，下轮生效，持续 ' + (gpu ? LEASE : TENURE) + ' 轮', 'good')
    record(g, gpu ? '算力竞拍' : '人才签约', c.name + ' 以 ' + a.amount + 'M 获得 ' + title, c.id)
  }
  // 分部按产品评测和承诺预算综合评选。结果统一在市场结算后生效。
  const entrants = plans.flatMap((p) =>
    p.rows.flatMap(({ action: a }) =>
      a.kind === 'city'
        ? [{ c: p.me, site: g.cities[a.index], ...cityOffer(g, p.me, g.cities[a.index], a.tier) }]
        : []
    )
  )
  for (const site of new Set(entrants.map((e) => e.site))) {
    const list = entrants.filter((e) => e.site === site)
    const win = maxBy(shuffled(list, rng(g.config.seed + '/city/' + g.turn + '/' + site.index)), (e) => e.value)!
    const place = CITIES[site.index] + ' · ' + OFFICE_TYPES[site.type].name
    for (const e of list)
      if (e !== win) {
        e.c.cash = round(e.c.cash + e.cost)
        e.c.science += 2
        note(
          g,
          e.c,
          CITIES[site.index] +
            ' 选择了' +
            win.c.name +
            '（' +
            win.value +
            ' 比 ' +
            e.value +
            '）。退回 ' +
            e.cost +
            'M，科研 +2',
          'warn'
        )
      }
    const { c, cost } = win
    g.reports[c.id].bids += cost
    note(g, c, place + ' 获批，预算 ' + cost + 'M，下轮生效，有效期 ' + CITY_YEARS + ' 年。', 'star')
    record(
      g,
      '城市网络',
      c.name +
        ' 在' +
        CITIES[site.index] +
        '设立' +
        OFFICE_TYPES[site.type].name +
        '，评标 ' +
        win.value +
        ' 分。',
      c.id
    )
    awards.push(() => {
      g.cities[site.index] = { ...site, owner: c.id, end: yearsAfter(g, g.turn + 1, CITY_YEARS) }
    })
  }
  for (const t of g.env.tenders) {
    const entries = plans.flatMap((p) =>
      p.rows.flatMap((r) =>
        r.action.kind === 'tender' && r.action.id === t.id
          ? [{ c: p.me, ...tenderScore(g, p.me, t, r.action.discount) }]
          : []
      )
    )
    if (!entries.length) continue
    const win = maxBy(shuffled(entries, rng(g.config.seed + '/tender/' + g.turn + '/' + t.id)), (o) => o.value)!
    for (const e of entries) {
      if (win === e) continue
      e.c.science += 2
      note(
        g,
        e.c,
        t.client + ' 选择了' + win.c.name + '（' + win.value + ' 比 ' + e.value + '），科研 +2',
        'warn'
      )
    }
    const c = win.c
    c.cash = round(c.cash + win.reward)
    c.tenders++
    c.nextBid = g.turn + 2
    c.market += 5
    g.reports[c.id].orders += win.reward
    note(g, c, '签下' + t.client + ' · 收入 +' + win.reward + 'M，商业 +5', 'star')
    record(g, '采购合同', c.name + ' 拿下 ' + t.client + ' 的订单，价值 ' + win.reward + 'M', c.id)
    awards.push(() => {
      c.rep = clamp(c.rep + 2, 0, 100)
      if (c.tenders >= 3) addMedal(g, c, '金牌供应商')
    })
  }
  return awards
}
function operations(g: Match, old: Match, plans: Plan[]) {
  const sales = clearMarkets(g, g.companies, old)
  const volume = sales.map((ss) => sum(ss.map((s) => s.units)))
  const total = sum(volume),
    peak = Math.max(...volume)
  for (const c of g.companies) {
    const r = g.reports[c.id],
      b = effects(g.rule === 'balance' ? old : g, c)
    c.sales = sales[c.id]
    for (const s of c.sales) {
      const m = c.models.find((m) => m.id === s.id)!
      m.reach = round(m.reach + s.units)
      m.margin = round(m.margin + s.revenue - s.service)
      c.brand[m.sector] = clamp(c.brand[m.sector] * 0.9 + Math.min(3, s.share * 0.08), 0, 40)
    }
    const share = total ? round((volume[c.id] / total) * 100) : 0
    const leader = peak > 0 && volume[c.id] === peak
    if (leader) c.roundsLed++
    r.revenue = round(sum(c.sales.map((s) => s.revenue)))
    r.service = round(sum(c.sales.map((s) => s.service)))
    r.upkeep = b.upkeep
    if(c.program){
      const terms=SERVICES[c.program.service]
      const message=SECTORS[c.program.sector].short+' · '+terms.title
      if(c.program.start===g.turn)record(g,'专项计划',c.name+' 启动'+message,c.id)
      note(g,c,message+' 已计入维护费 '+terms.cost+'M。','info')
    }else if(old.companies[c.id].program)note(g,c,'专项计划已结束，停止收取费用。')
    r.salary = b.salary
    r.grant = b.grant
    const fmt = standardFor(g, c)
    if (fmt?.family === 'api') r.royalty = fmt.founder === c.id ? members(g, fmt).length - 1 : -1
    const operatingProfit = round(r.revenue + r.hosting - r.service - b.salary - b.upkeep + b.grant + r.royalty)
    r.dividends = round((Math.max(0, operatingProfit) * c.equity) / 100)
    r.profit = round(operatingProfit - r.dividends)
    r.science += b.lab
    c.cash = round(c.cash + r.profit)
    c.science += b.lab
    c.profits = round(c.profits + r.profit)
    c.revenue = round(c.revenue + r.revenue + r.orders + r.hosting + r.hardware)
    if (plans[c.id].rows.some((r) => r.action.kind === 'promote')) c.market += 1.7
    const rel = (share * g.companies.length) / 100
    const operating = c.sales.length || r.hosting > 0 ? clamp((r.profit - b.grant + 8) / 14, 0, 2.45) : 0
    c.market += Math.min(3.2, rel * 1.8) + operating + (leader ? 0.8 : 0)
    const openVolume = sum(
      c.sales.filter((s) => c.models.some((m) => m.id === s.id && m.license === 'open')).map((s) => s.units)
    )
    const intensity = openVolume / (sum(g.env.demand) / g.companies.length)
    if (openVolume > 0) c.eco += Math.min(3.7, Math.sqrt(intensity) * 3.15) + Math.min(b.community, 1)
    const reviewed = sum(
      c.sales.filter((s) => c.models.some((m) => m.id === s.id && m.certified)).map((s) => s.units)
    )
    const coverage = reviewed / (sum(g.env.demand) / g.companies.length)
    c.civic += Math.min(4.1, Math.sqrt(coverage) * 3.8) + activePacts(g, c.id).length * 0.38
    if (c.cash >= 200) addMedal(g, c, '现金为王')
    if (c.roundsLed >= 5) addMedal(g, c, '行业领跑者')
    if (c.hosted >= CLOUD_TARGET) addMedal(g, c, '云服务商')
    if ((c.sold||0)>=10) addMedal(g,c,'显卡供应商')
    if (plans[c.id].ap === 3 && c.models.length === 0)
      note(g, c, '仍未进入市场。前往模型工坊发布第一款产品。', 'warn')
    for (const path of ROUTE_KEYS) {
      c[path] = round(c[path])
      if (c[path] >= goals(g)[path] && old.companies[c.id][path] < goals(g)[path])
        note(g, c, ROUTES[path].name + '路线进度达标，查看胜利工程。', 'star')
    }
    const sectors: (SectorSnapshot | null)[] = Array(5).fill(null)
    for (const s of c.sales) {
      const m = c.models.find((m) => m.sector === s.sector)!
      sectors[s.sector] = [m.price, s.share, round(s.revenue - s.service)]
    }
    const point = {
      sectors,
      cash: c.cash,
      tech: c.tech,
      market: c.market,
      eco: c.eco,
      civic: c.civic,
      score: score(g, c),
      share,
      income: round(r.revenue + r.orders + r.hosting + r.hardware),
      profit: r.profit,
    }
    c.history.push(point)
  }
}
function diplomacy(g: Match, plans: Plan[]) {
  const oldOffers = g.offers,
    offers: Pact[] = []
  const signed = new Set<Pact>()
  const release = (id: number, amount: number, text: string) => {
    const target = g.companies[id]
    target.cash = round(target.cash + amount)
    g.reports[id].transfers = round((g.reports[id].transfers ?? 0) + amount)
    note(g, target, text + ' +' + amount + 'M。', 'good')
  }
  const eligible = (i: number, j: number) =>
    !estranged(g,i,j) && !plans[i].rows.some(r=>hostileOrder(r.action,j)) && !plans[j].rows.some(r=>hostileOrder(r.action,i)) &&
    activePacts(g, i).length < 2 &&
    activePacts(g, j).length < 2 &&
    !activePacts(g, i).some((x) => x.from === j || x.to === j)
  for (const p of shuffled(plans, rng(g.config.seed + '/diplomacy/' + g.turn)))
    for (const { action: a } of p.rows)
      if (a.kind === 'accept') {
        const c = p.me,
          o = oldOffers.find((o) => o.from === a.from && o.to === c.id)!
        if (eligible(c.id, o.from)) {
          g.pacts.push({ ...o, end: g.turn + 4 })
          signed.add(o)
          if (o.bonus) release(c.id, o.bonus, g.companies[o.from].name + ' 支付签约金')
          const msg = g.companies[o.from].name + ' × ' + c.name + ' · ' + PACTS[o.deal].name + '，下轮起 3 轮'
          record(g, '商业合作', msg, c.id)
          for (const x of [c, g.companies[o.from]]) {
            x.deals++
            x.civic = round(x.civic + 1.5)
            note(g, x, msg + '，治理 +1.5', 'good')
          }
        } else note(g, c, estranged(g,c.id,o.from)?'争端期间暂停合作。':'本轮合作名额已经分配完毕。', 'warn')
      }
  for (const o of oldOffers) if (o.bonus && !signed.has(o)) release(o.from, o.bonus, '未签约，退回签约金')
  for (const p of plans)
    for (const { action: a } of p.rows)
      if (a.kind === 'propose') {
        const c = p.me
        if (eligible(c.id, a.to)) {
          offers.push({
            from: c.id,
            to: a.to,
            deal: a.deal,
            end: g.turn + 2,
            ...(a.bonus ? { bonus: a.bonus } : {}),
          })
          note(
            g,
            g.companies[a.to],
            c.name +
              ' 邀请你' +
              PACTS[a.deal].name +
              (a.bonus ? '，签约金 ' + a.bonus + 'M' : '') +
              '，下轮可答复。'
          )
        } else {
          if (a.bonus) release(c.id, a.bonus, '合作未成立，退回签约金')
          note(g, c, estranged(g, c.id, a.to) ? '争端期间暂停合作。' : '合作席位已满，邀请未生效。', 'warn')
        }
      }
  g.offers = offers
  if (g.env.ballot.length) {
    const votes = plans.flatMap((p) => p.rows.flatMap((r) => (r.action.kind === 'vote' ? [r.action.value] : [])))
    const order = shuffled(g.env.ballot, rng(g.config.seed + '/vote/' + g.turn))
    const win = votes.length ? maxBy(order, (k) => votes.filter((v) => v === k).length)! : ''
    if (win)
      for (const p of plans)
        if (p.rows.some((r) => r.action.kind === 'vote' && r.action.value === win)) {
          p.me.votes++
          p.me.civic = round(p.me.civic + 3)
          note(g, p.me, '支持的决议获通过，治理 +3', 'good')
        }
    g.rule = win
    const next = eraAt(yearOf(g)) + 1
    g.ruleEnd = next + 1 < ERAS.length ? firstTurnOf(g, ERAS[next + 1].year) : lengthOf(g)
    const line = win
      ? RULES[win].name +
        ' 通过 · ' +
        g.env.ballot.map((k) => RULES[k].name + ' ' + votes.filter((v) => v === k).length + '票').join(' / ')
      : '全员弃权，本时代无新决议'
    record(g, '产业议会', line)
    for (const c of g.companies) note(g, c, line, 'star')
  }
}
function settleProjects(g: Match, old: Match, plans: Plan[]) {
  for (const c of g.companies) {
    const was = old.companies[c.id],
      r = g.reports[c.id]
    const row = plans[c.id].rows.find((x) => x.action.kind === 'project')
    if (row?.action.kind === 'project') {
      const k = row.action.path,
        name = ROUTES[k].project
      if (c.project[k] === 2) {
        const check = review(g, c, k, {
          hearing: row.action.hearing,
          profit: r.profit,
          forks: c.forks - was.forks + (c.communityForks ?? 0) - (was.communityForks ?? 0),
          sold: (c.sold ?? 0) - (was.sold ?? 0),
        })
        const reason =
          c.cash < 0
            ? '期末资金为负'
            : !finishedStage(c, k)
              ? '前置成就已失效'
              : !check.met
                ? check.detail
                : ''
        if (reason) {
          c.project[k] = 1
          const refund = Math.floor(-row.cash * 0.8)
          c.cash = round(c.cash + refund)
          r.spend = round(r.spend - refund)
          note(
            g,
            c,
            '「' + name + '」验收未通过。' + reason + '，退回 ' + refund + 'M。保留一期，可再次申请。',
            'warn'
          )
          record(g, '验收推迟', c.name + ' · ' + name + '，' + reason, c.id)
        } else {
          note(g, c, '「' + name + '」通过验收。' + check.detail + '。', 'star')
          record(g, '胜利工程', c.name + ' · ' + name + ' 2/2', c.id)
        }
      } else {
        record(g, '胜利工程', c.name + ' · ' + name + ' 1/2', c.id)
        note(g, c, '「' + name + '」一期完成。二期验收须满足' + reviewText(g, k) + '。', 'star')
        for (const rival of g.companies)
          if (c !== rival)
            note(
              g,
              rival,
              c.name + ' 开建「' + name + '」，最快下轮完成。验收要求' + reviewText(g, k) + '。',
              'warn'
            )
      }
    }
    if (c.cash < 0) {
      c.rescued++
      r.emergency = round(22 - c.cash)
      c.cash = 22
      c.rep = Math.max(0, c.rep - 8)
      const stake = Math.min(10, Math.max(0, 90 - c.equity))
      c.equity += stake
      c.freezeUntil = g.turn + 2
      note(
        g,
        c,
        '紧急融资补至 22M，出让 ' +
          stake +
          '% 股权，声誉 −8，综合分 −25。下轮暂停竞拍、竞聘、投标、分部申请和胜利工程。',
        'warn'
      )
      record(g, '紧急融资', c.name + ' 触发紧急融资', c.id)
    }
    c.invested = round(c.invested + Math.max(0, r.spend - r.discount) + r.bids)
    r.delta = round(c.cash - was.cash)
    c.history.at(-1)!.cash = c.cash
  }
}
function endMatch(g: Match) {
  const order = ranking(g)
  const champions = order.filter((c) => ROUTE_KEYS.some((path) => c.project[path] === 2))
  if (!champions.length && g.turn + 1 < lengthOf(g)) return false
  const winners = champions.length ? champions : order
  const w = winners[0]
  const shared = winners
    .filter(
      (c) =>
        projectRatio(g, c) === projectRatio(g, w) &&
        score(g, c) === score(g, w) &&
        c.rep === w.rep &&
        c.cash === w.cash
    )
    .map((c) => c.id)
  const victory = ROUTE_KEYS.find((k) => w.project[k] === 2) || 'score'
  g.finish = { winner: w.id, victory, shared }
  record(g, '终局', w.name + ' · ' + (victory === 'score' ? '综合' : ROUTES[victory].name) + '胜利', w.id)
  return true
}
export function resolve(old: Match, orders: Action[][]): Match {
  if (old.finish || !Array.isArray(orders) || orders.length !== old.companies.length)
    throw new Error('本轮计划不完整或比赛已结束')
  if (old.turn < 0) {
    const stage = resolveOrigin(old, orders)
    if (stage.turn === 0) stage.env = createRound(stage)
    return stage
  }
  const plans = old.companies.map((c) => preview(old, c.id, orders[c.id]))
  const bad = plans.find((p) => p.error)
  if (bad) throw new Error(bad.me.name + ' · ' + bad.error)
  const g: Match = {
    ...old,
    cities: old.cities.slice(),
    industry: copyIndustry(old.industry),
    companies: plans.map((p) => p.me),
    reports: plans.map((p) => ledger(old, p)),
    log: old.log.slice(),
    founders: { ...old.founders },
    pacts: old.pacts.slice(),
    offers: old.offers.slice(),
  }
  innovations(g, old, plans)
  settleRisk(g)
  const awards = auctions(g, plans)
  clearCloud(g, plans)
  awards.push(...clearCards(g,old,plans))
  operations(g, old, plans)
  settleCommunity(g,old,plans)
  settleRelations(g,old,plans)
  diplomacy(g, plans)
  settleRecruitment(g, old, plans, TENURE)
  for (const award of awards) award()
  advanceIndustry(g, old, plans)
  settleProjects(g, old, plans)
  for (const c of g.companies) {
    c.rep = clamp(c.rep, 0, 100)
    Object.assign(c.history.at(-1)!, {
      score: score(g, c),
      tech: c.tech,
      market: c.market,
      eco: c.eco,
      civic: c.civic,
    })
  }
  advanceEpisode(old, g)
  if (endMatch(g)) return g
  g.turn++
  for (const c of g.companies) {
    for (const t of c.team) if (t.end === g.turn) note(g, c, TALENTS[t.talent].name + ' 合约到期，已离职。')
    c.team = c.team.filter((t) => t.end > g.turn)
    c.leased = c.leased.filter((t) => t.end > g.turn)
  }
  for (const s of g.cities)
    if (s.owner >= 0 && s.end <= g.turn) {
      note(g, g.companies[s.owner], CITIES[s.index] + '的分部合约到期，可重新申请。', 'warn')
      g.cities[s.index] = { ...s, owner: -1, end: 0 }
    }
  g.pacts = g.pacts.filter((p) => p.end > g.turn)
  g.env = createRound(g)
  return g
}
