import { useLayoutEffect, useRef, useState } from 'react'
import { Star, ArrowRight, CheckCircle2, RadioTower, ChevronDown, ChevronRight, TriangleAlert, Trophy } from 'lucide-react'
import { marketStories, contribution, reportEvents } from '../game/brief'
import { ROUTES, ROUTE_KEYS, SECTORS } from '../game/catalog'
import { projectName, projectRivals } from '../game/economy'
import { turnLabel } from '../game/history'
import { ending, winningProject } from '../game/legacy'
import { review } from '../game/review'
import { era, eraName, FRONTS } from '../game/industry'
import { round } from '../game/math'
import { NEWS } from '../game/world'
import { Modal, Tabs, Term, SectorName, Scene, signed, money } from './common'
import { useGame } from './game'
import { MarketRecap, Spotlight } from './MarketRecap'
import { reviewRace } from './victoryRace'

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

export function RoundReport({ close }: { close: () => void }) {
  const ctx = useGame()
  const { g, original: c, net, go, lesson } = ctx
  const [tab, select] = useState('summary')
  const [index, choose] = useState(0)
  const [expanded, expand] = useState(false)
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    body.current?.parentElement?.scrollTo(0, 0)
  }, [tab])
  const r = g.reports[c.id]
  if (!r) return null
  const latest = c.history.at(-1)!
  const past = c.history.at(-2)
  const stories = marketStories(g, c)
  const current = stories.at(index)
  const { lines, ownReview, advantages, news } = reportEvents(g, c)
  const fresh = g.turn === g.industry.start && g.turn > 0 && !g.finish
  const rivals = projectRivals(g, c.id)
  const race = reviewRace(ctx, rivals)
  const danger = race?.rival ?? rivals.find((x) => x.started)
  const wave = fresh ? g.industry.waves.at(-1) : undefined
  const lead = lines.find((x) => x.kind === 'warn') ?? lines.find((x) => x.kind === 'star')
  const first = current || g.finish ? undefined : lead
  const condensed = current?.launched && !g.finish && !lines.some((x) => x.kind === 'warn')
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
  const headline = !g.finish && tab === 'summary' && current?.launched
    ? current.model.incident ? '新品发布 · 事故预警'
      : current.record ? '新品发布 · 刷新行业纪录'
      : current.qualityRank === 1 ? '新品发布 · 评测第一' : '新品发布'
    : undefined
  return (
    <Modal
      title={g.finish ? '末轮简报' : headline ?? (fresh ? '进入' + eraName(g) + '时代' : '回合简报')}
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
          <button className="link" onClick={() => go('industry', 'chronicle')}>
            本局年表
          </button>
          <button className="primary push" data-focus onClick={close}>
            {g.finish ? '关闭简报' : '进入' + turnLabel(g)} <ArrowRight size={17} />
          </button>
        </>
      }
    >
      <div ref={body} className="report-body stack">
        {g.finish && tab === 'summary' && <FinalOutcome ownReview={ownReview} />}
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
                资金不足，紧急融资 {money(r.emergency)} 已计入资金净变化。{!g.finish && '下轮部分行动暂停。'}
              </p>
            )}
            {danger && (
              <button className="tile-btn" onClick={() => race ? go('victory') : go('victory', 'intel', danger.c.id)}>
                <Star size={20} className="amber" />
                <span>
                  <b className="amber">
                    {race ? '本轮验收竞争 · ' + race.lead : danger.c.name + ' 距' + ROUTES[danger.k].name + '胜利只差一期'}
                  </b>
                  <small>{race ? race.comparison : '查看对手的验收条件。同轮完工先比路线得分占常规门槛的百分比。'}</small>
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
                  新增 {r.science} 点科研。{r.hardware > 0 && '显卡收入 ' + money(r.hardware) + '。'}
                  {r.hosting > 0 && '出租算力净收入 ' + money(r.hosting) + '。'}
                </p>
                {!g.finish && (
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
                {lines.length > 0 && (
                  <button className="link" aria-expanded={expanded} aria-controls="report-events"
                    onClick={() => expand(!expanded)}>
                    本轮动态 {lines.length} <ChevronDown size={15} />
                  </button>
                )}
              </div>
            )}
            <div id="report-events" className="brief-list" hidden={condensed && !expanded}>
              {lines.map((x, i) =>
                x === first ? null : (
                  <div className={'brief-line ' + x.kind} key={i}>
                    {x.kind === 'star' ? (
                      <Star size={16} />
                    ) : x.kind === 'warn' ? (
                      <TriangleAlert size={16} />
                    ) : x.kind === 'good' ? (
                      <CheckCircle2 size={16} />
                    ) : (
                      <RadioTower size={16} />
                    )}
                    <span>{x.text}</span>
                  </div>
                )
              )}
              {!g.finish && !condensed && (
                <div className="inset next-news">
                  <span className="pill amber">新一轮</span> {NEWS[g.env.news].text}
                </div>
              )}
            </div>
          </>
        )}
        {tab === 'market' && current && <MarketRecap key={current.sale.id} story={current} />}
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
