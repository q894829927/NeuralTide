import type { Action, Bid, Company, Config, Match, Player, Ledger, Plan, Pact, SectorSnapshot } from './types'
import { term } from '../text/terms'
import { rng, shuffled, range, round, sum, clamp, maxBy, safeName } from './math'
import { cloudClient, nextPivotBenefits, pivotNote, serviceLoad } from './pivots'
import { challengeFor, deliveryIncome, deploymentLimit, facingMeta, inStudio, longText, panguProject, panguRenewal, professional, specialist, workflowLoad } from './traits'
import { settleCommunity, openRewards, SERVICES, programTitle, ecosystemUsers, projectAdoptions } from './programs'
import {clearCards} from './gpu'
import {settleRelations, estranged, hostileOrder, pactBetween} from './relations'
import { FACTIONS, SEAT_COUNTS, TALENTS, SECTORS, PACTS, RULES, ROUTES, ROUTE_KEYS, SCENARIOS, medalName } from './catalog'
import { freshIndustry, advanceIndustry, copyIndustry, standardFor, members } from './industry'
import { ORIGINS, startOrigins, resolveOrigin } from './origins'
import { clearCloud, CLOUD_TARGET } from './cloud'
import { advanceEpisode } from './episodes'
import { CITIES, CITY_YEARS, cityLayout, cityOffer, BRANCHES as OFFICE_TYPES } from './cities'
import { TRIALS, auditPoints } from './future'
import { DOSSIERS } from './dossiers'
import { yearOf, eraAt, lengthOf, ERAS, firstTurnOf, yearsAfter } from './history'
import { createRound, barAt, decisionFor } from './world'
import { majorInvestment } from './board'
import { paths, TECH, PAPERS } from './research'
import { preview, tenderScore, TENURE, LEASE, activePacts, MEETUP_SAVING } from './plan'
import { settleRecruitment } from './recruitment'
import { deviceRetention, industrialVision, settleRisk } from './products'
import { review, reviewText } from './review'
import {
  effects,
  forecast,
  ranking,
  score,
  clearMarkets,
  priceRate,
  goals,
  isComputeGrid,
  projectName,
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
    const license = c.style === 'share' ? (c.faction === 19 ? 'api' : 'open') :
      sector === 3 || sector === 0 ? 'private' : 'api'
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
  note(g, c, '里程碑 · ' + medalName(k), 'star')
}
function advantage(g: Match, c: Company, text: string) {
  const list = (g.reports[c.id].advantages ??= [])
  if (!list.includes(text)) list.push(text)
}
function innovations(g: Match, old: Match, plans: Plan[]) {
  const dm = g.companies.find(c => c.faction === 1)
  if (dm) {
    let paid = 0
    for (const [id, status] of Object.entries(old.publications ?? {})) {
      if (status !== 'public' || !g.companies.some(c => c !== dm && c.techs.includes(id))) continue
      g.publications![id] = 'cited'
      if (paid++ >= 2) continue
      dm.science += 2
      g.reports[dm.id].science += 2
      dm.rep++
      if (dm.pivot === 0) dm.tech++
      advantage(g, dm, '「' + TECH[id].name + '」首次被同行引用，你获得 2 点科研和 1 点声誉' + (dm.pivot === 0 ? '，另得 1 点技术分' : ''))
      record(g, '论文引用', dm.name + ' 的「' + TECH[id].name + '」被同行采用', dm.id)
    }
  }
  const cs = g.companies
  for (const id of g.available) {
    if (g.founders[id]) continue
    const list = cs.filter((c) => c.techs.includes(id))
    if (!list.length) continue
    g.founders[id] = list.map((c) => c.id)
    const title = TECH[id].name
    if (dm && list.length === 1 && list[0] === dm) {
      const published = plans[dm.id].rows.some(r => r.action.kind === 'research' && r.action.tech === id && r.action.publish)
      ;(g.publications ??= {})[id] = published ? 'public' : 'private'
      advantage(g, dm, title + (published ? ' · 已发表，同行研究该技术的基础科研消耗降低 18%。' : ' · 已保密，同行没有基础跟进折扣'))
    }
    for (const c of list) {
      c.firsts++
      c.tech += list.length === 1 ? 2 : 1
      c.rep += list.length === 1 ? 2 : 1
      note(
        g,
        c,
        (list.length === 1 ? '全球首研 ' : '同期首研 ') + title + '，额外获得 ' + (list.length === 1 ? 2 : 1) + ' 点技术分。',
        'star'
      )
    }
    record(
      g,
      '技术突破',
      list.map((c) => c.name).join('、') + ' 首次掌握「' + title + '」',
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
          text + (a.published ? '，你获得 7 点技术分、6 点生态分和 2 点声誉。' : '，你获得 12 点技术分，后续训练获得专项能力。'),
          'star'
        )
        record(g, '前沿研究', c.name + ' ' + text, c.id)
        if (c.papers.length === 3) addMedal(g, c, '跨学科学者')
      }
      if (a.kind === 'audit') {
        const m = c.models.find((m) => m.sector === a.sector)!
        if (c.faction === 4 && c.pivot === 0) {
          advantage(g,c, '评测规范 · 每次认证额外获得 1 点治理分')
        }
        note(g, c, m.name + ' 通过可靠性认证。你获得 ' + auditPoints({...was, pivot:c.pivot}, a.sector) + ' 点治理分和 1 点声誉。', 'good')
        record(g, '可靠性认证', c.name + ' 的「' + m.name + '」通过独立审查', c.id)
      }
      if (a.kind === 'trial') {
        const proof = c.proofs.at(-1)!
        note(g, c, '「' + proof.model + '」通过「' + TRIALS[a.test].name + '」试验。你获得 5 点技术分、2 点治理分和 2 点声誉。', 'star')
        record(
          g,
          'AGI 试验',
          `${c.name} 的「${proof.model}」以 ${proof.value} 分通过「${TRIALS[a.test].name}」试验`,
          c.id
        )
      }
    }
    if (delta.length) note(g, c, '掌握 ' + delta.map((id) => TECH[id].name).join('、'), 'good')
    const newProducts = c.models.filter((m) => m.released === g.turn && m.provider === undefined)
    for (const { action: a, ap, advantage: perk } of plans[c.id].rows) {
      if (perk) advantage(g, c, perk)
      if (a.kind === 'choice') {
        const option = decisionFor(old, c.id)!.options[a.index]
        if (majorInvestment(option)) note(g, c, `董事会 · ${option.name}，${option.detail}。`)
      }
      if (a.kind === 'listModel') {
        const m = c.models.find(m => m.sourceId === a.source)!
        record(g, '模型托管', `${c.name} 上架了 ${cs[m.provider!].name} 的「${m.name}」`, c.id)
        advantage(g, c, '托管 ' + m.name + '，部署费 ' + m.cost + 'M，免训练')
      }
      if (a.kind === 'reserveCluster') advantage(g, c, '已预付集群扩建费，下轮交付')
      if (a.kind === 'supply' && c.faction === 3) advantage(g,c,'显卡生产 · 已备货 ' + a.quantity + ' 批，可向同行或外部客户供货')
      if (a.kind === 'refresh') advantage(g, c, '更新知识库，保留原有客户和认证')
      if (a.kind === 'finance' && was.fundingBoost) advantage(g,c,'开发者平台 · 融资额提高 20%')
      if (ap === 0 && !(a.kind === 'host' && c.faction === 3 && perk) &&
          ['trial','center','host','publishArchive','promote','release','audit'].includes(a.kind))
        advantage(g,c, ({trial:'首项 AGI 试验',center:'建设专项中心',host:'挂牌算力',publishArchive:'开放旧版',promote:'新品推广',release:'开放权重',audit:'同系列复审'} as Record<string,string>)[a.kind] + '免 1 点行动')
    }
    for (const m of newProducts) {
      const sector = SECTORS[m.sector].short
      if (c.faction === 2 && m.size >= 2 && m.license === 'open' && m.quality >= barAt(yearOf(g))
        && !g.flagships?.some(x => x.stage === g.industry.waves.length)) {
        ;(g.flagships ??= []).push({id:m.id, stage:g.industry.waves.length, turn:g.turn, sector:m.sector, quality:m.quality})
        const notice = c.name + ' 开放了「' + m.name + '」的权重。随后 2 轮，' + SECTORS[m.sector].name +
          '领域内，评测不超过这款模型且报价高于参考价的 API 吸引力下降。每家同行首次用该版本训练时，算力需求再减 2 点。'
        record(g, '开放旗舰', notice, c.id)
        for (const rival of cs) if (rival !== c) note(g, rival, notice, 'info')
        advantage(g,c,notice)
      }
      if (c.faction === 5 && m.base && m.method === 'lite' && m.size <= 1)
        advantage(g,c,'知识蒸馏 · 微型或标准模型免除衍生能力损失')
      if (c.faction === 20 && m.license === 'private' && cs.some(o => o.opened.some(x => x.id === m.base)))
        advantage(g,c,'企业治理 · 用开放权重训练私有部署模型，基础训练成本再降 15%')
      if (c.faction === 23 && m.base && cs.some(o => o !== c && o.opened.some(x => x.id === m.base)))
        advantage(g,c,'聚合检索 · 使用同行权重时，算力需求再减 1 点。未选检索增强时，语言和可靠性各提高 4 分')
      if (c.faction === 8 && was.sales.some(s => s.sector === 1 && s.units > 0))
        advantage(g,c,'搜索反馈 · 上轮用户提供 1 份额外训练数据')
      if (longText(c,m)) advantage(g,c,'长文处理 · 语言能力提高 6 分，单位服务成本提高 10%')
      if (specialist(c,m)) advantage(g,c,'专业语料 · 推理 +2')
      if (c.faction === 22 && m.method === 'rag' && m.license === 'private') advantage(g,c,'企业知识库 · 免检索增强的 2 点额外算力')
      if (c.faction === 18 && m.sector === 2 && m.license === 'open') advantage(g,c,'创作社区 · 开源创意内容模型的基础训练成本降低 20%')
      const star = m.quality === top && top > previousHigh
      const line = m.name + ' · ' + sector + ' ' + m.quality.toFixed(1) + ' 分'
      if (star) {
        const records = g.reports[c.id].records ??= []
        records.push(m.id)
        if (c.faction === 0 && c.pivot === 0 && c.financing < 3) {
          c.fundingBoost = true
          advantage(g,c,'评测新高 · 下一次融资金额提高 20%，不叠加')
        }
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
          if (owner.faction === 2 && owner.pivot === 0 && owner.forks === old.companies[owner.id].forks + 1) {
            owner.eco += 0.5
            owner.science++
            g.reports[owner.id].science++
            advantage(g,owner, '开放生态 · 本轮首次有同行基于你的权重训练，你额外获得 1 点科研和 0.5 点生态分')
          }
          owner.science += peerResearch
          g.reports[owner.id].science += peerResearch
          owner.rep += 0.5
          c.licensed++
          note(
            g,
            owner,
            c.name + ' 用你的权重训练了新模型。你获得 ' + peer + ' 点生态分和 0.5 点声誉' + (peerResearch ? '，另得 ' + peerResearch + ' 点科研' : '') + '。',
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
        const message = c.name + ' 开放了' + (m.retired !== undefined ? '旧版' : '') + '「' + m.name + '」的权重'
        record(g, '开放权重', message, c.id)
        note(g, c, message + '，下轮起可供其他团队使用。', 'good')
      }
    }
    if (plans[c.id].rows.some((r) => r.action.kind === 'meetup')) {
      c.eco += 2.5
      note(g, c, '你举办了开发者日，获得 2.5 点生态分和 2 点声誉。', 'good')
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
    const outcome = gpu ? '拍下 ' + g.env.lot + ' 点算力' : '签下' + TALENTS[a.target].name
    const message = c.name + ' 以 ' + a.amount + 'M ' + outcome
    for (const o of items)
      if (o !== win) {
        o.c.cash = round(o.c.cash + o.a.amount)
        o.c.science += 2
        note(g, o.c, message + '。你收回 ' + o.a.amount + 'M，并获得 2 点科研。', 'warn')
      }
    if (gpu) awards.push(() => c.leased.push({ units: g.env.lot, end: g.turn + 1 + LEASE }))
    else awards.push(() => c.team.push({ talent: a.target, end: g.turn + 1 + TENURE }))
    g.reports[c.id].bids += a.amount
    note(g, c, outcome + '，下轮生效，持续 ' + (gpu ? LEASE : TENURE) + ' 轮', 'good')
    record(g, gpu ? '算力竞拍' : '人才签约', message, c.id)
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
          `${win.c.name} 获准在${CITIES[site.index]}设立分部（对方 ${win.value} 分，你方 ${e.value} 分）。你收回 ${e.cost}M，并获得 2 点科研。`,
          'warn'
        )
      }
    const { c, cost } = win
    g.reports[c.id].bids += cost
    note(g, c, place + ' 获批，预算 ' + cost + 'M，下轮生效，有效期 ' + CITY_YEARS + ' 年。', 'star')
    record(
      g,
      '城市网络',
      `${c.name} 在${CITIES[site.index]}设立${OFFICE_TYPES[site.type].name}，${term('cityScore')}为 ${win.value} 分。`,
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
          ? [{ c: p.me, outsource:r.action.outsource, ...tenderScore(g, p.me, t, r.action.discount, r.action.showcase, r.action.swarm) }]
          : []
      )
    )
    if (!entries.length) continue
    const win = maxBy(shuffled(entries, rng(g.config.seed + '/tender/' + g.turn + '/' + t.id)), (o) => o.value)!
    for (const e of entries) {
      if (e.m?.caseBidTurn === g.turn)
        advantage(g,e.c,'带「'+e.client+'」案例投标，评分 +'+e.casePoints+'，本轮该领域仅按常规比例续约')
      if (win === e) continue
      e.c.science += 2
      note(
        g,
        e.c,
        `${t.client}将订单交给了 ${win.c.name}（对方 ${win.value} 分，你方 ${e.value} 分）。你获得 2 点科研。`,
        'warn'
      )
    }
    const c = win.c
    const income = deliveryIncome(win.reward, win.outsource)
    c.cash = round(c.cash + income)
    c.tenders++
    c.nextBid = g.turn + (win.outsource ? 1 : 2)
    if (win.outsource) advantage(g, c, '委托交付费为 ' + round(win.reward-income) + 'M，下轮可继续投标')
    c.market += 5
    g.reports[c.id].orders += income
    note(g, c, `中标「${t.client}」　+${income}M　商业分 +5`, 'star')
    record(g, '采购合同', c.name + ' 拿下了' + t.client + '的订单，合同金额为 ' + win.reward + 'M', c.id)
    awards.push(() => {
      if (win.m && panguProject(c,win.m) && !win.m.benchmark) {
        win.m.benchmark = t.client
        const text = SECTORS[t.sector].name+' · 拿下「'+t.client+'」的订单，下轮起可额外续约或带案例投标。'
        note(g,c,'盘古行业标杆 · '+text,'star')
        record(g,'盘古行业标杆',c.name+' · '+text,c.id)
      }
      c.rep = clamp(c.rep + 2, 0, 100)
      if (c.tenders >= 3) addMedal(g, c, '金牌供应商')
    })
  }
  return awards
}
function operations(g: Match, old: Match, plans: Plan[]) {
  const sales = clearMarkets(g, g.companies, old)
  // 先确定实际成交，再评选接入版本。本轮用户只计一次，项目获选不追改销售结果。
  settleCommunity(g, old, plans)
  for (const c of g.companies) for (const sale of sales[c.id]) {
    if (sale.authorFee === undefined) continue
    const m = c.models.find(x => x.id === sale.id)!
    const author = g.companies[m.provider!]
    const ledger = g.reports[author.id]
    ledger.authorIncome = round((ledger.authorIncome ?? 0) + sale.authorFee)
    advantage(g, c, m.name + ' · 已分给原作者 ' + sale.authorFee + 'M')
    note(g, author, `${c.name} 托管了你的「${m.name}」，你获得 ${sale.authorFee}M 分成。`, 'good')
  }
  const volume = sales.map((ss) => sum(ss.map((s) => s.units)))
  const total = sum(volume),
    peak = Math.max(...volume)
  for (const c of g.companies) {
    const r = g.reports[c.id],
      b = effects(g.rule === 'balance' ? old : g, c)
    c.sales = sales[c.id]
    const local = cloudClient(c)
    if (local) advantage(g,c,pivotNote(c,local.name + ' · 预留 ' + serviceLoad(c) + ' 点算力，额外留住上轮 15% 的客户'))
    const program = c.program
    const product = program && c.models.find(m => m.sector === program.sector)
    if (program?.endpoint && product)
      advantage(g, c, pivotNote(c, SECTORS[program.sector].name + ' · 预留 2 点算力　收入 ¥' + priceRate(product, b).toLocaleString('zh-CN') + '/次'))
    if (c.faction === 14 && c.cluster) advantage(g,c,'集群研究 · 额外科研 +1，研究消耗 −' + (c.cluster >= 3 ? 12 : 8) + '%')
    if (c.faction === 17) {
      const n = Number(c.models.some(m => m.sector === 2)) + Number(c.models.some(m => m.sector === 1 || m.sector === 3))
      if (n) advantage(g,c,'多领域研究 · 科研 +' + n)
    }
    if (c.faction === 0 && program?.service === 'free' && product)
      advantage(g, c, '公开体验　收入 ¥' + priceRate(product, b).toLocaleString('zh-CN') + '/次')
    if (c.faction === 10 && program?.service === 'free' && product)
      advantage(g, c, '免费体验　收入 ¥' + priceRate(product, b).toLocaleString('zh-CN') + '/次（含广告补贴）')
    if (c.faction === 21 && r.hosting > 0) advantage(g,c,'云基础设施 · 算力成交获得 2.5 倍商业分')
    if (c.center && industrialVision(c))
      advantage(g,c,'工业视觉 · 专项中心免维护费 4M')
    for (const s of c.sales) {
      const m = c.models.find((m) => m.id === s.id)!
      if (c.faction === 4 && m.license === 'private' && m.size >= 2 && !m.certified && m.released === g.turn)
        advantage(g,c,'安全部署 · 私有部署免发布事故')
      if (c.faction === 16 && c.pivot === 0 && m.cacheStreak && s.units > 0)
        advantage(g,c,pivotNote(c,m.name + (m.cacheStreak >= 2 ? ' · 单位服务成本比普通版低 10%' : ' · 免去长文附加成本')))
      if (c.faction === 19 && (m.size === 0 || m.arch === 'edge'))
        advantage(g,c,'端侧计算 · 服务算力预留减少 65%' +
          (local?.id !== m.id && deviceRetention(old.companies[c.id], m) ? '，' + m.name + ' 额外留住上轮 10% 的老客户' : ''))
      if (old.companies[c.id].sales.some(s => s.sector === m.sector && s.units > 0)) {
        const renewal = panguRenewal(old,c,m)
        if (renewal) advantage(g,c,SECTORS[m.sector].name+' · 盘古标杆额外保留上轮 '+renewal*100+'% 的客户')
        if (c.faction === 13 && m.sector >= 3) advantage(g,c,'套件订阅 · 办公和编程额外保留 12% 客户')
        if (c.faction === 27 && m.sector === 2) advantage(g,c,'短视频社区 · 创意内容额外保留 16% 用户')
      }
      if (professional(c,m)) advantage(g,c,'专业工作流 · 单价提高 25%，额外留住上轮 15% 的客户，多预留 ' + workflowLoad(c) + ' 点算力')
      if (inStudio(g,m)) advantage(g,c,'专业制作 · 高于参考价部分的价格惩罚减半')
      if (m.compact && m.dual) advantage(g,c,'端侧协同 · 双档通用评测和客户匹配仅扣 1 分')
      if (facingMeta(g,m) && m.price > SECTORS[m.sector].price) {
        const left = challengeFor(g,m.sector)!.turn + 2 - g.turn
        note(g,c, m.name + ' 受开放旗舰影响，市场吸引力约降 14%（吸引力评分 −0.15）。' +
          (left ? '下轮可降至 ¥' + SECTORS[m.sector].price + ' 或换代。' : '影响已结束。'), 'warn')
      }
      m.reach = round(m.reach + s.units)
      m.margin = round(m.margin + s.revenue - s.service)
      c.brand[m.sector] = clamp(c.brand[m.sector] * 0.9 + Math.min(3, s.share * 0.08), 0, 40)
    }
    if (c.faction === 0 && c.program?.service === 'free' && g.expansion?.stage !== g.industry.waves.length) {
      const sector = c.program.sector
      const units = c.sales.find(x => x.sector === sector)?.units ?? 0
      if (units > 0 && sales.every((group, id) => id === c.id || (group.find(s => s.sector === sector)?.units ?? 0) < units)) {
        g.expansion = { stage:g.industry.waves.length, turn:g.turn, sector }
        c.brand[sector] = Math.min(40, c.brand[sector]+6)
        const text = c.name + ' 在' + SECTORS[sector].name + '领域开展「公开体验」，销量排名第一，该领域下轮需求提高 15%'
        record(g, '大众应用热潮', text, c.id)
        advantage(g, c, text + '。你在该领域的品牌值提高 6 点。')
        for (const rival of g.companies) if (rival !== c) note(g,rival,text,'info')
      }
    }
    const share = total ? round((volume[c.id] / total) * 100) : 0
    const leader = peak > 0 && volume[c.id] === peak
    if (leader) c.roundsLed++
    r.revenue = round(sum(c.sales.map((s) => s.revenue)))
    r.service = round(sum(c.sales.map((s) => s.service)))
    r.upkeep = b.upkeep
    if (c.program) {
      const { sector, service, start } = c.program
      const field = SECTORS[sector].name
      const title = '「' + programTitle(c, service, c.program.endpoint) + '」'
      if (start === g.turn) record(g, '专项计划', c.name + ' 为' + field + '启动' + title, c.id)
      note(g, c, field + title + '本轮维护费为 ' + SERVICES[service].cost + 'M。', 'info')
    } else if (old.companies[c.id].program) note(g, c, '专项计划已结束，不再收取维护费。')
    r.salary = b.salary
    r.grant = b.grant
    const fmt = standardFor(g, c)
    if (fmt?.family === 'api') r.royalty = fmt.founder === c.id ? members(g, fmt).length - 1 : -1
    const operatingProfit = round(r.revenue + (r.authorIncome ?? 0) + r.hosting - r.service - b.salary - b.upkeep + b.grant + r.royalty)
    r.dividends = round((Math.max(0, operatingProfit) * c.equity) / 100)
    r.profit = round(operatingProfit - r.dividends)
    r.science += b.lab
    c.cash = round(c.cash + r.profit)
    c.science += b.lab
    c.profits = round(c.profits + r.profit)
    c.revenue = round(c.revenue + r.revenue + (r.authorIncome ?? 0) + r.orders + r.hosting + r.hardware)
    if (plans[c.id].rows.some((r) => r.action.kind === 'promote')) c.market += 1.7
    const rel = (share * g.companies.length) / 100
    const operating = c.sales.length || r.hosting > 0 ? clamp((r.profit - b.grant + 8) / 14, 0, 2.45) : 0
    c.market += Math.min(3.2, rel * 1.8) + operating + (leader ? 0.8 : 0)
    const users = ecosystemUsers(c)
    if (users > 0) {
      const intensity = users / (sum(g.env.demand) / g.companies.length)
      const open = c.sales.some(s => s.units > 0 && c.models.some(m => m.id === s.id && m.license === 'open'))
      c.eco += Math.min(3.7, Math.sqrt(intensity) * 3.15) + (open ? Math.min(b.community, 1) : 0)
    }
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
      income: round(r.revenue + (r.authorIncome ?? 0) + r.orders + r.hosting + r.hardware),
      profit: r.profit,
    }
    c.history.push(point)
  }
}
function diplomacy(g: Match, old: Match, plans: Plan[]) {
  const oldOffers = g.offers,
    offers: Pact[] = []
  const signed = new Set<Pact>()
  const release = (id: number, amount: number, text: string) => {
    const target = g.companies[id]
    target.cash = round(target.cash + amount)
    g.reports[id].transfers = round((g.reports[id].transfers ?? 0) + amount)
    note(g, target, text + ' ' + amount + 'M。', 'good')
  }
  const eligible = (i: number, j: number, prior?: Pact) => {
    if (estranged(g, i, j) || plans[i].rows.some(r => hostileOrder(r.action, j)) ||
        plans[j].rows.some(r => hostileOrder(r.action, i))) return false
    // 期初有约才是续约。本轮若因争端失去原约，不能当作一笔新签约。
    if (prior) return !!pactBetween(g, i, j)
    return activePacts(g, i).length < 2 && activePacts(g, j).length < 2 && !pactBetween(g, i, j)
  }
  for (const p of shuffled(plans, rng(g.config.seed + '/diplomacy/' + g.turn)))
    for (const { action: a } of p.rows)
      if (a.kind === 'accept') {
        const c = p.me,
          o = oldOffers.find((o) => o.from === a.from && o.to === c.id)!
        const prior = pactBetween(old, c.id, o.from)
        if (prior) {
          if (!eligible(c.id, o.from, prior)) {
            note(g, c, '原协议中止，续约未生效。', 'warn')
            continue
          }
          // 双方互邀又同时接受时，只续一期。保留原付款方向和优先购卡权。
          const index = g.pacts.indexOf(prior)
          if (index < 0) continue
          g.pacts[index] = { ...prior, end: prior.end + 3 }
          const msg = g.companies[o.from].name + ' 与 ' + c.name + ' 续约「' + PACTS[prior.deal].name + '」3 轮。'
          record(g, '合作续约', msg, c.id)
          for (const id of [o.from, c.id]) note(g, g.companies[id], msg, 'good')
        } else if (eligible(c.id, o.from)) {
          g.pacts.push({ ...o, end: g.turn + 4 })
          const partners = [c.faction,g.companies[o.from].faction]
          if (partners.includes(13) && ((partners.includes(0) && o.deal === 'cloud') ||
              (partners.includes(2) && o.deal === 'channel')))
            record(g, o.deal === 'cloud' ? '超级计算与大模型的联盟' : '开放模型进入企业市场',
              c.name + ' 与 ' + g.companies[o.from].name + ' 签订了「' + PACTS[o.deal].name + '」协议', c.id)
          signed.add(o)
          if (o.bonus) release(c.id, o.bonus, '收到 ' + g.companies[o.from].name + ' 支付的签约金')
          const msg = `${g.companies[o.from].name} 与 ${c.name} 签订了「${PACTS[o.deal].name}」协议，下轮起生效，持续 3 轮`
          record(g, '商业合作', msg, c.id)
          for (const x of [c, g.companies[o.from]]) {
            x.deals++
            x.civic = round(x.civic + 1.5)
            note(g, x, msg + '，双方各获 1.5 点治理分', 'good')
          }
        } else note(g, c, estranged(g,c.id,o.from)?'争端期间暂停合作。':'本轮合作名额已经分配完毕。', 'warn')
      }
  for (const o of oldOffers) if (o.bonus && !signed.has(o)) release(o.from, o.bonus, '未签约，退回签约金')
  for (const p of plans)
    for (const { action: a } of p.rows)
      if (a.kind === 'propose') {
        const c = p.me
        const prior = pactBetween(old, c.id, a.to)
        if (eligible(c.id, a.to, prior)) {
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
              (prior ? ' 邀请你续约「' : ' 邀请你签订「') +
              PACTS[a.deal].name + '」协议' +
              (a.bonus ? '，签约后你将收到 ' + a.bonus + 'M 签约金' : '') +
              '，下轮可答复。'
          )
        } else {
          if (a.bonus) release(c.id, a.bonus, '合作未成立，退回签约金')
          note(g, c, prior ? '原协议中止，续约邀请未生效。' : estranged(g, c.id, a.to) ? '争端期间暂停合作。' : '合作名额已满，邀请失败。', 'warn')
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
          note(g, p.me, '你支持的议案已通过，你获得 3 点治理分。', 'good')
        }
    g.rule = win
    const next = eraAt(yearOf(g)) + 1
    g.ruleEnd = next + 1 < ERAS.length ? firstTurnOf(g, ERAS[next + 1].year) : lengthOf(g)
    const line = win
      ? RULES[win].name +
        ' 通过 · ' +
        g.env.ballot.map((k) => RULES[k].name + ' ' + votes.filter((v) => v === k).length + ' 票').join(' / ')
      : '全员弃权，本次未通过新决议'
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
        name = projectName(c, k),
        grid = isComputeGrid(c, k)
      if (c.project[k] === 2) {
        const check = review(g, c, k, {
          hearing: row.action.hearing,
          profit: r.profit,
          forks: c.forks - was.forks + projectAdoptions(c) - projectAdoptions(was),
          sold: (c.sold ?? 0) - (was.sold ?? 0),
        })
        const reason =
          c.cash < 0
            ? '期末资金为负'
            : !finishedStage(c, k)
              ? '立项成就已失效'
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
          record(g, '胜利工程', c.name + ' · ' + name + ' 2/2' + (grid ? ' · 全网接通' : ''), c.id)
        }
      } else {
        record(g, '胜利工程', c.name + ' · ' + name + ' 1/2' + (grid ? ' · 集群部署完成' : ''), c.id)
        const milestone = grid ? '一期完成，超算集群已部署' : '一期完成'
        note(g, c, `「${name}」${milestone}。二期验收时，${reviewText(g, k, true, c)}。`, 'star')
        for (const rival of g.companies)
          if (c !== rival)
            note(
              g,
              rival,
              c.name + ' 开建「' + name + '」，最快下轮完成。二期验收时，' + reviewText(g, k, true, c) + '。',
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
          '% 股权。你失去 8 点声誉和 25 点综合分。下轮暂停竞拍、竞聘、投标、分部申请和胜利工程。',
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
    ...(old.publications && {publications:{...old.publications}}),
    ...(old.flagships && {flagships:old.flagships.slice()}),
    pacts: old.pacts.slice(),
    offers: old.offers.slice(),
  }
  innovations(g, old, plans)
  settleRisk(g)
  const awards = auctions(g, plans)
  clearCloud(g, plans)
  awards.push(...clearCards(g,old,plans))
  operations(g, old, plans)
  for (const c of g.companies) {
    if (c.faction === 6) {
      const prior = old.companies[c.id]
      const units = Math.min(deploymentLimit(c),2 * (c.forks - prior.forks + (c.communityForks ?? 0) - (prior.communityForks ?? 0)))
      delete c.deployment
      if (units) {
        c.deployment = units
        advantage(g, c, `下轮专属部署需求 ${units} 点，挂牌价不超过${term('spotPrice')}的 75% 可优先成交`)
      }
    }
    if (c.faction === 7 && g.community?.some(w => !w.api && w.turn === g.turn && w.owner === c.id && w.limit === 0 &&
        c.opened.some(m => m.id === w.model && m.size === 1))) advantage(g,c,'轻量部署 · 标准模型进入微型社区项目')
    if (c.faction === 15 && ((c.communityForks ?? 0) > (old.companies[c.id].communityForks ?? 0) || c.forks > old.companies[c.id].forks)) {
      if (c.pivot >= 0) c.meetupCredit = true
      advantage(g, c, '开放社区 · 社区采用你的模型或同行用它训练新模型时，你每次额外获得 1 点科研' +
        (c.meetupCredit ? '，下次开发者日省 ' + MEETUP_SAVING + 'M，优惠不叠加' : ''))
    }
    if (c.faction===18 && g.community?.some(w=>!w.api && w.turn===g.turn && w.owner===c.id && w.sector===2)) {
      c.brand[2] = Math.min(40, c.brand[2] + 4)
      advantage(g,c,'创作社区 · 社区每采用一次你的创意内容模型，你在该领域的品牌值就提高 4 点')
    }
  }
  settleRelations(g,old,plans)
  diplomacy(g, old, plans)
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
  for (const p of plans) nextPivotBenefits(g,old,p)
  g.turn++
  for (const c of g.companies) {
    if (plans[c.id].rows.some(r=>r.action.kind==='reserveCluster')) c.cluster++
    for (const m of c.models) if (m.lockedUntil !== undefined && m.lockedUntil <= g.turn) {
      delete m.lockedUntil
      delete m.pricing
    }
    for (const t of c.team) if (t.end === g.turn) note(g, c, TALENTS[t.talent].name + '合约期满，已离职。')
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
