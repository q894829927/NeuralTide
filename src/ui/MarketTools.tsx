import type { ReactNode } from 'react'
import { FACTIONS, SECTORS } from '../game/catalog'
import { clamp, round, sum } from '../game/math'
import { priceWarning } from '../game/relations'
import type { Match } from '../game/types'
import { term } from '../text/terms'
import { Brand, mark, n1, Tooltip, useElementSize } from './common'
import { useGame } from './game'

type Share = { owner: number; share: number }

export function ShareBar({ board, label }: { board: Share[]; label: string }) {
  const { g, me } = useGame()
  const players = board.filter((s) => s.share > 0).sort((a, b) => b.share - a.share)
  const rest = round(100 - sum(players.map((s) => s.share)))
  const parts = players.map(({ owner, share }) => {
    const c = g.companies[owner]
    return { owner, share, name: owner === me.id ? '你' : c.name, color: FACTIONS[c.faction].color }
  })
  if (rest > 0) parts.push({ owner: -1, share: rest, name: '场外产品', color: 'transparent' })
  const caption = (s: typeof parts[number]) => s.name + ' ' + n1(s.share) + '%'
  return (
    <div className="share-bar" role="img" aria-label={label + ' · ' + parts.map(caption).join('，')}>
      {parts.map((s) => (
        <div
          key={s.owner}
          className={s.owner < 0 ? 'outside' : s.owner === me.id ? 'own-share' : ''}
          style={{ ...mark(s.color), flex: s.share }}
          title={label + ' · ' + caption(s)}
        >
          <b><span>{s.name}</span>{n1(s.share)}%</b>
        </div>
      ))}
    </div>
  )
}

const min = 3, max = 28

// 警戒区从最低价起连续。报价尺和发布预演都按实际争议条件查找第一个安全价。
function safePrice(g: Match, id: number, sector: number) {
  let p = min
  while (p < max && priceWarning(g, id, sector, p)) p++
  return p
}

export function QuoteWarning({ sector, value, limit, children }: {
  sector: number; value: number; limit?: number; children?: ReactNode
}) {
  const { g, me } = useGame()
  const warning = priceWarning(g, me.id, sector, value)
  if (!warning) return children ?? null
  const safe = limit ?? safePrice(g, me.id, sector)
  return (
    <small className="danger quote-warning">
      <Tooltip inline title="友好降价争议"
        label={children ? '≥ ¥' + safe + ' 避免争议' : '报价不低于 ¥' + safe + ' 可避免降价争议'}>
        {children && <>{children}<br /></>}
        {warning}
      </Tooltip>
    </small>
  )
}
const fraction = (price: number) => (price - min) / (max - min)
const at = (price: number) => fraction(price) * 100 + '%'

// Price pins never move. Pack just the nameplates into two lanes, including exact ties.
function layoutQuotes(prices: number[], width: number) {
  const gap = 4, maxWidth = 134
  const capacity = Math.max(Math.ceil(prices.length / 2), Math.floor((width + gap) / (maxWidth + gap)))
  const size = Math.min(maxWidth, (width + gap) / capacity - gap)
  const lanes = [[], []] as number[][]
  const end = (row: number[]) => (row.at(-1) ?? -size - gap) + size + gap
  const labels = prices.map((price, i) => {
    const x = fraction(price) * width
    const left = clamp(x - size / 2, 0, width - size)
    const lane = lanes[0].length === capacity ||
      (lanes[1].length < capacity && end(lanes[0]) > Math.max(left, end(lanes[1]))) ? 1 : 0
    const row = lanes[lane]
    row.push(Math.max(left, end(row)))
    return { x, lane, index: row.length - 1, key: i }
  })
  for (const row of lanes) {
    let right = width
    for (let i = row.length - 1; i >= 0; i--) {
      row[i] = Math.min(row[i], right - size)
      right = row[i] - gap
    }
  }
  return labels.map(({ lane, index, x, key }) => ({
    x, lane, key, left: lanes[lane][index], size,
  }))
}

export function FlagshipQuote({ reference, limit }: { reference: number; limit: number }) {
  return (
    <Tooltip title="旗舰报价" label={<span className="mint">{term('flagshipPrice')} ¥{limit}</span>}>
      客户匹配达到行业基线，这批客户愿比参考价多付 ¥{limit - reference}。超过 ¥{limit} 后，按超出部分降低市场吸引力。
    </Tooltip>
  )
}

export function PriceRuler({ sector, value, current, set, replay = false, premiumUntil, reference = SECTORS[sector].price }: {
  sector: number
  value: number
  current: number
  set: (n: number) => void
  replay?: boolean
  premiumUntil?: number
  reference?: number
}) {
  const { g, me } = useGame()
  const [ref, { width }] = useElementSize<HTMLDivElement>()
  const quotes = g.companies.filter((c) => c.id !== me.id).flatMap((c) =>
    c.models.filter((m) => m.sector === sector).map((m) => ({
      name: c.name, id: c.id, faction: c.faction, color: FACTIONS[c.faction].color, price: m.price,
    }))
  ).sort((a, b) => a.price - b.price)
  const safe = safePrice(g, me.id, sector)
  const danger = safe > min ? safe - 1 : undefined
  const labels = width && quotes.length ? layoutQuotes(quotes.map((q) => q.price), width) : []
  const height = !quotes.length ? 0 : labels.some((q) => q.lane) ? 57 : 33
  return (
    <div className="price-ruler">
      <div className="spread">
        <b>{replay ? '回放试算' : '竞品报价'}</b>
        {replay && <strong>¥{value}</strong>}
        {!quotes.length && <small>暂无竞品</small>}
        {danger !== undefined && (!replay && value <= danger ? <QuoteWarning sector={sector} value={value} limit={safe} /> : (
          <small className={value <= danger ? 'danger' : 'amber'}>
            {replay ? '当前友好预警' : '友好降价预警'} ≤ ¥{danger}
          </small>
        ))}
      </div>
      <div className="quote-scale" ref={ref}>
        <div className="quote-tags" style={{ height }}>
          {labels.length > 0 && (
            <svg width="100%" height={height} aria-hidden="true">
              {labels.map(({ x, left, size, lane, key }) => (
                <path key={key} d={`M${left + size / 2} ${height - 12 - lane * 24} L${x} ${height - 3} v3`}
                  stroke={quotes[key].color} fill="none" />
              ))}
            </svg>
          )}
          {labels.map(({ left, size, lane, key }) => {
            const q = quotes[key]
            const text = q.name + ' · ¥' + q.price
            const short = size < 36 + q.name.replace(/[^\x00-\x7F]/g, 'xx').length * 7
            return (
              <span className="quote-tag" role="img" aria-label={text} title={text} key={q.id}
                style={{ ...mark(q.color), left, width: size, bottom: 12 + lane * 24 }}>
                {short ? <Brand f={q.faction} size={16} /> : <span>{q.name}</span>}¥{q.price}
              </span>
            )
          })}
        </div>
        <div className="quote-track">
          <i className="quote-value" style={{ width: at(value) }} />
          {danger !== undefined &&
            <i className="quote-danger" style={{ width: 'max(3px, ' + at(danger) + ')' }} />}
          {quotes.map((q) => <i key={q.id} className="quote-pin" style={{ left: at(q.price), ...mark(q.color) }} />)}
          <i className="quote-base" style={{ left: at(current) }} />
          <input
            type="range"
            min={min}
            max={max}
            aria-label={replay ? '回放报价' : '调整报价'}
            aria-valuetext={'¥' + value + (danger && value <= danger ? '，友好降价预警' : '')}
            disabled={!replay && !!g.finish}
            value={value}
            onChange={(e) => set(+e.target.value)}
          />
        </div>
        <div className="quote-ticks">
          <span>¥3</span><span>{replay ? '成交' : '当前'} ¥{current}</span>
          {premiumUntil && <FlagshipQuote reference={reference} limit={premiumUntil} />}
          <span>¥28</span>
        </div>
      </div>
    </div>
  )
}
