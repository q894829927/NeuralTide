import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Check,
  ChevronRight,
  FlaskConical,
  Boxes,
  ChartNoAxesCombined,
  Flag,
  Pause,
  RotateCcw,
  Wallet,
} from 'lucide-react'
import { FACTIONS, ROUTES, ROUTE_KEYS, STANDARD, SECTORS } from '../game/catalog'
import type { Route } from '../game/types'
import { TECH, techInfo } from '../game/research'
import { newMatch } from '../game/engine'
import { buildModel } from '../game/economy'
import { recommendedSector } from '../game/advisor'
import { contribution } from '../game/brief'
import { METRIC } from '../game/plan'
import { DECISIONS } from '../game/world'
import { turnLabel } from '../game/history'
import { load, type Lesson, type Practice } from '../storage'
import { useGame, type GameUI } from './game'
import { Brand, Modal, money, signed, n1, Face, mark, Tabs } from './common'

// 只固定开局，所有操作都通过本局的计划与结算。
export function TrainingMenu({ close, play }: { close: () => void; play: (data: Practice) => void }) {
  const [last] = useState(() => load<Practice | null>('practice', null))
  const [restart, ask] = useState(false)
  const start = () =>
    play({
      game: newMatch(
        { ...STANDARD, seed: 'WAVE', difficulty: 'easy' },
        [0, 1, 2, 3].map((faction, i) => ({ name: FACTIONS[faction].name, faction, bot: i > 0 }))
      ),
      orders: [],
      lesson: { state: 'active' },
    })
  const current = last?.game.companies[0]
  const done = last?.lesson.state === 'complete' || last?.game.finish
  return (
    <Modal
      title="新手指导"
      close={close}
      superTitle="2012　/　海湾科技园"
      wide="medium training-menu"
      footer={
        restart ? (
          <>
            <button className="subtle" onClick={() => ask(false)}>
              保留进度
            </button>
            <button className="primary push" onClick={start}>
              确认重开
            </button>
          </>
        ) : (
          <>
            {last && (
              <button className="link" onClick={() => ask(true)}>
                <RotateCcw size={15} />
                重新开始
              </button>
            )}
            <button
              data-focus
              className="primary push"
              onClick={
                last
                  ? () => play({ ...last, lesson: { ...last.lesson, state: done ? 'complete' : 'active' } })
                  : start
              }
            >
              {last ? (last.game.finish ? '查看结局' : done ? '继续经营' : '继续指导') : '开始指导'}{' '}
              <ArrowRight size={17} />
            </button>
          </>
        )
      }
    >
      <div className="lesson-intro">
        <div className="practice-scene">
          <div>
            <Brand f={0} size={42} />
            <div>
              <h3>OpenAI</h3>
              <span>新锐难度　·　4 家公司</span>
            </div>
          </div>
        </div>
        {restart ? (
          <p className="note">重开将替换「新手指导」里的这局进度。</p>
        ) : last && current ? (
          <div className="spread note">
            <div>
              <b>
                {turnLabel(last.game)}　·　{done ? '指导结束' : '上次进度'}
              </b>
              <p>
                {current.models.length} 款在售　·　{last.orders.length} 项计划
              </p>
            </div>
            <h3 className="mint">{money(current.cash)}</h3>
          </div>
        ) : (
          <h3>发布首款模型，争取客户，让收入覆盖服务成本。</h3>
        )}
        {!restart && (
          <div className="practice-outline">
            {(
              [
                [FlaskConical, '选 1 项技术', '了解 5 个领域的客户需求'],
                [Boxes, '发布首款模型', '按客户需求安排训练预算'],
                [Wallet, '看懂收支', '安排资金，完成本轮结算'],
                [ChartNoAxesCombined, '和对手争客户', '比较不同报价下的收入'],
                [Flag, '定下胜利目标', '挑选一条发展路线'],
              ] as const
            ).map(([Icon, title, hint]) => (
              <div key={title}>
                <Icon size={17} />
                <b>{title}</b>
                <small>{hint}</small>
              </div>
            ))}
          </div>
        )}
        <small>指导进度会单独自动保存。完成指导后，你可以继续经营这家公司。</small>
      </div>
    </Modal>
  )
}

type Instruction = {
  step: number
  title: string
  text: string
  label: string
  next: () => void
  target?: string
}
const locate = (selector: string) => {
  const node = selector
    .split(',')
    .map((s) => document.querySelector<HTMLElement>('.game-shell ' + s.trim()))
    .find((n) => n)
  node?.scrollIntoView({ block: 'center', inline: 'nearest' })
  node?.focus({ preventScroll: true })
}
function instruction(ctx: GameUI, lesson: Lesson): Instruction {
  const { g, me, original, view, orders, fx, plan, go, open, draft, can, end, inspect, focusPath } = ctx
  const { page, tab } = view
  const sector = recommendedSector(g, me, me.techs.length ? TECH[me.techs[0]].branch : undefined)
  const toWorkshop = () => (draft ? go('model', 'editor') : go('model', 'editor', sector))
  const launch = me.models[0]
  const live = me.models.find((m) => original.sales.some((x) => x.id === m.id))
  const model = live || launch
  const endStep = (step: number, text: string): Instruction => ({
    step,
    title: '结算本轮',
    text,
    label: '结束回合',
    next: end,
    target: '.end-turn',
  })
  const funds = (step: number, text: string): Instruction => ({
    step,
    title: '看懂收支',
    text,
    label: '查看资金',
    next: () => open('finance'),
    target: '.metric-0',
  })
  if (!model && !plan.ap)
    return endStep(me.techs.length ? 2 : 1, '行动已用完。可以撤销一项，也可以结束回合，下轮继续。')
  if (!me.techs.length && plan.ap) {
    const available = g.available.some((k) => !techInfo(g, me, TECH[k], fx.research).reason)
    if (!available)
      return endStep(1, '科研不足。结算后会获得 ' + fx.lab + ' 点科研，也可以在「科研设施」做实验。')
    if (page === 'research' && (!tab || tab === 'tree'))
      return {
        step: 1,
        title: '研究起步技术',
        text: '选 1 项技术，看看它适合哪类客户。点「研究技术」后，本轮训练就能用。',
        label: '定位研究按钮',
        next: () =>
          locate(
            '.tech-actions .act.primary:enabled, .tech-row.picked-branch .tech-node.chosen.ready, .tech-row.picked-branch .tech-node.ready, .tree-switch button:first-child'
          ),
        target: '.tech-actions .act.primary:enabled',
      }
    return {
      step: 1,
      title: '研究起步技术',
      text: '每轮有 3 点行动。先去研究院选一项基础技术，查看需要多少科研，再花 1 点行动研究。',
      label: '前往研究院',
      next: () => go('research'),
      target: page === 'campus' ? '.landmark.point-0' : '.dock [data-page="research"]',
    }
  }
  if (!model) {
    if (me.cash < 6) return funds(2, '训练预算紧张。可以先承接技术咨询，补充 ' + METRIC.consult + 'M。')
    if (page !== 'model' || tab === 'library' || tab === 'versions')
      return {
        step: 2,
        title: '设计首款模型',
        text: draft
          ? '设计稿还在工坊。回去核对报价和训练成本，再把模型加入计划。'
          : (me.techs.length ? '「' + TECH[me.techs[0]].name + '」已生效。' : '') +
            '试试「' +
            SECTORS[sector].name +
            '」，也可以挑别的领域。',
        label: '去模型工坊',
        next: toWorkshop,
        target: '.dock [data-page="model"]',
      }
    const expert = tab === 'custom'
    const recipe = expert ? '.pick-recipe' : '.quick-plan:first-of-type'
    if (!draft)
      return {
        step: 2,
        title: '查看发布预演',
        text: '看看训练成本和预计份额。可以直接发布，也可以换一套方案。',
        label: '定位发布按钮',
        next: () => locate('.launch:enabled, ' + recipe),
        target: '.launch',
      }
    const built = buildModel(g, me, draft, plan.used, fx)
    const error = can({ kind: 'launch', design: { ...draft, name: draft.name.trim() } })
    if (error) {
      const fix = Math.max(0, 8 - draft.data.reduce((n, v) => n + v, 0))
      const target = fix
        ? expert ? '.mix-grid button:enabled' : '.mode-switch'
        : !draft.name.trim()
          ? 'input[aria-label="模型名称"]'
          : recipe
      return {
        step: 2,
        title: '调整训练计划',
        text:
          error +
          '。' +
          (fix
            ? (expert ? '' : '打开「专家微调」，') + '分配剩下的 ' + fix + ' 份数据。'
            : !draft.name.trim()
              ? '给模型取个名字。'
              : '可以重选方案，或撤销占用预算的行动。'),
        label: '查看设计',
        next: () => locate(target + ', .mode-switch'),
        target,
      }
    }
    return {
      step: 2,
      title: '训练并发布',
      text:
        '需要 ' +
        built.compute +
        ' 点算力和 ' +
        money(built.cost) +
        '。点「训练并发布」加入计划。',
      label: '定位发布按钮',
      next: () => locate('.launch'),
      target: '.launch',
    }
  }
  if (!live) {
    if (lesson.reviewed !== model.id && !orders.some((o) => o.kind === 'finance' || o.kind === 'consult'))
      return funds(
        3,
        '训练成本已经扣除。预计期末有 ' +
          money(me.cash + fx.profit) +
          '。' +
          (plan.ap ? '打开资金页，试试花 1 点行动承接技术咨询。' : '打开资金页，核对本轮营业利润。')
      )
    if (g.env.decision >= 0 && !orders.some((o) => o.kind === 'choice'))
      return {
        step: 4,
        title: '董事会来信',
        text: DECISIONS[g.env.decision].title,
        label: '查看决策',
        next: () => open('choice'),
        target: '.world-strip .news',
      }
    return endStep(
      4,
      (plan.ap ? '还剩 ' + plan.ap + ' 点行动。' : '行动点已用完。') +
        '结算后，看看新品的收入能否覆盖服务成本。还可以在简报里试试其他报价。'
    )
  }
  const sales = original.sales.find((x) => x.id === live.id)!
  const price = orders.find((o) => o.kind === 'price' && o.sector === live.sector)
  if (!price && lesson.keptPrice !== live.id) {
    const here =
      page === 'market' && (!tab || tab === 'sales') && (view.index ?? me.models[0]?.sector) === live.sector
    if (here && view.quote !== undefined) {
      const keep = view.quote === live.price
      const target = keep ? '.keep-price' : '.price-editor > .primary'
      return {
        step: 5,
        title: '确认本轮报价',
        text: keep ? '已恢复原价。可以沿用原价，也可以继续试算。'
          : '当前试算 ¥' + view.quote + '。看看份额和产品贡献，再决定调价或沿用原价。',
        label: keep ? '定位原价按钮' : '定位调价按钮',
        next: () => locate(target),
        target,
      }
    }
    const target = here ? '.price-editor input[type="range"]' : '.dock [data-page="market"]'
    return {
      step: 5,
      title: '试试新的报价',
      text: here
        ? '拖动滑块试算，比较预计份额和产品贡献。'
        : SECTORS[live.sector].name +
          '上轮拿到 ' +
          sales.share +
          '% 份额，收入 ' +
          money(sales.revenue) +
          '。去市场看看怎样定价。',
      label: here ? '定位报价' : '查看市场',
      next: here ? () => locate(target) : () => go('market', 'sales', live.sector),
      target,
    }
  }
  if (!focusPath)
    return {
      step: 6,
      title: '选择胜利目标',
      text: '技术、商业、生态、治理这 4 条路线都能获胜。先选一条追踪，之后可以随时切换。',
      label: '选择路线',
      next: () => inspect(),
      target: '.dock [data-page="victory"]',
    }
  return {
    step: 6,
    title: '目标已选定',
    text: '你正在追踪' + ROUTES[focusPath].name + '胜利。回顾首款模型的表现，再安排下一笔预算。',
    label: '查看成果',
    next: () => open('debrief'),
  }
}
export function LessonCard({ lesson }: { lesson: Lesson }) {
  const ctx = useGame()
  const item = instruction(ctx, lesson)
  const { target } = item
  useEffect(() => {
    if (!target) return
    const el = document.querySelector<HTMLElement>('.game-shell ' + target)
    if (!el) return
    el.classList.add('lesson-target')
    return () => el.classList.remove('lesson-target')
  }, [target, ctx.view, ctx.orders])
  return (
    <aside className="lesson-card" data-step={item.step} aria-label="新手指导">
      <div className="lesson-label">
        <Face id={0} size={30} />
        <span>新手指导　{item.step} / 6</span>
        <button
          aria-label="暂停指导"
          title="暂停指导"
          onClick={() => {
            ctx.teach({ state: 'paused' })
            ctx.notify('指导已暂停，可从菜单继续')
          }}
        >
          <Pause size={15} />
        </button>
      </div>
      <div className="lesson-text" aria-live="polite">
        <h3>{item.title}</h3>
        <p>{item.text}</p>
      </div>
      <button className="lesson-next" onClick={item.next}>
        {item.label}
        <ArrowRight size={16} />
      </button>
    </aside>
  )
}

const followUp = {
  tech: '在研究院追踪 1 项技术，根据尚未达标的指标设计下一款模型。',
  market: '去商务会馆看招标要求，再为客户准备下一款模型。',
  eco: '开放 1 款模型的权重，再去商务会馆举办开发者日。',
  civic: '在交易市场为一款产品申请可靠性认证，提高投标评分。',
}
export function LessonGoal({ initial, close }: { initial: Route; close: () => void }) {
  const { track } = useGame()
  const [key, select] = useState(initial)
  const route = ROUTES[key]
  return (
    <Modal title="选择胜利目标" close={close} wide="medium"
      footer={<button className="primary push" onClick={() => { track(key); close() }}>
        <Flag size={15} />追踪{route.name}胜利
      </button>}>
      <div className="stack goal-details" style={mark(route.color)}>
        <Tabs items={ROUTE_KEYS.map(k => [k, ROUTES[k].name + '胜利'])} value={key} set={select} />
        <h3 className="color">{route.project}</h3>
        <p>{route.desc}</p>
        <div className="note"><b className="mint">下一步</b><p>{followUp[key]}</p></div>
      </div>
    </Modal>
  )
}
export function LessonResult({ close }: { close: () => void }) {
  const { g, me, original, focusPath, teach, notify, inspect, fx, introChallenge, changePrefs } = useGame()
  const key = focusPath!
  const route = ROUTES[key]
  const m = me.models.find((m) => original.sales.some((x) => x.id === m.id))!
  const s = original.sales.find((x) => x.id === m.id)!
  const next = fx.sales.find((x) => x.id === m.id)!
  const was = original.models.find((x) => x.id === m.id)!
  const r = g.reports[me.id]
  const finish = () => {
    teach({ state: 'complete', challenge: { turn: g.turn, sector: s.sector, share: s.share } })
    changePrefs({ coach: false })
    close()
    notify('新手指导完成　·　' + route.name + '胜利已追踪')
  }
  return (
    <Modal
      title="你的第一批客户"
      superTitle="新手指导　/　经营回顾"
      close={close}
      wide="medium training-result"
      footer={
        <>
          <button className="link" onClick={() => inspect(key)}>
            更换目标
            <ChevronRight size={15} />
          </button>
          <button className="subtle push" onClick={() => { finish(); introChallenge() }}>
            挑战 6 轮入门局
          </button>
          <button className="primary" onClick={finish} data-focus>
            <Check size={16} />
            继续经营
          </button>
        </>
      }
    >
      <div className="stack">
        <div className="spread">
          <h3>{m.name}</h3>
          <span className="pill">{SECTORS[m.sector].name}</span>
        </div>
        <div className="practice-results">
          <div>
            <small>上轮用户</small>
            <b>{n1(s.units)} 万</b>
          </div>
          <div>
            <small>领域份额</small>
            <b>{s.share}%</b>
          </div>
          <div>
            <small>扣除服务成本后</small>
            <b className={contribution(s) < 0 ? 'danger' : ''}>{signed(contribution(s))}M</b>
          </div>
        </div>
        <p>
          {contribution(s) >= 0 ? '产品收入已覆盖服务成本。' : '产品收入还不足以覆盖服务成本。'}
          上轮营业利润 {signed(r.profit)}M，资金净变化 {signed(r.delta)}M。
        </p>
        <div className="note">
          <b className="mint">下一轮练习 · 守住{SECTORS[s.sector].name}市场</b>
          <p>试着保住 {s.share}% 的份额，同时让产品贡献为正。{m.price === was.price
            ? '沿用 ¥' + m.price
            : '从 ¥' + was.price + ' 调至 ¥' + m.price}，预计份额 {next.share}%，贡献 {signed(contribution(next))}M。结算后看结果。</p>
        </div>
        <section className="panel stack tight" style={mark(route.color)}>
          <div className="spread">
            <b className="inline color">
              <Flag size={16} />
              {route.name}胜利
            </b>
          </div>
          <p>{followUp[key]}</p>
        </section>
      </div>
    </Modal>
  )
}
