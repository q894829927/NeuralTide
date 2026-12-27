import { useState } from 'react'
import { Building2, Cpu, ShieldCheck, FlaskConical, Users } from 'lucide-react'
import { Act, useGame } from './game'
import { CENTERS, CENTER_PRICE, centerUpkeep, centerReady } from '../game/products'
import { openSeats, reserveBid } from '../game/recruitment'
import { TALENTS } from '../game/catalog'
import { Face, Numeric } from './common'
import { lengthOf } from '../game/history'
import type { Center } from '../game/types'

const icons = { grid: Cpu, review: ShieldCheck, lab: FlaskConical, hub: Users }
export function AdvancedCenters() {
  const { g, me } = useGame()
  const ready = centerReady(g, me)
  if (!ready || g.finish) return null
  return (
    <section className="panel stack centers">
      <div className="spread">
        <h3 className="inline">
          <Building2 size={18} /> 专项中心
        </h3>
        <span className="pill">{me.center ? CENTERS[me.center].name : '可建设一座'}</span>
      </div>
      <p>
        {me.faction === 25
          ? '工业视觉在售且掌握 3 项技术即可提前建设，在售期间建设和改建免行动。'
          : '第 5 次变革或掌握第 8 阶技术后开放。'}
        {centerUpkeep(me) ? '每轮维护费 ' + centerUpkeep(me) + 'M' : '工业视觉在售，免维护费'}，运行满 3
        轮可改建。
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
              {me.center === option ? (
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
    </section>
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
        <h3>提前竞聘</h3>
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
          <p>
            专家合约剩余 1 至 2 轮时，可提前报价，与公开竞聘共用名额。最高报价胜出，原公司下轮可同价续约一次。新合约从答复后的下一轮起生效，为期
            5 轮。续约期满后，专家重回公开人才池。竞聘落选时全额退回签约金，科研 +2。
          </p>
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
