import { useState } from 'react'
import { AlertTriangle, CircleCheck, Flag, Handshake, Megaphone } from 'lucide-react'
import { Act, Jump, useGame } from './game'
import { Brand, CompanyLabel, Field, signed, Tooltip } from './common'
import { turnLabel } from '../game/history'
import { MOVES, attitude, censureWait, dispute, estranged, friendly, friends, hasPromise, incoming, pactBetween, protectedRep, relation, stance } from '../game/relations'
import { PACTS } from '../game/catalog'
import {canSell} from '../game/gpu'
import type {Position} from '../game/types'

const color={friend:'var(--mint)',conflict:'var(--danger)',pact:'var(--amber)',neutral:'var(--edge)'}
const labels={friend:'友好',conflict:'争端',pact:'合作',neutral:'正常'}
const headlines=['宣布友好','撕毁协议','达成和解','公开谴责','商业合作','合作续约']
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
  const pending=invites.proposals.some(r=>r.pending?.from===c.id)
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
 <p className="fine">选择一家公司查看往来。声明将在本轮结算时公开，其他公司也看得见。</p>
 </section>
}

function Contact({id,pick}:{id:number;pick:(v:number)=>void}){
 const {g,me,orders,go,invites}=useGame()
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
 <Field label="交涉对象" value={id} set={pick} options={g.companies.filter(x=>x.id!==me.id).map(x=>[x.id,x.name+' · '+labels[stance(g,me.id,x.id)]+(invites.proposals.some(e=>e.pending?.from===x.id)?' · 待答复':'')])}/>
 <div className="spread">
  <CompanyLabel c={c} size={38}/>
  <b style={{color:color[state==='neutral'&&pact?'pact':state]==='var(--edge)'?'var(--soft)':color[state==='neutral'&&pact?'pact':state]}}>{labels[state]}{time?' · '+time+' 轮':''}</b>
 </div>
 {c.bot?<div>
  <b>对方态度 · {other.name}</b>
  <p className="fine">{other.reasons.map(x=>x.label+' '+signed(x.amount)).join('　')||'暂无直接利益往来。'}</p>
 </div>:<p className="fine">由玩家决策。可以在对战房间里商量条件。</p>}
 {pact&&<div className="inset"><b>{PACTS[pact.deal].name} · 剩余 {pact.end-g.turn} 轮</b><p>{PACTS[pact.deal].desc}。
 {pact.deal==='cloud'&&!!pact.bonus&&<>{g.companies[pact.from].name} 已支付签约金，可优先购买 {g.companies[pact.to].name} 公开出售的显卡。</>}</p></div>}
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
 <div className="flow">
 <Jump to="business" tab="partners" index={id}>洽谈合作</Jump>
 {canSell(me,g)&&<button className="link" onClick={()=>go('resources','cards',id)}>定向供货</button>}
 </div>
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
  :orders.find(a=>a.kind==='statement')?.to??invites.proposals[0]?.pending?.from??g.companies.find(x=>x.id!==me.id)!.id
 const [id,pick]=useState(start)
 const news=g.log.filter(x=>headlines.includes(x.title)).slice(-10).reverse()
 return <div className="stack diplomacy">
 <div className="relation-columns">
 <Network id={id} pick={pick}/>
 <Contact id={id} pick={pick}/>
 </div>
 <div className="panel stack">
 <div className="spread"><h3 className="inline"><Flag size={17}/> 外交动态</h3><span className="fine">全行业可见</span></div>
 {news.length?news.map((n,i)=><div key={i} className="spread relation-story"><span>{n.text}</span><small>{turnLabel(g,n.turn)}</small></div>):<p>暂时没有公开声明。向一家公司发出友好提议，下一轮由对方决定是否接受。</p>}
 </div>
 </div>
}
