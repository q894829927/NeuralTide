import { useState } from 'react'
import {
  Zap,
  ArrowRight,
  Check,
  BookOpen,
  Home,
  Save,
  Settings,
  Library,
  ChevronRight,
  FileText,
  Landmark,
  ChevronsRight,
  Network,
  Star,
  RadioTower,
  Award,
  CheckCircle2,
} from 'lucide-react'
import { Heritage } from './Origins'
import { Act, Jump, useGame, type Overlay } from './game'
import { RankTable, Chronicle, Treasury } from './Strategy'
import { MatchRoom } from './setup'
import { Modal, money, n1, signed, Tabs, SectorName, Brand, Face, Scene, Link } from './common'
import { FACTIONS, POLICIES, SECTORS, ROUTES, ROUTE_KEYS, SCENARIOS, RULES } from '../game/catalog'
import { yearEntry } from '../game/future'
import { yearOf, turnLabel, lengthOf, eraAt } from '../game/history'
import { NEWS, DECISIONS } from '../game/world'
import { DOSSIERS } from '../game/dossiers'
import { ending, epilogue } from '../game/legacy'
import { score, scoreParts, ranking, projectRivals } from '../game/economy'
import { era, eraName, phaseInfo, FRONTS } from '../game/industry'
import type { Policy } from '../game/types'
export function Overlays({ type, close, commit }: { type: Overlay; close: () => void; commit: () => void }) {
  const ctx = useGame(),
    { g, me, plan, fx, go, open, orders, archive, net, menu, guide, store, options, locked } = ctx
  const [tab, setTab] = useState('summary')
  const year = yearOf(g),
    d = DECISIONS[g.env.decision],
    voted = orders.find((a) => a.kind === 'vote')
  const yearRow = yearEntry(year)

  switch (type) {
    case 'menu':
      return (
        <Modal title={me.name} superTitle={turnLabel(g) + '　 /　' + eraName(g)} close={close}>
          <div className="stack tight pause">
            <div className="note spread">
              <div>
                <small>{SCENARIOS[g.config.scenario].name} · 世界种子</small>
                <h3 className="mono">{g.config.seed}</h3>
              </div>
              <span className="pill">
                {net ? '联机' : '单人'} · {g.turn + 1} / {lengthOf(g)}
              </span>
            </div>
            <button onClick={close} className="primary">
              继续经营 <ArrowRight size={18} />
            </button>
            {ctx.lesson && ctx.lesson.state !== 'complete' && !g.finish && (
              <button
                className="subtle"
                onClick={() => {
                  ctx.teach({ state: ctx.lesson?.state === 'paused' ? 'active' : 'paused' })
                  close()
                }}
              >
                <BookOpen size={17} />
                {ctx.lesson.state === 'paused' ? '继续新手指导' : '暂停新手指导'}
              </button>
            )}
            {!net ? (
              <button
                className="subtle"
                onClick={() => {
                  close()
                  store()
                }}
              >
                <Save size={18} />
                保存进度
              </button>
            ) : (
              <button className="subtle" onClick={() => open('session')}>
                <Network size={18} />
                对战房间
              </button>
            )}
            <div className="cols two">
              <button
                className="subtle"
                onClick={() => {
                  close()
                  guide()
                }}
              >
                <BookOpen size={17} />
                经营手册
              </button>
              <button
                className="subtle"
                onClick={() => {
                  close()
                  archive()
                }}
              >
                <Library size={17} />
                产业档案
              </button>
            </div>
            <button
              className="subtle"
              onClick={() => {
                close()
                options()
              }}
            >
              <Settings size={18} />
              游戏设置
            </button>
            <button
              className="bare"
              onClick={() => {
                close()
                menu()
              }}
            >
              <Home size={18} />
              返回主菜单
            </button>
          </div>
        </Modal>
      )
    case 'end':
      return (
        <Modal
          title={net ? '提交本轮计划？' : '结束本轮经营？'}
          superTitle={'TURN ' + (g.turn + 1) + '　/　' + turnLabel(g)}
          close={close}
          footer={
            <>
              <button className="subtle" onClick={close}>
                继续安排
              </button>
              <button data-silent className="primary" onClick={commit} data-focus>
                {net ? '确认提交' : '确认结束'} <ChevronsRight size={18} />
              </button>
            </>
          }
        >
          <div className="stack">
            {plan.ap > 0 && (
              <div className="note">
                <h4 className="inline amber">
                  <Zap size={18} />
                  还有 {plan.ap} 个行动点
                </h4>
                <p>未使用的行动不会累积到下一轮。</p>
              </div>
            )}
            {d && !orders.some((o) => o.kind === 'choice') && (
              <button className="tile-btn" onClick={() => open('choice')}>
                <FileText />
                <span>
                  董事会待决<small>{d.title}</small>
                </span>
                <ChevronRight />
              </button>
            )}
            {!!g.env.ballot.length && !voted && (
              <button className="tile-btn" onClick={() => open('congress')}>
                <Landmark />
                <span>
                  尚未表决<small>产业议会正在征求你的意见</small>
                </span>
                <ChevronRight />
              </button>
            )}
            {me.cash + fx.profit < 0 && (
              <div className="note">
                <h4 className="danger">预计出现现金缺口</h4>
                <p>
                  结算为负会触发紧急融资。
                  <button className="link" onClick={() => open('finance')}>
                    查看融资
                  </button>
                </p>
              </div>
            )}
            <p>
              {net
                ? '所有公司提交后同时结算。等待期间可以撤回。'
                : '各家公司将同步发布产品、开标并分配订单。'}
            </p>
          </div>
        </Modal>
      )
    case 'heritage':
      return (
        <Modal
          title={me.name + ' 创立'}
          superTitle="2012　/　从实验室到公司"
          close={close}
          wide="medium"
          footer={
            <button className="primary push" onClick={close}>
              进入园区 <ArrowRight size={16} />
            </button>
          }
        >
          <Heritage g={g} id={me.id} />
        </Modal>
      )
    case 'profile': {
      const file = DOSSIERS[me.faction],
        f = FACTIONS[me.faction]
      const applied = orders.find((o) => o.kind === 'policy')
      return (
        <Modal title={me.name} superTitle={'COMPANY  /  ' + f.badge} close={close} wide="wide">
          <div className="stack">
            <div className="spread">
              <div className="feature-title">
                <Brand f={me.faction} size={42} />
                <div>
                  <h3>{file.theme}</h3>
                  <p>{f.bonus}</p>
                </div>
              </div>
              <button
                className="link nowrap"
                onClick={() => {
                  close()
                  archive(me.faction)
                }}
              >
                原型档案 <BookOpen size={15} />
              </button>
            </div>
            {g.origins && (
              <details>
                <summary className="mint">科研序章 · 查看继承的积累与能力</summary>
                <Heritage g={g} id={me.id} />
              </details>
            )}
            <div className="subhead">战略转型　·　达成「{file.trigger}」后永久二选一</div>
            <div className="cols two">
              {file.choices.map((x, i) => (
                <div key={i} className="inset stack tight">
                  <h3>{x.name}</h3>
                  <p>{x.benefit}</p>
                  {me.pivot === i ? (
                    <span className="mint">已选择</span>
                  ) : me.pivot < 0 && file.ready(me) ? (
                    <Act a={{ kind: 'pivot', index: i }}>确认转型</Act>
                  ) : (
                    <small>{me.pivot < 0 ? '尚未满足条件' : '本局已选其他路线'}</small>
                  )}
                </div>
              ))}
            </div>
            <div className="subhead">
              经营方针　·　{g.industry.start === g.turn ? '新时代首轮可免费切换' : '切换消耗 1 行动'}
            </div>
            <div className="policy-list">
              {(Object.keys(POLICIES) as Policy[]).map((k) => (
                <div key={k} className="spread">
                  <div>
                    <b>{POLICIES[k].name}</b>
                    <small>{POLICIES[k].desc}</small>
                  </div>
                  {me.policy === k ? (
                    <span className="pill mint">执行中</span>
                  ) : applied && ctx.original.policy === k ? (
                    <button className="minor" onClick={() => ctx.undo(orders.indexOf(applied))}>
                      还原
                    </button>
                  ) : (
                    <Act a={{ kind: 'policy', value: k }} small>
                      切换
                    </Act>
                  )}
                </div>
              ))}
            </div>
          </div>
        </Modal>
      )
    }
    case 'finance':
      return (
        <Modal
          title="资金与运营"
          superTitle={'FINANCE  /  ' + turnLabel(g)}
          close={close}
          wide="wide finance-modal"
        >
          <Treasury />
          <div className="spread modal-links">
            <button className="link" onClick={() => open('profile')}>
              经营方针 · {POLICIES[me.policy].name}
            </button>
            <Jump to="industry" tab="capital">
              资本周期
            </Jump>
          </div>
        </Modal>
      )
    case 'choice':
      return !d ? null : (
        <Modal
          title={d.title}
          superTitle={d.year ? d.year + ' 年　/　董事会决策' : '董事会来信　/　免行动'}
          close={close}
          wide="medium"
        >
          <div className="stack">
            {d.fact && (
              <div className="note">
                <h4>行业动态</h4>
                <p>
                  {d.fact} <Link href={d.source!} />
                </p>
              </div>
            )}
            <div className="feature-title">
              <Face id={0} size={46} />
              <p>{d.text}</p>
            </div>
            {d.options.map((o, i) => {
              const a = { kind: 'choice' as const, index: i },
                chosen = orders.some((x) => x.kind === 'choice' && x.index === i)
              const reason = ctx.can(a)
              return (
                <button
                  key={i}
                  data-silent
                  className={'tile-btn ' + (chosen ? 'picked' : '')}
                  onClick={() => ctx.submit(a)}
                  disabled={!!reason || chosen}
                >
                  <span className="mono mint">0{i + 1}</span>
                  <span>
                    <b>{o.name}</b>
                    <small>{reason || o.detail}</small>
                  </span>
                  {chosen ? <Check size={18} /> : <ChevronRight size={17} />}
                </button>
              )
            })}
            <small>三选一，不占行动点，结束回合前可撤回。</small>
          </div>
        </Modal>
      )
    case 'history':
      return (
        <Modal title={yearRow[0]} superTitle={'产业年表　/　' + year} close={close} wide="medium">
          <div className="stack">
            <Scene id={eraAt(year)} era className="year-art" />
            <p>{yearRow[1]}</p>
            {yearRow[2] && <Link href={yearRow[2]}>查看原始论文或发布记录</Link>}
            <div className="note">
              <h4>市场影响</h4>
              <p>
                今年{SECTORS[yearRow[3]].name}需求获得 20% 年度热度加成。局内技术变革由各公司的实际行动推动。
              </p>
            </div>
            <div className="spread">
              <button
                className="link"
                onClick={() => {
                  close()
                  archive(undefined, year)
                }}
              >
                查阅年表 <ArrowRight size={14} />
              </button>
              <Jump to="industry" tab="chronicle">
                对照本局历史
              </Jump>
            </div>
          </div>
        </Modal>
      )
    case 'news':
      return (
        <Modal
          title={NEWS[g.env.news].title}
          superTitle="INDUSTRY WIRE  /  本轮快讯"
          close={close}
          wide="medium"
        >
          <div className="stack">
            <p>{NEWS[g.env.news].text}</p>
            <div className="note">
              <h4>{phaseInfo(g).name}</h4>
              <p>
                {g.industry.cause}
                {phaseInfo(g).desc}
              </p>
              <Jump to="industry" tab="capital">
                查看资本走势
              </Jump>
            </div>
            {g.rule && (
              <p>
                议会决议 · {RULES[g.rule].name}　{RULES[g.rule].desc}
              </p>
            )}
            {d && (
              <button className="tile-btn" onClick={() => open('choice')}>
                <FileText />
                <span>
                  <b>{d.title}</b>
                  <small>本轮董事会决策</small>
                </span>
                <ChevronRight />
              </button>
            )}
            <button className="link" onClick={() => open('congress')}>
              进入产业议会 <ArrowRight size={15} />
            </button>
          </div>
        </Modal>
      )
    case 'congress':
      return (
        <Modal title="产业议会" superTitle="INDUSTRY COUNCIL" close={close} wide="medium">
          <div className="stack">
            {g.rule && (
              <div className="note">
                <h4>当前实施 · {RULES[g.rule].name}</h4>
                <p>{RULES[g.rule].desc}</p>
              </div>
            )}
            <p>
              {g.env.ballot.length
                ? '每家公司一票，票数最多的议案从下轮起生效，持续至下次表决。平票按世界种子抽签。'
                : '产业议会在 2014、2017、2020、2022、2026、2029、2031 年的最后一轮开会。票选议案影响所有公司，直至下一次议会。'}
            </p>
            {g.env.ballot.map((key) => (
              <button
                className={'tile-btn ' + (voted?.kind === 'vote' && voted.value === key ? 'picked' : '')}
                onClick={() => ctx.submit({ kind: 'vote', value: key })}
                key={key}
                disabled={locked}
              >
                <Landmark />
                <span>
                  <b>{RULES[key].name}</b>
                  <small>{RULES[key].desc}</small>
                </span>
                {voted?.kind === 'vote' && voted.value === key ? (
                  <Check size={18} />
                ) : (
                  <ChevronRight size={18} />
                )}
              </button>
            ))}
            <Jump to="industry" tab="standards">
              参与标准竞争
            </Jump>
          </div>
        </Modal>
      )
    case 'report': {
      const r = g.reports[me.id]
      if (!r) return null
      const c = ctx.original,
        latest = c.history.at(-1)!,
        past = c.history.at(-2)
      const news = g.log.filter((l) => l.turn === r.turn && l.who !== c.id)
      const fresh = g.turn === g.industry.start && g.turn > 0 && !g.finish
      const danger = projectRivals(g, c.id).find((x) => x.started)
      const wave = fresh ? g.industry.waves.at(-1) : undefined
      return (
        <Modal
          title={fresh ? '进入' + eraName(g) + '时代' : '回合简报'}
          superTitle={turnLabel(g, r.turn) + '　/　' + c.name}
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
          <div className="stack">
            {danger && (
              <button className="tile-btn" onClick={() => go('victory')}>
                <Star size={20} className="amber" />
                <span>
                  <b className="amber">
                    {danger.c.name} 距{ROUTES[danger.k].name}胜利只差一期
                  </b>
                  <small>查看工程进度。同轮通过验收先比完工路线的达成百分比。</small>
                </span>
                <ChevronRight size={18} />
              </button>
            )}
            {wave && (
              <div className="wave-row report-wave">
                <Scene id={era(g)} era />
                <div>
                  <h3>{FRONTS[wave.id].name}</h3>
                  <p>{FRONTS[wave.id].tail}</p>
                  <small>{FRONTS[wave.id].impact} · 本轮可免费切换经营方针</small>
                </div>
              </div>
            )}
            {net?.room?.state.clock?.late.includes(me.id) && (
              <p className="note amber">上轮倒计时结束时尚未提交，电脑代行了这一轮。你现在已恢复手动经营。</p>
            )}
            <div className="report-kpis">
              {[
                ['资金净变化', signed(r.delta) + 'M'],
                ['营业利润', signed(r.profit) + 'M'],
                ['用户份额', latest.share + '%'],
                ['综合分', signed(latest.score - (past?.score || 0))],
              ].map(([s, v]) => (
                <div key={s}>
                  <small>{s}</small>
                  <strong className={v.startsWith('-') ? 'danger' : 'mint'}>{v}</strong>
                </div>
              ))}
            </div>
            {ctx.lesson?.state === 'active' && c.sales.length > 0 && (
              <div className="note lesson-report">
                <b>
                  {c.models.every((m) => m.released === r.turn) && !c.retired.length
                    ? '第一笔生意'
                    : '经营回顾'}
                </b>
                <p>
                  {c.models.find((m) => m.id === c.sales[0].id)?.name} 吸引了 {c.sales[0].units}{' '}
                  万用户。营业利润反映日常收支，资金净变化还包括训练、咨询等一次性收支。
                </p>
              </div>
            )}
            <Tabs
              items={[
                ['summary', '本轮要闻'],
                ['money', '经营明细'],
                ['competitors', '竞争动态', news.length],
              ]}
              value={tab}
              set={setTab}
            />
            {tab === 'summary' ? (
              <div className="brief-list">
                {r.lines.length ? (
                  r.lines.map((x, i) => (
                    <div className={'brief-line ' + x.kind} key={i}>
                      {x.kind === 'star' ? (
                        <Star size={16} />
                      ) : x.kind === 'good' ? (
                        <CheckCircle2 size={16} />
                      ) : (
                        <RadioTower size={16} />
                      )}
                      <span>{x.text}</span>
                    </div>
                  ))
                ) : (
                  <p>产品持续运营，新增 {r.science} 科研。</p>
                )}
                <div className="flow result-progress">
                  {ROUTE_KEYS.map((k) => (
                    <span key={k} style={{ color: ROUTES[k].color }}>
                      {ROUTES[k].name} {signed(latest[k] - (past?.[k] || 0))}
                    </span>
                  ))}
                </div>
                {!g.finish && (
                  <div className="inset next-news">
                    <span className="pill amber">新回合</span> {NEWS[g.env.news].text}
                  </div>
                )}
              </div>
            ) : tab === 'money' ? (
              <div>
                {(
                  [
                    ['产品收入', r.revenue],
                    ['服务成本', -r.service],
                    ['固定收入与补贴', r.grant],
                    ['工资与维护', -r.salary - r.upkeep],
                    ['标准授权与股息', r.royalty - r.dividends],
                    ['行动净额', -r.spend],
                    ...(r.transfers ? [['签约金预留与收回', r.transfers]] : []),
                    ...(r.emergency ? [['紧急融资', r.emergency]] : []),
                    ['招标入账', r.orders],
                    ['算力供货净收入', r.hosting],
                    ['显卡销售与回收', r.hardware || 0],
                    ['训练补租返还', r.discount],
                    ['中标和购卡支出', -r.bids],
                  ] as [string, number][]
                ).map(([s, v]) => (
                  <div key={s} className="spread receipt">
                    <span>{s}</span>
                    <b className={v < 0 ? 'soft' : 'mint'}>{signed(v)}M</b>
                  </div>
                ))}
                {c.sales.map((x) => (
                  <div className="spread receipt" key={x.id}>
                    <SectorName i={x.sector} />
                    <span>
                      {x.units} 万 · {x.share}%
                    </span>
                    <b>{money(x.revenue)}</b>
                  </div>
                ))}
              </div>
            ) : (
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
    case 'session':
      return net?.room ? <MatchRoom net={net} close={close} menu={menu} /> : null
    case 'result': {
      const f = g.finish
      if (!f) return null
      const win = g.companies[f.winner],
        success = f.shared.includes(me.id)
      const victory = f.victory === 'score' ? '综合胜利' : ROUTES[f.victory].name + '胜利'
      const stats = g.industry.diagram,
        winters = stats.filter((x, i) => x.phase === 'winter' && stats[i - 1]?.phase !== 'winter').length
      const changed = g.industry.waves.filter((x) => x.pioneer === me.id).length
      const comparison = win.id !== me.id ? win : ranking(g).find((x) => x.id !== me.id)!
      const mine = scoreParts(g, me),
        other = scoreParts(g, comparison)
      return (
        <Modal
          title={
            f.shared.length > 1 ? '并列胜出' : success ? victory : '终局 · ' + win.name + ' 赢得' + victory
          }
          superTitle={'NEURAL TIDE  /  ' + turnLabel(g)}
          close={close}
          wide="wide"
          footer={
            <>
              <button
                className="subtle"
                onClick={() => {
                  close()
                  menu()
                }}
              >
                <Home size={16} />
                主菜单
              </button>
              <button className="link push" onClick={() => go('victory', 'history')}>
                复盘经营
              </button>
              <button className="primary" onClick={close}>
                查看棋盘 <ArrowRight size={16} />
              </button>
            </>
          }
        >
          <div className="stack">
            <div className="result-hero">
              <Scene id={era(g)} era />
              <div className="stack tight">
                <div className="eyebrow">
                  {g.config.seed}　/　{g.turn + 1} 经营回合
                  {g.origins ? ' + ' + g.origins.records.length + ' 轮序章' : ''}
                </div>
                <h2>
                  {f.shared.length > 1
                    ? f.shared.map((id) => g.companies[id].name).join('、') + ' · 并列胜出'
                    : win.name + ' · ' + victory}
                </h2>
                <p>{ending(g)}</p>
                <p>
                  这段产业史经历 {winters} 次寒冬。{g.episode ? me.name : '你'}主导了 {changed} 次变革、抢下{' '}
                  {me.firsts} 项首研，发布 {me.count} 个版本。
                </p>
              </div>
            </div>
            <Tabs
              items={[
                ['summary', '最终排名'],
                ['scores', '评分明细'],
                ['timeline', '被改写的历史'],
                ['detail', '公司成就'],
              ]}
              value={tab}
              set={setTab}
            />
            {tab === 'summary' ? (
              <RankTable />
            ) : tab === 'timeline' ? (
              <>
                <div className="note">
                  <h4>产业后记</h4>
                  <p>{epilogue(g)}</p>
                </div>
                <Chronicle short />
              </>
            ) : tab === 'scores' ? (
              <div className="stack tight">
                <div className="score-row">
                  <span>综合分构成</span>
                  <b className="mint">{me.name}</b>
                  <b>{comparison.name}</b>
                </div>
                {(Object.keys(mine) as (keyof typeof mine)[]).map((k) => (
                  <div key={k} className="score-row">
                    <span>{k}</span>
                    <b className={mine[k] > other[k] ? 'mint' : mine[k] < other[k] ? 'amber' : ''}>
                      {n1(mine[k])}
                    </b>
                    <span>{n1(other[k])}</span>
                  </div>
                ))}
                <div className="score-row">
                  <b>合计</b>
                  <strong>{score(g, me)}</strong>
                  <strong>{score(g, comparison)}</strong>
                </div>
                <small>
                  合计按未取整分值求和后四舍五入。同轮通过验收先比完工路线达成百分比，再比综合分、声誉、资金。无人完工时从综合分开始比较。
                </small>
              </div>
            ) : (
              <div className="stack">
                <p>
                  带领{me.name}收获 {score(g, me)} 分，累计营收 {money(me.revenue)}，赢得 {me.tenders}{' '}
                  份采购合同。公开的 {me.openCount} 份权重被同行衍生 {me.forks} 次。
                </p>
                <div className="flow">
                  {me.medals.map((x) => (
                    <em className="pill amber" key={x}>
                      <Award size={14} />
                      {x}
                    </em>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )
    }
    default:
      return null
  }
}
