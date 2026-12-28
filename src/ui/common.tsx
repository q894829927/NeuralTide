import { TurnClock } from './TurnClock'
import { useRef, useEffect, useId, useLayoutEffect, useState, type ReactNode, type CSSProperties } from 'react'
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
  CircleHelp,
  LockKeyhole,
  Pin,
} from 'lucide-react'
import { FACTIONS, SECTORS, COLORS } from '../game/catalog'
import { clamp, round } from '../game/math'
import type { Company } from '../game/types'
import { TERMS, type TermId } from '../text/terms'
export const sectorIcons = [ScanEye, MessageSquareText, Aperture, BriefcaseBusiness, Code2]
export const statIcons = [Eye, MessageSquareText, BrainCircuit, Cpu, ShieldCheck]
export const mark = (c: string) => ({ '--mark': c }) as CSSProperties
export const n1 = (n: number) => (round(n) + 0).toLocaleString('zh-CN', { maximumFractionDigits: 1 })
export const money = (v: number) => n1(v) + 'M'
export const signed = (v: number) => (v > 0 ? '+' : '') + n1(v)
export type Icon = typeof X
export function useElementSize<T extends Element>() {
  const ref = useRef<T>(null)
  const [size, resize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([{ contentRect: { width, height } }]) => {
      resize({ width, height })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, size] as const
}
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
    <span className="brand" title={FACTIONS[f].name + '\n' + FACTIONS[f].bonus} style={{ ...mark(FACTIONS[f].color), width: size, height: size }}>
      <svg width="72%" viewBox="0 0 32 32" aria-hidden="true">
        <path fill="currentColor" fillRule="evenodd" d={marks[f]} />
      </svg>
    </span>
  )
}
export function BonusList({ text, compact = false }: { text: string; compact?: boolean }) {
  const lines = text.split('\n').filter(Boolean)
  if (lines.length <= 1) return <p>{text}</p>
  return (
    <ul className={'bonus-list' + (compact ? ' compact' : '')}>
      {lines.map((line, i) => (
        <li key={i}>{line}</li>
      ))}
    </ul>
  )
}
export function CompanyLabel({ c, me, size = 30 }: { c: Company; me?: number; size?: number }) {
  return (
    <span className="inline company-label" title={FACTIONS[c.faction].bonus}>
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
  cells,
}: {
  value: number
  max?: number
  color?: string
  thin?: boolean
  cells?: number
}) {
  return (
    <span
      className={'bar' + (thin ? ' thin' : '') + (cells ? ' segmented' : '')}
      style={{ ...(color && mark(color)), '--cells': cells } as CSSProperties}
    >
      <i style={{ width: clamp((value / Math.max(0.1, max)) * 100, 0, 100) + '%' }} />
    </span>
  )
}
/** The browser's top layer keeps nested explanations above scroll panels and native dialogs. */
export function Tooltip({
  title,
  label,
  inline,
  children,
}: {
  title: string
  label?: ReactNode
  inline?: boolean
  children: ReactNode
}) {
  const [state, set] = useState<'closed' | 'peek' | 'locked'>('closed')
  const id = useId(), open = state !== 'closed', locked = state === 'locked'
  const root = useRef<HTMLSpanElement>(null), panel = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    if (!open) return
    const el = panel.current!, anchor = root.current!
    el.showPopover()
    const place = () => {
      const box = anchor.getBoundingClientRect()
      const parent = anchor.closest('.hint-panel')?.getBoundingClientRect()
      // 局内提示锁定后仍要能点到底栏导航。弹窗和菜单使用整个视口。
      const bottom = anchor.closest('.game-body')?.getBoundingClientRect().bottom ?? innerHeight
      const width = el.offsetWidth, height = el.offsetHeight
      // Keep both levels readable. In narrow windows, stack them if space permits.
      let x = box.left, y = box.top
      if (parent && parent.left >= width + 16) x = parent.left - width - 8
      else if (parent && innerWidth - parent.right >= width + 16) x = parent.right + 8
      else {
        const bounds = parent && Math.max(parent.top, bottom - parent.bottom) >= height + 16
          ? parent : box
        const below = bottom - bounds.bottom
        y = below >= height + 16 || below >= bounds.top ? bounds.bottom + 6 : bounds.top - height - 6
      }
      el.style.left = clamp(x, 8, innerWidth - width - 8) + 'px'
      el.style.top = clamp(y, 8, bottom - height - 8) + 'px'
    }
    const dismiss = (event: Event) => {
      if (!anchor.contains(event.target as Node)) set('closed')
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || el.querySelector(':popover-open')) return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (el.contains(document.activeElement)) anchor.querySelector('button')?.focus()
      set('closed')
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(el)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    window.addEventListener('pointerdown', dismiss, true)
    window.addEventListener('focusin', dismiss, true)
    window.addEventListener('keydown', escape, true)
    return () => {
      observer.disconnect()
      el.hidePopover()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('pointerdown', dismiss, true)
      window.removeEventListener('focusin', dismiss, true)
      window.removeEventListener('keydown', escape, true)
    }
  }, [open])
  useEffect(() => {
    if (state !== 'peek') return
    const timer = window.setTimeout(() => set('locked'), 350)
    return () => clearTimeout(timer)
  }, [state])
  return (
    <span
      ref={root}
      className={inline ? 'rule-hint term' : 'rule-hint'}
      onPointerEnter={(event) => {
        if (event.pointerType === 'touch' || open) return
        const pinned = document.querySelector('.hint-panel[data-locked]:popover-open')
        if (!pinned || pinned.contains(event.currentTarget)) set('peek')
      }}
      onPointerLeave={() => { if (!locked) set('closed') }}
    >
      <button
        type="button"
        className="hint-trigger"
        aria-label={title}
        aria-expanded={open}
        aria-pressed={locked}
        aria-describedby={open ? id : undefined}
        onFocus={(e) => { if (!open && e.currentTarget.matches(':focus-visible')) set('peek') }}
        onClick={() => set(locked ? 'closed' : 'locked')}
      >
        {label}{!inline && <CircleHelp size={14} />}
      </button>
      <span ref={panel} popover="manual" className="hint-panel" id={id} role="tooltip" data-locked={locked || undefined}>
        <span className="spread">
          <b>{title}</b>
          {locked && <span className="inline amber"><Pin size={12} />已锁定</span>}
        </span>
        {open && children}
      </span>
    </span>
  )
}
export function Term({ id, label }: { id: TermId; label?: string }) {
  const { zh, tip } = TERMS[id]
  return <Tooltip title={zh} label={label ?? zh} inline>{tip}</Tooltip>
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
  controls,
  close,
  children,
  wide = '',
  footer,
  lock = false,
}: {
  title: ReactNode
  superTitle?: ReactNode
  controls?: ReactNode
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
          {controls}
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
  locked,
  muted,
}: {
  items: [T, string, number?][]
  value: T
  set: (k: T) => void
  locked?: Partial<Record<T, string>>
  muted?: T[]
}) {
  return (
    <div className="tabs">
      {items.map(([key, label, n]) => (
        <button
          key={key}
          className={value === key ? 'on' : locked?.[key] || muted?.includes(key) ? 'quiet' : ''}
          title={locked?.[key]}
          aria-description={locked?.[key]}
          aria-pressed={key === value}
          onClick={() => set(key)}
        >
          {locked?.[key] && <LockKeyhole size={13} aria-hidden />}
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
type TrendProps = {
  rows: { name: string; values: (number | null)[]; color: string; player?: boolean }[]
  labels?: string[]
  compact?: boolean
  zero?: boolean
  selected?: number
  onSelect?: (i: number) => void
}

export function Trend(props: TrendProps) {
  const samples = props.rows.flatMap((s) => s.values).filter((v) => v !== null)
  if (!samples.length) return <div className="empty slim">首轮结算后生成趋势</div>
  return <TrendChart {...props} samples={samples} />
}

// Round the axis outward to readable intervals, including losses and constant series.
function trendScale(samples: number[], zero: boolean, height: number) {
  const min = Math.min(...samples), max = Math.max(...samples)
  const lo = zero ? Math.min(0, min) : min
  const hi = zero ? Math.max(0, max) : max
  const unit = (hi - lo || 1) / Math.max(2, Math.floor(height / 32))
  const magnitude = 10 ** Math.floor(Math.log10(unit))
  const multiple = [1, 2, 2.5, 5].find((n) => n * magnitude >= unit) ?? 10
  const step = Math.max(0.1, multiple * magnitude)
  const start = Math.floor(lo / step), end = Math.max(start + 1, Math.ceil(hi / step))
  return Array.from({ length: end - start + 1 }, (_, i) => round((start + i) * step))
}

function TrendChart({ rows, samples, labels, compact, zero = false, selected, onSelect }:
  TrendProps & { samples: number[] }) {
  const [ref, { width, height }] = useElementSize<SVGSVGElement>()
  const [hover, setHover] = useState<number>()
  const [highlight, focus] = useState<number>()
  const tooltip = useRef<HTMLDivElement>(null)
  const id = useId()
  const n = Math.max(...rows.map((s) => s.values.length))
  const i = clamp(hover ?? selected ?? n - 1, 0, n - 1)
  const label = (k: number) => labels?.[k] ?? '第 ' + (k + 1) + ' 轮'
  const value = (r: TrendProps['rows'][number]) => r.values[i] == null ? '—' : n1(r.values[i])
  const top = compact ? 4 : 10
  const bottom = Math.max(top + 1, height - (compact ? 4 : 24))
  const ticks = trendScale(samples, zero, bottom - top)
  const lo = ticks[0], hi = ticks[ticks.length - 1]
  const left = compact ? 5 : 14 + 8 * Math.max(...ticks.map((v) => n1(v).length))
  const span = Math.max(1, width - left - 8)
  const x = (k: number) => left + span * (n === 1 ? 0.5 : k / (n - 1))
  const y = (v: number) => bottom - ((v - lo) / (hi - lo)) * (bottom - top)
  // Keep the first and last periods, even when half-year labels are longer than annual ones.
  const period = (k: number) => label(k).replace(' 年上半年', ' 上').replace(' 年下半年', ' 下')
  const step = Math.max(1, Math.ceil(76 * (n - 1) / span))
  const times = [0]
  for (let k = step; k < n - 1 && x(n - 1) - x(k) >= 86; k += step) times.push(k)
  if (n > 1) times.push(n - 1)
  function index(clientX: number) {
    return clamp(Math.round((clientX - ref.current!.getBoundingClientRect().left - left) / span * (n - 1)), 0, n - 1)
  }
  const cross = x(i)
  useLayoutEffect(() => {
    const box = tooltip.current
    if (!box) return
    box.showPopover()
    const place = () => {
      const plot = ref.current!.getBoundingClientRect()
      const px = plot.left + cross
      const right = px - plot.left < plot.width / 2
      const side = right ? px + 12 : px - box.offsetWidth - 12
      const cramped = plot.width < box.offsetWidth * 2.5 || plot.height < box.offsetHeight
      const above = plot.top - box.offsetHeight - 8
      const py = !cramped ? plot.top + (plot.height - box.offsetHeight) / 2
        : above >= 8 ? above : plot.bottom + 8
      // Even a tall legend should stay in its chart column, clear of the price editor.
      const preferred = cramped ? px - box.offsetWidth / 2 : side
      const left = plot.width >= box.offsetWidth ? clamp(preferred, plot.left, plot.right - box.offsetWidth) : preferred
      box.style.left = clamp(left, 8, innerWidth - box.offsetWidth - 8) + 'px'
      box.style.top = clamp(py, 8, innerHeight - box.offsetHeight - 8) + 'px'
    }
    place()
    window.addEventListener('scroll', place, true)
    return () => window.removeEventListener('scroll', place, true)
  }, [hover, cross, width, height])
  return (
    <div className={'trend' + (compact ? ' compact' : '')}>
      {!compact && (
        <div className="flow">
          <strong>{label(i)}</strong>
          {rows.map((r, j) => (
            <span key={j} className={highlight != null && highlight !== j ? 'dim' : ''}>
              <button className="inline" aria-pressed={highlight === j}
                onPointerEnter={(e) => { if (e.pointerType !== 'touch') focus(j) }}
                onPointerLeave={() => focus(undefined)}
                onFocus={() => focus(j)} onBlur={() => focus(undefined)}
                onClick={() => focus(j)}>
                <i style={{ background: r.color }} />{r.name}<b>{value(r)}</b>
              </button>
            </span>
          ))}
        </div>
      )}
      <svg ref={ref} viewBox={width ? '0 0 ' + width + ' ' + height : undefined}
        role="slider" aria-label="查看各期走势" tabIndex={0} aria-valuemin={1} aria-valuemax={n}
        aria-valuenow={i + 1} aria-valuetext={label(i) + '，' + rows.map((r) => r.name + ' ' + value(r)).join('，')}
        onPointerMove={(e) => setHover(index(e.clientX))}
        onPointerLeave={() => setHover(undefined)}
        onClick={(e) => { const k = index(e.clientX); setHover(k); onSelect?.(k) }}
        onBlur={() => setHover(undefined)}
        onKeyDown={(e) => {
          const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: n - 1 }[e.key]
          if (next === undefined && (e.key !== 'Escape' || hover === undefined)) return
          e.preventDefault()
          e.stopPropagation()
          if (next === undefined) setHover(undefined)
          else {
            const k = clamp(next, 0, n - 1)
            setHover(k)
            onSelect?.(k)
          }
        }}>
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor={rows.find((r) => r.player)?.color} stopOpacity=".28" />
            <stop offset="1" stopColor={rows.find((r) => r.player)?.color} stopOpacity=".02" />
          </linearGradient>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <path d={'M' + left + ' ' + y(v) + 'h' + span} stroke={v === 0 ? '#547682' : '#9abcd039'}
              strokeDasharray={v === 0 ? undefined : '3 4'} />
            {!compact && <text textAnchor="end" x={left - 8} y={y(v) + 4}>{n1(v)}</text>}
          </g>
        ))}
        {!compact && times.map((k) => (
          <text key={k} x={x(k)} y={height - 4} textAnchor={n === 1 ? 'middle' : k === 0 ? 'start' : k === n - 1 ? 'end' : 'middle'}>
            {period(k)}
          </text>
        ))}
        {rows.map((r, j) => {
          const lit = highlight === j || (highlight == null && r.player)
          let line = '', area = '', start = 0
          const base = y(clamp(0, lo, hi))
          const dots = r.values.map((v, k) => {
            if (v == null) return null
            const first = r.values[k - 1] == null, last = r.values[k + 1] == null
            const point = x(k) + ',' + y(v)
            if (first) start = k
            line += (first ? 'M' : 'L') + point
            if (r.player) {
              area += (first ? 'M' : 'L') + point
              if (last) area += 'V' + base + 'H' + x(start) + 'Z'
            }
            if (!first && !last && k !== i && span / n < 14) return null
            return <circle key={k} cx={x(k)} cy={y(v)} r={k === i ? 4 : lit ? 3 : 2.4}
              fill={r.color} stroke="var(--ink)" strokeWidth="1.2" />
          })
          return (
            <g key={j} className={'trend-series' + (highlight != null && !lit ? ' dim' : '')}>
              {area && <path d={area} fill={'url(#' + id + ')'} />}
              <path d={line} fill="none" stroke={r.color} strokeWidth={lit ? 3 : 1.7} strokeLinejoin="round" />
              {dots}
            </g>
          )
        })}
        {(hover != null || selected != null) && (
          <path className="trend-cross" d={'M' + cross + ' ' + top + 'V' + bottom} stroke="#d8f6ff" strokeDasharray="3 3" />
        )}
      </svg>
      {hover != null && (
        <div ref={tooltip} className="trend-tooltip" popover="manual" aria-hidden="true">
          <strong>{label(i)}</strong>
          {rows.map((r, j) => (
            <div key={j}><i style={{ background: r.color }} />{r.name}<b>{value(r)}</b></div>
          ))}
        </div>
      )}
    </div>
  )
}
