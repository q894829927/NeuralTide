import { useState, useMemo } from 'react'
import {
  Boxes,
  WandSparkles,
  Target,
  Cloud,
  ShieldCheck,
  ArrowRight,
  Dna,
  PencilLine,
  ChevronRight,
  Archive,
  GitFork,
} from 'lucide-react'
import { Act, Jump, useGame } from './game'
import { ResearchPreview } from './Research'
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
  sectorIcons,
  Empty,
  SectorName,
  Brand,
} from './common'
import { recipes, recommendedSector } from '../game/advisor'
import { suggestNames, suggestedName } from '../game/modelNames'
import { STATS, SECTORS, COLORS, LICENSE } from '../game/catalog'
import { round, sum, safeName } from '../game/math'
import type { Design, Five, Quad, License, Model } from '../game/types'
import { customers, weightedAccuracy } from '../game/demand'
import {
  ARCH,
  METHODS,
  SCALE,
  DATA,
  openBases,
  buildModel,
  template,
  parameters,
  toolOk,
  forecast,
  priceRate,
  serviceRate,
} from '../game/economy'
import { turnLabel, yearOf } from '../game/history'
import { barAt } from '../game/world'
import { priceWarning } from '../game/relations'
import { auditLine, feedback, riskFor } from '../game/products'
function Radar({ stat, weights, previous }: { stat: Five; weights: Five; previous?: Five }) {
  const pt = (i: number, r: number) => [
    150 + Math.sin((i * 2 * Math.PI) / 5) * r,
    108 - Math.cos((i * 2 * Math.PI) / 5) * r,
  ]
  const polygon = (s: number[]) => s.map((v, i) => pt(i, Math.min(1, v / 120) * 83).join(',')).join(' ')
  return (
    <svg
      viewBox="0 0 300 220"
      className="radar"
      role="img"
      aria-label={STATS.map((s, i) => s + stat[i]).join('，')}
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
      {previous && (
        <polygon
          points={polygon(previous)}
          fill="none"
          stroke="#ffa26e"
          strokeWidth="1.4"
          strokeDasharray="4 3"
        />
      )}
      <polygon points={polygon(stat)} fill="#66efcf33" stroke="#78eace" strokeWidth="2" />
      {STATS.map((s, i) => {
        const [x, y] = pt(i, 106),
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
const licenseIcons = { api: Cloud, open: GitFork, private: ShieldCheck }
function RecipePicker({
  current,
  pick,
  close,
}: {
  current: Design
  pick: (d: Design) => void
  close: () => void
}) {
  const { g, me, plan, lesson } = useGame(),
    training = lesson?.state === 'active' && !me.models.length,
    client = customers(g)[current.sector]
  const options = useMemo(() => recipes(g, me, current, plan.used), [g, me, current, plan.used])
  return (
    <Modal title="按需配方" superTitle={client.name + '　/　' + client.buyer.name} close={close} wide="wide">
      <div className="stack">
        <p>
          {training
            ? '试试「精简上线」，把钱留给下一轮。想冲击评测或吸引开发者，也可以选另外两种方案。'
            : '按现有技术、资金和对手上轮报价试算。选用后可以继续调整。'}
        </p>
        {options.length ? (
          <div className="cols three recipe-cards">
            {options.map(({ name, reason, d, m, fit, profit, share }) => (
              <section
                className={'panel stack' + (training && name === '精简上线' ? ' training-recipe' : '')}
                key={name}
              >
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
                      <span key={i} style={{ flex: x, background: COLORS[[0, 1, 2, 4][i]] }} />
                    ))}
                  </div>
                  <small>{d.data.map((v, k) => DATA[k] + v).join('　')}</small>
                </div>
                <div className="stack tight">
                  <div className="spread">
                    <span>评测 / 客户匹配</span>
                    <b>
                      {m.quality} / {fit}
                    </b>
                  </div>
                  <div className="spread">
                    <span>训练消耗</span>
                    <b>
                      {m.compute} 点 · {money(m.cost)}
                    </b>
                  </div>
                  <div className="spread">
                    <span>预计赛道份额</span>
                    <b>{share}%</b>
                  </div>
                  <div className="spread">
                    <span>预计利润变化</span>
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
          <p className="note">现有资金不足以覆盖训练。可先承接咨询，或选择可复用的底座。</p>
        )}
        <small>
          各方案的训练预算上限不同。预计利润只计算营业收支，未扣训练费。对手同轮发布和调价会影响结果。
        </small>
      </div>
    </Modal>
  )
}
export function Studio() {
  const ctx = useGame(),
    { g, me, fx, plan, draft, setDraft, view, go, can, submit } = ctx
  const customersBy = customers(g)
  const defaultSector = view.index ?? recommendedSector(g, me)
  const [showPicker, show] = useState(false)
  const [naming, askName] = useState(false)
  const bases = openBases(g, me)
  const fresh = (sector: number, size = 1, license: License = customersBy[sector].buyer.license): Design => {
    return template(g, me, sector, size, plan.used, license)
  }
  const d = draft || fresh(defaultSector),
    sector = SECTORS[d.sector]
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
    adjust(fresh(i, d.size))
  }
  const name = safeName(d.name, 24)
  const model = buildModel(g, me, { ...d, name }, plan.used, fx)
  const a = { kind: 'launch' as const, design: { ...d, name } }
  const error = can(a),
    match = weightedAccuracy(g, d.sector, model.stat)
  const estimate = forecast(g, { ...me, models: [...me.models.filter((m) => m.sector !== d.sector), model] })
  const one = estimate.sales.find((s) => s.sector === d.sector)!
  const diff = round(estimate.profit - fx.profit),
    pool = feedback(g, me),
    allocated = sum(d.data),
    free = 8 + pool.available - allocated,
    risk = riskFor(g, me, model),
    line = auditLine(g),
    warning = priceWarning(g, me.id, model.sector, model.price),
    surcharge = g.rule === 'review' && d.size === 3 && model.stat[4] < line,
    borrowed = d.base && bases.some((x) => x.id === d.base && x.owner !== me.id)
  const extra = Math.max(0, model.compute - Math.max(0, fx.supply - plan.used))
  const tab = view.tab === 'library' ? 'library' : view.tab === 'versions' ? 'versions' : 'editor'
  function launch() {
    if (submit(a)) {
      setDraft(undefined)
      go('market', 'sales', d.sector)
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
            <small>选择型号，或在工坊直接输入名字。推荐型号随年份、赛道和规模更新。</small>
          </div>
        </Modal>
      )}
      {showPicker && (
        <RecipePicker
          current={d}
          pick={(v) => {
            adjust({ ...v })
            show(false)
          }}
          close={() => show(false)}
        />
      )}
      {tab === 'editor' ? (
        <>
          <div className="segments sector-rail">
            {SECTORS.map((s, i) => {
              const I = sectorIcons[i]
              return (
                <button
                  key={s.name}
                  style={mark(COLORS[i])}
                  onClick={() => setSector(i)}
                  aria-pressed={d.sector === i}
                  className={d.sector === i ? 'on' : ''}
                >
                  <I size={18} />
                  <b>{s.name}</b>
                  <span>{g.env.demand[i]} 万</span>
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
                <button className="minor pick-recipe" onClick={() => show(true)}>
                  <WandSparkles size={15} />
                  按需配方
                </button>
              </div>
              <div className="brief-fit">
                <span className="inline amber">
                  <Target size={16} />
                  {buyer.buyer.name}
                </span>
                <span>{buyer.buyer.info}</span>
                <div className="weight-ribbon">
                  {STATS.map((x, i) => (
                    <span key={x} style={mark(COLORS[i])}>
                      <i />
                      {x} {buyer.weights[i]}%
                    </span>
                  ))}
                </div>
              </div>
              <div className="cols two">
                <Field
                  label="模型架构"
                  value={d.arch}
                  options={ARCH.map((x) => [
                    x.id,
                    x.name + (toolOk(x, me) ? '' : ' · 未研究'),
                    !toolOk(x, me),
                  ])}
                  set={(v) => change({ arch: v })}
                />
                <Field
                  label="训练方法"
                  value={d.method}
                  options={METHODS.map((x) => [
                    x.id,
                    x.name + (toolOk(x, me) ? '' : ' · 未研究'),
                    !toolOk(x, me),
                  ])}
                  set={(v) => change({ method: v })}
                />
              </div>
              <div className="studio-hint fine">
                {ARCH.find((x) => x.id === d.arch)!.desc}　·　{METHODS.find((x) => x.id === d.method)!.desc}。
                <Jump to="research">解锁技术</Jump>
              </div>
              <div className="stack tight">
                <div className="spread">
                  <b>参数规模</b>
                  <small>规模越大，服务成本通常越高</small>
                </div>
                <div className="segments sizes">
                  {SCALE.map((x, i) => (
                    <button key={i} className={d.size === i ? 'on' : ''} onClick={() => change({ size: i })}>
                      <b>{x}</b>
                      <small className="mono">{parameters(g, i)}</small>
                    </button>
                  ))}
                </div>
              </div>
              <div className="stack tight">
                <div className="spread mix-summary">
                  <b>数据配比</b>
                  {!pool.lab && !pool.shared && !pool.search && !pool.spent && (
                    <small className="feedback-hint">
                      历代累计 {pool.reach}万
                      {pool.feedback < 2 ? ' / ' + (pool.feedback ? pool.second : pool.first) + '万' : ''} ·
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
                          : '已分配 ' + allocated + ' 份 · 先减后加'}
                  </small>
                </div>
                {!!(pool.lab || pool.shared || pool.search || pool.spent) && (
                  <small className="feedback-hint">
                    基础 8 份 · 可加 {pool.available} 份{' · '}历代累计 {pool.reach}万
                    {pool.feedback < 2 ? ' / ' + (pool.feedback ? pool.second : pool.first) + '万' : ''}
                    {pool.feedback > 0 ? '（+' + pool.feedback + '）' : ''}
                    {pool.search ? ' · 搜索反馈 +1' : ''}
                    {pool.shared ? ' · 联合研究 +1' : ''}
                    {pool.lab ? ' · 实验室 +1' : ''}
                    {pool.spent ? ' · 已用 ' + pool.spent : ''}
                  </small>
                )}
                <div className="allocation">
                  {d.data.map((x, i) => (
                    <span key={i} style={{ flex: x, background: COLORS[[0, 1, 2, 4][i]] }} />
                  ))}
                  {free > 0 && <span style={{ flex: free }} />}
                </div>
                <div className="mix-grid">
                  {DATA.map((x, i) => (
                    <div key={x}>
                      <span style={mark(COLORS[[0, 1, 2, 4][i]])} className="color">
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
              <Field
                label="复用底座"
                extra={
                  d.base ? (
                    <span className="mint">
                      减 {borrowed && me.faction === 23 ? 4 : 3} 算力，基础费用 ×0.76
                    </span>
                  ) : undefined
                }
                value={d.base || ''}
                options={[
                  ['', '从零训练'],
                  ...bases.map(
                    (x) =>
                      [
                        x.id,
                        (x.owner === me.id
                          ? x.retired == null
                            ? '自研'
                            : '旧版'
                          : g.companies[x.owner].name) +
                          ' · ' +
                          x.name +
                          ' / ' +
                          x.quality,
                      ] as [string, string]
                  ),
                ]}
                set={(v) => change({ base: v || undefined })}
              />
              {d.base && (
                <p className="fine">
                  衍生训练弥补部分能力差距，会损失少量独立创新空间。外部权重会为原作者带来生态贡献。
                </p>
              )}
            </div>
            <div className="panel studio-summary stack">
              <div className="spread">
                <h3>发布预演</h3>
                {old ? (
                  <em className="pill amber">替换 {old.name}</em>
                ) : (
                  <em className="pill mint">新赛道</em>
                )}
              </div>
              <div className="preview-chart">
                <Radar stat={model.stat} weights={buyer.weights} previous={old?.stat} />
                <div className="score-pair">
                  <div>
                    <small>通用评测</small>
                    <strong>{model.quality.toFixed(1)}</strong>
                  </div>
                  <div>
                    <small>客户匹配</small>
                    <strong className="mint">{match.toFixed(1)}</strong>
                  </div>
                  <div>
                    <small>行业基线</small>
                    <strong className="muted">{barAt(yearOf(g)).toFixed(1)}</strong>
                  </div>
                </div>
              </div>
              <div className="segments licensing">
                {(Object.keys(LICENSE) as License[]).map((v) => {
                  const I = licenseIcons[v]
                  return (
                    <button
                      key={v}
                      className={d.license === v ? 'on' : ''}
                      onClick={() => change({ license: v })}
                    >
                      <I size={15} />
                      {LICENSE[v].name}
                    </button>
                  )
                })}
              </div>
              <p className="fine">{LICENSE[d.license].note}</p>
              {model.size >= 2 && (
                <div className={'launch-risk' + (risk ? ' at-risk' : '')}>
                  <div className="spread">
                    <b>事故率 {risk}%</b>
                    <span>
                      可信 {model.stat[4]} · 认证线 {line}
                    </span>
                  </div>
                  {risk > 0 && (
                    <small>
                      增配审校数据，可信达标后免事故。
                      {g.industry.phase === 'bubble' ? '泡沫期风险增加 5 个百分点。' : ''}同轮认证可免事故。事故会扣 5
                      声誉和各赛道 6 品牌。
                    </small>
                  )}
                  {surcharge && <small>前沿审查 · 训练费已含 12M 附加费</small>}
                  {me.faction === 4 && old?.certified && <small>换代复审费减半</small>}
                </div>
              )}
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
                <small>参考 ¥{sector.price}</small>
              </div>
              {warning && <p className="fine amber">{warning}</p>}
              <div className="estimate stack tight">
                <div className="spread">
                  <span>训练算力</span>
                  <b className={extra ? 'amber' : ''}>
                    {model.compute} 点{extra ? ' · 补租 +' + money(Math.ceil(extra * g.env.spot)) : ''}
                  </b>
                </div>
                <div className="spread">
                  <span>单价净额 / 服务成本</span>
                  <b>
                    ¥{n1(priceRate(model, fx))} / ¥{n1(serviceRate(model, fx))}
                  </b>
                </div>
                <div className="spread">
                  <span>预计赛道份额 / 营业利润变化</span>
                  <b>
                    {one.share}%　<span className={diff < 0 ? 'danger' : 'mint'}>{signed(diff)}M</span>
                  </b>
                </div>
              </div>
              <small className="plan-audience">
                按公开竞品估算约 {one.units} 万用户，实际随同轮竞争变化。
              </small>
              {ctx.watchId && valid && !error && <ResearchPreview design={a.design} />}
              <button data-silent className="primary launch" disabled={!!error || !valid} onClick={launch}>
                <span>{error || '训练并发布'}</span>
                <b>{money(model.cost)}　·　1 行动</b>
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
  const shown = focused && (own || focused.license === 'open')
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
    go('model')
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
          {publicOnly
            ? '公开后的下一轮可用于衍生。复用可节省 3 点训练算力，基础训练费用减少 24%，并让原作者获得生态与声誉。'
            : '在售与历代版本均保留。选择底座或衍生品追溯技术来源，旧版本下架后仍可复用。'}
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
              label="赛道"
              value={sector}
              set={(v) => {
                narrow(v)
                select('')
              }}
              options={[[-1, '全部赛道'], ...SECTORS.map((s, i) => [i, s.name] as [number, string])]}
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
                {focused.certified && <span className="pill mint">可信认证</span>}
              </div>
              <div className="version-comparison">
                <div>
                  <Radar
                    stat={focused.stat}
                    weights={SECTORS[focused.sector].weights}
                    previous={parent?.stat}
                  />
                  {parent && <small className="amber">虚线为底座能力</small>}
                </div>
                <div className="stack tight">
                  {shown ? (
                    <>
                      <b>
                        {ARCH.find((x) => x.id === focused.arch)!.name} · {SCALE[focused.size]}
                      </b>
                      <small>
                        {METHODS.find((x) => x.id === focused.method)!.name}　·　{focused.compute} 训练算力
                      </small>
                      <div className="allocation">
                        {focused.data.map((v, i) => (
                          <span key={i} style={{ flex: v, background: COLORS[[0, 1, 2, 4][i]] }} />
                        ))}
                      </div>
                      <small>{focused.data.map((v, k) => DATA[k] + ' ' + v).join('　')}</small>
                    </>
                  ) : (
                    <p className="fine">配方未公开。可比较评测与服务表现。</p>
                  )}
                  <div className="spread">
                    <small>累计服务量</small>
                    <b>{n1(focused.reach)} 万</b>
                  </div>
                  <div className="spread">
                    <small>累计营业贡献</small>
                    <b className={focused.margin < 0 ? 'danger' : 'mint'}>{signed(focused.margin)}M</b>
                  </div>
                  <small>营业贡献扣除了服务与版本维护费用，尚未扣训练费。</small>
                </div>
              </div>
              {!locked && (
                <div className="flow">
                  {accessible.has(focused.id) && (
                    <button className="primary derive" onClick={() => derive(focused)}>
                      从此底座衍生 <GitFork size={16} />
                    </button>
                  )}
                  {own && focused.released < g.turn && (
                    <button className="subtle copy-recipe" onClick={() => derive(focused, true)}>
                      复用设计 <Dna size={16} />
                    </button>
                  )}
                  {own && focused.retired !== undefined && focused.license !== 'open' && (
                    <Act a={{ kind: 'publishArchive', model: focused.id }}>
                      <Archive size={15} />
                      公开旧版
                    </Act>
                  )}
                  {own && focused.retired === undefined && (
                    <Jump to="market" tab="sales" index={focused.sector}>
                      管理产品
                    </Jump>
                  )}
                </div>
              )}
              {own && focused.retired !== undefined && focused.license !== 'open' && (
                <small>旧版公开后无法收回，同业下轮可复用。在售版本的许可不变。</small>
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
                  <small>训练底座</small>
                  {trace(parent)}
                </>
              ) : (
                <p className="fine">独立训练，未复用既有权重。</p>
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
            title={publicOnly ? '没有可复用的公开权重' : '尚未找到版本'}
            detail={
              publicOnly
                ? '发布开源模型或等待同行分享，下一轮可在此查看。'
                : '先设计一款模型，或切换到其他公司查看。'
            }
          >
            <Jump to="model">设计模型</Jump>
          </Empty>
        )}
      </div>
    </div>
  )
}
