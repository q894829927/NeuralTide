import { TurnClock } from './TurnClock'
import { useState, useEffect } from 'react'
import { ArrowRight, Check, ClipboardList, Menu, MessagesSquare, Save, Star, Undo2 } from 'lucide-react'
import type { SessionProps } from './game'
import type { Match } from '../game/types'
import { OPENING_ECO, ORIGINS, originStep, priority, TRADITIONS } from '../game/origins'
import { EARLY_YEARS } from '../game/history'
import { SECTORS, COLORS } from '../game/catalog'
import { resolve } from '../game/engine'
import { botOrders } from '../game/bot'
import { play } from '../sound'
import { Brand, mark, Link, Modal, IconButton, Tooltip } from './common'
import { MatchRoom } from './setup'

export function ArchiveArt({ i }: { i: number }) {
  return (
    <div
      role="img"
      aria-label={ORIGINS[i].title}
      className="old-art"
      style={{ backgroundPosition: (i % 2 ? '100%' : '0%') + ' ' + Math.floor(i / 2) * 50 + '%' }}
    />
  )
}
export function Heritage({ g, id }: { g: Match; id: number }) {
  const o = g.origins
  if (!o || o.trend < 0) return null
  const winner = o.leaders[id],
    path = TRADITIONS[winner],
    trend = TRADITIONS[o.trend],
    p = o.points[id]
  return (
    <div className="stack">
      <div className="note">
        <h4 className="mint">
          {path.name} · {path.bonus}
        </h4>
        <p>
          开局获得 {p[0]} 点科研、{p[1] * 1.5}M 资金、{+(p[2] * OPENING_ECO).toFixed(1)} 点生态分和{' '}
          {+(p[3] * 0.6).toFixed(1)} 点声誉。
        </p>
        <p>
          全行业在「{trend.name}」方向的积累最多，{SECTORS[trend.sector].name}的市场需求基数提高 12%。
        </p>
      </div>
      <div className="heritage-lines">
        {o.records.map((r, index) => {
          const [label, theme] = ORIGINS[index].choices[r.picks[id]]
          return (
            <div className="spread receipt" key={index}>
              <span>
                {EARLY_YEARS[index]}　{label}
              </span>
              <b style={{ color: COLORS[theme] }}>
                {TRADITIONS[theme].name} +{r.gains[id]}
              </b>
            </div>
          )
        })}
      </div>
    </div>
  )
}
export function Origins(props: SessionProps) {
  const { game: g, myId: id, net, initial, notify } = props
  const [overlay, show] = useState(''),
    [choice, setChoice] = useState(initial[0]?.kind === 'origin' ? initial[0].index : -1)
  const [pending, setPending] = useState(false)
  const stage = originStep(g),
    o = g.origins!,
    card = ORIGINS[stage],
    main = priority(g)
  const previous = o.records.at(-1),
    me = g.companies[id],
    s = net?.room?.state
  const auto = s?.members[id].auto,
    locked = s?.submitted.includes(id) || pending
  const close = () => show('')
  useEffect(() => {
    if (net?.error) {
      notify(net.error)
      net.setError('')
    }
    setPending(false)
    const a = net?.room?.mine?.[0]
    if (a?.kind === 'origin') setChoice(a.index)
  }, [net?.room, net?.error, net?.status])
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) props.menu()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])
  function plan(index: number) {
    setChoice(index)
    if (!net) props.savePlan([{ kind: 'origin', index }])
  }
  function commit() {
    if (net?.status) {
      show('multi')
      return
    }
    if (net && auto) {
      net.send({ type: 'delegate', id, enabled: false })
      return
    }
    if (net && s?.submitted.includes(id)) {
      net.send({ type: 'withdraw', turn: g.turn })
      return
    }
    if (choice < 0 || pending) return
    play('research')
    const action = { kind: 'origin' as const, index: choice }
    if (net) {
      setPending(net.send({ type: 'submit', turn: g.turn, orders: [action] }))
      return
    }
    props.update(
      resolve(
        g,
        g.companies.map((c) => (c.id === id ? [action] : botOrders(g, c.id)))
      )
    )
  }
  return (
    <div className="setup-bg">
      <section className="setup-frame origin-frame">
        <header className="setup-header">
          <div className="inline">
            <Brand f={me.faction} size={34} />
            <b>{me.name} · 前身实验室</b>
          </div>
          <div className="flow">
            <TurnClock />
            <IconButton label="实验室记录" icon={ClipboardList} click={() => show('notes')} />
            {net ? (
              <button
                className="icon-btn online-btn"
                title="对战房间"
                aria-label="对战房间"
                onClick={() => show('multi')}
              >
                <MessagesSquare size={20} />
                {net.unread && <i className="unread" />}
              </button>
            ) : (
              <IconButton label="保存进度" icon={Save} click={props.store} />
            )}
            <IconButton label="返回主菜单" icon={Menu} click={props.menu} />
          </div>
        </header>
        <div className="setup-scroll origin-scroll">
          <div className="origin-years">
            {EARLY_YEARS.map((year, i) => (
              <div key={i} className={stage === i ? 'now' : stage < i ? '' : 'done'}>
                {stage > i && <Check size={14} />}
                {year}
              </div>
            ))}
            <div>2012</div>
          </div>
          <div className="origin-body">
            <div className="stack">
              <ArchiveArt i={stage} />
              <div className="stack tight">
                <div className="spread">
                  <span className="eyebrow">科研序章　/　第 {stage + 1} / 6 轮</span>
                  <Link href={card.source}>史料来源</Link>
                </div>
                <h2>
                  <span className="amber">{EARLY_YEARS[stage]}</span>　{card.title}
                </h2>
                <p>{card.fact}</p>
              </div>
              <div className="origin-points">
                {TRADITIONS.map((t, i) => (
                  <div key={i} style={mark(COLORS[i])}>
                    <small>{t.name}</small>
                    <strong className="color">{o.points[id][i]}</strong>
                  </div>
                ))}
              </div>
              <button className="link" onClick={() => show('notes')}>
                查看各家积累与传承能力 <ArrowRight size={14} />
              </button>
            </div>
            <div className="stack origin-choices">
              <div className="stack tight">
                <h3>本轮研究计划</h3>
                <p>{card.context}</p>
              </div>
              {card.choices.map(([name, t, detail], i) => (
                <button
                  key={i}
                  className={'tile-btn origin-choice' + (choice === i ? ' picked' : '')}
                  aria-pressed={choice === i}
                  disabled={locked}
                  onClick={() => plan(i)}
                  style={mark(COLORS[t])}
                >
                  <span>
                    <span className="flow">
                      <b>{name}</b>
                      {main === i && (
                        <small className="amber">
                          <Star size={13} />
                          优先资助
                        </small>
                      )}
                    </span>
                    <small>{detail}</small>
                    <small className="color">
                      {TRADITIONS[t].name} · {TRADITIONS[t].point}
                    </small>
                  </span>
                  {choice === i ? (
                    <Check className="mint" size={19} />
                  ) : (
                    <span className="pill">+{main === i ? 3 : 2}</span>
                  )}
                </button>
              ))}
              <small>
                仅你选择 +1 分 · 超半数选择各 −1 分{' '}
                <Tooltip title="科研序章计分">选项分数已计入优先资助。每轮按选择同一课题的实验室数量加减分。6 轮后，积累最多的方向会给公司带来永久加成。</Tooltip>
              </small>
              {s?.clock?.late.includes(id) && (
                <small className="amber">上次超时，电脑代为选题。本轮已恢复手动选择。</small>
              )}
              {previous && (
                <button className="link" onClick={() => show('notes')}>
                  上一轮 · {ORIGINS[stage - 1].choices[previous.picks[id]][0]} +{previous.gains[id]}{' '}
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
        <footer className="setup-footer">
          <span className="subtle-text">
            {net?.status ||
              (!s
                ? '科研传统将延续至 2012 年'
                : '已有 ' + s.submitted.length + ' / ' + s.members.length + ' 位玩家提交')}
          </span>
          <button
            className="primary large"
            data-silent
            disabled={!net?.status && (pending || (!locked && choice < 0))}
            onClick={commit}
          >
            {net?.status
              ? '查看连接'
              : auto
                ? '取消代管'
                : locked
                  ? '撤回计划'
                  : net
                    ? '提交计划'
                    : stage === 5
                      ? '进入创业时代'
                      : '推进研究'}
            {locked ? <Undo2 size={19} /> : <ArrowRight size={18} />}
          </button>
        </footer>
      </section>
      {overlay === 'notes' && (
        <Modal title="实验室记录" superTitle="ACADEMIC LEGACY" close={close} wide="wide">
          <div className="stack">
            <div className="cols two">
              {TRADITIONS.map((t, i) => (
                <div key={i} className="inset stack tight">
                  <b style={{ color: COLORS[i] }}>
                    {t.name} · {t.point}
                  </b>
                  <p>
                    继承这个方向的加成后，{t.bonus}。若全行业在这个方向的积累最多，{SECTORS[t.sector].name}的市场需求基数将提高 12%。
                  </p>
                </div>
              ))}
            </div>
            <p className="fine">
              四个方向的积累都会转为开局资源。你得分最高的方向决定公司的永久加成。如果几个方向并列第一，以你最近选择的方向为准。
            </p>
            {g.companies.map((c) => (
              <div className="inset flow" key={c.id}>
                <Brand f={c.faction} size={30} />
                <b>{c.name}</b>
                {o.points[c.id].map((v, i) => (
                  <span key={i} style={{ color: COLORS[i] }}>
                    {TRADITIONS[i].name} {v}
                  </span>
                ))}
                {previous && (
                  <small>
                    上轮 · {ORIGINS[stage - 1].choices[previous.picks[c.id]][0]} +{previous.gains[c.id]}
                  </small>
                )}
              </div>
            ))}
          </div>
        </Modal>
      )}
      {overlay === 'multi' && net && s && <MatchRoom net={net} close={close} menu={props.menu} />}
    </div>
  )
}
