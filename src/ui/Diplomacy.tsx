import { useLayoutEffect, useRef, useState } from 'react'
import { AlertTriangle, CircleCheck, Flag, Handshake, Megaphone } from 'lucide-react'
import { Act, useGame, type GameUI } from './game'
import { activePacts } from '../game/plan'
import { Brand, CompanyLabel, Field, signed, Tooltip } from './common'
import { turnLabel } from '../game/history'
import { MOVES, attitude, canRenewPact, censureWait, dispute, estranged, friendly, friends, hasPromise, incoming, pactBetween, protectedRep, relation, stance } from '../game/relations'
import { PACTS } from '../game/catalog'
import {canSell} from '../game/gpu'
import type { Company, PactKind, Position } from '../game/types'

const color={friend:'var(--mint)',conflict:'var(--danger)',pact:'var(--amber)',neutral:'var(--edge)'}
const labels={friend:'友好',conflict:'争端',pact:'合作',neutral:'正常'}
const headlines=['宣布友好','撕毁协议','达成和解','公开谴责','商业合作','合作续约']
function hasInvite({deals,proposals}:GameUI['invites'],id:number){
 return deals.some(o=>o.from===id)||proposals.some(r=>r.pending?.from===id)
}

function Network({id,pick}:{id:number;pick:(v:number)=>void}){
 const {g,me,invites}=useGame()
 const nodes=[me,...g.companies.filter(x=>x.id!==me.id)]
 const points=nodes.map((c,i)=>{
   const r=nodes.length-1,angle=2*Math.PI*(i-1)/r-Math.PI/2
   if(nodes.length===2)return {x:i?73:27,y:50,c}
   return {x:i?50+36*Math.cos(angle):50,y:i?50+36*Math.sin(angle):50,c}
 })
 return <section className="panel stack compact-network">
 <div className="spread">
 <h3>公司关系</h3>
 <span className="fine">已宣布友好 {friends(g,me.id).length} / 2</span>
 </div>
 <div className="diplomacy-map">
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
 <circle cx="50" cy="50" r="36" fill="none" stroke="var(--line)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke"/>
 {points.flatMap(({x,y,c},i)=>points.slice(i+1).map(n=>{
   const state=stance(g,c.id,n.c.id)
   const status=state==='neutral'&&pactBetween(g,c.id,n.c.id)?'pact':state
   if(status==='neutral'&&c.id!==me.id)return null
   const highlight=n.c.id===id||c.id===id
   return <line key={c.id+'-'+n.c.id} x1={x} y1={y} x2={n.x} y2={n.y}
    stroke={color[status]} strokeWidth={highlight?2.4:1.5} opacity={highlight||c.id===me.id?1:0.58}
    strokeDasharray={status==='conflict'?'7 4':status==='pact'?'3 4':undefined} vectorEffect="non-scaling-stroke"/>
 }))}
 </svg>
 {points.map(({x,y,c})=>{
  const state=stance(g,me.id,c.id),own=me.id===c.id
  const pending=hasInvite(invites,c.id)
  return <button key={c.id} title={c.name+(own?' · 你':' · '+labels[state])} aria-pressed={c.id===id}
   className={'company-node '+(id===c.id?'active':'')} style={{left:x+'%',top:y+'%',borderColor:color[state]}}
   disabled={own} data-delegate={c.id} onClick={()=>pick(c.id)}>
   <Brand f={c.faction} size={own?34:28}/><b>{own?'你':c.name}</b>
   {pending&&<i className="invite-dot"/>}
  </button>
 })}
 </div>
 <div className="flow network-key fine">
 <span><b className="mint">━</b> 友好</span><span><b className="amber">┅</b> 合作</span><span><b style={{color:'var(--danger)'}}>┄</b> 争端</span>
 </div>
 <p className="fine">橙点标出待答复的公司。外交声明在本轮结算时向各公司公开。</p>
 </section>
}

function Partner({ c }: { c: Company }) {
  const { g, me, orders, view } = useGame()
  const [deal, set] = useState<PactKind>(view.tab === 'sharing' ? 'cloud' : 'research')
  const [bonus, setBonus] = useState(0)
  const current = pactBetween(g, me.id, c.id),
    offer = g.offers.find((p) => p.to === me.id && p.from === c.id)
  const invitation = orders.find(a => a.kind === 'propose')
  const proposed = invitation?.to === c.id
  const answer = orders.find(a => a.kind === 'accept')
  const accepted = answer?.from === c.id
  const reply = accepted ? <span className="mint">已接受 · 待结算</span> : (
    <>
      {answer && <small className="amber">接受后将替换对 {g.companies[answer.from].name} 的答复。</small>}
      <Act a={{ kind: 'accept', from: c.id }} primary>{current ? '同意续约' : '接受邀请'}</Act>
    </>
  )
  return (
    <div className="partnership stack tight">
      <h4>战略伙伴　{activePacts(g, me.id).length} / 2{' '}
        <Tooltip title="合作期限与名额">每轮可邀请和接受各 1 次，下一轮答复。最多同时签订两份协议。剩余 2 轮时任一方可邀请续约，沿用原席位和购卡优先权，不再收付签约金，不增加新合作次数或签约治理分。</Tooltip>
      </h4>
      {invitation && !proposed && !accepted && (!current || canRenewPact(g, current)) &&
        <small className="amber">另发邀请将替换发给 {g.companies[invitation.to].name} 的邀请。</small>}
      {current ? (
        <>
          <div className="note">
            <h4>{PACTS[current.deal].name} · 剩余 {current.end - g.turn} 轮</h4>
            <p>{PACTS[current.deal].desc}。</p>
            {!!current.bonus && (
              <small>
                {g.companies[current.from].name} 向 {g.companies[current.to].name} 支付了 {current.bonus}M 签约金
                {current.deal === 'cloud' ? ' · ' + g.companies[current.from].name + ' 优先购卡' : ''}
              </small>
            )}
          </div>
          {canRenewPact(g, current) && (proposed ? <span className="mint">续约邀请已列入计划</span> :
            <Act a={{ kind: 'propose', deal: current.deal, to: c.id }}>邀请续约 3 轮</Act>)}
          {offer && <><small>对方邀请按原条件续约 3 轮，本轮答复。</small>{reply}</>}
        </>
      ) : (
        <>
          {offer && (
            <>
              <div className="note">
                <h4>
                  {c.name} 邀你{PACTS[offer.deal].name}
                </h4>
                <p>签约后的 3 轮，{PACTS[offer.deal].desc}。</p>
                {!!offer.bonus && (
                  <b className="mint">
                    签约后你将收到 {offer.bonus}M 签约金{offer.deal === 'cloud' ? '，对方可优先购买你公开出售的显卡' : ''}
                  </b>
                )}
              </div>
              {reply}
            </>
          )}
          {proposed && invitation && (
            <span className="mint">已邀请{PACTS[invitation.deal].name}{!!invitation.bonus && ' · 签约金 ' + invitation.bonus + 'M'} · 待结算</span>
          )}
          {!accepted && !proposed && (
            <>
              {offer && <small>也可暂不接受，向对方提出新条件。</small>}
              <div className="cols two">
                <Field
                  label="合作方式"
                  value={deal}
                  set={set}
                  options={Object.entries(PACTS).map(([k, x]) => [k as PactKind, x.name])}
                />
                <Field
                  label="附带签约金"
                  value={bonus}
                  set={setBonus}
                  options={[
                    [0, '不附加资金'],
                    [6, '支付 6M'],
                    [12, '支付 12M'],
                  ]}
                />
              </div>
              <p>{PACTS[deal].desc}。下轮答复，签约后合作 3 轮。{deal === 'cloud' && '若你支付签约金，合作期间可优先购买对方公开出售的显卡，优先级高于友好公司。'}</p>
              {!!bonus && (
                <small>
                  你发出邀请时需要预留签约金。双方签约后，对方收到这笔钱。若未签约，签约金会退给你。
                </small>
              )}
              <Act a={{ kind: 'propose', deal, to: c.id, ...(bonus ? { bonus } : {}) }}>发起合作</Act>
            </>
          )}
        </>
      )}
    </div>
  )
}
function Contact({id,pick}:{id:number;pick:(v:number)=>void}){
 const {g,me,orders,go,invites}=useGame()
 const selection=useRef<HTMLDivElement>(null)
 // 小屏关系图位于交涉面板下方，点图换人后让选中的公司回到视口。
 useLayoutEffect(()=>{
   selection.current?.scrollIntoView({block:'nearest'})
 },[id])
 const waiting=[invites.deals.length&&'合作邀请 '+invites.deals.length+' 份',invites.proposals.length&&'外交提议 '+invites.proposals.length+' 份'].filter(Boolean).join(' · ')
 const c=g.companies[id],r=relation(g,me.id,id),promise=hasPromise(g,me.id,id)
 const other=attitude(g,id,me.id),pact=pactBetween(g,me.id,id)
 const state=stance(g,me.id,id)
 const request=incoming(g,me.id).find(x=>x.pending?.from===id)?.pending
 const conflict=estranged(g,me.id,id),reason=dispute(g,me.id,id)
 const lastOrder=orders.find(a=>a.kind==='statement')
 const ours=lastOrder?.to===id
 const protectedNow=protectedRep(g,c)
 function act(move:Position,text:string,primary=false){
  return <Act className={'diplomatic act-'+move} a={{kind:'statement',to:id,move}} primary={primary}>{text}</Act>
 }
 const time=r&&r.until>g.turn?r.until-g.turn:0
 const benefits=<>
  优先购卡 · 共享科研折扣 15%{' '}
  <Tooltip title="友好权益与违约">双方可优先购买对方公开出售的显卡。研究对方已掌握的技术时，可获得 15% 的科研折扣。
    <br />若你降价至少 ¥2 且低于伙伴上轮的报价，结算时会比较双方在该领域的份额。若你的份额上升、伙伴的份额下降至少 4 个百分点，你会失去 4 点声誉，双方结束友好关系并终止合作。
  </Tooltip>
 </>
 return <div className="panel stack contact">
 <div ref={selection} className="stack tight">
   <Field label="交涉对象" value={id} set={pick} options={g.companies.filter(x=>x.id!==me.id).map(x=>[
     x.id, x.name+' · '+labels[stance(g,me.id,x.id)]+(pactBetween(g,me.id,x.id)?' · 合作中':'')+(hasInvite(invites,x.id)?' · 待答复':'')
   ])}/>
   {waiting&&<small>{waiting}，每类本轮可答复 1 份</small>}
   <div className="spread">
     <CompanyLabel c={c} size={38}/>
     <b style={{color:state==='neutral'?(pact?color.pact:'var(--soft)'):color[state]}}>{labels[state]}{time?' · '+time+' 轮':''}</b>
   </div>
 </div>
 {c.bot?<div>
  <b>对方态度 · {other.name}</b>
  <p className="fine">{other.reasons.map(x=>x.label+' '+signed(x.amount)).join('　')||'暂无直接利益往来。'}</p>
 </div>:<p className="fine">由玩家决策。可以在对战房间里商量条件。</p>}
 {!conflict&&<Partner key={id} c={c}/>}
 {!conflict&&canSell(me,g)&&<button className="link" onClick={()=>go('resources','cards',id)}>定向供货</button>}
 {ours&&lastOrder?<div className="note"><h4 className="mint inline"><CircleCheck size={16}/>{MOVES[lastOrder.move]}已加入计划</h4><p>每轮限一项声明。</p></div>:<>
 {lastOrder&&<small className="amber">另选声明将替换你对 {g.companies[lastOrder.to].name} 的外交计划。</small>}
 {request&&<div className="note stack tight">
 <h4>{c.name} 提议{request.kind==='friend'?'宣布友好':'和解'}</h4>
 <p>{request.kind==='friend'?<>下轮起 6 轮 · {benefits}</>:'下轮起可重新洽谈合作和交易显卡。已取消的协议不会自动恢复。'}</p>
 {act('agree',request.kind==='friend'?'同意友好':'同意和解',true)}
 <small>本轮不答复视为婉拒。</small>
 </div>}
 {conflict?
 <div className="stack tight">
 <h4 className="inline"><Megaphone size={16}/> 已公开谴责</h4>
 <p>{r?.condemned?g.companies[r.condemned.by].name+' · '+r.condemned.reason+'。':''}争端期间暂停双方的合作与显卡交易。</p>
 {!request&&(time<=1?<p className="mint">下一轮自然恢复往来。</p>:act('peace','提议和解',true))}
 </div>:<>
 {friendly(g,me.id,id)?<div className="note">
 <div className="inline mint"><Handshake size={16}/> {benefits}</div>
 <p>降价抢客违约 · 声誉 −4 · 友好与合作终止</p>
 </div>:!request&&<div className="stack tight">
 <p>同意后 6 轮 · {benefits}</p>
 <small>降价抢客违约 · 声誉 −4</small>
 {act('friend','提议宣布友好',true)}
 </div>}
 <div className="boundary stack tight">
 <h4 className="inline"><AlertTriangle size={15}/> 公开谴责</h4>
 <p>{reason?'依据 · '+reason+'。'+(protectedNow?'对方近期已受谴责，本轮不重复扣分。':'对方声誉 −2 · 随后 3 轮投标评分 −6。本轮和下轮治理工程验收受限。'):'缺少依据 · 你的声誉 −3，对方不扣分。'}</p>
 <small>谴责后，双方暂停合作和显卡交易 4 轮。{promise?'此举还会撕毁现有协议，你将额外失去 4 点声誉。':''}本轮已下的显卡订单照常履行。</small>
 <div className="flow">
 {censureWait(g,me)?<small>还有 {censureWait(g,me)} 轮才能再次谴责。</small>:act('denounce','公开谴责')}
 {promise&&act('sever','撕毁协议 · 声誉 −4')}
 </div>
 </div>
 </>}
 </>}
 </div>
}

export function Diplomacy(){
 const {g,me,view,orders,invites}=useGame()
 const start=view.index!==undefined&&view.index!==me.id&&g.companies[view.index]?view.index
  :orders.find(a=>a.kind==='statement')?.to??invites.deals[0]?.from??invites.proposals[0]?.pending?.from??g.companies.find(x=>x.id!==me.id)!.id
 const [id,pick]=useState(start)
 const news=g.log.filter(x=>headlines.includes(x.title)).slice(-10).reverse()
 return <div className="stack diplomacy">
 <div className="relation-columns">
 <div className="stack">
 <Network id={id} pick={pick}/>
 <div className="panel stack">
 <div className="spread"><h3 className="inline"><Flag size={17}/> 外交动态</h3><span className="fine">全行业可见</span></div>
 {news.length?news.map((n,i)=><div key={i} className="spread relation-story"><span>{n.text}</span><small>{turnLabel(g,n.turn)}</small></div>):<p>暂时没有公开声明。向一家公司发出友好提议，下一轮由对方决定是否接受。</p>}
 </div>
 </div>
 <Contact id={id} pick={pick}/>
 </div>
 </div>
}
