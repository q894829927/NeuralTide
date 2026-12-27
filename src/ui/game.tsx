import { createContext, useContext, type ReactNode } from 'react'
import { Zap, ArrowRight } from 'lucide-react'
import type { Match, Action, Plan, Company, Design, Route } from '../game/types'
import type { forecast } from '../game/economy'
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
  | 'goal'
  | 'finance'
  | 'choice'
  | 'congress'
  | 'heritage'
  | 'history'
  | 'report'
  | 'pause'
  | 'standings'
  | 'end'
  | 'result'
  | 'session'
  | 'profile'
  | 'news'
  | 'tips'
  | 'menu'
export type View = { page: Page; tab: string; index?: number }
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
  prefs: Prefs
  changePrefs: (p: Partial<Prefs>) => void
  toggle: () => void
  notify: (t: string) => void
}
export type GameUI = SessionProps & {
  g: Match
  me: Company
  original: Company
  plan: Plan
  orders: Action[]
  fx: ReturnType<typeof forecast>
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
  go: (p: Page, tab?: string, index?: number) => void
  open: (o: Overlay) => void
  end: () => void
  locked: boolean
  draft?: Design
  setDraft: (d: Design | undefined) => void
  setView: (v: View) => void
}
export const GameContext = createContext<GameUI>(null!)
export const useGame = () => useContext(GameContext)
export function Act({
  a,
  children,
  primary = false,
  after,
  small = false,
  cost = true,
  reason = true,
  className = '',
}: {
  a: Action
  children: ReactNode
  primary?: boolean
  after?: () => void
  small?: boolean
  cost?: boolean
  reason?: boolean
  className?: string
}) {
  const { can, submit, g, me } = useGame(),
    error = can(a),
    ap = actionCost(a, g, me)
  return (
    <button
      className={(primary ? 'primary' : small ? 'minor' : 'subtle') + ' act ' + className}
      disabled={!!error}
      title={error || undefined}
      data-silent
      onClick={() => {
        if (submit(a)) after?.()
      }}
    >
      {error && reason ? (
        <span>{error}</span>
      ) : (
        <>
          {children}
          {cost && (
            <span className="ap-cost">
              {ap ? (
                <>
                  <Zap size={13} fill="currentColor" />{ap}
                </>
              ) : (
                '免行动'
              )}
            </span>
          )}
        </>
      )}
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
