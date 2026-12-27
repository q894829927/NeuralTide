import { type ReactNode, useState } from 'react'
import {
  Inbox,
  ArrowRight,
  Check,
  Flag,
  Users,
  Handshake,
  FileText,
  Landmark,
  AlertTriangle,
  Cpu,
} from 'lucide-react'
import { type GameUI, Act, useGame, Jump } from './game'
import { Modal, Field } from './common'
import { ROUTES, PACTS, RULES, TALENTS } from '../game/catalog'
import { DECISIONS } from '../game/world'
import { DOSSIERS } from '../game/dossiers'
import {
  dispute,
  incoming,
  estranged,
  censureWait,
  priceWarning,
  censureCases,
  relation,
} from '../game/relations'
import { counterPlay, reviewText, frozen, canHear, HEARING_RULE, sanctioned } from '../game/review'
import { projectRivals } from '../game/economy'
import { cardName, cardSummary, vendors, SLOTS } from '../game/gpu'
import { turnLabel } from '../game/history'
import type { Company } from '../game/types'

function Reserved({ seller }: { seller: Company }) {
  const { me } = useGame()
  const cards = me.cards || []
  const [slot, choose] = useState(Math.min(cards.length, SLOTS - 1))
  const lot = seller.stock!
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
      <Act a={{ kind: 'buyCard', vendor: seller.id, slot }}>购入一批　{lot.price}M</Act>
    </div>
  )
}
type Task = { id: string; title: string; icon: typeof Inbox; body: ReactNode; urgent?: boolean }
function tasks({ g, me, orders, go, open }: GameUI) {
  const todo: Task[] = []
  const has = (kind: string) => orders.some((a) => a.kind === kind)
  const add = (id: string, title: string, icon: typeof Inbox, body: ReactNode, urgent = false) =>
    todo.push({ id, title, icon, body, urgent })
  if (g.finish || g.turn < 0) return todo
  if (frozen(g, me))
    add(
      'frozen',
      '紧急融资 · 整顿期',
      AlertTriangle,
      <p>本轮暂停竞拍、提前竞聘、投标、分部申请与工程建设，下轮恢复。</p>,
      true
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
      true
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
            {me.project.eco > 0 && '生态工程须取得开源用户第一。'}
            {hearing && HEARING_RULE}
            {orders.some((a) => a.kind === 'project' && a.hearing) && '已安排听证。'}
          </p>
          <button className="link" onClick={() => go('victory')}>
            查看验收
          </button>
        </>,
        true
      )
  }
  for (const { c, k, started } of projectRivals(g, me.id))
    if (started)
      add(
        'rival' + k + c.id,
        c.name + ' · ' + ROUTES[k].project + '一期完成',
        Flag,
        <>
          <p>
            {reviewText(g, k)}。{counterPlay[k]}
          </p>
          <button className="link" onClick={() => go('victory', 'intel', c.id)}>
            查看对手 <ArrowRight size={15} />
          </button>
        </>,
        true
      )
  for (const o of g.recruiting ?? [])
    if (o.owner === me.id && !orders.some((a) => a.kind === 'retain' && a.talent === o.talent)) {
      add(
        'hire' + o.talent,
        TALENTS[o.talent].name + ' 收到 ' + g.companies[o.bidder].name + ' 的报价',
        Users,
        <>
          <p>可同价续约一次，续约到期后回到公开人才池。放弃则下轮加入对方公司。{TALENTS[o.talent].text}</p>
          <Act a={{ kind: 'retain', talent: o.talent }}>同价续约 5 轮　{o.amount}M</Act>
        </>,
        true
      )
    }
  const decision = DECISIONS[g.env.decision]
  if (decision && !has('choice'))
    add(
      'decision',
      decision.title,
      FileText,
      <>
        <p>{decision.text}</p>
        <div className="inbox-choices">
          {decision.options.map((x, i) => (
            <Act key={i} a={{ kind: 'choice', index: i }} cost={false}>
              <b>{x.name}</b>
              <small>{x.detail}</small>
            </Act>
          ))}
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
          <Act key={k} a={{ kind: 'vote', value: k }} cost={false}>
            <b>{RULES[k].name}</b>
            <small>{RULES[k].desc}</small>
          </Act>
        ))}
      </div>
    )
  if (!has('accept'))
    for (const o of g.offers.filter((x) => x.to === me.id)) {
      add(
        'deal' + o.from,
        g.companies[o.from].name + ' · ' + PACTS[o.deal].name,
        Handshake,
        <>
          <p>
            {PACTS[o.deal].desc}，持续 3 轮。
            {o.bonus
              ? '签约收取 ' + o.bonus + 'M。' + (o.deal === 'cloud' ? '对方优先购买你的公开显卡。' : '')
              : ''}
          </p>
          <div className="flow">
            <Act a={{ kind: 'accept', from: o.from }}>接受邀请</Act>
            <Jump to="business" tab="partners" index={o.from}>
              洽谈
            </Jump>
          </div>
        </>
      )
    }
  if (!has('statement'))
    for (const r of incoming(g, me.id)) {
      const { from, kind } = r.pending!
      add(
        'relation' + from,
        g.companies[from].name + ' · ' + (kind === 'friend' ? '宣布友好' : '和解'),
        Handshake,
        <>
          <p>
            {kind === 'friend'
              ? '优先购卡，研究对方已掌握的技术享 15% 折扣，持续 6 轮。降价抢客会破坏友好。'
              : '下轮起恢复交易与合作。'}
          </p>
          <Act a={{ kind: 'statement', move: 'agree', to: from }}>同意提议</Act>
        </>
      )
    }
  if (!has('buyCard'))
    for (const s of vendors(g).filter((c) => c.stock?.to === me.id && !estranged(g, me.id, c.id)))
      add('card' + s.id, s.name + ' · 定向供货', Cpu, <Reserved seller={s} />)
  for (const c of g.companies) {
    const reason = dispute(g, me.id, c.id)
    if (!reason || estranged(g, me.id, c.id) || censureWait(g, me) || has('statement')) continue
    add(
      'case' + c.id,
      c.name + ' · ' + reason,
      AlertTriangle,
      <>
        <p>
          可据此谴责，双方暂停往来 4 轮。
          {relation(g, me.id, c.id)?.grievance?.covered && '对方可为这次降价申请听证。'}
        </p>
        <button className="link" onClick={() => go('business', 'diplomacy', c.id)}>
          查看外交影响 <ArrowRight size={15} />
        </button>
      </>
    )
  }
  for (const m of me.models) {
    const warning = priceWarning(g, me.id, m.sector, m.price)
    if (!warning) continue
    add(
      'price' + m.sector,
      m.name + ' · 降价可能影响友好',
      AlertTriangle,
      <>
        <p>{warning}</p>
        <button className="link" onClick={() => go('market', 'sales', m.sector)}>
          检查报价 ¥{m.price} <ArrowRight size={15} />
        </button>
      </>,
      true
    )
  }
  const book = DOSSIERS[me.faction]
  if (me.pivot === -1 && book.ready(me))
    add(
      'pivot',
      '战略转型',
      Flag,
      <>
        <p>{book.choices.map((x) => x.name).join('　/　')}</p>
        <button className="link" onClick={() => open('profile')}>
          查看转型方向 <ArrowRight size={15} />
        </button>
      </>
    )
  return todo
}
export function InboxButton() {
  const ctx = useGame()
  if (ctx.g.finish || ctx.g.turn < 0) return null
  const n = tasks(ctx).length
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
export function InboxPanel({ close }: { close: () => void }) {
  const ctx = useGame()
  const list = tasks(ctx)
  return (
    <Modal
      title="本轮待办"
      superTitle={turnLabel(ctx.g) + '　/　' + list.length + ' 项'}
      close={close}
      wide="medium"
      footer={
        <>
          <small aria-live="polite">
            {list.length ? '待处理 ' + list.length + ' 项' : '本轮已处理完毕'}　·　剩余 {ctx.plan.ap} 行动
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
        {list.map(({ id, title, icon: Icon, body, urgent }) => (
          <section key={id} className={'inset stack tight' + (urgent ? ' urgent' : '')}>
            <h4 className="inline">
              <Icon size={17} />
              {title}
            </h4>
            {body}
          </section>
        ))}
      </div>
    </Modal>
  )
}
