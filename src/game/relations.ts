import type {Action, Company, Match, Pact, Plan, Position, Relationship, Statement} from './types'
import {lengthOf} from './history'
import {SECTORS} from './catalog'
import { maxBy, rng, round, shuffled } from './math'

export const FRIEND_TURNS = 6, CONFLICT_TURNS = 4, FRIEND_LIMIT = 2
export const MOVES:Record<Position,string> = {
 friend: '宣布友好', peace:'提议和解', agree:'同意提议', sever:'撕毁协议', denounce:'公开谴责'
}

export function between(r: {a:number;b:number},a:number,b:number){
 return (r.a===a && r.b===b)||(r.b===a && r.a===b)
}
export const relation = (g:Match,a:number,b:number) => g.relations?.find(r=>between(r,a,b))
export function stance(g:Match,a:number,b:number){
 const r=relation(g,a,b)
 return r && r.until>g.turn ? r.status : 'neutral'
}
export const estranged=(g:Match,a:number,b:number)=>stance(g,a,b)==='conflict'
export const friendly=(g:Match,a:number,b:number)=>stance(g,a,b)==='friend'
export const pactBetween=(g:Match,a:number,b:number)=>g.pacts.find(p=>(p.from===a&&p.to===b)||(p.from===b&&p.to===a))
// 续约沿用邀请和答复。倒数第二轮发起，最后一轮答复，期满后至少还有一轮可履约。
export const canRenewPact = (g: Match, p: Pact) => p.end === g.turn + 2 && p.end < lengthOf(g)
export const friends=(g:Match,id:number)=>(g.relations||[]).filter(r=>r.until>g.turn&&r.status==='friend'&&(r.a===id||r.b===id)).map(r=>r.a===id?r.b:r.a)
export const incoming=(g:Match,id:number)=>(g.relations||[]).filter(r=>r.pending&&r.pending.turn===g.turn-1&&r.pending.from!==id&&(r.a===id||r.b===id))
export function isSeverGrievance(g: Relationship['grievance']) {
  if (g?.kind !== undefined) return g.kind === 'sever'
  return g?.reason === '撕毁协议' // terms-compat: 旧存档没有 kind，按原始中文原因识别。
}
const undercutReason = (sector: number) => `${SECTORS[sector].name}领域降价抢客`
export function grievanceText(g: NonNullable<Relationship['grievance']>) {
  if (g.kind === 'sever') return MOVES.sever
  if (g.kind === 'undercut' && g.sector !== undefined) return undercutReason(g.sector)
  return g.reason
}
export function dispute(g:Match,id:number,other:number){
 const r=relation(g,id,other)
 if(r?.grievance?.by===other && r.grievance.turn>=g.turn-4)return grievanceText(r.grievance)
 return ''
}
export const hasPromise=(g:Match,a:number,b:number)=>friendly(g,a,b)||!!pactBetween(g,a,b)
export const censureWait=(g:Match,c:Company)=>Math.max(0,(c.lastCensure??-10)+CONFLICT_TURNS-g.turn)
export const protectedRep=(g:Match,c:Company)=>g.turn-(c.lastPenalty??-10)<CONFLICT_TURNS

// 当前有证据且能在本轮触发处罚的公司。
export function censureCases(g: Match, c: Company) {
  if (protectedRep(g, c)) return []
  return g.companies.flatMap((o) => {
    if (o.id === c.id || censureWait(g, o) || estranged(g, o.id, c.id)) return []
    const reason = dispute(g, o.id, c.id)
    return reason ? [{ company: o, reason, covered: !!relation(g, o.id, c.id)?.grievance?.covered }] : []
  })
}

export function statementReason(g:Match,c:Company,a:Statement) {
 const {to,move}=a
 if(!Number.isInteger(to)||!g.companies[to]||to===c.id||typeof move!=='string'||!Object.hasOwn(MOVES,move))return '无效的外交提议'
 if(g.turn+1>=lengthOf(g)&&(move==='peace'||move==='friend'||move==='agree'))return '已到最后一轮，关系变化来不及生效'
 const r=relation(g,c.id,to),status=stance(g,c.id,to)
 if(move==='friend'||(move==='agree'&&r?.pending?.kind==='friend')){
  if(status!=='neutral')return status==='friend'?'双方已宣布友好':'请先和解'
  if(friends(g,c.id).length>=FRIEND_LIMIT||friends(g,to).length>=FRIEND_LIMIT)return '友好名额已满'
 }
 if(move==='agree') {
  if(!r?.pending||r.pending.turn!==g.turn-1||r.pending.from!==to)return '提议已过期'
  if(r.pending.kind==='peace'&&status!=='conflict')return '双方已恢复往来'
 }
 if(move==='peace'&&status!=='conflict')return '双方未处于争端'
 if((move==='friend'||move==='peace')&&r?.pending?.from===to&&r.pending.turn===g.turn-1)return '对方已提出，直接答复即可'
 if(move==='sever'&&!hasPromise(g,c.id,to))return '双方没有有效协议'
 if(move==='denounce'){
  if(status==='conflict')return '已在争端中'
  if(censureWait(g,c))return '还需等待 '+censureWait(g,c)+' 轮'
 }
 return ''
}

export function hostileOrder(a:Action,other:number){
 return a.kind==='statement'&&a.to===other&&(a.move==='sever'||a.move==='denounce')
}

// 保持上一轮友好伙伴的报价，或把单轮降幅控制在 ¥1以内。两者满足其一即可。
export function friendlyFloor(g: Match, id: number, sector: number) {
  const last = g.companies[id].models.find((m) => m.sector === sector)
  if (!last) return 3
  let floor = 3
  for (const other of g.companies) {
    if (other.id === id || !friendly(g, id, other.id)) continue
    const partner = other.models.find((m) => m.sector === sector)
    if (partner) floor = Math.max(floor, Math.min(last.price - 1, partner.price))
  }
  return floor
}

function undercutRivals(g: Match, id: number, sector: number, value: number) {
  const former = g.companies[id].models.find((m) => m.sector === sector)
  if (!former || former.price - value < 2) return []
  return g.companies.filter(
    (c) =>
      c.id !== id &&
      c.models.some((m) => m.sector === sector && m.price > value) &&
      c.sales.some((s) => s.sector === sector && s.share >= 4)
  )
}

export function priceWarning(g: Match, id: number, sector: number, value: number) {
  if (g.finish) return ''
  const names = undercutRivals(g, id, sector, value)
    .filter((c) => friendly(g, id, c.id))
    .map((c) => c.name)
  if (!names.length) return ''
  return (
    '你的报价低于 ' +
    names.join('、') +
    ' 的上轮报价。若你的份额上升且对方的份额下降至少 4 个百分点，双方将结束友好关系并终止合作。每违约一次，你失去 4 点声誉。'
  )
}

// 按上轮快照核查争议，避免先结算的一方人为制造当轮的谴责理由。
export function settleRelations(g:Match,old:Match,plans:Plan[]){
 const t=g.turn
 const edges:Relationship[]=(old.relations||[]).map(r=>{
   const x={...r}
   delete x.pending
   if(x.until<=t){x.status='neutral';delete x.condemned}
   if(x.grievance&&x.grievance.turn<=t-4)delete x.grievance
   return x
 })
 g.relations=edges
 function edge(a:number,b:number){
  let found=edges.find(r=>between(r,a,b))
  if(!found){
   found={a:Math.min(a,b),b:Math.max(a,b),until:0,status:'neutral'}
   edges.push(found)
  }
  return found
 }
 function message(i:number,text:string,kind:'info'|'warn'|'good'='info'){
  g.reports[i].lines.push({kind,text})
 }
 function broadcast(i:number,j:number,title:string,text:string,good:boolean){
  g.log.push({turn:t,who:i,title,text})
  message(i,text,good?'good':'warn')
  message(j,text,good?'good':'warn')
 }
 const orders=plans.flatMap(p=>p.rows.flatMap(({action:a})=>a.kind==='statement'?[{...a,from:p.me.id}]:[]))
 // 双方都在售、对手实际降价且夺走了市场份额，才构成可公开说明的降价争议。
 for(const p of plans){
  const id=p.me.id
  for(const model of p.me.models){
   const {sector,price}=model
   const before=old.companies[id].sales.find(s=>s.sector===sector)
   const after=p.me.sales.find(s=>s.sector===sector)
   if(!before||!after||after.share<=before.share)continue
   for(const rival of undercutRivals(old,id,sector,price)){
    const prior=rival.sales.find(s=>s.sector===sector)!
    const next=g.companies[rival.id].sales.find(s=>s.sector===sector)
    if(!next||round(prior.share-next.share)<4)continue
    const r=edge(id,rival.id)
    if(r.status==='conflict'||isSeverGrievance(r.grievance))continue
    const reason = undercutReason(sector)
    if (r.status === 'friend' && !orders.some((o) => o.from === id && hostileOrder(o, rival.id))) {
      r.status = 'neutral'
      r.until = 0
      p.me.rep -= 4
      p.me.lastBreach = t
      g.pacts = g.pacts.filter(
        (o) => !((o.from === id && o.to === rival.id) || (o.from === rival.id && o.to === id))
      )
      broadcast(
        id,
        rival.id,
        '友好破裂',
        p.me.name + ' 在' + reason + '，与 ' + rival.name + ' 结束友好与合作。' + p.me.name + ' 失去 4 点声誉。',
        false
      )
    }
    const covered = !!model.certified && after.revenue >= after.service
    if (r.grievance?.turn !== t || !covered) r.grievance = { by: id, turn: t, kind: 'undercut', sector, reason, covered }
   }
  }
 }
 const hostile=orders.filter(o=>o.move==='sever'||o.move==='denounce')
 for(const a of hostile){
  const i=a.from,j=a.to,c=g.companies[i],other=g.companies[j],r=edge(i,j)
  if(hasPromise(old,i,j)){
   g.pacts=g.pacts.filter(p=>!(p.from===i&&p.to===j)&&!(p.from===j&&p.to===i))
   if(r.status!=='conflict'){r.status='neutral';r.until=0}
   r.grievance = { by: i, turn: t, kind: 'sever', reason: MOVES.sever }
   c.rep-=4
   c.lastBreach = t
   broadcast(i,j,MOVES.sever,c.name+' 提前终止与 '+other.name+' 的协议，失去 4 点声誉。',false)
  }
  if(a.move!=='denounce')continue
  const reason=dispute(old,i,j)
  c.lastCensure=t
  let result=''
  if(reason){
   const covered = relation(old, i, j)?.grievance?.covered
   if (other.lastPenalty === t && !covered) delete other.lastAppealable
   if(!protectedRep(g,other)){
    other.rep-=2
    other.lastPenalty=t
    if (covered) other.lastAppealable = t
    result = other.name + ' 失去 2 点声誉，接下来 3 轮投标评分降低 6 分。'
   }else result=other.name+' 近期已受谴责，本次不再扣减声誉。'
  }else{
   c.rep-=3
   result=c.name+' 发起的谴责缺乏依据，因此失去 3 点声誉。'
  }
  r.status='conflict'
  r.until=t+1+CONFLICT_TURNS
  r.condemned={by:i,turn:t,reason:reason||'公开竞争'}
  if(r.grievance?.by===j)delete r.grievance
  broadcast(i,j,'公开谴责',c.name+' 谴责 '+other.name+' · '+(reason||'公开竞争')+'。'+result+'双方暂停合作和显卡交易 4 轮。',false)
 }
 const pending=orders.filter(o=>o.move==='agree'||o.move==='friend'||o.move==='peace')
 const handled=new Set<Relationship>()
 for(const o of shuffled(pending,rng(g.config.seed+'/relations/'+t))){
  const i=o.from,j=o.to,r=edge(i,j)
  if(handled.has(r))continue
  handled.add(r)
  const c=g.companies[i],other=g.companies[j]
  if(hostile.some(a=>between(r,a.from,a.to))){
   message(i,'对方已取消往来，本轮外交提议失效。','warn')
   continue
  }
  const request=o.move==='agree'?relation(old,i,j)!.pending!.kind:o.move
  if(request!=='friend'&&request!=='peace')continue
  if(request==='friend'&&(friends(g,i).length>=FRIEND_LIMIT||friends(g,j).length>=FRIEND_LIMIT)){
   message(i,'友好名额已经用完，提议未生效。','warn')
   message(j,c.name+' 的友好提议因名额不足未生效。')
   continue
  }
  if(o.move==='agree'||pending.some(x=>x.from===j&&x.to===i&&x.move===request)){
   const friend=request==='friend'
   r.status=friend?'friend':'neutral'
   r.until=friend?t+1+FRIEND_TURNS:0
   delete r.condemned
   delete r.grievance
   const result=friend?'宣布友好，接下来 6 轮双方可优先向对方购买公开出售的显卡，研究对方已掌握的技术可享 15% 科研折扣。':'达成和解，下轮起双方可重新洽谈合作和交易显卡。'
   broadcast(i,j,friend?'宣布友好':'达成和解',c.name+' 与 '+other.name+' '+result,true)
  }else if(request==='peace'&&r.until<=t+1){
   message(i,'争端期已满，双方将自然恢复往来。')
  }else{
   r.pending={from:i,kind:request,turn:t}
   r.requestTurn=t
   message(j,c.name+(request==='friend'?' 希望与你宣布友好。':' 邀请你和解。')+'下轮可在商务会馆答复。')
  }
 }
 for(const r of edges){
  if(r.until!==t+1||r.status==='neutral')continue
  for(const [i,j] of [[r.a,r.b],[r.b,r.a]])message(i,'与 '+g.companies[j].name+(r.status==='friend'?' 的友好声明到期。':' 的争端结束，可以继续往来。'))
 }
 // 过期的短期状态保留在公开时间线，当前关系只存仍会影响决策的部分。
 g.relations=edges.filter(r=>r.until>t+1||r.grievance||r.pending||(r.requestTurn??-10)>=t-5)
}

export function attitude(g:Match,id:number,to:number){
 const other=g.companies[to], me=g.companies[id]
 const reasons:{label:string;amount:number}[]=[]
 function add(label:string,amount:number){reasons.push({label,amount})}
 if(friendly(g,id,to))add('公开友好',4)
 if(estranged(g,id,to))add('公开争端',-5)
 if(pactBetween(g,id,to))add('正在合作',3)
 if(dispute(g,id,to))add(dispute(g,id,to),-4)
 if(other.rep>=55)add('业界口碑',1)
 if(other.rep<15)add('声誉低迷',-2)
 if((g.trades||[]).some(x=>x.turn>=g.turn-5&&((x.vendor===id&&x.buyer===to)||(x.vendor===to&&x.buyer===id))))add('近期供货',2)
 if(friends(g,id).some(ally=>estranged(g,ally,to)))add('与伙伴交恶',-3)
 if(other.standard!==-1&&other.standard===me.standard)add('同一标准',1)
 if(other.opened.some(m=>me.models.some(x=>x.base===m.id)))add('复用开源模型',2)
 if(other.models.some(x=>me.models.some(m=>x.sector===m.sector&&x.price<m.price)))add('低价竞争',-1)
 const value=reasons.reduce((n,r)=>n+r.amount,0)
 return {value,reasons,name:value>=3?'信任':value>0?'有好感':value===0?'观望':value>=-2?'谨慎':'警惕'}
}

export function diplomaticOrder(g:Match,id:number):Statement|undefined{
 const me=g.companies[id],others=g.companies.filter(c=>c.id!==id)
 const random=rng(g.config.seed+'/diplomat/'+id+'/'+g.turn)
 const request=(to:number,move:Position):Statement=>({kind:'statement',to,move})
 for(const r of incoming(g,id)){
  const to=r.pending!.from
  const a=request(to,'agree')
  if(statementReason(g,me,a))continue
  const score=attitude(g,id,to).value
  const prob=r.pending!.kind==='peace'?(dispute(g,id,to)?0.45:0.84):0.76+score*0.12
  if(random()<prob)return a
 }
 if(!censureWait(g,me)&&me.models.length>=2){
  const rival=others.find(c=>dispute(g,id,c.id)&&!estranged(g,id,c.id)&&!hasPromise(g,id,c.id)&&!protectedRep(g,c))
  if (
    rival &&
    (rival.project.civic === 1 ||
      rival.project.eco === 1 ||
      random() < (isSeverGrievance(relation(g, id, rival.id)?.grievance) ? 0.82 : 0.18))
  )
    return request(rival.id, 'denounce')
 }
 for(const c of others){
  const r=relation(g,id,c.id)
  if(!r||!estranged(g,id,c.id))continue
  if(r.until-g.turn===2&&random()<0.6)return request(c.id,'peace')
 }
 if(g.turn<1||friends(g,id).length>=FRIEND_LIMIT||random()>(me.style==='guard'?0.22:0.13))return
 const available=others.filter(c=>{
  const r=relation(g,id,c.id)
  return !statementReason(g,me,request(c.id,'friend'))&&g.turn-(r?.requestTurn??-9)>=6&&attitude(g,id,c.id).value>=0
 })
 const chosen=maxBy(available,c=>attitude(g,id,c.id).value+random()*2+(c.bot?0:0.6))
 if(chosen)return request(chosen.id,'friend')
}
