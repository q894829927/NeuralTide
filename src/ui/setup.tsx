import { useState, useEffect, useRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { TIME_OPTIONS } from '../protocol'
import {
  QrCode,
  BookOpen,
  Users,
  ChevronLeft,
  ArrowRight,
  Shuffle,
  Building2,
  RadioTower,
  Check,
  Send,
  Copy,
  Wifi,
  ChevronRight,
  UserRound,
  RefreshCw,
  Search,
  Star,
} from 'lucide-react'
import { FACTIONS, STANDARD, SCENARIOS, SEAT_COUNTS } from '../game/catalog'
import type { Legacy } from '../game/legacy'
import { DOSSIERS } from '../game/dossiers'
import type { Config, Player, Scenario, Difficulty } from '../game/types'
import { safeName, range } from '../game/math'
import { seed, copyText } from '../storage'
import { defaultAddress, type Net } from '../network'
import { android } from '../android'
import { Modal, Field, Brand, BonusList, IconButton, Tooltip, mark } from './common'
export const DIFFICULTY: Record<Difficulty, string> = { easy: '新锐', normal: '标准', hard: '专家' }
export const SPEED = ['', '快速 · 24 轮', '标准 · 48 轮', '长局 · 72 轮']
const timeText = (v: number) => (v ? '首位玩家提交后倒计时 ' + v / 60 + ' 分钟' : '不限时')
function TimeLimit({ seconds }: { seconds: number }) {
  if (!seconds) return timeText(seconds)
  return <>{timeText(seconds)} · 超时由电脑代行{' '}
    <Tooltip title="回合倒计时">所有玩家撤回计划或全部离线时停止计时。倒计时结束时，电脑只替尚未提交的玩家安排本轮行动。</Tooltip>
  </>
}
const perPage = 10
const specialties = ['推荐起步', '全部', '前沿科研', '开源生态', '算力硬件', '商业应用']
const starters = [0, 1, 2, 3, 4, 5]
// 与 FACTIONS 使用相同的公司编号，短标签只概括玩法，数值沿用公司档案。
const strengths = [
  '低训练成本 · 公开体验', '科研积累 · 推理优势', '开放权重 · 开发者社区',
  '显卡研发 · 集群扩建', '高可靠性 · 企业采购', '低服务成本 · 知识蒸馏',
  '云算力 · 专属部署', '高效率 · 开源小模型', '搜索助手 · 数据积累',
  '办公服务 · 联合推广', '视觉生成 · 广告收入', '语言与推理 · 交叉研究',
  '集群预订 · 私有部署', '企业投标 · 客户续约', '大型集群 · 算力竞拍',
  '社区采用 · 同行衍生', '长文本 · 搜索与办公', '低训练成本 · 跨领域科研',
  '开源创作 · 视觉优势', '端侧模型 · 节省算力', '私有部署 · 低认证费用',
  '模型托管 · 算力出租', '企业检索 · 知识库更新', '同行衍生 · 自动检索',
  '视觉生成 · 创意锁价', '工业视觉 · 专项中心', '企业采购 · 委托交付',
  '创意内容 · 客户留存', '开源小模型 · 蒸馏双档', '审校数据 · 推理增强',
]
// Presentation tags group the company profiles. Keep the original faction ID for selection.
const companies = FACTIONS.map((f, id) => {
  const tag = [3, 12, 19, 21, 25].includes(id) ? '算力硬件'
    : f.style === 'share' || [5, 20, 29].includes(id) ? '开源生态'
    : f.style === 'invent' || [0, 4].includes(id) ? '前沿科研' : '商业应用'
  return { id, f, tag, keywords: [f.name, f.models, f.badge].join(' ').toLowerCase() }
})
function Rivals({
  seats,
  self,
  values,
  set,
  close,
}: {
  seats: number
  self: number
  values: number[]
  set: (next: number[]) => void
  close: () => void
}) {
  return (
    <Modal
      title="选择竞争对手"
      superTitle="RIVALS"
      close={close}
      wide="medium"
      footer={
        <>
          <button className="subtle" onClick={() => set([])}>
            恢复随机
          </button>
          <button className="primary" onClick={close}>
            确认阵容
          </button>
        </>
      }
    >
      <div className="stack">
        <p>指定想交手的公司，空位按世界种子随机补齐。公司经营策略会随市场变化。</p>
        {range(seats - 1).map((i) => {
          const selected = values[i] ?? -1,
            f = FACTIONS[selected]
          return (
            <div className="rival" key={i}>
              {f ? (
                <Brand f={selected} size={40} />
              ) : (
                <span className="rival-random">
                  <Shuffle size={20} />
                </span>
              )}
              <Field
                label={'对手 ' + (i + 1)}
                value={selected}
                set={(v) => {
                  const next = [...values]
                  next[i] = v
                  set(next)
                }}
                options={[
                  [-1, '随机公司'],
                  ...FACTIONS.map(
                    (x, j) =>
                      [j, x.name, j === self || (values.includes(j) && j !== selected)] as [
                        number,
                        string,
                        boolean,
                      ]
                  ),
                ]}
              />
              {f ? <BonusList text={f.bonus} compact /> : <small>避开已选公司的随机对手</small>}
            </div>
          )
        })}
      </div>
    </Modal>
  )
}
export function Setup({
  close,
  start,
  archives,
  online,
  net,
  replay,
}: {
  replay?: Legacy
  close: () => void
  start: (config: Config, p: Player, others: Player[]) => void
  archives: (f: number) => void
  online: boolean
  net: Net
}) {
  const [config, setConfig] = useState<Config>(() =>
    replay ? { ...replay.config } : { ...STANDARD, seed: seed() }
  )
  const [index, pick] = useState(replay?.faction ?? 0),
    [name, rename] = useState(replay?.name ?? FACTIONS[0].name)
  const [page, changePage] = useState(Math.floor(index / perPage)),
    [editing, edit] = useState(false),
    [rivals, setRivals] = useState<number[]>(replay?.chosen.slice(1).map((p) => p.faction) || [])
  const [specialty, setSpecialty] = useState(replay ? '全部' : '推荐起步')
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const recommended = !query && specialty === '推荐起步'
  const matches = companies.filter(({ id, tag, keywords }) =>
    query ? keywords.includes(query) : specialty === '推荐起步' ? starters.includes(id)
      : specialty === '全部' || tag === specialty)
  function filterBy(item: string) {
    setSpecialty(item)
    setSearch('')
    changePage(0)
  }
  const pages = Math.max(1, Math.ceil(matches.length / perPage))
  const f = FACTIONS[index],
    desc = DOSSIERS[index]
  function update(key: keyof Config, value: Config[keyof Config]) {
    setConfig((old) => ({ ...old, [key]: value }))
  }
  function select(i: number) {
    if (!name || name === f.name) rename(FACTIONS[i].name)
    setRivals((current) => current.map((k) => (k === i ? -1 : k)))
    pick(i)
    changePage(Math.floor(matches.findIndex((row) => row.id === i) / perPage))
  }
  function create() {
    const settings = { ...config, seed: safeName(config.seed, 24) || seed() }
    const player = { name: safeName(name) || f.name, faction: index, bot: false }
    if (online)
      void net.connect({
        host: true,
        address: defaultAddress(),
        name: player.name,
        packet: { type: 'create', config: settings, name: player.name, faction: index },
      })
    else
      start(
        settings,
        player,
        rivals
          .slice(0, config.seats - 1)
          .filter((i) => i >= 0)
          .map((i) => ({ name: FACTIONS[i].name, faction: i, bot: true }))
      )
  }
  return (
    <div className="setup-bg">
      <section className="setup-frame company-setup">
        <header className="setup-header">
          <button className="bare" onClick={close}>
            <ChevronLeft size={20} />
            返回
          </button>
          <div className="feature-title">
            <span className="eyebrow">NEURAL TIDE</span>
            <span className="divider" />
            <strong>{online ? '创建联机房间' : replay ? '重开对局 · ' + replay.config.seed : '创立公司'}</strong>
          </div>
          <div className="mono">{config.golden ? '2020': config.origins ? '1956' : '2012'} → AGI</div>
        </header>
        <div className="scroll setup-scroll">
          <div className="setup-body">
            <div className="setup-left company-browser">
              <div className="spread firm-head">
                <h2>
                  选择公司 <small aria-live="polite">共 {matches.length} 家</small>
                </h2>
                <div className="inline">
                  {recommended && (
                    <button className="link browse-all" onClick={() => filterBy('全部')}>
                      浏览全部 {companies.length} 家公司 <ChevronRight size={15} />
                    </button>
                  )}
                  <IconButton
                    label="随机公司"
                    icon={Shuffle}
                    disabled={!matches.length}
                    click={() => select(matches[Math.floor(Math.random() * matches.length)].id)}
                  />
                  {pages > 1 && (
                    <>
                      <IconButton label="上一页公司" icon={ChevronLeft}
                        click={() => changePage((page + pages - 1) % pages)} />
                      <span className="mono">{page + 1} / {pages}</span>
                      <IconButton label="下一页公司" icon={ChevronRight}
                        click={() => changePage((page + 1) % pages)} />
                    </>
                  )}
                </div>
              </div>
              <div className="firm-filters">
                <div role="group" aria-label="公司定位">
                  {specialties.map((item) => (
                    <button key={item} aria-pressed={item === (query ? '全部' : specialty)}
                      onClick={() => filterBy(item)}>{item}</button>
                  ))}
                </div>
                <label>
                  <Search size={15} />
                  <input type="search" aria-label="搜索公司名称" placeholder="公司或模型名称"
                    value={search} onChange={(e) => { setSearch(e.target.value); changePage(0) }} />
                </label>
              </div>
              <div className={'company-grid' + (recommended ? ' starter-grid' : '')}>
                {matches.slice(page * perPage, (page + 1) * perPage).map(({ f: x, id: i, tag }) => (
                  <button key={i} className={i === index ? 'firm-card selected' : 'firm-card'}
                    aria-pressed={i === index} onClick={() => select(i)}>
                    <Brand f={i} size={39} />
                    <div>
                      <b>{x.name}</b>
                      <small>{recommended ? strengths[i] : x.models}</small>
                    </div>
                    <em>
                      {i === index && <Check size={14} className="selected-check" />}
                      {tag}
                    </em>
                  </button>
                ))}
                {!matches.length && (
                  <div className="no-company">
                    <span role="status">没有匹配的公司</span>
                    <button className="link" onClick={() => filterBy('全部')}>
                      清除筛选
                    </button>
                  </div>
                )}
              </div>
              <div className="firm-info" style={mark('var(--mint)')}>
                <div className="spread">
                  <div className="inline">
                    <i className="led" />
                    <h3>
                      {f.name} · {desc.theme}
                    </h3>
                  </div>
                  <button onClick={() => archives(index)} className="link">
                    <BookOpen size={15} /> 档案
                  </button>
                </div>
                <p>{f.about}</p>
                <div className="ability">
                  <Star size={15} fill="currentColor" />
                  {strengths[index]}
                </div>
                <details className="firm-details">
                  <summary>特长、难点与转型</summary>
                  <BonusList text={f.bonus} compact />
                  <small><b className="amber">经营难点　</b>{desc.risk}</small>
                  <small>
                    <b className="mint">战略转型　</b>{desc.trigger}。达标后可花 1 点行动选「{desc.choices[0].name}」或「{desc.choices[1].name}」，每局限一次。
                  </small>
                </details>
              </div>
            </div>
            <div className="setup-right stack">
              <div className="spread">
                <h2>创业计划</h2>
                {!online && (
                  <button className="link" onClick={() => edit(true)}>
                    <Users size={16} />
                    选择对手
                    {rivals.filter((i) => i >= 0).length ? ' · ' + rivals.filter((i) => i >= 0).length : ''}
                    <ChevronRight size={15} />
                  </button>
                )}
              </div>
              <label className="field">
                <span>公司名称</span>
                <div className="input-icon">
                  <Building2 size={17} />
                  <input
                    value={name}
                    onChange={(e) => rename(e.target.value)}
                    placeholder={f.name}
                    maxLength={22}
                  />
                </div>
              </label>
              <div className="cols two">
                <Field
                  label={online ? '总席位' : '竞争公司总数'}
                  value={config.seats}
                  set={(v) => {
                    setRivals(rivals.slice(0, v - 1))
                    update('seats', v)
                  }}
                  options={SEAT_COUNTS.map((v) => [v, v + (online ? ' 席（含你）' : ' 家（含你）')])}
                />
                <Field
                  label="电脑难度"
                  value={config.difficulty}
                  set={(v) => update('difficulty', v)}
                  options={Object.entries(DIFFICULTY) as [Difficulty, string][]}
                />
              </div>
              <label className="setup-heritage">
                <input
                  type="checkbox"
                  checked={!!config.origins}
                  onChange={(e) => setConfig({...config,origins:e.target.checked,golden:false})}
                />
                <span>
                  加入科研序章 · 1956–2009 <small>额外 6 轮</small>
                </span>
              </label>
              {online && (
                <Field
                  label="联机计时 · 超时由电脑代行当轮"
                  value={config.grace || 0}
                  options={TIME_OPTIONS.map((v) => [v, timeText(v)])}
                  set={(v) => update('grace', v)}
                />
              )}
              <Field
                label={config.golden?'游戏节奏 · 2020–2035 · 3 级集群、10 项技术、一款产品':online?'游戏节奏 · 联机推荐黄金时代':'游戏节奏 · 2012 至 2035 年'}
                value={config.golden?4:config.speed}
                options={[[1,SPEED[1]],[2,SPEED[2]],[3,SPEED[3]],[4,'黄金时代 · 24 轮'+(online?'（联机推荐）':'')]]}
                set={(v) => setConfig({...config,golden:v===4,speed:(v===4?1:v) as Config['speed'],origins:v===4?false:config.origins})}
              />
              <Field
                label="产业环境"
                value={config.scenario}
                set={(v) => update('scenario', v)}
                options={Object.entries(SCENARIOS).map(([k, v]) => [k as Scenario, v.name])}
              />
              <p className="setting-caption">{SCENARIOS[config.scenario].desc}</p>
              <label className="field">
                <span>
                  世界种子 <small>设置和种子相同，开局相同</small>
                </span>
                <div className="inline stretch">
                  <input
                    className="mono"
                    value={config.seed}
                    maxLength={24}
                    onChange={(e) => update('seed', e.target.value)}
                  />
                  <IconButton label="随机种子" icon={Shuffle} click={() => update('seed', seed())} />
                </div>
              </label>
              {net.error && online && <p className="danger">{net.error}</p>}
              {online ? <div className="subtle-text">房主将启动局域网服务，空位由电脑补齐。</div> :
                config.difficulty !== 'normal' && <div className="subtle-text">
                 {config.difficulty === 'easy'?'开局资金和科研更多，对手的行动节奏较慢。':'对手会更积极地出价、调价和适应需求。'}
                </div>}
            </div>
          </div>
        </div>
        {editing && (
          <Rivals seats={config.seats} self={index} close={() => edit(false)} values={rivals} set={setRivals} />
        )}
        <footer className="setup-footer">
          <div className="flow setup-quick">
            {!online && (
              <button className="minor" onClick={() => setConfig({ ...config,golden:false, speed: 1, difficulty: 'easy' })}>
                <BookOpen size={16} />
                新手推荐 <small>24 轮 · 新锐难度</small>
              </button>
            )}
            <span className="subtle-text">
              {online ? '2–8 人联机，支持断线重连' : '选择公司，带领团队走向 AGI 时代'}
            </span>
          </div>
          <button className="primary large" disabled={net.busy} onClick={create}>
            {net.busy ? '正在连接…' : online ? '建立房间' : '创立公司'}
            <ArrowRight size={20} />
          </button>
        </footer>
      </section>
    </div>
  )
}
export function OnlineMenu({ net, host, close }: { net: Net; host: () => void; close: () => void }) {
  const invite = new URLSearchParams(location.search).get('room') || ''
  const last =
    net.recent.find((x) => x.code === invite.toUpperCase() && x.address === defaultAddress()) || net.recent[0]
  const more = net.recent.filter((x) => x !== last)
  const [code, setCode] = useState(invite.trim().toUpperCase().slice(0, 6)),
    [address, setAddress] = useState(defaultAddress())
  const [index, setIndex] = useState(0),
    [name, setName] = useState('')
  function useInvitation(value: string) {
    const m = value.match(/^(https?:\/\/[^\s/?#]+)\/?\?room=([a-z2-9]{6})$/i)
    if (m) {
      setAddress(m[1])
      setCode(m[2].toUpperCase())
    } else setAddress(value)
  }
  function enter() {
    const n = safeName(name) || FACTIONS[index].name
    void net.connect({
      address,
      host: false,
      name: n,
      packet: { type: 'enter', code: code.toUpperCase().trim(), name: n, faction: index },
    })
  }
  return (
    <Modal title="多人联机" superTitle="MULTIPLAYER" close={close} wide="medium">
      <div className="stack">
        {last && (
          <button className="tile-btn" onClick={() => void net.resume(last)} disabled={net.busy}>
            <RefreshCw />
            <span>
              <b>重返房间</b>
              <small>
                {last.name} · {last.code}　{last.progress}
              </small>
            </span>
            <ArrowRight size={19} />
          </button>
        )}
        {more.length > 0 && (
          <details className="recent-rooms heritage-log">
            <summary className="mint">其他房间 · {more.length}</summary>
            <div className="stack tight">
              {more.map((data, i) => (
                <button className="tile-btn" key={i} onClick={() => void net.resume(data)} disabled={net.busy}>
                  <span>
                    <b>
                      {data.name} · {data.code}
                    </b>
                    <small>
                      {data.host && window.desktop ? '本机创建' : data.address}　{data.progress}
                    </small>
                  </span>
                  <ArrowRight size={17} />
                </button>
              ))}
              <small>本机保留最近 10 条记录。重连时原主机须在线。</small>
            </div>
          </details>
        )}
        {!android && <button className="tile-btn" onClick={host} disabled={net.busy}>
          <RadioTower size={24} />
          <span>
            <b>创建房间</b>
            <small>创建局域网房间</small>
          </span>
          <ArrowRight size={19} />
        </button>}
        <div className="subhead">加入现有房间</div>
        <div className="cols two">
          <label className="field">
            <span>主机地址或邀请链接</span>
            <input
              placeholder="192.168.1.8:17862"
              value={address}
              maxLength={180}
              onChange={(e) => useInvitation(e.target.value)}
            />
          </label>
          <label className="field">
            <span>六位房间码</span>
            <input
              value={code}
              className="mono"
              placeholder="ABC123"
              onChange={(e) => setCode(e.target.value.toUpperCase().trim())}
              maxLength={6}
            />
          </label>
          <Field label="首选公司" value={index} set={setIndex} options={FACTIONS.map((x, i) => [i, x.name])} />
          <label className="field">
            <span>公司名称</span>
            <input
              value={name}
              placeholder={FACTIONS[index].name}
              maxLength={22}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        </div>
        <p className="fine">
          {android
            ? '与电脑房主连接同一局域网，粘贴邀请链接即可填入房间码。'
            : '在同一局域网内，可以直接用浏览器打开房主的邀请链接。'}若首选的公司原型已被占用，系统会另行分配。进入房间后可以调整。
        </p>
        {net.error && (
          <p className="danger" role="alert">
            {net.error}
          </p>
        )}
        <button className="primary" onClick={enter} disabled={!address || code.length !== 6 || net.busy}>
          {net.busy ? '连接中…' : '加入房间'}
          <ArrowRight size={18} />
        </button>
      </div>
    </Modal>
  )
}
export function Chat({ net }: { net: Net }) {
  const [msg, change] = useState(''),
    ref = useRef<HTMLDivElement>(null)
  const lines = net.room?.state.chat ?? []
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight
    net.markRead()
  }, [lines.length, lines.at(-1)?.seq])
  return (
    <div className="chat">
      <div className="chat-lines scroller" ref={ref}>
        {!lines.length && <p className="muted">房间成员可在这里交流</p>}
        {lines.map((x, i) => (
          <div key={i}>
            <b>{x.name}</b> {x.text}
          </div>
        ))}
      </div>
      <form
        className="chat-input"
        onSubmit={(e) => {
          e.preventDefault()
          if (msg.trim() && net.send({ type: 'chat', text: msg.trim() })) change('')
        }}
      >
        <input
          aria-label="房间消息"
          value={msg}
          maxLength={120}
          onChange={(e) => change(e.target.value)}
          placeholder="输入消息，回车发送"
        />
        <button className="icon-btn" aria-label="发送" disabled={!msg.trim()}>
          <Send size={17} />
        </button>
      </form>
    </div>
  )
}
export function Lobby({ net }: { net: Net }) {
  const { state: s, me } = net.room!,
    isHost = s.host === me,
    self = s.members[me]
  const [index, setIndex] = useState(self.faction),
    [name, rename] = useState(self.name)
  const [copied, setCopied] = useState(false),
    [qr, scan] = useState(false),
    [addr, select] = useState(s.urls[0])
  const invite = addr + '/?room=' + s.code
  const changed = name !== self.name || index !== self.faction
  const canStart = s.members.length >= 2 && s.members.every((m) => m.id === me || (m.ready && m.online))
  const apply = () =>
    net.send({
      type: 'set',
      ready: isHost || !self.ready || changed,
      faction: index,
      name: name.trim() || FACTIONS[index].name,
    })
  return (
    <div className="setup-bg">
      <section className="setup-frame lobby">
        {qr && (
          <Modal title="扫码加入对战" superTitle="LOCAL NETWORK" close={() => scan(false)}>
            <div className="stack invite-code">
              <QRCodeSVG value={invite} size={248} marginSize={4} level="M" title="本局邀请链接" />
              <h3>
                房间码　<strong className="display">{s.code}</strong>
              </h3>
              <small className="mono wrap-anywhere">{invite}</small>
              <p>
                {addr.includes('127.0.0.1')
                  ? '当前选中的是本机地址，其他设备无法访问。请在大厅改选局域网地址。'
                  : '使用连到同一局域网的设备扫码，在浏览器中打开。请保持主机游戏运行。'}
              </p>
            </div>
          </Modal>
        )}
        <header className="setup-header">
          <button className="bare" onClick={() => net.leave()}>
            <ChevronLeft size={18} />
            离开房间
          </button>
          <h3>联机大厅</h3>
          <span className="inline mint">
            <Wifi size={18} />
            {s.members.length} / {s.config.seats}
          </span>
        </header>
        <div className="setup-scroll">
          <div className="setup-body">
            <div className="setup-left stack">
              <div className="spread">
                <h3>
                  房间码　<strong className="display">{s.code}</strong>
                </h3>
                <div className="inline">
                  <IconButton label="扫码加入" icon={QrCode} click={() => scan(true)} />
                  <button className="subtle" onClick={async () => setCopied(await copyText(invite))}>
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    {copied ? '已复制' : '复制邀请链接'}
                  </button>
                </div>
              </div>
              <Field
                label="局域网地址"
                value={addr}
                options={s.urls.map((url) => [url, url])}
                set={(v) => {
                  select(v)
                  setCopied(false)
                }}
              />
              <div className="inline fine wrap-anywhere">{invite}</div>
              <div className={s.config.seats > 6 ? 'lobby-members many' : 'lobby-members'}>
                {range(s.config.seats).map((i) => {
                  const m = s.members[i]
                  return (
                    <div key={i} className="member-row">
                      {m ? (
                        <>
                          <Brand f={m.faction} />
                          <div>
                            <b>
                              {m.name} {me === i ? '· 你' : ''}
                            </b>
                            <small>{FACTIONS[m.faction].models}</small>
                          </div>
                          <span className={'pill ' + (m.online && (m.ready || i === s.host) ? 'mint' : '')}>
                            {!m.online ? '离线' : i === s.host ? '房主' : m.ready ? '已准备' : '准备中'}
                          </span>
                          {isHost && !m.online && (
                            <button
                              className="link"
                              onClick={() => net.send({ type: 'delegate', id: i, enabled: true })}
                            >
                              移出
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          <span className="brand neutral">
                            <UserRound size={18} />
                          </span>
                          <div className="muted">等待加入</div>
                          <small>开局后由电脑补位</small>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
              <div className="cols two">
                <Field
                  label="公司"
                  value={index}
                  set={(i) => {
                    if (name === FACTIONS[index].name) rename(FACTIONS[i].name)
                    setIndex(i)
                  }}
                  options={FACTIONS.map((a, i) => [
                    i,
                    a.name,
                    s.members.some((m) => m.id !== me && m.faction === i),
                  ])}
                />
                <label className="field">
                  <span>公司名称</span>
                  <input value={name} maxLength={22} onChange={(e) => rename(e.target.value)} />
                </label>
              </div>
            </div>
            <div className="setup-right stack">
              <div className="subhead">本局设定</div>
              <h2>{SCENARIOS[s.config.scenario].name}</h2>
              <p>
                {s.config.origins ? '科研序章 +6 轮　' : ''}
                {s.config.golden?'黄金时代 2020–2035 · 24 轮':SPEED[s.config.speed]} · {DIFFICULTY[s.config.difficulty]}难度
              </p>
              <small>
                种子　{s.config.seed}　·　<TimeLimit seconds={s.config.grace || 0} />
              </small>
              <Chat net={net} />
              {(net.status || net.error) && <p className="danger">{net.error || net.status}</p>}
              {net.status && !net.busy && (
                <button className="subtle" onClick={() => net.resume()}>
                  手动重连
                </button>
              )}
            </div>
          </div>
        </div>
        <footer className="setup-footer">
          <span className="subtle-text">
            {!canStart && isHost ? '需要至少两人，等待其他玩家准备' : '每轮同时结算 · 房主自动保存进度'}
          </span>
          {isHost && !changed ? (
            <button className="primary large" disabled={!canStart} onClick={() => net.send({ type: 'start' })}>
              开始对战 <ArrowRight size={18} />
            </button>
          ) : (
            <button className="primary large" onClick={apply}>
              {isHost ? '应用修改' : changed ? '保存并准备' : self.ready ? '取消准备' : '准备'}
            </button>
          )}
        </footer>
      </section>
    </div>
  )
}
export function MatchRoom({ net, close, menu }: { net: Net; close: () => void; menu: () => void }) {
  const { state: s, me: i } = net.room!
  return (
    <Modal title={'对战房间　' + s.code} superTitle="MULTIPLAYER" close={close} wide="medium">
      <div className="stack">
        <span className="fine">
          {net.recent.find((seat) => seat.code === s.code)?.address || s.urls[0]} · {s.submitted.length} /{' '}
          {s.members.length} 已提交计划
        </span>
        {s.config.grace && !s.game?.finish ? (
          <p className="fine"><TimeLimit seconds={s.config.grace} /></p>
        ) : null}
        {!!s.clock?.late.length && (
          <p className="amber">上轮超时，电脑代管　{s.clock.late.map((id) => s.members[id].name).join('、')}</p>
        )}
        {net.status && (
          <div className="note">
            <p>{net.status}</p>
            <div className="spread">
              <button className="link" onClick={() => net.resume()}>
                手动重连
              </button>
              <button
                className="link"
                onClick={() => {
                  close()
                  menu()
                }}
              >
                返回主菜单
              </button>
            </div>
          </div>
        )}
        <div className={s.members.length > 6 ? 'room-rows many' : 'room-rows'}>
          {s.members.map((m) => (
            <div className="member-row" key={m.id}>
              <Brand f={m.faction} />
              <div>
                <b>{m.name}</b>
                <small>
                  {s.host === m.id ? '房主 ' : ''}
                  {m.online ? '在线' : '离线'}
                  {m.id === i ? ' · 你' : ''}
                </small>
              </div>
              <em className="pill">{m.auto ? '代管' : s.submitted.includes(m.id) ? '已提交' : '思考中'}</em>
              {!s.game?.finish && (m.id === i || (s.host === i && !m.online)) && (
                <button
                  className="link"
                  onClick={() => net.send({ type: 'delegate', id: m.id, enabled: !m.auto })}
                >
                  {m.auto ? '恢复手动' : '电脑代管'}
                </button>
              )}
            </div>
          ))}
        </div>
        <Chat net={net} />
        <p className="fine">主机在每次结算后写入本地存档。房主可将离线席位临时交给电脑，玩家重连后可自行恢复手动。</p>
      </div>
    </Modal>
  )
}
