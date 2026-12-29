import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useGame } from './game'
import { Field, Tabs, Trend, IconButton, Tooltip, signed } from './common'
import { turnLabel } from '../game/history'
import { CYCLES, FRONTS } from '../game/industry'
import { round } from '../game/math'

type Metric = 'score' | 'share' | 'income' | 'profit' | 'cash' | 'tech' | 'market' | 'eco' | 'civic'
const metrics: [Metric, string][] = [
  ['score', '综合'],
  ['share', '用户份额'],
  ['income', '营收'],
  ['profit', '利润'],
  ['cash', '资金'],
  ['tech', '技术'],
  ['market', '商业'],
  ['eco', '生态'],
  ['civic', '治理'],
]
// 图线按席位分配，对比时固定用两个反差较大的颜色，避免品牌色相近而混淆。
const inks = ['#68ecd0', '#ffad75', '#92b8ff', '#ee92df', '#e7e673', '#aa9bff', '#ef7787', '#66cfef']
export function Comparison() {
  const { g, me, view } = useGame()
  const last = me.history.length - 1
  const [line, setLine] = useState<Metric>('score')
  const [opponent, compare] = useState(view.index != null && view.index !== me.id ? view.index : -1)
  const [position, setPosition] = useState(-1)
  const when = position < 0 ? last : Math.min(last, position)
  if (last < 0) return <div className="panel muted">完成一次结算后，即可按轮次对比公司表现。</div>
  const rivals = g.companies.filter((c) => c.id !== me.id)
  const other = g.companies[opponent]
  const order = other ? [me, other] : [me, ...rivals]
  const records = g.log.filter(
    (l) => l.turn === when && (!other || l.who === me.id || l.who === other.id || l.who < 0)
  )
  const cycle = g.industry.diagram[when],
    wave = g.industry.waves.find((w) => w.turn === when + 1)
  const step = me.history[when]
  const prev = me.history[when - 1]
  const name = metrics.find(([key]) => key === line)![1]
  const unit = line === 'share' ? '%' : line === 'income' || line === 'profit' || line === 'cash' ? 'M' : ''
  const delta = other ? round(step[line] - other.history[when][line]) : 0
  const select = (i: number) => setPosition(i >= last ? -1 : Math.max(0, i))
  return (
    <section className="panel stack comparison">
      <div className="spread chart-tabs">
        <h3>公司走势 <Tooltip title="走势与用户份额">点折线或移动时间轴选择轮次。选定对手后，只列出双方和行业的公开动态。用户份额按所有参赛公司的用户总数计算。</Tooltip></h3>
        <Field
          label="对比公司"
          value={opponent}
          set={compare}
          options={[[-1, '全部公司'], ...rivals.map((c) => [c.id, c.name] as [number, string])]}
        />
      </div>
      <Tabs items={metrics} value={line} set={setLine} />
      <Trend
        labels={me.history.map((_, i) => turnLabel(g, i))}
        rows={order.map((c, i) => ({
          name: c.name + (i === 0 ? ' · 你' : ''),
          player: c.id === me.id,
          values: c.history.map((x) => x[line]),
          color: inks[i],
        }))}
        zero
        selected={when}
        onSelect={select}
      />
      <div className="scrub">
        <IconButton label="上一轮走势" icon={ChevronLeft} click={() => select(when - 1)} />
        <input
          type="range"
          min={0}
          max={Math.max(last, 1)}
          disabled={!last}
          value={when}
          aria-valuetext={turnLabel(g, when)}
          aria-label="回看已结算的轮次"
          onChange={(e) => select(+e.target.value)}
        />
        <IconButton label="下一轮走势" icon={ChevronRight} click={() => select(when + 1)} />
        <button className="link" disabled={when === last} onClick={() => select(last)}>
          最新
        </button>
      </div>
      <div className="inset stack tight">
        <div className="spread">
          <h4 className="comparison-date">
            {turnLabel(g, when)}　·　{name} {step[line]}
            {unit}
          </h4>
          {cycle && (
            <span className="pill" style={{ color: CYCLES[cycle.phase].color }}>
              {CYCLES[cycle.phase].name}　降价 {cycle.cuts} 次
            </span>
          )}
        </div>
        <div className="flow">
          {prev && (
            <small>
              本公司当轮变化　{signed(round(step[line] - prev[line]))}
              {unit}
            </small>
          )}
          {other && (
            <b className={delta < 0 ? 'amber' : 'mint'}>
              {delta === 0
                ? '与 ' + other.name + ' 持平'
                : (delta > 0 ? '领先 ' : '落后 ') +
                  other.name +
                  ' ' +
                  Math.abs(delta) +
                  (line === 'share' ? ' 个百分点' : unit)}
            </b>
          )}
          {wave && <em className="pill amber">引发变革 · {FRONTS[wave.id].name}</em>}
        </div>
        <div className="comparison-events scroller" key={when + '-' + opponent}>
          {records.map((r, i) => (
            <div key={i}>
              <small>{r.title}</small>
              <span>{r.text}</span>
            </div>
          ))}
          {!records.length && <p className="fine">这轮没有记录到相关公开事件。</p>}
        </div>
      </div>
    </section>
  )
}
