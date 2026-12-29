import {useState,useEffect} from 'react'
import {ArrowRight, CalendarRange, CircuitBoard, Globe2, Shuffle} from 'lucide-react'
import {archiveMatch,MILESTONES, POLICIES, ROSTER, annualStandings, mapping, replayTurn, takeOver, type Behavior, type Notebook} from '../game/chronicle'
import {FACTIONS,LICENSE,SECTORS} from '../game/catalog'
import {LAST_REAL,turnLabel,yearOf,campusAt} from '../game/history'
import {range,safeName} from '../game/math'
import {SERVICES} from '../game/programs'
import type { Legacy } from '../game/legacy'
import type { Match } from '../game/types'
import {seed as newSeed} from '../storage'
import {Bar, Brand, BonusList, CompanyLabel, IconButton, Link, Modal, Scene, Tabs, Tooltip, mark, money, n1} from './common'
import './handoff.css'

type History={key:string;g:Match;stats:ReturnType<typeof annualStandings>;book:Notebook}
const columns=[['units','助手用户'],['api','企业 API'],['forks','同行衍生'],['community','开源采用'],['cards','显卡销量']] as const
const years=range(LAST_REAL-2015+1).map(i=>2015+i).reverse()

function Board({data,seat,pick}:{data:History;seat:number;pick:(id:number)=>void}){
 const {g,stats}=data
 return <div className="stack tight">
   <div className="handoff-scroll scroller">
     <div className="handoff-table">
       <div className="standing-head"><span>选择公司</span>{columns.map(([k,label])=><span key={k}>{label}</span>)}</div>
       {g.companies.map(c=><button key={c.id} aria-pressed={c.id===seat} data-company={c.id} className={'standing-row'+(c.id===seat?' active':'')} style={mark(FACTIONS[c.faction].color)} onClick={()=>pick(c.id)}>
        <CompanyLabel c={c} size={27}/>
        {columns.map(([key])=>{
          const x=stats[key][c.id],top=x>0&&x===Math.max(...stats[key])
          return <span className={top?'mint':''} key={key}>{n1(x)}{key==='units'?' 万':key==='api'?'M':''}</span>
        })}
       </button>)}
     </div>
   </div>
   <Tooltip title="年度数据" label="统计口径">助手用户数取年末值，企业 API 收入为当年企业办公与科研编程的收入之和。同行衍生、开源采用和显卡销量按历年累计，开源采用不含 API 接入。亮色表示该项最高值。</Tooltip>
 </div>
}
function Details({data,seat}:{data:History;seat:number}){
 const {g,book}=data
 const rows=MILESTONES.flatMap((m,i)=>book[i]&&m.faction===ROSTER[seat]?[{m,result:book[i]!}]:[]).reverse()
 const log=g.log.filter(x=>x.who===seat).slice(-8).reverse()
 return <div className="handoff-history scroller">
  {rows.length?rows.map(({m,result})=><div key={m.name+'-'+m.year+'-'+m.half} className="step-line">
   <div className="spread">
    <b>{m.name}</b>
    <small className={result.state==='miss'?'amber':'mint'}>{result.state==='done'?'完成':result.state==='prior'?'已提前完成':'未完成'}</small>
   </div>
   <div className="spread"><small>{turnLabel(g,result.turn)}　{mapping(m)}</small><Link href={m.url}>出处</Link></div>
   {result.reason&&<small>{result.reason}</small>}
   </div>):log.length?log.map((x,i)=><div key={i} className="step-line"><b>{x.title}</b><small>{turnLabel(g,x.turn)}　{x.text}</small></div>):<p>这家公司尚未留下公开记录。</p>}
 </div>
}

export function HandoffPicker({close,play,initial}:{close:()=>void;play:(g:Match)=>void;initial?:Legacy}){
 const chosen=initial?.handoff
 const [seat,pick]=useState(chosen?.seat??2)
 const [mode,policy]=useState<Behavior>(chosen?.mode??'history')
 const [at,period]=useState(chosen?.year??LAST_REAL)
 const [seed,write]=useState(initial?.config.seed||'history-0')
 const [data,ready]=useState<History>()
 const [status,advance]=useState(0)
 const [tab,show]=useState<'stats'|'steps'>('stats')
 const [error,warn]=useState('')
 const safe=safeName(seed,24)
 const key=JSON.stringify([safe,at,mode])
 const shown=data?.key===key?data:undefined
 const selected=shown?.g.companies[seat]
 const limit=(at-2011)*2
 useEffect(()=>{
   warn('')
   advance(0)
   if(!safe)return
   let g=archiveMatch(safe)
   const book:Notebook=[]
   const step=()=>{
    try{
      const start=performance.now()
      do {
        const earlier=g
        g=replayTurn(g,mode,book).next
        if(g.turn===limit){
          ready({key,g,stats:annualStandings(g,earlier),book})
          return
        }
      }while(performance.now()-start<24)
      advance(g.turn)
      timer=window.setTimeout(step,4)
    }catch(err){warn(err instanceof Error?err.message:'本局生成失败')}
   }
   let timer=window.setTimeout(step,185)
   return ()=>clearTimeout(timer)
 },[key])
 const alterYear=(n:number)=>{
  period(n)
  if(mode==='hold'&&n!==LAST_REAL)policy('history')
 }
 const options=Object.keys(POLICIES) as Behavior[]
 return <Modal wide="huge handoff" title="年代开局" superTitle="CHANGING HANDS　/　单人 · 八家公司" close={close}
  footer={<><span className="handoff-date inline"><CalendarRange size={17}/>{at} 年末 <ArrowRight size={15}/> {at+1} 年上半年</span><button className="primary" data-start="handoff" disabled={!shown} onClick={()=>shown&&play(takeOver(shown.g,seat,mode))}>接手 {FACTIONS[ROSTER[seat]].name} <ArrowRight size={17}/></button></>}>
  <div className="stack">
   <div className="handoff-settings">
    <label>年末局面<select aria-label="年末局面" value={at} onChange={e=>alterYear(+e.target.value)}>
     {years.map(v=><option key={v} value={v}>{v} 年</option>)}
    </select></label>
    <label>此前的经营方式<select aria-label="此前的经营方式" value={mode} onChange={e=>policy(e.target.value as Behavior)}>
     {options.filter(x=>x!=='hold'||at===LAST_REAL).map(x=><option value={x} key={x}>{POLICIES[x][0]}</option>)}
    </select></label>
    <label>世界种子<div className="inline"><input aria-label="年代开局世界种子" value={seed} onChange={e=>write(e.target.value)} maxLength={24}/><IconButton label="更换种子" icon={Shuffle} click={()=>write(newSeed())}/></div></label>
   </div>
   <div className="handoff-blurb"><Globe2 size={17} className="mint"/><p>{POLICIES[mode][1]}</p></div>
   {shown&&selected?<div className="handoff-main">
      <div className="stack tight">
       <div className="spread handoff-top"><h3>{at} 年末</h3><Tabs value={tab} set={show} items={[[ 'stats','产业格局'],['steps','公司历程']]}/></div>
       {tab==='stats'?<Board data={shown} seat={seat} pick={pick}/>:<>
         <div className="handoff-choose">{shown.g.companies.map(c=><button key={c.id} aria-label={c.name} className={seat===c.id?'on':''} title={c.name} onClick={()=>pick(c.id)}><Brand f={c.faction} size={27}/></button>)}</div>
         <Details data={shown} seat={seat}/>
       </>}
      </div>
      <div className="handoff-card stack tight" style={mark(FACTIONS[selected.faction].color)}>
        <div className="handoff-scene"><Scene id={campusAt(at,shown.g.industry.waves.length)} era/><div><Brand f={selected.faction}/><h3>{selected.name}</h3></div></div>
        <div className="stack tight">
         <div className="spread"><b className="color">{money(selected.cash)}</b><span>科研 {n1(selected.science)}</span><span>声誉 {n1(selected.rep)}</span></div>
         <BonusList text={FACTIONS[selected.faction].bonus} compact />
         {selected.models.map(m=><div className="handoff-product" key={m.id}>
          <small>{SECTORS[m.sector].short}</small><b>{m.name}</b><small>{LICENSE[m.license].name}</small>
         </div>)}
         {!selected.models.length&&<p>尚未发布产品。</p>}
         {selected.program&&<small className="mint">{SECTORS[selected.program.sector].name} · {selected.program.endpoint ? '高级托管' : SERVICES[selected.program.service].title}</small>}
         <small>已研究 {selected.techs.length} 项技术 · 已开源 {selected.opened.length} 款模型</small>
        </div>
      </div>
   </div>:<div className="handoff-wait" role="status">
    <CircuitBoard size={34}/><h3>{!safe?'请输入世界种子':error?error:yearOf({turn:status,config:{speed:2}})+' 年 · 各家公司正在经营'}</h3>
    <Bar value={status} max={limit}/>
   </div>}
  </div>
 </Modal>
}
