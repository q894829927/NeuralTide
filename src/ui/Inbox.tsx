import { Fragment, type ReactNode, useState } from 'react'
import {
  Inbox,
  ArrowRight,
  Check,
  ChevronRight,
  Flag,
  Users,
  Handshake,
  FileText,
  Landmark,
  AlertTriangle,
  Cpu,
} from 'lucide-react'
import { type GameUI, Act, useGame, Jump } from './game'
import { Modal, Field, money, Tooltip } from './common'
import { PACTS, RULES, TALENTS } from '../game/catalog'
import { decisionFor } from '../game/world'
import { majorInvestment } from '../game/board'
import { preview, queue } from '../game/plan'
import { DOSSIERS } from '../game/dossiers'
import { priceWarning, censureCases, pactBetween } from '../game/relations'
import { frozen, canHear, HEARING_RULE, sanctioned } from '../game/review'
import { ourTiming, reviewRace, rivalProjects } from './victoryRace'
import { QuoteWarning } from './MarketTools'
import { dataCenterSaving, projectName } from '../game/economy'
import { cardChange, cardName, cardSummary, dgxPreview, SLOTS, FOUNDRY_SAVING } from '../game/gpu'
import { turnLabel } from '../game/history'
import type { Company, Decision } from '../game/types'

// 只调整董事会的提问，史实和选项仍使用原事件。按期初局面措辞，改选计划时不会跳变。
export function boardQuestion(event: Decision, c: Company) {
  if (event.year === 2017 && (c.cards?.length || c.leased.length || c.faction === 3))
    return '云端也能用专用芯片训练模型了。团队要怎样调整现有工具？'
  if (event.year === 2020) {
    const count = c.models.filter((m) => m.license === 'api').length
    if (count) return '已有 ' + count + ' 款商业 API 在售。怎样吸引更多开发者？'
    if (c.retired.some((m) => m.license === 'api')) return '如果重新提供 API，怎样吸引开发者回来？'
    if (c.count || c.sold) return '开发者希望通过 API 接入模型。团队准备怎样争取这批客户？'
  }
  if (event.year === 2024 && !c.models.length)
    return '同行下调了 API 价格。下一步要先争取客户、降低成本，还是加强服务保障？'
  const investment = event.options[0].capacityInvestment
  if (investment) return <>{event.text}{' '}
    <Tooltip title="投资收益估算">
      {investment === 'foundry'
        ? '按每批最多节省 ' + FOUNDRY_SAVING + 'M 估算回本所需的最低备货量。已有库存的成本不变。'
        : '按上轮用量估算每轮能节省的服务成本，版本维护费不变。'}
    </Tooltip>
  </>
  return event.text
}
export function BoardChoices({ event, compact = false }: { event: Decision; compact?: boolean }) {
  const { g, original, orders, can, submit } = useGame()
  return event.options.map((o, index) => {
    const a = { kind: 'choice' as const, index }
    const chosen = orders.some((x) => x.kind === 'choice' && x.index === index)
    const reason = can(a)
    // 改选会替换原决策，且产能可能改变同轮备货或补租费用。按整份计划重算。
    const remaining = !reason && majorInvestment(o) ? preview(g, original.id, queue(orders, a)).me.cash : undefined
    return (
      <button key={index} data-silent aria-pressed={chosen} disabled={!!reason || chosen}
        className={'board-choice ' + (compact ? 'subtle act' : 'tile-btn' + (chosen ? ' picked' : ''))}
        onClick={() => submit(a)}>
        {!compact && <span className="mono mint">0{index + 1}</span>}
        <span className="board-option">
          <b>{o.name}</b>
          <small>{o.detail}</small>
          {o.capacityInvestment === 'foundry' &&
            <small>回本至少需备货 {Math.ceil(-o.cash! / FOUNDRY_SAVING)} 批</small>}
          {o.capacityInvestment === 'dataCenter' &&
            <small>按上轮用量 · 约省 {money(dataCenterSaving(g, original))} / 轮</small>}
          {reason ? <small className="danger">{reason}</small> : remaining !== undefined &&
            <small className="amber">投资后可用 {money(remaining)}</small>}
        </span>
        {!compact && (chosen ? <Check size={18} /> : <ChevronRight size={17} />)}
      </button>
    )
  })
}

function Reserved({ seller }: { seller: Company }) {
  const { me } = useGame()
  const cards = me.cards || []
  const [slot, choose] = useState(Math.min(cards.length, SLOTS - 1))
  const lot = seller.stock!
  const delta = cardChange(me,lot,slot)
  const dgx = dgxPreview(me, delta.dgx)
  return (
    <div className="stack tight">
      <p>
        {cardName(lot)}　·　{cardSummary(lot)}
      </p>
      {cards.length > 0 && (
        <Field
          label="安装机位"
          value={slot}
          set={choose}
          options={[
            ...cards.map((x, i) => [i, '替换 ' + cardName(x)] as [number, string]),
            ...(cards.length < SLOTS ? [[cards.length, '空闲机位'] as [number, string]] : []),
          ]}
        />
      )}
      {dgx && <small>{dgx}</small>}
      {!!delta.link && <small>{delta.link>0?'组成昇腾集群，额外增加':'解除昇腾互联，减少'} {Math.abs(delta.link)} 点算力</small>}
      {!!delta.industry && <small>{delta.industry>0?'启用':'失去'}行业适配 · 工业视觉和企业办公私有部署的单位服务成本优惠 {Math.abs(delta.industry)}%</small>}
      <Act a={{ kind: 'buyCard', vendor: seller.id, slot }}>购入一批　{lot.price}M</Act>
    </div>
  )
}
type Task = { id: string; title: string; icon: typeof Inbox; body: ReactNode; urgent?: boolean; notice?: boolean }
const pendingCount = (list: Task[]) => list.filter(t => !t.notice).length
function tasks(ctx: GameUI) {
  const { g, me, original, orders, go, open, invites } = ctx
  const todo: Task[] = []
  const has = (kind: string) => orders.some((a) => a.kind === kind)
  const add = (id: string, title: string, icon: typeof Inbox, body: ReactNode, flags?: Pick<Task, 'urgent' | 'notice'>) =>
    todo.push({ id, title, icon, body, ...flags })
  // 同一轮只能保留一项同类选择。每个选项仍能直接答复。
  function group(
    id: string, title: string, icon: typeof Inbox,
    options: { from: number; label: string; body: ReactNode; detail?: string }[]
  ) {
    if (!options.length) return
    const first = options[0]
    const shared = options.every((o) => o.detail === first.detail) && first.detail
    add(id, options.length === 1 ? first.label : title + ' · 可选 1 项', icon, <>
      {shared && <p>{shared}</p>}
      {options.length === 1 ? first.body : options.map(({ from, label, body, detail }) => (
        <div key={from} className="inbox-option stack tight" role="group" aria-label={label}>
          <b>{label}</b>
          {!shared && detail && <p>{detail}</p>}
          {body}
        </div>
      ))}
    </>)
  }
  if (g.finish || g.turn < 0) return todo
  if (frozen(g, me))
    add(
      'frozen',
      '紧急融资 · 整顿期',
      AlertTriangle,
      <p>本轮暂停竞拍、提前竞聘、投标、分部申请与工程建设，下轮恢复。</p>,
      { urgent: true, notice: true }
    )
  const hearing = canHear(g, me) && !frozen(g, me)
  if (hearing && sanctioned(g, me))
    add(
      'hearing',
      '治理验收 · 可申请听证',
      AlertTriangle,
      <>
        <p>{HEARING_RULE}</p>
        <button className="link" onClick={() => go('victory')}>
          前往胜局
        </button>
      </>,
      { urgent: true, notice: true }
    )
  if (me.project.civic || me.project.eco) {
    const rivals = censureCases(g, me)
    if (rivals.length)
      add(
        'censure',
        '验收风险 · 对手可发起谴责',
        AlertTriangle,
        <>
          {rivals.map(({ company, reason, covered }) => (
            <p key={company.id}>
              {company.name} · {reason}
              {covered && me.project.civic > 0 && ' · 可听证'}
            </p>
          ))}
          <p>
            谴责生效的当轮和下轮，{me.project.civic > 0 && '治理工程验收受限。'}
            {me.project.eco > 0 && '生态用户数须排名第一才能通过生态工程验收。'}
            {hearing && HEARING_RULE}
            {orders.some((a) => a.kind === 'project' && a.hearing) && '已安排听证。'}
          </p>
          <button className="link" onClick={() => go('victory')}>
            查看验收
          </button>
        </>,
        { urgent: true, notice: true }
      )
  }
  const opponents = rivalProjects(g, me.id).filter(r => r.started)
  const race = reviewRace(ctx, opponents)
  if (opponents.length) {
    const urgent = !opponents[0].status?.blocked
    const timing = race ? race.comparison + '。当前' + race.lead + '。' : urgent && ourTiming(ctx)
    add('rivals', opponents.length === 1 ? projectName(opponents[0].c, opponents[0].k) + '一期完成'
      : opponents.length + ' 项对手工程一期完成', Flag, <>
      {timing && <p>{timing}</p>}
      {opponents.map(({ c, k, status }) => status && (
        <div key={k + c.id} className="stack tight">
          <b>{status.title}</b>
          <small>{status.summary}</small>
          <button className="link" aria-label={opponents.length > 1 ? '查看对手 · ' + c.name + ' · ' + projectName(c, k) : undefined}
            onClick={() => go('victory', 'intel', c.id)}>
            查看对手 <ArrowRight size={15} />
          </button>
        </div>
      ))}
    </>, { urgent, notice: true })
  }
  for (const o of g.recruiting ?? [])
    if (o.owner === me.id && !orders.some((a) => a.kind === 'retain' && a.talent === o.talent)) {
      add(
        'hire' + o.talent,
        TALENTS[o.talent].name + ' 收到 ' + g.companies[o.bidder].name + ' 的报价',
        Users,
        <>
          <p>你可同价续约一次，新合约到期后专家将重回公开人才池。若不续约，专家将在下轮加入对方公司。{TALENTS[o.talent].text}</p>
          <Act a={{ kind: 'retain', talent: o.talent }}>同价续约 5 轮　{o.amount}M</Act>
        </>,
        { urgent: true }
      )
    }
  const decision = decisionFor(g, me.id)
  if (decision && !has('choice'))
    add(
      'decision',
      decision.title,
      FileText,
      <>
        <p>{boardQuestion(decision, original)}</p>
        <div className="inbox-choices" data-investment={majorInvestment(decision.options[0]) || undefined}>
          <BoardChoices event={decision} compact />
        </div>
      </>
    )
  if (g.env.ballot.length && !has('vote'))
    add(
      'vote',
      '产业议会 · 选择议案',
      Landmark,
      <div className="inbox-choices">
        {g.env.ballot.map((k) => (
          <Act key={k} a={{ kind: 'vote', value: k }}>
            <b>{RULES[k].name}</b>
            <small>{RULES[k].desc}</small>
          </Act>
        ))}
      </div>
    )
  group('deal', '合作邀请', Handshake, invites.deals.map((o) => {
    const renewal = pactBetween(g, me.id, o.from)
    return {
      from: o.from,
      label: g.companies[o.from].name + ' · ' + PACTS[o.deal].name + (renewal ? '续约' : ''),
      body: <>
        <p>
          {renewal ? '原协议延长 3 轮' : '签约后的 3 轮'}，{PACTS[o.deal].desc}。
          {renewal && '沿用原条件，不再支付签约金或重复获得签约奖励。'}
          {o.bonus
            ? '签约后你将收到 ' + o.bonus + 'M 签约金。' + (o.deal === 'cloud' ? '对方可优先购买你公开出售的显卡。' : '')
            : ''}
        </p>
        <div className="flow">
          <Act a={{ kind: 'accept', from: o.from }}>{renewal ? '同意续约' : '接受邀请'}</Act>
          <Jump to="business" tab="diplomacy" index={o.from}>洽谈</Jump>
        </div>
      </>,
    }
  }))
  group('relation', '本轮外交', Handshake, invites.proposals.map((r) => {
    const { from, kind } = r.pending!
    return {
      from,
      label: g.companies[from].name + ' · ' + (kind === 'friend' ? '宣布友好' : '和解'),
      detail: kind === 'friend'
        ? '从下轮起的 6 轮内，双方可优先向对方购卡。研究对方已掌握的技术可享 15% 科研折扣。降价抢客会破坏友好。'
        : '下轮起双方可重新洽谈合作和交易显卡。已取消的协议不会自动恢复。',
      body: <Act a={{ kind: 'statement', move: 'agree', to: from }}>同意提议</Act>,
    }
  }))
  group('card', '定向供货', Cpu, invites.reserved.map((seller) => ({
    from: seller.id,
    label: seller.name + ' · 定向供货',
    body: <Reserved seller={seller} />,
  })))
  for (const m of me.models) {
    const warning = priceWarning(g, me.id, m.sector, m.price)
    if (!warning) continue
    add(
      'price' + m.sector,
      m.name + ' · 降价可能影响友好',
      AlertTriangle,
      <>
        <QuoteWarning sector={m.sector} value={m.price} />
        <button className="link" onClick={() => go('market', 'sales', m.sector)}>
          检查报价 ¥{m.price} <ArrowRight size={15} />
        </button>
      </>,
      { urgent: true, notice: true }
    )
  }
  const book = DOSSIERS[me.faction]
  if (me.pivot === -1 && book.ready(me))
    add(
      'pivot',
      '战略转型',
      Flag,
      <>
        <p>选择「{book.choices[0].name}」或「{book.choices[1].name}」· 1 点行动</p>
        <button className="link" onClick={() => open('profile')}>
          查看转型方向 <ArrowRight size={15} />
        </button>
      </>,
      { notice: true }
    )
  return todo.sort((a, b) => Number(!!a.notice) - Number(!!b.notice))
}
const priorities = [
  ['decision', '董事会决策', 'choice'],
  ['vote', '议会表决', 'congress'],
  ['relation', '外交提议', 'relation'],
  ['hire', '专家续约', 'hire'],
] as const
export function UrgentStack() {
  const ctx = useGame()
  if (ctx.locked) return null
  const list = tasks(ctx)
  const buttons = priorities.flatMap(([id, name, target]) => {
    const matches = list.filter((item) => item.id.startsWith(id))
    if (!matches.length) return []
    const Icon = matches[0].icon
    const detail = matches.map((item) => item.title).join('、')
    return (
      <button key={id} className={'urgent-bubble' + (id === 'hire' ? ' danger' : '')}
        aria-label={name} aria-description={detail} title={detail}
        onClick={() => ctx.open(target)}>
        <Icon size={21} />
        <span>{name}</span>
        <b>{matches.length > 1 ? matches.length : '!'}</b>
      </button>
    )
  })
  return buttons.length ? (
    <div className="desk-alerts" role="group" aria-label="本轮急件">
      {buttons}
    </div>
  ) : null
}
export function InboxButton() {
  const ctx = useGame()
  if (ctx.g.finish || ctx.g.turn < 0) return null
  const n = pendingCount(tasks(ctx))
  return (
    <button
      className="icon-btn inbox-bell"
      title={'本轮待办 · ' + n}
      aria-label={'本轮待办 ' + n + ' 项'}
      onClick={() => ctx.open('inbox')}
    >
      <Inbox size={20} />
      {n > 0 && <span>{n}</span>}
    </button>
  )
}
export function InboxPanel({ close, scope }: { close: () => void; scope: 'inbox' | 'relation' | 'hire' }) {
  const ctx = useGame()
  const list = tasks(ctx).filter((t) => scope === 'inbox' || t.id.startsWith(scope))
  const n = pendingCount(list)
  return (
    <Modal
      title={priorities.find((p) => p[0] === scope)?.[1] ?? '本轮待办'}
      superTitle={turnLabel(ctx.g)}
      close={close}
      wide="medium"
      footer={
        <>
          <small aria-live="polite">
            {n ? '待处理 ' + n + ' 项' : '本轮已处理完毕'} · 剩余 {ctx.plan.ap} 点行动
          </small>
          <button className="primary push" onClick={close}>
            返回计划
          </button>
        </>
      }
    >
      <div className="stack inbox-panel">
        {!list.length && (
          <div className="note inline">
            <Check className="mint" size={18} />
            本轮没有待处理的事项
          </div>
        )}
        {list.map(({ id, title, icon: Icon, body, urgent }, index) => (
          <Fragment key={id}>
            {index === n && <small>经营提醒</small>}
            <section className={'inset stack tight' + (urgent ? ' urgent' : '')}>
              <h4 className="inline">
                <Icon size={17} />
                {title}
              </h4>
              {body}
            </section>
          </Fragment>
        ))}
      </div>
    </Modal>
  )
}
