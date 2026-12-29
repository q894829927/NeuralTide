import { useState } from 'react'
import {
  ArrowRight,
  Check,
  CircleHelp,
  FlaskConical,
  Globe2,
  Layers,
  Link2,
  MapPin,
  ShieldCheck,
  Server,
  UsersRound,
} from 'lucide-react'
import { Act, Jump, useGame } from './game'
import { Brand, CompanyLabel, mark, Modal, SectorName } from './common'
import {
  ADJACENT,
  BRANCHES,
  CITIES,
  CITIES_OPEN,
  CITY_YEARS,
  INVESTMENTS,
  cityLimit,
  cityOffer,
  connected,
  investmentCost,
  linked,
  offices,
} from '../game/cities'
import { turnLabel, lengthOf } from '../game/history'
import { FACTIONS, SECTORS, COLORS } from '../game/catalog'
import type { City } from '../game/types'

const icons = [FlaskConical, Server, Layers, UsersRound, ShieldCheck]
function CityArt({ index }: { index: number }) {
  return (
    <span
      className="city-art"
      style={{ backgroundPosition: (index % 3) * 50 + '% ' + Math.floor(index / 3) * 25 + '%' }}
    />
  )
}
export function NetworkGuide() {
  return (
    <div className="stack">
      <h3>第一处选领域，第二处看邻居</h3>
      <p>
        2016、2021 和 2026 年分别开放一个名额。选中一座无人入驻的城市，准备对应领域的在售模型，花 1 点行动申请设立分部。每家公司在每个领域最多设一处分部，合约生效后不影响产品换代或下架。
      </p>
      <p>
        每轮最多申请一座城市。评标分以产品的通用评测为基础。追加 25% 或 50% 的预算，评标分分别提高 5 分或 10 分。同分时抽签。若落选，你会收回全部预算并获得 2 点科研。寒冬期申请费用降低 20%，泡沫期提高 20%。
      </p>
      <p>
        申请成功后，分部从下轮起运营 {CITY_YEARS} 年。你在该领域的产品吸引力提高 10%。若上下左右有自己或合作伙伴的分部，加成就会从 10% 提高到 20%，分部专长也会增强。多个邻居的加成不叠加，合作结束后重新计算。
      </p>
      {BRANCHES.map((v, i) => (
        <div key={i} className="rule">
          <b style={{ color: COLORS[i] }}>{v.name}</b>
          <p>
            {v.summary[0]}。连通后改为{v.summary[1]}。
          </p>
        </div>
      ))}
      <p className="fine">线条连接相邻城市。把分部设在自己或合作伙伴的分部旁边，就能获得联动加成。</p>
    </div>
  )
}
function CityNode({ site, selected, select }: { site: City; selected: number; select: () => void }) {
  const { g, me, orders } = useGame(),
    i = site.index,
    owner = g.companies[site.owner]
  const active = linked(g, site),
    near = ADJACENT[selected].includes(i)
  const queued = orders.some((a) => a.kind === 'city' && a.index === i)
  const ready = !owner && !cityOffer(g, me, site, 0).reason
  const T = icons[site.type]
  return (
    <div className="city-cell">
      {ADJACENT[i]
        .filter((k) => k > i)
        .map((k) => {
          const joined = connected(g, site.owner, g.cities[k].owner)
          const lit = (i === selected || k === selected) && !joined
          return (
            <i
              key={k}
              className={'city-edge ' + (k === i + 1 ? 'h' : 'v') + (joined ? ' live' : lit ? ' hover' : '')}
            />
          )
        })}
      <button
        type="button"
        className={
          'city-node' +
          (selected === i ? ' selected' : '') +
          (near ? ' near' : '') +
          (site.owner === me.id ? ' mine' : '') +
          (queued ? ' queued' : '')
        }
        aria-pressed={selected === i}
        data-ready={ready ? 'yes' : 'no'}
        style={mark(owner ? FACTIONS[owner.faction].color : COLORS[site.type])}
        aria-label={
          CITIES[i] +
          ' · ' +
          SECTORS[site.sector].name +
          ' · ' +
          BRANCHES[site.type].name +
          ' · ' +
          (owner ? owner.name : queued ? '已申请' : ready ? '可申请' : '空置')
        }
        onClick={select}
      >
        <CityArt index={i} />
        <span className="city-marker">
          {owner ? <Brand f={owner.faction} size={24} /> : queued ? <Check size={16} /> : ready ? <i /> : null}
        </span>
        {active && <Link2 className="city-linked" size={16} />}
        <span className="city-caption">
          <b>{CITIES[i]}</b>
          <span>
            <T size={14} />
            {SECTORS[site.sector].short}
            <em> · {BRANCHES[site.type].short}</em>
          </span>
        </span>
      </button>
    </div>
  )
}
export function Cities() {
  const { g, me, orders, view, undo, locked } = useGame()
  const requested = orders.find((a) => a.kind === 'city')
  const [index, pick] = useState(
    () =>
      view.index ??
      requested?.index ??
      g.cities.find((s) => !cityOffer(g, me, s, 0).reason)?.index ??
      g.cities.find((s) => s.owner === me.id)?.index ??
      0
  )
  const [tier, setTier] = useState(requested?.tier || 0),
    [help, explain] = useState(false)
  const site = g.cities[index],
    type = BRANCHES[site.type],
    owner = g.companies[site.owner],
    home = owner?.id === me.id
  const mine = offices(g, me.id),
    limit = cityLimit(g),
    links = linked(g, site, owner?.id ?? me.id)
  const inspector = cityOffer(g, me, site, tier)
  const rivals = g.companies
    .filter((c) => c.id !== me.id)
    .map((c) => ({ c, ...cityOffer(g, c, site, 0) }))
    .filter((e) => !e.reason)
    .sort((a, b) => b.value - a.value)
  const eligible = g.cities.filter((s) => !cityOffer(g, me, s, 0).reason).length
  const Icon = icons[site.type]
  const adjacency = ADJACENT[index].filter((k) => connected(g, owner?.id ?? me.id, g.cities[k].owner))
  const permits =
    mine.length < limit
      ? '可申请 ' + eligible + ' 处'
      : limit === 3
        ? '名额已满'
        : CITIES_OPEN[limit] + ' 年新增名额'
  const label = site.end >= lengthOf(g) ? '有效至终局' : turnLabel(g, site.end) + ' 到期'
  return (
    <>
      <div className="spread city-top">
        <div className="flow">
          <h3 className="inline">
            <Globe2 size={19} />
            城市网络
          </h3>
          <span className="pill">
            我的分部 {mine.length} / {limit}
          </span>
          <span className="fine">{permits}</span>
        </div>
        <button className="link nowrap" onClick={() => explain(true)}>
          <CircleHelp size={16} />
          选址规则
        </button>
      </div>
      <div className="city-layout">
        <div className="stack city-world">
          <div className="city-graph">
            {g.cities.map((s) => (
              <CityNode
                key={s.index}
                site={s}
                selected={index}
                select={() => {
                  pick(s.index)
                  setTier(requested?.index === s.index ? requested.tier : 0)
                }}
              />
            ))}
          </div>
          <div className="flow city-legend">
            <small>
              <i />
              可申请
            </small>
            <small>
              <Brand f={me.faction} size={19} />
              我的分部
            </small>
            <small>
              <Link2 size={15} />
              已连通
            </small>
            <small>相邻的自有分部或合作伙伴可连通</small>
          </div>
        </div>
        <section className="panel stack city-inspector" style={mark(COLORS[site.type])}>
          <div className="spread">
            <h3 className="inline">
              <MapPin size={18} />
              {CITIES[index]}
            </h3>
            <SectorName i={site.sector} />
          </div>
          <div className="city-effect stack tight">
            <div className="spread">
              <b className="inline color">
                <Icon size={16} />
                {type.name}
              </b>
              <small>{owner ? (links ? '已连通' : '独立') : links ? '预期连通' : '预期独立'}</small>
            </div>
            <p>
              {type.summary[+links]}。{SECTORS[site.sector].short}领域吸引力 +{links ? 20 : 10}%。
            </p>
            {links ? (
              <small className="mint">连接{adjacency.map((j) => CITIES[j]).join('、')}</small>
            ) : (
              <small>连通后 · {type.summary[1]}，所在领域吸引力 +20%</small>
            )}
          </div>
          {owner ? (
            <>
              <div className="subhead">分部归属</div>
              <CompanyLabel c={owner} me={me.id} />
              <p>{label}</p>
              {!home && (
                <Jump to="business" tab="partners">
                  查看合作机会
                </Jump>
              )}
              {home && (
                <Jump to="market" tab="sales" index={site.sector}>
                  管理当地产品
                </Jump>
              )}
            </>
          ) : requested ? (
            <div className="note stack tight">
              <b className="mint">计划申请 · {CITIES[requested.index]}</b>
              <small>预算 {investmentCost(g, mine.length, requested.tier)}M　·　每轮限一处</small>
              {!locked && (
                <button className="subtle" onClick={() => undo(orders.indexOf(requested))}>
                  撤回申请
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="stack tight">
                <b>建设预算</b>
                <div className="city-invest">
                  {INVESTMENTS.map((name, k) => (
                    <button
                      className={tier === k ? 'on' : ''}
                      key={name}
                      aria-pressed={tier === k}
                      onClick={() => setTier(k)}
                    >
                      <small>{name}</small>
                      <b>{investmentCost(g, mine.length, k)}M</b>
                      <small>{k ? '评标 +' + k * 5 : '不加分'}</small>
                    </button>
                  ))}
                </div>
              </div>
              <div className="stack tight">
                <div className="spread">
                  <small>评测 + 预算分</small>
                  <b className="mint">
                    {inspector.model
                      ? inspector.model.quality + ' + ' + tier * 5 + ' = ' + inspector.value
                      : '缺少产品'}
                  </b>
                </div>
                {rivals.length > 0 && (
                  <small>
                    有 {rivals.length} 家同行具备申请条件。{rivals[0].c.name} 当前产品评测 {rivals[0].value}。
                  </small>
                )}
                <small>评标分最高的公司可入驻 {CITY_YEARS} 年。若落选，你将收回预算并获得 2 点科研。</small>
              </div>
              <Act a={{ kind: 'city', index, tier }} primary>
                申请分部 · {inspector.cost}M
              </Act>
              {!inspector.model && !g.finish && (
                <Jump to="model" index={site.sector}>
                  为{SECTORS[site.sector].name}设计模型
                </Jump>
              )}
            </>
          )}
        </section>
      </div>
      <div className="flow city-neighbors">
        <span className="fine">沿线城市</span>
        {ADJACENT[index].map((k) => {
          const c = g.companies[g.cities[k].owner]
          return (
            <button
              className="minor"
              key={k}
              onClick={() => {
                pick(k)
                setTier(0)
              }}
            >
              {CITIES[k]}
              {c && <Brand f={c.faction} size={18} />}
              <ArrowRight size={13} />
            </button>
          )
        })}
      </div>
      {help && (
        <Modal title="城市网络" superTitle="GLOBAL NETWORK" close={() => explain(false)} wide="medium">
          <NetworkGuide />
        </Modal>
      )}
    </>
  )
}
