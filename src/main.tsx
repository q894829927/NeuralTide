import { version } from '../package.json'
import { createRoot } from 'react-dom/client'
import { useEffect, useState, useRef, Component, type ReactNode } from 'react'
import {
  ScrollText,
  Star,
  CalendarRange,
  GraduationCap,
  ArrowRight,
  ChevronRight,
  Play,
  Save,
  BookOpen,
  LibraryBig,
  Maximize2,
  Settings,
  Volume2,
  VolumeX,
  Power,
  Plus,
  OctagonAlert,
  Users,
} from 'lucide-react'
import { addLegacy, summarize, type Legacy } from './game/legacy'
import { newMatch } from './game/engine'
import { preview } from './game/plan'
import type { Match, Action, Player, Config } from './game/types'
import { SCENARIOS } from './game/catalog'
import { turnLabel, LAST_REAL, yearOf } from './game/history'
import { play, volume } from './sound'
import { useNetwork } from './network'
import { android } from './android'
import { Setup, OnlineMenu, Lobby } from './ui/setup'
import { Guide, Archive } from './ui/library'
import { Modal, IconButton, Brand, Toggle } from './ui/common'
import {
  checkpoint,
  saves,
  save,
  load,
  DEFAULT_PREFS,
  type Prefs,
  type Save as SaveData,
  type Lesson,
  type Practice,
} from './storage'
import { Session } from './ui/Session'
import { TimeLimit } from './ui/TurnClock'
import { TrainingMenu } from './ui/Training'
import { HandoffPicker } from './ui/Handoff'
import { EpisodePicker } from './ui/Episodes'
import { EPISODES, WINDOW, stars } from './game/episodes'
import '@fontsource-variable/space-grotesk/wght.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import '@fontsource/ibm-plex-mono/latin-700.css'
import '@fontsource/fusion-pixel-12px-proportional-sc/400.css'
import './ui/theme.css'
import './ui/menu.css'
import './ui/game.css'
import './ui/panels.css'
import './ui/mobile.css'
import './ui/trade.css'
import './ui/training.css'
import './ui/decisions.css'
import './ui/recap.css'
const desktop = window.desktop
function fullscreen() {
  if (desktop) return desktop.fullscreen()
  if (android) return android.postMessage('fullscreen')
  if (document.fullscreenElement) void document.exitFullscreen()
  else void document.documentElement.requestFullscreen?.()
}
type Overlay =
  | ''
  | 'training'
  | 'handoff'
  | 'episodes'
  | 'help'
  | 'archive'
  | 'settings'
  | 'multi'
  | 'load'
  | 'save'
  | 'exit'
  | 'quit'
function Title({
  recent,
  begin,
  dispatch,
  settings,
  toggle,
}: {
  recent: SaveData | null
  begin: () => void
  dispatch: (o: Overlay) => void
  settings: Prefs
  toggle: () => void
}) {
  const [scores] = useState(() => load<Record<number, number>>('stars', {}))
  const [practice] = useState(() => load<Practice | null>('practice', null)?.lesson.state)
  const total = EPISODES.reduce((sum, _, i) => sum + (scores[i] ?? 0), 0)
  const g = recent?.game
  const summary = g && [
    turnLabel(g), g.companies[g.handoff?.seat ?? 0].name,
    g.finish ? '已完结' : g.episode ? EPISODES[g.episode.id].title : g.handoff ? '年代开局'
      : g.config.golden ? '黄金时代' : SCENARIOS[g.config.scenario].name,
  ].join(' · ')
  return (
    <main className="title-screen">
      <div className="harbor" />
      <div className="haze" />
      <div className="sparkles" aria-hidden="true">
        {Array.from({ length: 22 }, (_, i) => (
          <i
            key={i}
            style={{
              left: 37 + ((i * 11.7) % 60) + '%',
              top: 43 + ((i * 8.3) % 33) + '%',
              animationDelay: -i * 0.72 + 's',
            }}
          />
        ))}
      </div>
      <div className="title-tools">
        <IconButton
          label={settings.volume ? '静音' : '开启声音'}
          icon={settings.volume ? Volume2 : VolumeX}
          click={toggle}
        />
        <IconButton label="全屏" icon={Maximize2} click={fullscreen} />
        <IconButton label="游戏设置" icon={Settings} click={() => dispatch('settings')} />
        {desktop && <IconButton label="退出游戏" icon={Power} click={() => dispatch('quit')} />}
      </div>
      <div className="title-menu">
        <div className="title-mark" aria-hidden="true">
          <img src="./logo.svg" />
          <i />
          <em>1956</em>
          <i />
          <em>AGI</em>
          <span>AI 产业回合策略</span>
        </div>
        <h1>
          智潮<span>纪元</span>
        </h1>
        <div className="wordmark">NEURAL TIDE</div>
        <nav className="start-buttons" aria-label="主菜单">
          {summary && (
            <button className="main-start primary" aria-label="继续经营" aria-description={summary}
              title={summary} onClick={() => dispatch('load')}>
              <Play size={19} fill="currentColor" />
              <span>继续经营<small>{summary}</small></span>
              <ArrowRight size={21} />
            </button>
          )}
          <button className={summary ? 'new-start' : 'main-start primary'}
            aria-label={summary ? '新建单人对局' : '单人游戏'} onClick={begin}>
            {summary ? <Plus size={21} /> : <Play size={18} fill="currentColor" />}
            <span>新建单人对局{!summary && <small>单人游戏 · 自选公司和对手</small>}</span>
            {summary ? <ChevronRight size={18} /> : <ArrowRight size={21} />}
          </button>
          <div className="mode-grid">
            <button className="learn-start" aria-label="新手指导" onClick={() => dispatch('training')}>
              <span><GraduationCap size={21} /><em className="mode-badge">
                {!practice ? '推荐首玩' : practice === 'complete' ? '已完成' : '继续指导'}
              </em></span>
              <b>新手指导</b>
              <small>6 步发布首款模型</small>
            </button>
            <button aria-label="历史挑战" aria-description={'已收集 ' + total + ' 颗星'}
              onClick={() => dispatch('episodes')}>
              <span><ScrollText size={20} /><em className="mode-stars">
                {total} / {EPISODES.length * 3}<Star size={13} fill="currentColor" />
              </em></span>
              <b>历史挑战</b>
              <small>{EPISODES.length} 场挑战，每场 {WINDOW} 轮</small>
            </button>
            <button aria-label="年代开局" onClick={() => dispatch('handoff')}>
              <span><CalendarRange size={20} /><em>2015–{LAST_REAL}</em></span>
              <b>年代开局</b>
              <small>从次年开始经营</small>
            </button>
            <button aria-label="多人联机" onClick={() => dispatch('multi')}>
              <span><Users size={20} /><em>2–8 人</em></span>
              <b>多人联机</b>
              <small>局域网同步回合对战</small>
            </button>
          </div>
          <div className="title-links">
            <button onClick={() => dispatch('archive')}><LibraryBig size={16} />产业档案</button>
            <button onClick={() => dispatch('help')}><BookOpen size={16} />经营手册</button>
            <small>按 <kbd>?</kbd> 随时查阅</small>
          </div>
        </nav>
      </div>
      <div className="title-foot mono">
        <span>
          <i className="led" /> NEURAL TIDE　/　{version}
        </span>
        <span>海湾科技园　·　起点</span>
      </div>
    </main>
  )
}
function App() {
  const net = useNetwork()
  const [page, setPage] = useState<'title' | 'solo' | 'host' | 'play'>('title')
  const [overlay, setOverlay] = useState<Overlay>(
    new URLSearchParams(location.search).has('room') ? 'multi' : ''
  )
  const [profile, setProfile] = useState<number>(),
    [archiveYear, setArchiveYear] = useState<number>()
  const [prefs, set] = useState(() => ({ ...DEFAULT_PREFS, ...load('settings', {}) }))
  const [slots, setSlots] = useState(saves),
    [replace, ask] = useState(-1)
  const [resume, setResume] = useState<{ slot: number; count: number; reason: string }>()
  const [solo, setSolo] = useState<Match | null>(null),
    [orders, setOrders] = useState<Action[]>([])
  const [lesson, setLesson] = useState<Lesson>()
  const [recap, setRecap] = useState<Legacy>()
  const [episode, selectEpisode] = useState(0)
  const [seasons, collection] = useState(() => load<Legacy[]>('matches', []))
  const [issue, setIssue] = useState(''),
    [notice, flash] = useState('')
  const [instance, remount] = useState(0)
  const online = net.room?.state.game
  const game = online || solo
  const seat = online ? net.room!.me : (solo?.handoff?.seat ?? 0)
  const clock = useRef<number>(0)
  useEffect(() => {
    clearTimeout(clock.current)
    flash('')
  }, [game?.turn, game?.finish])
  useEffect(() => {
    const e = game?.episode
    if (e?.elapsed !== WINDOW) return
    const best = load<Record<number, number>>('stars', {})
    const count = stars(e)
    if ((best[e.id] || 0) < count && !save('stars', { ...best, [e.id]: count }))
      setIssue('挑战记录保存失败，请检查本机存储空间。')
  }, [game?.episode])
  useEffect(() => {
    const entry = game?.finish ? summarize(game, seat, !!online) : undefined
    const updated = addLegacy(seasons, entry)
    if (updated === seasons) return
    collection(updated)
    if (!save('matches', updated)) setIssue('对局记录保存失败，请检查本机存储空间。')
  }, [game?.finish, seat])
  function notify(t: string) {
    flash(t)
    clearTimeout(clock.current)
    clock.current = window.setTimeout(() => flash(''), 2500)
  }
  const settings = (patch: Partial<Prefs>) => set((x) => ({ ...x, ...patch }))
  const toggle = () => {
    settings({ volume: prefs.volume ? 0 : 40 })
  }
  function close() {
    setOverlay('')
    setProfile(undefined)
    setArchiveYear(undefined)
    ask(-1)
    setResume(undefined)
    net.setError('')
  }
  function openArchive(f?: number, y?: number) {
    setProfile(f)
    setArchiveYear(y)
    setOverlay('archive')
  }
  function show(o: Overlay) {
    close()
    setOverlay(o)
    if (o === 'handoff') setRecap(undefined)
    if (o === 'load' || o === 'save') setSlots(saves())
  }
  useEffect(() => {
    document.documentElement.dataset.motion = prefs.motion ? 'yes' : 'no'
    volume(prefs.volume)
    save('settings', prefs)
  }, [prefs])
  useEffect(() => {
    if (net.room) {
      setOverlay('')
      setPage('title')
      setLesson(undefined)
      setSolo(null)
    }
  }, [net.room?.state.code])
  useEffect(() => {
    if (!solo || online) return
    const ok = lesson ? save('practice', { game: solo, orders, lesson }) : checkpoint(solo, orders)
    if (!ok) setIssue('自动保存失败，请检查本机存储空间。')
  }, [solo, orders, online, lesson])
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      if (e.key === 'Escape' && (page === 'solo' || page === 'host')) setPage('title')
      if (e.key === '?' && !(e.target instanceof HTMLInputElement)) show('help')
    }
    document.addEventListener('keydown', fn)
    return () => document.removeEventListener('keydown', fn)
  }, [page])
  function reset() {
    setSolo(null)
    setLesson(undefined)
    setOrders([])
    setRecap(undefined)
    close()
    setSlots(saves())
    setPage('title')
    net.reset()
  }
  function enter(match: Match, plan: Action[] = [], training?: Lesson) {
    setLesson(training)
    setSolo(match)
    setOrders(plan)
    remount((x) => x + 1)
    setPage('play')
    close()
    play('begin')
  }
  function start(config: Config, p: Player, others: Player[]) {
    enter(newMatch(config, [p, ...others]))
  }
  function slotAction(i: number, s: SaveData | null) {
    if (overlay === 'load') {
      if (!s) return
      const previewResult = preview(s.game, s.game.handoff?.seat ?? 0, s.orders)
      if (previewResult.error && resume?.slot !== i) {
        setResume({ slot: i, count: previewResult.rows.length, reason: previewResult.error })
        return
      }
      enter(s.game, previewResult.error ? s.orders.slice(0, previewResult.rows.length) : s.orders)
      return
    }
    if (!game) return
    if (s && replace !== i) {
      ask(i)
      return
    }
    if (checkpoint(game, orders, i)) {
      notify('已保存至存档 ' + i)
      close()
    } else setIssue('存储空间不足，保存失败。')
  }
  const isPlaying = !!online || (page === 'play' && !!solo)
  return (
    <TimeLimit.Provider value={online ? net.deadline : 0}>
      <div
        className="app"
        onClickCapture={(e) => {
          const el = (e.target as HTMLElement).closest('button')
          if (el && !el.disabled && !el.hasAttribute('data-silent')) play('tap')
        }}
      >
        {isPlaying && game ? (
          <Session
            key={online ? net.room!.state.code : instance}
            game={game}
            lesson={online ? undefined : lesson}
            teach={(patch) => setLesson((old) => old && { ...old, ...patch })}
            net={online ? net : undefined}
            myId={seat}
            initial={online ? net.room?.mine || [] : orders}
            savePlan={setOrders}
            update={(g) => {
              setOrders([])
              setLesson((old) => old && { ...old, draft: undefined })
              setSolo(g)
            }}
            menu={() => show('exit')}
            archive={openArchive}
            guide={() => show('help')}
            store={() => show('save')}
            options={() => show('settings')}
            introChallenge={() => {
              const scores = load<Record<number, number>>('stars', {})
              const next = EPISODES.findIndex((e, i) => e.tier === 'intro' && (scores[i] ?? 0) < 3)
              selectEpisode(next < 0 ? EPISODES.findIndex(e => e.tier === 'intro') : next)
              show('episodes')
            }}
            prefs={prefs}
            changePrefs={settings}
            toggle={toggle}
            notify={notify}
          />
        ) : net.room ? (
          <Lobby net={net} />
        ) : page === 'solo' || page === 'host' ? (
          <Setup
            replay={page === 'solo' ? recap : undefined}
            close={() => {
              net.reset()
              setRecap(undefined)
              setPage('title')
            }}
            start={start}
            archives={openArchive}
            online={page === 'host'}
            net={net}
          />
        ) : (
          <Title
            recent={slots.reduce((a, b) => b && (!a || b.at > a.at) ? b : a, null)}
            begin={() => {
              setRecap(undefined)
              setPage('solo')
            }}
            dispatch={show}
            settings={prefs}
            toggle={toggle}
          />
        )}
        {overlay === 'training' && (
          <TrainingMenu close={close} play={({ game, orders, lesson }) => enter(game, orders, lesson)} />
        )}
        {overlay === 'handoff' && <HandoffPicker initial={recap} close={close} play={enter} />}
        {overlay === 'episodes' && (
          <EpisodePicker
            initial={episode}
            play={(g) => {
              selectEpisode(g.episode!.id)
              enter(g)
            }}
            close={close}
          />
        )}
        {overlay === 'multi' && (
          <OnlineMenu
            net={net}
            close={() => {
              close()
              net.reset()
            }}
            host={() => {
              close()
              setPage('host')
            }}
          />
        )}
        {overlay === 'archive' && (
          <Archive
            initial={profile}
            year={archiveYear}
            currentYear={isPlaying && game ? yearOf(game) : undefined}
            close={close}
            records={seasons}
            again={
              !isPlaying && page === 'title'
                ? (entry) => {
                    close()
                    if (entry.handoff) {
                      setRecap(entry)
                      setOverlay('handoff')
                    } else if (entry.episode) {
                      selectEpisode(entry.episode.id)
                      setOverlay('episodes')
                    } else {
                      setRecap(entry)
                      setPage('solo')
                    }
                  }
                : undefined
            }
          />
        )}
        {overlay === 'help' && <Guide close={close} />}
        {overlay === 'settings' && (
          <Modal title="游戏设置" superTitle="OPTIONS" close={close}>
            <div className="stack settings">
              <div className="spread">
                <b className="inline">
                  <Volume2 size={18} />
                  交互音效
                </b>
                <strong>{prefs.volume}%</strong>
              </div>
              <input
                aria-label="音量"
                type="range"
                min={0}
                max={100}
                value={prefs.volume}
                onChange={(e) => settings({ volume: +e.target.value })}
                onPointerUp={() => play('next')}
              />
              <Toggle
                label="动态效果"
                hint="场景灯光、界面过渡与数据动画"
                value={prefs.motion}
                set={(motion) => settings({ motion })}
              />
              <Toggle
                label="开局提示"
                hint="前 3 轮根据当前计划提示经营操作"
                value={prefs.coach}
                set={(coach) => settings({ coach })}
              />
              <Toggle
                label="经营建议"
                hint="根据公司当前情况给出行动指引"
                value={prefs.hints}
                set={(hints) => settings({ hints })}
              />
              <Toggle
                label="默认展开「专家微调」"
                hint="直接调整架构、训练方法、规模、数据与基础模型"
                value={prefs.expertStudio}
                set={(expertStudio) => settings({ expertStudio })}
              />
              <Toggle
                label="回合简报"
                hint="自动展开新品发布和经营结果，也可从菜单回看简报"
                value={prefs.reports}
                set={(reports) => settings({ reports })}
              />
              <Toggle
                label="快速结束回合"
                hint="即使还有行动点也不弹出确认"
                value={prefs.autoEnd}
                set={(autoEnd) => settings({ autoEnd })}
              />
              <button className="subtle" onClick={fullscreen}>
                <Maximize2 size={17} />
                切换全屏 <kbd>F11</kbd>
              </button>
              <small>所有偏好会自动保存到本机。</small>
            </div>
          </Modal>
        )}
        {(overlay === 'load' || overlay === 'save') && (
          <Modal
            title={overlay === 'load' ? '继续经营' : '保存进度'}
            superTitle="LOCAL SAVES"
            close={close}
            wide="medium"
          >
            <div className="stack compact-list">
              {slots.map((s, i) =>
                overlay === 'save' && i === 0 ? null : (
                  <button
                    className="save-slot"
                    key={i}
                    disabled={!s && overlay === 'load'}
                    onClick={() => slotAction(i, s)}
                  >
                    {s ? (
                      <>
                        <Brand f={s.game.companies[s.game.handoff?.seat ?? 0].faction} size={42} />
                        <div>
                          <b>{s.game.companies[s.game.handoff?.seat ?? 0].name}</b>{' '}
                          <em className="pill">{i ? '存档 ' + i : '自动'}</em>
                          <small>
                            {s.game.finish ? '已完结 · ' : ''}
                            {s.game.handoff && '年代开局 · '}
                            {turnLabel(s.game)}　{SCENARIOS[s.game.config.scenario].name}　
                            {new Date(s.at).toLocaleString('zh-CN', {
                              month: 'numeric',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </small>
                          {resume?.slot === i && (
                            <small className="amber">
                              第 {resume.count + 1} 步 · {resume.reason}。
                              {resume.count
                                ? '再次点击可保留前 ' + resume.count + ' 步，从这里继续。'
                                : '再次点击，从本轮开头重新安排计划。'}
                            </small>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <Save size={22} />
                        <div>空存档 {i}</div>
                      </>
                    )}
                    {replace === i ? <b className="amber">再次点击覆盖</b> : <ChevronRight size={18} />}
                  </button>
                )
              )}
            </div>
            <p className="fine">新开单人局或读档会覆盖自动存档。建议先手动存档。</p>
          </Modal>
        )}
        {overlay === 'exit' && (
          <Modal
            title="返回主菜单？"
            close={close}
            footer={
              <>
                <button className="subtle" onClick={close}>
                  继续游戏
                </button>
                <button className="primary" onClick={reset}>
                  返回主菜单
                </button>
              </>
            }
          >
            <p>
              {online
                ? '离开后，已提交的计划仍有效。可从联机菜单重连。离线期间，房主可启用电脑代管。'
                : lesson
                  ? '从主菜单的「新手指导」可继续本局。'
                  : '本局与尚未提交的计划已经自动保存。'}
            </p>
          </Modal>
        )}
        {overlay === 'quit' && (
          <Modal
            title="退出智潮纪元？"
            close={close}
            footer={
              <>
                <button className="subtle" onClick={close}>
                  取消
                </button>
                <button className="primary" onClick={() => desktop?.quit()}>
                  退出游戏
                </button>
              </>
            }
          >
            <p>房主退出后，全员断线。下次启动可在主菜单读档。</p>
          </Modal>
        )}
        {notice && (
          <div className="toast" role="status" key={notice}>
            {notice}
          </div>
        )}
        {issue && (
          <button className="persistent-alert" onClick={() => setIssue('')}>
            <OctagonAlert size={18} />
            {issue}
          </button>
        )}
      </div>
    </TimeLimit.Provider>
  )
}
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <div id="boot">
        <h2>界面发生错误</h2>
        <p>单人游戏可读档，联机对战可重连。</p>
        <button className="primary" onClick={() => location.reload()}>
          回到主菜单
        </button>
      </div>
    ) : (
      this.props.children
    )
  }
}
createRoot(document.getElementById('root')!).render(
  <Boundary>
    <App />
  </Boundary>
)
