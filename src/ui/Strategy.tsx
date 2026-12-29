import { useState } from 'react'
import { term } from '../text/terms'
import { ratedQuality } from '../game/products'
import { ecosystemCoverage } from '../game/programs'
import { metCardTarget } from '../game/gpu'
import {
  Globe2,
  Landmark,
  ArrowRight,
  ChevronRight,
  GitFork,
  Check,
  CheckCircle2,
  Circle,
  Trophy,
  Award,
  FlaskConical,
  ChartNoAxesCombined,
  Server,
  BookOpen,
  ShieldCheck,
} from 'lucide-react'
import { Act, Jump, useGame } from './game'
import {
  Head,
  Term,
  Tooltip,
  Section,
  mark,
  Bar,
  money,
  n1,
  signed,
  Tabs,
  Field,
  SectorName,
  Brand,
  BonusList,
  Scene,
  CompanyLabel,
  Trend,
} from './common'
import {
  FACTIONS,
  COLORS,
  BRANCHES,
  SECTORS,
  RULES,
  ROUTE_KEYS,
  ROUTES,
  LICENSE,
  POLICIES,
  medalName,
} from '../game/catalog'
import { Comparison } from './Comparison'
import { Trials, FrontierGate, frontierUnlock } from './Frontier'
import { Heritage } from './Origins'
import { testsComplete } from '../game/future'
import { yearEntry } from '../game/future'
import { ERAS, turnLabel, lengthOf, AGI_STAGE, yearOf } from '../game/history'
import { ending } from '../game/legacy'
import {
  isComputeGrid,
  projectName,
  projectProgress,
  score,
  ranking,
  projectReason,
  projectFee,
  finishedStage,
  shareOf,
} from '../game/economy'
import {
  FRONTS,
  frontGoal,
  era,
  eraName,
  influencers,
  researchEffort,
  standardFor,
  members,
  FORMATS,
  fundingClimate,
  phaseInfo,
  financeOffer,
} from '../game/industry'
import type { License } from '../game/types'
import { sum, safeName } from '../game/math'
import { DOSSIERS } from '../game/dossiers'
import { commercialGoal, ReviewStatus, RouteRace } from './Goals'
import { canHear, focusedReview, frozen, review, reviewText, REVIEW_RULE, TIE_RULE } from '../game/review'
import { ourTiming, reviewRace, rivalBrief, rivalProjects } from './victoryRace'

export const pathIcons = { tech: FlaskConical, market: ChartNoAxesCombined, eco: GitFork, civic: ShieldCheck }
function Fronts() {
  const { g, me, open, go, plan, archive } = useGame(),
    i = era(g)
  const stages = [
    ERAS[0],
    ...g.industry.waves.map(({ id, turn }) => ({
      year: yearOf({ config: g.config, turn }),
      name: FRONTS[id].era,
      text: FRONTS[id].tail,
    })),
  ]
  const { target, normal, normalTarget, earliest, latest, base, offset } = frontGoal(g)
  return (
    <>
      <div className="ages">
        {stages.map(({ year, name, text }, j) => (
          <button
            key={j}
            className={i === j ? 'on' : 'past'}
            aria-current={i === j ? 'step' : undefined}
            onClick={() => archive(undefined, year)}
            title={text}
          >
            <span>{year}</span>
            <b>{name}</b>
          </button>
        ))}
      </div>
      {i < AGI_STAGE ? (
        <>
          <div className="spread">
            <div>
              <div className="flow">
                <h3>{eraName(g)} · 下一次变革</h3>
                <Tooltip title="计算规则" label="计算公式">
                  每个方向的进度等于各家公司的平均贡献加上公共研究进度。公共研究每轮增加 1.25 点。参考年为 {base}，进度领先的方向优先突破。
                  {normal > earliest && <>常规目标为 {normalTarget} 点。以 {normal} 年为基准，每提前一年多需 22% 的进度。</>}
                  <br />每研究一项相关技术或在受益领域发布一款模型，你的贡献增加 4 点。模型许可与该方向匹配时再加 2 点。市场份额与匹配的行业标准也会带来持续贡献。
                  {i === AGI_STAGE - 1 && <><br />进入 AGI 时代需要全行业合计通过三项公开试验，且至少一个研究方向达到目标。</>}
                </Tooltip>
              </div>
              <p className="fine">
                {i === AGI_STAGE - 1 ? 'AGI 最早 ' + earliest : earliest + '–' + latest} 年 · 本轮目标 {target} 点 · 专项攻关 10M + 6 点科研
              </p>
            </div>
            {i === AGI_STAGE - 1 ? (
              <Jump to="industry" tab="trials">
                AGI 试验 {testsComplete(g)}/3
              </Jump>
            ) : (
              <button className="link nowrap" onClick={() => open('history')}>
                本年纪事 <BookOpen size={14} />
              </button>
            )}
          </div>
          <div className="cols three front-cards">
            {[0, 1, 2].map((k) => {
              const f = FRONTS[offset + k],
                progress = researchEffort(g, k),
                order = influencers(g, k)
              const dominant = order[0].value > 0 ? order[0].c : null
              const planned = sum(
                plan.rows.map(({ action: a }) =>
                  a.kind === 'sponsor' && a.index === k
                    ? 14
                    : a.kind === 'research' && f.branches.includes(Number(a.tech[0]))
                      ? 4
                      : a.kind === 'audit' && f.branches.includes(4)
                        ? 3
                        : a.kind === 'trial' && a.test === k
                          ? 18
                          : a.kind === 'launch' && f.sectors.includes(a.design.sector)
                            ? a.design.license === f.license
                              ? 6
                              : 4
                            : 0
                )
              )
              return (
                <section className="panel stack" key={k} style={mark(COLORS[f.branches[0]])}>
                  <div className="spread">
                    <h3 className="color">{f.name}</h3>
                    <em className="pill">{LICENSE[f.license].name}</em>
                  </div>
                  <div className="stack tight">
                    <div className="spread">
                      <b>
                        {n1(progress)} / {target}
                      </b>
                      <small>行业进度</small>
                    </div>
                    <Bar value={progress} max={target} />
                  </div>
                  <div className="stack tight contribution">
                    <div className="spread">
                      <small>贡献领先</small>
                      {dominant ? <CompanyLabel c={dominant} me={me.id} size={22} /> : <span>尚无</span>}
                    </div>
                    <div className="spread">
                      <small>我的贡献</small>
                      <b>
                        {g.industry.race[k][me.id]}{' '}
                        {!!planned && <span className="mint">+{planned} 计划</span>}
                      </b>
                    </div>
                  </div>
                  <div className="front-rewards">
                    <p>
                      <strong>研究消耗 −6%</strong>
                      {f.branches.map((b) => BRANCHES[b]).join('、')}
                    </p>
                    <p>
                      <strong>需求 +18%</strong>
                      {f.sectors.map((i) => SECTORS[i].short).join('、')}
                    </p>
                    <p>
                      <strong>行业增益</strong>
                      {f.impact}
                    </p>
                  </div>
                  <Act a={{ kind: 'sponsor', index: k }}>专项攻关 · 我的贡献 +14</Act>
                </section>
              )
            })}
          </div>
        </>
      ) : (
        <div className="panel stack">
          <div className="wave-row">
            <Scene id={7} era />
            <div className="stack tight">
              <h2>世界进入 {eraName(g)} 时代</h2>
              <p>{FRONTS[g.industry.waves.at(-1)!.id].tail}</p>
              <p>全行业已通过全部三项 AGI 试验。只要满足所选路线的分数和成就要求，就能按常规费用立项。</p>
              <div>
                <Jump to="victory" primary>
                  查看胜利条件
                </Jump>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="spread">
        <button className="link" onClick={() => go('industry', 'chronicle')}>
          查看本局永久影响 <ArrowRight size={14} />
        </button>
        <button className="link" onClick={() => open('congress')}>
          <Landmark size={15} />
          {g.env.ballot.length ? '产业议会表决' : g.rule ? '现行决议 · ' + RULES[g.rule].name : '产业议会'}
        </button>
      </div>
    </>
  )
}
function StandardBoard() {
  const { g, me } = useGame(),
    all = g.industry.standards,
    own = standardFor(g, me),
    [family, set] = useState<License>(me.models[0]?.license || 'api')
  const [name, rename] = useState(FACTIONS[me.faction].models + '规范 ' + (era(g) + 1))
  const ordered = all.slice().sort((a, b) => b.strength - a.strength)
  const endEra = era(g) === AGI_STAGE
  return (
    <div className="stack">
      <div className="spread">
        <div className="flow">
          <h3>{own ? '已接入 · ' + own.name : '行业标准竞赛'}</h3>
          <Tooltip title="计算规则" label="计算公式">
            同一标准的订单越多，兼容产品越受欢迎。变革时，影响力第一且达到 18 的标准可保留成员和一半影响力。
            <br />本轮影响力 = 上轮影响力 × 52% + 当前兼容订单占比 × 48%。其他许可订单按四分之一计算。
            <br />标准首次胜出时，发起公司获得 3 点声誉、5 点对应路线分和 2 点治理分。再次胜出时，发起公司获得 1 点声誉、2 点对应路线分和 1 点治理分。产品吸引力只提高一次，幅度为 6%。
          </Tooltip>
        </div>
        <em className="pill">{eraName(g)}</em>
      </div>
      {!endEra && <p>延续至下个时代 · 影响力排名第 1 且 ≥ 18 · 保留 50% 影响力</p>}
      <div className="market-grid">
        <div className="stack">
          {ordered.length ? (
            ordered.map((s) => {
              const c = g.companies[s.founder],
                affiliated = members(g, s)
              return (
                <div className="panel stack" key={s.founder}>
                  <div className="spread">
                    <div className="feature-title">
                      <Brand f={c.faction} />
                      <div>
                        <h3>
                          {s.name} {!!s.terms && <span className="pill mint">在位 · {s.terms} 代</span>}
                        </h3>
                        <small>
                          {c.name} · {FORMATS[s.family].name}
                        </small>
                      </div>
                    </div>
                    <strong className="mint">{s.strength} 影响力</strong>
                  </div>
                  <Bar value={s.strength} />
                  <div className="flow">
                    {affiliated.map((x) => (
                      <span className="pill" key={x.id}>
                        {x.name}
                      </span>
                    ))}
                  </div>
                  <p>{FORMATS[s.family].desc}</p>
                  <div className="spread">
                    <span className="fine">
                      {s.established === 0 ? '首年发起' : turnLabel(g, s.established) + ' 发起'}
                    </span>
                    {me.standard === s.founder ? (
                      <span className="mint inline">
                        <Check size={16} />
                        已接入
                      </span>
                    ) : (
                      me.standard !== me.id && (
                        <Act a={{ kind: 'join', founder: s.founder }}>{own ? '迁移 5M' : '加入'}</Act>
                      )
                    )}
                  </div>
                </div>
              )
            })
          ) : (
            <section className="panel stack">
              <Scene id={4} />
              <div>
                <h3>标准尚未确立</h3>
                <p>发起新标准，吸引其他公司加入。从下轮起，兼容该标准的产品就能受益。</p>
              </div>
            </section>
          )}
        </div>
        <div className="stack">
          {me.standard === -1 || (!!own?.terms && me.standard !== me.id) ? (
            <section className="panel stack">
              <h3>发起新标准</h3>
              <label className="field">
                <span>标准名称</span>
                <input maxLength={26} value={name} onChange={(e) => rename(e.target.value)} />
              </label>
              <Field
                label="兼容类型"
                value={family}
                set={set}
                options={(Object.keys(FORMATS) as License[]).map((k) => [
                  k,
                  FORMATS[k].name + ' · ' + LICENSE[k].name,
                ])}
              />
              <p>{FORMATS[family].desc}</p>
              <small>
                {own ? '发起新标准后，你将退出原有标准。' : ''}首次确立后，{FORMATS[family].legacy}
                。发起者不能退出自己制定的标准。
              </small>
              <Act a={{ kind: 'createStandard', family, name: safeName(name, 26) }} primary>
                发起协议　6M
              </Act>
            </section>
          ) : (
            <div className="note">
              <h4>技术标准已选定</h4>
              <p>
                {me.id === me.standard
                  ? '发起者不能退出自己制定的标准。你可以争取更多公司加入。'
                  : '可改用其他标准。若当前标准胜出，下一时代也可发起新标准。'}
              </p>
            </div>
          )}
          <Jump to="market">查看许可与市场</Jump>
        </div>
      </div>
    </div>
  )
}
export function Treasury() {
  const { g, me, fx, plan, undo, lesson } = useGame()
  const practiceConsult = lesson?.state === 'active' && plan.ap > 0
  const offer = financeOffer(g, me)
  const charges: [string, number][] = [
    ['产品收入', fx.revenue],
    [term('serviceCost'), -fx.service],
    ['专家薪资', -fx.salary],
    [term('upkeep'), -fx.upkeep],
    ['固定收入与补贴', fx.grant],
    ['标准授权净额', fx.royalty],
    ['投资人分红', -fx.dividends],
  ]
  if (fx.authorIncome) charges.push(['托管分成收入', fx.authorIncome])
  if (g.finish) charges.push(['算力供货净收入', g.reports[me.id].hosting])
  const financing = plan.rows.findIndex((r) => r.action.kind === 'finance')
  const consulting = plan.rows.findIndex((r) => r.action.kind === 'consult')
  const ready = !g.finish && financing < 0 && !offer.reason
  const stage = me.financing - (financing >= 0 ? 1 : 0)
  const share = 100 - me.equity
  const projected = me.cash + fx.profit
  const isLoss = projected < 0
  const emergency = '期末资金为负时自动补至 22M，最多出让 10% 股权，扣 8 点声誉和 25 点综合分。下轮暂停竞拍、竞聘、投标、分部申请和胜利工程。'
  return (
    <div className="cols two treasury">
      <section className="panel account-sheet">
        <div className="spread">
          <h3>{g.finish ? '末轮营业明细' : '本轮营业预估'}</h3>
          <b className={fx.profit < 0 ? 'danger' : 'mint'}>
            <Term id="operatingProfit" /> {signed(fx.profit)}M
          </b>
        </div>
        <div className="spread ledger-total">
          <span>{g.finish ? '期末资金' : '可用资金'}</span>
          <b>{money(me.cash)}</b>
        </div>
        <div className="account-rows">
          {charges.map(([title, value]) => (
            <div className="spread receipt" key={title}>
              <span>{title === term('upkeep') ? <Term id="upkeep" /> : title}</span>
              <strong className={value < 0 ? 'soft' : value > 0 ? 'mint' : 'muted'}>{signed(value)}M</strong>
            </div>
          ))}
        </div>
        <div className="spread ledger-total ledger-end">
          <b>{g.finish ? term('operatingProfit') : <>预计期末 <Tooltip title="预计期末资金">已扣除计划支出与竞拍预留款。交易款在结算时到账。</Tooltip></>}</b>
          {g.finish ? (
            <strong>{signed(fx.profit)}M</strong>
          ) : (
            <strong className={isLoss ? 'danger' : 'mint'}>{money(projected)}</strong>
          )}
        </div>
      </section>
      <section className="panel capital-options">
        <div className="spread">
          <h3>{stage === 3 ? '融资已完成' : ['A', 'B', 'C'][stage] + ' 轮融资'}</h3>
          <span className="pill" style={{ color: phaseInfo(g).color }}>
            {phaseInfo(g).name}
          </span>
        </div>
        <div className="ownership">
          <div className="spread">
            <span>创始团队持股</span>
            <strong>
              {share}%{ready && <span className="amber"> → {share - offer.share}%</span>}
            </strong>
          </div>
          <div className="ownership-track" aria-hidden="true">
            <span style={{ width: share - (ready ? offer.share : 0) + '%' }} />
            {ready && <i style={{ width: offer.share + '%' }} />}
          </div>
        </div>
        <p>
          {ready ? <>出让股权 {offer.share}% · 综合分 −{+(offer.share * 0.72).toFixed(2)} · 分红比例 {me.equity + offer.share}%</>
            : <>投资人持股 {me.equity}% · 综合分 {+(-me.equity * 0.72).toFixed(2)}</>}{' '}
          <Tooltip title="股权与分红">盈利时，投资人按持股比例分红。每出让 1% 股权，综合分扣 0.72 分。</Tooltip>
        </p>
        {!g.finish && (
          <>
            {financing >= 0 ? (
              <button className="subtle" onClick={() => undo(financing)}>
                撤销融资
              </button>
            ) : (
              stage < 3 && (
                <Act primary={!practiceConsult} a={{ kind: 'finance' }}>
                  融资 +{offer.cash}M
                </Act>
              )
            )}
            <div className="consult-line">
              {consulting >= 0 ? (
                <button className="subtle" onClick={() => undo(consulting)}>
                  撤销技术咨询
                </button>
              ) : (
                <Act primary={practiceConsult} a={{ kind: 'consult' }}>
                  <span className="consult-text">
                    <span>承接技术</span>咨询 +13M
                  </span>
                </Act>
              )}
            </div>
            {frozen(g, me) ? (
              <small className="danger">紧急融资期 · 本轮暂停竞拍、竞聘、投标、分部申请和胜利工程。</small>
            ) : (
              <small className={isLoss ? 'danger' : ''}>
                {isLoss ? emergency : <Tooltip title="紧急融资" label="紧急融资">{emergency}</Tooltip>}
              </small>
            )}
          </>
        )}
        {g.finish && (
          <>
            <div className="spread receipt">
              <span>累计收入</span>
              <b>{money(me.revenue)}</b>
            </div>
            <div className="spread receipt">
              <span>累计营业利润</span>
              <b>{money(me.profits)}</b>
            </div>
            <div className="spread receipt">
              <span>紧急融资</span>
              <b>{me.rescued} 次</b>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
function Capital() {
  const { g } = useGame(),
    ind = g.industry,
    tr = phaseInfo(g)
  return (
    <>
      <section className="panel stack">
        <div className="spread">
          <h3 style={{ color: tr.color }}>{tr.name}</h3>
          <div className="flow">
            <span>
              资本热度 <b>{ind.heat}</b>
            </span>
            <span>
              泡沫风险 <b className={ind.risk >= 72 ? 'danger' : 'amber'}>{ind.risk}</b>{' '}
              <Tooltip title="资本热度与泡沫风险">热度受新产品、技术突破、扩张与订单增长影响。融资与降价过快、投入高于营业利润会积累风险。繁荣或泡沫阶段风险达到 100 会崩盘，达到 90 时负面冲击也能触发寒冬。</Tooltip>
            </span>
          </div>
        </div>
        {ind.diagram.length >= 2 && (
          <Trend
            rows={[
              { name: '热度', values: ind.diagram.map((x) => x.heat), color: '#72dcca' },
              { name: '风险', values: ind.diagram.map((x) => x.risk), color: '#ff926e' },
            ]}
            zero
            labels={ind.diagram.map((_, i) => turnLabel(g, i))}
          />
        )}
        <p>
          {ind.cause}
          {tr.desc}
        </p>
        <div className="inset stack tight">
          <div className="spread">
            <b>{fundingClimate(g).name} · 本局资金来源</b>
            {g.rule === 'buffer' && <span className="pill mint">稳定基金运行中</span>}
          </div>
          <small>{fundingClimate(g).description}</small>
          {ind.diagram.length > 0 && (
            <div className="flow fine">
              最近一次结算　全行业投入 {money(ind.diagram.at(-1)!.investment)}　降价 {ind.diagram.at(-1)!.cuts}{' '}
              次　成交 {n1(ind.diagram.at(-1)!.volume)} 万
            </div>
          )}
        </div>
        <div className="flow">
          <span className="pill">订单 ×{tr.demand}</span>
          <span className="pill">硬件 ×{tr.cost}</span>
          <span className="pill">融资 ×{+(tr.raise * fundingClimate(g).raise).toFixed(2)}</span>
          <span className="pill">补贴 {signed(tr.grant)}M</span>
        </div>
      </section>
      <Treasury />
    </>
  )
}
export function Chronicle({ short = false }: { short?: boolean }) {
  const { g, me, archive } = useGame()
  return (
    <div className="chronicle stack">
      {g.origins && (
        <details className="heritage-log inset">
          <summary className="mint">1956–2009 · 科研序章与传承</summary>
          <Heritage g={g} id={me.id} />
          <button className="link" onClick={() => archive(undefined, 1956)}>
            查看史料 <BookOpen size={14} />
          </button>
        </details>
      )}
      {!g.industry.waves.length && (
        <div className="note">
          <h4>2012 · 深度学习</h4>
          <p>首次产业变革尚未发生。行业会记住主导者、确立的标准与走过的路线。</p>
        </div>
      )}
      {g.industry.waves.map((w, i) => {
        const f = FRONTS[w.id],
          year = yearOf({ config: g.config, turn: w.turn }),
          date = ERAS[i + 1].year
        return (
          <div key={i} className="wave-row">
            <Scene id={i + 1} era />
            <div className="stack tight">
              <div className="flow">
                <strong className="mint">{year}</strong>
                <h3>{f.name}</h3>
                <span className="pill">
                  {date === year
                    ? '如期突破'
                    : date > year
                      ? '提前 ' + (date - year) + ' 年'
                      : '延后 ' + (year - date) + ' 年'}
                </span>
              </div>
              <p>
                {w.pioneer < 0 ? '公共科研联盟' : g.companies[w.pioneer].name} 主导。{f.tail}
              </p>
              {!short && (
                <small>
                  {f.impact} · {f.branches.map((x) => BRANCHES[x]).join('、')}研究消耗 −6% ·{' '}
                  {f.sectors.map((x) => SECTORS[x].short).join('、')}需求 +18%
                </small>
              )}
              {w.standard && (
                <small className="amber">
                  {w.standard.name}{' '}
                  {w.standard.terms ? '连任行业标准' : '成为行业标准 · ' + FORMATS[w.standard.family].legacy}
                </small>
              )}
              {!short && (
                <button className="link" onClick={() => archive(undefined, year)}>
                  产业年表　{year} · {yearEntry(year)[0]} <BookOpen size={14} />
                </button>
              )}
            </div>
          </div>
        )
      })}
      {!short && (
        <Section title="行业大事记">
          {!g.log.length ? (
            <p>首轮结算后开始记录。</p>
          ) : (
            g.log
              .slice()
              .reverse()
              .map((l, i) => (
                <div key={i} className="log-line">
                  <small>{turnLabel(g, l.turn)}</small>
                  <b>{l.title}</b>
                  <span>{l.text}</span>
                </div>
              ))
          )}
        </Section>
      )}
    </div>
  )
}
export function Industry() {
  const { view, go, g } = useGame(),
    early = era(g) < AGI_STAGE - 1,
    tab = view.tab || 'race'
  return (
    <div className="page">
      <Head name="产业演进" en="INDUSTRY" icon={Globe2}>
        <Tabs
          items={[
            ['race', term('eraShift')],
            ['trials', term('agiTrial'), era(g) === AGI_STAGE - 1 ? 3 - testsComplete(g) : 0],
            ['standards', '标准竞争'],
            ['capital', '资本周期'],
            ['chronicle', '本局年表'],
          ]}
          locked={{ trials: early ? frontierUnlock : undefined }}
          value={tab}
          set={(k) => go('industry', k)}
        />
      </Head>
      {tab === 'race' ? (
        <Fronts />
      ) : tab === 'trials' ? (
        early ? <FrontierGate /> : <Trials />
      ) : tab === 'standards' ? (
        <StandardBoard />
      ) : tab === 'capital' ? (
        <Capital />
      ) : (
        <Chronicle />
      )}
    </div>
  )
}
const styles = {
  invent: '前沿研究',
  sell: '商业扩张',
  share: '开发者生态',
  adapt: '多线经营',
  guard: '可靠性治理',
}
export function RankTable() {
  const { g, me, go } = useGame()
  return (
    <div className={'rank-table scroller' + (g.companies.length >= 7 ? ' full-table' : '')}>
      <div className="rank-row label">
        <span>#</span>
        <span>公司</span>
        <span>技术</span>
        <span>商业</span>
        <span>生态</span>
        <span>治理</span>
        <span>用户份额</span>
        <span>声誉</span>
        <span>综合分</span>
      </div>
      {ranking(g).map((c, i) => (
        <button
          className={'rank-row ' + (c.id === me.id ? 'mine' : '')}
          key={c.id}
          onClick={() => go('victory', 'intel', c.id)}
          title="查看本局公司情报"
        >
          <strong>{g.finish?.shared.includes(c.id) ? <Trophy className="amber" size={17} /> : i + 1}</strong>
          <div>
            <CompanyLabel c={c} me={me.id} />
            <small>
              {c.bot ? styles[c.style] : '真人'} · {c.techs.length} 项技术
            </small>
          </div>
          {ROUTE_KEYS.map((k) => (
            <strong key={k} style={{ color: ROUTES[k].color }}>
              {c[k]}
              {c.project[k] > 0 && <small> · {c.project[k]}/2</small>}
            </strong>
          ))}
          <span>{shareOf(c)}%</span>
          <span>{c.rep}</span>
          <strong>{score(g, c)}</strong>
        </button>
      ))}
    </div>
  )
}
function Competitor() {
  const ctx = useGame()
  const { g, view, me, go, archive } = ctx
  const c = g.companies[view.index ?? (me.id === 0 ? 1 : 0)]
  const projects = rivalProjects(g, me.id).filter(r => r.c.id === c.id && r.started)
  const ft = FACTIONS[c.faction],
    fmt = standardFor(g, c)
  const moves = g.log
    .filter((x) => x.who === c.id)
    .slice(-6)
    .reverse()
  const piv = c.pivot < 0 ? '待转型' : DOSSIERS[c.faction].choices[c.pivot].name
  return (
    <>
      <div className="flow">
        {g.companies.map((x) => (
          <button
            className={'minor ' + (x.id === c.id ? 'picked' : '')}
            key={x.id}
            onClick={() => go('victory', 'intel', x.id)}
          >
            <CompanyLabel c={x} me={me.id} size={24} />
          </button>
        ))}
      </div>
      <section className="panel stack">
        <div className="spread">
          <div className="feature-title">
            <Brand f={c.faction} size={48} />
            <div>
              <h2>{c.name}</h2>
              <p>
                {ft.name} · {piv} · {POLICIES[c.policy].name}
              </p>
            </div>
          </div>
          <div className="flow">
            {me.id !== c.id && (
              <button className="link" onClick={() => go('victory', 'rank', c.id)}>
                对比走势 <ChartNoAxesCombined size={15} />
              </button>
            )}
            <button className="link" onClick={() => archive(c.faction)}>
              原型档案 <BookOpen size={15} />
            </button>
          </div>
        </div>
        {projects.map(({ k, status }) => status && (
          <div className="inset stack tight intel-project" key={k}>
            <b className="amber">{projectName(c, k)} · 一期完成 · {status.readiness}</b>
            <p>{status.blocked || status.evidence}。{!status.blocked && ourTiming(ctx)}</p>
            <small>验收条件 · {k === 'market' && metCardTarget(c) ? reviewText(g, k, true, c) : focusedReview(g, k, c)}。以当轮结算为准。</small>
          </div>
        ))}
        <div className="inset stack tight">
          <div className="stack tight"><b className="mint">公司优势</b><BonusList text={ft.bonus} compact /></div>
          {c.pivot >= 0 && <small>{piv}　{DOSSIERS[c.faction].choices[c.pivot].benefit}</small>}
          {c.fundingBoost && <small className="mint">下一次融资额 +20%</small>}
          {!!c.deployment && <small className="mint">本轮可承接 {c.deployment} 点专属部署订单</small>}
        </div>
        <div className="flow">
          <em className="pill">资金 {money(c.cash)}</em>
          <em className="pill">科研 {c.science}</em>
          <em className="pill">集群 {c.cluster + 1} 级</em>
          <em className="pill">{c.techs.length} 项技术</em>
          <em className="pill">{c.firsts} 项首研</em>
          <em className="pill">用户份额 {shareOf(c)}%</em>
          <em className="pill">{fmt ? fmt.name : '无现行标准'}</em>
        </div>
        <div className="cols four">
          {ROUTE_KEYS.map((k) => {
            const { target, phase, difference } = projectProgress(g, c, k)
            return (
              <div className="inset stack tight" key={k} style={mark(ROUTES[k].color)}>
                <div className="spread">
                  <b className="color">{ROUTES[k].name}</b>
                  <span>{c[k]} / {target} 分</span>
                </div>
                <Bar value={c[k]} max={target} />
                <small>
                  {g.finish ? (c.project[k] === 2 ? '已通过验收 · ' + review(g, c, k).detail : '工程 ' + c.project[k] + ' / 2')
                    : c.project[k] ? projectName(c, k) + ' · 1 / 2'
                    : phase + ' · ' + (c[k] < target ? difference : projectReason(g, c, k) || '可以开工')}
                </small>
              </div>
            )
          })}
        </div>
        <p className="fine">
          {c.proofs.length} 项 AGI 试验 · {c.sectorsAudited.length} 个认证领域 · {c.tenders} 份采购合同 ·
          生态覆盖 {ecosystemCoverage(c)} 个领域 · {c.deals} 次合作
        </p>
      </section>
      <div className="cols two">
        <Section title="在售产品" extra={<Jump to="market">市场行情</Jump>}>
          {c.models.map((m) => (
            <button
              key={m.id}
              className="spread receipt intel-entry"
              onClick={() => go('market', 'sales', m.sector)}
            >
              <span>
                <SectorName i={m.sector} short />
                <small>{m.name}</small>
              </span>
              <span>
                {LICENSE[m.license].name}　¥{m.price}
                <small>
                  评测 {ratedQuality(m)} · 份额 {c.sales.find((s) => s.id === m.id)?.share ?? 0}%
                </small>
              </span>
              <ChevronRight size={15} />
            </button>
          ))}
          {!c.models.length && <p>还没有公开发布的产品。</p>}
        </Section>
        <Section
          title="最近动态"
          extra={
            <Jump to="industry" tab="chronicle">
              本局年表
            </Jump>
          }
        >
          {moves.length ? (
            moves.map((x, i) => (
              <div className="spread receipt" key={i}>
                <small>{turnLabel(g, x.turn)}</small>
                <span>{x.text}</span>
              </div>
            ))
          ) : (
            <p>首轮结算后开始记录。</p>
          )}
        </Section>
      </div>
    </>
  )
}
function VictoryPaths() {
  const ctx = useGame()
  const { g, me, go, focusPath, orders, undo, view } = ctx
  const rivals = rivalProjects(g, me.id)
  const race = reviewRace(ctx, rivals)
  const primary = race?.rival ?? rivals[0]
  const danger = primary?.status
  return (
    <>
      <div className="spread path-overview">
        {g.finish ? <p>{ending(g)}</p> : race ? (
          <p>
            <b className={race.gap > 0 ? 'mint' : 'amber'}>本轮验收竞争 · {race.lead}</b>　{race.comparison}。
            同轮通过先比结算时的达成率。
          </p>
        ) : danger ? (
          <p><b className="amber">{danger.title}</b>　{rivalBrief(ctx, danger)}</p>
        ) : <p>
          本局 {g.companies.length} 家公司 · {lengthOf(g)} 轮 · 2028 年起可提前立项（一期费用 +50%）
        </p>}
        {g.finish ? <Jump to="victory" tab="rank">查看排名</Jump> : danger ? (
          <button className="link nowrap" onClick={() => go('victory', 'intel', primary.c.id)}>
            查看对手 <ChevronRight size={14} />
          </button>
        ) : <Jump to="industry" tab="trials">AGI 试验 {testsComplete(g)} / 3</Jump>}
      </div>
      <div className="cols four path-cards">
        {ROUTE_KEYS.map((k, i) => {
          const r = ROUTES[k],
            grid = isComputeGrid(me, k),
            I = grid ? Server : pathIcons[k],
            achieved = finishedStage(me, k),
            { target, early, phase, difference, alternative } = projectProgress(g, me, k),
            stage = me.project[k],
            pending = orders.findIndex((a) => a.kind === 'project' && a.path === k)
          return (
            <section key={k} className="panel path-card stack" style={mark(focusPath === k ? 'var(--mint)' : '#acc5d2')}
              tabIndex={-1} aria-label={r.name + '胜利'} aria-current={view.index === i || undefined}>
              <div className="path-banner">
                <I size={30} />
                <div>
                  <small>{k === 'civic' ? <Term id="civic" /> : r.name}胜利{!g.finish && ' · ' + phase}</small>
                  <h3>{projectName(me, k)}</h3>
                </div>
              </div>
              <div className="spread">
                <b className="display color">
                  {me[k]} <small>/ {target} 分</small>
                </b>
                {me[k] < target && <em className="pill">{difference}</em>}
              </div>
              <RouteRace path={k} />
              <div className="stack tight path-tasks">
                <div className={achieved ? 'met' : ''}>
                  {achieved ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                  {!achieved ? (k === 'market' ? commercialGoal(me) : r.need) : k !== 'market' || g.finish ? '前置成就已完成'
                    : ctx.commercial.achievement}
                </div>
                {early && !g.finish && <small>{alternative}</small>}
                {k === 'civic' && !g.finish && pending < 0 && canHear(g, me) && (
                  <Act small className="project-hearing" a={{ kind: 'project', path: k, hearing: true }}>
                    听证并验收　{projectFee(g, me, k)}M
                  </Act>
                )}
              </div>
              {pending >= 0 && !g.finish ? (
                <button className="subtle path-undo" onClick={() => undo(pending)}>
                  {stage === 1 ? '撤回一期建设' : '撤回验收申请'}
                </button>
              ) : stage < 2 && !g.finish ? (
                <Act primary className="project-plain" a={{ kind: 'project', path: k }}>
                  {stage ? (k === 'civic' && canHear(g, me) ? '普通验收' : '申请验收') : early ? '提前立项' : '开建一期'}
                  {grid && (stage ? ' · 全网互联' : ' · 部署集群')}　{projectFee(g, me, k)}M
                </Act>
              ) : (
                <strong className="color">
                  {stage === 2 ? (g.finish ? '已通过验收' : '已申请本轮验收') : '工程 ' + stage + ' / 2'}
                </strong>
              )}
              <ReviewStatus path={k} compact />
              {rivals
                .filter((x) => x.k === k && (!danger || x !== primary))
                .map(({ c, status }) => (
                  <button key={c.id} className="link amber" onClick={() => go('victory', 'intel', c.id)}>
                    {c.name} · {status ? (status.blocked ? '暂不能验收' : '一期完成') : '已达标'} <ChevronRight size={14} />
                  </button>
                ))}
            </section>
          )
        })}
      </div>
      {!g.finish && <section className="panel">
        <div className="spread">
          <h3 className="inline">综合胜利
            <Tooltip title="胜利工程与综合胜利" label="验收与决胜规则">提前立项时，一期费用增加 50%，二期恢复常规分数和费用。先通过验收者胜出。{REVIEW_RULE}{TIE_RULE}</Tooltip>
          </h3>
          <button className="link" onClick={() => go('victory', 'rank')}>
            查看排名 <ArrowRight size={16} />
          </button>
        </div>
        <p>2035 年末无人完工时，依次比较综合分、声誉和资金。</p>
      </section>}
    </>
  )
}
export function Victory() {
  const { g, me, view, go } = useGame(),
    tab = view.tab || 'paths'

  return (
    <div className="page victory-page">
      <Head icon={Trophy} name="胜局" en="LEGACY">
        <Tabs
          items={[
            ['paths', '胜利路线'],
            ['rank', '行业排名'],
            ['history', '经营复盘'],
            ['intel', '公司情报'],
          ]}
          value={tab}
          set={(k) => go('victory', k)}
        />
      </Head>
      {tab === 'paths' ? (
        <VictoryPaths />
      ) : tab === 'intel' ? (
        <Competitor />
      ) : tab === 'rank' ? (
        <>
          <RankTable />
          <Comparison />
        </>
      ) : (
        <>
          <div className="cols four">
            {[
              ['累计营收', money(me.revenue)],
              [term('operatingProfit'), money(me.profits)],
              ['首研', me.firsts + ' 项'],
              [term('openWeights'), me.openCount + ' 份'],
              ['领先轮次', me.roundsLed + ' 轮'],
              ['采购合同', me.tenders + ' 份'],
              ['调低报价', me.cuts + ' 次'],
              ['紧急融资', me.rescued + ' 次'],
              ['可靠性认证', me.audits + ' 次'],
              ['通过议案', me.votes + ' 项'],
              ['达成合作', me.deals + ' 项'],
              ['AGI 试验', me.proofs.length + ' / 3'],
            ].map(([s, v]) => (
              <div className="panel" key={s}>
                <small>{s}</small>
                <h3>{v}</h3>
              </div>
            ))}
          </div>
          <Section title="公司里程碑">
            <div className="flow">
              {me.medals.map((x) => (
                <span className="pill amber" key={x}>
                  <Award size={14} />
                  {medalName(x)}
                </span>
              ))}
              {!me.medals.length && <p>尝试首研 5 项技术、覆盖 5 个市场或签下 3 份合同。</p>}
            </div>
          </Section>
          <Section title="回合财报">
            <div className="history-table scroller">
              <div className="history-line">
                <b>时期</b>
                <b>资金</b>
                <b>营收</b>
                <b>营业利润</b>
                <b>份额</b>
                <b>综合分</b>
              </div>
              {me.history
                .map((r, i) => (
                  <div className="history-line" key={i}>
                    <span>{turnLabel(g, i)}</span>
                    <span>{money(r.cash)}</span>
                    <span>{money(r.income)}</span>
                    <span className={r.profit < 0 ? 'danger' : 'mint'}>{signed(r.profit)}M</span>
                    <span>{r.share}%</span>
                    <b>{r.score}</b>
                  </div>
                ))
                .reverse()}
            </div>
          </Section>
        </>
      )}
    </div>
  )
}
