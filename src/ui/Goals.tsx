import { OPENING_ECO } from '../game/origins'
import { CARD_TARGET } from '../game/gpu'
import { useState } from 'react'
import { ArrowRight, Check, ChevronRight, Flag } from 'lucide-react'
import { useGame, type Page } from './game'
import { Bar, Brand, Modal, Tabs, mark, n1, signed } from './common'
import { ROUTES, ROUTE_KEYS, SECTORS } from '../game/catalog'
import {
  goals,
  projectWindow,
  projectCost,
  projectReason,
  prerequisites,
  finishedStage,
  type Requirement,
} from '../game/economy'
import { trialInfo, TRIALS } from '../game/future'
import { lengthOf } from '../game/history'
import { maxBy, round } from '../game/math'
import type { Route } from '../game/types'

// 只跟踪玩家选择的目标，不自动替玩家安排行动。
const sources: Record<Route, string> = {
  tech: '研究技术可得 5 分以上，全球首研再加 2 分，同期首研再加 1 分。刷新行业评测纪录加 2.5 分，主导变革或通过一项 AGI 试验加 5 分。试验后还可开展前沿研究。',
  market:
    '客户份额、营业利润、用户领先和出租算力逐轮计分。采购中标 +5，推广 +1.7。每批显卡卖给同行 +4.5，卖给外部客户 +3.3。',
  eco: '开源用户规模每轮贡献分数。公开权重最多得 2 分，同行基于它训练一次可再得 0.7 分。举办开发者日可得 2.5 分，公开前沿课题可得 6 分。',
  civic:
    '独立认证可得 4 分，认证产品的实际客户每轮继续贡献。支持的议案通过可得 3 分，合作签约可得 1.5 分。持续合作、可信技术与通用试验也有贡献。',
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
    need = goals(g)[key],
    items = prerequisites(me, key)
  const next = finishedStage(me,key)?null:
    items[0].current < items[0].goal
      ? items[0]
      : items.slice(1).some((t) => t.current >= t.goal)
        ? null
        : maxBy(items.slice(1), (t) => t.current / t.goal)
  const desc = next
    ? next.label + ' ' + next.current + ' / ' + next.goal
    : me[key] < need
      ? '路线分还差 ' + n1(need - me[key])
      : me.project[key] === 2
        ? '已安排完工'
        : !projectWindow(g, key)
          ? '等待工程开放'
          : '工程进度 ' + me.project[key] + ' / 2'
  return (
    <button className="goal-strip" onClick={() => inspect(key)} style={mark(route.color)}>
      <span className="spread">
        <b className="inline color">
          <Flag size={15} />
          {route.name}胜利
        </b>
        <span>
          {me[key]} / {need}
        </span>
      </span>
      <Bar value={me[key]} max={need} />
      <small className="spread">
        {desc}
        <ChevronRight size={14} />
      </small>
    </button>
  )
}
export function GoalGuide({ initial, close }: { initial: Route; close: () => void }) {
  const { g, me, focusPath, track, go, open } = useGame()
  const [key, select] = useState<Route>(initial)
  const target = goals(g)[key],
    remaining = round(Math.max(0, target - me[key]))
  const r = ROUTES[key],
    fee = projectCost[key],
    tasks = prerequisites(me, key)
  const leader = maxBy(g.companies, (c) => c[key])!,
    stage = me.project[key],
    left = lengthOf(g) - g.turn
  const available = projectWindow(g, key),
    reason = projectReason(g, me, key)
  const finishable = left >= 2 - g.companies[me.id].project[key]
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
      '进入新赛道',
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
    audit: ['申请认证', 'market', 'portfolio'],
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
  return (
    <Modal
      title="胜利规划"
      superTitle="STRATEGY"
      wide="medium"
      close={close}
      footer={
        <>
          <button className="subtle" onClick={() => go('victory')}>
            工程总览
          </button>
          <button
            className="primary push"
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
            <h3 className="color">{r.project}</h3>
            <b>
              {me[key]} / {target} 分
            </b>
          </div>
          <Bar value={me[key]} max={target} />
          <div className="spread">
            <small>
              {remaining ? '还差 ' + remaining + ' 分' : '路线分已达标'}
              {last ? '　上轮 ' + signed(latest) : ''}
            </small>
            <small className="inline">
              <Brand size={19} f={leader.faction} />
              {leader.name} 领跑 · {leader[key]}
            </small>
          </div>
          <p>{sources[key]}</p>
        </div>
        <div className="stack tight">
          <div className="spread">
            <h4>前置成就</h4>
            <span className={'pill ' + (finishedStage(me, key) ? 'mint' : '')}>
              {finishedStage(me, key) ? '已达成' : '追赶中'}
            </span>
          </div>
          {key==='market'&&<div className="inset stack tight">
            <div className="spread"><b>显卡供应商</b><b className={(me.sold||0)>=CARD_TARGET?'mint':''}>{me.sold||0} / {CARD_TARGET} 批</b></div>
            <span>卖出 {CARD_TARGET} 批显卡，可直接满足前置成就。也可按下方要求经营模型。</span>
            <button className="link" onClick={()=>go('resources','cards')}>显卡市场 <ArrowRight size={14}/></button>
          </div>}
          {tasks.map((t, i) => {
            const done = t.current >= t.goal
            return (
              <div key={t.key} className="goal-item">
                <span className="fine">{i === 2 ? '或' : i === 1 ? '并且' : '必须'}</span>
                <b>{t.label}</b>
                <span className={done ? 'mint' : 'soft'}>
                  {t.current} / {t.goal}
                </span>
                {done ? (
                  <Check className="mint" size={18} />
                ) : (
                  <button className="link" onClick={() => jump(t)}>
                    {choices[t.key][0]} <ArrowRight size={13} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
        <div className="note stack tight">
          <div className="spread">
            <b>胜利工程 · {stage} / 2</b>
            <b className="amber">还需 {fee * (2 - stage)}M</b>
          </div>
          <p>
            {available
              ? '工程已开放。'
              : key === 'tech'
                ? '进入 AGI 时代后开放。'
                : '进入 AGI 时代或 2033 年后开放。'}
            每轮最多建一期，每期花费 {fee}M 和 1 行动。
          </p>
          {!finishable ? (
            <p className="amber">剩余 {left} 轮，来不及完成这项工程。可以争取综合分。</p>
          ) : stage === 2 ? (
            <p className="mint">本轮已安排完工，等待行业结算。</p>
          ) : !reason ? (
            <button className="primary" onClick={() => go('victory')}>
              前往建设 <ArrowRight size={16} />
            </button>
          ) : (
            <small>
              {reason}　·　剩余 {left} 回合（含本轮）
            </small>
          )}
        </div>
        <small>追踪后在计划栏查看进度，随时可免费切换。</small>
      </div>
    </Modal>
  )
}
