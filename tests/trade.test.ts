import {firstTurnOf,lengthOf} from '../src/game/history'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import type {Action, Match,Position} from '../src/game/types'
import {newMatch,resolve} from '../src/game/engine'
import {preview} from '../src/game/plan'
import {FACTIONS,STANDARD} from '../src/game/catalog'
import {effects,finishedStage,template} from '../src/game/economy'
import {TECH,techInfo} from '../src/game/research'
import {cardPower,cardTerms,owned,canSell,GPUS,recycle,buyersMarket,cardInquiries,hardwarePlans,
 cardSaving,cardBonus,budgetFor,currentGen,researchGeneration,GPU_RESEARCH,GPU_PREMIUM} from '../src/game/gpu'
import {botOrders} from '../src/game/bot'
import {dispute,friendly,estranged,relation,stance} from '../src/game/relations'
const start=(n=4)=>newMatch({...STANDARD,seats:n,seed:'TRADE'},[3,0,5,2,6,9,21,4].slice(0,n).map(faction=>({faction,name:FACTIONS[faction].name,bot:false})))
const next=(g:Match,...orders:Action[][])=>resolve(g,g.companies.map((_,i)=>orders[i]||[]))
const say=(move:Position,to:number):Action=>({kind:'statement',move,to})
const buy:Action={kind:'buyCard',vendor:0,slot:0}
const supply=(quantity=1,to=-1,price=18):Action=>({kind:'supply',use:'training',quantity,to,price})
const hasError=(g:Match,id:number,...orders:Action[])=>assert.ok(preview(g,id,orders).error)
function withDemand(){
 const g=start(2)
 g.companies[1].bot=true
 const w=next(g,[],[{kind:'launch',design:template(g,g.companies[1],1,1,0,'api')}])
 const buyer=w.companies[1]
 buyer.cash=140
 buyer.models[0].compute=18
 return w
}
function cashCheck(old:Match,g:Match){
 for(const [i,r] of g.reports.entries()){
  const total=r.profit+r.orders+r.hardware+r.discount-r.bids-r.spend
  assert.ok(Math.abs(total-r.delta)<0.05)
  assert.ok(Math.abs(old.companies[i].cash+total-g.companies[i].cash)<0.05)
 }
}
const develop=(use:'training'|'service',quantity=1,to=1,price=18):Action=>
 ({kind:'supply',use,quantity,to,price,develop:true})

test('首批训练增强仅扣一次研发费，定型跟随计划，库存、改价、装机和成交保留出厂性能',()=>{
 const g=start(2), vendor=g.companies[0]
 const base=cardTerms(g,vendor,'training')
 const order=develop('training',2)
 const snap=JSON.stringify(g)
 const plan=preview(g,0,[order])
 assert.ifError(plan.error)
 assert.equal(plan.ap,2)
 assert.deepEqual(plan.me.gpuDesign,{generation:0,focus:'training'})
 assert.equal(plan.rows[0].cash,-(base.cost*2+GPU_RESEARCH))
 assert.equal(preview(g,0,[]).me.gpuDesign,undefined)
 const w=next(g,JSON.parse(JSON.stringify([order])))
 assert.equal(JSON.stringify(g),snap)
 assert.equal(w.reports[0].spend,base.cost*2+GPU_RESEARCH)
 assert.equal(w.companies[0].stock!.cost,base.cost)
 assert.equal(recycle(w.companies[0].stock!),Math.floor(base.cost*0.55))
 assert.equal(cardPower(w.companies[0].stock!),cardPower(base)+1)
 assert.ok(w.log.some(x=>x.title==='显卡研发'))
 const h=next(w,[{kind:'quote',price:17,to:1}],[buy])
 assert.equal(h.companies[0].stock?.enhanced,true)
 assert.equal(h.companies[1].cards?.[0].enhanced,true)
 assert.equal(h.trades?.at(-1)?.enhanced,true)
 assert.equal(owned(h.companies[1])-owned(w.companies[1]),cardPower(base)+1)
 const v=next(h,[],[{kind:'buyCard',vendor:0,slot:1}])
 assert.equal(v.companies[0].stock,undefined)
 assert.equal(researchGeneration(v,v.companies[0]),undefined)
 hasError(v,0,develop('service'))
 hasError(v,0,develop('training'))
 const repeat=next(v,[supply(1,1)])
 assert.equal(repeat.reports[0].spend,cardTerms(v,v.companies[0],'training').cost)
 assert.equal(repeat.companies[0].stock?.enhanced,true)
 const other=next(v,[{kind:'supply',use:'service',quantity:1,to:1,price:18}])
 assert.equal(other.companies[0].stock?.enhanced,undefined)
 assert.equal(cardSaving(other.companies[0].stock!),10)
 cashCheck(g,w)
 cashCheck(w,h)
})

test('推理研发只影响对应卡型，提升匹配采购预算，自用节省计入服务成本且不刷销量',()=>{
 const g=start(2), c=g.companies[0]
 const service=cardTerms(g,c,'service')
 const w=next(g,[develop('service',1,-1)])
 const offer=w.companies[0].stock!
 assert.equal(cardSaving(offer),cardSaving(service)+4)
 assert.equal(cardPower(offer),cardPower(service))
 for(const use of ['service','training'] as const){
  const target={...buyersMarket(w),use}
  assert.equal(budgetFor(target,offer)-budgetFor(target,service),use==='service'?GPU_PREMIUM:0)
 }
 const h=next(w,[buy])
 assert.equal(h.companies[0].sold,undefined)
 assert.equal(cardBonus(h.companies[0]),0.14)
 assert.equal(cardTerms(h,h.companies[0],'training').enhanced,undefined)
 assert.equal(cardTerms(h,h.companies[0],'service').enhanced,true)
 assert.equal(h.companies[0].cardRevenue,undefined)
})

test('标准量产和旧档保持普通性能，拒绝越权研发、异常参数、重复定型和资金不足',()=>{
 const g=start(2), [nv,dealer]=g.companies
 dealer.cluster=2
 hasError(g,1,develop('training',1,-1))
 for(const bad of [false,0,1,'training',null])hasError(g,0,{...supply(),develop:bad} as Action)
 const base=cardTerms(g,nv,'training')
 nv.cash=base.cost+GPU_RESEARCH-1
 const denied=preview(g,0,[develop('training')])
 assert.match(denied.error!,/还差 1M/)
 assert.equal(denied.me.gpuDesign,undefined)
 const w=next(g,[supply(1,1)],[supply(1,-1)])
 assert.deepEqual(w.companies[0].gpuDesign,{generation:0,focus:'standard'})
 assert.equal(w.companies[1].gpuDesign,undefined)
 assert.equal(w.reports[0].spend,base.cost)
 const h=next(w,[],[buy])
 assert.equal(h.companies[1].cards![0].enhanced,undefined)
 hasError(h,0,develop('service'))
 const legacy:Match=JSON.parse(JSON.stringify(h))
 delete legacy.companies[0].gpuDesign
 legacy.companies[0].cash=90
 const z=next(legacy,[develop('training')])
 assert.equal(cardPower(z.companies[1].cards![0]),cardPower(base))
})

test('抢先研发只提前一轮备货，标准同业不抢跑，跨代锁定互不影响，末轮没有无效研发',()=>{
 for(const [speed,golden] of [[1,false],[2,false],[3,false],[1,true]] as const){
  let g=newMatch({...STANDARD,seats:2,speed,golden,seed:'GENDESIGN'},[{faction:3,bot:false,name:'英伟达'}])
  const first=currentGen(g)
  // 黄金时代 2021 年仍有首批库存。等到下一次换代，再测试空仓抢先备货。
  const target=first+(golden?2:1)
  const launch=firstTurnOf(g,GPUS[target].year)
  g=next(g,[develop('service',1,1)],[])
  assert.equal(researchGeneration(g,g.companies[0]),undefined)
  g=next(g,[],[buy])
  while(g.turn<launch-1)g=next(g)
  g.companies[0].cash=140
  const old=JSON.stringify(g)
  assert.equal(researchGeneration(g,g.companies[0]),target)
  assert.equal(cardTerms(g,g.companies[0],'training').generation,target-1)
  assert.equal(cardTerms(g,g.companies[1],'training').generation,target-1)
  const terms=cardTerms(g,g.companies[0],'training',true)
  const w=next(g,[develop('training',1,1,terms.reference)])
  assert.equal(JSON.stringify(g),old)
  assert.equal(w.turn,launch)
  assert.equal(w.companies[0].stock?.generation,target)
  assert.equal(w.companies[0].gpuDesign?.focus,'training')
  assert.equal(cardSaving(w.companies[1].cards![0]),14+first*2)
  assert.equal(cardTerms(w,w.companies[0],'service').enhanced,undefined)
  const last={...g,turn:lengthOf(g)-1}
  assert.equal(researchGeneration(last,last.companies[0]),undefined)
  hasError(last,0,develop('training'))
 }
})

test('研发预算跟随匹配的同行询价，仍由买方实际下单',()=>{
 const g=withDemand(),c=g.companies[0]
 const [regular]=cardInquiries(g,c)
 const [enhanced]=cardInquiries(g,c,[],'training')
 assert.equal(enhanced.budget,regular.budget+GPU_PREMIUM)
 assert.deepEqual(cardInquiries(g,c,[],'service'),[regular])
 const listed=next(g,[develop('training',1,1,enhanced.budget)],botOrders(g,1))
 const h=next(listed,[],botOrders(listed,1))
 assert.equal(h.companies[1].cards?.[0].enhanced,true)
 assert.equal(h.reports[0].hardware,enhanced.budget)
 cashCheck(listed,h)
})

test('询价只读取公开局面，次轮用现有定向供货和购卡行动成交，资金和商业分只结算一次',()=>{
 const g=withDemand(), seller=g.companies[0]
 const before=JSON.stringify(g)
 const [ask]=cardInquiries(g,seller)
 assert.equal(ask.buyer,1)
 assert.equal(ask.use,'training')
 assert.match(ask.reason,/训练/)
 assert.deepEqual(cardInquiries(JSON.parse(before),seller),[ask])
 assert.equal(JSON.stringify(g),before)
 const prepare=supply(1,ask.buyer,ask.budget)
 assert.equal(preview(g,0,[prepare]).ap,2)
 const listed=next(g,[prepare],botOrders(g,1))
 assert.equal(listed.companies[0].sold,undefined)
 assert.deepEqual(cardInquiries(listed,listed.companies[0]),[])
 const plan=botOrders(listed,1)
 assert.deepEqual(plan.filter(a=>a.kind==='buyCard'),[buy])
 const settled=next(listed,[],plan)
 assert.equal(settled.companies[0].stock,undefined)
 assert.equal(settled.companies[0].sold,1)
 assert.equal(settled.companies[0].market-listed.companies[0].market,4.5)
 assert.equal(settled.reports[0].hardware,ask.budget)
 assert.equal(settled.companies[1].cards?.[0].vendor,0)
 assert.equal(settled.trades?.filter(t=>t.vendor===0).length,1)
 cashCheck(listed,settled)
})

test('电脑供货商可按询价定向备货，有合适的公开库存时同行不重复询价',()=>{
 const g=withDemand(), [seller,buyer]=g.companies
 seller.bot=true
 const [ask]=cardInquiries(g,seller)
 const action=supply(1,buyer.id,ask.budget)
 assert.deepEqual(botOrders(g,0).filter(a=>a.kind==='supply'),[action])
 assert.deepEqual(cardInquiries(g,seller,[action]),[])
 assert.deepEqual(cardInquiries(g,seller,[say('sever',buyer.id)]),[])
 const open=next(g,[supply(1,-1,ask.budget)])
 assert.deepEqual(cardInquiries(open,open.companies[0]),[])
 // 现货进入购卡候选，仍须与本轮其他经营行动竞争。
 const plan=hardwarePlans(open,preview(open,1,[]),'market',7,6)
 assert.deepEqual(plan.find(p=>p.action.kind==='buyCard')?.action,buy)
})

test('询价受设备收益、客户身份、周转金、争端和交付期限约束',()=>{
 const g=withDemand(), [seller,buyer]=g.companies
 const ask=()=>cardInquiries(g,seller)
 assert.deepEqual(cardInquiries(g,buyer),[])
 buyer.bot=false
 assert.deepEqual(ask(),[])
 buyer.bot=true
 buyer.cash=18
 assert.deepEqual(ask(),[])
 buyer.cash=140
 g.relations=[{a:0,b:1,until:g.turn+1,status:'conflict'}]
 assert.deepEqual(ask(),[])
 g.relations=[]
 buyer.cards=[0,1].map(()=>({generation:0,use:'training',vendor:0,turn:0}))
 assert.deepEqual(ask(),[])
 buyer.cards=[]
 buyer.models[0].compute=1
 buyer.sales[0].service=0
 assert.deepEqual(ask(),[])
 buyer.leased=[{units:3,end:g.turn+1}]
 assert.match(ask()[0].reason,/租用/)
 buyer.leased=[]
 buyer.sales[0].service=20
 assert.equal(ask()[0].use,'service')
 assert.ok(ask().every(x=>x.buyer!==seller.id))
 const end=lengthOf(g)
 for(const turn of [end-3,end-2,end-1])assert.deepEqual(cardInquiries({...g,turn},seller),[])
 assert.deepEqual(cardInquiries({...g,finish:{victory:'market',winner:0,shared:[0]}},seller),[])
})

test('在售余货可按询价改为定向，买方资金不足或报价超出预算时不会强制成交',()=>{
 const g=withDemand()
 const [ask]=cardInquiries(g,g.companies[0])
 const listed=next(g,[supply(1,-1,ask.budget+5)])
 const seller=listed.companies[0]
 assert.equal(cardInquiries(listed,seller)[0]?.buyer,1)
 const wants=(w:Match)=>hardwarePlans(w,preview(w,1,[]),'market',7,6).some(x=>x.action.kind==='buyCard'&&x.action.vendor===0)
 assert.ok(!wants(listed))
 const quote:Action={kind:'quote',to:1,price:ask.budget}
 assert.equal(preview(listed,0,[quote]).ap,3)
 const reserved=next(listed,[quote])
 assert.equal(reserved.companies[0].stock?.to,1)
 assert.ok(wants(reserved))
 reserved.companies[1].cash=2
 assert.ok(!wants(reserved))
 const orders=botOrders(reserved,1)
 assert.ok(!orders.some(a=>a.kind==='buyCard'&&a.vendor===0))
 const rest=next(reserved,[],orders)
 assert.equal(rest.companies[0].stock?.quantity,1)
 assert.equal(rest.reports[0].hardware,0)
})

test('GPU 备货、定向交易、结算后装机与额外维护费，未改动上轮快照',()=>{
 let g=start()
 const before=JSON.stringify(g)
 const term=cardTerms(g,g.companies[0],'training')
 assert.equal(term.generation,0)
 assert.equal(GPUS[0].name,'Tesla K20')
 hasError(g,1,buy)
 hasError(g,1,supply())
 const q=next(g,[supply(2,1)])
 assert.equal(JSON.stringify(g),before)
 assert.equal(q.reports[0].spend,term.cost*2)
 assert.equal(q.companies[0].stock!.quantity,2)
 cashCheck(g,q)
 hasError(q,2,buy)
 hasError(q,0,buy)
 hasError(q,1,buy,buy)
 hasError(q,1,{...buy,slot:1})
 const snap=JSON.stringify(q)
 const w=next(q,[{kind:'quote',price:16,to:2}],[buy])
 assert.equal(JSON.stringify(q),snap)
 assert.equal(w.reports[0].hardware,18)
 assert.equal(w.companies[0].stock!.to,2)
 assert.equal(w.companies[0].stock!.price,16)
 assert.equal(w.companies[0].stock!.quantity,1)
 assert.equal(w.companies[0].sold,1)
 assert.equal(w.companies[1].cards![0].vendor,0)
 assert.equal(w.reports[1].upkeep,q.reports[1].upkeep)
 assert.equal(owned(w.companies[1]),7+cardPower(q.companies[0].stock!))
 assert.equal(effects(w,w.companies[1]).upkeep,w.reports[1].upkeep+1)
 cashCheck(q,w)
 g=next(w,[],[],[buy])
 assert.equal(g.reports[0].hardware,16)
 assert.equal(g.companies[0].stock,undefined)
 assert.equal(g.companies[0].cardRevenue,34)
 cashCheck(w,g)
})
test('友好共享研究与同价优先购卡，缺货退款，公开冲突不追溯旧订单',()=>{
 let g=start()
 g=next(g,[say('friend',1),{kind:'research',tech:'1.0'}])
 const price=techInfo(g,g.companies[1],TECH['1.0']).cost
 assert.ok(!friendly(g,0,1))
 g=next(g,[supply()],[say('agree',0)])
 assert.ok(friendly(g,0,1))
 assert.ok(techInfo(g,g.companies[1],TECH['1.0']).cost<price)
 const snap=JSON.stringify(g)
 const w=next(g,[say('denounce',1),{kind:'withdraw'}],[buy],[buy])
 assert.equal(JSON.stringify(g),snap)
 assert.ok(estranged(w,1,0))
 assert.equal(w.companies[1].cards!.length,1)
 assert.equal(w.reports[1].bids,18)
 assert.equal(w.reports[2].bids,0)
 assert.equal(w.reports[0].hardware,18)
 assert.ok(w.reports[2].lines.some(x=>x.text.includes('退回 18M')))
 cashCheck(g,w)
 hasError(w,0,supply(1,1))
 hasError(w,0,{kind:'propose',to:1,deal:'research'})
 hasError(w,0,say('denounce',2))
 g=next(w,[say('peace',1)])
 g=next(g,[],[say('agree',0)])
 assert.equal(stance(g,0,1),'neutral')
 assert.ok(!preview(g,0,[supply(1,1)]).error)
})
test('三类合作都能反向续约。满席延长三轮，不重收签约金、奖励或成就，保留原付款方向', () => {
 for (const deal of ['cloud', 'research', 'channel'] as const) {
  const startOffer: Action = { kind: 'propose', deal, to: 1, bonus: 6 }
  const renew: Action = { kind: 'propose', deal, to: 0 }
  const agree: Action = { kind: 'accept', from: 1 }
  const signed = next(next(start(), [startOffer]), [], [{ kind: 'accept', from: 0 }])
  assert.equal(signed.pacts[0].end - signed.turn, 3)
  hasError(signed, 1, renew)
  const g = next(signed)
  g.pacts.push({ from: 0, to: 2, deal: 'cloud', end: g.turn + 3 },
               { from: 1, to: 3, deal: 'channel', end: g.turn + 3 })
  hasError(g, 1, { ...renew, deal: deal === 'cloud' ? 'research' : 'cloud' })
  hasError(g, 1, { ...renew, bonus: 6 })
  hasError(g, 1, renew, say('sever', 0))
  hasError(g, 1, say('sever', 0), renew)
  const p = preview(g, 1, [renew])
  assert.equal(p.error, undefined)
  assert.deepEqual([p.rows[0].ap, p.rows[0].cash], [0, 0])
  const sent: Match = JSON.parse(JSON.stringify(next(g, [], [renew])))
  assert.equal(sent.offers.length, 1)
  assert.equal(sent.offers[0].bonus, undefined)
  hasError(sent, 1, renew)
  const before = structuredClone(sent)
  const renewed = next(sent, [agree])
  assert.deepEqual(sent, before)
  assert.equal(renewed.pacts.length, 3)
  assert.deepEqual(renewed.pacts[0], { ...g.pacts[0], end: renewed.turn + 3 })
  assert.equal(renewed.offers.length, 0)
  const expired = next(sent)
  assert.equal(expired.pacts.length, 2)
  for (const id of [0, 1]) {
   assert.equal(renewed.companies[id].deals, 1)
   assert.equal(renewed.companies[id].civic, expired.companies[id].civic)
   assert.equal(renewed.companies[id].cash, expired.companies[id].cash)
   assert.ok(renewed.reports[id].lines.some(l => l.text.includes('续约')))
  }
  assert.equal(next(next(next(renewed))).pacts.length, 0)
 }
})

test('双向续约只延长一次，破约与赛季截止都不能产生额外协议', () => {
 const ask: Action = { kind: 'propose', deal: 'cloud', to: 1 }
 const reply: Action = { kind: 'accept', from: 0 }
 const g = next(next(next(start(2), [ask]), [], [reply]))
 const last = next(g, [ask], [{ ...ask, to: 0 }])
 const renewed = next(last, [{ ...reply, from: 1 }], [reply])
 assert.equal(renewed.pacts.length, 1)
 assert.equal(renewed.pacts[0].end, g.pacts[0].end + 3)
 assert.equal(renewed.log.filter(l => l.title === '合作续约').length, 1)
 assert.equal(next(last, [say('sever', 1)], [reply]).pacts.length, 0)
 assert.equal(next(g, [ask], [say('sever', 0)]).offers.length, 0)
 const again = next(next(next(renewed), [ask]), [], [reply])
 assert.equal(again.pacts[0].end, g.pacts[0].end + 6)
 assert.equal(again.companies[0].deals, 1)
 g.turn = lengthOf(g) - 2
 g.pacts[0].end = lengthOf(g)
 hasError(g, 0, ask)
})

test('公开友好限制两家，合作协议可撕毁，谴责扣分不叠加，争端按时结束',()=>{
 let g=start(8)
 g=next(g,[say('friend',1),{kind:'propose',deal:'research',to:1}],[say('friend',0)])
 g=next(g,[say('friend',2)],[{kind:'accept',from:0}],[say('friend',0)])
 assert.ok(friendly(g,0,1)&&friendly(g,2,0))
 hasError(g,0,say('friend',3))
 const p=next(g,[say('sever',1)])
 assert.equal(p.pacts.length,0)
 assert.equal(dispute(p,1,0),'撕毁协议')
 assert.equal(p.companies[0].rep,g.companies[0].rep-4)
 const r=next(p,[say('sever',2)])
 const w=next(r,[],[say('denounce',0)],[say('denounce',0)])
 assert.ok(estranged(w,0,1)&&estranged(w,2,0))
 assert.equal(w.companies[0].rep,r.companies[0].rep-2)
 assert.equal(w.companies[1].rep,r.companies[1].rep)
 hasError(w,1,say('agree',0))
 hasError(w,3,say('peace',2))
 let after=w
 for(let t=0;t<4;t++){
  assert.ok(estranged(after,0,1))
  after=next(after)
 }
 assert.equal(stance(after,0,1),'neutral')
 const b=next(after,[],[],[],[say('denounce',0)])
 assert.equal(b.companies[3].rep,after.companies[3].rep-3)
 assert.equal(b.companies[0].rep,after.companies[0].rep)
 assert.ok(relation(b,0,3)?.condemned)
})

test('外部采购依照预算购买，库存自用不刷商业分，退货只回收未成交部分',()=>{
 const g=start()
 const deal=buyersMarket(g,1)
 const prepared:Action={kind:'supply',use:deal.use,quantity:3,to:-1,price:deal.budget}
 const q=next(g,[prepared])
 const w=next(q,[buy,{kind:'withdraw'}])
 const qty=Math.min(2,deal.quantity)
 assert.equal(w.companies[0].sold,qty)
 assert.equal(w.companies[0].cards!.length,1)
 assert.equal(w.companies[0].stock,undefined)
 assert.equal(w.reports[0].hardware,qty*deal.budget+(2-qty)*recycle(q.companies[0].stock!))
 cashCheck(q,w)
 assert.equal(finishedStage(w.companies[0],'market'),false)
 assert.equal(finishedStage({...w.companies[0],sold:10},'market'),true)
 assert.equal(canSell({...w.companies[1],cluster:2}),true)
 assert.equal(canSell({...w.companies[1],techs:['3.0','3.1']}),true)
})
test('真实降价并争得客户后，同行才获得可追溯的谴责理由',()=>{
 let g=start()
 const launch=(id:number,price:number):Action=>({kind:'launch',design:{...template(g,g.companies[id],1),price}})
 g=next(g,[launch(0,15)],[launch(1,9)])
 assert.equal(dispute(g,1,0),'')
 g=next(g,[{kind:'price',sector:1,value:3}])
 assert.ok(dispute(g,1,0).includes('降价'))
 const p=next(g,[],[say('denounce',0)])
 assert.equal(p.companies[0].rep,g.companies[0].rep-2)
 assert.equal(p.companies[1].rep,g.companies[1].rep)
})
test('显卡、外交的非法价格、对象、重复动作和协议冲突均被拒绝',()=>{
 const g=start()
 hasError(g,0,supply(4))
 hasError(g,0,supply(1,0))
 hasError(g,0,supply(1,-1,-1))
 hasError(g,0,supply(1,5))
 hasError(g,0,supply(1,1,500))
 hasError(g,0,say('friend',0))
 hasError(g,0,say('sever',1))
 hasError(g,0,say('denounce',1),{kind:'propose',to:1,deal:'research'})
 hasError(g,0,supply(1,1),say('denounce',1))
 hasError(g,0,{kind:'buyCard',vendor:-5,slot:0})
 hasError(g,0,{kind:'withdraw'})
 const r=next(g,[supply()])
 hasError(r,0,supply())
 hasError(r,0,{kind:'quote',to:2,price:19},{kind:'withdraw'})
})

test('购卡付款和装机只认实际提交人，末轮不受理无法生效的新订单与邀约',()=>{
 const q=next(start(),[supply(1,1)])
 const purchase={...buy,buyer:2} as Action
 const w=next(q,[],[purchase])
 assert.equal(w.companies[1].cards?.length,1)
 assert.equal(w.companies[2].cards,undefined)
 assert.equal(w.trades?.at(-1)?.buyer,1)
 cashCheck(q,w)
 const atEnd={...q,turn:lengthOf(q)-1}
 hasError(atEnd,1,buy)
 hasError(atEnd,0,{kind:'quote',price:12,to:-1})
 hasError(atEnd,1,say('friend',3))
 hasError(atEnd,2,{kind:'propose',to:1,deal:'cloud'})
 assert.ok(!preview(atEnd,0,[{kind:'withdraw'}]).error)
 hasError({...w,turn:lengthOf(w)-1},0,supply())
})
