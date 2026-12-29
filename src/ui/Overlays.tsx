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
  Award,
} from 'lucide-react'
import { Heritage } from './Origins'
import { activeEpisode } from './Episodes'
import { WINDOW } from '../game/episodes'
import { BoardChoices, boardQuestion } from './Inbox'
import { Act, Jump, useGame, type Overlay } from './game'
import { RankTable, Chronicle, Treasury } from './Strategy'
import { MatchRoom } from './setup'
import { Modal, money, n1, Tabs, Brand, BonusList, Face, Scene, Link } from './common'
import { RoundReport } from './RoundReport'
import { FACTIONS, POLICIES, SECTORS, ROUTES, ROUTE_KEYS, SCENARIOS, RULES, medalName } from '../game/catalog'
import { yearEntry } from '../game/future'
import { yearOf, turnLabel, lengthOf, eraAt } from '../game/history'
import { NEWS, decisionFor } from '../game/world'
import { DOSSIERS } from '../game/dossiers'
import { ending, epilogue, gridRecord, winningProject } from '../game/legacy'
import { review, TIE_RULE } from '../game/review'
import { COMPUTE_GRID, isComputeGrid, score, scoreParts, ranking } from '../game/economy'
import { era, eraName, phaseInfo } from '../game/industry'
import type { Policy, Sale } from '../game/types'
import type { reviewRisk } from './victoryRace'

function LossReminder({ losses }: { losses: Sale[] }) {
  const { go } = useGame()
  return (
    <button className="tile-btn loss-reminder" onClick={() => go('market', 'losses')}>
      <span>
        {losses.length} 款产品预计亏损
        <small>{losses.map(s => SECTORS[s.sector].name).join('、')}</small>
      </span>
      <b className="mint nowrap push">查看亏损产品</b>
      <ChevronRight />
    </button>
  )
}

export function Overlays({ type, close, commit, reminder }: {
  type: Overlay; close: () => void; commit: () => void; reminder?: 'empty' | Sale[] | ReturnType<typeof reviewRisk>
}) {
  const ctx = useGame(),
    { g, me, plan, fx, go, open, orders, archive, net, menu, guide, store, options, locked } = ctx
  const [tab, setTab] = useState('summary')
  const year = yearOf(g),
    d = decisionFor(g, me.id),
    voted = orders.find((a) => a.kind === 'vote')
  const yearRow = yearEntry(year)
  const episode = activeEpisode(g)
  const shortfall = me.cash + fx.profit < 0
  const risk = reminder && reminder !== 'empty' && !Array.isArray(reminder) ? reminder : undefined

  switch (type) {
    case 'menu': {
      return (
        <Modal title={me.name} superTitle={turnLabel(g) + '　 /　' + eraName(g)} close={close}>
          <div className="stack tight pause">
            <div className="note spread">
              <div>
                <small>{SCENARIOS[g.config.scenario].name} · 世界种子</small>
                <h3 className="mono">{g.config.seed}</h3>
              </div>
              <span className="pill">
                {episode ? '挑战' : net ? '联机' : '单人'} · {(episode?.elapsed ?? g.turn) + 1} / {episode ? WINDOW : lengthOf(g)}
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
            {g.reports[me.id] && (
              <button className="subtle" onClick={() => open('report')}>
                <FileText size={18} /> {g.finish ? '末轮简报' : '上轮简报'}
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
    }
    case 'end':
      return (
        <Modal
          title={net ? '提交本轮计划？' : '结束本轮经营？'}
          superTitle={(episode ? '挑战第 ' + (episode.elapsed + 1) + ' / ' + WINDOW : '第 ' + (g.turn + 1)) + ' 轮　/　' + turnLabel(g)}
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
                  还剩 {plan.ap} 点行动
                </h4>
                <p>未使用的行动不会累积到下一轮。</p>
              </div>
            )}
            {reminder === 'empty' ? (
              <button className="tile-btn" onClick={() => go('model', 'editor')}>
                <span>当前无在售产品<small>工资与设施维护费仍会持续扣除</small></span>
                <b className="mint nowrap push">模型工坊</b>
                <ChevronRight />
              </button>
            ) : Array.isArray(reminder) ? <LossReminder losses={reminder} /> : risk && (
              <button className="tile-btn review-risk" onClick={() => shortfall
                ? open('finance') : go('victory', 'paths', ROUTE_KEYS.indexOf(risk.path))}>
                <span>
                  <b className="amber">{ROUTES[risk.path].name}验收有风险</b>
                  <small>{risk.detail}</small>
                </span>
                <b className="mint nowrap push">{shortfall ? '查看融资' : '查看验收'}</b>
                <ChevronRight />
              </button>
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
            {shortfall && !risk && (
              <div className="note">
                <h4 className="danger">预计出现资金缺口</h4>
                <p>
                  期末资金为负时会触发紧急融资。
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
      const ready = me.pivot < 0 && file.ready(me)
      const pending = me.pivot >= 0 && ctx.original.pivot < 0
      return (
        <Modal title={me.name} superTitle={'COMPANY  /  ' + f.badge} close={close} wide="wide">
          <div className="stack">
            <div className="spread">
              <div className="feature-title">
                <Brand f={me.faction} size={42} />
                <div>
                  <h3>{file.theme}</h3>
                  <BonusList text={f.bonus} compact />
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
            <div className="subhead">战略转型　·　每局可选一项专长</div>
            {me.pivot < 0 ? (
              <div>
                <p>
                  <b className={ready ? 'mint' : 'amber'}>{ready ? '已达标' : '未达标'}　</b>
                  {file.trigger}。
                </p>
                <small>回合结算后，本局不能改选。</small>
              </div>
            ) : (
              <p>{pending ? '转型已加入本轮计划。' : '本局已转型，不能改选。'}</p>
            )}
            <div className="cols two">
              {file.choices.map((x, i) => (
                <div key={i} className="inset stack tight">
                  <h3>{x.name}</h3>
                  <p>{x.benefit}</p>
                  {me.pivot === i ? (
                    <span className="mint">{pending ? '已加入计划' : '已选择'}</span>
                  ) : ready ? (
                    <Act a={{ kind: 'pivot', index: i }}>选择{x.name}</Act>
                  ) : null}
                </div>
              ))}
            </div>
            <div className="subhead">经营方针</div>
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
          superTitle={d.year ? d.year + ' 年　/　董事会决策' : '董事会来信'}
          close={close}
          wide="medium"
        >
          <div className="stack board-meeting">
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
              <p>{boardQuestion(d, ctx.original)}</p>
            </div>
            <BoardChoices event={d} />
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
              <p>今年{SECTORS[yearRow[3]].name}需求增加 20%。</p>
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
    case 'report':
      return <RoundReport close={close} />
    case 'resultRecap':
      return <RoundReport from="result" close={() => open('result')} />
    case 'episodeRecap':
      return <RoundReport from="episode" close={() => open('episode')} />
    case 'session':
      return net?.room ? <MatchRoom net={net} close={close} menu={menu} /> : null
    case 'result': {
      const f = g.finish
      if (!f) return null
      const win = g.companies[f.winner],
        success = f.shared.includes(me.id)
      const { company, path, contested } = winningProject(g, me.id)
      const grid = isComputeGrid(company, path)
      const basis = grid && review(g, company, 'market').basis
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
              {grid ? (
                <img className="compute-grid-art" src="./art/compute-grid.png" alt="海湾机房的显卡集群接入全球算力网络" />
              ) : <Scene id={era(g)} era />}
              <div className="stack tight">
                <div className="eyebrow">
                  {g.config.seed}　/　{g.turn + 1} 轮
                  {g.origins ? ' + ' + g.origins.records.length + ' 轮序章' : ''}
                  {basis && <span className="mint">　/　{basis}</span>}
                </div>
                <h2>
                  {f.shared.length > 1
                    ? f.shared.map((id) => g.companies[id].name).join('、') + ' · 并列胜出'
                    : win.name + ' · ' + (grid ? COMPUTE_GRID.name + '建成' : victory)}
                </h2>
                {grid && tab !== 'timeline' && <p>
                  {f.shared.length > 1 && `${company.name} 建成了「${COMPUTE_GRID.name}」。`}
                  {gridRecord(company)}
                </p>}
                {(!grid || contested) && <p>{ending(g)}</p>}
                <button className="link" onClick={() => open('resultRecap')}>末轮简报 <ArrowRight size={15} /></button>
                {!grid && <p>
                  行业共经历了 {winters} 次寒冬。{g.episode ? me.name + ' ' : '你'}主导了 {changed} 次变革，率先掌握了{' '}
                  {me.firsts} 项技术，发布了 {me.count} 个模型版本。
                </p>}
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
                  <p>{epilogue(g, me.id)}</p>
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
                  先将各项原始分数相加，再对总分四舍五入。{TIE_RULE}
                </small>
              </div>
            ) : (
              <div className="stack">
                <p>
                  {me.name}的综合分为 {score(g, me)} 分，累计营收 {money(me.revenue)}，赢得 {me.tenders}{' '}
                  份采购合同。共开放 {me.openCount} 份模型权重，同行据此训练衍生模型 {me.forks} 次，社区采用 {me.communityForks ?? 0} 次。
                </p>
                <div className="flow">
                  {me.medals.map((x) => (
                    <em className="pill amber" key={x}>
                      <Award size={14} />
                      {medalName(x)}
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
