import { TurnClock } from './TurnClock'
import { useRef, useEffect, useId, useState, type ReactNode, type CSSProperties } from 'react'
import {
  X,
  Eye,
  MessageSquareText,
  Aperture,
  BriefcaseBusiness,
  Code2,
  FlaskConical,
  ScanEye,
  ShieldCheck,
  Cpu,
  BrainCircuit,
  ExternalLink,
  Minus,
  Plus,
} from 'lucide-react'
import { FACTIONS, SECTORS, COLORS } from '../game/catalog'
import { clamp, round } from '../game/math'
import type { Company } from '../game/types'
export const sectorIcons = [ScanEye, MessageSquareText, Aperture, BriefcaseBusiness, Code2]
export const statIcons = [Eye, MessageSquareText, BrainCircuit, Cpu, ShieldCheck]
export const mark = (c: string) => ({ '--mark': c }) as CSSProperties
export const n1 = (n: number) => (round(n) + 0).toLocaleString('zh-CN', { maximumFractionDigits: 1 })
export const money = (v: number) => n1(v) + 'M'
export const signed = (v: number) => (v > 0 ? '+' : '') + n1(v)
export type Icon = typeof X
export function SectorName({ i, short = false }: { i: number; short?: boolean }) {
  const I = sectorIcons[i]
  return (
    <span className="inline" style={mark(COLORS[i])}>
      <I className="color" size={16} />
      {short ? SECTORS[i].short : SECTORS[i].name}
    </span>
  )
}
const marks = [
  'M2 28 19 3 17 23H9L7 28ZM19 27 25 9 30 27Z',
  'M2 17 14 2h9L10 17l5 6 13-16 3 8-14 16ZM16 13l3-4 5 5-3 4Z',
  'M16 2 26 7 22 15 13 11 8 18 2 14ZM30 18 21 30H12l-6-6 6-6 5 4 5-8Z',
  'M2 9 16 2l14 7-14 7ZM2 13l12 6v12L2 25Zm16 6 12-6v12l-12 6Z',
  'M15 2h3l12 26h-7L17 14l-7 14H3ZM15 21h4v7h-4Z',
  'M1 12 15 3 31 9 19 12 14 17 6 14Zm1 5 12 4 12-7 3 4-14 12Z',
  'M2 24v-8l9-11h12l6 9h-8l-4-4-7 9h9l4-3h8l-7 10H6Z',
  'M17 1 20 12 31 16 20 20 16 31 12 20 1 16 12 12ZM5 2v6h5V2Z',
  'M4 4h24L18 14l10 14H4L14 18ZM9 8l7 5 6-5Zm0 16h13l-6-5Z',
  'M1 15C1 9 7 4 14 4h15v6H14c-8 0-10 11 0 11h7v-4h7v10H13C7 27 1 23 1 15Z',
  'M2 12h5v16H2ZM10 3h5v21h-5ZM18 9h5v20h-5ZM26 5h4v15h-4Z',
  'M16 2 30 16 16 30 2 16Zm0 7-7 7 7 7 7-7Z M16 12l4 4-4 4-4-4Z',
  'M15 30 3 17l1-9 9 8ZM17 30l12-13-1-9-9 8ZM16 21l-5-17 5-3 5 3Z',
  'M2 8 24 2l6 5v17l-7 6-21-6 19-2V9ZM9 12h9v7H9Z',
  'M2 5h7l18 22h-8ZM23 5h7L4 30Z',
  'M16 2 28 7l-2 16-10 7L6 23 4 7ZM8 10l8 9 8-9v6l-8 8-8-8Z',
  'M25 5A14 14 0 1 0 28 25A13 13 0 0 1 25 5ZM18 13l3 4 4-4-4-4Z',
  'M2 26V6l7-2 7 12 7-12 7 2v20l-6 2v-13l-8 12-8-12v13Z',
  'M16 1l4 11 10-6-6 10 7 7-12-2-3 10-4-10-11 3 7-9L3 5l9 7Z',
  'M8 4h16l5 9-13 17L3 13Zm2 5-2 4 8 10 8-10-2-4-6 3Z',
  'M3 3H29V9H3ZM7 13H26V19H7ZM3 23H29V29H3Z',
  'M1 22L16 3L31 22H23L16 13L9 22ZM5 25Q16 28 27 25Q16 35 5 25Z',
  'M17 2A14 14 0 1 0 30 19H23A8 8 0 1 1 17 9ZM21 3V14H30L27 7Z',
  'M2 4H30L16 15ZM2 8L12 17L2 26ZM30 8V26L20 17ZM5 28L16 19L27 28Z',
  'M3 3H24L30 10L22 19L30 29H21L12 19L21 10H10V29H3Z',
  'M2 8L11 2H30L23 9H8L2 16ZM30 16V24L21 30H2L9 23H24ZM12 13H24L18 19H6Z',
  'M2 11H7V21H2ZM10 3H15V29H10ZM18 7H23V25H18ZM26 12H31V20H26Z',
  'M3 9L12 2L18 8L11 14H3ZM3 18H11L18 24L12 30L3 23ZM15 16L26 6L31 10L24 16L31 22L26 26Z',
  'M3 4H29V28H23V10H9V28H3ZM13 14H19V28H13Z',
  'M2 9L12 2L10 14L3 25ZM13 18L21 4L20 23L11 31ZM23 14L30 7L29 26L23 30Z',
]
export function Brand({ f, size = 38 }: { f: number; size?: number }) {
  return (
    <span className="brand" style={{ ...mark(FACTIONS[f].color), width: size, height: size }}>
      <svg width="72%" viewBox="0 0 32 32" aria-hidden="true">
        <path fill="currentColor" fillRule="evenodd" d={marks[f]} />
      </svg>
    </span>
  )
}
export function CompanyLabel({ c, me, size = 30 }: { c: Company; me?: number; size?: number }) {
  return (
    <span className="inline company-label">
      <Brand f={c.faction} size={size} />
      <b>{c.name}</b>
      {me === c.id && <em className="pill mint">我</em>}
    </span>
  )
}
export function Face({ id, size = 50 }: { id: number; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="face"
      style={{
        width: size,
        height: size,
        backgroundPosition: `${((id % 4) * 100) / 3}% ${(Math.floor(id / 4) * 100) / 3}%`,
      }}
    />
  )
}
export function Scene({ id, era = false, className = '' }: { id: number; era?: boolean; className?: string }) {
  const future = era && id >= 5,
    cell = future ? id - 5 : id
  const row = Math.floor(cell / 2)
  return (
    <div
      className={'scene ' + (era ? 'epoch ' : '') + (future ? 'future-scene ' : '') + className}
      role="presentation"
      style={{ backgroundPosition: `${(cell % 2) * 100}% ${future ? [0, 49, 100][row] : row * 50}%` }}
    />
  )
}
export function Bar({
  value,
  max = 100,
  color,
  thin = false,
}: {
  value: number
  max?: number
  color?: string
  thin?: boolean
}) {
  return (
    <span className={'bar' + (thin ? ' thin' : '')} style={color ? mark(color) : undefined}>
      <i style={{ width: clamp((value / Math.max(0.1, max)) * 100, 0, 100) + '%' }} />
    </span>
  )
}
export function IconButton({
  icon: I,
  label,
  click,
  active,
  className = '',
  size = 19,
  disabled = false,
}: {
  icon: Icon
  label: string
  click: () => void
  active?: boolean
  size?: number
  className?: string
  disabled?: boolean
}) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={click}
      disabled={disabled}
      className={'icon-btn ' + (active ? 'active ' : '') + className}
    >
      <I size={size} />
    </button>
  )
}
export function Modal({
  title,
  superTitle,
  close,
  children,
  wide = '',
  footer,
  lock = false,
}: {
  title: ReactNode
  superTitle?: ReactNode
  close: () => void
  children: ReactNode
  wide?: string
  footer?: ReactNode
  lock?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null),
    heading = useId()
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector<HTMLElement>('[data-focus]')?.focus()
    return () => el.close()
  }, [])
  return (
    <dialog
      aria-labelledby={heading}
      ref={ref}
      className={'modal ' + wide}
      onCancel={(e) => {
        e.preventDefault()
        if (!lock) close()
      }}
      onClick={(e) => {
        if (e.target === ref.current && !lock) close()
      }}
    >
      <div className="dialog-in">
        <div className="modal-title">
          <div>
            {superTitle && <div className="eyebrow">{superTitle}</div>}
            <h2 id={heading}>{title}</h2>
          </div>
          <TurnClock />
          {!lock && <IconButton icon={X} label="关闭" click={close} />}
        </div>
        <div className="modal-content scroller">{children}</div>
        {footer && <div className="modal-actions">{footer}</div>}
      </div>
    </dialog>
  )
}
export function Tabs<T extends string>({
  items,
  value,
  set,
}: {
  items: [T, string, number?][]
  value: T
  set: (k: T) => void
}) {
  return (
    <div className="tabs">
      {items.map(([key, label, n]) => (
        <button
          key={key}
          className={value === key ? 'on' : ''}
          aria-pressed={key === value}
          onClick={() => set(key)}
        >
          {label}
          {!!n && <span>{n}</span>}
        </button>
      ))}
    </div>
  )
}
export function Field<T extends string | number>({
  label,
  value,
  options,
  set,
  extra,
  disabled = false,
}: {
  label: string
  value: T
  options: [T, string, boolean?][]
  set: (v: T) => void
  extra?: ReactNode
  disabled?: boolean
}) {
  return (
    <label className="field">
      <span>
        {label}
        {extra}
      </span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => {
          const option = options.find((o) => String(o[0]) === e.target.value)
          if (option) set(option[0])
        }}
      >
        {options.map(([val, name, locked]) => (
          <option key={val} value={val} disabled={locked}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Numeric({
  value,
  set,
  min = 0,
  max = 60,
  step = 1,
  label,
}: {
  value: number
  set: (n: number) => void
  min?: number
  max?: number
  step?: number
  label: string
}) {
  return (
    <span className="numeric">
      <button
        aria-label={'减少' + label}
        onClick={() => set(Math.max(min, value - step))}
        disabled={value <= min}
      >
        <Minus size={14} />
      </button>
      <strong>{value}</strong>
      <button
        aria-label={'增加' + label}
        onClick={() => set(Math.min(max, value + step))}
        disabled={value >= max}
      >
        <Plus size={14} />
      </button>
    </span>
  )
}
export function Head({
  name,
  en,
  children,
  icon: I,
}: {
  name: string
  en: string
  children?: ReactNode
  icon?: Icon
}) {
  return (
    <div className="page-head">
      <div className="title-text">
        {I && <I size={26} />}
        <h2>{name}</h2>
        <span className="eyebrow">{en}</span>
      </div>
      {children}
    </div>
  )
}
export function Section({
  title,
  children,
  extra,
}: {
  title: ReactNode
  children: ReactNode
  extra?: ReactNode
}) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h3>{title}</h3>
        {extra}
      </div>
      {children}
    </section>
  )
}
export function Empty({
  title,
  detail,
  icon: I = FlaskConical,
  children,
}: {
  title: string
  detail?: string
  icon?: Icon
  children?: ReactNode
}) {
  return (
    <div className="empty">
      <I size={38} strokeWidth={1.4} />
      <h3>{title}</h3>
      {detail && <p>{detail}</p>}
      {children}
    </div>
  )
}
export function Link({ href, children = '查看来源' }: { href: string; children?: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline source">
      {children}
      <ExternalLink size={13} />
    </a>
  )
}
export function Toggle({
  value,
  set,
  label,
  hint,
}: {
  value: boolean
  set: (v: boolean) => void
  label: string
  hint?: string
}) {
  return (
    <button className="toggle" role="switch" aria-checked={value} onClick={() => set(!value)}>
      <span>
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </span>
      <i />
    </button>
  )
}
export function Trend({
  rows,
  labels,
  compact = false,
  zero = false,
  selected,
  onSelect,
}: {
  selected?: number
  onSelect?: (i: number) => void
  rows: { name: string; values: (number | null)[]; color: string }[]
  labels?: string[]
  compact?: boolean
  zero?: boolean
}) {
  const [hover, setHover] = useState<number | null>(null)
  const n = Math.max(...rows.map((s) => s.values.length), 1),
    i = clamp(hover ?? selected ?? n - 1, 0, n - 1)
  const all = rows.flatMap((s) => s.values).filter((v) => v !== null)
  const lo = zero ? Math.min(0, ...all) : Math.min(...all),
    hi = Math.max(lo + 1, ...all, 1)
  const x = (j: number) => (n === 1 ? 50 : 2 + (j / (n - 1)) * 96),
    y = (v: number) => 93 - ((v - lo) * 86) / (hi - lo)
  function index(el: SVGSVGElement, clientX: number) {
    const rect = el.getBoundingClientRect()
    return clamp(Math.round(((((clientX - rect.left) / rect.width) * 100 - 2) / 96) * (n - 1)), 0, n - 1)
  }
  if (!all.length) return <div className="empty slim">首轮结算后生成趋势</div>
  return (
    <div className={'trend' + (compact ? ' compact' : '')}>
      {!compact && (
        <div className="flow">
          {labels && <strong>{labels[i]}</strong>}
          {rows.map((r, j) => (
            <span key={j} className="inline">
              <i style={{ background: r.color }} />
              {r.name}
              <b>{r.values[i] == null ? '—' : n1(r.values[i])}</b>
            </span>
          ))}
        </div>
      )}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        onPointerMove={(e) => setHover(index(e.currentTarget, e.clientX))}
        onPointerLeave={() => setHover(null)}
        onClick={(e) => onSelect?.(index(e.currentTarget, e.clientX))}
      >
        {[7, 50, 93].map((l) => (
          <path d={`M0 ${l}h100`} key={l} stroke="#ffffff24" strokeDasharray="3 4" />
        ))}
        {!compact && <path d={`M${x(i)} 0v100`} stroke="#ffffff66" />}
        {rows.map((r, j) => (
          <g key={j}>
            <path
              fill="none"
              d={r.values
                .map((v, k) =>
                  v === null
                    ? ''
                    : (r.values[k - 1] == null ? 'M' : 'L') +
                      x(k) +
                      ',' +
                      y(v) +
                      (r.values[k - 1] == null && r.values[k + 1] == null ? 'l.001 0' : '')
                )
                .join(' ')}
              stroke={r.color}
              strokeWidth="2.1"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {r.values[i] != null && (
              <path
                d={`M${x(i)} ${y(r.values[i])}l.001 0`}
                strokeWidth="6"
                strokeLinecap="round"
                stroke={r.color}
              />
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}
