import { useState, useEffect, useRef, type ReactNode } from 'react'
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
import type { Legacy } from '../game/legacy'
import { REVIEW, REVIEW_RULE, TIE_RULE, HEARING_RULE } from '../game/review'
import { FRONTS } from '../game/industry'
import { FACTIONS, SECTORS, ROUTES, ROUTE_KEYS, SCENARIOS, medalName } from '../game/catalog'
import { FUTURE, yearEntry } from '../game/future'
import { ArchiveArt } from './Origins'
import { NetworkGuide } from './Cities'
import { ORIGINS, TRADITIONS } from '../game/origins'
import { EARLY_YEARS, eraAt, END_YEAR } from '../game/history'
import { Modal, Link, Tabs, Brand, Scene, mark } from './common'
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
      <p>{f.bonus}</p>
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
              <h3>
                {entry.winner} · {entry.victory === 'score' ? '综合' : ROUTES[entry.victory].name}胜利
              </h3>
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
                同种子另一局 · {same.name} 取得 {same.score} 分，{same.winner} 在 {same.date} 胜出。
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
                <small className="amber">另一局走向了{FRONTS[same.history[j].id].name}</small>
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
        种不同结局。单人对局可从主菜单重演，恢复起始公司、对手设置和种子。修改选择后，产业发展也会不同。
      </p>
    </>
  )
}
const years = [...EARLY_YEARS, ...Array.from({ length: END_YEAR - 2012 + 1 }, (_, i) => 2012 + i)]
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
          <p>{board.options.map((o) => o.name).join('　/　')}</p>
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
  records,
  again,
}: {
  close: () => void
  initial?: number
  year?: number
  records: Legacy[]
  again?: (entry: Legacy) => void
}) {
  const [f, setF] = useState(initial ?? 0)
  const [entry, setEntry] = useState(years.includes(year ?? 2012) ? (year ?? 2012) : 2012)
  const [tab, setTab] = useState<'history' | 'firms' | 'records'>(initial != null ? 'firms' : 'history')
  const current = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [tab, entry, f])
  const i = years.indexOf(entry)
  return (
    <Modal title="产业档案" superTitle="ARCHIVES  /  1956 — AGI" close={close} wide="wide">
      <Tabs
        items={[
          ['firms', '公司原型'],
          ['history', '产业年表'],
          ['records', '历届对局', records.length],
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
      <h3>用 3 个行动把首款模型送到客户手上</h3>
      <ol>
        <li>先看「市场」里谁在买单。选一个需求较大、对手少的领域，记住客户首选的交付方式。</li>
        <li>去「研究院」选 1 项起步技术。例如工业视觉对应卷积网络，搜索助手对应序列编码。</li>
        <li>
          到「模型工坊」选领域，点「推荐方案」，查看通用评测、成本和客户匹配，再发布。算力不足会按算力租价自动补租。
        </li>
        <li>还剩 1 点行动，可以抢人才、扩集群，或投符合条件的采购合同。确认后点「结束回合」。</li>
      </ol>
      <p>点击顶栏「本轮待办」处理决策、议案、邀约和续约。提交前可撤销计划中的行动。</p>
      <h3>复盘一次发布</h3>
      <p>在「回合简报」切换领域，对比预估和实际成交。预估份额和营业利润时，沿用对手上轮的产品和报价。算力出租净收入在结算时计入营业利润。</p>
      <p>领域份额按单个市场的需求计算，包含场外产品。全公司用户份额只比较参赛公司的合计客户量。经营明细会区分营业利润和其他收支。</p>
      <p>在「领域复盘」试试不同报价，比较用户数、排名和产品贡献。可从「菜单 → 上轮简报」重看最近一次结算。</p>
      <p>「黄金时代」从 2020 年开局。你已有 10 项基础技术、3 级集群和一款大型模型。前 8 年每年 1 轮，2028 年起每半年 1 轮，共 24 轮。</p>
      <h3>从中途接手</h3>
      <p>
        在主菜单选「年代开局」，查看 2015–2026
        年间任一年末的产业格局。点公司名查看产品和历程，从次年上半年开始经营。更换种子能改变对手的机会和市场环境。
      </p>
      <p>「历史挑战」每关 6 轮。三个目标各值一星，可以分轮达成，结束后可以继续经营。</p>
    </>,
  ],
  [
    BookOpen,
    '科研序章',
    <>
      <h3>1956–2009 · 创业之前的六次选择</h3>
      <p>
        选择科研序章，从 1956
        年开始经营前身实验室。每轮选一项课题，所有实验室同时揭晓。优先资助的课题基础积累为 3，其余为
        2。只有你选择可多得 1，超过半数实验室选中则少得 1。
      </p>
      <p>
        2012
        年，四项积累全部兑现，最高方向的永久能力随公司保留到终局。同分取最近选择的方向。全行业总和最高的方向还会带动一个市场，需求基数提升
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
        在「胜局」点某条路线的「规划」可查看分数来源、缺少的成就和建设成本。点「追踪」后进度显示在回合计划内，可以随时切换。
      </p>
      <p>
        胜局页显示当前阶段所需分数。2028 年起，达到提前立项分数和前置成就，一期加价 50% 即可开工。进入 AGI 时代后按常规分数立项，商业、生态、治理最晚于 2033 年开放。二期始终按常规分数和费用申请。每期花 1 行动，每轮最多建一期。
      </p>
      {ROUTE_KEYS.map((k) => (
        <div className="rule" key={k}>
          <h4 style={{ color: ROUTES[k].color }}>
            {ROUTES[k].project} · {ROUTES[k].name}
          </h4>
          <p>
            {ROUTES[k].desc}前置成就为{ROUTES[k].need.replace(/。$/, '')}。
          </p>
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
        谷歌 DeepMind 独立首研时，保密取消基础折扣，发表将基础折扣提高至 18%。每项技术首次被同行采用时可获 2 点科研、1 点声誉，每轮限 2 项。并列首研仍按普通规则结算。友好公司掌握该技术再减 15%。
      </p>
      <p>
        在售产品、研究设施和经营成果可以触发启发，科研消耗减 28%。本局热点减 15%，产业变革带动的分支再减
        6%，各项减免合计上限 68%。
      </p>
      <p>
        每次训练用 8 份基础数据。历代产品累计用户达到 80 万、320 万时各多 1 份，标准局和长局门槛分别乘 2、3。换代、下架后保留用户积累。联合研究和研发中心各提供 1 份。百度的搜索助手上轮有用户时再多 1 份。额外数据每轮最多 3 份，由当轮所有新品共用。「通用评测」按行业固定权重打分，决定合同门槛与技术纪录。「客户匹配」按本时代客户偏好重新计算，影响市场份额。
      </p>
      <p>
        规模越大通常越强，算力需求和服务成本也越高。重新训练能让旧产品用上新技术。每个领域保留一个在售版本，重新发布即替换。已开放的旧权重会一直存在。
      </p><p>大型和旗舰模型的可靠性低于认证线时，可能因回答错误引发事故，泡沫期的基础风险多 5 个百分点。增加审校数据可提高可靠性，达到认证线即可免除发布事故。发生事故时，声誉 −5，全领域品牌 −6。
      </p>
      <h3>保留设计，还是保留权重</h3>
      <p>
        「模型谱系」中的「沿用配置」会保留原版的架构、基础模型和报价，用公司当前能力重新训练。「基于此模型衍生」会使用该版本的权重，其他配置可以更换。橙色虚线表示基础模型的能力。点击源头或下游模型可跨公司追溯。
      </p>
      <p>
        已下架的自有模型始终可以复用。也可从下架后的下一轮起花 1
        行动开放旧版，保留在售新版的商业许可。对手下一轮才能使用这些权重。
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
        试验」，挑选在售版本接受跨域迁移、长程自主和协作可靠性三项公开试验。技术分支与模型设计会决定能否达标。
      </p>
      <p>
        通过试验并掌握相应的高阶技术后，可以在「研究院 →
        前沿研究」选择内部应用或公开成果。前者强化后续训练并获得 12 技术分，后者获得 7 技术、6 生态和 2
        声誉，同行也能节约科研。
      </p>
      <p>
        每轮可用 1 行动和 14M 通过一项试验，每项只计一次。所有公司共同通过三项且前沿研究达标，最早在 2028
        年触发第 7 次变革。哪条研究方向领先，决定 AGI 是跨域认知、自主发现还是分布式共智。
      </p>
      <p>
        在市场申请可靠性认证。每个领域首次认证获得 4 治理分，后续版本复审获得 3 治理分，每次认证声誉 +1。
        通过认证的版本免发布事故，投标评分 +3，更容易吸引客户。认证仅对当前版本有效。经营有认证的产品、研究安全技术、与其他公司达成合作、投票支持最后获通过的提案，都能积累治理分。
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
        可启用自动定价。跟随同行中位价、溢价 15%、保留 20% 毛利，或比最低价少 ¥1。自动定价低于友好伙伴的上轮报价时，每轮最多降 ¥1。手动报价只覆盖当轮。学会知识蒸馏后，非微型模型可开双档服务，按量服务成本 −30%，通用评测与客户匹配各 −3 分。小米开放微型模型后，标准模型双档只扣 1 分。Runway 的创意 API 可选专业制作，锁价 2 轮，超出参考价部分的价格惩罚减半。
      </p><p>上轮份额先保留 8%，连续私有部署额外保留 16%，同一兼容标准再加 7%。微软的办公与编程产品多保留 12%，快手的创意产品多保留 16%。其余客户重新选择。行业标价随服务成本下降而折算，收入和按量服务成本使用同一折算率。在售产品另收固定维护费，闲置产品可在「我的产品」下架。开源托管只收
        62% 费用，但可以积累生态分，别家衍生时再得贡献。
      </p>
      <h3>专项计划与开源社区</h3>
      <p>
        每家公司同时执行一项计划。搜索助手和创意内容可用「免费体验」吸引用户，实收均价降至原价的
        55%，字节跳动为 75%。OpenAI 的「公开体验」适用于所有 API，实收 70%。每个产业阶段首次独占该领域销量第一，品牌 +6，下轮该领域需求 +15%。工业、企业和科研 API 可选「企业专享」，提高单价
        15%，通过认证更容易争取客户。两种服务持续一年后都能获得更多用户。Anthropic 已认证的办公或编程 API 选企业专享后升级为「专业工作流」，单价提高 25%，额外保留 15% 客户，多预留 2 点算力。
      </p>
      <p>
        Meta 每个产业阶段首次发布达到当年评测线的大型或旗舰开源模型，随后 2 轮，同领域评测不超过它且报价高于参考价的 API，市场吸引力约降 14%（吸引力评分 −0.15）。同行首次基于该版本训练少用 2 点算力。转型「开放生态」后，每轮首次同行衍生额外获得 1 点科研和 0.5 生态分。
        阿里巴巴每次同行衍生或社区采用带来下轮 2 点专属部署订单，通常上限 6 点。挂牌不超过市价的 75% 才能承接，逾期失效。
      </p>
      <p>
        亚马逊可花 6M 托管同行开放模型，最多同时托管 2 个领域。每款预留 2 至 5 点算力，向原作者支付 20% 收入。托管产品无法用于自研、认证、行业纪录或 AGI 试验。
      </p>
      <p>
        开源产品可以选「开源维护」，支持本领域所有开放版本。开发者小组每轮从合适的模型中选一个基础模型，入选公司获
        1 点科研和 0.5 生态分，Hugging Face 每次多得 1 点科研。每 4 次社区采用折算 1 次衍生成就，累计 12 次获得里程碑。开源维护可放宽一档设备上限，社区采用评分 +6。开发者中心提高 12% 开源吸引力，设备上限再放宽一档。
      </p>
      <h3>争夺行业标准</h3>
      <p>
        可提出覆盖自身许可的行业标准，也可加入别家的标准。采用者的订单会积累标准影响力，同许可订单完整计入，其他订单按四分之一计入。时代交替时，最强且影响力达
        18 的标准成为在位标准，保留成员和一半影响力。成员可以另起新标准，原发起者留任。连任奖励减少，同一标准的长期收益只计一次。
      </p>
    </>,
  ],
  [
    Landmark,
    '行业与资本',
    <>
      <h3>日历与局内历史</h3>
      <p>
        产业议会保留至少两项常规议案。行业风险达到 60 时优先讨论救市。2022 年起，算力差距、在售未认证旗舰或近 4 轮的事故也能触发议案。局内变革来自各公司的研发、发布、实际使用、标准和专项攻关。达到门槛的领先方向会改变下一时代，从第 4 次变革起可凭更高进度抢先突破，之后最多再抢三年，每年多需 22% 进度。前 6 次变革若延迟一年仍无人突破，由公共科研联盟接力。AGI
        需要各公司亲自通过试验。
      </p>
      <p>
        变革后旧模型吸引力下降，相关分支的技术少用 6% 科研，受益市场永久扩大 18%。追赶者获得 6
        点科研，主导者获得 2 点科研、5 技术分和 3 点声誉。
      </p>
      <h3>争夺与供应算力</h3>
      <p>
        服务算力预留取决于上轮用户量和调用成本，每轮最多 13
        点。训练不足时按外部租价补租。对手挂牌的闲置算力会优先成交，买家收到差价。进入「资源 →
        算力交易」可以按市价的 60%、75% 或 90%
        出售自有额度。卖给同行后，剩余额度再供应有预算上限的外部采购。扩建和算力租价随全行业供需变化。
      </p>
      <h3>显卡买卖</h3>
      <p>
        从「资源 → 显卡市场」购买显卡。训练卡提供更多算力，推理卡还能节约产品的服务成本。每家公司有 2 个机位，每个在用机位每轮维护费
        1M。当轮购入，下轮生效。
      </p>
      <p>
        英伟达可以直接委托芯片厂生产。其他公司将算力集群扩至 3 级，或研究 2 项计算系统技术即可经销。先看下一轮外部客户要哪类卡、预算多少，再决定公开报价或定向供货。
      </p>
      <p>
        订单先满足同行，再考虑库存自用和外部采购。友好公司优先。外部客户按相对预算的优惠额挑选公开库存。改价和回收只影响本轮成交后的余货。
      </p>
      <h3>资本周期</h3>
      <p>
        扩建、融资与新产品会推高热度。投资脱离利润、集中降价会积累风险。寒冬中订单减少，硬件也更便宜。融资稀释持股，盈利时按比例分红。资金结算为负会补到
        22M，出让最多 10% 股权，扣 8 声誉和 25 综合分。下一轮暂停竞拍、提前竞聘、投标、分部申请和胜利工程。
      </p>
    </>,
  ],
  [
    Network,
    '投标与合作',
    <>
      <h3>多人共同决策</h3>
      <p>
        所有竞拍均为保密出价。出价加竞拍加成最高者得标，失败返还资金并获 2 点科研。人才服务 5 轮，算力租约 3
        轮，从下一轮生效。同报价或同评分用局种子和轮次抽签。
      </p><p>专家合约最后 2 轮可提前竞聘。最高报价预留岗位和签约金，原公司下轮可同价续约一次。新合同从再下一轮生效，服务 5 轮。续约到期后回到公开人才池。落选者收回全款，科研 +2。
      </p>
      <p>
        每轮限投一份合同。采购方比较通用评测、声誉、交付许可、专长和让价。中标后下轮自行交付，暂停投标。科大讯飞可分出 25% 合同款委托交付，下轮可继续投标。
      </p>
      <p>
        合作邀请下轮送达，仅当轮可答复。签约后的 3 轮，双方共享增益，最多同时参与两项合作。可附 6M 或 12M 签约金，未签约自动退还。共享集群附带签约金时，付款方优先购买对方的公开显卡。
      </p>
      <h3>友好与争端</h3>
      <p>
        双方宣布友好后，接下来 6 轮可优先购买对方的公开显卡，研究对方已掌握的技术还能享受折扣。每家公司可与两家同行保持友好。
      </p>
      <p>
        提前撕毁协议或向友好公司降价抢客扣 4 声誉。降价至少 ¥2，低于对方上轮价格，同时己方份额上升、对方份额下降至少 4 个百分点，就会留下谴责依据。凭据谴责免行动，对方扣 2 声誉、随后 3 轮投标评分 −6。谴责当轮和下轮，治理工程验收受限，生态工程须拿到开源用户第一。{HEARING_RULE}无依据谴责花 1 行动，自己扣 3 声誉。争端期间双方暂停合作和显卡交易，4 轮后恢复，也可提前和解。
      </p>
      <h3>一起经营</h3>
      <p>
        联机由房主电脑结算。所有真人提交后推进，最后一人提交前可撤回。默认不限时，房主也可选择首人提交后开始倒计时。全部撤回后计时停止，超时者由电脑代行本轮，下一轮恢复手动。掉线后可在原设备重连。房主可代管离线席位，回归后可自行恢复手动。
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
