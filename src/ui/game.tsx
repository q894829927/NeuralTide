import { createContext, useContext, type PointerEvent, type ReactNode } from 'react'
import { Zap, ArrowRight } from 'lucide-react'
import type { Match, Action, Plan, Company, Design, Route } from '../game/types'
import type { forecast } from '../game/economy'
import type { commercialReview } from './victoryRace'
import { actionCost } from '../game/plan'
import type { Net } from '../network'
import type { Prefs, Lesson } from '../storage'
export type Page =
  'campus' | 'research' | 'model' | 'resources' | 'market' | 'business' | 'industry' | 'victory'
export type Overlay =
  | ''
  | 'debrief'
  | 'inbox'
  | 'relation'
  | 'hire'
  | 'episode'
  | 'episodeRecap'
  | 'goal'
  | 'finance'
  | 'choice'
  | 'congress'
  | 'heritage'
  | 'history'
  | 'report'
  | 'resultRecap'
  | 'pause'
  | 'standings'
  | 'end'
  | 'result'
  | 'session'
  | 'profile'
  | 'news'
  | 'tips'
  | 'menu'
export type View = { page: Page; tab: string; index?: number; quote?: number }
export type SessionProps = {
  lesson?: Lesson
  teach: (patch: Partial<Lesson>) => void
  game: Match
  myId: number
  net?: Net
  initial: Action[]
  savePlan: (q: Action[]) => void
  update: (g: Match) => void
  menu: () => void
  store: () => void
  archive: (f?: number, year?: number) => void
  guide: () => void
  options: () => void
  introChallenge: () => void
  prefs: Prefs
  changePrefs: (p: Partial<Prefs>) => void
  toggle: () => void
  notify: (t: string) => void
}
export type GameUI = SessionProps & {
  g: Match
  previous?: Match
  adviceTurns: Map<string, number>
  me: Company
  invites: { deals: Match['offers']; proposals: NonNullable<Match['relations']>; reserved: Company[] }
  original: Company
  plan: Plan
  orders: Action[]
  fx: ReturnType<typeof forecast>
  lossAlert?: { summary: string; sectors: string }
  commercial: ReturnType<typeof commercialReview>
  submit: (a: Action) => boolean
  can: (a: Action) => string
  undo: (i?: number) => void
  clear: () => void
  watchId?: string
  watch: (tech?: string) => void
  focusPath?: Route
  track: (path?: Route) => void
  inspect: (path?: Route) => void
  view: View
  go: (p: Page, tab?: string, index?: number, quote?: number) => void
  open: (o: Overlay) => void
  end: () => void
  locked: boolean
  draft?: Design
  setDraft: (d: Design | undefined) => void
  setView: (v: View) => void
}
export const GameContext = createContext<GameUI>(null!)
export const useGame = () => useContext(GameContext)
export function ActionCost({ ap }: { ap: number }) {
  if (!ap) return null
  return (
    <span className="ap-cost" role="img" aria-label={ap + ' 点行动'}>
      <Zap size={13} fill="currentColor" />{ap}
    </span>
  )
}
// 保留原生禁用语义。触屏没有悬停，用同一条原因提示。
export function useBlockReason(reason: string) {
  const { notify } = useGame()
  return {
    disabled: !!reason,
    title: reason || undefined,
    'aria-description': reason || undefined,
    onPointerDown: (e: PointerEvent) => {
      if (reason && e.pointerType === 'touch') notify(reason)
    },
  }
}
export function Act({
  a,
  children,
  primary = false,
  after,
  small = false,
  className = '',
}: {
  a: Action
  children: ReactNode
  primary?: boolean
  after?: () => void
  small?: boolean
  className?: string
}) {
  const { can, submit, g, me, plan } = useGame(),
    blocked = useBlockReason(can(a)),
    ap = actionCost(a, g, me, plan.rows)
  return (
    <button
      className={(primary ? 'primary' : small ? 'minor' : 'subtle') + ' act ' + className}
      {...blocked}
      data-silent
      onClick={() => {
        if (submit(a)) after?.()
      }}
    >
      {children}
      <ActionCost ap={ap} />
    </button>
  )
}
export function Jump({
  to,
  tab,
  index,
  children,
  primary = false,
}: {
  to: Page
  tab?: string
  index?: number
  children: ReactNode
  primary?: boolean
}) {
  const { go } = useGame()
  return (
    <button className={primary ? 'primary' : 'link'} onClick={() => go(to, tab, index)}>
      {children}
      <ArrowRight size={16} />
    </button>
  )
}
