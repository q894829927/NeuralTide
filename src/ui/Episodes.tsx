import { useState, useEffect, useRef } from 'react'
import { ArrowRight, ChevronRight, Flag, Hourglass, Star } from 'lucide-react'
import { EPISODES, WINDOW, stars } from '../game/episodes'
import { startEpisode } from '../game/scenarioStart'
import { FACTIONS, SCENARIOS } from '../game/catalog'
import { turnLabel } from '../game/history'
import { round } from '../game/math'
import type { Company, Episode, Match } from '../game/types'
import { load } from '../storage'
import { useGame, type GameUI } from './game'
import { Bar, Brand, Link, Modal, Scene, mark, money, signed } from './common'

const art = [
  [1, true],
  [0, true],
  [5, false],
  [2, true],
  [0, false],
  [2, false],
  [1, false],
  [4, true],
] as const
const period = (id: number) => EPISODES[id].year + '–' + (EPISODES[id].year + 2)
function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="episode-stars" aria-label={value + ' 星'}>
      {[1, 2, 3].map((v) => (
        <Star
          key={v}
          size={size}
          className={v <= value ? 'earned' : ''}
          fill={v <= value ? 'currentColor' : 'none'}
        />
      ))}
    </span>
  )
}
type GoalProgress = { value: number; done: boolean; pending: boolean }
function Objectives({ id, planned }: { id: number; planned?: GoalProgress[] }) {
  return (
    <div className="objectives">
      {EPISODES[id].objectives.map((goal, i) => {
        const { value, done, pending } = planned?.[i] ?? { value: 0, done: false, pending: false }
        return (
          <div className={done ? 'completed' : ''} key={goal.title}>
            <Star size={17} fill={done ? 'currentColor' : 'none'} />
            <div className="stack tight">
              <div className="spread">
                <b>{goal.title}</b>
                <strong className={'nowrap' + (pending ? ' pending-goal amber' : '')}>
                  {pending && <small>待结算</small>}
                  {planned && value + ' / '}
                  {goal.target}
                  {goal.unit}
                </strong>
              </div>
              {planned && <Bar value={value} max={goal.target} color={pending ? 'var(--amber)' : undefined} thin />}
            </div>
          </div>
        )
      })}
    </div>
  )
}
function Story({ id }: { id: number }) {
  const x = EPISODES[id],
    company = x.roster[0],
    [year, text, url] = x.fact
  return (
    <div className="stack tight">
      <div className="episode-hero">
        <Scene id={art[id][0]} era={art[id][1]} />
        <div className="stack tight">
          <div className="eyebrow">
            {period(id)}　/　{FACTIONS[company].name}
          </div>
          <h2>{x.title}</h2>
          <p>{x.question}</p>
        </div>
      </div>
      <div className="inset episode-event">
        <div className="spread">
          <b className="mint">{year} 年 · 行业动态</b>
          <Link href={url}>查看出处</Link>
        </div>
        <p>{text}</p>
      </div>
    </div>
  )
}
const tiers = { intro: '入门', standard: '进阶', challenge: '挑战' }
const difficulty = { intro: 0, standard: 1, challenge: 2 }
// 存档和最佳星级都以原数组下标为准，仅排序显示用的索引。
const byYear = EPISODES.map((e, index) => ({ ...e, index })).sort((a, b) => a.year - b.year)
const byTier = [...byYear].sort((a, b) => difficulty[a.tier] - difficulty[b.tier])
export function EpisodePicker({
  close,
  play,
  initial = 0,
}: {
  close: () => void
  play: (g: Match) => void
  initial?: number
}) {
  const [id, select] = useState(initial),
    [busy, start] = useState(false),
    [error, warn] = useState('')
  const [scores] = useState(() => load<Record<number, number>>('stars', {}))
  const [chronological, sortByYear] = useState(false)
  const active = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    active.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [chronological, id])
  const x = EPISODES[id],
    roster = x.roster
  const total = EPISODES.reduce((n, _, i) => n + (scores[i] || 0), 0)
  useEffect(() => {
    if (!busy) return
    const handle = window.setTimeout(() => {
      try {
        play(startEpisode(id))
      } catch (err) {
        start(false)
        warn(err instanceof Error ? err.message : '载入失败')
      }
    }, 60)
    return () => clearTimeout(handle)
  }, [busy, id])
  return (
    <Modal
      wide="wide"
      title="历史挑战"
      superTitle={'SIX TURNS　/　已收集 ' + total + ' / ' + EPISODES.length * 3 + ' 星'}
      close={close}
      lock={busy}
      footer={
        <>
          <small className="episode-duration">
            {busy ? '正在生成市场与对手…' : '固定阵容 · 标准难度 · 每局 ' + WINDOW + ' 轮'}
          </small>
          <button className="primary push" onClick={() => start(true)} disabled={busy}>
            {busy ? (
              <>
                <Hourglass size={17} />
                正在开局
              </>
            ) : (
              <>
                接手 {FACTIONS[roster[0]].name} <ArrowRight size={17} />
              </>
            )}
          </button>
        </>
      }
    >
      <div className="library-grid episodes">
        <div className="episode-index">
          <div className="segments" role="group" aria-label="挑战排序">
            <button className={!chronological ? 'on' : ''} aria-pressed={!chronological}
              onClick={() => sortByYear(false)}>按难度推荐</button>
            <button className={chronological ? 'on' : ''} aria-pressed={chronological}
              onClick={() => sortByYear(true)}>按年代</button>
          </div>
          <nav className="library-menu" aria-label="历史挑战">
            {(chronological ? byYear : byTier).map(({ title, year, roster: [f], tier, focus, index }) => (
              <button
                key={index}
                ref={id === index ? active : null}
                className={index === id ? 'on' : ''}
                aria-pressed={index === id}
                disabled={busy}
                onClick={() => select(index)}
              >
                <Brand f={f} size={29} />
                <span>
                  <span className="episode-label">
                    <b>{title}</b>
                    <em data-tier={tier}>{tiers[tier]}</em>
                    <Stars value={scores[index] || 0} size={12} />
                  </span>
                  <small>{year} · {focus}</small>
                </span>
              </button>
            ))}
          </nav>
        </div>
        <article className="library-main scroller stack" key={id}>
          <Story id={id} />
          <div className="spread">
            <h4>挑战目标 · 每项一星</h4>
            <span className="pill">
              {SCENARIOS[x.scenario].name} · {roster.length} 家公司
            </span>
          </div>
          <Objectives id={id} />
          <small>
            对手　
            {roster
              .slice(1)
              .map((f) => FACTIONS[f].name)
              .join('、')}
          </small>
          <p className="fine">
            电脑从 2012 年起代为经营公司。接手时，先查看收支和在售产品。6 轮挑战结束后，你还可以继续经营，争取获胜。
          </p>
          {error && (
            <p role="alert" className="danger">
              {error}
            </p>
          )}
        </article>
      </div>
    </Modal>
  )
}
export const activeEpisode = (g: Match) => g.episode && g.episode.elapsed < WINDOW ? g.episode : undefined
// 只代入当前计划已有的变化。上轮销量不能算作本轮份额，订单、利润等仍等结算。
function challengeProgress({ original, me, orders, plan }: GameUI, e: Episode) {
  const { objectives } = EPISODES[e.id]
  const point = (c: Company) => ({
    was: original, now: { ...c, sales: [] },
    newModels: c.models.filter(m => m.released >= e.first), profit: 0,
  })
  const before = point(original), after = point(me)
  const planned = objectives.map((goal, i) => {
    const settled = e.progress[i]
    const done = settled >= goal.target
    if (done || e.elapsed >= WINDOW) return { value: settled, done, pending: false }
    const result = goal.value(after)
    const value = round(goal.accumulate ? settled + result : Math.max(settled, result))
    return { value, done, pending: value > settled && result > goal.value(before) }
  })
  const next = objectives.find((goal, i) => planned[i].value < goal.target)
  // 「棋盘之外」新增技术分要等同行计划一起结算，研究入队只改变提示。
  const research = next === EPISODES[0].objectives[1] ? orders.filter(a => a.kind === 'research').length : 0
  const waiting = next && (research > 0 || !plan.ap)
  const hint = research ? '已安排 ' + research + ' 项研究，技术分待结算。' : waiting ? '本轮结算后更新进度。' : next?.tip
  return { planned, next, waiting, hint }
}

export function EpisodeStrip({ episode: e }: { episode: Episode }) {
  const ctx = useGame()
  const { open, prefs } = ctx
  const x = EPISODES[e.id]
  const complete = stars(e) === 3
  const { planned, hint } = challengeProgress(ctx, e)
  return (
    <button className="goal-strip episode-goals" style={mark('var(--amber)')} onClick={() => open('episode')}>
      <span className="spread">
        <b className={complete ? 'mint' : 'amber'}>{complete ? '三星已达成' : x.title}</b>
        <ChevronRight size={14} />
      </span>
      {!complete && x.objectives.map((goal, i) => {
        const { value, done, pending } = planned[i]
        return (
          <span className={done ? 'mint' : ''} key={goal.title}>
            <Star size={13} fill={done ? 'currentColor' : 'none'} />
            <span>{goal.title}</span>
            <b className={'nowrap' + (pending ? ' pending-goal amber' : '')}>
              {pending && <small>待结算</small>}{value} / {goal.target}{goal.unit}
            </b>
          </span>
        )
      })}
      {!complete && prefs.hints && hint && <small>{hint}</small>}
    </button>
  )
}

export function EpisodeButton() {
  const { g, open } = useGame()
  const e = g.episode
  if (!e) return null
  return (
    <button className="episode-badge" onClick={() => open('episode')} aria-label="查看历史挑战">
      <Star fill="currentColor" size={15} />
      {stars(e)}/3 <span>{e.elapsed >= WINDOW ? '已结算' : '剩 ' + (WINDOW - e.elapsed) + ' 轮'}</span>
      <ChevronRight size={13} />
    </button>
  )
}
export function EpisodeReport({ close }: { close: () => void }) {
  const ctx = useGame()
  const { g, original, open, menu } = ctx,
    e = g.episode!
  const x = EPISODES[e.id],
    done = e.elapsed >= WINDOW,
    score = stars(e),
    { planned, next, waiting, hint } = challengeProgress(ctx, e)
  const r = g.reports[0]
  return (
    <Modal
      title={done ? '挑战结算 · ' + score + ' 星' : '历史挑战 · ' + x.title}
      superTitle={period(e.id) + '　/　' + original.name}
      wide="medium episode-report"
      close={close}
      footer={
        <>
          {done ? (
            <button
              className="subtle"
              onClick={() => {
                close()
                menu()
              }}
            >
              返回主菜单
            </button>
          ) : (
            <button className="link" onClick={() => open('finance')}>
              查看公司收支
            </button>
          )}
          <button className="primary push" onClick={close} data-focus>
            {done ? '继续经营 ' + original.name : e.elapsed || ctx.orders.length ? '返回经营' : '开始挑战'} <ArrowRight size={17} />
          </button>
        </>
      }
    >
      <div className="stack">
        <div className="episode-hero">
          <Scene id={art[e.id][0]} era={art[e.id][1]} />
          <div className="stack tight">
            <div className="spread">
              <Stars value={score} size={22} />
              <span className="pill">
                {done ? '已完成' : '第'} {Math.min(e.elapsed + 1, WINDOW)} / {WINDOW} 轮
              </span>
            </div>
            <p>
              {done
                ? score === 3
                  ? '全部目标达成！本次挑战取得三星。'
                  : '每完成一项目标得一星。重复挑战时，本机只保留最高星级。'
                : '从 ' +
                  turnLabel(g, e.first) +
                  ' 到 ' +
                  turnLabel(g, e.first + WINDOW - 1) +
                  '。结算后按实际结果计星。'}
            </p>
            <div className="flow tight">
              <small>账上 {money(original.cash)}　·　上轮营业利润 {signed(r.profit)}M</small>
              {done && r.turn === e.first + WINDOW - 1 && (
                <button className="link nowrap" onClick={() => open('episodeRecap')}>末轮简报 <ChevronRight size={15} /></button>
              )}
            </div>
          </div>
        </div>
        <Objectives id={e.id} planned={planned} />
        <div className="note stack tight">
          <b className="mint inline">
            <Flag size={15} />
            {done ? '接下来的经营' : waiting ? '等待结算' : next ? '下一步 · ' + next.title : score === 3 ? '三星已达成' : '已安排 · 待结算'}
          </b>
          <p>
            {done
              ? '挑战结束后，路线分和产业记录都会保留。回到园区后，可以在「胜局」中追踪一项胜利工程。'
              : hint ?? (score === 3 ? '剩余 ' + (WINDOW - e.elapsed) + ' 轮可自由经营，已获得的星级会保留。' : '本轮结算后确认星级。')}
          </p>
        </div>
        <div className="spread">
          <small>{x.year} · {x.title}</small>
          <Link href={x.fact[2]}>史料来源</Link>
        </div>
      </div>
    </Modal>
  )
}
