import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ChevronLeft, ChevronRight, Download, ExternalLink, Library, TableProperties } from 'lucide-react'
import type { Report } from './report'
import type { BatchRow, Tally } from '../tests/history'
import type { Behavior } from '../src/game/chronicle'

const d: Report = JSON.parse(document.getElementById('data')!.textContent!)
const modes = Object.keys(d.policies) as Behavior[]
const indicators = [
  {
    key: 'units',
    name: '大众助手',
    unit: '万',
    target: 2,
    game: '搜索助手赛道年末一轮的用户量，合并商业 API、开源托管和私有部署。',
    scope: '网站访问量会计入重复访问，移动应用流量另计。',
    facts: [
      [
        '2025 年 12 月',
        'ChatGPT 网站访问约 55.18 亿次，Gemini 约 17.35 亿次。',
        'Similarweb',
        'https://www.similarweb.com/blog/insights/marketing-insights/gen-ai-market-winners/',
      ],
      [
        '2026 年 11 月',
        '全球 AI 聊天与工具网站中，ChatGPT 第一，Gemini 第二，Claude 第三。',
        'Similarweb',
        'https://www.similarweb.com/top-websites/ai-chatbots-and-tools/',
      ],
    ],
  },
  {
    key: 'api',
    name: '企业 API',
    unit: 'M',
    target: 5,
    game: '企业办公与科研编程两条赛道的商业 API 全年营收，合计两个半年。',
    scope: '公开调查覆盖企业在各类任务上的大模型 API 支出，游戏仅统计两条赛道。',
    facts: [
      [
        '2025 年度报告',
        '企业大模型 API 支出估算中，Anthropic 约占 40%，OpenAI 约占 27%。',
        'Menlo Ventures',
        'https://menlovc.com/perspective/2025-the-state-of-generative-AI-in-the-enterprise/',
      ],
      [
        '2026 年 9 月节点',
        '企业 API 支出估算中，Anthropic 约占 55%，OpenAI 约占 31%，Google 约占 9%。',
        'Menlo Ventures',
        'https://menlovc.com/perspective/2026-the-state-of-enterprise-ai/',
      ],
    ],
  },
  {
    key: 'forks',
    name: '开源衍生',
    unit: '款',
    target: 6,
    game: '从开局到该年末，其他七家公司在本公司的开放版本上训练并发布的模型总数。',
    scope: '开源平台包含个人和小团队。下方另列独立开发小组的选用次数，便于观察统计范围的影响。',
    facts: [
      [
        '2025 年年中',
        '按 Hugging Face 的回顾，Qwen 已成为衍生模型最多的底座系列。',
        'Hugging Face',
        'https://huggingface.co/blog/huggingface/one-year-since-the-deepseek-moment-blog-3',
      ],
      [
        '2026 年 11 月',
        'Qwen 仍是开发者最常用的衍生底座，衍生模型已超过 18 万。',
        'Hugging Face',
        'https://huggingface.co/blog/huggingface/state-of-os-hf-fall-2026',
      ],
    ],
  },
  {
    key: 'cards',
    name: '显卡供应',
    unit: '批',
    target: 0,
    game: '参赛公司从开局到该年末向同行和外部客户累计售出的显卡批次，剔除自用。',
    scope: '产业研究观察主要硬件供应商，游戏按经手交易的卖家记账。每批的算力随代际变化。',
    facts: [
      [
        '2025 年 8 月',
        'Omdia 将 NVIDIA 列为数据中心 AI 芯片市场的主导厂商。',
        'Omdia',
        'https://omdia.tech.informa.com/pr/2025/aug/ai-data-center-chip-market-to-hit-286bn-growth-likely-peaking-as-custom-asics-gain-ground',
      ],
      [
        '2026 年 10 月',
        'TrendForce 的 AI 服务器研究仍将 NVIDIA 列为领先供应商。',
        'TrendForce',
        'https://www.trendforce.com/research/download/RP261030IA3',
      ],
    ],
  },
] as const
type Year = 'y25' | 'y26'
type SetId = 'sample' | 'holdout'
type Group = { mode: Behavior; year: Year; rows: BatchRow[] }
type Column =
  'units' | 'api' | 'forks' | 'cards' | 'community' | 'allForks' | 'yearly' | 'peer' | 'external' | 'newForks'
type Reading = Tally & { newForks: number[] }
const fieldNames: Record<Column, string> = {
  units: '搜索用户（万）',
  api: '企业 API（M）',
  forks: '同行衍生（款）',
  cards: '累计销量（批）',
  community: '社区衍生（次）',
  allForks: '合计衍生',
  yearly: '当年销量（批）',
  peer: '卖给同行（批）',
  external: '卖给外部客户（批）',
  newForks: '2026 新增同行衍生（款）',
}
const n = (x: number) => x.toLocaleString('zh-CN', { maximumFractionDigits: 1 })
const pct = (num: number, total: number) => (total ? n((100 * num) / total) + '%' : '—')
const fmt = (k: Year) => (k === 'y25' ? 2025 : 2026)
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
const top = (a: number[]) => {
  const hi = Math.max(...a)
  return hi === 0 ? -2 : a.filter((x) => x === hi).length === 1 ? a.indexOf(hi) : -1
}
function tally(row: BatchRow, k: Behavior, year: Year): Reading {
  const prev = (k === 'hold' ? row.history : row[k]).y25
  if (year === 'y25') return { ...prev, newForks: [] }
  const current = k === 'hold' ? row.history.hold! : row[k].y26
  return { ...current, newForks: current.forks.map((count, i) => count - prev.forks[i]) }
}
const measures = ({ rows, mode, year }: Group) => rows.map((r) => tally(r, mode, year))
function summarize(values: Tally[]) {
  const hits = values.map((row) => indicators.map((col) => top(row[col.key]) === col.target))
  return {
    hits,
    lead: indicators.map((_, j) => hits.filter((r) => r[j]).length),
    bins: [0, 1, 2, 3, 4].map((i) => hits.filter((r) => r.filter(Boolean).length === i).length),
  }
}
const firm = (i: number) => d.firms[i].name
function Color({ i }: { i: number }) {
  return (
    <span className="firm">
      <i style={{ background: d.firms[i].color }} />
      {firm(i)}
    </span>
  )
}
function Source({ url, children }: { url: string; children: string }) {
  return (
    <a className="outside" href={url} target="_blank" rel="noopener noreferrer">
      {children} <ExternalLink size={12} />
    </a>
  )
}
function Rank({ values, col }: { values: Reading[]; col: Column }) {
  const rows = values.map((x) => x[col])
  const leaders = rows.map(top)
  const counts = (i: number) => leaders.filter((x) => x === i).length
  const ranking = d.firms
    .map((f, i) => {
      const runs = counts(i)
      const mean = sum(rows.map((r) => r[i])) / rows.length
      const amount = sum(rows.map((r) => r[i])),
        total = sum(rows.map(sum))
      return { i, f, runs, mean, share: pct(amount, total) }
    })
    .sort((a, b) => b.runs - a.runs || b.mean - a.mean)
  const ties = counts(-1),
    none = counts(-2)
  return (
    <div className="rank">
      <div className="rankrow hdr">
        <span>公司</span>
        <span>独占第一的局数</span>
        <span>场均数值</span>
        <span>总量占比</span>
      </div>
      {ranking.map(({ i, f, runs, mean, share }) => (
        <div key={i} className="rankrow">
          <Color i={i} />
          <div className="bars">
            <span className="meter">
              <i style={{ width: pct(runs, rows.length), background: f.color }} />
            </span>
            <b>{runs}</b>
          </div>
          <span>{n(mean)}</span>
          <span>{share}</span>
        </div>
      ))}
      <div className="footnote">
        并列首位 {ties} 局　·　全体为零 {none} 局　·　总量占比按该公司跨局合计 ÷ 八家公司跨局合计计算。
      </div>
    </div>
  )
}
function Comparisons({ rows, mode, year }: Group) {
  const rest = modes.filter((m) => year === 'y26' || m !== 'hold')
  const total = rows.length
  const benchmark = summarize(measures({ rows, mode: 'auto', year })).hits
  const prev = summarize(measures({ rows, mode: 'history', year: 'y25' })).hits
  const turn = summarize(measures({ rows, mode: 'hold', year: 'y26' })).hits
  const now = summarize(measures({ rows, mode: 'history', year: 'y26' })).hits
  const changes = (next: boolean[][], base: boolean[][], j: number) => [
    next.filter((r, k) => r[j] && !base[k][j]).length,
    next.filter((r, k) => !r[j] && base[k][j]).length,
  ]
  const selected = summarize(measures({ rows, mode, year })).hits
  return (
    <section id="compare">
      <div className="heading">
        <div>
          <div className="kicker">02　/　同一批世界</div>
          <h2>改变经营方式，谁更常领先？</h2>
        </div>
        <p>
          {fmt(year)} 年末 · 每种走法各 {total} 局
        </p>
      </div>
      <p>每一列统计现实参照公司独占该项第一的局数。末列要求四家公司在同一局分别居首。</p>
      <div className="tablebox">
        <table>
          <thead>
            <tr>
              <th>此前的经营方式</th>
              {indicators.map((s) => (
                <th key={s.key}>
                  {s.name}
                  <small>{firm(s.target)}</small>
                </th>
              ))}
              <th>四项同时命中</th>
            </tr>
          </thead>
          <tbody>
            {rest.map((m) => {
              const a = summarize(measures({ rows, mode: m, year }))
              return (
                <tr key={m} className={mode === m ? 'selected' : ''}>
                  <th>{d.policies[m][0]}</th>
                  {a.lead.map((v, i) => (
                    <td key={i}>{v}</td>
                  ))}
                  <td>{a.bins[4]}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <details>
        <summary>逐局配对，区分新增与失去的第一名</summary>
        <div className="detail">
          <p>
            下表的「新增 / 失去」比较同一世界的两次结果。例如 10 / 4 表示 10 局从未独占第一变为独占第一，另有
            4 局失去独占第一。
          </p>
          <div className="tablebox">
            <table>
              <thead>
                <tr>
                  <th>配对方式</th>
                  {indicators.map((s) => (
                    <th key={s.key}>{s.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    [d.policies[mode][0] + ' 对比自由经营', selected, benchmark],
                    ['里程碑组从 2025 到 2026', now, prev],
                    ['2026 年继续里程碑对比转为自由经营', now, turn],
                  ] as [string, boolean[][], boolean[][]][]
                ).map(([label, next, base]) => (
                  <tr key={label}>
                    <th>{label}</th>
                    {indicators.map((x, j) => (
                      <td key={x.key}>{changes(next, base, j).join(' / ')}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </details>
      <details>
        <summary>五种走法分别做了什么</summary>
        <div className="detail">
          {modes.map((m) => (
            <p key={m}>
              <b>{d.policies[m][0]}　</b>
              {d.policies[m][1]}
            </p>
          ))}
        </div>
      </details>
    </section>
  )
}

function download(rows: BatchRow[], year: Year, mode: Behavior) {
  const cols = (Object.keys(fieldNames) as Column[]).filter((k) => year === 'y26' || k !== 'newForks')
  const lines = [
    [
      '种子',
      '年末',
      '经营方式',
      '公司',
      ...cols.map((k) => fieldNames[k]),
      '外部经销商售出（每局合计）',
    ].join(','),
  ]
  for (const x of rows)
    for (const [j, c] of d.firms.entries()) {
      const a = tally(x, mode, year)
      lines.push(
        [
          x.seed,
          fmt(year),
          d.policies[mode][0],
          c.name,
          ...cols.map((k) => a[k][j]),
          j === 0 ? a.outside : '',
        ].join(',')
      )
    }
  const url = URL.createObjectURL(
    new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  )
  const el = document.createElement('a')
  el.href = url
  el.download = fmt(year) + '-' + d.policies[mode][0] + '-' + rows[0].seed + '.csv'
  el.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

function Inspect({ rows, mode, year, changeMode }: Group & { changeMode: (mode: Behavior) => void }) {
  const [pos, select] = useState(0),
    [target, change] = useState(rows[0].seed)
  const [filter, refine] = useState(-1)
  const [failed, only] = useState(false)
  const row = rows[pos],
    t = tally(row, mode, year)
  const stepMode = mode === 'hold' ? 'history' : mode
  const through = mode === 'hold' ? 2025 : fmt(year)
  const marks = rows.map((a) => a[stepMode].milestones)
  const steps = d.steps.flatMap((s, i) =>
    s.year <= through && mode !== 'auto'
      ? [
          {
            ...s,
            i,
            good: marks.filter((b) => b[i] === '1').length,
            prior: marks.filter((b) => b[i] === '2').length,
            miss: marks.filter((b) => b[i] === '0').length,
            outcome: Number(row[stepMode].milestones[i]),
          },
        ]
      : []
  )
  const visible = steps.filter((s) => (filter === -1 || s.firm === filter) && (!failed || s.outcome === 0))
  const go = (i: number) => {
    if (i >= 0 && i < rows.length) {
      select(i)
      change(rows[i].seed)
    }
  }
  const index = rows.findIndex(
    (x) => x.seed === target.trim().toLowerCase() || x.seed === 'history-' + target.trim()
  )
  const cols: Column[] = ['units', 'api', 'forks', 'community', 'peer', 'external', 'cards']
  if (year === 'y26') cols.splice(3, 0, 'newForks')
  const leads = cols.map((k) => top(t[k]))
  const labels = ['未完成', '完成', '提前完成']
  const countMatches = (t: Tally) => indicators.filter((col) => top(t[col.key]) === col.target)
  const matches = countMatches(t)
  const alternatives = modes.filter((k) => k !== 'hold' || year === 'y26')
  const closest = (policy: Behavior) => {
    const scores = rows.map((r, i) => {
      const u = tally(r, policy, year)
      const steps =
        policy === 'auto'
          ? 0
          : d.steps.filter(
              (x, j) =>
                x.year <= (policy === 'hold' ? 2025 : fmt(year)) &&
                r[policy === 'hold' ? 'history' : policy].milestones[j] !== '0'
            ).length
      return { policy, i, matches: countMatches(u).length, steps }
    })
    return scores.sort((a, b) => b.matches - a.matches || b.steps - a.steps || a.i - b.i)[0]
  }
  const similar = closest(mode)
  const best = alternatives
    .map(closest)
    .sort((a, b) => b.matches - a.matches || b.steps - a.steps || a.i - b.i)[0]
  const substitution = d.substitutes[row.seed]
  return (
    <section id="inspect">
      <div className="heading">
        <div>
          <div className="kicker">03　/　逐局查看</div>
          <h2>接手这一局</h2>
        </div>
        <button className="tool" onClick={() => download(rows, year, mode)}>
          <Download size={15} />
          导出这 {rows.length} 局的 CSV
        </button>
      </div>
      <div className="examples">
        <button className="tool" onClick={() => go(similar.i)}>
          本组最接近　{rows[similar.i].seed} · {similar.matches} 项
        </button>
        <button
          className="tool"
          onClick={() => {
            changeMode(best.policy)
            go(best.i)
          }}
        >
          所有走法中最接近　{d.policies[best.policy][0]} · {rows[best.i].seed} · {best.matches} 项
        </button>
      </div>
      <div className="seedbar">
        <button className="tool" onClick={() => go(pos - 1)} disabled={!pos} aria-label="上一个世界">
          <ChevronLeft size={17} />
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            go(index)
          }}
        >
          <input
            aria-label="世界种子"
            value={target}
            onChange={(e) => change(e.target.value)}
            maxLength={24}
          />
          <button disabled={index < 0}>查看</button>
        </form>
        <button
          className="tool"
          onClick={() => go(pos + 1)}
          disabled={pos === rows.length - 1}
          aria-label="下一个世界"
        >
          <ChevronRight size={17} />
        </button>
        <span>{index < 0 ? '请输入本组种子或数字编号' : pos + 1 + ' / ' + rows.length}</span>
      </div>
      <p className="seedpath">
        主菜单 → 年代开局 → {fmt(year)} 年末 → {d.policies[mode][0]} → 输入 <b>{row.seed}</b>，从{' '}
        {fmt(year) + 1} 年开始经营。
      </p>
      <div className="matchline">
        <b>对上 {matches.length} / 4 项</b>
        {indicators.map((c, j) => {
          const v = top(t[c.key])
          return (
            <span key={j} className={v === c.target ? 'matched' : ''}>
              {c.name}　{v === -1 ? '并列' : v === -2 ? '全为零' : firm(v)}
              {v === c.target ? ' ✓' : ''}
            </span>
          )
        })}
      </div>
      <div className="tablebox">
        <table className="world">
          <thead>
            <tr>
              <th>公司</th>
              {cols.map((k) => (
                <th key={k}>{fieldNames[k]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.firms.map((x, j) => (
              <tr key={x.name}>
                <th>
                  <Color i={j} />
                </th>
                {cols.map((k, h) => (
                  <td className={leads[h] === j ? 'peak' : ''} key={k}>
                    {n(t[k][j])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="footnote">
        橙色数字表示该项独占第一。外部经销商另售 {t.outside} 批。游戏中用「公司历程」查看本公司的里程碑。
      </p>
      {steps.length > 0 && (
        <details className="stepdetails">
          <summary>
            <Library size={17} />
            核对 {steps.length} 项行动与出处　·　此局达成 {steps.filter((s) => s.outcome !== 0).length} 项
          </summary>
          <div className="detail">
            <div className="inline">
              <select aria-label="筛选公司" value={filter} onChange={(e) => refine(+e.target.value)}>
                <option value="-1">所有公司</option>
                {d.firms.map((f, i) => (
                  <option key={f.name} value={i}>
                    {f.name}
                  </option>
                ))}
              </select>
              <label>
                <input type="checkbox" checked={failed} onChange={(e) => only(e.target.checked)} />{' '}
                只看此局未完成
              </label>
              <span>{visible.length} 项</span>
            </div>
            <p>
              首列日期为安排操作的半年。上半年没完成的研究、供货、合作和发布可在同年下半年补做。每局抽换八项技术，若原研究被替换，表里会标出该位置的技术名称。右侧各列统计本组{' '}
              {rows.length} 局的结果。
            </p>
            <div className="tablebox">
              <table className="steps">
                <thead>
                  <tr>
                    <th>起点</th>
                    <th>公司</th>
                    <th>行业记录与对应操作</th>
                    <th>本局</th>
                    <th>完成</th>
                    <th>提前</th>
                    <th>未完成</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((s) => (
                    <tr key={s.i}>
                      <td>
                        {s.year} {s.half ? '下' : '上'}
                      </td>
                      <th>{firm(s.firm)}</th>
                      <th>
                        <Source url={s.url}>{s.title}</Source>
                        <small>
                          {s.action}
                          {s.outcome === 0 && substitution[s.i] ? '　·　本局改为' + substitution[s.i] : ''}
                        </small>
                      </th>
                      <td className={s.outcome ? '' : 'peak'}>{labels[s.outcome]}</td>
                      <td>{s.good}</td>
                      <td>{s.prior}</td>
                      <td>{s.miss}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </details>
      )}
      {mode === 'strategy' && (
        <details>
          <summary>产品运营组的专项计划与出处</summary>
          <div className="detail">
            <p>达到时间且有对应在售产品后启用，同一家公司的后续计划优先。其余情况沿用电脑的选择。</p>
            {d.campaigns
              .filter((x) => x.year <= fmt(year))
              .map((x) => (
                <p key={x.title}>
                  {x.year} 年{x.half ? '下' : '上'}半年　{firm(x.firm)}　
                  <Source url={x.url}>{x.title}</Source>　{x.action}
                </p>
              ))}
          </div>
        </details>
      )}
    </section>
  )
}
function Story({
  values,
  channel,
  select,
  id,
}: {
  values: Reading[]
  channel: Column
  select: (x: Column) => void
  id: number
}) {
  const details = indicators[id]
  const extra: Column[] =
    id === 3 ? ['cards', 'peer', 'external', 'yearly'] : id === 2 ? ['forks', 'community', 'allForks'] : []
  if (id === 2 && values[0].newForks.length) extra.push('newForks')
  const leads = values.map((t) => top(t[channel]))
  const focus = d.firms
    .map((f, i) => ({ name: f.name, w: leads.filter((j) => i === j).length }))
    .sort((a, b) => b.w - a.w)
  const biggest = focus.filter((x) => x.w === focus[0].w)
  const peer = sum(values.map((x) => x.peer[0])),
    external = sum(values.map((x) => x.external[0]))
  return (
    <div className="plot">
      <div className="subhead">
        <h3>{fieldNames[channel]}</h3>
        {extra.length > 0 && (
          <select aria-label="细分指标" value={channel} onChange={(e) => select(e.target.value as Column)}>
            {extra.map((k) => (
              <option key={k} value={k}>
                {fieldNames[k]}
              </option>
            ))}
          </select>
        )}
      </div>
      <Rank values={values} col={channel} />
      <div className="reading">
        <p>
          {focus[0].w > 0 ? (
            <>
              <strong>{biggest.map((x) => x.name).join('、')}</strong> 独占第一的次数最多，
              {biggest.length > 1 ? '各' : ''}有 {focus[0].w} 局。
            </>
          ) : (
            '这一组没有公司独占第一。'
          )}
          参照公司 {firm(details.target)} 在此项独占第一 {leads.filter((j) => j === details.target).length}{' '}
          局。
        </p>
        {id === 3 && (
          <>
            <div className="shareline">
              <span style={{ width: pct(peer, peer + external) }} />
            </div>
            <div className="legend">
              <span>NVIDIA → 同行　{n(peer)} 批</span>
              <span>NVIDIA → 外部客户　{n(external)} 批</span>
            </div>
            <p>
              {values.filter((x) => x.cards.filter((v) => v > 0).length >= 2).length}{' '}
              局有多家参赛公司卖出显卡。外部经销商向席位另售 {n(sum(values.map((x) => x.outside)))}{' '}
              批。将它纳入销售排名，NVIDIA 有{' '}
              {values.filter((x) => top([...x.cards, x.outside]) === 0).length} 局独占第一。
            </p>
          </>
        )}
        {id === 2 && (
          <p>
            {channel === 'newForks' && '新增量用同一世界 2026 年末的同行衍生总数减去 2025 年末的总数。'}
            社区衍生统计开发小组为项目选用底座的次数。同行与社区合计后，阿里巴巴独占第一{' '}
            {values.filter((x) => top(x.allForks) === 6).length} 局。
          </p>
        )}
      </div>
    </div>
  )
}

function ReportApp() {
  const [mode, changeMode] = useState<Behavior>('history')
  const [year, pickYear] = useState<Year>('y26')
  const [sample, set] = useState<SetId>('holdout')
  const [metric, switchMetric] = useState(0)
  const [column, show] = useState<Column>('units')
  const rows = d[sample],
    total = rows.length
  const group = { mode, year, rows }
  const values = measures(group)
  const { lead, bins } = summarize(values)
  const record = indicators[metric]
  const [date, real, source, url] = record.facts[year === 'y25' ? 0 : 1]
  const reached = sum(rows.map((r) => r.history.milestones.replaceAll('0', '').length))
  const attempts = d.steps.length * total
  const sample26 = d.sample.map((r) => r.history.y26)
  const base = d.firstPass
  const count = sample26.filter((t) => t.cards.filter((n) => n > 0).length > 1).length
  return (
    <>
      <header>
        <div className="frame mast">
          <div className="navmark">
            <span>◩</span> 智潮纪元　/　NEURAL TIDE
          </div>
          <div className="toplinks">
            <a href="#compare">走法对比</a>
            <a href="#inspect">查看种子</a>
            <a href="#method">试验方法</a>
          </div>
        </div>
      </header>
      <main className="frame">
        <div className="intro">
          <div>
            <span className="kicker">产业格局对照　/　2012—2026</span>
            <h1>
              按产业史经营，
              <br />
              谁会领先？
            </h1>
            <p>
              从 2012 年起，八家公司优先完成 {d.steps.length}{' '}
              项研究、发布、供货与合作。用同一批世界换走法，再与公开资料中的领先者比较。
            </p>
          </div>
          <div className="headline" aria-live="polite">
            <span>
              {fmt(year)} 年末 · {d.policies[mode][0]} · {sample === 'sample' ? '调整样本' : '独立复核'}
            </span>
            <div>
              <b>{bins[4]}</b>
              <span> / {total} 局</span>
            </div>
            <strong>四项同时重现</strong>
            <div className="segments">
              {bins.map((v, i) => (
                <span key={i} className={'grade grade' + i} style={{ width: pct(v, total) }} />
              ))}
            </div>
            <div className="bins">
              {bins.map((v, i) => (
                <span key={i}>
                  <i className={'grade grade' + i} />
                  {i} 项　{v}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="filters">
          <div className="year">
            {(['y25', 'y26'] as Year[]).map((k) => (
              <button
                key={k}
                aria-pressed={k === year}
                onClick={() => {
                  if (k === 'y25' && mode === 'hold') changeMode('history')
                  if (k === 'y25' && column === 'newForks') show('forks')
                  pickYear(k)
                }}
              >
                {fmt(k)} 年末
              </button>
            ))}
          </div>
          <select value={mode} aria-label="经营方式" onChange={(e) => changeMode(e.target.value as Behavior)}>
            {modes
              .filter((x) => x !== 'hold' || year === 'y26')
              .map((x) => (
                <option key={x} value={x}>
                  {d.policies[x][0]}
                </option>
              ))}
          </select>
          <select value={sample} aria-label="样本" onChange={(e) => set(e.target.value as SetId)}>
            <option value="holdout">独立复核　1000–1199</option>
            <option value="sample">调整样本　0–199</option>
          </select>
        </div>
        <p className="note">{d.policies[mode][1]}</p>
        <section className="scores">
          <div className="heading">
            <div>
              <span className="kicker">01　/　领先者</span>
              <h2>参照公司独占第一的次数</h2>
            </div>
            <p>选择一项，查看八家公司的表现。</p>
          </div>
          <div className="indicators">
            {indicators.map((k, i) => (
              <button
                className="indicator"
                key={k.key}
                aria-pressed={metric === i}
                onClick={() => {
                  switchMetric(i)
                  show(k.key)
                }}
              >
                <div className="subhead">
                  <b>{k.name}</b>
                  <ChevronRight size={18} />
                </div>
                <span>{firm(k.target)}</span>
                <div className="numbers">
                  <strong>
                    {lead[i]} <small>局</small>
                  </strong>
                  <span>{pct(lead[i], total)}</span>
                </div>
              </button>
            ))}
          </div>
          <div className="duo">
            <Story values={values} channel={column} select={show} id={metric} />
            <aside>
              <div className="kicker">产业参照 · {date}</div>
              <h3>{record.name}</h3>
              <p>{real}</p>
              <Source url={url}>{source}</Source>
              <div className="definition">
                <b>游戏里怎样计算</b>
                <p>{record.game}</p>
                <p>{record.scope}</p>
              </div>
              <small>上方百分比统计本组世界中参照公司独占第一的局数占比。</small>
            </aside>
          </div>
        </section>
        <Comparisons {...group} />
        <Inspect key={sample} {...group} changeMode={changeMode} />
        <section id="method">
          <div className="heading">
            <div>
              <div className="kicker">04　/　试验方法</div>
              <h2>从决策到年末排名</h2>
            </div>
            <TableProperties />
          </div>
          <div className="method">
            <div>
              <h3>同一起点换选择</h3>
              <p>
                每局使用普通难度、标准环境、每年两轮，八家公司保持相同席位和经营偏好。2012 年上半年到 2026
                年下半年共 30 轮。每次提交均消耗正常行动、资金和算力，未列出的行动由电脑经营。
              </p>
              <p>
                「转折之年」从同一份 2025 年末里程碑局面继续两轮，比较 2026
                年沿用里程碑与自由经营的差异。分期入场只推迟三家公司的行动，等待期间仍有科研与补贴收入。
              </p>
            </div>
            <div>
              <h3>把产品记录转成操作</h3>
              <p>
                模型按资料中的时间、产品名和交付方式安排到相应赛道。训练使用当时可用的配方和预算，旗舰费用过高时逐档缩小。低价产品的报价、服务费用和设备能力都使用游戏单位。
              </p>
              <p>
                史料日期截至 2026 年 12 月 26
                日。四项外部观测分别注明时间范围。遇到集体并列或全年无成交时，该项记零次独占第一。
              </p>
            </div>
            <div>
              <h3>为什么结果可能不同</h3>
              <p>
                其他公司在 2012 年就能开放模型，Qwen 的首项指定开源发布安排在 2023
                年下半年。早发的模型已有多轮积累衍生。同行数量有限，率先开放、质量较强的底座容易延续优势。公司从同一起点竞争，起始用户、资本和软件分发渠道也与现实中的积累不同。
              </p>
              <p>
                显卡主要由首轮便能委托生产的 NVIDIA
                供货。其他公司解锁经销后需要用行动和资金备货，参赛阵容中没有另一家独立显卡生产商。该项对真实供货竞争的检验较弱。
              </p>
            </div>
            <div>
              <h3>保留第一次试验</h3>
              <p>
                初测使用 history-0 至 199。2026 年四项依次命中 {base.years[1].leads.join('、')}{' '}
                局，四项同时命中 {base.years[1].all} 局。{n(attempts)} 项次中完成或提前达成 {n(base.steps)}{' '}
                项次。多家参赛公司卖出显卡的世界有 {base.suppliers} 个。
              </p>
              <p>
                随后加入专项计划和独立开发小组，调整经销选择、公司特长和技术树。研究按前置技术和已达成绩开放。相同
                200 个世界中，多家显卡卖家出现了 {count} 次。单独保留 history-1000 至 1199
                做复核。当前世界组的里程碑走法在 2026 年末累计达成 {n(reached)} / {n(attempts)} 项次。
              </p>
            </div>
          </div>
        </section>
        <footer>
          <b>智潮纪元</b>　产业格局对照　·　资料记录至 2026 年 12 月 26 日　<a href="#">回到开头 ↑</a>
        </footer>
      </main>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<ReportApp />)
