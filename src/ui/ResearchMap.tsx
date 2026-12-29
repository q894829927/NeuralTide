import { useLayoutEffect, useRef, useState } from 'react'
import { BRIDGES, slotId, TECH } from '../game/research'
import type { Tech } from '../game/types'

// Dependencies use slot IDs. Some matches substitute another technology in a slot.
export function focusRoute(techs: Tech[], targets: string[]) {
  const slots = new Map(techs.map((t) => [slotId(t.id), t]))
  const active = new Set<string>()
  function visit(slot: string) {
    if (active.has(slot)) return
    active.add(slot)
    slots.get(slot)?.requires.forEach(visit)
  }
  for (const slot of targets) {
    visit(slot)
    BRIDGES[slot]?.forEach(visit)
  }
  return active
}

type NodeBox = { tech: Tech; left: number; top: number; right: number; bottom: number }
export function ResearchMap({ scope, branch, active, targets, crossCost }: {
  crossCost: string
  scope: string
  branch: number
  active: Set<string>
  targets: string[]
}) {
  const svg = useRef<SVGSVGElement>(null)
  const [boxes, set] = useState(new Map<string, NodeBox>())
  useLayoutEffect(() => {
    const grid = svg.current!.parentElement!
    const measure = () => {
      const next = new Map<string, NodeBox>()
      for (const el of grid.querySelectorAll<HTMLElement>('[data-tech]')) {
        if (!el.offsetWidth) continue
        const tech = TECH[el.dataset.tech!]
        const { offsetLeft: left, offsetTop: top, offsetWidth, offsetHeight } = el
        next.set(slotId(tech.id), { tech, left, top, right: left + offsetWidth, bottom: top + offsetHeight })
      }
      set(next)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(grid)
    return () => observer.disconnect()
  }, [scope, branch])
  const edges = []
  for (const [to, b] of boxes) {
    const focused = targets.includes(to)
    const bridge = focused ? BRIDGES[to] ?? [] : []
    for (const from of new Set([...b.tech.requires, ...bridge])) {
      const a = boxes.get(from)
      if (!a) continue
      const cross = bridge.includes(from) && !b.tech.requires.includes(from)
      const lit = cross || (active.has(to) && active.has(from))
      const adjacent = a.tech.branch === b.tech.branch && a.tech.level + 1 === b.tech.level
      if (!adjacent && !lit) continue
      const vertical = b.left === a.left
      if (vertical && !adjacent) continue
      const x1 = vertical ? a.left + 22 : a.right
      const x2 = vertical ? x1 : b.left
      const y1 = vertical ? a.bottom : (a.top + a.bottom) / 2
      const y2 = vertical ? b.top : (b.top + b.bottom) / 2
      const mid = (x1 + x2) / 2
      const sameRow = a.tech.branch === b.tech.branch
      // Use the measured gutters, including the wider Transformer column. Keep the
      // surcharge on a row boundary so its text never covers a node's name.
      const next = boxes.get(a.tech.branch + '.' + (a.tech.level + 1))
      const prev = boxes.get(b.tech.branch + '.' + (b.tech.level - 1))
      const leave = (x1 + (next?.left ?? x2)) / 2
      const enter = (x2 + (prev?.right ?? x1)) / 2
      const row = sameRow ? Math.min(3, a.tech.branch) : Math.floor((a.tech.branch + b.tech.branch - 1) / 2)
      const above = boxes.get(row + '.' + a.tech.level)
      const below = boxes.get((row + 1) + '.' + a.tech.level)
      const center = above && below ? (above.bottom + below.top) / 2 : (y1 + y2) / 2
      // A prerequisite and its shortcut may traverse the very same gutter.
      const space = above && below ? below.top - above.bottom : 0
      const yMid = center + (cross ? 1 : -1) * Math.min(3, space / 4)
      const r = Math.min(8, Math.max(0, (enter - leave) / 2), space / 2)
      const line = adjacent || enter <= leave
        ? `M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`
        : `M${x1} ${y1} Q${leave} ${y1} ${leave} ${(y1 + yMid) / 2}
           Q${leave} ${yMid} ${leave + r} ${yMid} H${enter - r}
           Q${enter} ${yMid} ${enter} ${(y2 + yMid) / 2} Q${enter} ${y2} ${x2} ${y2}`
      edges.push(
        <g key={from + ':' + to} className={cross ? 'bridge' : lit ? 'direct' : 'link-muted'}>
          <path d={line} />
          {cross && !sameRow && (
            <>
              <circle cx={x1} cy={y1} r="3" />
              <circle cx={x2} cy={y2} r="3" />
              <g className="bridge-cost" transform={`translate(${mid} ${center})`}>
                <rect x="-20" y="-7" width="40" height="14" rx="2" />
                <text textAnchor="middle" y="4">{crossCost}</text>
              </g>
            </>
          )}
        </g>
      )
    }
  }
  return <svg ref={svg} className="research-map" width="100%" height="100%" aria-hidden="true">{edges}</svg>
}
