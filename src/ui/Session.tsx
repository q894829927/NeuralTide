import { LessonCard, LessonGoal, LessonResult } from './Training'
import { term, TERMS } from '../text/terms'
import { activeEpisode, EpisodeButton, EpisodeReport, EpisodeStrip } from './Episodes'
import { WINDOW } from '../game/episodes'
import { TurnClock } from './TurnClock'
import { useState, useEffect, useMemo, useRef } from 'react'
import {
  Zap,
  Coins,
  Boxes,
  FlaskConical,
  Building2,
  Volume2,
  VolumeX,
  Menu,
  Globe2,
  MessagesSquare,
  Handshake,
  Cpu,
  Landmark,
  ChevronRight,
  ChevronsRight,
  ChartNoAxesCombined,
  CircleHelp,
  CalendarDays,
  Users,
  ArrowRight,
  Save,
  Undo2,
  X,
  Plus,
  RadioTower,
  ChevronDown,
  Check,
  NotebookTabs,
  Lightbulb,
  ScrollText,
  Star,
  Eye,
  EyeOff,
  Trophy,
  Network,
  Activity,
} from 'lucide-react'
import {
  GameContext,
  ActionCost,
  useGame,
  Jump,
  type GameUI,
  type Page,
  type Overlay,
  type View,
  type SessionProps,
} from './game'
import { Bar, Brand, Face, IconButton, Modal, mark, money, signed, n1, type Icon } from './common'
import { FACTIONS, SECTORS, ROUTES, ROUTE_KEYS, TALENTS } from '../game/catalog'
import { incoming, estranged, priceWarning } from '../game/relations'
import { contribution } from '../game/brief'
import { vendors, cardName, cardInquiries, cardTerms, APPLICATIONS, GPUS, researchGeneration, currentGen } from '../game/gpu'
import { resolve } from '../game/engine'
import { recommendedSector } from '../game/advisor'
import { botOrders } from '../game/bot'
import { InboxButton, InboxPanel, UrgentStack } from './Inbox'
import { canHear, focusedReview, productBalance, sanctioned } from '../game/review'
import { preview, queue, AP, MAX_ORDERS, METRIC } from '../game/plan'
import { suggestedTender } from './tenders'
import { yearEntry, testsComplete, TRIALS, trialInfo } from '../game/future'
import { yearOf, firstTurnOf, turnLabel, lengthOf, campusAt, AGI_STAGE } from '../game/history'
import { NEWS, DECISIONS } from '../game/world'
import { DOSSIERS } from '../game/dossiers'
import { forecast, goals, projectName, projectProgress, ranking, projectReason } from '../game/economy'
import { era, eraName, phaseInfo } from '../game/industry'
import { TECH, techInfo, researchRecords, PAPERS, paperInfo } from '../game/research'
import { maxBy, range, round, sum } from '../game/math'
import type { Action, Design, Match, Route, Sale } from '../game/types'
import { play } from '../sound'
import { Research, ResearchWatch } from './Research'
import { Studio } from './Studio'
import { Resources, Market, Business } from './Operations'
import { Industry, Victory } from './Strategy'
import { Origins } from './Origins'
import { GoalStrip, GoalGuide } from './Goals'
import { commercialOptions, commercialReview, nextProject, reviewRace, reviewRisk, rivalBrief, rivalProjects } from './victoryRace'
import { load, save } from '../storage'
import { cityLimit, offices, CITIES_OPEN, cityOffer } from '../game/cities'
import { Overlays } from './Overlays'

const NAV: [Page, string, Icon][] = [
  ['campus', '园区', Building2],
  ['research', '研究院', FlaskConical],
  ['model', '模型工坊', Boxes],
  ['resources', '资源', Cpu],
  ['market', '市场', ChartNoAxesCombined],
  ['business', '商务', Handshake],
  ['industry', '产业', Globe2],
  ['victory', '胜局', Trophy],
]
// Pins are percentages of the original 1536 × 1024 canvas in every era.
const LANDMARKS: [Page, string, string, Icon, number, number][] = [
  ['research', '', '研究院', FlaskConical, 22, 32],
  ['model', '', '模型工坊', Boxes, 50, 25],
  ['resources', 'compute', '算力中心', Cpu, 79, 34],
  ['resources', 'team', '人才学院', Users, 18, 62],
  ['business', '', '商务会馆', Handshake, 50, 79],
  ['market', '', '交易市场', ChartNoAxesCombined, 82, 61],
]
const workplaces: Partial<Record<Action['kind'], string>> = {
  research: 'research', lab: 'research', study: 'research', paper: 'research', sponsor: 'research',
  listModel: 'model', reserveCluster: 'compute', refresh: 'market',
  launch: 'model', publishArchive: 'model', trial: 'model',
  supply: 'compute', quote: 'compute', withdraw: 'compute', buyCard: 'compute', expand: 'compute',
  host: 'compute', lease: 'compute', sellCluster: 'compute', center: 'compute',
  recruit: 'team', retain: 'team',
  city: 'business', tender: 'business', propose: 'business', accept: 'business', statement: 'business',
  consult: 'business', finance: 'business', meetup: 'business', policy: 'business', pivot: 'business',
  join: 'business', createStandard: 'business', project: 'business',
  price: 'market', pricing: 'market', routing: 'market', audit: 'market', retire: 'market',
  promote: 'market', release: 'market', program: 'market', swarm: 'market', privateCloud: 'market',
}
function workplace(a: Action) {
  if (a.kind === 'bid') return a.which === 'talent' ? 'team' : 'compute'
  return workplaces[a.kind]
}
function situation({ g, me, fx, orders, invites }: GameUI) {
  const records = researchRecords(g, me)
  return {
    research: g.available.filter((k) => !techInfo(g, me, TECH[k], fx.research, records).reason).length,
    reserved: invites.reserved[0],
    poached: g.recruiting?.filter((o) => o.owner === me.id &&
      !orders.some((a) => a.kind === 'retain' && a.talent === o.talent)).length ?? 0,
    invitation: invites.deals.length > 0,
    proposal: invites.proposals.length > 0,
  }
}
function Map() {
  const ctx = useGame(),
    { g, me, fx, go, open, orders, plan, locked } = ctx
  const [visible, labels] = useState(true)
  const advice = useAdvice(ctx, true)
  const year = yearOf(g),
    campus = campusAt(year, era(g))
  const decision = !g.finish && g.env.decision >= 0 && !orders.some((a) => a.kind === 'choice'),
    vote = !g.finish && g.env.ballot.length > 0 && !orders.some((a) => a.kind === 'vote')
  const status = situation(ctx)
  const alerts: Record<string, string> = locked ? {} : {
    compute: status.reserved ? '定向留货' : '',
    team: status.poached ? '专家竞聘 ×' + status.poached : '',
    business: status.invitation ? '合作邀约' : status.proposal ? '外交提议' : '',
  }
  const signals = [
    g.finish ? me.techs.length + ' 项技术' : status.research + ' 项可研究',
    me.count || g.finish ? me.models.length + ' 款在售' : '设计首款模型',
    fx.supply + ' 点算力',
    g.finish ? me.team.length + ' 位专家' : g.env.talent.length + ' 位候选',
    g.finish ? '中标 ' + me.tenders + ' 次' : g.env.tenders.length + ' 份招标',
    SECTORS[g.env.demand.indexOf(Math.max(...g.env.demand))].short + '需求领先',
  ]
  return (
    <>
      <div className={visible ? 'campus' : 'campus scenic'}>
        <div className="map-stage">
          <div
            className="map-image"
            key={campus}
            style={{ backgroundImage: `url("./art/campus${campus}.png")` }}
          />
          <div className="map-glass" />
          <div className="waterlights" aria-hidden="true">
            {range(35).map((i) => (
              <i
                key={i}
                style={{
                  left: (i % 2 ? (i * 3) % 30 : 70 + ((i * 3) % 30)) + '%',
                  top: 81 + ((i * 5.83) % 18) + '%',
                  animationDelay: -i * 0.35 + 's',
                }}
              />
            ))}
          </div>
          {visible &&
            LANDMARKS.map(([page, tab, label, I, x, y], i) => {
              const site = tab || page
              const rows = plan.rows.filter((r) => workplace(r.action) === site)
              const alert = alerts[site]
              const last = rows.at(-1)
              const action = last?.action
              const summary = action?.kind === 'research' ? TECH[action.tech].name
                : action?.kind === 'price' ? SECTORS[action.sector].short + '调价 ¥' + action.value : last?.label
              const detail = [signals[i], alert, ...rows.map((r) => '已排程 · ' + r.label)].filter(Boolean).join('，')
              const destination = !alert ? tab : site === 'compute' ? 'cards'
                : site === 'business' ? 'diplomacy' : tab
              return (
                <button
                  className={'landmark point-' + i}
                  data-planned={last ? rows.length : undefined}
                  data-signal={alert ? site === 'team' ? 'risk' : 'offer' : undefined}
                  key={label}
                  style={{ left: x + '%', top: y + '%' }}
                  aria-label={label}
                  aria-description={detail}
                  title={detail}
                  onClick={() => go(page, destination)}
                >
                  <span className="spot-icon">
                    <I size={20} />
                  </span>
                  <span className="spot-copy">
                    <b>{label}</b>
                    <small>{alert || signals[i]}</small>
                  </span>
                  {alert && <i className="spot-alert">!</i>}
                  {last && (
                    <span className="spot-plan">
                      <Check size={13} />
                      <span>已排程 · {summary}</span>
                      {rows.length > 1 && <em>+{rows.length - 1}</em>}
                    </span>
                  )}
                  <i className="pin" />
                </button>
              )
            })}
          {visible && (
            <button
              className={'map-center' + (decision || vote ? ' desktop-center' : '')}
              onClick={() => go('industry')}
            >
              <Globe2 />
              <span>产业演进</span>
            </button>
          )}
          {visible && (decision || vote) && (
            <button
              className="map-center pending"
              onClick={() => open(vote ? 'congress' : 'choice')}
            >
              {vote ? <Landmark /> : <NotebookTabs />}
              <span>{vote ? '议会表决' : '董事会决策'}</span>
            </button>
          )}
        </div>
        {visible && <UrgentStack />}
        <div className="map-bottom">
          {visible && (
            <button className="map-history" onClick={() => open('history')}>
              <span className="mark-year">{year}</span>
              <div>
                <small>产业年表</small>
                <b>{yearEntry(year)[0]}</b>
              </div>
              <ChevronRight size={17} />
            </button>
          )}
          {visible && (
            <button
              className="map-history map-cities"
              data-locked={cityLimit(g) === 0 || undefined}
              title={cityLimit(g) ? undefined : CITIES_OPEN[0] + ' 年开放'}
              onClick={() => go('business', 'cities')}
              aria-label="城市网络"
            >
              <Globe2 size={19} className={cityLimit(g) ? 'mint' : undefined} />
              <div>
                <small>
                  {cityLimit(g) ? '分部 ' + offices(g, me.id).length + ' / ' + cityLimit(g) : CITIES_OPEN[0] + ' 年开放'}
                </small>
                <b>城市网络</b>
              </div>
              <ChevronRight size={16} />
            </button>
          )}
          <button
            className="map-eye"
            onClick={() => labels(!visible)}
            title={visible ? '隐藏园区标记 / 欣赏园区' : '显示园区标记 / 返回经营'}
            aria-pressed={!visible}
            aria-label={visible ? '隐藏园区标记' : '显示园区标记'}
          >
            {visible ? <Eye size={18} /> : <EyeOff size={18} />}
            <span>{visible ? '欣赏园区' : '返回经营'}</span>
          </button>
        </div>
      </div>
      <div className="map-brief">
        <div className="spread">
          <span className="inline">
            <Face id={0} size={27} />
            {g.finish ? '赛季回顾' : '经营建议'}
          </span>
          <button className="link" onClick={() => open('finance')}>
            {g.finish ? '末轮利润' : '预计利润'} {signed(fx.profit)}M <ChevronRight size={14} />
          </button>
        </div>
        {advice.map((a) => (
          <button key={a.title} className="brief-action" onClick={a.click}>
            <span>
              <b className={a.priority ? 'amber' : ''}>{a.title}</b>
              <small>{a.text}</small>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </>
  )
}
type Debit = { id: number; cash: number; science: number }
const seatLabels = { auto: '代管', submitted: '已提交', thinking: '思考中', offline: '离线' } as const
function ReadyStrip() {
  const { net, open } = useGame()
  if (!net?.room) return null
  const { members, submitted } = net.room.state
  const badges = members.map((m) => {
    const code: keyof typeof seatLabels = m.auto ? 'auto' : submitted.includes(m.id) ? 'submitted' : m.online ? 'thinking' : 'offline'
    return { ...m, code, label: seatLabels[code] }
  })
  const summary = badges.map((m) => `${m.name} · ${m.label}`).join('，')
  return (
    <button className="ready-strip" title={summary} aria-label={`联机提交状态，${summary}`} onClick={() => open('session')}>
      <span className="mono">{submitted.length}/{members.length}</span>
      {badges.map((m) => (
        <span key={m.id} className="seat" data-status={m.code} title={`${m.name} · ${m.label}`}>
          <Brand f={m.faction} size={23} />
          <i>{m.code === 'submitted' && <Check size={11} />}</i>
        </span>
      ))}
    </button>
  )
}
function Header({ debit }: { debit?: Debit }) {
  const { g, me, plan, fx, open, go, guide, prefs, toggle, store, net } = useGame()
  const f = FACTIONS[me.faction]
  const stats: [Icon, string, string, () => void, string, string?][] = [
    [
      Coins,
      `可用${term('cash')}`,
      money(me.cash),
      () => open('finance'),
      '已扣计划支出和竞拍预留款。1M = 100 万。',
      g.finish ? undefined : signed(fx.profit),
    ],
    [
      FlaskConical,
      term('science'),
      n1(me.science),
      () => go('research'),
      `${term('science')}用于研究新技术。`,
      g.finish ? undefined : '+' + fx.lab,
    ],
    [
      Cpu,
      term('compute'),
      Math.max(0, fx.supply - plan.used) + ' / ' + fx.supply,
      () => go('resources', 'compute'),
      '每轮恢复。训练时算力不足，自动付费补租。本轮已挂牌则无法补租。',
    ],
    [
      Users,
      '专家',
      me.team.length + ' / 3',
      () => go('resources', 'team'),
      '竞聘专家，获得 5 轮专属加成。',
    ],
    [Star, term('reputation'), n1(me.rep), () => go('victory'), '声誉影响客户选择、投标评分和终局排名。'],
  ]
  return (
    <header className="hud">
      <button className="corp" onClick={() => open('profile')} title="公司档案与战略转型">
        <Brand f={me.faction} size={42} />
        <span>
          <b>{me.name}</b>
          <small className="mono">{f.badge}</small>
        </span>
        <ChevronDown size={16} />
        {me.pivot < 0 && DOSSIERS[me.faction].ready(me) && <i className="unread" />}
      </button>
      <div className="metrics">
        {stats.map(([I, name, value, click, title, sub], i) => (
          <button
            key={name}
            className={'metric metric-' + i}
            onClick={click}
            title={title}
          >
            <I size={21} />
            <span>
              <small>{name}</small>
              <strong>
                {value}
                {sub && <em className={sub.startsWith('-') ? 'danger' : 'mint'}>{sub}</em>}
              </strong>
              {i === 2 && <Bar thin cells={Math.min(fx.supply, 16)} value={fx.supply - plan.used} max={fx.supply} />}
            </span>
            {debit && ((i === 0 && debit.cash < 0) || (i === 1 && debit.science < 0)) && (
              <b aria-hidden="true" className="debit" key={debit.id}>{i ? n1(debit.science) : money(debit.cash)}</b>
            )}
          </button>
        ))}
      </div>
      <ReadyStrip />
      <div className="top-actions">
        <InboxButton />
        {net ? (
          <button
            className="icon-btn online-btn"
            title="对战房间"
            aria-label="对战房间"
            onClick={() => open('session')}
          >
            <MessagesSquare size={20} />
            {net.unread && <i className="unread" />}
          </button>
        ) : (
          <IconButton icon={Save} label="保存进度" click={store} />
        )}
        <IconButton
          icon={prefs.volume ? Volume2 : VolumeX}
          label={prefs.volume ? '静音' : '开启声音'}
          className="secondary-icon"
          click={toggle}
        />
        <IconButton icon={CircleHelp} label="经营手册" className="secondary-icon" click={guide} />
        <IconButton icon={Menu} label="菜单" click={() => open('menu')} />
      </div>
    </header>
  )
}
function PlanRibbon() {
  const { plan, undo, locked, watchId } = useGame()
  return (
    <div className="plan-ribbon">
      {watchId && <ResearchWatch />}
      <div className="planned">
        {plan.rows.slice(0, AP).map(({ label, ap }, i) => (
          <span className="order" key={i}>
            <button title={'撤销' + label} aria-label={'撤销' + label} disabled={locked} onClick={() => undo(i)}>
              <ActionCost ap={ap} /><span>{label}</span><X size={13} />
            </button>
          </span>
        ))}
      </div>
      <button className="link" disabled={!plan.rows.length || locked} onClick={() => undo()} title="Ctrl+Z">
        <Undo2 size={15} />撤销
      </button>
    </div>
  )
}
function Ticker({ expanded }: { expanded: boolean }) {
  const { g, go, open } = useGame()
  const cycle = phaseInfo(g),
    news = NEWS[g.env.news]
  return (
    <div className="world-strip">
      <button className="date" onClick={() => open('history')}>
        <CalendarDays size={17} />
        {turnLabel(g)}
      </button>
      <button className="era" onClick={() => go('industry')}>
        <i />
        {eraName(g)}
      </button>
      <button className="cycle" onClick={() => go('industry', 'capital')} style={mark(cycle.color)}>
        <Activity size={16} />
        {cycle.name}
      </button>
      <EpisodeButton />
      <TurnClock />
      <button className="news" onClick={() => open('news')} title={news.text}>
        <RadioTower size={15} />
        <b>{news.title}</b>
        <span>{news.text}</span>
        <ChevronRight size={15} />
      </button>
      {g.turn > 0 && (
        <button className="last-report" onClick={() => open('report')}>
          <ScrollText size={15} />
          简报
        </button>
      )}
      {expanded && !g.finish && <PlanRibbon />}
    </div>
  )
}
type Advice = { title: string; text: string; click: () => void; priority?: boolean }
function useAdvice(ctx: GameUI, onMap: boolean, guiding = false) {
  const { g, lesson, prefs, adviceTurns } = ctx
  const ordinary = prefs.hints && !guiding && !activeEpisode(g)
  const visible = lesson?.state === 'active' ? [] : tips(ctx, onMap).filter(a => {
    if (a.priority) return true
    const last = adviceTurns.get(a.title + a.text)
    return ordinary && (last === undefined || last === g.turn || g.turn - last > 2)
  }).slice(0, 2)
  // 仅记住本局实际列出的普通建议。换页、改计划不让当轮建议消失。
  useEffect(() => {
    for (const a of visible) if (!a.priority) adviceTurns.set(a.title + a.text, g.turn)
  }, [visible, adviceTurns, g.turn])
  return visible
}
function tips(ctx: GameUI, onMap = false): Advice[] {
  const { g, me, lossAlert, orders, plan, go, open, lesson, invites, focusPath, can, view } = ctx
  const here = (page: Page, tab: string, defaultTab = false) =>
    view.page === page && (view.tab === tab || (defaultTab && !view.tab))
  const out: Advice[] = [],
    add = (title: string, text: string, click: () => void, priority = false) =>
      out.push({ title, text, click, priority })
  if (g.finish) {
    add('赛季已结束', '展开最终排名与改写的产业史。', () => open('result'), true)
    return out
  }
  if (ctx.locked || ctx.net?.status || orders.length >= MAX_ORDERS) return out
  const has = (k: Action['kind']) => orders.some((a) => a.kind === k)
  const task = lesson?.challenge
  if (task?.turn === g.turn && !here('market', 'sales', true) && !has('price') && !has('launch') && !has('promote')) {
    add('练习 · 守住' + SECTORS[task.sector].name + '市场',
      '争取 ' + task.share + '% 的份额，同时让产品贡献为正。试试调价或推广。',
      () => go('market', 'sales', task.sector))
  }
  const rivals = rivalProjects(g, me.id)
  const rival = rivals[0]
  const project = nextProject(ctx)
  const race = project && reviewRace(ctx, rivals, project)
  const planning = here('victory', 'paths', true)
  if (race && !planning) {
    const options = race.project.path === 'market' ? commercialOptions(ctx, race.project) : ''
    const status = has('project') ? '已申请验收' : race.project.hearing ? '可申请听证和验收' : '可申请验收'
    add(
      status + ' · ' + race.lead,
      race.comparison + '。' + (options || '同轮通过先比达成率。'),
      () => go('victory'),
      true
    )
  } else if (rival && !planning && !here('victory', 'intel')) {
    const { c, k, status } = rival
    if (status)
      add(status.title, rivalBrief(ctx, status), () => go('victory', 'intel', c.id), true)
    else add(c.name + ' · ' + ROUTES[k].name + '达标', '已可筹建「' + projectName(c, k) + '」。',
      () => go('victory'), true)
  }
  const pendingProject = project?.path
  const finishing = focusPath && me[focusPath] >= goals(g)[focusPath]
  if (pendingProject && !planning && !race && !has('project'))
    add(
      (me.project[pendingProject] ? '可验收' : '可建造') + projectName(me, pendingProject),
      pendingProject === 'civic' && canHear(g, me) && plan.ap >= 2
        ? (sanctioned(g, me) ? '上轮受到谴责。' : '对手有降价抢客记录。') + '花 2 点行动可同时听证和验收。'
        : (me.project[pendingProject] ? '本轮可申请验收。' : '最快下轮验收。') +
          (pendingProject === 'market' ? ctx.commercial.rule : focusedReview(g, pendingProject)) + '。',
      () => go('victory'),
      true
    )
  if (!onMap && g.env.decision >= 0 && !has('choice'))
    add(DECISIONS[g.env.decision].title, '董事会 · 仅限本轮', () => open('choice'), true)
  if (!onMap && g.env.ballot.length && !has('vote'))
    add('产业议会正在投票', '得票最多的议案从下轮起生效，影响所有公司。', () => open('congress'), true)
  if (rival?.started || pendingProject || (focusPath && me.project[focusPath])) return out
  const invitation = invites.proposals
  if (!onMap && invitation.length)
    add(
      '本轮外交',
      invitation.length > 1 ? invitation.length + ' 份提议，可选 1 项。' : '收到友好或和解提议。',
      () => open('relation'),
      true
    )
  const available = invites.reserved.filter(c => !can({ kind: 'buyCard', vendor: c.id, slot: 0 }))
  const reserved = available[0]
  if (reserved && !here('resources', 'cards'))
    add(
      available.length > 1 ? available.length + ' 家公司为你留货' : reserved.name + ' 为你留货',
      available.length > 1 ? '本轮可选购一批。' : cardName(reserved.stock!) + '，每批 ' + reserved.stock!.price + 'M。',
      () => go('resources', 'cards'),
      true
    )
  const offer = invites.deals.find(o => !can({ kind: 'accept', from: o.from }))
  if (offer && !here('business', 'diplomacy') && !here('business', 'sharing'))
    add('收到合作邀请', '本轮可答复一份邀请。新签或续约后，从下轮起合作 3 轮。', () => go('business', 'diplomacy', offer.from), true)
  if (out.length >= 2) return out
  if (me.faction === 3 && !here('resources', 'cards') && !me.stock && !has('supply') && plan.ap && !finishing && g.turn + 1 < lengthOf(g)) {
    const supply = (develop = false) => !can({
      kind: 'supply', use: 'training', quantity: 1, to: -1,
      price: cardTerms(g, me, 'training', develop).reference, ...(develop && { develop }),
    })
    const gen = researchGeneration(g, me)
    if (gen !== undefined && gen > currentGen(g) && supply(true)) {
      add(GPUS[gen].name + ' · 抢先研发', '本轮可提前备好下一代增强卡，下轮上市。也可继续生产本代。', () => go('resources', 'cards', me.id))
    } else if ((me.sold || 0) < 3 && supply()) {
      const ask = cardInquiries(g, me, orders)[0]
      add('英伟达 · 显卡供应', ask
        ? g.companies[ask.buyer].name + ' 询价 1 批' + APPLICATIONS[ask.use] + '卡，' + (gen !== undefined ? '标准款预算 ' : '预算 ') + ask.budget + 'M。'
        : gen !== undefined ? '首批备货可研发训练卡或推理卡，也可按标准款量产。' : '查看下轮采购需求，按预算备货或为伙伴预留库存。',
        () => go('resources', 'cards', ask?.buyer ?? me.id))
    }
  }
  const possible = !here('business', 'tenders', true) && (!finishing || focusPath === 'market') && suggestedTender(ctx)
  if (possible) {
    const { t, comparison, count } = possible
    add('可投标 · ' + t.client, (count ? '未让价' : '') + comparison + ' · 最高 ' + t.reward + 'M',
      () => go('business', 'tenders', t.id))
  }
  if (finishing && focusPath !== 'tech') return out
  if (
    era(g) >= AGI_STAGE - 1 && !here('industry', 'trials') && !has('trial') &&
    TRIALS.some((_, test) => me.models.some(m => !trialInfo(g, me, test, m).reason &&
      !can({ kind: 'trial', test, sector: m.sector })))
  )
    add(
      '可参加 AGI 试验',
      '试验通过数　本公司 ' + me.proofs.length + '/3　全行业 ' + testsComplete(g) + '/3',
      () => go('industry', 'trials'), focusPath === 'tech'
    )
  if (!plan.ap || finishing) return out
  const paper = PAPERS.find((_, i) => !paperInfo(g, me, i).reason && !can({ kind: 'paper', topic: i, published: false }))
  if (paper && !here('research', 'papers'))
    add(
      '前沿研究 · ' + paper.name,
      '试验已通过，可选择内部应用或公开成果。',
      () => go('research', 'papers')
    )
  if (me.cash < 12 && (!can({ kind: 'finance' }) || !can({ kind: 'consult' })))
    add(
      '补充资金',
      can({ kind: 'consult' }) ? '查看本轮融资条件。' : '承接技术咨询，立即获得 ' + METRIC.consult + 'M。',
      () => open('finance'),
      true
    )
  if (!me.techs.length && !me.models.length && !here('research', 'tree', true) && g.available.some(tech => !can({ kind: 'research', tech })))
    add('选定技术方向', '先研究一项基础技术，为首款产品做准备。', () => go('research'))
  if (!me.models.length && view.page !== 'model') add(me.count ? '推出新模型' : '发布首款模型', '选好领域和方案，看看预计能赚多少。', () => go('model'))
  if (me.pivot < 0 && !can({ kind: 'pivot', index: 0 }))
    add('可进行战略转型', '花 1 点行动选择一项专长，结算后不能改选。', () => open('profile'))
  const fresh = CITIES_OPEN.includes(yearOf(g)) && g.turn === firstTurnOf(g, yearOf(g))
  if (!here('business', 'cities') && !has('city') && (fresh || me.cash > 120) && g.cities.some(s =>
    !cityOffer(g, me, s, 0).reason && !can({ kind: 'city', index: s.index, tier: 0 })))
    add('可设立城市分部', '用在售产品竞标。选址靠近自己或合作伙伴的分部，可增强分部专长。', () => go('business', 'cities'))
  const { start, standards } = g.industry
  if (!here('industry', 'standards') && me.models.length && me.standard < 0 && era(g) < AGI_STAGE &&
    (start === g.turn || standards.some(s => s.established === g.turn - 1))) {
    const join = standards.some(s => !can({ kind: 'join', founder: s.founder }))
    const create = !can({ kind: 'createStandard', family: me.models[0].license, name: '行业标准' })
    if (join || create)
      add('争夺行业标准', join && create ? '可发起或加入标准。' : join ? '可加入同行制定的标准。' : '可发起新标准。', () => go('industry', 'standards'))
  }
  if (!here('resources', 'team') && !me.team.length && g.env.talent.some(target => !can({ kind: 'bid', which: 'talent', target, amount: TALENTS[target].base })))
    add('招募科研伙伴', '各家公司秘密出价。若落选，你将收回签约金并获得 2 点科研。', () => go('resources', 'team'))
  if (lossAlert && !here('market', 'losses') && !here('market', 'portfolio'))
    add('查看亏损产品', lossAlert.summary, () => go('market', 'losses'))
  return out
}
function Coach() {
  const ctx = useGame()
  const { g, me, view, plan, orders, fx, go, open, end, changePrefs, net } = ctx
  const ordered = (kind: Action['kind']) => orders.some((a) => a.kind === kind)
  const here = (page: Page, tab = '') => view.page === page && (!tab || view.tab === tab)
  const path =
    (page: Page, tab = '', index?: number) =>
    () =>
      go(page, tab, index)
  const sector = recommendedSector(g, me, me.techs.length ? TECH[me.techs[0]].branch : undefined)
  const pageTitle = ['首款产品', '留住客户', '选定方向'][g.turn]
  function lesson() {
    if (!plan.ap) {
      if (g.env.decision >= 0 && !ordered('choice'))
        return {
          hint: '董事会来信 · ' + DECISIONS[g.env.decision].title,
          label: '看看选择',
          click: () => open('choice'),
        }
      if (g.env.ballot.length && !ordered('vote'))
        return {
          hint: '得票最多的议案将影响所有公司。',
          label: '前往投票',
          click: () => open('congress'),
        }
      return {
        hint: '行动点已用完，准备结算。',
        label: net ? '提交本轮' : '结算本轮',
        click: end,
      }
    }
    if (!me.techs.length && !me.models.length && plan.ap >= 2) {
      if (here('research') && (!view.tab || view.tab === 'tree'))
        return { hint: '任选一项亮起的技术，点「研究技术」。研究会消耗科研，新技术本轮就能用。' }
      return {
        hint: '每轮有 3 点行动。先花 1 点行动研究基础技术，再把研究成果用于训练。',
        label: '挑选技术',
        click: path('research'),
      }
    }
    if (!me.models.length) {
      if (me.cash < 6)
        return {
          hint: '资金快用完了，可以用一次技术咨询换取 13M。',
          label: '查看收支',
          click: () => open('finance'),
        }
      if (here('model') && view.tab !== 'library')
        return { hint: '核对训练成本和预计份额。选好方案后点「训练并发布」。' }
      return {
        hint: '试试' + SECTORS[sector].name + '。在工坊比较方案的成本、报价和评测。',
        label: '去模型工坊',
        click: path('model', 'editor', sector),
      }
    }
    if (g.turn === 0) {
      if (here('resources', 'team'))
        return { hint: '试试竞聘一位能加强主业的专家。签约金现在预留，落选会退款。' }
      if (!ordered('bid') && !me.team.length)
        return {
          hint: g.config.golden
            ? '主力产品已上市。查看本轮待办，或为团队竞聘一名专家。'
            : '产品已入计划。试着竞聘专家，也可用剩余行动继续研究。',
          label: '看看候选人',
          click: path('resources', 'team'),
        }
      return {
        hint: '上方显示可用资金。点击资金查看收入与支出预估，留意维护费。',
        label: '检查收支',
        click: () => open('finance'),
      }
    }
    if (g.env.decision >= 0 && !ordered('choice'))
      return {
        hint: '董事会来信 · ' + DECISIONS[g.env.decision].title,
        label: '作出决策',
        click: () => open('choice'),
      }
    if (g.turn === 1) {
      const product = me.models[0]
      if (fx.profit < 0 && me.cash < 20)
        return {
          hint: '预计亏损，可接单或融资。结算时余额为负，会触发紧急融资。',
          label: '筹措资金',
          click: () => open('finance'),
        }
      if (!ordered('price') && !ordered('promote') && !ordered('audit') && !ordered('launch')) {
        if (here('market') && view.tab !== 'portfolio' && view.tab !== 'losses')
          return { hint: '拖动报价，查看预计份额和收益。' }
        return {
          hint: '首轮已结算。查看「' + product.name + '」的客户与竞争者，试试调整价格。',
          label: '查看定价',
          click: path('market', 'sales', product.sector),
        }
      }
      const tender = suggestedTender(ctx)
      if (!tender || (here('business') && (!view.tab || view.tab === 'tenders'))) return
      return {
        hint: '价格策略已调整。符合要求的模型能参与公开招标，赢得额外收入。',
        label: '查找采购合同',
        click: path('business', 'tenders', tender.t.id),
      }
    }
    if (here('victory'))
      return {
        hint: '目标可随时更换。路线分与成就达标后可开工，最快 2 轮建成。',
        label: '看产业走向',
        click: path('industry'),
      }
    return {
      hint: '用户最多也可能输给其他路线。看看四条胜利路线的要求，再决定下一笔投资。',
      label: '比较胜利条件',
      click: path('victory'),
    }
  }
  if (here('business', 'tenders') && view.index !== undefined && !ordered('tender')) return null
  const guide = lesson()
  if (!guide) return null
  return (
    <div className="coach">
      <div className="spread">
        <b>
          <Lightbulb size={14} />
          开局提示 {g.turn + 1}/3 · {pageTitle}
        </b>
        <button
          aria-label="关闭开局提示"
          title="可在游戏设置里重新开启"
          onClick={() => changePrefs({ coach: false })}
        >
          <X size={15} />
        </button>
      </div>
      <p>{guide.hint}</p>
      {guide.label && (
        <button onClick={guide.click} className="link">
          {guide.label} <ArrowRight size={14} />
        </button>
      )}
    </div>
  )
}
function Orders({ mobile = false }: { mobile?: boolean }) {
  const ctx = useGame(),
    { g, plan, open, me, fx, undo, prefs, go, locked } = ctx
  const empty = plan.ap
  const place = ranking(g).findIndex((x) => x.id === me.id) + 1
  const guiding = g.turn < 3 && !(g.turn === 2 && ctx.focusPath) && prefs.coach && !locked && !ctx.lesson
  const episode = activeEpisode(g)
  const visible = useAdvice(ctx, !mobile && ctx.view.page === 'campus', guiding)
  return (
    <aside className={'agenda' + (mobile ? ' on-mobile' : '')}>
      <div className="agenda-heading">
        <div className="spread">
          <h3>{g.finish ? (mobile ? me.name : '赛季回顾') : '回合计划'}</h3>
          <span className="mono">
            {episode ? '挑战第 ' : '第 '}<strong>{(episode?.elapsed ?? g.turn) + 1}</strong> / {episode ? WINDOW : lengthOf(g)} 轮
          </span>
        </div>
        {!g.finish && <div className="ap-row">
          <div className="ap-blips">
            {range(AP).map((i) => (
              <i className={i >= empty ? 'spent' : ''} key={i}>
                <Zap size={14} fill="currentColor" />
              </i>
            ))}
          </div>
          <span>{locked ? '已锁定' : `剩余 ${empty} ${TERMS.ap.unit}${term('ap')}`}</span>
          <button className="link" disabled={!plan.rows.length || locked} onClick={() => undo()}>
            <Undo2 size={15} />
            撤销
          </button>
        </div>}
      </div>
      <div className="agenda-list scroller">
        <div className="planned">
          {plan.rows.map(({ label, cash, science, ap }, i) => (
            <div className={'order ' + (!ap ? 'free' : '')} key={i + '-' + label}>
              {ap ? <ActionCost ap={ap} /> : <Check className="tick" size={14} />}
              <b title={label}>{label}</b>
              {!!science && <span className="nowrap">{term('science')} {signed(science)}</span>}
              {!!cash && <span className={cash > 0 ? 'mint' : 'soft'}>{signed(cash)}M</span>}
              <button
                onClick={() => undo(i)}
                disabled={locked}
                title={'撤销' + label}
                aria-label={'撤销' + label}
              >
                <X size={14} />
              </button>
            </div>
          ))}
          {!locked &&
            range(empty).map((i) => (
              <button key={i} className="blank-order" onClick={() => open('tips')}>
                <Plus size={15} />
                <span>安排第 {AP - empty + i + 1} 项行动</span>
              </button>
            ))}
        </div>
        {guiding && <Coach />}
        {!g.finish && ctx.watchId && <ResearchWatch />}
        {episode ? <EpisodeStrip episode={episode} /> : <GoalStrip />}
        {visible.length > 0 && !locked && (
          <div className="advisor">
            <div className="spread">
              <div className="inline">
                <Face id={0} size={30} />
                <b>经营建议</b>
              </div>
              <span className="eyebrow">ADVISOR</span>
            </div>
            {visible.map((a, i) => (
              <button key={i} onClick={a.click}>
                <div>
                  <b className={a.priority ? 'amber' : ''}>{a.title}</b>
                  <small>{a.text}</small>
                </div>
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
        )}
        {g.turn > 0 && (
          <button className="mini-report" onClick={() => open('report')}>
            <span className="inline">
              <ScrollText size={16} />
              {g.finish ? '末轮' : '上轮'}{term('netCash')}
            </span>
            <strong className={g.reports[me.id].delta >= 0 ? 'mint' : 'danger'}>
              {signed(g.reports[me.id].delta)}M
            </strong>
            <ChevronRight size={14} />
          </button>
        )}
        <div className="push-bottom" />
        <button className="ranking-mini" onClick={() => go('victory', 'rank')}>
          <span className="inline">
            <Trophy size={16} />
            行业排名
          </span>
          <b>
            第 {place} / {g.companies.length}
          </b>
          <ChevronRight size={14} />
        </button>
      </div>
      <div className="agenda-foot">
        <button className="spread" onClick={() => open('finance')}>
          <span>{g.finish ? '末轮营业利润' : '预计营业利润'}</span>
          <strong className={fx.profit < 0 ? 'danger' : 'mint'}>{signed(fx.profit)}M</strong>
          <ChevronRight size={14} />
        </button>
        <button className="spread" onClick={() => open('finance')}>
          <span>{g.finish ? '最终可用资金' : '期末资金预估'}</span>
          <b>{money(g.finish ? me.cash : me.cash + fx.profit)}</b>
        </button>
      </div>
    </aside>
  )
}
function PlanMenu({ close }: { close: () => void }) {
  const ctx = useGame(),
    { go, open, plan } = ctx
  const suggestions = tips(ctx).slice(0, 2)
  const shortcuts: [Page, string, string, Icon][] = [
    ['research', '', '研究技术', FlaskConical],
    ['model', '', '设计模型', Boxes],
    ['market', '', '经营市场', ChartNoAxesCombined],
    ['resources', 'team', '招募人才', Users],
    ['resources', 'compute', '获取算力', Cpu],
    ['business', '', '竞标合同', ScrollText],
    ['business', 'diplomacy', '合作与外交', Handshake],
    ['industry', '', '产业攻关', Globe2],
    ['industry', 'standards', '标准竞争', Network],
  ]
  return (
    <Modal title="安排行动" superTitle={'回合计划　/　剩余 ' + plan.ap + ' 点行动'} close={close} wide="medium">
      <div className="stack">
        <div className="stack tight">
          {suggestions.map((a) => (
            <button key={a.title} className="brief-action" onClick={a.click}>
              <span>
                <b className={a.priority ? 'amber' : 'mint'}>{a.title}</b>
                <small>{a.text}</small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
        <div className="cols three shortcuts">
          {shortcuts.map(([page, tab, label, I]) => (
            <button className="subtle" key={label} onClick={() => go(page, tab)}>
              <I size={16} />
              {label}
            </button>
          ))}
        </div>
        <div className="flow">
          <button className="link" onClick={() => open('finance')}>
            资金与运营 <ArrowRight size={15} />
          </button>
          <button className="link" onClick={() => open('profile')}>
            调整公司方向 <ArrowRight size={15} />
          </button>
          <Jump to="victory">胜利工程</Jump>
        </div>
      </div>
    </Modal>
  )
}
function Navigation({ mobile }: { mobile: () => void }) {
  const ctx = useGame()
  const { g, me, go, view, end, plan, net, locked, fx } = ctx
  const status = situation(ctx)
  const warning = me.models.some((m) => priceWarning(g, me.id, m.sector, m.price))
  const signals: Partial<Record<Page, string>> = locked ? {} : {
    research: status.research && plan.ap ? '可研究 ' + status.research + ' 项' : '',
    resources: status.poached ? '专家竞聘预警' : status.reserved ? '定向留货' : '',
    market: warning ? '降价争议' : fx.profit < 0 ? '预计亏损' : fx.sales.some((s) => contribution(s) < 0) ? '产品亏损' : '',
    business: status.invitation || status.proposal ? '收到邀约' : '',
    victory: plan.ap && ROUTE_KEYS.some((k) => !projectReason(g, me, k, k === 'civic' && canHear(g, me)))
      ? '可建设或验收' : '',
  }
  const pending = net?.room?.state.submitted.length || 0,
    auto = net?.room?.state.members[me.id]?.auto
  return (
    <footer className="dock">
      <nav>
        {NAV.map(([key, label, I], i) => (
          <button
            key={key}
            data-page={key}
            title={[label, i + 1, signals[key]].filter(Boolean).join(' · ')}
            aria-keyshortcuts={String(i + 1)}
            aria-current={view.page === key ? 'page' : undefined}
            aria-description={signals[key] || undefined}
            className={view.page === key ? 'active' : ''}
            onClick={() => go(key)}
          >
            <kbd aria-hidden="true">{i + 1}</kbd>
            <I size={21} />
            <span>{label}</span>
            {signals[key] && <i className={'unread' + (key === 'market' || (key === 'resources' && status.poached) ? ' alert' : '')} />}
          </button>
        ))}
      </nav>
      <button className="plan-toggle" onClick={mobile}>
        {g.finish ? '对局结束' : <><Zap size={17} />{plan.ap} 点行动</>}
      </button>
      <button
        data-silent
        aria-keyshortcuts="Space"
        className={'end-turn' + (!plan.ap ? ' ready' : '') + (locked ? ' locked' : '')}
        onClick={end}
      >
        {g.finish ? (
          <>
            <Trophy />
            查看结局
          </>
        ) : auto ? (
          '取消代管'
        ) : locked ? (
          <>
            <Undo2 size={19} />
            <span>{pending}/{net?.room?.state.members.length} 已提交</span>
            撤回
          </>
        ) : (
          <>
            {net ? '提交计划' : '结束回合'}
            <kbd aria-hidden="true">SPACE</kbd>
            <ChevronsRight size={23} />
          </>
        )}
      </button>
    </footer>
  )
}
function PageBody({ page }: { page: Page }) {
  switch (page) {
    case 'campus':
      return <Map />
    case 'research':
      return <Research />
    case 'model':
      return <Studio />
    case 'resources':
      return <Resources />
    case 'market':
      return <Market />
    case 'business':
      return <Business />
    case 'industry':
      return <Industry />
    case 'victory':
      return <Victory />
  }
}
const home: View = { page: 'campus', tab: '' }
export function Session(props: SessionProps) {
  const { turn, finish } = props.game
  const [firstTurn] = useState(turn)
  const [adviceTurns] = useState(() => new globalThis.Map<string, number>())
  // 简报只读结算前的快照。终局结算不增加轮次，重载时也不假设有上轮库存。
  const [recent, setRecent] = useState<{ current: Match; previous?: Match }>({ current: props.game })
  if (recent.current.turn !== turn || !!recent.current.finish !== !!finish)
    setRecent({ current: props.game, previous: recent.current })
  if (turn < 0) return <Origins key={turn} {...props} />
  // 新一轮独立持有计划和弹窗，上一轮提交时排队的关闭操作不能关掉本轮简报。
  return <Campaign key={turn + ':' + !!finish} {...props} previous={recent.previous} adviceTurns={adviceTurns} advanced={turn > 0 && turn !== firstTurn} />
}
function Campaign(props: SessionProps & { advanced: boolean; previous?: Match; adviceTurns: GameUI['adviceTurns'] }) {
  const { myId: id, net, game: g, prefs, notify, lesson, teach } = props
  const tutoring = lesson?.state === 'active' && !g.finish
  const [orders, setOrders] = useState(props.initial)
  const [debit, setDebit] = useState<Debit>()
  useEffect(() => {
    if (!debit) return
    const timer = window.setTimeout(() => setDebit(undefined), 550)
    return () => window.clearTimeout(timer)
  }, [debit])
  const [view, setView] = useState<View>(home)
  const [seenLosses, setSeenLosses] = useState<Sale[]>([])
  const identity = JSON.stringify([
    net?.room?.state.code,
    g.config.seed,
    g.config.scenario,
    ...(g.config.golden ? ['golden'] : []),
    g.config.speed,
    g.companies.map((c) => c.faction),
    ...(g.handoff ? [g.handoff.year, g.handoff.mode] : []),
    id,
  ])
  const [focusPath, setFocus] = useState<Route | undefined>(() => {
    if (lesson) return lesson.goal
    const recent = load<[string, Route][]>('goals', [])
    return recent.find((x) => x[0] === identity && ROUTE_KEYS.includes(x[1]))?.[1]
  })
  const [watchId, setWatch] = useState(() => {
    const key = lesson
      ? lesson.watchId
      : load<[string, string][]>('watch', []).find(([match]) => match === identity)?.[1]
    return key && g.available.includes(key) && !g.companies[id].techs.includes(key) ? key : undefined
  })
  function watch(next?: string) {
    setWatch(next)
    if (lesson) {
      teach({ watchId: next })
      return
    }
    const entries = load<[string, string][]>('watch', []).filter(([match]) => match !== identity)
    if (next) entries.unshift([identity, next])
    save('watch', entries.slice(0, 16))
  }
  const [browsing, browse] = useState<Route>('tech')
  function track(next?: Route) {
    setFocus(next)
    if (lesson) {
      teach({ goal: next })
      return
    }
    const rows = load<[string, Route][]>('goals', []).filter((x) => x[0] !== identity)
    if (next) rows.unshift([identity, next])
    save('goals', rows.slice(0, 16))
  }
  function inspect(next?: Route) {
    const c = plan.me
    browse(next || focusPath || maxBy(ROUTE_KEYS, (k) => c[k] / projectProgress(g, c, k).target)!)
    open('goal')
  }
  const [overlay, setOverlay] = useState<Overlay>(() => {
    if (g.finish) return 'result'
    if (props.advanced) {
      if (g.episode?.elapsed === WINDOW && g.turn === g.episode.first + WINDOW) return 'episode'
      return tutoring || prefs.reports || g.turn === g.industry.start ? 'report' : ''
    }
    if (g.episode?.elapsed === 0 && !props.initial.length) return 'episode'
    if (g.turn === 0 && g.origins && !props.initial.length) return 'heritage'
    return ''
  })
  const [mobile, showPlan] = useState(false)
  const open = (o: Overlay) => {
    if (o) showPlan(false)
    if (tutoring && overlay === 'finance' && plan.me.models.length) teach({ reviewed: plan.me.models[0].id })
    setOverlay(o)
  }
  const [draft, editDraft] = useState<Design | undefined>(lesson?.draft)
  function setDraft(next?: Design) {
    if (lesson) teach({ draft: next })
    editDraft(next)
  }
  const [stack, history] = useState<Action[][]>([])
  const locked = !!g.finish || !!net?.room?.state.submitted.includes(id)
  const pending = useRef(false)
  useEffect(() => {
    pending.current = false
    if (net?.room?.mine) setOrders(net.room.mine)
  }, [net?.room?.mine, net?.status, net?.error])
  useEffect(() => {
    if (net?.error) {
      notify(net.error)
      net.setError('')
    }
  }, [net?.error])
  useEffect(() => {
    if (g.finish) play('win')
    else if (g.turn > 0) {
      const launches = g.companies[id].models.filter((m) => m.released === g.reports[id]?.turn)
      if (overlay === 'report' && launches.length)
        play(launches.some((m) => m.incident) ? 'warn' : 'premiere')
      else play(g.turn === g.industry.start ? 'era' : 'next')
    }
  }, [])
  const plan = useMemo(() => preview(g, id, orders), [g, id, orders])
  const fx = useMemo(() => {
    const estimate = forecast(g, plan.me)
    if (!g.finish) return estimate
    const { profit, revenue, service, salary, upkeep, dividends, royalty, grant } = g.reports[id]
    return {
      ...estimate,
      profit,
      revenue,
      service,
      salary,
      upkeep,
      dividends,
      royalty,
      grant,
      authorIncome: g.reports[id].authorIncome ?? 0,
      sales: plan.me.sales,
    }
  }, [plan, g, id])
  const body = useRef<HTMLElement>(null)
  useEffect(() => {
    const target = body.current?.querySelector<HTMLElement>('.contract[aria-current], .path-card[aria-current], .portfolio-actions [aria-expanded="true"]')
    if (target) {
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'nearest' })
      return
    }
    body.current?.scrollTo(0, 0)
  }, [view.page, view.tab, view.index])
  const go = (page: Page, tab = '', index?: number, quote?: number) => {
    if (page === 'model' && (tab === 'editor' || tab === 'tender') && index !== undefined) setDraft(undefined)
    if (page === 'market' && tab === 'losses') setSeenLosses(losses)
    open('')
    showPlan(false)
    const fromResearch = !tutoring && view.page === 'research' && page === 'model' && tab === 'editor'
    setView({ page, tab: fromResearch ? 'custom' : tab, index, quote })
  }
  const hardSet = (next: Action[]) => {
    setOrders(next)
    if (!net) props.savePlan(next)
  }
  function can(a: Action) {
    if (locked) return g.finish ? '已结束' : '已提交'
    if (net?.status) return '正在重连'
    return preview(g, id, queue(orders, a)).error || ''
  }
  function submit(a: Action) {
    const reason = can(a)
    if (reason) {
      notify(reason)
      play('warn')
      return false
    }
    const next = queue(orders, a)
    history((old) => old.concat([orders]))
    hardSet(next)
    play(a.kind === 'launch' ? 'launch' : a.kind === 'research' ? 'research' : 'place')
    if (overlay && !['session', 'report', 'inbox'].includes(overlay)) open('')
    const after = preview(g, id, next),
      row = after.rows.find((r) => r.action === a)
    const cash = after.me.cash - plan.me.cash
    const science = after.me.science - plan.me.science
    if (prefs.motion && (cash < 0 || science < 0) && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      setDebit((prev) => ({ id: (prev?.id ?? 0) + 1, cash, science }))
    // 原合同卡会就地确认发布，避免手机上的提示盖住下一步投标。
    const returning = a.kind === 'launch' && view.tab === 'tender' && view.index !== undefined &&
      g.env.tenders[view.index]?.sector === a.design.sector
    if (!returning) notify((row?.label || '行动') + ' 已加入计划　·　剩余 ' + after.ap + ' 点行动')
    return true
  }
  function undo(i?: number) {
    if (locked || !orders.length) return
    const next =
      i === undefined && stack.length
        ? stack.at(-1)!
        : orders.filter((_, k) => k !== (i ?? orders.length - 1))
    const error = preview(g, id, next).error
    if (error) {
      notify('请先撤销后续相关行动')
      play('warn')
      return
    }
    history(i === undefined ? stack.slice(0, -1) : [])
    hardSet(next)
    play('back')
  }
  function clear() {
    if (!locked) {
      history([])
      hardSet([])
      play('back')
    }
  }
  function commit() {
    if (g.finish || pending.current) return
    pending.current = true
    open('')
    showPlan(false)
    play('end')
    if (net) {
      if (!net.send({ type: 'submit', turn: g.turn, orders })) pending.current = false
      return
    }
    const next = resolve(
      g,
      g.companies.map((c) => (c.id === id ? orders : botOrders(g, c.id)))
    )
    props.update(next)
  }
  const noProduct = g.turn >= 1 && !plan.me.models.length &&
    !orders.some(o => o.kind === 'launch' || o.kind === 'listModel')
  const losses = fx.sales.filter(s => s.revenue < s.service)
    .sort((a, b) => contribution(a) - contribution(b))
  // 进入亏损清单才算看过。换轮后 Campaign 重建，新增亏损或单款损失加重时也会重新提醒。
  const lossTotal = -round(sum(losses.map(contribution)))
  const lossAlert = losses.some(s => {
    const seen = seenLosses.find(old => old.sector === s.sector && old.id === s.id)
    return !seen || contribution(s) < contribution(seen)
  }) ? {
    summary: losses.length + ' 款产品预计亏损' + (losses.length > 1 ? '，共 ' : ' ') + money(lossTotal),
    sectors: losses.map(s => SECTORS[s.sector].name).join('、'),
  } : undefined
  // 只在结束确认里略过零星亏损。市场仍展示每款产品的实际预估。
  const minorLoss = fx.profit > 0 && productBalance(fx) > 0 && plan.me.cash + fx.profit >= 0 && lossTotal < 1
  const commercial = useMemo(() => commercialReview(g, plan.me, fx), [g, plan.me, fx])
  const risk = useMemo(() => prefs.autoEnd ? undefined : reviewRisk(g, plan.me, fx, orders, commercial), [prefs.autoEnd, g, plan.me, fx, orders, commercial])
  const reminder = risk ?? (noProduct ? 'empty' : lossAlert && !minorLoss ? 'loss' : undefined)
  function end() {
    if (g.finish) return open('result')
    if (net?.status) return open('session')
    if (net?.room?.state.members[id].auto) {
      net.send({ type: 'delegate', id, enabled: false })
      return
    }
    if (locked && net) {
      net.send({ type: 'withdraw', turn: g.turn })
      return
    }
    const unchosen =
      (g.env.decision >= 0 && !orders.some((a) => a.kind === 'choice')) ||
      (!!g.env.ballot.length && !orders.some((a) => a.kind === 'vote'))
    if (!prefs.autoEnd && (plan.ap > 0 || unchosen || plan.me.cash + fx.profit < 0 || reminder)) open('end')
    else commit()
  }
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (
        e.repeat ||
        document.querySelector('dialog[open]') ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return
      if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === 'z') {
          e.preventDefault()
          undo()
        }
        return
      }
      if (e.key === 'Escape') {
        if (mobile) showPlan(false)
        else if (view.page === 'campus') open('menu')
        else go('campus')
      }
      if (
        e.key === ' ' &&
        !(e.target instanceof HTMLButtonElement) &&
        !(e.target instanceof HTMLAnchorElement) &&
        !(e.target instanceof HTMLElement && e.target.closest('summary'))
      ) {
        e.preventDefault()
        end()
      }
      if (/^[1-8]$/.test(e.key)) go(NAV[+e.key - 1][0])
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  })
  const awaitingChoice = (kind: Action['kind']) => !g.finish && g.turn >= 0 && !orders.some((a) => a.kind === kind)
  const ctx: GameUI = {
    ...props,
    g,
    me: plan.me,
    invites: {
      deals: awaitingChoice('accept') ? g.offers.filter((o) => o.to === id) : [],
      proposals: awaitingChoice('statement') ? incoming(g, id) : [],
      reserved: awaitingChoice('buyCard') ? vendors(g).filter((c) => c.stock?.to === id && !estranged(g, c.id, id)) : [],
    },
    original: g.companies[id],
    orders,
    plan,
    fx,
    commercial,
    lossAlert,
    undo,
    clear,
    go,
    view,
    setView,
    open,
    can,
    submit,
    locked,
    end,
    draft,
    setDraft,
    focusPath,
    watchId,
    watch,
    track,
    inspect,
  }
  const expanded = !tutoring && ['research', 'market', 'model', 'victory'].includes(view.page)
  return (
    <GameContext.Provider value={ctx}>
      <div className={'game-shell' + (expanded ? ' expanded' : '')}>
        <Header debit={debit} />
        <Ticker expanded={expanded} />
        <div className={tutoring ? 'game-body in-lesson' : 'game-body'}>
          {tutoring && <LessonCard lesson={lesson} />}
          <main ref={body} className={'game-main ' + view.page + '-page'} key={view.page}>
            <PageBody page={view.page} />
          </main>
          {!expanded && <Orders />}
        </div>
        <Navigation mobile={() => showPlan(true)} />
        {net?.status && (
          <button className="offline" onClick={() => open('session')}>
            {net.status} · 查看连接
          </button>
        )}
        {mobile && (
          <Modal title={g.finish ? '赛季回顾' : '回合计划'} close={() => showPlan(false)}>
            <Orders mobile />
          </Modal>
        )}
        {overlay === 'inbox' || overlay === 'hire' || overlay === 'relation' ? (
          <InboxPanel scope={overlay} close={() => open('')} />
        ) : overlay === 'debrief' ? (
          <LessonResult close={() => open('')} />
        ) : overlay === 'episode' ? (
          <EpisodeReport close={() => open('')} />
        ) : overlay === 'goal' && tutoring ? (
          <LessonGoal initial={browsing} close={() => open('')} />
        ) : overlay === 'goal' ? (
          <GoalGuide initial={browsing} close={() => open('')} />
        ) : overlay === 'tips' ? (
          <PlanMenu close={() => open('')} />
        ) : (
          overlay && <Overlays type={overlay} close={() => open('')} commit={commit} reminder={reminder} />
        )}
      </div>
    </GameContext.Provider>
  )
}
