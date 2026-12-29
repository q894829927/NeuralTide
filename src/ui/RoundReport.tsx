import { useLayoutEffect, useRef, useState } from 'react'
import { Star, ArrowRight, CheckCircle2, RadioTower, ChevronDown, ChevronRight, TriangleAlert, Trophy } from 'lucide-react'
import { marketStories, contribution, reportEvents } from '../game/brief'
import { ROUTES, ROUTE_KEYS, SECTORS } from '../game/catalog'
import { projectName } from '../game/economy'
import { TRIALS } from '../game/future'
import { PAPERS } from '../game/research'
import { cardName } from '../game/gpu'
import { turnLabel } from '../game/history'
import { ending, winningProject } from '../game/legacy'
import { focusedReview, review } from '../game/review'
import type { Company, Ledger, Match } from '../game/types'
import { era, eraName, FRONTS } from '../game/industry'
import { round, sum } from '../game/math'
import { NEWS } from '../game/world'
import { Modal, Tabs, Term, SectorName, Scene, signed, money } from './common'
import { useGame } from './game'
import { MarketRecap, Spotlight } from './MarketRecap'
import { victoryMilestone, reviewRace, rivalBrief, rivalProjects } from './victoryRace'

type Line = Ledger['lines'][number]

// 同一批库存可能分给多位买家。商业分按各笔回执相加，避免按售后累计销量重算。
function cardReceipts(sales: Line[], lot: Company['stock']) {
  if (!sales.length) return sales
  const entries = sales.flatMap(({ text }) => {
    const m = text.match(/^你向 (.+) 售出 (\d+) 批 (.+)，收入 \+([\d.]+)M，商业 \+([\d.]+)。$/)
    return m ? [{ buyer: m[1], units: +m[2], model: m[3], cash: +m[4], points: +m[5] }] : []
  })
  if (entries.length !== sales.length || entries.some(x => x.model !== entries[0].model)) return sales
  const buyers = entries.length === 1 ? entries[0].buyer : entries.map(x => x.buyer + ' ' + x.units + ' 批').join('、')
  const total = sum(entries.map(x => x.units)), income = round(sum(entries.map(x => x.cash)))
  const points = round(sum(entries.map(x => x.points)))
  const model = entries[0].model
  const margin = lot && cardName(lot) === model && Number.isFinite(lot.cost)
    ? '毛利 ' + signed(income - lot.cost * total) + 'M，' : ''
  return [{ ...sales[0], text: `售出 ${total} 批 ${model}（${buyers}），回款 +${income}M，${margin}商业 +${points}。` }]
}

// 旧简报只有整句记录。只提取确定的结算结果，未识别的消息原样保留在动态里。
function splitResults(g: Match, c: Company, lines: Line[], lot: Company['stock'], commercialRule: string) {
  const milestones: Line[] = [], results: Line[] = [], details: Line[] = [], sales: Line[] = []
  // 只提升本轮已有的首项回执。每个课题只能完成一次，重看简报也能认出第一篇。
  const proof = c.proofs[0]
  const trial = proof?.turn === g.reports[c.id].turn && TRIALS[proof.test]
  const firstTest = trial && '通过「' + trial.name + '」试验'
  const paper = c.papers[0]
  const firstPaper = paper && (paper.published ? '公开了「' : '自主完成「') + PAPERS[paper.topic].name + '」'
  let stock: Line | undefined
  for (const line of lines) {
    const { text } = line
    const phase = text.includes('一期完成') && ROUTE_KEYS.find(k => text.startsWith('「' + projectName(c, k) + '」一期完成'))
    const cloud = text.match(/^本轮挂牌 (\d+) 点云算力，成交 (\d+) 点，其中外部客户租用 (\d+) 点。扣除电费后收入 (.+)$/)
    if (phase) {
      const milestone = text.split('。')[0] + '。'
      const rule = phase === 'market' ? commercialRule.replace('本轮售卡', '验收当轮售卡') : focusedReview(g, phase)
      milestones.unshift({ ...line, text: milestone + (g.finish ? '' : '二期验收 · ' + rule + '。') })
    } else if (/^「[^」]+」验收未通过。/.test(text)) {
      milestones.unshift(line)
    } else if (firstTest && line.kind === 'star' && text.includes('」' + firstTest)) {
      milestones.push({ ...line, text: text.replace(firstTest, '首次通过 AGI 试验「' + trial.name + '」') })
    } else if (firstPaper && line.kind === 'star' && text.startsWith(firstPaper)) {
      milestones.push({ ...line, text: '首项前沿研究 · ' + text })
    } else if (cloud) {
      results.push({ ...line, text: `算力成交 ${cloud[2]} / ${cloud[1]} 点（外部客户 ${cloud[3]} 点），净收入 ${cloud[4]}。` })
    } else if (text.startsWith('本轮挂牌的算力未售出。')) {
      results.push({ ...line, text: '挂牌算力未成交。' })
    } else if (/^你向 .+ 售出 \d+ 批 /.test(text)) {
      sales.push(line)
    } else if (/ 剩余 \d+ 批。现价 /.test(text)) {
      stock = line
    } else if (
      /^拿下.+的订单，实收 |将订单交给了 | 获批，预算 |获准在.+设立分部/.test(text) ||
      /^(签下|拍下 |你在.+的竞聘中)| 以 \d+M (签下|拍下 )|同价续约 \d+ 轮|转投 .+，新合约|合约期满，已离职。$/.test(text) ||
      /^(从 .+ 购入 |从库存中调取 |回收剩余 |本轮挂牌 )| 已售罄。|备货 \d+ 批/.test(text)
    ) results.push(line)
    else details.push(line)
  }
  const cards = cardReceipts(sales, lot)
  if (stock) {
    const balance = stock.text.split('，')[0].replace(/。$/, '')
    const last = cards.at(-1)
    if (last) cards[cards.length - 1] = { ...last, text: last.text + balance.slice(balance.lastIndexOf('剩余')) + '。' }
    else cards.push({ ...stock, text: '本轮未售出 · ' + balance + '。' })
  }
  return { results: milestones.concat(results, cards), details }
}

function ReportLine({ line }: { line: Line }) {
  const Icon = { star: Star, warn: TriangleAlert, good: CheckCircle2, info: RadioTower }[line.kind]
  return <div className={'brief-line ' + line.kind}><Icon size={16} /><span>{line.text}</span></div>
}

function FinalOutcome({ ownReview }: { ownReview?: string }) {
  const { g, original } = useGame()
  const { shared, victory } = g.finish!
  const { company, path, contested } = winningProject(g, original.id)
  const tied = shared.length > 1
  const names = shared.map((id) => g.companies[id].name).join('、')
  const title = tied ? '并列胜出' : victory === 'score' ? '综合胜利' : ROUTES[victory].name + '胜利'
  return (
    <section className="final-outcome" aria-label="终局结果">
      <Trophy size={24} className="amber" />
      <div>
        <h3>{names} · {title}</h3>
        {path !== 'score' && (
          <p>
            {tied && company.name + ' '}「{projectName(company, path)}」通过验收 · {review(g, company, path).detail}
          </p>
        )}
        {ownReview && <p>{original.name} {ownReview}</p>}
        {tied ? <p>各项决胜指标完全相同。</p> : (path === 'score' || contested) && <p>{ending(g)}</p>}
      </div>
    </section>
  )
}

function MoneyReport() {
  const { g, original: c } = useGame()
  const r = g.reports[c.id]
  const operating: [string, number][] = [
    ['产品收入', r.revenue],
    ['服务成本', -r.service],
    ['固定收入与补贴', r.grant],
    ['工资与维护', -r.salary - r.upkeep],
    ['标准授权与股息', r.royalty - r.dividends],
    ['算力供货净收入', r.hosting],
  ]
  if (r.authorIncome) operating.push(['托管分成收入', r.authorIncome])
  const oneOff: [string, number][] = [
    ['行动净额', -r.spend],
    ['签约金预留与收回', r.transfers ?? 0],
    ['招标入账', r.orders],
    ['显卡销售与回收', r.hardware ?? 0],
    ['训练补租返还', r.discount],
    ['中标和购卡支出', -r.bids],
    ['紧急融资', r.emergency ?? 0],
  ]
  return (
    <section className="report-money stack">
      <div className="cash-bridge">
        <div>
          <small><Term id="operatingProfit" /></small>
          <b>{signed(r.profit)}M</b>
        </div>
        <span>＋</span>
        <div>
          <small>其他净收支</small>
          <b>{signed(r.delta - r.profit)}M</b>
        </div>
        <span>＝</span>
        <div>
          <small><Term id="netCash" /></small>
          <b>{signed(r.delta)}M</b>
        </div>
      </div>
      {r.estimate && (
        <p>
          提交时预计营业利润 {signed(r.estimate.profit)}M，实际
          {r.profit === r.estimate.profit
            ? '与预估一致'
            : (r.profit > r.estimate.profit ? '高出 ' : '少了 ') +
              money(Math.abs(r.profit - r.estimate.profit))}。
        </p>
      )}
      <div className="cash-breakdown">
        {[operating, oneOff].map((group, i) => (
          <div key={i}>
            <h4>{i ? '其他收支' : '日常经营'}</h4>
            {group.map(([s, v]) => (
              <div key={s} className="spread receipt">
                <span>{s}</span>
                <b className={v < 0 ? 'danger' : v === 0 ? 'soft' : 'mint'}>{signed(v)}M</b>
              </div>
            ))}
          </div>
        ))}
      </div>
      {!!c.sales.length && (
        <div className="report-products">
          <h4>产品贡献</h4>
          <small>产品收入扣除服务成本（含版本维护费）后的余额，尚未扣除公司工资和设施维护费。</small>
          {c.sales.map((s) => (
            <div className="spread receipt" key={s.id}>
              <SectorName i={s.sector} />
              <span>
                {s.units} 万 · {s.share}%
              </span>
              <b>{signed(contribution(s))}M</b>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export function RoundReport({ close, from }: { close: () => void; from?: 'episode' | 'result' }) {
  const ctx = useGame()
  const challenge = from === 'episode'
  const { g, original: c, net, go, lesson, adviceTurns } = ctx
  const [tab, select] = useState('summary')
  const [index, choose] = useState(0)
  const [expanded, expand] = useState(false)
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    body.current?.parentElement?.scrollTo(0, 0)
  }, [tab])
  const r = g.reports[c.id]
  const milestone = r && !challenge ? victoryMilestone(ctx) : undefined
  const milestoneKey = milestone?.key
  useLayoutEffect(() => {
    if (milestoneKey) adviceTurns.set(milestoneKey, g.turn)
  }, [adviceTurns, milestoneKey, g.turn])
  if (!r) return null
  const latest = c.history.at(-1)!
  const past = c.history.at(-2)
  const stories = marketStories(g, c)
  const current = stories.at(index)
  const { lines, ownReview, advantages, news } = reportEvents(g, c)
  const continuing = !g.finish && !challenge
  const fresh = g.turn === g.industry.start && g.turn > 0 && continuing
  const rivals = continuing ? rivalProjects(g, c.id, '下轮') : []
  const race = reviewRace(ctx, rivals)
  const danger = race?.rival ?? rivals.find((x) => x.started)
  const announcement = danger && danger.c.name + ' 开建「' + projectName(danger.c, danger.k) + '」'
  // 同轮先成交再改价或备货。读档后只有该轮之前备下的余货可以佐证原成本。
  const lot = ctx.previous?.turn === r.turn ? ctx.previous.companies[c.id].stock :
    c.stock && c.stock.turn < r.turn ? c.stock : undefined
  const { results, details } = splitResults(g, c, lines.filter(l =>
    !(announcement && l.text.startsWith(announcement)) &&
    !(milestone && l.text.startsWith(milestone.route + '胜利 · '))), lot, ctx.commercial.rule)
  if (milestone) results.unshift({ kind: 'star', text: milestone.text })
  const wave = fresh ? g.industry.waves.at(-1) : undefined
  const warning = details.find(x => x.kind === 'warn')
  const first = current || g.finish || results.length ? undefined : warning ?? details.find(x => x.kind === 'star')
  const condensed = continuing && !warning && (!!results.length || !!current?.launched)
  const amount = round(r.delta - r.profit)
  const task = lesson?.challenge
  const result = c.sales.find((s) => s.sector === task?.sector)
  const finances = (
    <section className="report-economy">
      <h3>{g.finish ? '我方末轮财务与路线进展' : '本轮财务与路线进展'}</h3>
      <button className="report-kpis" onClick={() => select('money')} title="查看经营明细">
        {[
          ['资金净变化', signed(r.delta) + 'M'],
          ['营业利润', signed(r.profit) + 'M'],
          ['全公司用户份额', latest.share + '%'],
          past ? ['综合分变化', signed(latest.score - past.score)] : ['当前综合分', String(latest.score)],
        ].map(([s, v]) => (
          <div key={s}>
            <small>{s}</small>
            <strong className={v.startsWith('-') ? 'danger' : 'mint'}>{v}</strong>
          </div>
        ))}
      </button>
      <div className="report-explain">
        {lesson?.state === 'active' && (
          <p>营业利润看日常经营。训练、咨询等其他收支合计 {signed(amount)}M，也计入资金净变化。</p>
        )}
        <small>全公司用户份额按参赛公司各领域合计用户量计算。</small>
      </div>
      <div className="flow result-progress">
        {ROUTE_KEYS.map((k) => (
          <span key={k}>
            {ROUTES[k].name} {signed(latest[k] - (past?.[k] || 0))}
          </span>
        ))}
      </div>
    </section>
  )
  const headline = continuing && tab === 'summary' && current?.launched
    ? current.model.incident ? '新品发布 · 事故预警'
      : current.record ? '新品发布 · 刷新行业纪录'
      : current.qualityRank === 1 ? '新品发布 · 评测第一' : '新品发布'
    : undefined
  return (
    <Modal
      title={challenge ? '挑战末轮简报' : g.finish ? '末轮简报' : headline ?? (fresh ? '进入' + eraName(g) + '时代' : '回合简报')}
      superTitle={turnLabel(g, r.turn) + '　/　' + c.name + (headline ? ' · 回合简报' : '')}
      controls={
        <Tabs
          items={[
            ['summary', g.finish ? '终局回顾' : '本轮要闻'],
            ...(current ? [['market', '领域复盘'] as [string, string]] : []),
            ['money', '经营明细'],
            ['competitors', '竞争动态', news.length],
          ]}
          value={tab}
          set={select}
        />
      }
      close={close}
      wide="report-modal"
      footer={
        <>
          {!challenge && <button className="link" onClick={() => go('industry', 'chronicle')}>本局年表</button>}
          <button className="primary push" data-focus onClick={close}>
            {challenge ? '返回挑战结算' : from === 'result' ? '返回结局' : g.finish ? '关闭简报' : '进入' + turnLabel(g)} <ArrowRight size={17} />
          </button>
        </>
      }
    >
      <div ref={body} className="report-body stack">
        {g.finish && tab === 'summary' && <FinalOutcome ownReview={ownReview} />}
        {tab === 'summary' && results.length > 0 && (
          <div className="report-results inset" role="group" aria-label="行动结果">
            {results.map((line, i) => <ReportLine line={line} key={i} />)}
          </div>
        )}
        {(tab === 'market' || tab === 'summary') && stories.length > 1 && (
          <div className="story-picker" aria-label="选择复盘领域">
            {stories.map((x, i) => (
              <button key={x.sale.id} aria-pressed={index === i} onClick={() => choose(i)}
                aria-label={SECTORS[x.sale.sector].name + (x.launched ? ' 新品' : '')}>
                {SECTORS[x.sale.sector].name}
                {x.launched && <small>新品</small>}
              </button>
            ))}
          </div>
        )}
        {tab === 'summary' && (
          <>
            {!!r.emergency && (
              <p className="note amber">
                资金不足，紧急融资 {money(r.emergency)} 已计入资金净变化。{continuing && '下轮部分行动暂停。'}
              </p>
            )}
            {danger?.status && (
              <button className="tile-btn" onClick={() => race ? go('victory') : go('victory', 'intel', danger.c.id)}>
                <Star size={20} className="amber" />
                <span>
                  <b className="amber">
                    {race ? '下轮验收竞争 · ' + race.lead : danger.status.title}
                  </b>
                  <small>{race ? race.comparison : rivalBrief(ctx, danger.status)}</small>
                </span>
                <ChevronRight size={18} />
              </button>
            )}
            {!g.finish && net?.room?.state.clock?.late.includes(c.id) && (
              <p className="note amber">上轮倒计时结束时尚未提交，电脑代行了这一轮。你现在已恢复手动经营。</p>
            )}
            {wave && (
              <div className="wave-row report-wave">
                <Scene id={era(g)} era />
                <div>
                  <h3>{FRONTS[wave.id].name}</h3>
                  <p>{FRONTS[wave.id].tail}</p>
                  <small>{FRONTS[wave.id].impact}</small>
                </div>
              </div>
            )}
            {!g.finish && task?.turn === r.turn && (
              <div className="note">
                <b className="mint">实战练习 · {SECTORS[task.sector].name}</b>
                <p>
                  {result
                    ? '份额 ' +
                      task.share +
                      '% → ' +
                      result.share +
                      '%，产品贡献 ' +
                      signed(contribution(result)) +
                      'M。' +
                      (result.share >= task.share && contribution(result) > 0
                        ? '你守住了市场，产品收入也超过了服务成本。'
                        : '目标是保住份额且贡献为正。可以在领域复盘里试试其他报价。')
                    : '本轮没有在售产品。你可以换个领域继续经营。'}
                </p>
              </div>
            )}
            {current ? (
              <Spotlight key={current.sale.id} story={current} open={() => select('market')}>
                {finances}
              </Spotlight>
            ) : (
              <div className="note report-lead">
                <h3>{first ? first.text : '本轮没有在售产品'}</h3>
                <p>
                  新增 {r.science} 点科研。{!results.length && r.hardware > 0 && '显卡收入 ' + money(r.hardware) + '。'}
                  {!results.length && r.hosting > 0 && '出租算力净收入 ' + money(r.hosting) + '。'}
                </p>
                {continuing && (
                  <button className="link" onClick={() => go('model')}>
                    设计模型 <ArrowRight size={15} />
                  </button>
                )}
              </div>
            )}
            {!current && finances}
            {!!advantages.length && (
              <div className="inset stack tight">
                <b className="mint">公司优势</b>
                {advantages.map(text => <span key={text}>{text}</span>)}
              </div>
            )}
            {condensed && (
              <div className="inset next-news">
                <span className="pill amber">新一轮</span>
                <span>{NEWS[g.env.news].text}</span>
                {details.length > 0 && (
                  <button className="link" aria-expanded={expanded} aria-controls="report-events"
                    onClick={() => expand(!expanded)}>
                    本轮动态 {details.length} <ChevronDown size={15} />
                  </button>
                )}
              </div>
            )}
            <div id="report-events" className="brief-list" hidden={condensed && !expanded}>
              {details.map((line, i) => line === first ? null : <ReportLine line={line} key={i} />)}
              {continuing && !condensed && (
                <div className="inset next-news">
                  <span className="pill amber">新一轮</span> {NEWS[g.env.news].text}
                </div>
              )}
            </div>
          </>
        )}
        {tab === 'market' && current && <MarketRecap key={current.sale.id} story={current} readOnly={!continuing} />}
        {tab === 'money' && <MoneyReport />}
        {tab === 'competitors' && (
          <div>
            {news.length ? (
              news.map((x, i) => (
                <div className="log-line short" key={i}>
                  <b>{x.title}</b>
                  <span>{x.text}</span>
                </div>
              ))
            ) : (
              <p>没有来自其他公司的公开消息。</p>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}
