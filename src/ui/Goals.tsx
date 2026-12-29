import { openRewards } from '../game/programs'
import { OPENING_ECO } from '../game/origins'
import { CARD_TARGET, cardScoreRule, metCardTarget } from '../game/gpu'
import { CLOUD_TARGET } from '../game/cloud'
import { useState } from 'react'
import { ArrowRight, Check, ChevronRight, Flag, Server } from 'lucide-react'
import { useGame, type Page } from './game'
import { Bar, Brand, Modal, Tabs, Term, Tooltip, mark, money, n1, signed } from './common'
import { reviewRace, rivalProjects } from './victoryRace'
import { ROUTES, ROUTE_KEYS, SECTORS } from '../game/catalog'
import {
  COMPUTE_GRID,
  isComputeGrid,
  projectName,
  projectProgress,
  projectCost,
  projectFee,
  prerequisites,
  finishedStage,
  type Requirement,
} from '../game/economy'
import { trialInfo, TRIALS } from '../game/future'
import { lengthOf } from '../game/history'
import { focusedReview, reviewText, review, productBalance, canHear, REVIEW_RULE, SUPPLY_RULE, HEARING_RULE, sanctioned } from '../game/review'
import { maxBy, round } from '../game/math'
import type { Company, Route } from '../game/types'

// 仅决定先展示哪条商业途径。模型经营的两项要求各占一半，任选项取进度较高的一项。
function cardsFirst(c: Company, tasks = prerequisites(c, 'market')) {
  if (metCardTarget(c)) return true
  const fraction = (t: Requirement) => Math.min(1, t.current / t.goal)
  const models = (fraction(tasks[0]) + Math.max(...tasks.slice(1).map(fraction))) / 2
  const cards = (c.sold ?? 0) / CARD_TARGET
  return cards > models || (cards === models && isComputeGrid(c, 'market'))
}

export function commercialGoal(c: Company) {
  const tasks = prerequisites(c, 'market')
  if (cardsFirst(c, tasks)) return '已售显卡 ' + (c.sold ?? 0) + ' / ' + CARD_TARGET + ' 批'
  const [products, tenders, lead] = tasks
  const stock = products.label + ' ' + products.current + ' / ' + products.goal
  if (tenders.current >= tenders.goal || lead.current >= lead.goal) return stock
  const progress = '中标 ' + tenders.current + ' / ' + tenders.goal + ' 或用户领跑 ' + lead.current + ' / ' + lead.goal + ' 轮'
  return products.current < products.goal ? stock + ' · ' + progress : '采购' + progress
}

// 只跟踪玩家选择的目标，不自动替玩家安排行动。
const sources: Record<Route, string> = {
  tech: '研究技术可得 5 分以上，全球首研再加 2 分，同期首研再加 1 分。刷新行业评测纪录加 2.5 分，主导变革或通过一项 AGI 试验加 5 分。试验后还可开展前沿研究。',
  market:
    '客户份额、营业利润、用户数领先和出租算力逐轮计分。每次中标可得 5 点商业分，当轮做过推广可得 1.7 点。',
  eco: '每轮按开源用户规模计算生态分。每开放一款模型的权重最多得 2 点，举办开发者日得 2.5 点，公开前沿研究成果得 6 点。',
  civic:
    '每个领域首次通过认证得 4 点治理分，后续版本复审得 3 点。已认证产品的用户每轮最多贡献 4.1 点。你支持的议案通过时，你得 3 点。每签订一份合作协议，双方各得 1.5 点。持续合作、提升可靠性的技术与 AGI 试验也有贡献。',
}
export function ReviewStatus({ path, compact = false }: { path: Route; compact?: boolean }) {
  const { g, me, fx, commercial, orders, inspect, focusPath } = useGame()
  if (g.finish) {
    if (me.project[path] === 2) return <small className="mint">{review(g, me, path).detail}</small>
    if (!me.project[path]) return null
    const failure = g.reports[me.id].lines.find(l => l.text.startsWith('「' + projectName(me, path) + '」验收未通过。'))
    return failure ? <small className="amber">验收未通过 · {failure.text.split('。')[1]}</small> : null
  }
  const state = review(g, me, path)
  const selling = path === 'market' && !metCardTarget(me) && cardsFirst(me)
  const cardReview = path === 'market' && (commercial.cards || selling)
  const rule = path !== 'market' ? focusedReview(g, path)
    : selling ? '累计售卡满 ' + CARD_TARGET + ' 批后，' + SUPPLY_RULE : commercial.rule
  const hearing = path === 'civic' && orders.some((a) => a.kind === 'project' && a.hearing)
  const offer = path === 'civic' && canHear(g, me)
  const previous = path === 'market' || path === 'eco'
  // 一期完成前，验收指标只供查阅，不给出容易与立项条件混淆的达标结论。
  const historyOnly = !g.companies[me.id].project[path] || (path === 'market' && metCardTarget(me) && !cardReview)
  return (
    <div className="review-status">
      <div className="spread goal-foot">
        <b className="inline">二期验收{!compact && me.project[path] === 1 && ' · ' + projectCost[path] + 'M'}
          {!compact && (
            <Tooltip title={ROUTES[path].name + '胜利验收'} label="完整条件">
              {reviewText(g, path, false, me)}。
              {historyOnly && !selling && (!previous || g.reports[me.id]) && <><br />{previous ? '上轮' : '当前'} · {state.detail}。</>}
              {path === 'market' && me.hosted < CLOUD_TARGET && '已出租 ' + me.hosted + ' / ' + CLOUD_TARGET + ' 点。'}
              {path === 'civic' && HEARING_RULE}
              <br />{REVIEW_RULE}
              <br />每期 1 点行动，每轮限建一期。常规每期 {projectCost[path]}M。2028 年起可提前立项，一期加价 50%，二期恢复常规分数和费用。
            </Tooltip>
          )}
        </b>
        {compact && (
          <button className="link nowrap" onClick={() => inspect(path)}>
            <Flag size={14} />
            {focusPath === path ? '已追踪' : '规划'}
          </button>
        )}
      </div>
      <p>{rule}。</p>
      {!selling && !historyOnly && <small>
        {hearing
          ? <span className="mint">已安排听证 · 声誉 {me.rep} / 45</span>
          : <><span className={state.met ? 'mint' : 'amber'}>{previous ? '上轮' : '当前'}{state.met ? '达标' : '未达标'}</span> · {state.detail}</>}
      </small>}
      {offer && !hearing && (
        <small className="amber">
          {sanctioned(g, me) ? '上轮受谴责' : '有降价争议'}，听证可解除验收限制。
        </small>
      )}
      {cardReview ? (
        <small>
          预计<Term id="operatingProfit" /> <span className={fx.profit >= 0 ? 'mint' : 'amber'}>{signed(fx.profit)}M</span>（不含售卡收入）
          {!compact && !me.stock && g.turn + 1 < lengthOf(g) && '。本轮没有在售库存，新货下轮才能成交。'}
        </small>
      ) : path === 'market' && (
        <small className={commercial.estimate?.met || productBalance(fx) > 0 ? 'mint' : ''}>
          {commercial.estimate?.met && productBalance(fx) <= 0
            ? '预计用户排名达标'
            : <>预计<Term id="productBalance" /> {signed(productBalance(fx))}M</>}
        </small>
      )}
    </div>
  )
}
export function RouteRace({ path }: { path: Route }) {
  const { g, me } = useGame()
  const lead = maxBy(g.companies.map((c) => c.id === me.id ? me : c), (c) => c[path])!
  const { phase, target } = projectProgress(g, me, path)
  const limit = Math.max(target * 1.08, lead[path], me[path])
  const position = (n: number) => (Math.max(n, 0) * 100) / limit + '%'
  const label = lead.name + ' ' + n1(lead[path])
  const summary = '我方 ' + n1(me[path]) + ' · 领跑 ' + label + ' · ' + phase + ' ' + target + ' 分'
  return (
    <span className="race" role="img" title={summary} aria-label={summary}>
      <span className="race-lead" style={{ left: 'clamp(0px, ' + position(lead[path]) + ' - 7em, 100% - 14em)' }}>
        <span>{lead.name}</span> {n1(lead[path])}
      </span>
      <span className="race-axis">
        <i className="race-fill" style={{ width: position(me[path]) }} />
        <i className="race-cursor" style={{ left: position(lead[path]) }} />
        <i className="race-target" style={{ left: position(target) }} />
      </span>
    </span>
  )
}
export function GoalStrip() {
  const { g, me, inspect, focusPath: key } = useGame()
  if (g.finish) return null
  if (!key)
    return g.turn >= 3 ? (
      <button className="mini-report choose-goal" onClick={() => inspect()}>
        <span className="inline">
          <Flag size={16} />
          选择胜利目标
        </span>
        <ChevronRight size={14} />
      </button>
    ) : null
  const route = ROUTES[key],
    { target, phase, difference } = projectProgress(g, me, key),
    items = prerequisites(me, key)
  const next = finishedStage(me, key)
    ? null
    : items[0].current < items[0].goal
      ? items[0]
      : items.slice(1).some((t) => t.current >= t.goal)
        ? null
        : maxBy(items.slice(1), (t) => t.current / t.goal)
  const showCards = key === 'market' && cardsFirst(me, items)
  const desc = me.project[key] === 2 ? '已申请'
    : me.project[key] === 1 ? '还需 ' + projectCost[key] + 'M'
    : me[key] < target || !next ? difference
    : showCards ? commercialGoal(me)
    : next.label + ' ' + next.current + ' / ' + next.goal
  return (
    <button className="goal-strip" title={projectName(me, key)} onClick={() => inspect(key)} style={mark('var(--mint)')}>
      <span className="spread">
        <b className="inline color">
          {isComputeGrid(me, key) ? <Server size={15} /> : <Flag size={15} />}
          {route.name}胜利
        </b>
        <span>
          {me[key]} / {target} 分
        </span>
      </span>
      <RouteRace path={key} />
      <small className="spread">
        {phase}
        <span className="nowrap">{desc} <ChevronRight size={12} /></span>
      </small>
    </button>
  )
}
export function GoalGuide({ initial, close }: { initial: Route; close: () => void }) {
  const ctx = useGame()
  const { g, me, fx, commercial, focusPath, track, go, open, can } = ctx
  const [key, select] = useState<Route>(initial)
  const { target, difference, early, phase, alternative } = projectProgress(g, me, key)
  const r = ROUTES[key],
    fee = projectFee(g, me, key),
    tasks = prerequisites(me, key)
  const leader = maxBy(g.companies, (c) => c[key])!,
    stage = me.project[key],
    left = lengthOf(g) - g.turn
  const reason = can({ kind: 'project', path: key })
  const finishable = left >= 2 - g.companies[me.id].project[key]
  const ready = finishable && !reason
  const race = reviewRace(ctx, rivalProjects(g, me.id))
  const last = me.history.at(-1),
    old = me.history.at(-2)
  const latest = last
    ? round(
        last[key] - (old?.[key] ?? (key === 'eco' ? (g.origins?.points[me.id][2] || 0) * OPENING_ECO : 0))
      )
    : 0
  const readyToTest = TRIALS.some((_, k) => me.models.some((m) => !trialInfo(g, me, k, m).reason))
  const choices: Record<Requirement['key'], [string, Page, string, number?]> = {
    level: ['研究技术', 'research', 'tree'],
    trials: [readyToTest ? '提交试验' : '查看试验', 'industry', 'trials'],
    products: [
      '进入新领域',
      'model',
      'editor',
      SECTORS.findIndex((_, i) => !me.models.some((m) => m.sector === i)),
    ],
    tenders: ['参与投标', 'business', 'tenders'],
    lead: ['调整报价', 'market', 'sales'],
    open: [
      '发布开源模型',
      'model',
      'editor',
      SECTORS.findIndex((_, i) => !me.opened.some((m) => m.sector === i)),
    ],
    meetups: ['举办活动', 'business', 'community'],
    forks: ['查看权重', 'model', 'library'],
    audit: ['申请可靠性认证', 'market', 'portfolio'],
    votes: [g.env.ballot.length ? '参与表决' : '查看产业', 'industry', 'chronicle'],
    deals: ['洽谈合作', 'business', 'partners'],
  }
  const jump = (t: Requirement) => {
    if (t.key === 'votes' && g.env.ballot.length) {
      open('congress')
      return
    }
    const [, page, tab, i] = choices[t.key]
    go(page, tab, i !== undefined && i >= 0 ? i : undefined)
  }
  const achieved = finishedStage(me, key)
  const explainScore = !achieved || me[key] < target
  const rewards = key === 'eco' ? openRewards(me) : null
  const scoring = sources[key] + (rewards ? `同行每用你的权重训练一款新模型，你得 ${rewards.peer} 点。社区每采用一次你的模型，你得 ${rewards.community} 点。每 4 次社区采用折算 1 次衍生成就。` : '')
  const cardScoring = cardScoreRule(me)
  const supplier = key === 'market' && metCardTarget(me)
  const completed = tasks.slice(1).find((t) => t.current >= t.goal)
  const showCards = key === 'market' && (commercial.modelsReady ? commercial.cards : cardsFirst(me, tasks))
  const other = !showCards && completed && tasks.slice(1).find((t) => t !== completed)
  const requirement = (t: Requirement, i: number) => {
    const done = t.current >= t.goal
    return (
      <div key={t.key} className="goal-item">
        <span className="fine">{i === 2 ? '或' : i === 1 ? '并且' : key === 'market' ? '持有' : '必须'}</span>
        <b>{t.label}</b>
        <span className={done ? 'mint' : 'soft'}>{t.current} / {t.goal}</span>
        {done ? <Check className="mint" size={18} /> : !(achieved && key === 'market') && (
          <button className="link" onClick={() => jump(t)}>
            {choices[t.key][0]} <ArrowRight size={13} />
          </button>
        )}
      </div>
    )
  }
  const requirements = tasks.filter((t) => t !== other).map(requirement)
  const cards = (
    <div className="inset stack tight">
      <div className="spread">
        <b>{supplier ? '显卡供应商已达标' : '显卡供应商'}</b>
        <b className={supplier ? 'mint' : ''}>{me.sold || 0}{!supplier || me.sold === CARD_TARGET ? ' / ' + CARD_TARGET : ''} 批</b>
        <button className="link" onClick={() => go('resources', 'cards', me.id)}>
          显卡市场 <ArrowRight size={14} />
        </button>
      </div>
      {supplier && !commercial.cards && <small>也可通过售卡验收 · {SUPPLY_RULE}（不含售卡收入）。</small>}
      {!supplier && !showCards && <small>累计售满 {CARD_TARGET} 批后，也可凭售卡验收 · {SUPPLY_RULE}。</small>}
      {(explainScore || !showCards) && <small>{cardScoring}</small>}
    </div>
  )
  const reviewFirst = key === 'market' && stage > 0 && achieved
  const milestones = (
    <div className="stack tight">
      {achieved && !showCards && (
        <b className="inline mint"><Check size={16} />
          {key === 'market' ? commercial.achievement : '前置成就已达成'}
        </b>
      )}
      {!achieved && <h4>前置成就{key === 'market' && ' · 满足任一途径即可'}</h4>}
      {showCards && cards}
      {!achieved && !showCards && key === 'market' && <b>模型经营</b>}
      {!achieved && !showCards && requirements}
      {(achieved || other || key === 'market') && (
        <details key={key} className="goal-alternative">
          <summary>{supplier && !showCards ? '其他验收方式 · 售卡'
            : showCards ? '其他达成方式 · 经营模型' : achieved ? '查看成就明细' : '其他达成方式'}</summary>
          {achieved && !showCards && requirements}
          {other && requirement(other, 2)}
          {!showCards && !explainScore && <small>{scoring}</small>}
          {showCards ? <>
            {requirements}
            <small>{!explainScore && cardScoring}{sources.market}</small>
            {(!supplier || commercial.cards) && <small>二期验收 · {focusedReview(g, 'market')}。预计<Term id="productBalance" /> {signed(productBalance(fx))}M</small>}
          </> : key === 'market' && cards}
        </details>
      )}
    </div>
  )
  return (
    <Modal
      title="胜利规划"
      superTitle="STRATEGY"
      wide="medium"
      close={close}
      footer={
        <>
          <button className={ready ? 'primary' : 'subtle'} onClick={() => go('victory', 'paths', ROUTE_KEYS.indexOf(key))}>
            {ready ? stage ? '前往验收' : '前往建设' : '工程总览'}
          </button>
          <button
            className={ready ? 'subtle push' : 'primary push'}
            onClick={() => {
              track(key === focusPath ? undefined : key)
              close()
            }}
          >
            <Flag size={15} />
            {key === focusPath ? '取消追踪' : '追踪' + r.name + '胜利'}
          </button>
        </>
      }
    >
      <div className="stack goal-details" style={mark(r.color)}>
        <Tabs items={ROUTE_KEYS.map((k) => [k, ROUTES[k].name + '胜利'])} value={key} set={select} />
        <div className="stack tight">
          <div className="spread">
            <h3 className="color">{projectName(me, key)} · {phase}</h3>
            <b>
              {me[key]} / {target} 分
            </b>
          </div>
          <Bar value={me[key]} max={target} />
          <div className="spread">
            <small>
              {difference}
              {last ? '　上轮 ' + signed(latest) : ''}
            </small>
            <small className="inline">
              <Brand size={19} f={leader.faction} />
              {leader.name} 领跑 · {leader[key]}
            </small>
          </div>
          {early && <small>{alternative}。</small>}
          {isComputeGrid(me, key) && <p>{COMPUTE_GRID.stages}</p>}
          {!showCards && explainScore && <p>{scoring}</p>}
        </div>
        {!reviewFirst && milestones}
        <div className="note stack tight">
          <div className="spread">
            <b>胜利工程 · {stage} / 2</b>
            <b className="amber">可用资金 {money(me.cash)}</b>
          </div>
          {stage === 0 && <p>
            {early ? <>两期合计 · 常规 {projectCost[key] * 2}M / 提前 {fee + projectCost[key]}M（一期 {fee}M）</>
              : <>两期合计 {projectCost[key] * 2}M · 每期 {fee}M</>}
          </p>}
          {race?.project.path === key && (
            <div className="stack tight">
              <b className={race.gap > 0 ? 'mint' : 'amber'}>本轮验收竞争 · {race.lead}</b>
              <small>{race.comparison}</small>
            </div>
          )}
          <ReviewStatus path={key} />
          {!finishable ? (
            <p className="amber">剩余 {left} 轮，来不及完成这项工程。可以争取综合分。</p>
          ) : stage === 2 ? (
            <p className="mint">已申请验收，等待本轮结算。</p>
          ) : stage === 1 && !g.companies[me.id].project[key] ? (
            <p className="mint">本轮已安排一期，最快下轮申请验收。</p>
          ) : reason && (
            <small>
              {reason}　·　剩余 {left} 轮（含本轮）
            </small>
          )}
        </div>
        {reviewFirst && milestones}
      </div>
    </Modal>
  )
}
