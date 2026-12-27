import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FACTIONS, STANDARD } from '../src/game/catalog'
import { newMatch, resolve } from '../src/game/engine'
import { effects, forecast, serviceRate, template } from '../src/game/economy'
import { firstTurnOf } from '../src/game/history'
import { preview, tenderScore } from '../src/game/plan'
import { retainedShare } from '../src/game/products'
import {
  ASCEND_YEAR, GPU_RESEARCH, LINK_POWER, cardChange, cardInquiries, cardName, cardTerms,
  currentGen, hardwarePlans, installed, owned, canDesignAtlas,
} from '../src/game/gpu'
import type { Action, Match, InstalledCard } from '../src/game/types'

function setup(year=2020) {
  const start=newMatch({...STANDARD,seats:2,speed:2,seed:'ATLAS'},
    [12,13].map(faction=>({faction,bot:false,name:FACTIONS[faction].name})))
  const g=resolve(start,start.companies.map(c=>[{kind:'launch',design:template(start,c,3,1,0,'private')}]))
  g.turn=firstTurnOf(g,year)
  g.env.hardware=1
  for(const c of g.companies){
    c.cluster=1
    c.cash=300
    c.models[0].certified=true
  }
  return g
}
const chip:Action={kind:'pivot',index:0}
const pangu:Action={kind:'pivot',index:1}
const batch={kind:'supply',brand:'ascend',use:'training',price:26,to:1,quantity:1} as const
const buy:Action={kind:'buyCard',vendor:0,slot:0}
const copy=(g:Match):Match=>JSON.parse(JSON.stringify(g))

test('品牌、上市年份、生产资格与定型均由行动校验，华为经销旧货后可转型',()=>{
  const g=setup(ASCEND_YEAR-1)
  assert.ok(preview(g,0,[chip,batch]).error)
  g.turn=firstTurnOf(g,ASCEND_YEAR)
  assert.ok(preview(g,0,[pangu,batch]).error)
  const [h,b]=g.companies
  h.cluster=b.cluster=2
  assert.ok(preview(g,0,[batch]).error)
  assert.ok(preview(g,0,[chip,{...batch,brand:'fake'} as unknown as Action]).error)
  const resale={...batch,to:0}
  assert.ok(preview(g,1,[{...resale,design:'industry'}]).error)
  assert.ok(preview(g,1,[{...resale,develop:true}]).error)
  assert.ok(preview(g,1,[{...resale,design:'wrong'} as unknown as Action]).error)
  const old={...batch,brand:undefined}
  const w=resolve(g,[[old,chip],[resale]])
  assert.match(cardName(w.companies[0].stock!),/NVIDIA/)
  assert.match(cardName(w.companies[1].stock!),/昇腾 Atlas 2019/)
  assert.equal(w.companies[1].stock?.design,undefined)
  assert.equal(w.companies[0].gpuDesign,undefined)
  assert.equal(w.companies[1].gpuDesign,undefined)
  const v=resolve(copy(w),[[],[buy]])
  assert.ok(canDesignAtlas(v,v.companies[0]))
  assert.equal(v.companies[1].cards?.[0].brand,undefined)
})

test('同轮转型与首批互联只扣一次研发费，下一轮装机，跨用途自动沿用，切换代际不改旧卡',()=>{
  const g=setup()
  const order={...batch,design:'link'} as const
  const before=JSON.stringify(g)
  const plan=preview(g,0,[chip,order])
  assert.ifError(plan.error)
  assert.equal(plan.ap,1)
  assert.equal(preview(g,0,[chip]).me.gpuDesign,undefined)
  const w=resolve(g,[[chip,order],[]])
  assert.equal(JSON.stringify(g),before)
  const lot=w.companies[0].stock!
  assert.deepEqual(lot,plan.production)
  assert.equal(lot.design,'link')
  assert.equal(w.reports[0].spend,lot.cost+GPU_RESEARCH)
  const v=resolve(copy(w),[[],[buy]])
  assert.equal(v.trades?.at(-1)?.design,'link')
  assert.equal(v.companies[1].cards?.[0].brand,'ascend')
  assert.ok(preview(v,0,[{...batch,design:'industry'}]).error)
  const second=resolve(v,[[{...batch,use:'service'}],[]])
  assert.equal(second.companies[0].stock?.design,'link')
  assert.equal(second.reports[0].spend,second.companies[0].stock!.cost)
  const pair=resolve(second,[[],[{kind:'buyCard',vendor:0,slot:1}]])
  const buyer=pair.companies[1]
  assert.equal(installed(buyer),6+3+LINK_POWER)
  assert.equal(cardChange(buyer,{use:'training',generation:3},0).power,-LINK_POWER)
  assert.equal(cardChange(buyer,{...batch,generation:3},0).link,0)
  assert.ok(canDesignAtlas(pair,pair.companies[0]))
  const next=resolve(pair,[[{...batch,design:'industry'}],[]])
  assert.equal(next.companies[0].stock?.design,'industry')
  assert.equal(installed(next.companies[1]),installed(buyer))
  assert.equal(next.companies[1].cards?.[0].design,'link')
})

test('行业适配只优惠工业和办公私有部署的单位服务成本，多批不叠加，匹配影响询价',()=>{
  const g=setup(),[h,c]=g.companies
  h.pivot=0
  c.bot=true
  c.sales[0].service=18
  const regular=cardInquiries(g,h)[0]
  const adapted=cardInquiries(g,h,[],undefined,{brand:'ascend',design:'industry'})[0]
  assert.ok(adapted.budget>regular.budget)
  const listed=resolve(g,[[{...batch,use:'service',design:'industry',price:adapted.budget}],[]])
  assert.ok(hardwarePlans(listed,preview(listed,1,[]),'market',7,0).some(x=>x.action.kind==='buyCard'&&x.action.vendor===0))
  const settled=resolve(listed,[[],[buy]])
  const buyer=settled.companies[1],card=buyer.cards![0]
  const standard={...card,design:undefined}
  const basic=effects(settled,{...buyer,cards:[standard]})
  const active=effects(settled,buyer)
  const double=effects(settled,{...buyer,cards:[card,card]})
  assert.equal(double.industrySaving,active.industrySaving)
  for(const sector of [0,1,2,3,4])for(const license of ['api','private','open'] as const){
    const m={...buyer.models[0],sector,license}
    const eligible=license==='private'&&(sector===0||sector===3)
    assert.equal(serviceRate(m,active),serviceRate(m,basic)*(eligible?0.8:1))
  }
})

test('电脑换卡考虑两张卡的互联收益，也能识别刚好补齐训练缺口的增强版',()=>{
  const g=setup(),[h,c]=g.companies
  h.pivot=0
  c.bot=true
  c.sales[0].service=0
  g.env.inference[c.id]=0
  const base:InstalledCard={generation:currentGen(g),use:'training',vendor:0,turn:g.turn-1}
  c.cards=[base,{...base,brand:'ascend'}]
  c.models[0].compute=owned(c)+1
  const listing={...batch,design:'link'} as const
  assert.equal(cardInquiries(g,h).length,0)
  assert.equal(cardInquiries(g,h,[],undefined,listing)[0].match,'link')
  const check=(slot:number)=>assert.ok(hardwarePlans(g,preview(g,1,[]),'market',7,0)
    .some(x=>x.action.kind==='buyCard'&&x.action.vendor===0&&x.action.slot===slot))
  h.stock={...listing,generation:currentGen(g),cost:16,turn:g.turn-1}
  check(0)
  h.stock={...batch,brand:undefined,...cardTerms(g,h,'training'),enhanced:true,turn:g.turn-1}
  check(0)
})

const bid={kind:'tender',id:0,discount:10} as const
function office(g:Match){
  return Object.assign(g.env.tenders[0],{client:'海港电信',sector:3,threshold:1,reward:30})
}
function benchmark(){
  const g=setup(2012)
  office(g)
  const won=resolve(g,[[pangu,bid],[]])
  assert.equal(won.companies[0].models[0].benchmark,'海港电信')
  assert.equal(won.log.filter(x=>x.title==='盘古行业标杆').length,1)
  assert.ok(preview(won,0,[bid]).error)
  const ready=resolve(copy(won),[[],[]])
  office(ready).client='初阳商社'
  return ready
}
test('盘古认证私有部署中标建标杆，带案例按高一档计分，实际合同款不变，落标也放弃本轮额外续约',()=>{
  const g=benchmark(),[h,c]=g.companies
  const m=h.models[0],t=g.env.tenders[0]
  const cited={...bid,showcase:true} as const
  assert.equal(tenderScore(g,h,t,10,true).value,tenderScore(g,h,t,20).value)
  assert.equal(tenderScore(g,h,t,10,true).reward,27)
  assert.ok(preview(g,0,[{...cited,discount:30}]).error)
  assert.ok(preview(g,1,[cited]).error)
  const use=preview(g,0,[cited])
  assert.ifError(use.error)
  assert.equal(use.ap,preview(g,0,[bid]).ap)
  const kept=retainedShare(g,h,m)
  assert.ok(kept>retainedShare(g,use.me,use.me.models[0]))
  assert.equal(m.caseBidTurn,undefined)
  const won=resolve(g,[[cited],[]])
  assert.equal(won.reports[0].orders,27)
  assert.equal(won.companies[0].models[0].benchmark,'海港电信')
  c.models[0].quality=115
  const lost=resolve(g,[[cited],[bid]])
  assert.equal(lost.reports[0].orders,0)
  assert.equal(lost.companies[0].sales[0].share,forecast(g,use.me).sales[0].share)
  assert.ok(lost.companies[0].sales[0].share<forecast(g,h).sales[0].share)
  const later=lost.companies[0]
  assert.ok(Math.abs(retainedShare(lost,later,later.models[0])-later.sales[0].share*0.004)<1e-8)
})

test('普通供货与未认证模型不建标杆，同领域私有换代保留案例，复审生效，开放权重后失效',()=>{
  const g=setup(2012)
  office(g)
  assert.equal(resolve(g,[[chip,bid],[]]).companies[0].models[0].benchmark,undefined)
  g.companies[0].models[0].certified=false
  assert.equal(resolve(g,[[pangu,bid],[]]).companies[0].models[0].benchmark,undefined)
  const w=benchmark(),h=w.companies[0]
  const launch:Action={kind:'launch',design:template(w,h,3,1,0,'private')}
  const fresh=preview(w,0,[launch])
  assert.ifError(fresh.error)
  assert.equal(fresh.me.models[0].benchmark,'海港电信')
  assert.ok(preview(w,0,[launch,{...bid,showcase:true}]).error)
  const renewed=preview(w,0,[launch,{kind:'audit',sector:3},{...bid,showcase:true}])
  assert.ifError(renewed.error)
  const open=preview(w,0,[{kind:'release',sector:3}])
  assert.ifError(open.error)
  assert.equal(open.me.models[0].benchmark,undefined)
})
