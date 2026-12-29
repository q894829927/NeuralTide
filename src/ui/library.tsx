import { useState, useEffect, useRef, type ReactNode } from 'react'
import { term } from '../text/terms'
import {
  ChevronRight,
  BookOpen,
  Atom,
  BriefcaseBusiness,
  Lightbulb,
  Network,
  Globe2,
  Landmark,
  Microscope,
  ScrollText,
  Keyboard,
} from 'lucide-react'
import { DOSSIERS, CASES } from '../game/dossiers'
import { EPISODES } from '../game/episodes'
import { COMPUTE_GRID } from '../game/economy'
import type { Legacy } from '../game/legacy'
import { REVIEW, REVIEW_RULE, TIE_RULE, HEARING_RULE } from '../game/review'
import { API_DAY_RULE } from '../game/programs'
import { FRONTS } from '../game/industry'
import { FACTIONS, SECTORS, ROUTES, ROUTE_KEYS, SCENARIOS, medalName } from '../game/catalog'
import { FOUNDRY, FUTURE, yearEntry } from '../game/future'
import { ArchiveArt } from './Origins'
import { NetworkGuide } from './Cities'
import { ORIGINS, TRADITIONS } from '../game/origins'
import { EARLY_YEARS, eraAt, END_YEAR } from '../game/history'
import { ASCEND_YEAR, GPU_GAIN, GPU_RESEARCH, GPU_PREMIUM, INDUSTRY_SAVING, LINK_POWER } from '../game/gpu'
import { Modal, Link, Tabs, Brand, BonusList, Scene, mark } from './common'
export function Dossier({ index }: { index: number }) {
  const f = FACTIONS[index],
    d = DOSSIERS[index]
  return (
    <div className="dossier stack" style={mark(f.color)}>
      <div className="feature-title">
        <Brand f={index} size={52} />
        <div>
          <div className="eyebrow color">
            {f.badge} / {f.models}
          </div>
          <h2>{f.name}</h2>
        </div>
      </div>
      <h3>{d.theme}</h3>
      <div className="facts">
        {d.facts.map(([y, t, url]) => (
          <div key={url}>
            <strong>{y}</strong>
            <p>{t}</p>
            <Link href={url}>原文</Link>
          </div>
        ))}
      </div>
      <div className="note">
        <h4>经营启示</h4>
        <p>{d.lesson}</p>
        <p>{d.risk}</p>
      </div>
      <div className="subhead">游戏内特性</div>
      <BonusList text={f.bonus} />
      <div className="subhead">战略转型</div>
      <div>
        <p>转型要求　{d.trigger}。</p>
        <small>达标后，点击顶栏的公司名称，花 1 点行动选择下方一项专长。回合结算后，本局不能改选。</small>
      </div>
      <div className="cols two">
        {d.choices.map((x) => (
          <div key={x.name} className="inset">
            <h4 className="color">{x.name}</h4>
            <p>{x.benefit}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
function Records({ list, again }: { list: Legacy[]; again?: (entry: Legacy) => void }) {
  const [i, pick] = useState(0),
    entry = list[i]
  if (!entry)
    return (
      <div className="empty">
        <ScrollText size={38} />
        <h3>还没有完成的对局</h3>
        <p>完成一局后，来这里查看你的产业史。可以用同一开局尝试另一条路线。</p>
      </div>
    )
  const same = list.find((x, j) => i !== j && x.config.seed === entry.config.seed)
  const wins = list.filter((x) => x.won)
  // 单独获胜时 winner 就是自己的名称。并列时它列出所有赢家，victory 只记录首位的路线。
  const sharedWin = entry.won && entry.winner !== entry.name
  const result = sharedWin ? '并列胜出' : entry.victory === 'score' ? '综合胜利' : ROUTES[entry.victory].name + '胜利'
  return (
    <>
      <div className="flow recap-stats">
        <span className="pill">已完成 {list.length} 局</span>
        <span className="pill mint">获胜 {wins.length} 局</span>
        <span className="pill">
          执掌 {new Set(list.map((x) => x.faction)).size} / {FACTIONS.length} 家
        </span>
        <span className="pill">胜利方式 {new Set(wins.map((x) => x.victory)).size} / 5</span>
      </div>
      <div className="library-grid">
        <nav className="library-menu">
          {list.map((r, k) => (
            <button key={k} className={i === k ? 'on' : ''} onClick={() => pick(k)}>
              <Brand f={r.faction} size={30} />
              <span>
                {r.name}
                <small>
                  {r.config.seed} · {r.won ? '胜出' : '第 ' + r.place + ' 名'}
                </small>
              </span>
            </button>
          ))}
        </nav>
        <div className="library-main scroller stack" key={i}>
          <div className="spread">
            <div>
              <h3>{entry.winner} · {result}</h3>
              <small>
                {entry.online ? '联机' : '单人'} · {SCENARIOS[entry.config.scenario].name} · {entry.turns}{' '}
                轮
                {entry.config.origins ? '（含科研序章）' : ''} · {entry.config.seed}
              </small>
            </div>
            {!entry.online && again && (
              <button className="minor" onClick={() => again(entry)}>
                重演此局 <ChevronRight size={14} />
              </button>
            )}
          </div>
          <p>{entry.scene}</p>
          {entry.handoff && <div className="mint">年代开局 · {entry.handoff.year + 1} 年接手</div>}
          {entry.episode && (
            <p className="amber">
              历史挑战 · {EPISODES[entry.episode.id].title}　{entry.episode.stars} 星
            </p>
          )}
          <div className="inset stack tight">
            <b className="mint">
              {entry.name}　{entry.score} 分 · 第 {entry.place} 名
            </b>
            <p>
              主导 {entry.leads} 次变革，发布 {entry.throughput} 款模型，最终客户份额 {entry.share}%，总营收{' '}
              {entry.revenue}M。
            </p>
            {same && (
              <small>
                使用相同种子的另一局 · {same.name} 取得 {same.score} 分，{same.winner} 在 {same.date} 胜出。
              </small>
            )}
          </div>
          <h4>产业演进</h4>
          {entry.history.map((w, j) => (
            <div key={w.id} className="rule">
              <small>
                {w.date} · {w.pioneer}
              </small>
              <p>
                {FRONTS[w.id].name}
                {w.format ? ' · ' + w.format : ''}
              </p>
              {same?.history[j] && same.history[j].id !== w.id && (
                <small className="amber">另一局率先突破的是「{FRONTS[same.history[j].id].name}」</small>
              )}
            </div>
          ))}
          <div className="flow">
            {entry.medals.map((m) => (
              <span className="pill" key={m}>
                {medalName(m)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className="fine">
        本机保留最近 50
        种不同结局。重演单人对局时，游戏会沿用原来的公司、对手设置和世界种子。你可以试试不同的经营策略，比较两局的产业变化。
      </p>
    </>
  )
}
const archiveYears = [...EARLY_YEARS, ...Array.from({ length: END_YEAR - 2012 + 1 }, (_, i) => 2012 + i)]
const boardCases = [...CASES, ...FUTURE]
function Timeline({ entry }: { entry: number }) {
  const pre = EARLY_YEARS.indexOf(entry),
    stage = ORIGINS[pre]
  if (stage)
    return (
      <div className="stack">
        <ArchiveArt i={pre} />
        <div className="feature-title">
          <strong className="display">{entry}</strong>
          <h2>{stage.title}</h2>
        </div>
        <p>{stage.fact}</p>
        <Link href={stage.source}>查看史料</Link>
        <div className="note">
          <h4>研究方向</h4>
          <p>{stage.context}</p>
          {stage.choices.map(([name, theme]) => (
            <p key={name}>
              {name}　·　{TRADITIONS[theme].name}
            </p>
          ))}
        </div>
      </div>
    )
  const [title, summary, url, sector] = yearEntry(entry)
  const board = boardCases.find((x) => x.year === entry)
  return (
    <div className="stack">
      <Scene era id={eraAt(entry)} className="archive-art" />
      <div className="feature-title">
        <strong className="display">{entry}</strong>
        <h2>{title}</h2>
      </div>
      <p>{summary}</p>
      {url && <Link href={url}>论文或发布记录</Link>}
      <div className="flow">
        <span className="pill mint">年度热点</span>
        <strong>{SECTORS[sector].name}需求 +20%</strong>
      </div>
      {board && (
        <div className="note">
          <h4>{board.title === title ? '董事会决策' : board.title}</h4>
          {board.fact && <p>{board.fact}</p>}
          {board.text !== summary && <p>{board.text}</p>}
          <p>{board.options.map((o) => o.capacityInvestment ? o.name + '或' + FOUNDRY.name : o.name).join('　/　')}</p>
          {board.source && board.source !== url && <Link href={board.source}>事件来源</Link>}
        </div>
      )}
    </div>
  )
}
export function Archive({
  close,
  initial,
  year,
  currentYear,
  records,
  again,
}: {
  close: () => void
  initial?: number
  currentYear?: number
  year?: number
  records: Legacy[]
  again?: (entry: Legacy) => void
}) {
  const years = archiveYears.filter((y) => y <= (currentYear ?? END_YEAR))
  const [f, setF] = useState(initial ?? 0)
  const [entry, setEntry] = useState(year != null && years.includes(year) ? year : currentYear ?? 2012)
  const [tab, setTab] = useState<'history' | 'firms' | 'records'>(initial != null ? 'firms' : 'history')
  const current = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [tab, entry, f])
  const i = years.indexOf(entry)
  return (
    <Modal title="产业档案" superTitle={'ARCHIVES  /  1956 — ' + (currentYear ?? 'AGI')} close={close} wide="wide">
      <Tabs
        items={[
          ['firms', '公司原型'],
          ['history', '产业年表'],
          ['records', '对局记录', records.length],
        ]}
        value={tab}
        set={setTab}
      />
      {tab === 'records' ? (
        <Records list={records} again={again} />
      ) : (
        <>
          <div className="library-grid">
            <nav className="library-menu">
              {tab === 'firms'
                ? FACTIONS.map((a, j) => (
                    <button
                      ref={f === j ? current : null}
                      className={f === j ? 'on' : ''}
                      key={a.name}
                      onClick={() => setF(j)}
                    >
                      <Brand f={j} size={30} />
                      <span>
                        {a.name}
                        <small>{a.models}</small>
                      </span>
                    </button>
                  ))
                : years.map((value, j) => (
                    <button
                      ref={entry === value ? current : null}
                      className={entry === value ? 'on' : ''}
                      aria-current={entry === value ? 'date' : undefined}
                      onClick={() => setEntry(value)}
                      key={value}
                    >
                      <strong>{value}</strong>
                      {value < 2012 ? ORIGINS[j].title : yearEntry(value)[0]}
                    </button>
                  ))}
            </nav>
            <div className="library-main scroller" key={tab + ':' + f + ':' + entry}>
              {tab === 'firms' ? (
                <Dossier index={f} />
              ) : (
                <div className="stack">
                  <Timeline entry={entry} />
                  <div className="spread">
                    <button className="subtle" disabled={i === 0} onClick={() => setEntry(years[i - 1])}>
                      上一年
                    </button>
                    <button
                      className="subtle"
                      disabled={i === years.length - 1}
                      onClick={() => setEntry(years[i + 1])}
                    >
                      下一年 <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </Modal>
  )
}
const help: [typeof BookOpen, string, ReactNode][] = [
  [
    Lightbulb,
    '第 1 轮',
    <>
      <h3>用 3 点行动推出首款模型</h3>
      <ol>
        <li>先看「市场」里谁在买单。选一个需求较大、对手少的领域，记住客户首选的交付方式。</li>
        <li>去「研究院」选 1 项起步技术。例如工业视觉对应卷积网络，搜索助手对应序列编码。</li>
        <li>
          到「模型工坊」选择领域和方案，比较成本和份额。新领域按产品贡献估算回本时间，换代按新增营业利润估算，并提示停用的专项计划和重新认证所需的费用与行动。回本期超过本季或挑战的剩余轮数时，两项数字会一起显示。点问号可查看估算方法。点「专家微调」可改架构、方法、规模、数据和基础模型。训练成本含按{term('spotPrice')}补租的费用。
        </li>
        <li>还剩 1 点行动，可以竞聘专家、扩建集群，或参与符合条件的采购项目投标。确认后点「结束回合」。</li>
      </ol>
      <p>点击顶栏「本轮待办」处理决策、议案、邀约和续约。同类邀请若只能接受一份，待办就合并显示。底栏显示剩余行动点，操作按钮上的闪电标出消耗。</p>
      <p>带锁的页签可查看开放条件。悬停或点击点状下划线词语可看释义。结束确认中的无在售产品和亏损提醒可直达工坊或市场。查看亏损清单后，本轮仅在亏损新增或加重时再次提示。整体盈利时，零星亏损可在市场查看。「快速结束回合」会跳过确认。</p>
      <p>2018 年起董事会来信转向业务扩张，2027 年起会遇到供应紧张、收购和跨境监管。大额方案会显示投资后可用资金，也可选择不花钱的方案。</p>
      <p>2027 年，英伟达、转型供应昇腾的华为和仍能供货且已售满 10 批的经销商可参股晶圆厂，其他公司可共建数据中心。投资当轮起生效，持续到本局结束。</p>
      <h3>复盘一次发布</h3>
      <p>简报先列投标、人员变动、分部、算力挂牌、显卡和工程结果。能查到原备货成本时，售卡回款旁会列出毛利。发布会的评测名次比较全行业在售模型，份额名次只比较本领域。预估份额和营业利润时，系统沿用对手上轮的产品和报价。算力出租净收入在结算时计入营业利润。</p>
      <p>领域份额按单个市场的需求计算，包含场外产品。全公司用户份额只比较参赛公司的合计客户量。经营明细会区分营业利润和其他收支。</p>
      <p>在「领域复盘」试算不同报价。点「去市场定价」带入试算价，按本轮行情重算领域份额与本款产品贡献，确认调价才加入计划。可从「菜单 → 上轮简报」重看最近一次结算。</p>
      <p>「黄金时代」从 2020 年开局。你已有 10 项基础技术、3 级集群和一款大型模型。前 8 年每年 1 轮，2028 年起每半年 1 轮，共 24 轮。</p>
      <h3>从中途接手</h3>
      <p>
        在主菜单选「年代开局」，查看 2015–2026
        年间任一年末的产业格局。点公司名查看产品和经营历程，从次年上半年接手。换个种子，对手的发展和市场环境也会变化。
      </p>
      <p>选公司时先看 6 家推荐公司，也可直接搜索全部 30 家。完成指导后会关闭「开局提示」，可在游戏设置中重新开启。推荐接着挑战「棋盘之外」或「对话窗口」。</p>
      <p>「历史挑战」可按难度或年代浏览。每关 6 轮，三个目标各一星，可以分轮完成。回合计划用「待结算」标出预计进度，结算后计星。提前三星后点「三星已达成」看明细。结算时可回看末轮简报，或继续经营同一家公司。</p>
    </>,
  ],
  [
    BookOpen,
    '科研序章',
    <>
      <h3>1956–2009 · 创业之前的六次选择</h3>
      <p>
        选择科研序章，从 1956
        年开始经营实验室。每轮选一项课题，所有实验室的选择同时揭晓。优先资助的课题可积累 3 点，其余课题可积累
        2 点。若只有你选择这项课题，多得 1 点。若超过半数实验室选择这项课题，少得 1 点。
      </p>
      <p>
        2012
        年，四项积累全部转为开局资源。积累最多的方向会为公司提供永久加成，同分时取最近选择的方向。全行业积累最多的方向还会使对应市场的需求基数提高
        12%。
      </p>
      {TRADITIONS.map((t) => (
        <div className="rule" key={t.name}>
          <h4>{t.name}</h4>
          <p>
            {t.point}。成为传统时，{t.bonus}。
          </p>
        </div>
      ))}
    </>,
  ],
  [
    Globe2,
    '如何获胜',
    <>
      <h3>率先完成一项胜利工程</h3>
      <p>
        在「胜局」点「规划」查看缺少的成就、费用和可用资金。点「完整条件」查验收和退款规则，点「追踪」把进度放到回合计划。商业路线优先提示预计可通过的验收方式。对手完成一期后，点「查看对手」核对验收条件。双方都能申请二期时，对比当前达成率，结果以结算为准。
      </p>
      <p>
        胜局页显示当前阶段所需分数。首次可以立项时，简报标出工程和一期费用。2028 年起，达到提前立项分数和前置成就，一期加价 50% 即可开工。进入 AGI 时代后按常规分数立项，商业、生态、治理最晚于 2033 年开放。二期始终按常规分数和费用申请。结束确认优先提示验收风险，以实际结算为准。每期花 1 点行动，每轮最多建一期。
      </p>
      {ROUTE_KEYS.map((k) => (
        <div className="rule" key={k}>
          <h4 style={{ color: ROUTES[k].color }}>
            {ROUTES[k].project} · {ROUTES[k].name}
          </h4>
          <p>
            {ROUTES[k].desc}前置成就为{ROUTES[k].need.replace(/。$/, '')}。
          </p>
          {k === 'market' && <p>英伟达建设「{COMPUTE_GRID.name}」。{COMPUTE_GRID.stages}费用和验收条件沿用商业胜利规则。</p>}
          <p>
            二期验收时，{REVIEW[k]}。{k === 'civic' && HEARING_RULE}
          </p>
        </div>
      ))}
      <p>
        {REVIEW_RULE}{TIE_RULE}综合分看 4 条路线相对常规门槛的进度，最强项权重最高，超额部分收益递减。声誉、里程碑、资金和在建工程加分，出让股权和紧急融资扣分。
      </p>
    </>,
  ],
  [Network, '城市网络', <NetworkGuide />],
  [
    Atom,
    '研发与迭代',
    <>
      <h3>从第一项研究走到第 10 阶</h3>
      <p>
        点「全览」查看 5 条路线。选中技术后，点书签追踪，回合计划会列出缺少的前置和指标。点「研究条件」可前往相应设施，设计模型时能预览发布后的进度。点「查看路线」可比较研究步骤和总消耗，再点任意一步返回科技树。
      </p>
      <p>
        第 1 阶可直接研究。第 2 阶起要先掌握前置技术，第 3 阶起还要达到研究指标。图文对齐要求视觉达到
        55、语言达到 43，可以由不同模型分别完成。其他双指标任选一项。「研究条件」会列出最高分来自哪款模型，下架后依然计入。
      </p>
      <p>
        前置技术有两组时，可走交叉路线，多花 12%
        科研，省下部分研究步骤。智谱 AI 免除这笔额外消耗。比如用卷积网络和并行训练研究第 3 阶视觉技术。掌握任意一项第 10 阶技术，即可使用跨域融合架构。
      </p>
      <h3>争首研，还是等同行普及</h3>
      <p>
        首研和刷新行业评测纪录能获得技术分。通常跟进折扣为基础 9% 加普及折扣，已掌握的公司越多，普及折扣越大，最高 16%。
        谷歌 DeepMind 独立首研时，若选择保密，同行无法享受基础折扣。若选择发表，基础折扣提高至 18%。每项已发表的技术首次被同行采用时，谷歌 DeepMind 可获 2 点科研、1 点声誉，每轮限 2 项。并列首研仍按普通规则结算。若友好公司已掌握该技术，你还能获得 15% 的科研折扣。
      </p>
      <p>
        在售产品、研究设施和经营成果可以触发启发，科研消耗减 28%。本局热点减 15%，产业变革带动的分支再减
        6%，各项减免合计上限 68%。
      </p>
      <p>
        微型适合低价走量，标准适合日常运营，大型适合争取高分合同，旗舰适合冲击行业纪录。视觉、语言、推理超过 80 分后，规模越大，提升越多。四档单项上限依次为 90、100、110、120 分。效率和可靠性上限均为 120 分。
      </p>
      <p>
        每次训练用 8 份基础数据。历代产品累计用户达到 80 万、320 万时各多 1 份，标准局和长局门槛分别乘 2、3。换代、下架后保留用户积累。联合研究和研发中心各提供 1 份。百度的搜索助手上轮有用户时再多 1 份。额外数据每轮最多 3 份，由当轮所有新品共用。</p>
      <p>
        「通用评测」按领域固定权重打分，决定合同门槛与技术纪录。「客户匹配」按本时代客户偏好重新计算，影响市场份额。
      </p>
      <p>
        规模越大通常越强，算力需求和服务成本也越高。重新训练能让旧产品用上新技术。每个领域保留一个在售版本，重新发布即替换。已开放的旧权重会一直存在。
      </p>
      <p>
        大型和旗舰模型的可靠性低于认证线时，可能因回答错误引发事故。泡沫期的基础风险高出 5 个百分点。增加审校数据可提高可靠性，达到认证线即可避免发布事故。一旦发生事故，你会失去 5 点声誉，各领域的品牌值都会降低 6 点。
      </p>
      <h3>沿用配置与训练衍生模型</h3>
      <p>
        「模型谱系」中的「沿用配置」会保留原版的架构、基础模型和报价，用公司当前能力重新训练。「基于此模型衍生」会使用该版本的权重，其他配置可以更换。橙色虚线表示基础模型的能力。点击源头或下游模型可跨公司追溯。
      </p>
      <p>
        自研模型从发布后的下一轮起就能用作基础模型，无需开放权重，下架后也能继续使用。你也可以选用同行开放的模型。
        两种方式都能将基础训练成本降低 24%，所需算力减少 3 点（最低 1 点）。补租算力和前沿模型审查的费用另计。
      </p>
      <p>
        你可以单独开放旧版的权重，在售新版的许可不变。旧版下架后，从下一轮起就能开放，通常需花 1 点行动。
        权重一经开放就无法收回。同行从开放后的下一轮起就能用它训练新模型。每当同行用这些权重发布一款衍生模型，你就会获得生态分和声誉。
      </p>
    </>,
  ],
  [
    Microscope,
    'AGI 与治理',
    <>
      <h3>谁将开启通用智能时代</h3>
      <p>
        第 6 次变革后，进入「产业 → AGI
        试验」。每项试验默认选中得分最高的自有在售模型。达标后可提交，分数不足时可迭代对应产品。点「计分规则」查看各项能力的权重。
      </p>
      <p>
        通过试验并掌握相应的高阶技术后，可以在「研究院 →
        前沿研究」选择内部应用或公开成果。内部应用可强化后续训练，并获得 12 点技术分。
        公开成果可获得 7 点技术分、6 点生态分和 2 点声誉，同行研究时也能节省科研点。
      </p>
      <p>
        每家公司每轮最多参加一项试验，通常消耗 1 点行动和 14M。每项试验每家公司只能通过一次。全行业合计通过三项试验且攻关进度达标后，最早可在 2028
        年触发第 7 次变革。领先的研究方向将决定 AGI 的发展路径（跨域认知、自主发现或分布式共智）。
      </p>
      <p>
        在市场申请可靠性认证。每个领域首次通过认证可获得 4 点治理分，后续版本通过复审可获得 3 点治理分。每次通过认证，你还会获得 1 点声誉。
        通过认证的版本不会发生发布事故，更容易吸引客户，{term('tenderScore')}提高 3 分。认证仅对当前版本有效。经营有认证的产品、研究安全技术、与其他公司达成合作、投票支持最终通过的议案，都能积累治理分。
      </p>
      <p>各家公司可以分工完成三项试验。想走技术路线，你的公司要独立通过其中两项。</p>
    </>,
  ],
  [
    BriefcaseBusiness,
    '市场与标准',
    <>
      <h3>客户、价格与网络效应</h3>
      <p>
        同一领域内，客户综合比较匹配度、价格、许可、声誉、品牌、推广与技术标准。同行扎堆同一渠道会分流。不满意的客户可以选择场外产品。
      </p>
      <p>
        跨国集团、专业机构和公共采购愿意为旗舰多付钱。客户匹配达到行业基线时，旗舰价为领域参考价的 1.2 倍，四舍五入到整数。比如参考价 ¥8，报到 ¥10 不会因加价失去吸引力，报 ¥11 只计算多出的 ¥1。开放旗舰对高价 API 的影响仍按原参考价判断。
      </p>
      <p>
        自动定价可跟随同行中位价、溢价 15%、保留 20% 毛利，或比最低价少 ¥1。若自动定价低于友好伙伴的上轮报价，每轮最多降 ¥1。手动报价只覆盖当轮。
        Runway 的创意内容 API 可选「专业制作」锁价 2 轮，超出参考价部分对吸引力的影响减半。
      </p>
      <p>
        掌握知识蒸馏后，标准及以上规模的自研模型可开启蒸馏双档，按量服务成本降低 30%，通用评测与客户匹配各降低 3 分。小米开放微型模型的权重后，标准模型开启双档时两项各扣 1 分。
      </p>
      <p>
        每轮先留住上轮客户的 8%。连续采用私有部署可额外留住 16%，持续使用同一兼容标准可再留住 7%。微软的办公和编程产品额外留住 12%，快手的创意内容产品额外留住 16%。其余客户重新选择。
      </p>
      <p>
        行业标价随服务成本下降而折算，收入和按量服务成本使用同一折算率。在售产品另收固定维护费。在「市场 → 我的产品」点「管理产品」可以调价、推广、认证、开放权重或改选专项。换代和下架在产品旁。普通开源托管按报价的 62% 收费。开源模型和已接入开发者项目的商业 API 合并计算生态用户，每轮按用户规模最多获得 3.7 点生态分。
      </p>
      <h3>专项计划与开发者社区</h3>
      <p>
        每家公司同时只能执行一项专项计划。搜索助手和创意内容可用「免费体验」吸引用户。通常按原价的 55% 收费，字节跳动按 75% 收费。
      </p>
      <p>
        OpenAI 可为任何领域的商业 API 开启「公开体验」，按原价的 70% 收费。若该产品独占本领域销量榜首，OpenAI 在该领域的品牌值提高 6 点，整个领域下轮的需求提高 15%。每个产业阶段限一次。
      </p>
      <p>
        工业、办公和科研领域的商业 API 可选「企业专享」，单价提高 15%，通过认证后更容易争取客户。免费体验与企业专享持续一年后都能吸引更多用户。
        Anthropic 为已认证的办公或编程 API 开启企业专享后，服务升级为「专业工作流」。单价提高 25%，额外留住上轮 15% 的客户，通常需多预留 2 点算力。
      </p>
      <p>
        苹果在同一领域连续销售微型或端侧商业 API，可额外留住上轮 10% 的客户。同类产品换代也有效。选择「设备智能生态」后，用自研微型或端侧模型跨领域训练微型或端侧新品可省 1 点行动。每轮和每个基础模型各限一次，免费适配版仍可用于普通衍生训练。选择私密云计算后，可在「我的产品」用已认证的非端侧大型或旗舰商业 API 支持一款微型或端侧产品，预留 1 点算力，额外留住上轮 15% 的客户，与 10% 的效果取高。</p>
      <p>
        智谱 AI 选择「GLM 开发平台」后，以本领域在售的私有部署版为基础训练商业 API，基础训练成本再降 15%。若旧版已认证，迁移当轮还能额外留住上轮 16% 的客户。每个领域只能获得一次留客奖励。
      </p>
      <p>
        每个产业阶段，Meta 首次发布达到当年评测线的大型或旗舰开源模型后，会影响同领域的高价 API。随后 2 轮，同领域的 API 若评测得分不高于该模型且报价高于参考价，市场吸引力约降 14%（吸引力评分降低 0.15 分）。每家同行首次用该版本训练时，算力需求再减 2 点。转型「开放生态」后，每轮首次有同行基于 Meta 的权重训练时，Meta 额外获得 1 点科研和 0.5 点生态分。
        阿里巴巴的开放模型每被同行用于训练或被社区采用一次，下轮专属部署订单就增加 2 点算力，通常最多 6 点。挂牌价不超过{term('spotPrice')}的 75% 才能承接，订单当轮有效。
      </p>
      <p>
        亚马逊可直接托管同行开放的模型，每款通常花费 6M，最多同时托管 2 个领域。亚马逊为每款模型预留 2 至 5 点算力，承担服务成本，并将收入的 20% 分给原作者。托管产品无法用于自研、认证、行业纪录或 AGI 试验。
      </p>
      <p>
        在「商务 → 开发者社区」查看项目需求。排定开发者日后可在同一页查看预计名次或撤销活动。模型开放权重后从下轮起自动参选。自研商业 API 只在举办开发者日的当轮参选，保持原有收费和权重权限。私有部署、代为托管的模型不参选。
        每个项目每轮只选一个版本。同一领域有多个候选时，每家公司只取评分最高的版本。
      </p>
      <p>
        只要开放过权重或有自研商业 API 在售，就能花 1 点行动和 9M 举办开发者日，获得 2.5 点生态分和 2 点声誉，本轮项目评分 +3。下轮不能再举办。
        {API_DAY_RULE}接入的版本从本轮起贡献生态用户，换代后须重新接入。历史接入与领域覆盖保留。
      </p>
      <p>
        项目每次采用开源版本或接入 API，原作者获得 1 点科研和 0.5 点生态分。合计每 4 次计入 1 次衍生成就，累计 12 次获得「开发者之选」。
        只有开放权重才能供同行衍生。Hugging Face 的额外科研、活动优惠和高级托管仍按开源版本计算。
      </p>
      <p>
        选择「开源维护」后，你在本领域开放的所有版本都能多得 6 分社区采用评分，设备上限放宽一档。开发者中心可将开源吸引力提高 12%，设备上限再放宽一档。
      </p>
      <h3>Hugging Face 的两种转型</h3>
      <p>
        无论选择哪条路线，社区采用你的开源模型或同行用它训练新模型后，你下次举办开发者日的费用从 9M 降至 3M。优惠不叠加。
      </p>
      <p>
        选择「全球模型仓库」后，你可以在开发者日推荐一个版本。若推荐的同行模型入选，你获得 2 点科研和 1 点生态分，下次开发者日也只需 3M。采用次数计入原作者名下。推荐自己的模型没有额外奖励。
      </p>
      <p>
        选择「托管推理服务」后，若社区采用你的在售开源版本或同行用它训练新模型，你可在接下来两轮为该版本开启高级托管。需多预留 2 点算力，实收从报价的 62% 提高到 82%。同一版本再次入选或被用作基础模型时，可用期限从下轮起重算。
      </p>
      <h3>争夺行业标准</h3>
      <p>
        可根据在售产品的许可类型发起行业标准，也可加入同行的标准。采用者的订单会积累标准影响力，同许可订单完整计入，其他订单按四分之一计入。时代交替时，最强且影响力达
        18 的标准成为行业标准，保留原有成员和一半影响力。成员可以另起新标准，原发起者留任。连任奖励减少，同一标准的长期收益只计一次。
      </p>
    </>,
  ],
  [
    Landmark,
    '行业与资本',
    <>
      <h3>日历与局内历史</h3>
      <p>「产业 → {term('eraShift')}」上方只列出本局经历的阶段。点阶段查看它开始那年的纪事，点「本局年表」查看主导公司和变革影响。局内年表只到当年，主菜单的「产业档案」可查完整年表。</p>
      <p>
        产业议会保留至少两项常规议案。行业风险达到 60 时优先讨论救市。2022 年起，算力差距、在售未认证旗舰或近 4 轮的事故也能触发议案。局内变革来自各公司的研发、发布、实际使用、标准和专项攻关。达到门槛的领先方向会改变下一时代，从第 4 次变革起可以提前突破。第 5 次起最多可提前三年，每提前一年就多需 22% 的进度。前 6 次变革若延迟一年仍无人突破，由公共科研联盟接力。AGI
        时代则要等全行业合计通过三项试验。
      </p>
      <p>
        变革后旧模型吸引力下降，相关分支的技术少用 6% 科研，受益市场永久扩大 18%。追赶者获得 6
        点科研，主导者获得 2 点科研、5 点技术分和 3 点声誉。
      </p>
      <h3>争夺与供应算力</h3>
      <p>
        服务算力预留取决于上轮调用量和单位服务成本，基础预留最多 13 点。模型托管和专业工作流另占算力。
        训练余量包括租约，只有闲置的自有算力可以挂牌。本轮已短租或补租时不能挂牌。
        训练算力不足时，直接发布会按缺口和{term('spotPrice')}预留资金。如果短租后仍能发布，工坊还会显示两步合计费用。点短租只安排本轮的 6 点算力，发布仍须单独确认。结算时优先向同行补租，差价退给买家。进入「资源 →
        算力交易」可以按{term('spotPrice')}的 60%、75% 或 90%
        出售自有闲置算力。优先满足同行需求后，报价不超过外部客户预算的卖家还可向外供应剩余算力。扩建费用与{term('spotPrice')}随行业供需变化。
      </p>
      <h3>显卡采购与供应</h3>
      <p>
        在「资源 → 显卡市场 → 显卡采购」选择供应商和机位。训练卡提供更多算力，推理卡还能节约产品的服务成本。每家公司有 2 个机位，每个在用机位每轮维护费
        1M。当轮购入，下轮生效。
      </p>
      <p>
        英伟达可直接委托生产 NVIDIA 显卡。其他公司将算力集群扩至 3 级或研究 2 项计算系统技术即可经销。{ASCEND_YEAR} 年起，普通经销商可选 NVIDIA 或标准昇腾。华为需选择「昇腾芯片对外供货」才能销售自有品牌，无需经销资格。
      </p>
      <p>
        英伟达每代首批备货时定型，默认标准量产。也可一次投入 {GPU_RESEARCH}M，选择本代训练卡算力 +{GPU_GAIN.training}，或推理卡的服务成本折扣增加 {GPU_GAIN.service} 个百分点。研发不额外消耗行动，定型后整代沿用。
      </p>
      <p>
        英伟达每向同行售出 1 批显卡，获得 4.5 点商业分。外部订单按成交前的累计销量计分。未满 10 批时，每批得 3.3 点。满 10 批后，每笔外部订单得 1.5 点，销量和收入照计。
      </p>
      <p>
        选择「DGX 整机平台」后，若一次备货至少 2 批且全部对外售出，英伟达下轮备货可省 1 点行动。本代和下一代无法再次享受优惠。若一家公司的两个机位都装有 NVIDIA 卡，且至少一批是增强卡，该公司额外获得 2 点常驻算力。跨代换卡只要仍满足条件就能保留加成。
      </p>
      <p>
        选择「DGX Cloud 算力云」后，同轮将库存转为自用并挂牌出租算力，合计只需 1 点行动。若已装 NVIDIA 卡且上轮实际租出至少 6 点算力，本轮挂牌可省 1 点行动。两项优惠每轮合计最多省 1 点。
      </p>
      <p>
        增强卡能让同用途客户的每批预算最多提高 {GPU_PREMIUM}M，实际收入取决于成交价。换代前一轮若有「抢先研发」，可提前备好增强卡，上市当轮即可供货。旧库存和已安装显卡保留原性能。
      </p>
      <p>
        华为从 {ASCEND_YEAR} 年起可随首批昇腾卡定型。标准量产免研发费，另两种方向一次投入 {GPU_RESEARCH}M，训练卡和推理卡共用。集群互联需要两个机位都装昇腾，其中至少一批带互联，合计额外增加 {LINK_POWER} 点算力。行业适配让工业视觉和企业办公的私有部署单位服务成本再降 {INDUSTRY_SAVING}%，多批不叠加。
      </p>
      <p>
        在「显卡供应」中选择一条同行询价，系统会自动填入卡型、客户和报价。确认备货后，下轮仅向该公司供货。对方会根据资金和需求决定是否购买。已有库存时，改价和定向供货只影响下轮余货。
      </p>
      <p>
        先满足同行订单，再处理库存自用，最后满足外部采购需求。若多人向同一家公司购卡，支付过签约金且仍与卖家共享集群的买家优先，其次是友好公司。外部客户只买公开出售的显卡，优先选购预算与报价差额最大的型号。回收只处理本轮成交后的余货。
      </p>
      <h3>资本周期</h3>
      <p>
        扩建、融资与新产品会推高热度。投资脱离利润、集中降价会积累风险。寒冬中订单减少，硬件也更便宜。融资稀释持股，盈利时按比例分红。若结算后资金为负，将触发紧急融资。资金补至
        22M。你最多出让 10% 的股权，并失去 8 点声誉和 25 点综合分。下一轮暂停竞拍、竞聘、投标、分部申请和胜利工程。
      </p>
    </>,
  ],
  [
    Network,
    '投标与合作',
    <>
      <h3>多人共同决策</h3>
      <p>
        竞聘人才池中的专家和竞拍算力均采用保密出价。出价与{term('bidBonus')}之和最高的公司胜出，落选者收回出价并获得 2 点科研。专家合约为期 5 轮，算力租期为 3
        轮，均从下轮起生效。同分时按本局种子和轮次抽签。
      </p>
      <p>
        同行专家合约剩余 1 至 2 轮时，你可提前竞聘。出价最高的公司为专家预留岗位和签约金，原公司下轮可同价续约一次。若原公司不续约，专家将转投竞聘胜出的公司。新合约从答复后的下一轮起生效，为期 5 轮。续约期满后，专家重回公开人才池。若你未能签下这位专家，你会收回签约金并获得 2 点科研。
      </p>
      <p>
        每轮限投一份合同。未达评测线时点「前往设计」，达标但评分落后时点「改进模型」。工坊显示分差或让价幅度，以及中标实收。发布同领域模型后返回原合同，投标需单独确认。分差按已知对手未让价的最高分估算，点「计分规则」查看评分方式。中标后下轮自行交付，暂停投标。科大讯飞可分出 25% 合同款委托交付，下轮可继续投标。
      </p>
      <p>
        月之暗面选择「Kimi 多智能体」后，可让另一领域的长文模型协助一款办公或编程产品。主模型需要至少 2 份逻辑数据。每轮花 3 点算力，在「我的产品」做深度研究可让客户匹配提高 4 分，也可在投标时选择项目攻关，让投标评分提高 5 分。投标仍须达到最低评测要求。
      </p>
      <p>
        华为选择「盘古行业纵深」后，已认证的私有部署产品首次中标即建立该领域标杆，下轮起额外保留上轮 16% 的客户。带案例投标可按高一档让价计分，实收合同款不变，当轮放弃该领域额外续约。私有部署换代后重新认证即可恢复，下架或更换许可会失去标杆。
      </p>
      <p>
        合作邀请在下一轮送达，受邀公司仅可在收到邀请的当轮答复。双方从签约后的下一轮起合作 3 轮。每家公司最多同时参与两项合作。邀请方可预付 6M 或 12M 签约金。签约后，受邀方收到这笔钱，未签约则退给邀请方。共享集群附带签约金时，付款方可优先购买对方公开出售的显卡。
        协议还剩 2 轮时，任一方都可邀请续约。对方在最后一轮同意，原协议延长 3 轮。名额已满也可续约，原有优先购卡权保留。续约不再支付签约金，也不增加签约次数或签约奖励。
      </p>
      <h3>友好与争端</h3>
      <p>
        在「商务 → 合作与外交」选中同行，就能洽谈合作和处理外交提议。双方宣布友好后，接下来 6 轮可优先购买对方的公开显卡，研究对方已掌握的技术还能获得 15% 的科研折扣。每家公司可与两家同行保持友好。降价可能引发争议时，报价旁显示可避免争议的最低价。
      </p>
      <p>
        提前撕毁协议或通过降价抢走友好伙伴的客户，会损失 4 点声誉。若你降价至少 ¥2，报价低于对方上轮报价，且你的份额上升、对方的份额下降至少 4 个百分点，对方就有依据发起谴责。</p>
      <p>
        谴责生效时，被谴责的公司失去 2 点声誉，随后 3 轮的{term('tenderScore')}降低 6 分。该公司在当轮和下轮申请治理工程验收时会受到限制，若想通过生态工程验收，则须在生态用户数上排名第一。{HEARING_RULE}
      </p>
      <p>
        若谴责缺乏依据，发起公司仍要消耗 1 点行动，还会失去 3 点声誉。无论谴责是否有依据，双方都会暂停合作和显卡交易 4 轮。双方可提前和解，已取消的协议不会自动恢复。
      </p>
      <h3>一起经营</h3>
      <p>
        联机由房主电脑结算。所有真人提交后推进，最后一人提交前可撤回。默认不限时，房主也可选择首位玩家提交后开始倒计时。全部撤回后计时停止，超时者由电脑代行本轮，下一轮恢复手动。掉线后可在原设备重连。房主可让电脑代管离线席位。玩家重连后可自行恢复手动操作。
      </p>
    </>,
  ],
  [
    Keyboard,
    '操作与存档',
    <>
      <h3>快捷操作</h3>
      <div className="shortcut-list">
        {[
          ['1 – 8', '切换底部八个场所'],
          ['空格', '结束回合或提交计划'],
          ['Ctrl + Z', '撤回最后一步'],
          ['Esc', '关闭浮层或返回园区'],
          ['F11', '全屏 / 窗口'],
          ['?', '打开手册'],
        ].map(([key, t]) => (
          <div key={key}>
            <kbd>{key}</kbd>
            <span>{t}</span>
          </div>
        ))}
      </div>
      <p>
        单人游戏自动保存当前计划，也可手动保存多份进度。联机局由房主自动保存已结算的状态和已提交计划。不同设备和浏览器使用各自的本地存档。
      </p>
      <p>金额单位 M 为百万资金。算力是每轮刷新的一组训练额度，报价是每单位调用的服务价格。</p>
    </>,
  ],
]
export function Guide({ close }: { close: () => void }) {
  const [i, go] = useState(0)
  return (
    <Modal title="经营手册" superTitle="FIELD GUIDE" close={close} wide="wide">
      <div className="library-grid guide">
        <nav className="library-menu">
          {help.map(([I, label], k) => (
            <button key={label} className={k === i ? 'on' : ''} onClick={() => go(k)}>
              <I size={18} />
              {label}
            </button>
          ))}
        </nav>
        <article className="library-main scroller" key={i}>
          <div className="eyebrow">
            CHAPTER 0{i + 1} / {help.length}
          </div>
          {help[i][2]}
        </article>
      </div>
    </Modal>
  )
}
