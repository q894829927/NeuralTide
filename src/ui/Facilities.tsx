import { useState } from 'react'
import { Building2, Cpu, ShieldCheck, FlaskConical, Users } from 'lucide-react'
import { Act, useGame } from './game'
import { CENTERS, CENTER_PRICE, centerUpkeep, centerReady, industrialVision } from '../game/products'
import { TECH } from '../game/research'
import { openSeats, reserveBid } from '../game/recruitment'
import { TALENTS } from '../game/catalog'
import { Face, Numeric, Tooltip } from './common'
import { lengthOf } from '../game/history'
import type { Center } from '../game/types'

const icons = { grid: Cpu, review: ShieldCheck, lab: FlaskConical, hub: Users }
export function ShortLease({ after }: { after?: () => void }) {
  const { g } = useGame()
  return <Act a={{ kind: 'lease' }} small={!!after} after={after}>短租 6 点 · {Math.round(4 * g.env.spot)}M</Act>
}

export function AdvancedCenters() {
  const { g, me } = useGame()
  const ready = centerReady(g, me)
  if (g.finish) return null
  const content = (
    <>
      {ready && (
        <div className="spread">
          <h3 className="inline">
            <Building2 size={18} /> 专项中心
          </h3>
          <span className="pill">{me.center ? CENTERS[me.center].name : '可建设一座'}</span>
        </div>
      )}
      <p>
        {!ready && me.faction === 25 && <>商汤也可提前建设 · 工业视觉{industrialVision(me) ? '在售' : '未在售'}，技术 {me.techs.length} / 3 项。 </>}
        维护费 {centerUpkeep(me)}M / 轮 · 运行满 3 轮可改建{' '}
        {me.faction === 25 && <Tooltip title="商汤科技的专项中心">有工业视觉产品在售时，掌握 3 项技术即可建设。产品在售期间免收中心维护费。</Tooltip>}
      </p>
      <div className="cols four">
        {(Object.keys(CENTERS) as Center[]).map((option) => {
          const Icon = icons[option],
            item = CENTERS[option]
          return (
            <div
              className={'inset stack tight' + (me.center === option ? ' active' : '')}
              key={option}
              data-center={option}
            >
              <b className="inline">
                <Icon size={17} />
                {item.name}
              </b>
              <p>{item.note}</p>
              {!ready ? <small>建设 {CENTER_PRICE}M</small> : me.center === option ? (
                <span className="mint">运行中</span>
              ) : (
                <Act a={{ kind: 'center', option }}>
                  {me.center ? '改建' : '建设'}　{CENTER_PRICE}M
                </Act>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
  if (ready) return <section className="panel stack centers">{content}</section>
  const level = Math.max(0, ...me.techs.map(id => TECH[id].level + 1))
  return (
    <details className="inset centers">
      <summary>专项中心 · 时代变革 {g.industry.waves.length} / 5 次或最高技术 {level} / 8 阶{me.faction === 25 && '，商汤可提前建设'}</summary>
      <div className="stack">{content}</div>
    </details>
  )
}
function Recruit({ talent, owner, left }: { talent: number; owner: string; left: number }) {
  const base = reserveBid(talent)
  const [amount, set] = useState(base)
  const t = TALENTS[talent]
  return (
    <div className="inset stack tight" data-recruit={talent}>
      <div className="feature-title">
        <Face id={talent} size={36} />
        <div>
          <h4>{t.name}</h4>
          <small>
            {owner} · 剩余 {left} 轮
          </small>
        </div>
      </div>
      <p>
        {t.text}　薪资 {t.salary}M / 轮
      </p>
      <div className="spread">
        <span>签约金</span>
        <Numeric label={t.name + '签约金'} value={amount} min={base} max={60} set={set} />
      </div>
      <Act a={{ kind: 'recruit', talent, amount }}>提前竞聘 {amount}M</Act>
    </div>
  )
}
export function TalentMoves() {
  const { g, me, orders } = useGame()
  if (g.finish) return null
  const pending = g.recruiting ?? []
  const candidates = g.companies
    .filter((o) => o.id !== me.id)
    .flatMap((o) =>
      o.team
        .filter((e) => !e.renewed && e.end - g.turn <= 2 && !pending.some((x) => x.talent === e.talent))
        .map((e) => ({ ...e, owner: o.name }))
    )
  const requests = pending.filter((o) => o.owner === me.id || o.bidder === me.id)
  if (!requests.length && (!candidates.length || g.turn + 2 >= lengthOf(g))) return null
  return (
    <section className="panel stack talent-moves">
      <div className="spread">
        <h3>提前竞聘 <Tooltip title="提前竞聘规则">
          专家合约剩余 1 至 2 轮时，你可以提前报价，与公开竞聘共用名额。原公司下轮可同价续约一次。若原公司放弃续约，专家从答复后的下一轮起为你工作 5 轮。
          <br />若原公司续约，专家在续约期满后重回公开人才池。未签下专家时，你会收回全部签约金并获得 2 点科研。
        </Tooltip></h3>
        <small>空缺 {openSeats(g, me)} 席</small>
      </div>
      {requests.map((o) => (
        <div className="note stack tight" key={o.talent} data-retain={o.talent}>
          <b>
            {TALENTS[o.talent].name} · {g.companies[o.bidder].name} 报价 {o.amount}M
          </b>
          {o.owner === me.id ? (
            orders.some((x) => x.kind === 'retain' && x.talent === o.talent) ? (
              <span className="mint">已安排续约</span>
            ) : (
              <Act a={{ kind: 'retain', talent: o.talent }}>同价续约 5 轮　{o.amount}M</Act>
            )
          ) : (
            <span>已预留一个岗位，等待原公司答复。</span>
          )}
        </div>
      ))}
      {candidates.length > 0 && g.turn + 2 < lengthOf(g) && (
        <>
          <small>合约 5 轮 · 原公司下轮可同价续约 1 次</small>
          <div className="cols two">
            {candidates.map((t) => (
              <Recruit key={t.talent} talent={t.talent} owner={t.owner} left={t.end - g.turn} />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
