import {useRef,useState} from 'react'
import {ArrowRight,Boxes, Cpu, Factory, Handshake, Package, Truck} from 'lucide-react'
import {Act,Jump,useGame} from './game'
import { Brand, Field, Link, Numeric, Section, Tabs, Tooltip, signed } from './common'
import {range,clamp} from '../game/math'
import { turnLabel, yearOf } from '../game/history'
import type {AscendDesign,CardBuild,CardUse,Card,CardOffer} from '../game/types'
import {industryModel} from '../game/traits'
import {TECH} from '../game/research'
import {finishedStage,projectName} from '../game/economy'
import {friendly,estranged} from '../game/relations'
import {
 APPLICATIONS,GPUS,SLOTS,CARD_TARGET,GPU_GAIN,GPU_PREMIUM,GPU_RESEARCH,FOUNDRY_SAVING,researchGeneration,
 dgxPower,dgxPreview,nextDgxGeneration,installed,currentGen,generation,chip,vendors,listing,cardReason,cardName,cardSummary,cardChange,cardSaving,
 ASCEND,ASCEND_YEAR,ASCEND_FOCUS,LINK_POWER,INDUSTRY_SAVING,ascendFactory,canDesignAtlas,canSupplyAtlas,preferredBrand,dealer,linkPower,hasIndustry,
 sellerName,cardTerms,factory,canSell,supplyTarget,budgetFor,buyersMarket,bounds,recycle,cardScoreRule,cardInquiries,scoreCards,metCardTarget
} from '../game/gpu'

// 按当代卡的用途和代数绘制不同的板卡、风扇、散热片和供电元件。
function Board({item}:{item:Card}) {
 const tint=item.use==='training'?'#8ee1b4':'#8acfff', k=item.generation
 const atlas=item.brand==='ascend'
 const gold=atlas?'#ff9981':k>=4?'#fac478':tint
 return <svg className="board-object" aria-hidden="true" viewBox="0 0 252 118" fill="none">
 <path d="M13 13H225L244 31V103H13Z" fill="#061116" opacity=".85"/>
 <path d="M8 6H20V105H13V14H8Z" fill="#9db4b5"/>
 <path d="M14 13V96H240V22L230 13Z" fill="#224b48" stroke="#5a9f84" strokeWidth="2"/>
 <path d="M32 97V104H68V97M76 97V104H170V97" stroke="#ae793e" strokeWidth="2"/>
 {range(35).map(i=><path key={i} d={'M'+(33+i*4)+' 96v8'} stroke={i===9||i===10?'#0e232a':'#fed792'} strokeWidth="2.5"/>)}
 <path d="M20 17H229L238 26V87L232 93H20Z" fill="#122531" stroke="#7c9098" strokeWidth="2"/>
 {range(14).map(i=><path key={i} d={'M'+(143+i*6)+' 20 l-14 26v26l11 18'} stroke="#42616c" />)}
 <path d="M22 20H134L109 89H22Z" fill="#273f4a"/>
 <path d="M25 24H121L98 84H25Z" fill="#0a1b26"/>
 {range(10).map(i=><path key={i} d={'M28 '+(28+i*6)+'H'+(115-i*2.3)} stroke="#304e58" strokeWidth="2"/>)}
 <path d="M120 20h9l-26 70h-9z" fill={gold}/><path d="M132 20h4l-26 70h-4z" fill={tint}/>
 <g transform="translate(66,54)">
 <circle r="31" fill="#0a171e" stroke={tint} strokeWidth="2"/>
 {range(10).map(i=><path key={i} transform={'rotate('+i*36+')'} d="M-2 -8Q-17 -17 -11 -26L-2 -28Q-5 -23 4 -9Z" fill="#69818a" stroke="#91a6ac" strokeWidth=".7"/>)}
 <circle r="9" fill="#17313e" stroke="#7d9ca0"/><circle r="4" fill={tint}/>
 </g>
 <rect x="142" y="36" width="86" height="36" rx="3" fill="#0a1920" stroke="#789098"/>
 <text x="185" y="52" textAnchor="middle" fill={gold} fontFamily="monospace" fontSize={k>=7||atlas?10:12} fontWeight="bold">{atlas?'ATLAS '+chip(item).year:k>=7?'显卡 '+chip(item).year:chip(item).name.replace('Tesla ','')}</text>
 <text x="185" y="64" textAnchor="middle" fill="#b4d4df" fontFamily="monospace" fontSize="7" letterSpacing="1.4">{item.use==='training'?'TRAINING':'INFERENCE'}</text>
 {range(3+Math.floor(k/2)).map(i=><rect key={i} x={219-10*i} y="10" width="8" height="7" fill="#09151d" stroke="#648590"/>)}
 {range(4).map(i=><circle key={i} cx={i%2?231:25} cy={i>1?86:24} r="2" fill="#9aa8ab"/>)}
 </svg>
}
function Product({item,description,pricing}:{item:Card;description:string;pricing?:{cost:number;reference?:number}}){
 const k=chip(item)
 return <div className="gpu-art">
 <Board item={item}/>
 <div className="stack tight">
  <span className="fine">{description} {pricing&&k.source&&<Link href={k.source}>发布记录</Link>}</span>
  <h3>{cardName(item.design?{...item,design:undefined}:item)}</h3>
  <b className="mint">{cardSummary(item)}</b>
  {item.design==='link'&&<small>集群互联 · 两个机位均为昇腾时，合计额外增加 {LINK_POWER} 点算力。</small>}
  {item.design==='industry'&&<small>行业适配 · 工业视觉、企业办公私有部署的单位服务成本再降 {INDUSTRY_SAVING}%，不叠加。</small>}
  <span className="fine">{pricing
   ? '每批成本 '+pricing.cost+'M'+(pricing.reference?' · 参考价 '+pricing.reference+'M':'')
   : '占 1 机位 · 每轮维护 1M'}</span>
 </div>
 </div>
}
function Shop(){
 const {g,me,orders,view}=useGame()
 const carried=me.cards||[]
 const open=vendors(g).sort((a,b)=>Number(b.stock!.to===me.id)-Number(a.stock!.to===me.id)||a.stock!.price-b.stock!.price)
 const first=open.find(v=>v.id!==me.id&&!cardReason(g,me.id,v.id))
 const [chosen,select]=useState(view.index!==undefined&&listing(g,view.index)?view.index:first?.id??-1)
 const [slot,install]=useState(Math.min(SLOTS-1,carried.length))
 const offer=listing(g,chosen)!
 const own=chosen===me.id,peer=chosen>=0&&!own
 const name=sellerName(g,chosen)
 const reserved=offer.to===me.id
 const friend=peer&&friendly(g,me.id,chosen)
 const cost=own?0:offer.price
 const pending=orders.find(a=>a.kind==='buyCard')
 const reason=cardReason(g,me.id,chosen)
 const demand=buyersMarket(g)
 const old=carried[slot]
 const delta=cardChange(me,offer,slot)
 const dgx=dgxPreview(me,delta.dgx)
 return <div className="hardware-columns">
 <section className="stack">
 <div className="spread"><h3>本轮在售</h3><span className="fine">每轮可购 1 批</span></div>
 <div className="stack tight offers-list">
 {[...open.map(v=>v.id),-1].map(id=>{
  const x=listing(g,id)!
  const blocked=cardReason(g,me.id,id)
  return <button key={id} data-vendor={id} aria-pressed={chosen===id} className={'offer-row '+(id===chosen?'chosen':'')} onClick={()=>select(id)}>
  {id<0?<Factory size={29}/>:<Brand f={g.companies[id].faction} size={34}/>}
  <span><b>{sellerName(g,id)} {id===me.id?'· 你':''}</b><small>{cardName(x)}</small>
  <small className={blocked?'red':'mint'}>{blocked|| (x.to===me.id?'为你预留':friendly(g,id,me.id)?'友好优先':id===me.id?'可转自用':'公开出售')}</small></span>
  <span><b className="amber">{x.price}M</b><small>{x.quantity} 批</small></span>
  </button>
 })}
 </div>
 <div className="inset stack tight">
 <b className="inline"><Truck size={16}/> 本轮外部采购</b>
 <span>{demand.client} · {APPLICATIONS[demand.use]}优先 · {demand.quantity} 批</span>
 <small>参考预算 {demand.budget}M / 批 · 同行订单优先</small>
 </div>
 </section>
 <section className="panel stack">
 <Product item={offer} description={name+'　/　剩余 '+offer.quantity+' 批'}/>
 {reason?<div className="note"><p>{reason}</p>{peer&&estranged(g,me.id,chosen)&&<Jump to="business" tab="diplomacy" index={chosen}>提议和解</Jump>}</div>:<>
 <Field label="下轮装入" value={slot} set={install} options={range(Math.min(carried.length+1,SLOTS)).map(i=>[i,'机位 '+(i+1)+'　'+(carried[i]?'替换 '+cardName(carried[i]):'空闲')])}/>
 <div className="spread fine">
 <span>算力变化 <b className="mint">{signed(delta.power)}</b></span><span>通用服务成本变化 <b>{signed(-delta.saving)}%</b></span>
 </div>
 {dgx&&<small>{dgx}</small>}
 {!!delta.link&&<small>含集群互联变化 {signed(delta.link)} 点算力</small>}
 {!!delta.industry&&<small>{delta.industry<0?'失去行业适配优惠':me.models.some(industryModel)?'行业适配将生效':'有工业视觉或企业办公私有部署在售时，行业适配生效'}</small>}
 <small>
  {own?'同行优先 · 自用不计商业分':reserved?'仅向你供货':friend?'友好优先':'公开出售'}{' '}
  <Tooltip title="显卡供货顺序">支付签约金共享集群的买家优先，其次是友好公司。同等优先级的买家抽签。同行订单结算后，余货才可转为自用。已定向供货的显卡只卖给指定买家。</Tooltip>
 </small>
 {old&&<small className="amber">成交后旧卡将被替换，不返还旧卡费用。</small>}
 {pending?<div className="note"><b>已下单 · {sellerName(g,pending.vendor)}</b><p>等待结算。换购前请先撤销本轮购卡计划。</p></div>:<Act className="wide buy-card" primary a={{kind:'buyCard',vendor:chosen,slot}}>{own?'库存转自用':'下单购卡 · '+cost+'M'}</Act>}
 <small>{own ? '自用免费 · 售罄补偿 2 点科研' : '预留全款 · 缺货退款并补偿 2 点科研'} · 下轮起长期生效</small>
 </>}
 </section>
 </div>
}
type Inquiries=ReturnType<typeof cardInquiries>
function DealerProgress() {
 const {g,me}=useGame()
 const acquired=me.techs.filter(id=>TECH[id].branch===3).length
 const next=g.available.findIndex(id=>TECH[id].branch===3&&!me.techs.includes(id))
 return <section className="panel stack dealer-progress">
  <h3>显卡经销 · 满足一项即可</h3>
  <div className="inset spread">
   <b>计算系统技术 {acquired} / 2 项</b>
   <Jump to="research" tab="tree" index={next}>研究技术</Jump>
  </div>
  <div className="inset spread">
   <b>自建集群 {me.cluster+1} / 3 级</b>
   <Jump to="resources" tab="compute">扩建集群</Jump>
  </div>
  {me.faction===12&&me.pivot!==1&&<small>华为{me.pivot===0?'已选择':'也可选择'}「昇腾芯片对外供货」，从 {ASCEND_YEAR} 年起可直接供应昇腾显卡。</small>}
 </section>
}
function Supply({inquiries:baseInquiries}:{inquiries:Inquiries}){
 const {g,me,orders,plan,view,undo,locked:submitted}=useGame()
 const old=me.stock
 const initial=baseInquiries.find(x=>x.buyer===view.index)
 const [use,setUse]=useState<CardUse>(old?.use??initial?.use??'training')
 const gen=researchGeneration(g,me)
 const early=gen!==undefined&&gen>currentGen(g)
 const [draftGen,setDraftGen]=useState<number>()
 const develop=gen!==undefined&&draftGen===gen
 const [choice,selectBrand]=useState<CardBuild['brand']>()
 const alternate=dealer(me)&&canSupplyAtlas(g,me)
 const brand=alternate&&choice?choice:preferredBrand(g,me)
 const atlas=brand==='ascend'
 const first=atlas&&canDesignAtlas(g,me)
 const [direction,selectDirection]=useState<{generation:number;focus:AscendDesign}>()
 const design=first&&direction?.generation===currentGen(g)?direction.focus:undefined
 const build:CardBuild=atlas?{brand,...(design&&{design})}:{}
 const saving=gen===undefined?0:cardSaving({generation:gen,use:'service'})
 const fee=develop||design?GPU_RESEARCH:0
 const terms=cardTerms(g,me,use,develop,build)
 const inquiries=develop||design||brand!==preferredBrand(g,me)?cardInquiries(g,me,orders,develop?use:undefined,build):baseInquiries
 const [quantity,count]=useState(old?.quantity??1)
 const [rate,quote]=useState<number|undefined>(initial?.budget)
 const [to,deliver]=useState(initial?.buyer??old?.to??(view.index!==undefined&&view.index!==me.id?view.index:-1))
 const selected=inquiries.find(x=>x.buyer===to)
 const limits=bounds(old||terms)
 const price=clamp(rate??old?.price??(selected?.use===use?selected.budget:terms.reference),limits.min,limits.max)
 const item:CardOffer=old||{...terms,quantity,price,to,turn:g.turn}
 const profit=(price-item.cost)*quantity-fee
 const forecast=buyersMarket(g,g.turn+1)
 const budget=budgetFor(forecast,item)
 const planned=orders.find(a=>a.kind==='supply'||a.kind==='quote'||a.kind==='withdraw')
 const confirm=useRef<HTMLDivElement>(null)
 function choose(type:CardUse,invest=false){
  if(type===use&&invest===develop)return
  setUse(type)
  setDraftGen(invest?gen:undefined)
  quote(undefined)
 }
 function revealPrice(){
  requestAnimationFrame(()=>confirm.current?.scrollIntoView({block:'nearest',behavior:'instant'}))
 }
 function selectDesign(focus?:CardUse){
  choose(focus??use,focus!==undefined)
  revealPrice()
 }
 function fill(ask:Inquiries[number]){
  choose(ask.use,develop&&ask.use===use)
  if(!old)count(1)
  deliver(ask.buyer)
  quote(ask.budget)
  // 窄屏的供货计划位于询价下方，只滚动到原有确认按钮，不提交或消耗行动。
  revealPrice()
 }
 if(planned){
  const card=plan.production||old!
  return <section className="panel stack">
   <Product item={card} pricing={card} description="已加入供货计划"/>
   {planned.kind==='supply'&&planned.develop&&<b className="mint">含一次性研发费 {GPU_RESEARCH}M · 结算后本代{APPLICATIONS[planned.use]}卡均为增强版</b>}
   {planned.kind==='supply'&&planned.design&&<b className="mint">含一次性研发费 {GPU_RESEARCH}M · 本代昇腾训练卡和推理卡均采用{ASCEND_FOCUS[planned.design]}</b>}
   <div className="flow">
    <b>{planned.kind==='withdraw'?'回收本轮余货':supplyTarget(g,planned.to)+' · '+planned.price+'M / 批 · '+
       (planned.kind==='supply'?planned.quantity+' 批':'下轮余货生效')}</b>
    <button className="link push" disabled={submitted} onClick={()=>undo(orders.indexOf(planned))}>撤销供货计划</button>
   </div>
  </section>
 }
 return <div className="hardware-columns supply-columns">
 <section className="panel stack">
 <div className="spread"><h3 className="inline"><Boxes size={18}/>{old?'管理库存':factory(me)?'英伟达 · 委托生产':atlas&&ascendFactory(g,me)?'华为 · 昇腾供货':'经销商 · 采购备货'}</h3><span className="fine">{old?'已入库 '+quantity+' 批':'每次最多 '+terms.limit+' 批'}</span></div>
 {!old&&alternate&&<div className="segments gpu-brands" role="group" aria-label="显卡品牌">
 {(['nvidia','ascend'] as const).map(key=><button key={key} data-brand={key} aria-pressed={brand===key} className={brand===key?'on':''}
  onClick={()=>{if(brand!==key){selectBrand(key);selectDirection(undefined);quote(undefined)}}}>
  {key==='nvidia'?'NVIDIA · 经销':ascendFactory(g,me)?'昇腾 · 自产':'昇腾 · 经销'}
 </button>)}
 </div>}
 {!old&&me.faction===12&&me.pivot===0&&yearOf(g)<ASCEND_YEAR&&<small>昇腾将于 {ASCEND_YEAR} 年开放供货，届时无需经销资格。</small>}
 {!old&&<div className="segments gpu-uses">
 {(['training','service'] as const).map((k,i)=><button key={k} data-use={k} aria-pressed={use===k} className={use===k?'on':''} onClick={()=>choose(k,develop&&use===k)}>
 {APPLICATIONS[k]}{me.gpuDesign?.generation===currentGen(g)&&me.gpuDesign.focus===k?'增强':''} · {i?'降服务成本':'增加算力'}
 </button>)}
 </div>}
 <Product item={item} pricing={old??terms}
   description={old?'当前 '+supplyTarget(g,old.to)+' · '+old.price+'M / 批':chip(item).year+' 年 · 下轮到货'}/>
 {me.capacityInvestment==='foundry'&&<small className="mint">{old?'参股晶圆厂 · 下次备货享受优惠，库存成本不变':`参股晶圆厂 · 每批最多省 ${FOUNDRY_SAVING}M，已计入备货成本`}</small>}
 {!!inquiries.length&&<div className="peer-inquiries">
 <div className="spread"><b>同行询价 · {inquiries.length}</b><small>各需 1 批，下轮决定是否购买</small></div>
 <div className="inquiry-list">
 {inquiries.map(ask=>{
  const buyer=g.companies[ask.buyer]
  const active=to===ask.buyer&&price===ask.budget&&use===ask.use&&(!!old||quantity===1)
  return <button key={buyer.id} className="inquiry-row" data-buyer={buyer.id} aria-pressed={active} onClick={()=>fill(ask)}>
   <Brand size={27} f={buyer.faction}/>
   <span><b>{buyer.name} · {APPLICATIONS[ask.use]}卡</b><small>{ask.reason}</small></span>
   <b>预算 {ask.budget}M</b>
   <span>{active?'已填入':'填入'}{!active&&<ArrowRight size={13}/>}</span>
  </button>
 })}
 </div>
 </div>}
 <div className="inset external-demand">
 <div className="spread"><b className="inline"><Truck size={16}/> 下轮外部采购 · {forecast.client}</b><b>{budget}M / 批</b></div>
 <small>{APPLICATIONS[forecast.use]}卡优先 · 采购 {forecast.quantity} 批{to>=0?' · 定向供货不参加外部采购':price>budget?' · 超出预算，仅可向同行供货':''}{' '}
  <Tooltip title="外部采购规则">外部客户只购买公开出售的显卡，优先选择预算与报价差额最大的型号。同行订单和自用先结算。</Tooltip>
 </small>
 </div>
 <small>当前商业分 · 同行 +{scoreCards(me,1,true)} / 批 · 外部 +{scoreCards(me,1,false)} / {factory(me)&&metCardTarget(me)?'单':'批'}{' '}
  <Tooltip title="显卡销售计分">{cardScoreRule(me)}自用或回收不计分。</Tooltip>
 </small>
 </section>
 <section className="panel stack">
 {first?<div className="gpu-design" role="group" aria-label="昇腾代际研发">
 <div className="spread"><h3>{chip(item).name} · 首批定型</h3><small>训练卡与推理卡共用</small></div>
 <div className="gpu-directions">
 {([undefined,'link','industry'] as const).map(focus=><button key={focus??'standard'} data-design={focus??'standard'} aria-pressed={design===focus}
  onClick={()=>{selectDirection(focus&&{generation:terms.generation,focus});quote(undefined);revealPrice()}}>
  <b>{focus?ASCEND_FOCUS[focus]:'标准量产'}</b>
  <small>{focus==='link'?'双卡算力 +'+LINK_POWER:focus==='industry'?'行业成本 −'+INDUSTRY_SAVING+'%':'免研发费'}</small>
 </button>)}
 </div>
 <small>集群互联或行业适配 {GPU_RESEARCH}M / 代 <Tooltip title="昇腾研发">集群互联需要两批昇腾，行业适配限工业视觉与企业办公的私有部署。标准量产无研发费。</Tooltip></small>
 </div>:gen!==undefined?<div className="gpu-design" role="group" aria-label="显卡代际研发">
 <div className="spread"><h3>{GPUS[gen].name} · {early?'抢先研发':'首批定型'}</h3>
 <small>{early?'提前 1 轮备货':'本代只选一次'} · {GPUS[gen+1]?GPUS[gen+1].year+' 年换代':'沿用至终局'}</small></div>
 <div className="gpu-directions">
 <button data-design="standard" aria-pressed={!develop} onClick={()=>selectDesign()}>
  <b>{early?'继续生产':'标准量产'}</b><small>{early?GPUS[currentGen(g)].name:'免研发费'}</small>
 </button>
 <button data-design="training" aria-pressed={develop&&use==='training'} onClick={()=>selectDesign('training')}>
  <b>训练增强</b><small>算力 {GPUS[gen].power} → {GPUS[gen].power+GPU_GAIN.training}</small>
 </button>
 <button data-design="service" aria-pressed={develop&&use==='service'} onClick={()=>selectDesign('service')}>
  <b>推理增强</b><small>省 {saving}% → {saving+GPU_GAIN.service}%</small>
 </button>
 </div>
 <small>增强版一次付 {GPU_RESEARCH}M · 同用途客户预算最多 +{GPU_PREMIUM}M / 批</small>
 </div>:<div className="spread"><h3>供货计划</h3>
 {selected&&<small className="mint" role="status">{APPLICATIONS[use]}卡 × {quantity} 批 · 待确认</small>}</div>}
 <Field label="销售对象" value={to} set={deliver} options={[[-1,'公开出售 · 全行业'],...g.companies.filter(x=>x.id!==me.id).map(x=>[x.id,x.name+(estranged(g,me.id,x.id)?' · 争端中':friendly(g,me.id,x.id)?' · 友好':''),estranged(g,me.id,x.id)] as [number,string,boolean])]}/>
 {!old&&<div className="spread"><b>备货批数</b><Numeric label="备货批数" min={1} max={terms.limit} value={quantity} set={count}/></div>}
 <div className="stack tight">
 <div className="spread"><b>{old?'下轮单价':'每批售价'}</b><b className="amber">{price}M</b></div>
 <input type="range" aria-label="显卡报价" min={limits.min} max={limits.max} value={price} onChange={e=>quote(+e.target.value)}/>
 <div className="spread fine"><span>{limits.min}M</span>
 {to>=0?<button className="link" onClick={()=>{deliver(-1);quote(budget)}}>按外部预算填入公开报价</button>
 :<button className="link" onClick={()=>quote(budget)}>按客户预算报价</button>}
 <span>{limits.max}M</span></div>
 </div>
 <div className="spread"><span>{fee?'售罄收益（已扣研发费）':'全部售出的毛利'}</span><strong className={profit<0?'red':'mint'}>{signed(profit)}M</strong></div>
 {selected&&(selected.use!==use||price>selected.budget||quantity>1)&&<small className="amber">
 {use!==selected.use?'对方询问的是'+APPLICATIONS[selected.use]+'卡。':price>selected.budget?'超过对方的询价预算。':''}
 {quantity>1&&'定向供货会预留全部库存，对方每轮最多买 1 批。'}
 </small>}
 <div className="stack tight supply-confirm" ref={confirm}>
 {old?<div className="stack tight">
 <Act className="quote-card" primary a={{kind:'quote',to,price}}>更新报价</Act>
 <Act className="withdraw-card" a={{kind:'withdraw'}}>回收余货 · {recycle(old)}M / 批</Act>
 </div>:<>
 {(first||gen!==undefined&&(!early||develop))&&<small>结算后本代锁定为「{design?ASCEND_FOCUS[design]:develop?APPLICATIONS[use]+'增强':'标准量产'}」</small>}
 <Act primary className="supply-card" a={{kind:'supply',use,quantity,to,price,...build,...(develop?{develop:true}:{})}}>
  {design?'研发并备货 · '+ASCEND_FOCUS[design]:develop?'研发并备货 · '+APPLICATIONS[use]+'增强':'确认备货'} · {quantity*item.cost+fee}M
 </Act></>}
 <small>{old?'本轮仍按原价成交。余货从下轮起按新报价和供货对象出售，回收只处理余货。':to>=0?'下轮仅供 '+g.companies[to].name+' 购买。未成交可转为公开出售。':'本轮支付成本，下轮上架。余货可调价、回收或在「显卡采购」中转为自用。'}</small>
 </div>
 </section>
 </div>
}
function Stockbook(){
 const {g,me,go}=useGame()
 const design=g.companies[me.id].gpuDesign
 const atlas=ascendFactory(g,me)
 return <div className="stack">
 {!!linkPower(me.cards||[])&&<b className="mint">昇腾集群互联 · 常驻算力 +{LINK_POWER}</b>}
 {hasIndustry(me.cards||[])&&<b className="mint">昇腾行业适配 · {me.models.some(industryModel)?'符合条件的产品单位服务成本 −'+INDUSTRY_SAVING+'%':'等待工业视觉或企业办公私有部署上线'}</b>}
 <div className="cols two">
 {range(SLOTS).map(i=>{
 const item=me.cards?.[i]
 return <div className="panel stack" key={i}>
 <div className="spread"><b>机位 {i+1}</b>{item&&<small>来自 {sellerName(g,item.vendor)} · {turnLabel(g,item.turn)}</small>}</div>
 {item?<Product item={item} description="已安装 · 长期使用"/>:<div className="inset"><Cpu size={28}/><p>空闲机位。购入的显卡从下轮起生效。</p></div>}
 </div>
 })}
 </div>
 <section className="panel stack">
 <div className="spread"><h3>全行业成交</h3><span className="fine">仅显示最近 40 笔</span></div>
 {g.trades?.length?g.trades.slice().reverse().map((x,i)=><div className="gpu-trade" key={i}>
 <small>{turnLabel(g,x.turn)}</small>
 <b>{sellerName(g,x.vendor)} <ArrowRight size={13}/> {x.customer||sellerName(g,x.buyer)}</b>
 <span>{cardName(x)} × {x.quantity}</span><b className="amber">{x.price*x.quantity}M</b></div>):<p>还没有成交记录。显卡交易按轮次统一结算。</p>}
 <button className="link" onClick={()=>go('business','diplomacy')}><Handshake size={16}/>查看公司关系</button>
 </section>
 <Section title="显卡换代">
 <p>换代后旧卡仍可使用。昇腾 Atlas 按游戏年份区分批次，2019 年起与 NVIDIA 共用行业换代周期。</p>
 <div className="gpu-series">
 {GPUS.map((x,i)=><div key={x.year} className={i===currentGen(g)?'active':''}>
 <small>{x.year} 年{yearOf(g)===x.year?' · 当年':''}</small><b>{x.name}</b>
 {i>=generation(ASCEND_YEAR)&&<small>{ASCEND[i].name}</small>}
 <span>训练算力 +{x.power+(design?.generation===i&&design.focus==='training'?GPU_GAIN.training:0)}</span>
 {design?.generation===i&&<small className="mint">{atlas?'昇腾 · ':''}{design.focus==='standard'?'标准量产':design.focus==='industry'||design.focus==='link'?ASCEND_FOCUS[design.focus]:APPLICATIONS[design.focus]+'增强'} · 已定型</small>}
 {x.source?<Link href={x.source}>来源</Link>:<small>{i<=currentGen(g)?'已上市':'待上市'}</small>}
 </div>)}
 </div>
 </Section>
 </div>
}
export function Equipment({inquiries}:{inquiries:Inquiries}){
 const {g,me,view,orders,invites}=useGame()
 const pending=orders.some(a=>a.kind==='supply')
 const qualified=finishedStage(me,'market')
 const gen=researchGeneration(g,me)
 const opportunity=pending?'':inquiries.length?inquiries.length+' 家同行询价':gen!==undefined?GPUS[gen].name+' 研发':canDesignAtlas(g,me)?'昇腾首批定型':''
 const initial=view.index!==undefined&&view.index>=0?'supply':'shop'
 const [tab,set]=useState<'shop'|'supply'|'stock'>(initial)
 return <div className="equipment stack">
 <div className="spread gpu-heading">
 <Tabs items={[[ 'shop','显卡采购',Number(invites.reserved.length>0)],['supply','显卡供应',me.stock?.quantity],['stock','机位与成交']]} value={tab} set={set}/>
 <div className="flow fine">
 {tab!=='supply'&&opportunity&&
  <button className="link" onClick={()=>set('supply')}>{opportunity} <ArrowRight size={14}/></button>}
 <span className="inline"><Cpu size={16}/> 显卡算力 +{installed(me)}</span>
 {!!dgxPower(me.cards??[])&&<span className="mint">含 DGX 组合 +{dgxPower(me.cards??[])}</span>}
 <span className="inline"><Package size={16}/> 已售 {me.sold||0}{!qualified&&' / '+CARD_TARGET} 批</span>
 </div>
 </div>
 {me.faction===3&&me.pivot===0&&<small className={me.dgxRestock?.turn===g.turn?'mint':''}>
  DGX 整机平台 · {me.dgxRestock?.turn===g.turn ? '本轮备货省 1 点行动' :
    !me.dgxRestock ? '至少 2 批全部外售，下轮备货省 1 点行动' : GPUS[nextDgxGeneration(me)] ? '下次优惠从 '+GPUS[nextDgxGeneration(me)].name+' 起' : '本局补货优惠已用完'}{' '}
  <Tooltip title="DGX 整机平台">同一笔备货至少 2 批且全部对外售出，下轮备货可省 1 点行动，生产与研发费用照付。本代和下一代不能再次享受优惠。
    <br />两个机位都装有 NVIDIA 卡且至少一批是增强卡时，装机公司额外获得 2 点常驻算力。跨代换卡后仍满足条件即可保留。
  </Tooltip>
 </small>}
 {me.faction===3&&me.pivot===1&&<small>DGX Cloud · 同轮转自用并挂牌算力共 1 点行动</small>}
 <div key={tab}>{tab==='shop'?<Shop/>:tab==='stock'?<Stockbook/>:
  !canSell(me,g)&&!me.stock?<DealerProgress/>:<Supply inquiries={inquiries}/>}</div>
 <div className="flow fine">
 <span>累计销售额 {me.cardRevenue||0}M</span>
 {!qualified&&<Tooltip title="显卡供应商成就">累计售出 {CARD_TARGET} 批即可满足「{projectName(me,'market')}」的前置成就，立项仍需达到商业分要求。</Tooltip>}
 <Jump to="victory">胜利路线{qualified&&' · '+projectName(me,'market')}</Jump>
 </div>
 </div>
}
