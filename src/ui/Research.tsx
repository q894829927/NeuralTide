import { useState, useLayoutEffect } from 'react'
import {
  FlaskConical,
  Check,
  Lock,
  Lightbulb,
  ArrowRight,
  Sparkles,
  Layers,
  Beaker,
  ListChecks,
  ChevronRight,
  Zap,
  CircleDashed,
  Bookmark,
  X,
  Star,
  Focus,
} from 'lucide-react'
import { Act, Jump, useGame, type Page } from './game'
import { ResearchMap, focusRoute } from './ResearchMap'
import { Head, Section, mark, Tooltip, statIcons, Bar, money, Scene, Tabs, Modal, n1, Link } from './common'
import {
  TECH,
  techInfo,
  BOOST,
  slotId,
  PAPERS,
  paperInfo,
  researchRecords,
  FIELD_QUALITY,
  type Metric,
} from '../game/research'
import { STATS, COLORS, BRANCHES, SECTORS } from '../game/catalog'
import { recommendedSector } from '../game/advisor'
import { READINGS } from '../game/researchNotes'
import { TRIALS } from '../game/future'
import { METRIC, preview, queue } from '../game/plan'
import type { Design, Tech } from '../game/types'
import { turnLabel, AGI_STAGE } from '../game/history'
import { era } from '../game/industry'
import { FrontierGate, frontierUnlock } from './Frontier'
import { studyPaths } from '../game/studyPaths'

const LEVELS = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ']
const steps: Record<Metric, [string, Page, string?, number?]> = {
  vision: ['训练视觉模型，多分配图像数据。', 'model', 'editor', 0],
  language: ['提高文本比例，用语言架构训练新版本。', 'model', 'editor', 1],
  logic: ['增加逻辑数据，训练推理能力更强的模型。', 'model', 'editor', 4],
  efficiency: ['选择精简的规模，试试高效率的架构。', 'model', 'editor', 0],
  trust: ['增加审校数据，提高新版本的可靠性。', 'model', 'editor', 3],
  quality: ['按目标领域的能力权重设计模型，提升通用评测。', 'model', 'editor'],
  lab: ['扩建研究所，提高每轮的科研产出。', 'research', 'lab'],
  cluster: ['扩建自有集群，增加每轮可用算力。', 'resources', 'compute'],
  models: ['发布新模型，已有产品换代也计入。', 'model', 'editor'],
  compute: ['累计各代模型的训练算力，补租的部分也计入。', 'model', 'editor'],
  architectures: ['用不同的模型架构完成训练。', 'model', 'editor'],
  fields: ['将模型发布到尚未进入过的领域。', 'model', 'editor'],
  strongFields: [
    '在多个领域发布评测得分达到 ' + FIELD_QUALITY + ' 分的产品，每个领域只计一次。',
    'model',
    'editor',
  ],
  experts: ['竞聘专家，签约后计入在职人数。', 'resources', 'team'],
  review: ['训练模型时多分配审校数据，历代用量可以累加。', 'model', 'editor', 3],
  open: ['发布开源模型，或开放已有版本的权重。', 'model', 'versions'],
  techs: ['研究其他分支的技术，拓宽团队的知识面。', 'research', 'tree'],
  audits: ['为在售产品申请可靠性认证。', 'market', 'portfolio'],
  deals: ['与其他公司达成合作，双方签约后计入。', 'business', 'partners'],
  teacher: ['自研一款高分模型，或选用同行开放权重的模型作为教师模型。', 'model', 'library'],
}
// 与指标一起显示纪录来自哪个版本。同分时优先显示自己的在售产品。
const abilities: Metric[] = ['vision', 'language', 'logic', 'efficiency', 'trust']
function MetricSource({ metric, value }: { metric: Metric; value: number }) {
  const { g, me } = useGame()
  const stat = abilities.indexOf(metric)
  if (!value || (stat === -1 && metric !== 'quality' && metric !== 'teacher')) return null
  const own = [...me.models, ...me.retired].find((m) => (stat === -1 ? m.quality : m.stat[stat]) === value)
  const model =
    own ??
    (metric === 'teacher'
      ? g.companies.flatMap((c) => (c.id === me.id ? [] : c.opened)).find((m) => m.quality === value)
      : undefined)
  if (!model) return null
  const source = !own
    ? g.companies[model.owner].name + ' 开放权重'
    : model.retired !== undefined
      ? '已下架'
      : model.released === g.turn
        ? '本轮计划'
        : turnLabel(g, model.released)
  const record = source + ' · ' + model.name
  return (
    <small className="study-proof" title={record}>
      {record}
    </small>
  )
}
type Scope = 'base' | 'front' | 'all'
export function ResearchWatch() {
  const { g, me, fx, go, plan, watch, watchId } = useGame()
  const tech = TECH[watchId!]
  const q = techInfo(g, me, tech, fx.research)
  const ready = !q.reason && plan.ap > 0
  const note = q.learned
    ? '本轮已安排'
    : q.prior
      ? '前置技术未满足'
      : !q.qualified
        ? '研究指标未达标'
        : q.reason || (!plan.ap ? '本轮行动已用完' : '可研究')
  return (
    <div className="watch-tech" style={mark(COLORS[tech.branch])}>
      <button className="watch-link" onClick={() => go('research', 'tree', g.available.indexOf(tech.id))}>
        <div className="spread">
          <b className="inline color">
            <Bookmark size={14} fill="currentColor" />
            {tech.name}
          </b>
          <ChevronRight size={15} />
        </div>
        <div className="spread">
          <span className={ready || q.learned ? 'mint' : ''}>{note}</span>
          {!q.learned && <b>{q.cost} 点科研</b>}
        </div>
        {!q.learned && q.prior && (
          <span>
            缺少「{q.prior}」
            {q.bridge.length ? ' · 可交叉研究' : ''}
          </span>
        )}
        {!q.learned &&
          !q.qualified &&
          q.tests
            .filter((x) => !x.met)
            .map((x) => (
              <div key={x.key} className="spread">
                <span>{x.label}</span>
                <b className="amber">
                  {n1(x.current)} / {x.goal}
                </b>
              </div>
            ))}
        {!q.learned && !q.qualified && q.tests.length === 2 && !q.tests.some((x) => x.met) && (
          <small>{q.requireBoth ? '两项都要达标' : '任选一项达标'}</small>
        )}
      </button>
      <button className="watch-clear" onClick={() => watch()} aria-label="取消研究追踪" title="取消追踪">
        <X size={15} />
      </button>
    </div>
  )
}
// 预览沿用真实发布计划，换代、开源与本轮已安排的行动均按原顺序计入。
export function ResearchPreview({ design }: { design: Design }) {
  const { g, me, fx, orders, go, watchId, setDraft } = useGame()
  const tech = TECH[watchId!]
  const current = techInfo(g, me, tech, fx.research)
  if (current.learned || current.qualified) return null
  const p = preview(g, me.id, queue(orders, { kind: 'launch', design }))
  if (p.error) return null
  const next = techInfo(g, p.me, tech, fx.research)
  const changed = next.tests.flatMap((t, i) =>
    !current.tests[i].met && t.current > current.tests[i].current
      ? [{ ...t, was: current.tests[i].current }]
      : []
  )
  if (!changed.length) return null
  return (
    <button
      className="watch-preview"
      onClick={() => {
        setDraft(design)
        go('research', 'tree', g.available.indexOf(tech.id))
      }}
    >
      <div className="spread">
        <b className="inline">
          <Bookmark size={13} />
          {tech.name}
        </b>
        <span>{next.qualified ? '发布后指标达标' : '发布后进度'}</span>
      </div>
      {changed.map((t) => (
        <div key={t.key} className="spread">
          <span>{t.label}</span>
          <b className={t.met ? 'mint' : 'amber'}>
            {n1(t.was)} → {n1(t.current)} / {t.goal}
          </b>
        </div>
      ))}
    </button>
  )
}
function StudyComparison({
  target,
  locate,
  close,
  conditions,
}: {
  target: Tech
  locate: (slot: string) => void
  close: () => void
  conditions: () => void
}) {
  const { g, me, fx, watch, watchId } = useGame()
  const routes = studyPaths(g, me, target, fx.research)
  const [branch, setBranch] = useState(0)
  const watching = watchId === target.id
  return (
    <Modal
      title={target.name}
      superTitle="研究路线　/　从当前进度出发"
      close={close}
      wide={(routes.length > 1 ? 'wide' : 'medium') + ' study-comparison'}
      footer={
        <>
          <button className="link" onClick={conditions}>
            <ListChecks size={15} />
            研究条件
          </button>
          <button
            className="subtle push"
            onClick={() => watch(watching ? undefined : target.id)}
            aria-pressed={watching}
          >
            <Bookmark size={15} fill={watching ? 'currentColor' : 'none'} />
            {watching ? '取消追踪' : '追踪目标'}
          </button>
        </>
      }
    >
      {routes.length > 1 && (
        <div className="path-toggle">
          {routes.map((route, i) => (
            <button key={i} aria-pressed={branch === i} onClick={() => setBranch(i)}>
              <b>{route.cross ? '交叉研究' : '常规研究'}</b>
              <span>
                {route.steps.length} 步 · {route.cost} 点科研
              </span>
            </button>
          ))}
        </div>
      )}
      <div className={'study-columns' + (routes.length === 1 ? ' single' : '')}>
        {routes.map((route, i) => (
          <section key={String(route.cross)} className={'study-path' + (i === branch ? ' active' : '')}>
            <div className="spread">
              <h3>{route.cross ? '交叉研究' : '常规研究'}</h3>
              <strong className="mint">
                {route.steps.length} 步 · {route.cost} 点科研
              </strong>
            </div>
            <small className={route.pending ? 'amber' : 'mint'}>
              {route.pending ? route.pending + ' 项技术的研究指标未达标' : '研究指标已达标'}
            </small>
            <div className="path-steps">
              {route.steps.map(({ t, cross, cost, missing }, index) => (
                <button
                  className="path-step"
                  key={t.id}
                  data-step={t.id}
                  onClick={() => locate(slotId(t.id))}
                  style={mark(COLORS[t.branch])}
                >
                  <span className="path-order">{index + 1}</span>
                  <span className="path-main">
                    <span className="spread">
                      <b>{t.name}</b>
                      <span className="inline">
                        {cross && <Layers size={13} className="mint" />}
                        <FlaskConical size={13} />
                        {cost}
                      </span>
                    </span>
                    {missing.length > 0 && (
                      <small>
                        {missing
                          .map((q) => q.label + ' ' + n1(q.current) + ' / ' + q.goal)
                          .join(slotId(t.id) === '0.5' ? ' 且 ' : ' 或 ')}
                      </small>
                    )}
                  </span>
                  <ChevronRight size={15} />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className="fine study-estimate">
        按当前折扣和每一步已掌握的技术数量估算，每步消耗 1 点行动。
        {routes.length > 1 && (
          <>
            带 <Layers size={13} /> 的步骤{me.faction === 11 ? '免收额外科研' : '加收 12% 科研'}。交叉路线优先选择步骤更少的路径。
          </>
        )}
      </p>
    </Modal>
  )
}

function ResearchOrder({ tech, cost }: { tech: string; cost?: number }) {
  const { me, g } = useGame()
  const [publish, setPublish] = useState(false)
  const first = me.faction === 1 && !Object.hasOwn(g.founders,tech)
  return <>
    {first && <label className="research-publish" title="只有你独自率先完成研究时，这项选择才生效。保密时，同行没有基础跟进折扣。发表后，同行享有 18% 的基础跟进折扣。每项技术首次被同行采用时，你获得 2 点科研和 1 点声誉，每轮最多获奖 2 次。">
      <input type="checkbox" checked={publish} onChange={e => setPublish(e.target.checked)} />
      {publish ? '独立首研时发表 · 首次被引用可得 2 点科研和 1 点声誉' : '独立首研时发表 · 未勾选则保密'}
    </label>}
    <Act primary a={{kind:'research', tech, ...(first && publish ? { publish: true } : {})}}>
      研究技术{cost !== undefined && ' · ' + cost + ' 点科研'}
    </Act>
  </>
}

export function Research() {
  const { g, me, fx, view, go, plan, watchId, watch, draft, lesson } = useGame()
  const records = researchRecords(g, me)
  const infos = g.available.map((k) => ({ t: TECH[k], ...techInfo(g, me, TECH[k], fx.research, records) }))
  const focus = [0, 1, 0, 4, 2][recommendedSector(g, me)]
  const first =
    (view.index !== undefined && infos[view.index]) ||
    infos.find((x) => x.t.id === watchId && !x.learned) ||
    infos.find((x) => !x.reason && x.t.branch === focus) ||
    infos.find((x) => !x.reason) ||
    infos.find((x) => !x.learned && !x.prior) ||
    infos.find((x) => !x.learned) ||
    infos[0]
  const [selected, select] = useState(first.t.id)
  const [spotlight, highlight] = useState(!!watchId || view.index !== undefined)
  function pick(id: string) {
    select(id)
    highlight(true)
  }
  const cur = infos.find((x) => x.t.id === selected)!,
    t = cur.t
  const [scope, show] = useState<Scope>(() =>
    window.innerHeight > 600 &&
    (window.innerWidth >= 1152 || (window.innerWidth >= 940 && window.innerWidth <= 1120))
      ? 'all'
      : first.t.level < 5
        ? 'base'
        : 'front'
  )
  const [details, inspect] = useState(false)
  const [pathsOpen, compare] = useState(false)
  const [intro, showIntro] = useState(!me.techs.length && view.index === undefined)
  const start = scope === 'front' ? 5 : 0,
    stop = scope === 'base' ? 5 : 10
  const inRange = (x: typeof cur) => x.t.level >= start && x.t.level < stop
  const node = (slot: string) => infos.find((q) => slotId(q.t.id) === slot)!
  useLayoutEffect(() => {
    if (view.index !== undefined && view.tab === 'tree') {
      const goal = infos[view.index]
      if (goal) locate(slotId(goal.t.id))
    }
  }, [view])
  const watching = watchId === t.id
  function choose(list: typeof infos) {
    pick((list.find((q) => !q.reason) ?? list.find((q) => !q.learned) ?? list[0]).t.id)
  }
  function switchPart(mode: Scope) {
    show(mode)
    if (mode !== 'all' && (mode === 'base') !== t.level < 5)
      choose(infos.filter((q) => q.t.branch === t.branch && (mode === 'base') === q.t.level < 5))
  }
  function locate(slot: string) {
    const next = node(slot)
    if (!inRange(next)) show(next.t.level < 5 ? 'base' : 'front')
    pick(next.t.id)
    inspect(false)
    compare(false)
  }
  function path(slots: string[]) {
    return slots.map((s, i) => {
      const x = node(s)
      return (
        <button key={s} className={'req-link' + (x.learned ? ' met' : '')} onClick={() => locate(s)}>
          {i > 0 && <span className="muted">+</span>}
          {x.learned && <Check size={13} />}
          {x.t.name}
        </button>
      )
    })
  }
  const tab = view.tab === 'lab' ? 'lab' : view.tab === 'papers' ? 'papers' : 'tree'
  const early = era(g) < AGI_STAGE - 1
  const owner = g.founders[t.id]
  const reading = READINGS[t.id]
  const suggested = recommendedSector(g, me, t.branch)
  if (intro && lesson?.state === 'active' && tab === 'tree' && t.level === 0 && view.index === undefined) {
    const target = SECTORS[suggested]
    return (
      <div className="page opening-research">
        <Head name="第一项研究" en="RESEARCH" icon={FlaskConical}>
          <button className="subtle" onClick={() => showIntro(false)}>完整科技树 <ChevronRight size={16} /></button>
        </Head>
        <div className="first-study">
          <div className="tech-grid" aria-label="起步技术">
            {infos.filter((x) => x.t.level === 0).map((x) => {
              const branch = x.t.branch
              const Icon = statIcons[branch]
              const sector = recommendedSector(g, me, branch)
              return (
                <button
                  key={x.t.id}
                  className={'tech-node last' + (x.learned ? ' known' : !x.reason ? ' ready' : '')}
                  data-tech={x.t.id}
                  style={mark(COLORS[branch])}
                  aria-pressed={x.t.id === selected}
                  onClick={() => pick(x.t.id)}
                >
                  <Icon size={23} className="color" />
                  <div><b>{x.t.name}</b><small><em className="study-branch">{BRANCHES[branch]} · </em>适合{SECTORS[sector].name}</small></div>
                  <span>{x.learned ? '已掌握' : x.cost + ' 点科研'}</span>
                </button>
              )
            })}
          </div>
          <section className="first-study-detail panel" style={mark(COLORS[t.branch])}>
            <Scene id={0} />
            <div>
              <h3>{t.name}</h3>
              <p>{t.explanation}</p>
              <b className="color">{t.detail}</b>
            </div>
            <div className="inset">
              <h4>{target.name} · 需求 {n1(g.env.demand[suggested])} 万</h4>
              <p>{target.info}</p>
            </div>
            <div className="tech-actions">
              {cur.learned ? (
                <button className="primary" onClick={() => go('model', 'editor', suggested)}>
                  设计{target.name}模型 <ArrowRight size={16} />
                </button>
              ) : (
                <>
                  <small>可用 {me.science} 点科研</small>
                  <ResearchOrder key={me.id + '-' + t.id} tech={t.id} cost={cur.cost} />
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    )
  }
  const targets = [...new Set([slotId(selected), ...(watchId ? [slotId(watchId)] : [])])]
  const active = focusRoute(infos.map((q) => q.t), targets)
  function progress(info: typeof cur) {
    if (info.qualified) return Math.min(1, me.science / info.cost)
    const ratios = info.tests.map((test) => test.current / test.goal)
    return info.requireBoth ? Math.min(...ratios) : Math.max(...ratios)
  }
  const discountPercent = Math.round(cur.cut * 100)
  const diffusionPercent = Math.round((cur.follow + cur.diffusion) * 100)
  const discounts = [
    cur.inspired && '启发 −28%',
    cur.hot && '热点 −15%',
    cur.wave && '产业变革 −6%',
    diffusionPercent > 0 && '同行普及 −' + diffusionPercent + '%',
    cur.partner !== undefined && g.companies[cur.partner].name + ' 友好共享 −15%',
    fx.research > 0 && '团队加成 −' + Math.round(fx.research * 100) + '%',
  ].filter(Boolean)
  const breakdown = (
    <Tooltip title="科研消耗明细" label={discountPercent > 0 ? '科研折扣 −' + discountPercent + '%' : '暂无折扣'}>
      <span className="spread">基础消耗<b>{t.cost} 点科研</b></span>
      {discounts.map((item) => <span key={String(item)} className="discount-item">{item}</span>)}
      <span className="spread">交叉研究<b className={cur.cross ? 'amber' : ''}>{cur.cross ? (me.faction === 11 ? '智谱免收' : '+12%') : '未加收'}</b></span>
      <span>基础消耗 ×（1 − 折扣）× 交叉系数 × 对局节奏系数，向上取整。折扣至多 68%。</span>
      <span className="spread"><b>本轮需要</b><b className="mint">{cur.cost} 点科研</b></span>
      <Tooltip title="启发与交叉研究" label="如何触发">
        {BOOST[t.boost][0]}可触发启发，减少 28% 消耗。常规前置不齐时，满足整组交叉前置可跳过部分技术，{me.faction === 11 ? '智谱 AI 免除额外的科研消耗' : '额外消耗 12% 科研'}。研究指标仍需达标。
      </Tooltip>
    </Tooltip>
  )
  const conditions = (
    <div className="req-paths">
      {t.requires.length ? (
        <>
          {path(t.requires)}
          {cur.bridge.length > 0 && (
            <>
              <span className="muted">或</span>
              {path(cur.bridge)}
              <span className="bridge-note">+12%</span>
            </>
          )}
        </>
      ) : (
        <span>起始技术</span>
      )}
    </div>
  )
  return (
    <div className={'page research-page-in' + (tab === 'tree' ? ' tree-page' : '')}>
      <Head name="研究院" en="RESEARCH" icon={FlaskConical}>
        <Tabs
          items={[
            ['tree', '科技树'],
            ['lab', '科研设施'],
            ['papers', '前沿研究', early ? 0 : PAPERS.filter((_, i) => !paperInfo(g, me, i).reason).length],
          ]}
          locked={{ papers: early ? frontierUnlock : undefined }}
          value={tab}
          set={(key) => go('research', key)}
        />
      </Head>
      {tab === 'tree' ? (
        <>
          <div className="research-sub spread">
            <div className="inline">
              <span className="mint">
                <b>{me.techs.length}</b> / {g.available.length} 已掌握
              </span>
              <i className="divider" />
              <span>
                <Lightbulb size={14} /> 启发 −28%
              </span>
              <span>
                <Sparkles size={14} /> 热点 −15%
              </span>
            </div>
            <button className="spotlight-toggle" aria-pressed={spotlight} onClick={() => highlight(!spotlight)}>
              <Focus size={15} />{spotlight ? '聚焦 · ' + t.name : '聚焦前置路线'}
            </button>
            <div className="segments tree-switch" aria-label="研究阶段">
              {(
                [
                  ['base', '基础 Ⅰ–Ⅴ'],
                  ['front', '前沿 Ⅵ–Ⅹ'],
                  ['all', '全览'],
                ] as const
              ).map(([mode, title]) => (
                <button
                  key={mode}
                  className={scope === mode ? 'on' : ''}
                  aria-pressed={scope === mode}
                  onClick={() => switchPart(mode)}
                >
                  {title}
                </button>
              ))}
            </div>
          </div>
          <div className="segments branch-switch">
            {['视觉', '语言', '推理', '计算', '安全'].map((title, j) => (
              <button
                key={j}
                aria-label={BRANCHES[j]}
                className={t.branch === j ? 'on' : ''}
                onClick={() => choose(infos.filter((x) => x.t.branch === j && inRange(x)))}
              >
                {title}
              </button>
            ))}
          </div>
          <div className="tech-scroll scroller">
            <div className={'tech-grid ' + scope}>
              <ResearchMap scope={scope} branch={t.branch} active={active} targets={targets} />
              <div className="lane-label header">研究路线</div>
              {LEVELS.slice(start, stop).map((n) => (
                <div key={n} className="lane-stage">
                  {n}
                </div>
              ))}
              {BRANCHES.map((branch, j) => {
                const Icon = statIcons[j],
                  items = infos.filter((q) => q.t.branch === j && inRange(q))
                return (
                  <div className={'tech-row' + (j === t.branch ? ' picked-branch' : '')} key={branch}>
                    <div className="lane-label" style={mark(COLORS[j])}>
                      <Icon size={21} />
                      <b>{branch}</b>
                    </div>
                    {items.map((x) => (
                      <button
                        className={
                          'tech-node ' +
                          (x.learned ? 'known' : !x.reason ? 'ready' : x.prior ? 'locked-node' : 'near') +
                          (x.t.id === selected ? ' chosen' : '') +
                          (spotlight && !active.has(slotId(x.t.id)) ? ' dimmed' : '')
                        }
                        key={x.t.id}
                        data-tech={x.t.id}
                        data-watched={x.t.id === watchId ? 'true' : undefined}
                        data-required={
                          !cur.learned
                            ? t.requires.includes(slotId(x.t.id))
                              ? 'direct'
                              : cur.bridge.includes(slotId(x.t.id))
                                ? 'bridge'
                                : undefined
                            : undefined
                        }
                        title={
                          x.t.explanation +
                          '\n' +
                          x.t.detail +
                          '\n' +
                          (x.reason || '可研究') +
                          (x.learned ? '' : ' · ' + x.cost + ' 点科研')
                        }
                        aria-pressed={x.t.id === selected}
                        onClick={() => pick(x.t.id)}
                      >
                        <span className="phone-stage">{LEVELS[x.t.level]}</span>
                        <span className="node-flags" aria-hidden="true">
                          {x.learned && <Check size={18} />}
                          {x.t.id === watchId && <Bookmark size={12} fill="currentColor" />}
                          {!x.reason && !g.founders[x.t.id] && <Star size={12} fill="currentColor" />}
                        </span>
                        <b>{x.t.name}</b>
                        <div className="spread">
                          <span>
                            {x.learned ? (
                              <>
                                <Check size={13} />
                                掌握
                              </>
                            ) : (
                              <>
                                {x.prior ? (
                                  <Lock size={12} />
                                ) : !x.qualified ? (
                                  <ListChecks size={13} />
                                ) : x.reason ? (
                                  <CircleDashed size={13} />
                                ) : (
                                  <FlaskConical size={12} />
                                )}
                                {x.cost}
                              </>
                            )}
                          </span>
                          <span>
                            {!!x.bridge.length && <Layers size={12} className={x.cross ? 'mint' : ''} />}
                            {x.hot && <Sparkles size={13} className="amber" />}
                            {!x.learned && x.inspired && <Lightbulb size={12} className="mint" />}
                          </span>
                        </div>
                        {!x.learned && !!x.reason && !x.prior && (
                          <i className="near-progress" style={{ width: (100 * progress(x)) + '%' }} />
                        )}
                      </button>
                    ))}
                  </div>
                )
              })}
            </div>
          </div>
          <section className="tech-inspector panel">
            <div className="stack tight tech-copy">
              <div className="flow tight">
                <h3>{t.name}</h3>
                <em className="pill">
                  {BRANCHES[t.branch]} {LEVELS[t.level]}
                </em>
                {t.option && <em className="pill amber">本局备选技术</em>}
                {g.publications?.[t.id] && <em className="pill">{g.publications[t.id] === 'private' ? '保密' : g.publications[t.id] === 'cited' ? '已引用' : '已发表'}</em>}
                {!owner && !cur.learned && <em className="pill amber">可争首研</em>}
                {cur.cross && !cur.learned && <em className="pill amber">交叉研究</em>}
                <button className="link research-more" onClick={() => inspect(true)}>
                  <ListChecks size={15} />
                  研究条件
                </button>
                {(!cur.learned || watching) && (
                  <button
                    className="link watch-toggle"
                    aria-label={watching ? '取消研究追踪' : '追踪研究'}
                    title={watching ? '取消研究追踪' : '追踪研究'}
                    aria-pressed={watching}
                    onClick={() => {
                      watch(watching ? undefined : t.id)
                      if (!watching) highlight(true)
                    }}
                  >
                    <Bookmark size={15} fill={watching ? 'currentColor' : 'none'} />
                    <span>{watching ? '已追踪' : '追踪'}</span>
                  </button>
                )}
              </div>
              <p className="tech-meaning">{t.explanation}</p>
              <p className="tech-gains">{t.detail}</p>
              {!cur.learned && t.requires.length > 0 && (
                <div className="tech-prereqs">
                  <span>前置</span>
                  {conditions}
                </div>
              )}
              {!cur.learned && !!cur.tests.length ? (
                <div className="metric-needs">
                  <span>指标</span>
                  {cur.tests.map((r, i) => (
                    <button
                      key={r.key}
                      className={'requirement' + (r.met ? ' met' : '')}
                      onClick={() => inspect(true)}
                    >
                      {i > 0 && <span className="muted">{cur.requireBoth ? '且' : '或'}</span>}
                      {r.met && <Check size={13} />}
                      {r.label}{' '}
                      <b>
                        {n1(r.current)} / {r.goal}
                      </b>
                      <Bar cells={12} value={r.current} max={r.goal} color={r.met ? 'var(--mint)' : 'var(--amber)'} />
                    </button>
                  ))}
                </div>
              ) : (
                <span className="inline fine">
                  {owner ? (
                    '首研　' + owner.map((k) => g.companies[k].name).join('、')
                  ) : (
                    <>
                      <Lightbulb className={cur.inspired ? 'amber' : ''} size={14} />
                      {cur.inspired ? '已触发' : '启发'} · {BOOST[t.boost][0]}
                    </>
                  )}
                </span>
              )}
            </div>
            <div className="stack tight tech-actions">
              {cur.learned ? (
                <>
                  <span className="mint inline">
                    <Check size={17} />
                    技术已生效
                  </span>
                  <button className="link" onClick={() => go('model', 'editor', suggested)}>
                    设计{SECTORS[suggested].name}模型 <ArrowRight size={15} />
                  </button>
                  {t.level < 9 && (
                    <button className="link" onClick={() => locate(t.branch + '.' + (t.level + 1))}>
                      查看下一阶 <ChevronRight size={14} />
                    </button>
                  )}
                </>
              ) : (
                <>
                  <div className="inline">
                    <FlaskConical size={15} />
                    <strong className={me.science < cur.cost ? 'amber' : 'mint'}>
                      {n1(me.science)} / {cur.cost} 点科研
                    </strong>
                    <span className="research-discounts" key={t.id}>{breakdown}</span>
                  </div>
                  <ResearchOrder key={me.id + '-' + t.id} tech={t.id} />
                  {cur.prior && t.level >= 2 ? (
                    <button className="link compare-paths" onClick={() => compare(true)}>
                      查看研究路线
                      <ArrowRight size={14} />
                    </button>
                  ) : cur.prior ? (
                    <button
                      className="link"
                      onClick={() => locate(t.requires.find((s) => !node(s).learned)!)}
                    >
                      查看前置技术
                      <ArrowRight size={14} />
                    </button>
                  ) : !cur.qualified ? (
                    <button className="link" onClick={() => inspect(true)}>
                      如何达标
                      <ArrowRight size={14} />
                    </button>
                  ) : me.science < cur.cost ? (
                    <Act small a={{ kind: 'study' }}>
                      科研 +{METRIC.study} · {METRIC.studyCost}M
                    </Act>
                  ) : null}
                </>
              )}
            </div>
          </section>
          <div className="fine tech-foot">
            <span>
              <Lock size={13} /> 前置未满
            </span>
            <span>
              <ListChecks size={14} /> 指标未达
            </span>
            <span>
              <CircleDashed size={13} /> 科研不足
            </span>
            <span>
              <FlaskConical size={13} /> 可研究
            </span>
            <span>
              <Layers size={13} /> 交叉研究 {me.faction === 11 ? '免加收' : '+12%'}
            </span>
          </div>
          {pathsOpen && !cur.learned && (
            <StudyComparison
              target={t}
              locate={locate}
              close={() => compare(false)}
              conditions={() => {
                compare(false)
                inspect(true)
              }}
            />
          )}
          {details && (
            <Modal
              title={t.name}
              superTitle={'研究条件　/　' + BRANCHES[t.branch] + ' ' + LEVELS[t.level]}
              wide="medium study-requirements"
              close={() => inspect(false)}
            >
              <div className="stack">
                <section className="stack tight">
                  <div className="spread">
                    <div className="inline">
                      <h3>前置技术</h3>
                      {t.level >= 2 && !cur.learned && (
                        <button
                          className="link compare-paths"
                          onClick={() => {
                            inspect(false)
                            compare(true)
                          }}
                        >
                          查看路线
                          <ChevronRight size={14} />
                        </button>
                      )}
                    </div>
                    <b className={cur.prior ? 'amber' : 'mint'}>
                      {cur.learned ? '已掌握' : cur.prior ? '待研究' : cur.cross ? '交叉研究' : '已满足'}
                    </b>
                  </div>
                  {conditions}
                  {!!cur.bridge.length && <small>满足第二组前置条件就能跳过部分技术。{me.faction === 11 ? '智谱 AI 无需额外消耗科研。' : '走这条路线要多消耗 12% 科研。'}</small>}
                </section>
                {!!cur.tests.length && (
                  <section className="stack tight">
                    <div className="spread">
                      <h3>研究指标</h3>
                      <b>
                        {cur.tests.length === 1
                          ? '达到目标'
                          : cur.requireBoth
                            ? '两项都要达标'
                            : '任选一项达标'}
                      </b>
                    </div>
                    {cur.tests.map(({ key, label, current, goal, met }) => {
                      const [hint, page, tab, index] = steps[key]
                      return (
                        <button
                          key={key}
                          className="study-metric"
                          onClick={() => {
                            inspect(false)
                            go(page, tab, page === 'model' && draft ? undefined : index)
                          }}
                        >
                          <div>
                            <div className="study-result">
                              <b>{label}</b>
                              <MetricSource metric={key} value={current} />
                              <strong className={met ? 'mint' : 'amber'}>
                                {n1(current)} / {goal}
                              </strong>
                            </div>
                            <Bar
                              cells={14}
                              value={current}
                              max={goal}
                              color={met ? 'var(--mint)' : 'var(--amber)'}
                              thin
                            />
                            <small>
                              {!met && current > 0 && (
                                <span className="amber">还差 {n1(goal - current)}　</span>
                              )}
                              {hint}
                            </small>
                            {key === 'strongFields' && current > 0 && (
                              <small className="mint">
                                已达标　
                                {SECTORS.filter((_, s) =>
                                  [...me.models, ...me.retired].some(
                                    (m) => m.sector === s && m.quality >= FIELD_QUALITY
                                  )
                                )
                                  .map((s) => s.name)
                                  .join('、')}
                              </small>
                            )}
                          </div>
                          <ChevronRight size={16} />
                        </button>
                      )
                    })}
                  </section>
                )}
                <div className="stack tight">
                  <div className="spread">
                    <h3>本轮投入</h3>
                    <b className="inline">
                      <FlaskConical size={15} />
                      {n1(me.science)} / {cur.cost} 点科研
                      <Zap size={15} />
                      {plan.ap} / 1 点行动
                    </b>
                  </div>
                  <p>
                    启发 · {BOOST[t.boost][0]}，科研消耗减少 28%。
                    {cur.cross && (me.faction === 11 ? '智谱 AI · 已免除交叉研究的额外消耗。' : '当前采用交叉研究，已计入额外的 12% 科研消耗。')}
                  </p>
                  {!!discounts.length && (
                    <small>
                      {discounts.join('　')}　·　合计 −{discountPercent}%
                    </small>
                  )}
                  {owner && <small>首研　{owner.map((k) => g.companies[k].name).join('、')}</small>}
                </div>
                <p className="study-reading">
                  <Link href={reading.url}>{reading.title}</Link>
                  {reading.note}
                </p>
              </div>
            </Modal>
          )}
        </>
      ) : tab === 'papers' && early ? (
        <FrontierGate papers />
      ) : tab === 'papers' ? (
        <>
          <div className="spread">
            <p>通过对应的 AGI 试验，并掌握任一相关分支第 8 阶或更高阶的技术后，即可研究该课题。每项课题只能选择内部应用或公开成果。</p>
            <Jump to="industry" tab="trials">
              AGI 试验 {me.proofs.length} / 3
            </Jump>
          </div>
          <div className="cols three">
            {PAPERS.map((topic, i) => {
              const data = paperInfo(g, me, i)
              return (
                <section className="panel stack" key={i}>
                  <Scene id={i + 5} era />
                  <div>
                    <h3>{topic.name}</h3>
                    <p>
                      {TRIALS[i].name}试验 · {topic.focus.map((b) => BRANCHES[b]).join(' 或 ')}达到第 8 阶
                    </p>
                  </div>
                  {!data.existing ? (
                    <>
                      <div className="spread">
                        <b className="mint">{data.science} 点科研</b>
                        <b>{data.cash}M · 1 点行动</b>
                      </div>
                      {data.resource && <small>{data.resource.name} 已公开研究材料，你研究这项课题可少用 12 点科研。</small>}
                      <div className="inset stack tight">
                        <b>内部应用 · 技术 +12</b>
                        <p>{topic.detail}</p>
                        <Act a={{ kind: 'paper', topic: i, published: false }} primary>
                          自主攻克
                        </Act>
                      </div>
                      <div className="inset stack tight">
                        <b>同行评审 · 技术 +7，生态 +6，声誉 +2</b>
                        <p>你公开研究材料后，其他公司从下轮起研究同一课题可少用 12 点科研。</p>
                        <Act a={{ kind: 'paper', topic: i, published: true }}>公开成果</Act>
                      </div>
                    </>
                  ) : (
                    <div className="inset stack tight">
                      <h3 className="mint">
                        {data.existing.published ? '已发表 · 开放复现' : '已应用 · 内部技术'}
                      </h3>
                      <p>
                        {data.existing.published ? '你已公开研究材料。其他公司从公开后的下一轮起就能享受科研折扣。' : topic.detail}
                      </p>
                    </div>
                  )}
                </section>
              )
            })}
          </div>
          <small>每轮最多完成一项前沿研究。</small>
        </>
      ) : (
        <div className="cols two lab-grid">
          <div className="panel stack">
            <Scene id={0} />
            <div className="spread">
              <h3>研究所 {me.labLevel + 1} 级</h3>
              <strong className="mint">+{fx.lab} 点科研 / 轮</strong>
            </div>
            <p>每次扩建让科研产出永久增加 2 点，维护费每轮增加 2M。从本轮结算起生效。</p>
            <Act a={{ kind: 'lab' }} primary>
              扩建研究所　{money(fx.upgrade)}
            </Act>
          </div>
          <div className="stack">
            <Section title="专项实验" extra={<Beaker size={18} />}>
              <div className="stack">
                <p>科研立即到账，每轮限一次。</p>
                <Act a={{ kind: 'study' }}>投入 {METRIC.studyCost}M · 科研 +{METRIC.study}</Act>
              </div>
            </Section>
            <Section title="团队技术积累" extra={<span className="fine">训练新版本时结算</span>}>
              <div className="stack">
                {STATS.map((s, i) => (
                  <div className="stat-line" key={i}>
                    <b>{s}</b>
                    <Bar cells={12} value={fx.stat[i]} max={65} color={COLORS[i]} />
                    <strong>+{fx.stat[i]}</strong>
                  </div>
                ))}
              </div>
              <p className="fine">
                同一属性超过 23 点的部分按 66% 折算计入模型，可通过招募人才、研究技术和产业变革持续积累。
              </p>
            </Section>
          </div>
        </div>
      )}
    </div>
  )
}
