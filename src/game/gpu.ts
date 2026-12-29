import type {Action, AscendDesign, Card, CardBuild, CardOffer, CardUse, Company, Match, Plan} from './types'
import {yearOf, firstTurnOf, lengthOf} from './history'
import {FACTIONS} from './catalog'
import {clamp, maxBy, pick, rng, round, shuffled, sum} from './math'
import {estranged,friendly,hostileOrder} from './relations'
import {industryModel} from './traits'

// 每代在对应年份进入供货池，成交的旧款保留原有算力。
export const GPUS:{name:string;year:number;power:number;price:number;source?:string}[]=[
 {name:'Tesla K20',year:2012,power:3,price:17,source:'https://nvidianews.nvidia.com/news/nvidia-unveils-world-s-fastest-most-efficient-accelerators-powers-world-s-no-1-supercomputer'},
 {name:'Tesla P100',year:2016,power:4,price:20,source:'https://nvidianews.nvidia.com/news/nvidia-delivers-massive-performance-leap-for-deep-learning-hpc-applications-with-nvidia-tesla-p100-accelerators-6622437'},
 {name:'Tesla V100',year:2017,power:5,price:22,source:'https://nvidianews.nvidia.com/news/nvidia-launches-revolutionary-volta-gpu-platform-fueling-next-era-of-ai-and-high-performance-computing'},
 {name:'A100',year:2020,power:6,price:25,source:'https://nvidianews.nvidia.com/news/nvidias-new-ampere-data-center-gpu-in-full-production'},
 {name:'H100',year:2022,power:7,price:28,source:'https://nvidianews.nvidia.com/news/nvidia-announces-hopper-architecture-the-next-generation-of-accelerated-computing'},
 {name:'Blackwell',year:2024,power:8,price:31,source:'https://nvidianews.nvidia.com/news/nvidia-blackwell-platform-arrives-to-power-a-new-era-of-computing'},
 {name:'Rubin',year:2026,power:9,price:34,source:'https://nvidianews.nvidia.com/news/nvidia-expands-commitments-with-supply-chain-partners-to-support-ai-infrastructure-buildout'},
 {name:'R200 Ultra',year:2029,power:10,price:37},
 {name:'T400 Ultra',year:2032,power:11,price:40}
]
export const APPLICATIONS:Record<CardUse,string>={training:'训练',service:'推理'}
export const SLOTS=2, CARD_TARGET=10
export const GPU_RESEARCH=8, GPU_PREMIUM=4
export const FOUNDRY_SAVING=10, DATA_POWER=8, DATA_SAVING=25
export const GPU_GAIN={training:1,service:4}
export const ASCEND_YEAR=2019, LINK_POWER=2, INDUSTRY_SAVING=20
export const ASCEND_FOCUS={link:'集群互联',industry:'行业适配'}
export const metCardTarget=(c:Company)=>(c.sold??0)>=CARD_TARGET
export const generation=(year:number)=>GPUS.findLastIndex(x=>x.year<=year)
export const currentGen=(g:Match)=>generation(yearOf(g))
// 共用行业换代档位、行情和折旧。Atlas 按游戏年份区分批次，不虚构厂商型号。
export const ASCEND=GPUS.map(x=>{
 const year=Math.max(ASCEND_YEAR,x.year)
 return {...x,year,name:'昇腾 Atlas '+year,source:year===ASCEND_YEAR?'https://www.huawei.com/cn/news/2019/4/huawei-atlas-intelligent-computing-launch':undefined}
})
export const chip=(x:Card)=>(x.brand==='ascend'?ASCEND:GPUS)[x.generation]
export const cardName=(x:Card)=>(x.brand==='ascend'?'':'NVIDIA ')+chip(x).name+' · '+APPLICATIONS[x.use]+(x.enhanced?'增强':'')+(x.design?' · '+ASCEND_FOCUS[x.design]:'')
export const cardPower=(x:Card)=>x.use==='training'? chip(x).power+(x.enhanced?GPU_GAIN.training:0):Math.max(1,Math.floor(chip(x).power*0.5))
export const cardSaving=(x:Card)=>x.use==='service'?10+x.generation*2+(x.enhanced?GPU_GAIN.service:0):0
export const cardSummary=(x:Card)=>'常驻算力 +'+cardPower(x)+(cardSaving(x)?' · 服务成本 −'+cardSaving(x)+'%':'')
export const linkPower=(cards:Card[])=>cards.length===SLOTS&&cards.every(x=>x.brand==='ascend')&&cards.some(x=>x.design==='link')?LINK_POWER:0
export const hasIndustry=(cards:Card[])=>cards.some(x=>x.design==='industry')
export const DGX_POWER=2
export const dgxPower=(cards:Card[])=>cards.length===SLOTS&&cards.every(x=>x.brand!=='ascend')&&cards.some(x=>x.dgx&&x.enhanced)?DGX_POWER:0
export function dgxPreview(c: Company, delta: number) {
 if (delta > 0) return '组成 DGX 双卡组合，常驻算力 +' + delta
 if (delta < 0) return '失去 DGX 双卡组合，常驻算力 −' + Math.abs(delta)
 return dgxPower(c.cards ?? []) ? '保留 DGX 双卡组合，常驻算力仍加 ' + DGX_POWER + ' 点' : ''
}
const totalPower=(cards:Card[])=>sum(cards.map(cardPower))+linkPower(cards)+dgxPower(cards)
export const installed=(c:Company)=>totalPower(c.cards||[])
export const dataPower=(c:Company)=>c.capacityInvestment==='dataCenter'?DATA_POWER:0
export const owned=(c:Company)=>7+c.cluster*4+installed(c)+dataPower(c)+(FACTIONS[c.faction].perk.extraGpu||0)
export const cardUpkeep=(c:Company)=>c.cards?.length||0
export const cardBonus=(c:Company)=>sum((c.cards||[]).map(cardSaving))/100
export const factory=(c:Company)=>c.faction===3
export const dealer=(c:Company)=>c.cluster>=2||c.techs.filter(id=>id.startsWith('3.')).length>=2
export const ascendFactory=(g:Match,c:Company)=>c.faction===12&&c.pivot===0&&yearOf(g)>=ASCEND_YEAR
export const canSell=(c:Company,g?:Match)=>factory(c)||dealer(c)||(!!g&&ascendFactory(g,c))
export const canSupplyAtlas=(g:Match,c:Company)=>c.faction===12?ascendFactory(g,c):!factory(c)&&dealer(c)&&yearOf(g)>=ASCEND_YEAR
export const preferredBrand=(g:Match,c:Company)=>ascendFactory(g,c)?'ascend':'nvidia'
export const canDesignAtlas=(g:Match,c:Company)=>ascendFactory(g,c)&&!g.finish&&g.turn+1<lengthOf(g)&&!c.stock&&c.gpuDesign?.generation!==currentGen(g)
export const cardUses:CardUse[]=['training','service']
export const vendors=(g:Match)=>g.companies.filter(c=>c.stock)
export const sellerName=(g:Match,id:number)=>id===-1?'外部经销商':g.companies[id].name

// 首批备货时定型。换代前一轮优先让玩家研发新品。快速局仅售一轮的型号仍能在当轮定型。
export function researchGeneration(g:Match,c:Company) {
 if(!factory(c)||c.stock||g.finish||g.turn<0||g.turn+1>=lengthOf(g))return
 const gen=currentGen(g)
 const locked=c.gpuDesign?.generation===gen
 const next=generation(yearOf({config:g.config,turn:g.turn+1}))
 if(next>gen&&(locked||g.turn>firstTurnOf(g,GPUS[gen].year)))return next
 if(!locked)return gen
}

// 研发费只随首单支付，不计入每批生产成本或库存回收价。
export function cardTerms(g:Match,c:Company,use:CardUse,develop=false,build:CardBuild={}):Card & {cost:number;reference:number;limit:number}{
 const research=develop?researchGeneration(g,c):undefined
 const k=research??currentGen(g)
 const enhanced=research!==undefined||(factory(c)&&c.gpuDesign?.generation===k&&c.gpuDesign.focus===use)
 const atlas=build.brand==='ascend'
 const direct=atlas&&ascendFactory(g,c)
 const focus=direct?(c.gpuDesign?.generation===k?c.gpuDesign.focus:build.design):undefined
 const reference=Math.round((GPUS[k].price+(use==='service'?1:0))*clamp(g.env.hardware,0.75,1.45))
 const base=FACTIONS[c.faction].perk
 const saving=c.capacityInvestment==='foundry'?FOUNDRY_SAVING:0
 const cost=Math.max(5,Math.round(reference*(factory(c)?0.56:direct?0.62:(base.build||base.extraGpu)?0.69:0.77))-saving)
 return {generation:k,use,reference:reference+(enhanced?GPU_PREMIUM:0),cost,limit:factory(c)?3:2,
  ...(atlas?{brand:'ascend' as const}:{}),
  ...(focus==='link'||focus==='industry'?{design:focus}:{}),
  ...(enhanced?{enhanced:true as const}:{}),
  ...(enhanced&&c.pivot===0?{dgx:true as const}:{})}
}
export const specs=({generation,use,enhanced,brand,design,dgx}:Card):Card=>({generation,use,...(dgx?{dgx}:{}),
 ...(brand?{brand}:{}),...(design?{design}:{}),...(enhanced?{enhanced}:{})})
export const bounds=(stock:Pick<CardOffer,'cost'|'generation'>)=>({
 min:Math.max(4,Math.ceil(stock.cost*0.76)),
 max:Math.max(Math.ceil(stock.cost*1.45),Math.round(GPUS[stock.generation].price*1.58))
})
// 不论英伟达是否入局均提供高价、有限的外部渠道，避免被迫与唯一供应商交易。
export function outside(g:Match):CardOffer{
 const gen=currentGen(g), use:CardUse=g.turn%3===2?'service':'training'
 const price=Math.round(GPUS[gen].price*1.34*clamp(g.env.hardware,0.8,1.35))
 return {generation:gen,use,cost:price,price,quantity:Math.ceil(g.config.seats/4),to:-1,turn:g.turn}
}
export function listing(g:Match,vendor:number){
 return vendor===-1?outside(g):g.companies[vendor]?.stock
}
export function buyersMarket(g:Match,turn=g.turn) {
 const r=rng(g.config.seed+'/hardware/'+turn)
 const client=pick(['大学计算中心','城市交通研究所','数字影棚','云服务商','机器人实验室','独立游戏团队'],r)
 const use:CardUse=pick(cardUses,r)
 const year = yearOf({ config: g.config, turn })
 const gen=generation(year)
 const quantity=1+Math.floor(r()*(g.config.seats>=5?3:2))
 const budget=Math.round(GPUS[gen].price*(0.91+r()*0.32))
 return {client,use,quantity,budget,generation:gen}
}
export function budgetFor(d:ReturnType<typeof buyersMarket>,stock:Card){
 const budget=Math.round(d.budget*(d.use===stock.use?1:0.8)*Math.max(0.48,1-0.14*(d.generation-stock.generation)))
 return budget+(stock.enhanced&&d.use===stock.use?GPU_PREMIUM:0)
}
export function cardReason(g:Match,buyer:number,vendor:number){
 if(!Number.isInteger(vendor)||vendor< -1||vendor>=g.companies.length)return '供货方无效'
 const offer=listing(g,vendor)
 if(!offer)return '没有在售库存'
 if(vendor===buyer)return offer.to<0?'':'已留给指定客户'
 if(vendor>=0&&estranged(g,buyer,vendor))return '争端期间暂停显卡交易'
 if(offer.to>=0&&offer.to!==buyer)return '已留给其他客户'
 return ''
}
export function quoteReason(g:Match,c:Company,params:Pick<CardOffer,'generation'|'cost'>,price:number,to:number) {
 if(!Number.isInteger(to)||to< -1||to===c.id||to>=g.companies.length)return '请选择有效客户'
 if(to>=0&&estranged(g,c.id,to))return '争端期间无法定向供货'
 const limit=bounds(params)
 if(!Number.isInteger(price)||price<limit.min||price>limit.max)return '报价须在 '+limit.min+' 至 '+limit.max+'M 之间'
 return ''
}
export const supplyTarget=(g:Match,id:number)=>id<0?'公开出售':'仅向 '+g.companies[id].name+' 供货'
// 先结算同行，再看外部客户下单前是否已达成供应商成就。跨过门槛的订单不拆分。
export const NVIDIA_ORDER_SCORE=1.5
export function scoreCards(seller:Company,quantity:number,peer:boolean){
 if(peer)return round(quantity*4.5)
 if(factory(seller)&&metCardTarget(seller))return NVIDIA_ORDER_SCORE
 return round(quantity*3.3)
}
export function cardScoreRule(seller:Company){
 const peer = `每向同行售出 1 批显卡，你获得 ${scoreCards(seller,1,true)} 点商业分。`
 if(!factory(seller))return peer+`卖给外部客户时，每批获得 ${scoreCards(seller,1,false)} 点。`
 return peer+`外部订单按成交前的累计销量计分。未满 ${CARD_TARGET} 批时，每批得 3.3 点。满 ${CARD_TARGET} 批后，每笔订单得 ${NVIDIA_ORDER_SCORE} 点，不再按批计分。`
}
export const nextDgxGeneration=(c:Company)=>c.dgxRestock?c.dgxRestock.generation+2:0
export const recycle=(o:CardOffer)=>Math.floor(o.cost*0.55)

// 比较整组机位。换掉一批卡可能拆散互联，或使保留的另一批卡生效。
export function cardChange(c:Company,card:Card,slot:number){
 const before:Card[]=c.cards||[],after=before.slice()
 after[slot]=card
 const power=totalPower(after)-totalPower(before)
 const saving=cardSaving(card)-(before[slot]?cardSaving(before[slot]):0)
 const industry=(Number(hasIndustry(after))-Number(hasIndustry(before)))*INDUSTRY_SAVING
 return {power,saving,industry,link:linkPower(after)-linkPower(before),dgx:dgxPower(after)-dgxPower(before)}
}
function installation(c:Company) {
 const cards=c.cards||[]
 const weight=c.models.length>=3?0.22:0.12
 const fit=c.models.some(industryModel)
 function change(x:Card,slot:number){
  const delta=cardChange(c,x,slot)
  const upgrade=delta.power+delta.saving*weight+(fit?delta.industry*0.1:0)
  return {slot,...delta,upgrade}
 }
 const old=cards.length===SLOTS?maxBy(cards,x=>-cardPower(x)-cardSaving(x)*weight):undefined
 const best=(x:Card)=>cards.length<SLOTS?change(x,cards.length):maxBy(cards.map((_,i)=>change(x,i)),y=>y.upgrade)!
 return {old,best}
}

// 只读已结算的公开局面。询价不是订单，采购时还要重新比较设备、资金和当轮其他计划。
const BUYER_RESERVE=15
function cardNeed(g:Match,c:Company,offer:Card|Record<CardUse,Card>) {
 if(!c.bot||!c.models.length)return
 const {old,best}=installation(c)
 const free=owned(c)-g.env.inference[c.id]
 const gap=Math.max(...c.models.map(m=>m.compute))-free
 const service=sum(c.sales.map(s=>s.service))
 const training=gap>0||c.leased.length>0
 const fit=c.models.some(industryModel)&&!hasIndustry(c.cards||[])
 const inference=service>=10||g.env.inference[c.id]>=4||
   (fit&&('use' in offer?offer:offer.service).design==='industry')
 // 报需求时优先解决最紧迫的问题。有现货时，只要该用途仍有价值就可以采购。
 const use='use' in offer?offer.use:(inference&&(!training||service>=Math.max(14,gap*2))?'service'
   :training?'training':old?.use)
 if(!use)return
 const card='use' in offer?offer:offer[use]
 const needed=use==='training'?training:inference
 if(!needed&&!(old&&card.generation-old.generation>=2&&old.use===use))return
 const delta=best(card)
 if(delta.upgrade<1.1&&!(delta.upgrade>0&&gap>0&&delta.power>=gap))return
 const adapted=delta.industry>0&&fit
 const reason=!needed?'替换旧卡':use==='service'?'降低服务成本'
   :c.leased.length?'减少算力租用':'扩充训练算力'
 // 预算随卡型和已有现金变化，保留日常周转金。换代后仍按实际供货代际估价。
 const value=chip(card).price+(use==='service'?1:0)+(card.enhanced||adapted||delta.link>0?GPU_PREMIUM:0)
 const budget=clamp(Math.floor(c.cash)-BUYER_RESERVE,0,value)
 const match:AscendDesign|undefined=adapted?'industry':delta.link>0?'link':undefined
 return {buyer:c.id,use,reason:adapted?'适配私有部署':delta.link>0?'组成昇腾集群':reason,budget,match}
}

export function cardInquiries(g:Match,vendor:Company,orders:Action[]=[],develop?:CardUse,build:CardBuild={brand:preferredBrand(g,vendor)}) {
 const old=vendor.stock
 // 本轮备货或调价，下轮采购，随后装机。电脑在只剩两轮时已停止常规购卡。
 if(g.finish||g.turn<0||lengthOf(g)-g.turn<4||(!old&&!canSell(vendor,g)))return []
 if(orders.some(a=>a.kind==='supply'||a.kind==='quote'||a.kind==='withdraw'))return []
 const options=old??{
  training:cardTerms(g,vendor,'training',develop==='training',build),
  service:cardTerms(g,vendor,'service',develop==='service',build),
 }
 const offers=vendors(g)
 return g.companies.flatMap(buyer=>{
  if(buyer.id===vendor.id||estranged(g,buyer.id,vendor.id)||orders.some(a=>hostileOrder(a,buyer.id)))return []
  const need=cardNeed(g,buyer,options)
  if(!need)return []
  // 还要经营一轮才能采购，询价最多动用周转金之外的一半。现货采购仍按下单时的实际余额判断。
  const budget=Math.min(need.budget,Math.floor((buyer.cash-BUYER_RESERVE)/2))
  const terms='use' in options?options:options[need.use]
  if(budget<terms.cost||quoteReason(g,vendor,terms,budget,buyer.id))return []
  // 已有合适的现货可以直接下单，不再让卖方重复备货。
  if(offers.some(v=>{
   const lot=v.stock!
   if(lot.generation<terms.generation||lot.use!==need.use||lot.price>need.budget||cardReason(g,buyer.id,v.id))return false
   const {best}=installation(buyer)
   return best(lot).upgrade>=best(terms).upgrade
  }))return []
  return [{...need,budget}]
 }).sort((a,b)=>b.budget-a.budget)
}

// 先满足按旧报价下的订单，再分配外部采购，最后才改价、退货和发布新货。
// 购卡款在计划预演时冻结。未成交全额解冻，成交后新卡下一轮才可投入生产。
export function clearCards(g:Match,old:Match,plans:Plan[]){
 const random=rng(g.config.seed+'/card-order/'+g.turn)
 const rows=shuffled(plans.flatMap(p=>p.rows.flatMap(({action:a})=>a.kind==='buyCard'?[{buyer:p.me.id,vendor:a.vendor,slot:a.slot}]:[])),random)
 const sellers=[...vendors(old).map(c=>c.id),-1]
 const inventory=new Map(sellers.map(i=>[i,{...listing(old,i)!}]))
 const trades=old.trades?.slice()||[]
 const arrivals:(()=>void)[]=[]
 const report=(who:number,text:string,kind:'info'|'good'|'warn'='good')=>g.reports[who].lines.push({kind,text})
 function fill(vendor:number,buyer:number,qty:number,customer?:string){
  const lot=inventory.get(vendor)!
  lot.quantity-=qty
  const name=cardName(lot)
  const target=customer||g.companies[buyer].name
  const own=buyer===vendor
  if(vendor>=0&&factory(g.companies[vendor]))
   lot.soldFromLot=own||lot.soldFromLot==='self'?'self':(lot.soldFromLot??0)+qty
  const price=own?0:lot.price
  const cash=price*qty
  if(vendor>=0&&!own){
   const c=g.companies[vendor]
   const gain=scoreCards(c,qty,buyer>=0)
   c.cash=round(c.cash+cash)
   c.sold=(c.sold||0)+qty
   c.cardRevenue=(c.cardRevenue||0)+cash
   c.market=round(c.market+gain)
   g.reports[vendor].hardware+=cash
   report(vendor,'你向 '+target+' 售出 '+qty+' 批 '+name+'，收入 +'+cash+'M，商业 +'+gain+'。')
  }
  if(!own){
   trades.push({vendor,buyer,turn:g.turn,price,quantity:qty,...specs(lot),...(customer?{customer}:{})})
   const delivery = vendor >= 0 && factory(g.companies[vendor]) && buyer >= 0 && lot.to === buyer &&
     lot.generation >= 5 && lot.generation === currentGen(old)
   if(vendor>=0)g.log.push({turn:g.turn,title:delivery ? '超级算力集群交付' : '显卡交易',text:sellerName(g,vendor)+' → '+target+' · '+name+' × '+qty+'，每批 '+price+'M。',who:vendor})
  }
 }
 for(const [vendor,lot] of inventory){
  const priority = (id: number) =>
    id === vendor
      ? 0
      : old.pacts.some((p) => p.deal === 'cloud' && p.bonus && p.from === id && p.to === vendor)
        ? 3
        : vendor >= 0 && friendly(old, id, vendor)
          ? 2
          : 1
  const requests=rows.filter(o=>o.vendor===vendor).sort((a,b)=>priority(b.buyer)-priority(a.buyer))
  for(const {buyer,slot} of requests){
   const c=g.companies[buyer]
   const due=vendor===buyer?0:lot.price
   if(!lot.quantity){
    c.cash=round(c.cash+due)
    c.science+=2
    report(buyer,sellerName(g,vendor)+' 的 '+cardName(lot)+' 已售罄。'+(due?'已退回 '+due+'M。':'')+'你获得 2 点科研。','warn')
    continue
   }
   fill(vendor,buyer,1)
   g.reports[buyer].bids+=due
   const replaced=c.cards?.[slot]
   report(buyer,(vendor===buyer?'从库存中调取':('从 '+sellerName(g,vendor)+' 购入'))+' '+cardName(lot)+(replaced?'，替换原有的 '+cardName(replaced):'')+'。下轮起 '+cardSummary(lot)+'。')
   arrivals.push(()=>{
    const cards=c.cards?.slice()||[]
    cards[slot]={vendor,...specs(lot),turn:g.turn}
    c.cards=cards
   })
  }
 }
 const client=buyersMarket(old)
 let remaining=client.quantity
 // 外部客户只买公开库存。先比相对预算的优惠额，报价相同按种子打破平局。
 const options=shuffled([...inventory],random).filter(([i,x])=>i>=0&&x.to===-1&&x.quantity&&x.price<=budgetFor(client,x))
 const surplus=(x:CardOffer)=>budgetFor(client,x)-x.price
 for(const [i,x] of options.sort((a,b)=>surplus(b[1])-surplus(a[1]))){
  if(!remaining) break
  const amount=Math.min(remaining,x.quantity)
  fill(i,-1,amount,client.client)
  remaining-=amount
 }
 for(const p of plans){
  const c=p.me
  const stock=inventory.get(c.id)
  if(stock){
   // 在回收余货之前判定，避免把自用、回收或两笔不同订单合并为售罄。
   if(factory(c)&&c.pivot===0&&!stock.quantity&&typeof stock.soldFromLot==='number'&&stock.soldFromLot>=2&&
      stock.generation>=nextDgxGeneration(c)){
    c.dgxRestock={generation:stock.generation,turn:g.turn+1}
    report(c.id,'DGX 整机平台 · 本单全部售出，下轮备货省 1 点行动。','good')
   }
   const edit=p.rows.map(r=>r.action).find(a=>a.kind==='withdraw'||a.kind==='quote')
   if(stock.quantity&&edit?.kind==='withdraw'){
    const refund=recycle(stock)*stock.quantity
    c.cash=round(c.cash+refund)
    g.reports[c.id].hardware+=refund
    report(c.id,'回收剩余 '+stock.quantity+' 批库存，收回 '+refund+'M。','info')
    stock.quantity=0
   }
   if(stock.quantity){
    if(edit?.kind==='quote'){
     stock.to=edit.to
     stock.price=edit.price
    }
    c.stock=stock
    report(c.id,cardName(stock)+' 剩余 '+stock.quantity+' 批。现价 '+stock.price+'M，可改价、转自用或回收。','info')
   }else delete c.stock
  }
  for(const {action:a} of p.rows)if(a.kind==='supply'){
   // 使用预演中备货当时的规格，避免同轮转型改变已确认的品牌和成本。
   c.stock=p.production!
   const research=a.develop||a.design
   const design=research?'定型，研发投入 '+GPU_RESEARCH+'M。':' '
   if(research)g.log.push({turn:g.turn,title:'显卡研发',text:c.name+' · '+cardName(c.stock)+design,who:c.id})
   report(c.id,cardName(c.stock)+design+'备货 '+a.quantity+' 批，下轮起'+supplyTarget(g,a.to)+'，每批 '+a.price+'M。',research?'good':'info')
   if(a.to>=0)report(a.to,c.name+' 为你预留了 '+cardName(c.stock)+'，每批 '+a.price+'M。下轮到显卡市场下单。')
  }
 }
 // 整机平台覆盖既有增强卡。转型与装机都在本轮经营结算后才改变下一轮的可用容量。
 if(g.companies.some(c=>factory(c)&&c.pivot===0))arrivals.push(()=>{
  for(const c of g.companies){
   if(c.stock?.enhanced&&!c.stock.dgx)c.stock={...c.stock,dgx:true}
   if(c.cards?.some(x=>x.enhanced&&!x.dgx))
    c.cards=c.cards.map(x=>x.enhanced?{...x,dgx:true}:x)
   if(dgxPower(c.cards??[])&&!dgxPower(old.companies[c.id].cards??[]))
    report(c.id,'DGX 整机平台 · 双卡组合下轮起常驻算力 +2。','good')
  }
 })
 g.trades=trades.slice(-40)
 return arrivals
}

// 电脑也按前一轮公开报价做选择，无法看到玩家尚未提交的订单。
type Priority={action:Action;weight:number}
export function dealerPlan(g:Match,c:Company):Action|undefined{
 const offer=c.stock
 if(!offer||g.turn+1>=lengthOf(g))return
 const age=g.turn-offer.turn
 if(offer.to>=0&&age<=1&&!estranged(g,c.id,offer.to))return
 const buyer=buyersMarket(g,g.turn+1)
 const price=clamp(Math.min(offer.price, budgetFor(buyer,offer)-(age>=2?1:0)),bounds(offer).min,bounds(offer).max)
 if(age>=4&&price>budgetFor(buyer,offer))return {kind:'withdraw'}
 if(price<offer.price||offer.to>=0)return {kind:'quote',price,to:-1}
}
export function hardwarePlans(g:Match,p:Plan,route:string,supply:number,reserve:number):Priority[] {
 const c=p.me, left=lengthOf(g)-g.turn,resources=c.cash-reserve
 if(left<3 && !(left===2 && c.project.market===1 && metCardTarget(c)))return []
 const items:Priority[]=[]
 const random=rng(g.config.seed+'/hardware-decide/'+g.turn+'/'+c.id)
 const {old,best:bestSlot}=installation(c)
 if(!p.rows.some(r=>r.action.kind==='buyCard'||r.action.kind==='expand')&&(c.count>0||c.models.length||factory(c))){
  const bids=[...vendors(g).map(x=>x.id),-1].flatMap(vendor=>{
   if(cardReason(g,c.id,vendor))return []
   const offer=listing(g,vendor)!
   const price=c.id===vendor?0:offer.price
   if(price>resources-5)return []
   const {upgrade,slot}=bestSlot(offer)
   if(upgrade<=0)return []
   const discount=1-price/(chip(offer).price*1.22)
   const requested=offer.to===c.id
   const need=vendor>=0&&vendor!==c.id?cardNeed(g,g.companies[c.id],offer):undefined
   if(upgrade<1.1&&!need)return []
   if(need&&price>need.budget)return []
   const urgency=(supply<12?1:0)+(supply<8?0.85:0)+(requested?0.8:0)+(c.cash>145?0.7:0)
   const weight=6.25+Math.min(1.48,upgrade*0.32)+discount*2.2+urgency-(vendor===-1?1.15:0)-(old?0.72:0)-(vendor===c.id&&g.turn-offer.turn<2?2.4:0)
   return [{action:{kind:'buyCard' as const,vendor,slot},weight:need?Math.max(weight,(requested?13:10)+discount):weight}]
  })
  const best=maxBy(bids,x=>x.weight)
  if(best)items.push(best)
 }
 if(c.stock||!canSell(c,g)||p.rows.some(r=>r.action.kind==='supply'))return items
 const direct=ascendFactory(g,c)
 const role=factory(c)||direct, platform=!!FACTIONS[c.faction].perk.extraGpu||!!FACTIONS[c.faction].perk.build
 if(!role&&random()>(platform?0.31:route==='market'?0.26:0.13))return items
 const target=buyersMarket(g,g.turn+1)
 const orders=p.rows.map(r=>r.action)
 // 外部经销商始终有 NVIDIA，普通经销商优先补上公开市场缺少的昇腾。
 const atlas=canSupplyAtlas(g,c)&&(direct||!vendors(g).some(v=>v.stock!.to<0&&v.stock!.brand==='ascend'))
 const build:CardBuild=atlas?{brand:'ascend'}:{}
 // 优先考虑已有昇腾机位或有行业业务的客户。无匹配客户时按标准款报价。
 let prospect:ReturnType<typeof cardInquiries>[number]|undefined
 if(canDesignAtlas(g,c)&&resources>=GPU_RESEARCH+8){
  const directions:AscendDesign[]=['link','industry']
  const clients=directions.flatMap(design=>cardInquiries(g,c,orders,undefined,{...build,design})
    .filter(ask=>ask.match===design)
    .map(ask=>({design,ask})))
  const best=maxBy(clients,x=>x.ask.budget)
  if(best&&resources>=cardTerms(g,c,best.ask.use,false,build).cost+GPU_RESEARCH+8){
   build.design=best.design
   prospect=best.ask
  }
 }
 const term=cardTerms(g,c,target.use,false,build)
 const {cost,reference}=term
 const maxPrice=budgetFor(target,term)
 const rivals=vendors(g).flatMap(v=>v.stock!.to===-1?[budgetFor(target,v.stock!)-v.stock!.price]:[])
 const saving=Math.max(-1,...rivals)
 const price=clamp(Math.min(maxPrice-Math.max(0,saving+1),reference+(random()>0.52?1:-1)),bounds(term).min,bounds(term).max)
 const edge=price-cost
 // 只比较当前要备的这一批。首批能回本，或本代还有时间满足另一位询价客户，才投入研发。
 function produce(use:CardUse,quantity:number,price:number,to:number,weight:number){
  const action:Extract<Action,{kind:'supply'}>={kind:'supply',use,quantity,price,to,...build}
  items.push({action,weight})
  const gen=researchGeneration(g,c)
  if(gen===undefined)return
  const enhanced=cardTerms(g,c,use,true)
  if(resources<enhanced.cost*quantity+GPU_RESEARCH+8)return
  const base=cardTerms(g,c,use)
  const asks=cardInquiries(g,c,orders,use).filter(x=>x.use===use)
  const offer=to<0?Math.min(bounds(enhanced).max,price+budgetFor(target,enhanced)-budgetFor(target,base))
    :asks.find(x=>x.buyer===to)?.budget
  if(!offer||quoteReason(g,c,enhanced,offer,to))return
  const until=GPUS[gen+1]?firstTurnOf(g,GPUS[gen+1].year):lengthOf(g)
  const repeat=until-g.turn>=4&&asks.some(x=>x.buyer!==to)
  if((offer-price+base.cost-enhanced.cost)*(quantity+(repeat?1:0))>=GPU_RESEARCH){
   action.develop=true
   action.price=offer
  }
 }
 // 需求量小或公开市场有竞争时，比较向同行供应一批的毛利。仍只提交原有的备货行动。
 if(direct||target.quantity===1||saving>=0){
  const ask=prospect??cardInquiries(g,c,orders,undefined,build)[0]
  if(ask){
   const peerCost=cardTerms(g,c,ask.use,false,build).cost
   const profit=ask.budget-peerCost
   if(resources>=peerCost+8+(build.design?GPU_RESEARCH:0)&&profit>=Math.max(2,edge-1)){
    produce(ask.use,1,ask.budget,ask.buyer,
     (role?9.55:8.85)+(route==='market'?0.58:0)+Math.min(1.6,profit*0.1))
    return items
   }
  }
 }
 const budget=resources-8-(build.design?GPU_RESEARCH:0)
 if(edge<2||budget<cost||price>maxPrice)return items
 const competitor=rivals.filter(v=>v>=0).length
 const quantity=Math.min(Math.floor(budget/cost),term.limit,Math.max(1,target.quantity-(competitor?1:0)))
 const weight=(role?(g.config.seats<=4?(quantity>1?9.55:8.35):9.5):platform?9.02:8.85)+(route==='market'?0.58:0)+Math.min(1.6,edge*quantity*0.1)-Math.min(1.3,competitor*0.5)
 produce(target.use,quantity,price,-1,weight)
 return items
}
