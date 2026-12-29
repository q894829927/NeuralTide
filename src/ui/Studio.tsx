import { useEffect, useState, useMemo } from 'react'
import {
  Boxes,
  WandSparkles,
  Target,
  Cloud,
  ShieldCheck,
  ArrowRight,
  Dna,
  PencilLine,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LockKeyhole,
  Check,
  TriangleAlert,
  Archive,
  GitFork,
} from 'lucide-react'
import { Act, ActionCost, Jump, useBlockReason, useGame } from './game'
import { actionCost, preview, queue } from '../game/plan'
import { auditInfo } from '../game/future'
import { programTitle } from '../game/programs'
import { migrationSource, operationReady, cloudServer, localDevice } from '../game/pivots'
import { bidAfterLaunch } from './tenders'
import { BasePicker, launchForecast } from './BasePicker'
import { activeEpisode } from './Episodes'
import { WINDOW } from '../game/episodes'
import { ResearchPreview } from './Research'
import { ShortLease } from './Facilities'
import {
  Head,
  Modal,
  mark,
  money,
  n1,
  signed,
  Numeric,
  Tabs,
  Field,
  Term,
  Tooltip,
  statIcons,
  sectorIcons,
  Empty,
  SectorName,
  Brand,
} from './common'
import { longText, platformFee, specialist } from '../game/traits'
import { recipes, recommendedSector, type Recipe } from '../game/advisor'
import { contribution } from '../game/brief'
import { suggestNames, suggestedName } from '../game/modelNames'
import { STATS, SECTORS, COLORS, LICENSE } from '../game/catalog'
import { round, sum, safeName } from '../game/math'
import type { Design, Five, Quad, License, Model } from '../game/types'
import { customers } from '../game/demand'
import { FlagshipQuote, QuoteWarning } from './MarketTools'
import { TECH, slotId } from '../game/research'
import {
  ARCH,
  METHODS,
  SCALE,
  CORE_LIMIT,
  CORE_THRESHOLD,
  flagshipOffer,
  flagshipPrice,
  marketBaseline,
  customerMatch,
  DATA,
  openBases,
  buildModel,
  template,
  parameters,
  toolOk,
  priceRate,
  serviceRate,
} from '../game/economy'
import { lengthOf, turnLabel, yearOf } from '../game/history'
import { auditLine, feedback, ratedQuality, riskFor } from '../game/products'
function Radar({ stat, weights, previous, target = false }: {
  stat: Five; weights: Five; previous?: Five; target?: boolean
}) {
  const pt = (i: number, r: number) => [
    150 + Math.sin((i * 2 * Math.PI) / 5) * r,
    108 - Math.cos((i * 2 * Math.PI) / 5) * r,
  ]
  const polygon = (s: number[]) => s.map((v, i) => pt(i, Math.min(1, v / 120) * 83).join(',')).join(' ')
  const peak = Math.max(...weights)
  return (
    <svg
      viewBox="-8 -4 316 224"
      className="radar"
      role="img"
      aria-label={STATS.map((s, i) => s + stat[i] + (target ? '，客户权重 ' + weights[i] + '%' : '') +
        (previous ? '，上代 ' + previous[i] : '')).join('。')}
    >
      {[1, 2, 3, 4].map((v) => (
        <polygon
          key={v}
          points={polygon(Array(5).fill(30 * v))}
          fill="#70d7ed06"
          stroke="#466674"
          strokeOpacity=".62"
        />
      ))}
      {STATS.map((s, i) => (
        <line
          key={s}
          x1="150"
          y1="108"
          x2={pt(i, 83)[0]}
          y2={pt(i, 83)[1]}
          stroke="#385564"
          strokeDasharray="3 4"
        />
      ))}
      {target && (
        <polygon className="demand-target" points={polygon(weights.map((w) => 120 * w / peak))}
          fill="#ffc27917" stroke="#ffc279" strokeDasharray="6 4" strokeWidth="2" />
      )}
      {previous && (
        <polygon
          points={polygon(previous)}
          fill="none"
          stroke={target ? '#b5cad4' : '#ffa26e'}
          strokeWidth="1.6"
          strokeDasharray="3 3"
        />
      )}
      <polygon points={polygon(stat)} fill="#66efcf33" stroke="#78eace" strokeWidth="2" />
      {STATS.map((s, i) => {
        const [x, y] = pt(i, i === 1 || i === 4 ? 118 : 106),
          [cx, cy] = pt(i, Math.min(1, stat[i] / 120) * 83)
        return (
          <g key={s}>
            <circle cx={cx} cy={cy} r={3.4} fill="#9cffea" stroke="#163940" />
            <text
              x={x}
              y={y + (i === 0 ? 12 : i === 1 || i === 4 ? 0 : 7)}
              fill={weights[i] >= 24 ? '#ffc279' : '#cadce2'}
            >
              {s}{' '}
              <tspan fontWeight="bold" fill="#fff">
                {stat[i]}
              </tspan>
            </text>
          </g>
        )
      })}
    </svg>
  )
}
const dataColors = ['#87b4c2', '#9cd2c4', '#a8adc9', '#cfb69a']
const toolsPerPage = 3
function ToolCards({ label, tools, value, select }: {
  label: string; tools: typeof ARCH; value: string; select: (id: string) => void
}) {
  const { g, me } = useGame()
  const catalog = tools.map((tool) => ({ ...tool, ready: toolOk(tool, me) }))
    .sort((a, b) => Number(b.ready) - Number(a.ready))
  const current = catalog.findIndex((x) => x.id === value)
  const selected = catalog[current]
  const [browsing, browse] = useState<number>()
  useEffect(() => browse(undefined), [value])
  const page = browsing ?? Math.floor(current / toolsPerPage)
  const pages = Math.ceil(catalog.length / toolsPerPage)
  const first = page * toolsPerPage
  return (
    <div className="tool-picker" role="group" aria-label={label}>
      <div className="spread">
        <b>{label}</b>
        <Tooltip title={selected.name + ' · 属性明细'} label={selected.name}>
          {selected.desc}。训练算力 {signed(selected.load)}，服务成本 ×{selected.power ?? 1}。
          <br />{STATS.map((s, i) => s + ' ' + signed(selected.stat[i])).join(' · ')}
          <br /><Jump to="research">解锁技术</Jump>
        </Tooltip>
        <div className="tool-pager push">
          <button aria-label={'上一组' + label} onClick={() => browse((page + pages - 1) % pages)}>
            <ChevronLeft size={15} />
          </button>
          <span className="mono" aria-live="polite">{page + 1} / {pages}</span>
          <button aria-label={'下一组' + label} onClick={() => browse((page + 1) % pages)}>
            <ChevronRight size={15} />
          </button>
          <label className="tool-catalog">
            全部 {catalog.length}<ChevronDown size={14} />
            <select aria-label={label} value={value} onChange={(e) => { browse(undefined); select(e.target.value) }}>
              {catalog.map((x) => (
                <option key={x.id} value={x.id} disabled={!x.ready}>
                  {x.name}{x.ready ? ' · ' + x.desc : ' · 未研究'}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="tool-grid">
        {catalog.slice(first, first + toolsPerPage).map((x) => {
          const best = x.stat.indexOf(Math.max(...x.stat))
          const Icon = !x.ready ? LockKeyhole : x.stat[best] ? statIcons[best] : Boxes
          const need = x.tech === 'fusion' ? '任一第 10 阶技术'
            : x.tech && TECH[g.available.find((id) => slotId(id) === x.tech) ?? x.tech].name
          const boost = x.stat[best] ? STATS[best] + ' ' + signed(x.stat[best]) : '基础默认'
          const detail = x.ready ? x.desc : '需研究' + need
          return (
            <button key={x.id} className="tool-tile" aria-pressed={x.id === value} disabled={!x.ready}
              title={detail} aria-label={label + ' ' + x.name} aria-description={boost + '，' + detail}
              onClick={() => select(x.id)}>
              <Icon size={19} />
              <b>{x.name}</b>
              {x.id === value && <Check className="tool-check" size={15} />}
              <small><span>{boost}</span>{!!x.load && <span>算力 {signed(x.load)}</span>}</small>
            </button>
          )
        })}
      </div>
    </div>
  )
}
const licenseIcons = { api: Cloud, open: GitFork, private: ShieldCheck }
function QuickRecipes({ options, design, pick }: {
  options: Recipe[]
  design: Design
  pick: (d: Design) => void
}) {
  const selected = options.find(({ d }) =>
    d.arch === design.arch && d.method === design.method && d.size === design.size &&
    d.data.every((v, i) => v === design.data[i]) && d.license === design.license && d.price === design.price)
  return (
    <div className="quick-plans" role="group" aria-label="快速配置">
      <div className="spread">
        <h3>快速配置</h3>
        <small>{selected?.name ?? '自定义'} · {SCALE[design.size]} · {LICENSE[design.license].name}</small>
      </div>
      {options.map((option) => {
        const { name, reason, d, m, share, profit } = option
        const Icon = licenseIcons[d.license]
        return (
          <button key={name} className="quick-plan" aria-pressed={selected === option}
            aria-label={'选用' + name} aria-description={reason + '，' + SCALE[d.size] + '，训练成本 ' + money(m.cost)}
            onClick={() => pick({ ...d })}>
            <span className="quick-title">
              <b>{name}</b><small>{reason}</small>
              {selected === option && <Check size={17} aria-hidden />}
            </span>
            <span className="quick-spec">
              <Icon size={15} />{SCALE[d.size]} · {LICENSE[d.license].name} · ¥{d.price}
            </span>
            <span className="quick-metrics">
              <span><small>训练成本</small><b>{money(m.cost)}</b></span>
              <span><small>通用评测</small><b>{n1(m.quality)}</b></span>
              <span><small>预计份额</small><b>{share}%</b></span>
              <span><small>营业利润变化</small><b className={profit < 0 ? 'danger' : 'mint'}>{signed(profit)}M</b></span>
            </span>
          </button>
        )
      })}
      {!options.length && <p className="note">训练费不足。可接技术咨询，或在「专家微调」中选择基础模型。</p>}
    </div>
  )
}
function RecipePicker({
  current,
  options,
  pick,
  close,
}: {
  current: Design
  options: Recipe[]
  pick: (d: Design) => void
  close: () => void
}) {
  const { g } = useGame(),
    client = customers(g)[current.sector]
  return (
    <Modal title="推荐方案" superTitle={client.name + '　/　' + client.buyer.name} close={close} wide="wide">
      <div className="stack">
        {options.length ? (
          <div className="cols three recipe-cards">
            {options.map(({ name, reason, d, m, fit, profit, share }) => (
              <section className="panel stack" key={name}>
                <div>
                  <h3>{name}</h3>
                  <small>{reason}</small>
                </div>
                <div className="stack tight">
                  <div className="spread">
                    <b>{ARCH.find((x) => x.id === d.arch)!.name}</b>
                    <span className="pill">{SCALE[d.size]}</span>
                  </div>
                  <small>
                    {METHODS.find((x) => x.id === d.method)!.name} · {LICENSE[d.license].name} · ¥{d.price}
                  </small>
                  <div className="allocation">
                    {d.data.map((x, i) => (
                      <span key={i} style={{ flex: x, background: dataColors[i] }} />
                    ))}
                  </div>
                  <small>{d.data.map((v, k) => DATA[k] + v).join('　')}</small>
                </div>
                <div className="stack tight">
                  <div className="spread">
                    <span>评测 <b>{m.quality}</b></span>
                    <span>匹配 <b>{fit}</b></span>
                  </div>
                  <div className="spread">
                    <span>训练消耗</span>
                    <b>
                      {m.compute} 点 · {money(m.cost)}
                    </b>
                  </div>
                  <div className="spread">
                    <span>预计领域份额</span>
                    <b>{share}%</b>
                  </div>
                  <div className="spread">
                    <span>预计营业利润变化</span>
                    <b className={profit < 0 ? 'danger' : 'mint'}>{signed(profit)}M</b>
                  </div>
                </div>
                <button className="subtle" onClick={() => pick(d)}>
                  选用{name} <ArrowRight size={15} />
                </button>
              </section>
            ))}
          </div>
        ) : (
          <p className="note">现有资金不足以覆盖训练。可先承接咨询，或选择已有的基础模型。</p>
        )}
        <small>各方案的训练预算上限不同。训练成本在加入计划时扣除。</small>
      </div>
    </Modal>
  )
}
export function Studio() {
  const ctx = useGame(),
    { g, me, fx, plan, draft, setDraft, view, go, can, submit } = ctx
  const customersBy = customers(g)
  const contract = view.tab === 'tender' ? g.env.tenders.find(t => t.id === view.index) : undefined
  const defaultSector = contract?.sector ?? view.index ?? recommendedSector(g, me)
  const [showPicker, show] = useState(false)
  const [naming, askName] = useState(false)
  const tab = view.tab === 'library' ? 'library' : view.tab === 'versions' ? 'versions' : 'editor'
  const teaching = ctx.lesson?.state === 'active'
  const expert = view.tab === 'custom' || (!teaching && ctx.prefs.expertStudio)
  const bases = useMemo(() => openBases(g, me), [g, me])
  const fresh = (sector: number, size = 1, license: License = customersBy[sector].buyer.license): Design => {
    return template(g, me, sector, size, plan.used, license)
  }
  // 方案只依赖领域和基础模型。改名、拖动报价和比较方案时复用同一次试算。
  const plans = useMemo(() => {
    const cache = new Map<string, Recipe[]>()
    return (design: Design) => {
      const key = design.sector + ':' + (design.base ?? '')
      const saved = cache.get(key)
      if (saved) return saved
      const options = recipes(g, me, design, plan.used)
      cache.set(key, options)
      return options
    }
  }, [g, me, plan.used])
  const initial = draft ?? fresh(defaultSector)
  const options = tab === 'editor' && (!expert || showPicker) ? plans(initial) : []
  const first = !expert && options[0]?.d
  const d: Design = { ...(draft ?? (first ? { ...first, name: suggestedName(g, me, first) } : initial)) }
  const operation = operationReady(g, me, d)
  const adaptedBase = bases.some(m => m.id === d.base && m.adapted)
  const migration = migrationSource(me, d)
  if (!operation || d.data[2] < 2) delete d.operation
  const sector = SECTORS[d.sector]
  const buyer = customersBy[d.sector],
    old = me.models.find((o) => o.sector === d.sector)
  const valid =
    ARCH.some((x) => x.id === d.arch && toolOk(x, me)) &&
    METHODS.some((x) => x.id === d.method && toolOk(x, me))
  const choices = suggestNames(g, me, d)
  function adjust(next: Design) {
    next.name = d.name === choices[0] ? suggestedName(g, me, next) : d.name
    setDraft(next)
  }
  function change(p: Partial<Design>) {
    if (p.size !== undefined) adjust({ ...d, ...p })
    else setDraft({ ...d, ...p })
  }
  function setSector(i: number) {
    const next = fresh(i, d.size)
    adjust(expert ? next : { ...(plans(next)[0]?.d ?? next) })
  }
  function switchMode() {
    setDraft(d)
    if (teaching) return go('model', expert ? 'editor' : 'custom')
    ctx.changePrefs({ expertStudio: !expert })
    if (view.tab === 'custom') go('model', 'editor')
  }
  const name = safeName(d.name, 24)
  const model = buildModel(g, me, { ...d, name }, plan.used, fx)
  const tender = contract?.sector === d.sector ? contract : undefined
  const gap = tender ? round(tender.threshold - ratedQuality(model)) : 0
  const a = { kind: 'launch' as const, design: { ...d, name } }
  const error = can(a),
    blocked = useBlockReason(error || (!valid ? '请先研究所选架构或训练方法' : '')),
    match = customerMatch(g, model),
    offer = flagshipOffer(buyer),
    premium = flagshipPrice(g, model, match)
  // 用排入发布后的副本读取新版本的投标分和复审待遇，保留玩家的实际计划。
  const after = !blocked.disabled && (tender || old?.certified)
    ? preview(g, me.id, queue(ctx.orders, a)) : undefined
  const bid = tender && after && bidAfterLaunch(g, tender, after)
  const { sale: one, profit, program } = launchForecast(g, me, model)
  const active = me.program?.sector === d.sector ? me.program : undefined
  const serviceChange = active && !program ? '停止' + programTitle(me, active.service, active.endpoint) :
    active?.endpoint && !program?.endpoint ? '转为开源维护' : ''
  const needsAudit = old?.certified && !model.certified
  const renewal = needsAudit && after ? auditInfo(g, after.me, model) : undefined
  const reviewLabel = needsAudit && (renewal && after ? <>重新认证 {money(renewal.cost)}
    <ActionCost ap={actionCost({ kind: 'audit', sector: d.sector }, g, after.me, after.rows)} /></> : '需重新认证')
  const diff = round(profit - fx.profit),
    pool = feedback(g, me),
    allocated = sum(d.data),
    free = 8 + pool.available - allocated,
    risk = riskFor(g, me, model),
    line = auditLine(g),
    surcharge = g.rule === 'review' && d.size === 3 && model.stat[4] < line
  const extra = Math.max(0, model.compute - Math.max(0, fx.supply - plan.used))
  const listedShortfall = extra > 0 && ctx.orders.some(o => o.kind === 'host')
  // 同时试算短租和发布，避免短租花掉发布所需的最后一点行动或现金。
  const leased = extra && tab === 'editor' && valid && !ctx.locked
    ? preview(g, me.id, [...ctx.orders, { kind: 'lease' }, a]) : undefined
  // 换代要用相对保留旧款的增量，避免把旧款本来就能赚的钱算进回本期。
  const product = contribution(one)
  const gain = old ? diff : product
  const separateProfit = !old && diff !== product
  const estimate = separateProfit ? diff : product
  const episode = activeEpisode(g)
  const remaining = episode ? WINDOW - episode.elapsed : lengthOf(g) - g.turn
  const payback = gain > 0 ? Math.ceil(model.cost / gain) : 0
  const opponents = new Set(g.companies.filter(c => c.id !== me.id).flatMap(c => c.models.map(m => m.sector)))
  function launch() {
    if (submit(a)) {
      setDraft(undefined)
      if (tender) go('business', 'tenders', tender.id)
      else if (teaching && !me.models.length) go('campus')
      else go('market', 'sales', d.sector)
    }
  }
  return (
    <div className="page studio">
      <Head name="模型工坊" en="MODEL STUDIO" icon={Boxes}>
        <Tabs
          items={[
            ['editor', '设计模型'],
            ['library', '开放权重', bases.filter((m) => m.owner !== me.id).length],
            ['versions', '模型谱系'],
          ]}
          value={tab}
          set={(tab) => go('model', tab)}
        />
      </Head>
      {naming && (
        <Modal
          title="选择型号"
          superTitle={me.name + '　/　' + yearOf(g) + ' 年 · ' + sector.name}
          close={() => askName(false)}
          wide="medium"
        >
          <div className="stack">
            <div className="name-options">
              {choices.map((item, i) => (
                <button
                  key={item}
                  className="subtle"
                  aria-pressed={d.name === item}
                  onClick={() => {
                    change({ name: item })
                    askName(false)
                  }}
                >
                  <b>{item}</b>
                  {i === 0 ? <span className="pill mint">推荐</span> : <ChevronRight size={16} />}
                </button>
              ))}
            </div>
            <small>选择型号，或在工坊直接输入名字。推荐型号随年份、领域和规模更新。</small>
          </div>
        </Modal>
      )}
      {showPicker && (
        <RecipePicker
          current={d}
          options={options}
          pick={(v) => {
            adjust({ ...v })
            show(false)
          }}
          close={() => show(false)}
        />
      )}
      {tab === 'editor' ? (
        <>
          <div className={'segments sector-rail' + (expert ? '' : ' quick-sectors')}>
            {SECTORS.map((s, i) => {
              const I = sectorIcons[i]
              const leading = g.env.demand[i] === Math.max(...g.env.demand)
              const vacancy = opponents.size && !opponents.has(i) ? '当前无对手' : ''
              return (
                <button
                  key={s.name}
                  style={mark(COLORS[i])}
                  aria-label={s.name}
                  aria-description={g.env.demand[i] + ' 万' + (leading ? '，需求领先' : '') + (vacancy ? '，' + vacancy : '')}
                  onClick={() => setSector(i)}
                  aria-pressed={d.sector === i}
                  className={d.sector === i ? 'on' : ''}
                >
                  <I size={18} />
                  <b>{s.name}</b>
                  <span>{g.env.demand[i]} 万</span>
                  {!expert && (
                    <small>
                      {leading && <strong className="amber">需求领先</strong>}
                      {leading && vacancy ? <em className="also-vacant"> · {vacancy}</em> : vacancy}
                    </small>
                  )}
                </button>
              )
            })}
          </div>
          <div className="studio-body">
            <div className="panel studio-editor stack">
              <div className="spread">
                <div className="name-edit">
                  <button
                    className="model-name-list"
                    title="选择型号"
                    aria-label="选择型号"
                    onClick={() => askName(true)}
                  >
                    <PencilLine size={16} />
                  </button>
                  <input
                    aria-label="模型名称"
                    maxLength={24}
                    value={d.name}
                    onChange={(e) => change({ name: e.target.value })}
                  />
                </div>
                {expert && <button className="minor pick-recipe" onClick={() => show(true)}>
                  <WandSparkles size={15} />
                  推荐方案
                </button>}
                <button className="minor mode-switch" onClick={switchMode}>
                  {expert ? '快速配置' : '专家微调'}
                </button>
              </div>
              {!expert ? <QuickRecipes options={options} design={d} pick={adjust} /> : <>
              <ToolCards label="模型架构" tools={ARCH} value={d.arch} select={(arch) => change({ arch })} />
              <ToolCards label="训练方法" tools={METHODS} value={d.method} select={(method) => change({ method })} />
              <div className="stack tight">
                <div className="spread">
                  <Tooltip title="参数规模与能力上限" label={<b>参数规模</b>}>
                    视觉、语言、推理超过 {CORE_THRESHOLD} 分后，规模越大，提升越多。效率和可靠性上限均为 120。
                    {SCALE.map((x, i) => (
                      <span key={i} className="spread"><span>{x} · {parameters(g, i)}</span>上限 {CORE_LIMIT[i]}</span>
                    ))}
                  </Tooltip>
                  <small>{parameters(g, d.size)} · 视觉/语言/推理 ≤ {CORE_LIMIT[d.size]}</small>
                </div>
                <div className="segments sizes">
                  {SCALE.map((x, i) => (
                    <button key={i} title={x + ' ' + parameters(g, i)} aria-pressed={d.size === i} className={d.size === i ? 'on' : ''} onClick={() => change({ size: i })}>
                      <b>{x}</b>
                      <small>{['低价走量', '日常运营', '高分投标', offer ? '高价销售' : '冲击纪录'][i]}</small>
                    </button>
                  ))}
                </div>
              </div>
              <div className="stack tight">
                <div className="spread mix-summary">
                  <b>数据配比</b>
                  {!pool.lab && !pool.shared && !pool.search && !pool.spent && (
                    <small className="feedback-hint">
                      历代累计 {pool.reach} 万
                      {pool.feedback < 2 ? ' / ' + (pool.feedback ? pool.second : pool.first) + ' 万' : ''} ·
                      额外 +{pool.feedback}
                    </small>
                  )}
                  <small className={allocated < 8 || free < 0 ? 'amber' : ''}>
                    {allocated < 8
                      ? '还需分配 ' + (8 - allocated) + ' 份'
                      : free < 0
                        ? '请减去 ' + -free + ' 份'
                        : free
                          ? '可再加 ' + free + ' 份 · 也可留给其他模型'
                          : allocated + ' 份已分完，先减再加'}
                  </small>
                </div>
                {!!(pool.lab || pool.shared || pool.search || pool.spent) && (
                  <small className="feedback-hint">
                    基础 8 份 · 可加 {pool.available} 份{' · '}历代累计 {pool.reach} 万
                    {pool.feedback < 2 ? ' / ' + (pool.feedback ? pool.second : pool.first) + ' 万' : ''}
                    {pool.feedback > 0 ? '（+' + pool.feedback + '）' : ''}
                    {pool.search ? ' · 搜索反馈 +1' : ''}
                    {pool.shared ? ' · 联合研究 +1' : ''}
                    {pool.lab ? ' · 研发中心 +1' : ''}
                    {pool.spent ? ' · 已用 ' + pool.spent : ''}
                  </small>
                )}
                <div className="allocation">
                  {d.data.map((x, i) => (
                    <span key={i} style={{ flex: x, background: dataColors[i] }} />
                  ))}
                  {free > 0 && <span style={{ flex: free }} />}
                </div>
                <div className="mix-grid">
                  {DATA.map((x, i) => (
                    <div key={x}>
                      <span style={mark(dataColors[i])} className="color">
                        {x}
                      </span>
                      <Numeric
                        value={d.data[i]}
                        label={x}
                        max={d.data[i] + Math.max(0, free)}
                        set={(v) => {
                          const data: Quad = [...d.data]
                          data[i] = v
                          change({ data })
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
              {me.faction === 16 && <small className={longText(me,d) ? 'mint' : ''}>
                长文处理 · {longText(me,d) ? '语言 +6 · 单位服务成本 +10%' : `文本 ${d.data[1]} / 6 份`}{' '}
                <Tooltip title="长文处理">投入至少 6 份文本数据，语言能力提高 6 分，模型更受搜索和办公客户欢迎。单位服务成本提高 10%，长文缓存可减免这笔附加成本。</Tooltip>
              </small>}
              {me.faction === 29 && <small className={specialist(me,d) ? 'mint' : ''}>
                专业语料 · {specialist(me,d) ? '推理 +2' : `审校 ${d.data[3]} / 3 份`}{' '}
                <Tooltip title="专业语料">投入至少 3 份审校数据，推理能力额外提高 2 分。</Tooltip>
              </small>}
              {me.faction === 18 && d.sector === 2 && <small>
                开源版基础训练成本 −20% · 每次入选社区项目，品牌 +4 <Tooltip title="创意内容模型">只有开源版享受基础训练费折扣。社区每采用一次你的创意内容模型，你在该领域的品牌值就提高 4 点。</Tooltip>
              </small>}
              {me.faction === 22 && d.license === 'private' && <small>
                可靠性 +4 · 检索增强省 2 点算力 <Tooltip title="私有部署与知识库">检索增强无需额外算力。从发布后的下一轮起，每个在售版本可更新一次知识库。</Tooltip>
              </small>}
              <BasePicker key={d.sector} bases={bases} design={d} share={one.share} select={(base) => change({ base })} />
              </>}
            </div>
            <div className="panel studio-summary stack">
              <div className={tender ? 'spread tender-preview' : 'spread'}>
                <h3>发布预演 <small>按当前竞品估算</small></h3>
                <Tooltip
                  title={tender ? tender.client + ' · 采购要求' : buyer.buyer.name + ' · 客户需求'}
                  label={<><Target size={15} />{tender ? tender.client + ' · 偏好' + LICENSE[tender.bonus].name : buyer.buyer.name}</>}
                >
                  {tender && <>通用评测 ≥ {tender.threshold}，偏好{LICENSE[tender.bonus].name}。投标分差按已知对手未让价估算。同分抽签。<br />{buyer.buyer.name} · </>}
                  {buyer.buyer.info}
                  {offer && <>匹配达标，旗舰可加价至 ¥{offer}。</>}
                  <br />{STATS.map((x, i) => x + ' ' + buyer.weights[i] + '%').join(' · ')}
                  <br />虚线越靠外，客户越看重这项能力。模型能力满刻度为 120。
                </Tooltip>
                {old ? (
                  <em className={'pill amber' + (reviewLabel && !serviceChange ? ' renewal' : '')} title={['替换 ' + old.name, serviceChange, renewal?.reason].filter(Boolean).join(' · ')}>
                    {serviceChange || reviewLabel ? <>换代 · {serviceChange || reviewLabel}</> : <>换代<span> · {old.name}</span></>}
                  </em>
                ) : (
                  <em className="pill mint">新领域</em>
                )}
              </div>
              <div className="preview-chart">
                <div className="radar-view">
                  <Radar stat={model.stat} weights={buyer.weights} previous={old?.stat} target />
                  <div className="radar-key">
                    <span>本代</span><span>客户需求</span>{old && <span>上代</span>}
                  </div>
                </div>
                <div className="score-pair">
                  <div>
                    <small><Term id="generalScore" /></small>
                    <strong>{model.quality.toFixed(1)}</strong>
                  </div>
                  <div>
                    <small><Term id="clientFit" /></small>
                    <strong className="mint">{match.toFixed(1)}</strong>
                  </div>
                  {tender ? (
                    <div className="tender-target" aria-live="polite">
                      <small className={gap > 0 ? 'amber' : 'mint'}>采购要求 {tender.threshold}</small>
                      {gap > 0 && <b className="amber">还差 {n1(gap)} 分</b>}
                      {bid && <small className={bid.tone}>{bid.text}</small>}
                    </div>
                  ) : (
                    <div>
                      <small>行业基线</small>
                      <strong className="muted">{marketBaseline(g).toFixed(1)}</strong>
                    </div>
                  )}
                </div>
              </div>
              <div className="segments licensing">
                {(Object.keys(LICENSE) as License[]).map((v) => {
                  const I = licenseIcons[v]
                  return (
                    <button
                      key={v}
                      className={d.license === v ? 'on' : ''}
                      aria-pressed={d.license === v}
                      onClick={() => change({ license: v })}
                    >
                      <I size={15} />
                      {LICENSE[v].name}
                    </button>
                  )
                })}
              </div>
              {me.faction === 11 && me.pivot === 0 && (operation ? (
                <label className="bid-option">
                  <input type="checkbox" checked={!!d.operation} disabled={d.data[2] < 2}
                    onChange={e => change({ operation: e.target.checked ? true : undefined })} />
                  <span>操作训练 · 推理 +{me.operationBonus}
                    <small>本轮首款办公或编程模型{d.data[2] < 2 ? ' · 需 2 份逻辑数据' : d.data[3] < 2 ? ' · 审校不足 2 份，可靠性 −4' : ''}</small>
                  </span>
                </label>
              ) : <small>{me.operationBonus ? '操作训练仅限本轮首款办公或编程模型。' :
                '本轮研究语言或推理技术，或完成任一交叉研究，下轮就能做操作训练。'}</small>)}
              {me.faction === 11 && me.pivot === 1 && old?.license === 'private' && (
                <small className={migration ? 'mint' : ''}>
                  GLM 迁移折扣 {migration ? '15%' : '0%'}{model.migrated && ' · 额外保留 16% 老客户'}{' '}
                  <Tooltip title="GLM 迁移">在「专家微调」中选本领域在售的私有部署版作基础模型，换代为商业 API 时基础训练成本再降 15%。若旧版已认证，迁移当轮还可额外留住上轮 16% 的客户，每个领域限一次。</Tooltip>
                </small>
              )}
              {me.faction === 19 && me.pivot === 0 && localDevice(d) && (
                <small className={model.adapted ? 'mint' : ''}>
                  {model.adapted ? '跨领域适配 · 省 1 点行动 · 可靠性免扣 2 分' :
                    adaptedBase ? '可继续训练，无法再省行动点' : '跨领域适配可省 1 点行动'}{' '}
                  <Tooltip title="跨领域适配">用其他领域的自研微型或端侧模型作基础模型，可省 1 点行动，并免去 2 分的可靠性扣减。每轮和每个基础模型各限一次。免费适配版不能再次享受优惠。</Tooltip>
                </small>
              )}
              {me.faction === 19 && me.pivot === 1 && old && cloudServer(old) && me.privateCloud !== undefined &&
                !me.models.some(m => m.id !== old.id && cloudServer(m)) &&
                <small className="amber">换代后端云协同暂停，需有已认证的大型或旗舰商业 API 才能恢复。</small>}
              <div className={'launch-risk' + (risk ? ' at-risk' : '')}>
                {risk ? <TriangleAlert size={16} /> : <ShieldCheck size={16} />}
                <b>事故率 {risk}%</b>
                {surcharge && <span className="danger">审查 +12M</span>}
                <Tooltip title="可靠性与发布事故">
                  这款模型的可靠性为 {model.stat[4]} 分，今年的认证线为 {line} 分。
                  {model.size < 2 ? '微型和标准模型即使没达到认证线，发布时也不会出事故。'
                    : me.faction === 4 && model.license === 'private' ? 'Anthropic 的私有部署模型即使没达到认证线，发布时也不会出事故。'
                    : risk ? <>
                      发布当轮有 {risk}% 的概率因回答错误引发事故。发生事故时，你会失去 5 点声誉，各领域的品牌值都会降低 6 点。
                      可靠性再提高 {line - model.stat[4]} 分就能避免事故。增加审校数据可以提高可靠性。
                      {g.industry.phase === 'bubble' && ' 泡沫期的基础风险增加 5 个百分点。'}
                      {me.center === 'review' && ' 评测中心使事故率减半。'}
                    </> : '可靠性达标，发布不会出事故。认证需另行申请。'}
                  {surcharge && ' 前沿审查已计入 12M 附加费。'}
                  {me.faction === 4 && old?.certified && ' 换代复审费减半。'}
                </Tooltip>
              </div>
              <div className="price-line">
                <span>
                  报价 <b>¥{d.price}</b>
                </span>
                <input
                  type="range"
                  aria-label="发布报价"
                  min="3"
                  max="28"
                  value={d.price}
                  onChange={(e) => change({ price: +e.target.value })}
                />
                <QuoteWarning sector={model.sector} value={model.price}>
                  {premium ? <FlagshipQuote reference={sector.price} limit={premium} /> : <small>参考 ¥{sector.price}</small>}
                </QuoteWarning>
                <Tooltip title={LICENSE[d.license].name + ' · 收入与成本'} label="许可">
                  {LICENSE[d.license].note}
                  <br />收入 ¥{priceRate(model, fx).toLocaleString('zh-CN')}/次　成本 ¥{n1(serviceRate(model, fx))}/次
                </Tooltip>
              </div>
              <div className="estimate">
                <div>
                  <small>{extra && !listedShortfall ? '含补租 ' + money(Math.ceil(extra * g.env.spot)) : '训练算力'}</small>
                  <b className={extra ? 'amber' : ''}>{model.compute} 点</b>
                </div>
                <div><small>预计份额</small><b>{one.share}%</b></div>
                <div><small>预计用户</small><b>{one.units} 万</b></div>
                <div>
                  <small>{separateProfit ? '营业利润变化' : <Term id="contribution" />}</small>
                  <b className={estimate < 0 ? 'danger' : 'mint'}>{signed(estimate)}M</b>
                </div>
              </div>
              <div className={'payback' + (gain < 0 ? ' danger' : '')}>
                {old ? <span>换代利润变化 <b>{signed(gain)}M / 轮</b></span>
                  : separateProfit && <span><Term id="contribution" /> <b>{signed(gain)}M / 轮</b></span>}
                {serviceChange && reviewLabel && <span className="inline amber">{reviewLabel}</span>}
                <Tooltip title="回本估算" label={gain > 0
                  ? <>约 {payback} 轮回本{payback > remaining && <span className="amber"> · {episode ? '挑战' : '本季'}剩 {remaining} 轮</span>}</>
                  : <span className={gain < 0 ? 'danger' : ''}>预计无法回本</span>}>
                  {old ? '按换代后每轮新增的利润计算。' : '新领域按每轮预计产品贡献计算。'}中标收入另计。
                  {gain > 0 ? <>
                    含本轮还剩 {remaining} 轮。按当前收益估算，约 {payback} 轮收回训练成本。
                    {payback > remaining && (episode ? '仅靠产品收益，挑战内难回本。' : '仅靠产品收益，本季难回本。')}
                    {renewal && (renewal.reason ? renewal.reason + '。' :
                      <>若同时重新认证，合计 {money(model.cost + renewal.cost)}，按相同增收约 {Math.ceil((model.cost + renewal.cost) / gain)} 轮回本。</>)}
                  </> : <>{old ? '换代后营业利润没有增加' : gain < 0 ? '预计产品贡献为负' : '预计收支持平'}，按当前收益无法收回训练成本。可调整报价或模型规模。</>}
                </Tooltip>
              </div>
              {listedShortfall && <small className="amber">缺 {extra} 点算力，挂牌后无法补租。</small>}
              {leased && !leased.error && (
                <div className="spread lease-choice">
                  <small>缺 {extra} 点 · 短租加发布共 {money(round(me.cash - leased.me.cash))}</small>
                  <ShortLease after={() => setDraft(d)} />
                </div>
              )}
              {ctx.watchId && valid && !error && <ResearchPreview design={a.design} />}
              <button data-silent className="primary launch" {...blocked} onClick={launch}>
                <span>训练并发布</span>
                <b className="inline">{money(model.cost)}<ActionCost ap={actionCost(a, g, me, plan.rows)} /></b>
              </button>
            </div>
          </div>
        </>
      ) : (
        <ModelArchive key={tab} publicOnly={tab === 'library'} fresh={fresh} />
      )}
    </div>
  )
}
function ModelArchive({
  publicOnly,
  fresh,
}: {
  publicOnly: boolean
  fresh: (sector: number, size?: number) => Design
}) {
  const { me, g, go, setDraft, locked, view } = useGame()
  const [owner, filter] = useState(publicOnly ? -1 : me.id)
  const [sector, narrow] = useState(view.index ?? -1)
  const [needle, search] = useState(''),
    [selected, select] = useState('')
  const all = g.companies
    .flatMap((c) => {
      const current = c.id === me.id ? me : c
      return [...current.models, ...current.retired]
    })
    .sort(
      (a, b) =>
        b.released - a.released ||
        Number(b.owner === me.id) - Number(a.owner === me.id) ||
        b.quality - a.quality
    )
  const accessible = new Set(openBases(g, me).map((m) => m.id))
  const matches = all.filter(
    (m) =>
      (!publicOnly || (m.license === 'open' && accessible.has(m.id))) &&
      (owner < 0 || m.owner === owner) &&
      (sector < 0 || m.sector === sector) &&
      m.name.toLocaleLowerCase().includes(needle.trim().toLocaleLowerCase())
  )
  const focused = all.find((m) => m.id === selected) ?? matches[0]
  const modelById = new Map(all.map((m) => [m.id, m]))
  const parent = focused?.base ? modelById.get(focused.base) : undefined
  const descendants = focused ? all.filter((m) => m.base === focused.id) : []
  const actor = focused && g.companies[focused.owner],
    own = focused?.owner === me.id
  const shown = focused && (own || focused.license === 'open') && focused.provider === undefined
  const version = (m: Model) =>
    m.retired !== undefined ? '已下架' : m.released === g.turn && !g.finish ? '计划中' : '在售'
  function derive(m: Model, recipe = false) {
    const d = fresh(m.sector, 1)
    if (recipe)
      Object.assign(d, {
        size: m.size,
        arch: m.arch,
        method: m.method,
        data: [...m.data],
        license: m.license,
        price: m.price,
        base: m.base,
      })
    else d.base = m.id
    d.name = suggestedName(g, me, d)
    setDraft(d)
    go('model', 'custom')
  }
  function trace(m: Model) {
    return (
      <button key={m.id} className="lineage-row" onClick={() => select(m.id)}>
        <Brand f={g.companies[m.owner].faction} size={26} />
        <span>
          <b>{m.name}</b>
          <small>
            {g.companies[m.owner].name} · {turnLabel(g, m.released)}
          </small>
        </span>
        <span className="mono">{m.quality}</span>
        <ChevronRight size={15} />
      </button>
    )
  }
  return (
    <div className="stack version-page">
      <div className="spread">
        <p className="fine">
          {publicOnly ? <>
            <b>衍生训练</b>　基础训练成本 −24% · 算力 −3 点（最低 1 点）{' '}
            <Tooltip title="衍生训练与开放权重">
              自研模型无需开放权重就能使用，也可以选用同行开放的模型。补租费和前沿模型审查费另计。
              <br />开放权重后，同行从下一轮起就能使用你的权重。他们每发布一款基于这些权重的衍生模型，你就能获得生态分和声誉。
            </Tooltip>
          </> : <>自研模型 · 发布后下轮起可用 <Tooltip title="模型谱系与复用">
            自研模型无需开放权重，下架后也能继续使用。选择基础模型或衍生模型可追溯版本来源。
          </Tooltip></>}
        </p>
        <button className="link nowrap" onClick={() => go('model', publicOnly ? 'versions' : 'library')}>
          {publicOnly ? '模型谱系' : '开放权重'} <ArrowRight size={14} />
        </button>
      </div>
      <div className="archive-layout">
        <aside className="version-shelf stack tight">
          <div className="cols two">
            <Field
              label="研发公司"
              value={owner}
              set={(v) => {
                filter(v)
                select('')
              }}
              options={[[-1, '全行业'], ...g.companies.map((c) => [c.id, c.name] as [number, string])]}
            />
            <Field
              label="领域"
              value={sector}
              set={(v) => {
                narrow(v)
                select('')
              }}
              options={[[-1, '全部领域'], ...SECTORS.map((s, i) => [i, s.name] as [number, string])]}
            />
          </div>
          <input
            aria-label="按模型名搜索"
            value={needle}
            maxLength={24}
            onChange={(e) => {
              search(e.target.value)
              select('')
            }}
            placeholder={'按模型名搜索 · ' + matches.length + ' 个版本'}
          />
          <div className="model-index scroller">
            {matches.length ? (
              matches.map((m) => (
                <button
                  key={m.id}
                  data-version={m.id}
                  className={'model-version' + (m === focused ? ' on' : '')}
                  aria-pressed={m === focused}
                  onClick={() => select(m.id)}
                >
                  <Brand f={g.companies[m.owner].faction} size={31} />
                  <span>
                    <b>{m.name}</b>
                    <small>
                      {turnLabel(g, m.released)} · {SECTORS[m.sector].short} · {version(m)}
                    </small>
                  </span>
                  <span className="mono">{m.quality}</span>
                </button>
              ))
            ) : (
              <p className="fine">当前筛选没有找到模型。</p>
            )}
          </div>
        </aside>
        {focused && actor ? (
          <div className="version-main stack" key={focused.id}>
            <section className="panel stack">
              <div className="spread">
                <div className="feature-title">
                  <Brand f={actor.faction} size={39} />
                  <div>
                    <h3 className="wrap-anywhere">{focused.name}</h3>
                    <small>
                      {actor.name} · {turnLabel(g, focused.released)}发布
                      {focused.retired !== undefined ? ' · ' + turnLabel(g, focused.retired) + '下架' : ''}
                    </small>
                  </div>
                </div>
                <strong className="display">{focused.quality}</strong>
              </div>
              <div className="flow">
                <SectorName i={focused.sector} />
                <span className="pill">{version(focused)}</span>
                <span className="pill">{LICENSE[focused.license].name}</span>
                {focused.certified && <span className="pill mint">可靠性认证</span>}
              </div>
              <div className="version-comparison">
                <div>
                  <Radar
                    stat={focused.stat}
                    weights={SECTORS[focused.sector].weights}
                    previous={parent?.stat}
                  />
                  {parent && <small className="amber">虚线为基础模型的能力</small>}
                </div>
                <div className="stack tight">
                  {shown ? (
                    <>
                      <b>
                        {ARCH.find((x) => x.id === focused.arch)!.name} · {SCALE[focused.size]}
                      </b>
                      <small>
                        {METHODS.find((x) => x.id === focused.method)!.name}　·　训练算力 {focused.compute} 点
                      </small>
                      <div className="allocation">
                        {focused.data.map((v, i) => (
                          <span key={i} style={{ flex: v, background: dataColors[i] }} />
                        ))}
                      </div>
                      <small>{focused.data.map((v, k) => DATA[k] + ' ' + v).join('　')}</small>
                    </>
                  ) : (
                    <p className="fine">配置未公开。可比较评测与服务表现。</p>
                  )}
                  <div className="spread">
                    <small>累计服务量</small>
                    <b>{n1(focused.reach)} 万</b>
                  </div>
                  <div className="spread">
                    <small>累计产品贡献 <Tooltip title="累计产品贡献">产品收入减去服务成本（含版本维护费），尚未扣除训练成本。</Tooltip></small>
                    <b className={focused.margin < 0 ? 'danger' : 'mint'}>{signed(focused.margin)}M</b>
                  </div>
                </div>
              </div>
              {focused.provider !== undefined && <small>原作者　{g.companies[focused.provider].name} · <Term id="modelHosting" />收入分成 20%</small>}
              {me.faction === 21 && !own && accessible.has(focused.id) && !locked && (
                <div className="inset stack tight">
                  <b>模型托管 <Tooltip title="模型托管规则">无需训练，直接以商业 API 上架。你承担服务成本，原作者分得收入的 20%。托管模型不能申请认证，也不计入自研成果。上架后可在市场调整报价。</Tooltip></b>
                  <small>预留 {focused.size + 2} 点算力 · 最多 2 个领域 · 原作者分成 20%</small>
                  {me.models.some(m => m.sector === focused.sector) && <small className="amber">上架将替换同领域的在售产品</small>}
                  <Act a={{kind:'listModel',source:focused.id,price:SECTORS[focused.sector].price+2}}>
                    托管上架 {platformFee(me)}M · 报价 ¥{SECTORS[focused.sector].price + 2}
                  </Act>
                </div>
              )}
              {!locked && (
                <div className="flow">
                  {accessible.has(focused.id) && (
                    <button className="primary derive" onClick={() => derive(focused)}>
                      选作基础模型 <GitFork size={16} />
                    </button>
                  )}
                  {own && focused.provider === undefined && focused.released < g.turn && (
                    <button className="subtle copy-recipe" onClick={() => derive(focused, true)}>
                      沿用配置 <Dna size={16} />
                    </button>
                  )}
                  {own && focused.provider === undefined && focused.retired !== undefined && focused.license !== 'open' && (
                    <Act a={{ kind: 'publishArchive', model: focused.id }}>
                      <Archive size={15} />
                      开放旧版
                    </Act>
                  )}
                  {own && focused.retired === undefined && (
                    <Jump to="market" tab="sales" index={focused.sector}>
                      管理产品
                    </Jump>
                  )}
                </div>
              )}
              {own && focused.provider === undefined && focused.retired !== undefined && focused.license !== 'open' && (
                <small>旧版权重一经开放，无法收回。同行下轮起可用，在售版不受影响。</small>
              )}
            </section>
            <section className="panel stack tight">
              <div className="spread">
                <h3 className="inline">
                  <GitFork size={18} />
                  技术来源
                </h3>
                <small>直接衍生 {descendants.length} 款</small>
              </div>
              {parent ? (
                <>
                  <small>基础模型</small>
                  {trace(parent)}
                </>
              ) : (
                <p className="fine">从头训练。</p>
              )}
              {!!descendants.length && (
                <>
                  <div className="subhead">采用这一版本的模型</div>
                  {descendants.map(trace)}
                </>
              )}
            </section>
          </div>
        ) : (
          <Empty
            title={publicOnly ? '没有可复用的开放权重' : '尚未找到版本'}
            detail={
              publicOnly
                ? '你或同行开放模型权重后，从下一轮起就能在这里找到该模型。'
                : '先设计 1 款模型，或切换到其他公司查看。'
            }
          >
            <Jump to="model">设计模型</Jump>
          </Empty>
        )}
      </div>
    </div>
  )
}
