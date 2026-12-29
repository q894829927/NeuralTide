import { useState } from 'react'
import { MEETUP_SAVING, METRIC, meetupCost } from '../game/plan'
import { BriefcaseBusiness, Check, ChevronRight, CodeXml, Globe2, Network, Users } from 'lucide-react'
import { COLORS,FACTIONS,SECTORS,LICENSE } from '../game/catalog'
import { endpointEligible, endpointUsed } from '../game/pivots'
import { SCALE, forecast, serviceRate } from '../game/economy'
import {
  availableProgram,
  programOptions,
  programTitle,
  communityJobs,
  fitProject,
  apiDayBonus,
  apiAdoptions,
  ecosystemCoverage,
  ecosystemUsers,
  proposal,
  SERVICES,
  serviceKeys,
  openRewards,
  developerApi,
  projectAdoptions,
  API_DAY_RULE,
  PROJECT_REWARD,
  trialRate,
} from '../game/programs'
import type { Company, Model, Service, CommunityJob } from '../game/types'
import { turnLabel, yearsSince } from '../game/history'
import { Act, Jump, useGame } from './game'
import { Brand, CompanyLabel, mark, money,n1,signed, SectorName, Section, Term, Tooltip } from './common'
import './programs.css'

const icons={free:Users,priority:BriefcaseBusiness,support:CodeXml}
const audience={free:'搜索、创意 · 商业 API',priority:'工业、企业、科研 · 商业 API',support:'所有领域 · 开源托管'}
function Option({m,service,endpoint}:{m:Model;service:Service;endpoint?:true}){
 const {g,me,fx,undo,orders}=useGame()
 const current=me.program?.sector===m.sector && me.program.service===service && me.program.endpoint===endpoint
 const pending=orders.findIndex(a=>a.kind==='program')
 const terms=SERVICES[service]
 const pro=service==='priority'&&me.faction===4&&m.certified&&m.sector>=3
 const extra=endpoint?{endpoint:true as const}:{}
 const variant:Company={...me,program:current?undefined:{sector:m.sector,service,start:g.turn,...extra}}
 const alt=g.finish?fx:forecast(g,variant)
 const change=alt.profit-fx.profit
 const sold=fx.sales.find(s=>s.id===m.id)!.units
 const next=alt.sales.find(s=>s.id===m.id)!.units
 const wanted=current?'off':service
 return <div className={'program-option'+(current?' active':'')} data-program={(endpoint?'endpoint':wanted)+'-'+m.sector} style={mark(COLORS[m.sector])}>
   <div className="stack tight">
    <div className="flow"><SectorName i={m.sector} short/><b>{m.name}{endpoint&&' · 高级托管'}</b>{current&&<em className="pill mint"><Check size={12}/> 执行中</em>}</div>
    {service==='free'?<>
      <small>{LICENSE[m.license].name}　报价 ¥{m.price}</small>
      <small>收入 ¥{(m.price*trialRate(me.faction,me.pivot)).toLocaleString('zh-CN')}/次{m.provider!==undefined&&'（分成前）'}　成本 ¥{n1(serviceRate(m,fx))}/次</small>
    </>:<small>{LICENSE[m.license].name}　¥{m.price}　{service==='priority'?'专享价 ¥'+n1(m.price*(pro?1.25:1.15)):'维护 '+me.opened.filter(x=>x.sector===m.sector).length+' 个版本'}</small>}
    {endpoint&&<small className="mint">剩 {endpointUsed(g,m,g.turn-1)?2:1} 轮　收入 ¥{(m.price*0.82).toLocaleString('zh-CN')}/次　预留 2 点算力</small>}
    {pro&&<small className="mint"><Term id="proWorkflow" />　单价 +25%<br />额外预留 {me.pivot===1&&m.sector===4?1:2} 点算力<br />多留住上轮 15% 的客户</small>}
   </div>
   {!g.finish&&<>
    <div className="program-impact flow">
      <div><small>{current?'停止后':me.program?'改选后':'开启后'}用户数</small><div>{n1(sold)} → {n1(next)} 万</div></div>
      <div><small>营业利润变化</small><div><b className={change<0?'danger':'mint'}>{signed(change)}M</b></div></div>
    </div>
    {current&&pending>=0?<button className="minor" onClick={()=>undo(pending)}>撤销</button>:
    <Act a={{kind:'program',service:wanted,sector:m.sector,...(!current&&extra)}} small>{current?'停止':me.program?'改选':'开启'}{!current&&' · '+terms.cost+'M'}</Act>}
   </>}
 </div>
}

function ServicePanel({service,fits}:{service:Service;fits:Model[]}){
 const {me,go}=useGame()
 const Icon=icons[service],terms=SERVICES[service]
 const rate=trialRate(me.faction,me.pivot)
 return <section className="panel stack tight">
   <div className="spread"><h3 className="inline"><Icon size={19} className="mint"/>{programTitle(me,service)}</h3><small>{service==='support' && <><Term id="openHosting" /> · </>}{terms.cost}M / 轮</small></div>
   <p>{service==='free' ? <>按报价的 {n1(rate*100)}% 收费，更容易吸引用户。每次服务的成本不变。</>
     : service==='priority' ? (me.faction===4 ? '单价 +15%，专业工作流改为 +25%' : '单价 +15%') : '社区评分 +6 · 设备上限 +1 档'}{' '}
     <Tooltip title={programTitle(me,service)+'规则'}>
       {service==='free' && me.faction===0
         ? '所有领域的商业 API 均可开启。若产品独占本领域销量榜首，你在该领域的品牌值提高 6 点，整个领域下轮的需求增加 15%。每个产业阶段限一次。'
         : terms.description}
       {service==='free'&&' 调用次数越多，服务总成本就越高。'}
       {service==='priority'&&me.faction===4&&' 已认证的办公或编程 API 自动升级为专业工作流，单价改为提高 25%。'}
       {service==='support'&&me.faction===15&&me.pivot===1&&' 社区采用你的在售开源模型，或同行用它训练新模型后，接下来两轮可以开启高级托管。每次入选或衍生都能续期，仍只占一个专项名额。到期后恢复普通维护。'}
     </Tooltip>
   </p>
   {service==='free'&&!fits.length&&<small>例如，报价 ¥10，开启后每次收 ¥{n1(10*rate)}。</small>}
   {service==='support'&&fits.filter(m=>endpointEligible(me,m)).map(m=><Option m={m} service={service} key={'host-'+m.id} endpoint/>)}
   {fits.length?fits.map(m=><Option m={m} service={service} key={m.id}/>):<button className="link program-start" onClick={()=>go('model','editor',service==='priority'?3:1)}>{service==='free' && me.faction===0?'所有领域 · 商业 API':audience[service]} <ChevronRight size={15}/></button>}
   {service==='support'&&fits.length>0&&<Jump to="business" tab="community">查看社区需求</Jump>}
 </section>
}

function ProgramStatus(){
 const {g,me,orders,undo,fx}=useGame()
 const active=me.program
 const pending=orders.findIndex(a=>a.kind==='program')
 return (
 <section className="panel stack">
   <div className="spread">
     <h3>公司专项 {active ? 1 : 0} / 1 <Tooltip title="专项计划规则">每家公司同时只能执行一项专项计划。计划当轮生效，费用计入维护费。公开体验、免费体验和企业专享带来的吸引力加成会随连续服务时间提升，满 1 年后不再增加。换代时沿用原许可，计划就会延续。更换许可或下架产品会终止计划。</Tooltip></h3>
     <strong className="mint">{active?money(SERVICES[active.service].cost):'0M'} / 轮</strong>
   </div>
   {active&&<div className="inset stack tight"><b><SectorName i={active.sector} short/> · {programTitle(me,active.service,active.endpoint)}</b><small>始于 {turnLabel(g,active.start)}{active.service!=='support'&&active.start<g.turn&&' · 已连续服务 '+n1(yearsSince(g,active.start))+' 年'}</small></div>}
   {pending>=0&&<button className="minor" onClick={()=>undo(pending)}>撤销本轮变更</button>}
   <div className="spread"><span>{g.finish?'末轮利润':'预计公司利润'}</span><b className={fx.profit<0?'danger':'mint'}>{signed(fx.profit)}M</b></div>
 </section>
 )
}

export function ProductPrograms({m}:{m:Model}){
 const {me,orders,undo}=useGame()
 const active=me.program
 const replacing=active&&active.sector!==m.sector
 const stopped=orders.findIndex(a=>a.kind==='program'&&a.service==='off'&&a.sector===m.sector)
 const options=programOptions(me,m.sector)
 if(!options.length)return <small>这款产品没有可用的专项计划。</small>
 return <>
   <small className={replacing?'amber':''}>
     {replacing && '改选后将停止' + SECTORS[active.sector].name + '的「' + programTitle(me,active.service,active.endpoint) + '」。'}全公司限一项。
   </small>
   {stopped>=0&&<button className="minor" onClick={()=>undo(stopped)}>恢复计划</button>}
   {options.map(service=><ServicePanel key={service} service={service} fits={[m]}/>)}
 </>
}

export function Programs(){
 const {g,me,go}=useGame()
 const rivals=g.companies.filter(c=>c.id!==me.id&&c.program)
 return <div className="market-grid program-page">
  <div className="stack">
    {serviceKeys.map(service=><ServicePanel key={service} service={service}
      fits={me.models.filter(m=>programOptions(me,m.sector).includes(service))}/>)}
  </div>
  <div className="stack">
    <ProgramStatus/>
    <Section title="同行动向" extra={<small>{rivals.length} 家执行中</small>}>
      {rivals.length?rivals.map(c=><button className="program-rival" key={c.id} onClick={()=>go('market','sales',c.program!.sector)}>
        <CompanyLabel c={c} size={24}/><small>{SECTORS[c.program!.sector].short} · {programTitle(c,c.program!.service,c.program!.endpoint)}</small>
      </button>):<p>还没有同行公布专项计划。</p>}
    </Section>
  </div>
 </div>
}
function Job({job}:{job:CommunityJob}){
 const {g,me,plan,go}=useGame()
 const event=plan.rows.find(x=>x.action.kind==='meetup')?.action
 const meet=event?.kind==='meetup'
 const recommend=meet?event.recommend:undefined
 const proposals=g.companies.flatMap(c=>{
    const pick=proposal(g,c.id===me.id?me:c,job,c.id===me.id&&meet,recommend)
    return pick?[{...pick,c:c.id===me.id?me:c}]:[]
 }).sort((a,b)=>b.value-a.value)
 const own=proposals.find(x=>x.c.id===me.id)
 const ready=availableProgram(me,job.sector)==='support'
 const top=proposals[0]
 const api=me.models.find(m=>developerApi(m)&&m.sector===job.sector)
 const invite=!meet && api && proposal(g,me,job,true)
 const count=g.companies[me.id].opened.some(m=>m.sector===job.sector)||!!api
 return <section className="panel stack tight" style={mark(COLORS[job.sector])}>
   <div className="spread"><h3>{job.name}</h3><SectorName i={job.sector}/></div>
   <small>设备上限 {SCALE[job.limit]}　·　效率权重 {Math.round(job.weight*100)}%　·　{proposals.length} 家入围</small>
   {top?<div className="inset stack tight">
    {proposals.filter((x,i)=>i<2||x===own||x.model.id===recommend).map(x=><div className="project-score" key={x.c.id} style={mark(FACTIONS[x.c.faction].color)}>
     <Brand f={x.c.faction} size={24}/><div><b>{x.model.name} {x===own&&' · 我'}</b>
     <small>{x.c.name}　{SCALE[x.model.size]} · {developerApi(x.model)?'API':'开源'}{x.supported&&' · 已维护'}{x.c.center==='hub'&&' · 开发者中心'}{x===own&&meet&&' · 开发者日'}{x.model.id===recommend&&' · 已推荐'}</small></div>
     <span className="color">{x.value} 分</span>
    </div>)}
   </div>:<p>暂无符合设备要求的参选版本。</p>}
   {invite && invite.model===api && <small className="mint">{api.name} · {me.nextMeet>g.turn?'开发者日还需筹备 ' + (me.nextMeet - g.turn) + ' 轮':'本轮举办开发者日可参选，预计 '+invite.value+' 分'}</small>}
   <div className="spread">
    <small className={own&&own.value===top.value?'mint':''}>{own?own.value===top.value?'你的版本暂列第一':'距离首位 '+n1(top.value-own.value)+' 分':invite && invite.model===api?'商业 API 待参选':count?'模型过大，设备无法运行':'你的公司尚无可用版本'}</small>
    {ready?<Jump to="market" tab="portfolio" index={job.sector}>开源维护</Jump>:<button className="link" onClick={()=>go('model','editor',job.sector)}>设计新模型 <ChevronRight size={15}/></button>}
   </div>
 </section>
}
function Meetup() {
  const { g, me, plan, undo } = useGame()
  const [choice, setChoice] = useState('')
  const hub = me.faction === 15 && me.pivot === 0
  const options = hub ? communityJobs(g).flatMap(job => g.companies.flatMap(c =>
    c.opened.flatMap(m => {
      const score = fitProject(g, c.id === me.id ? me : c, m, job, c.id === me.id, m.id)
      return score ? [{ id: m.id, title: SECTORS[m.sector].short + ' · ' + c.name + ' / ' + m.name + ' · ' + score.value + ' 分' }] : []
    }))) : []
  const row = plan.rows.find(r => r.action.kind === 'meetup')
  const pending = row?.action
  const cost = row ? -row.cash : meetupCost(me)
  const recommend = pending?.kind === 'meetup' ? pending.recommend : options.find(x => x.id === choice)?.id
  const entrants = communityJobs(g).flatMap(job => {
    const pick = proposal(g, me, job, true, recommend)
    return pick && developerApi(pick.model) ? [SECTORS[job.sector].short] : []
  })
  return <>
    <p>花费 {cost}M · 生态分 +2.5 · 声誉 +2 · 社区评分 +3 · 下轮不能举办{' '}
      <Tooltip title="开发者日规则">开源模型从开放权重的下一轮起自动参选。自研商业 API 仅在活动当轮参选，入选后该版本的用户计入生态。新版 API 须重新接入。{API_DAY_RULE}</Tooltip>
    </p>
    {me.models.some(developerApi) && <small>
      {entrants.length ? `本轮可送选 API · ${entrants.join('、')}。API 入选，生态分 +${apiDayBonus(me)}（每场限一次）。` : '本轮暂无可入围的自研 API'}
    </small>}
    {me.faction === 15 && me.pivot >= 0 && (
      <small className={cost < METRIC.meetup ? 'mint' : ''}>
        {cost < METRIC.meetup ? '本次抵扣 ' + (METRIC.meetup - cost) + 'M' : '社区采用或同行衍生后可省 ' + MEETUP_SAVING + 'M'}{' '}
        <Tooltip title="开发者日优惠">社区采用你的开源模型，或同行用它训练新模型，你下次办活动就能省 {MEETUP_SAVING}M。{hub && '推荐的同行模型入选也能获得优惠。'}优惠不叠加。</Tooltip>
      </small>
    )}
    {hub && <>
      <small>推荐同行模型入选 · 科研 +2 · 生态分 +1 · 下次省 {MEETUP_SAVING}M{' '}
        <Tooltip title="开发者日推荐">推荐一个已开放权重的版本，评选时该版本因发布较早所扣的分数减半，设备上限放宽一档。推荐同行模型入选时，你获得推荐奖励，采用次数仍计给原作者。</Tooltip>
      </small>
      <select style={{minWidth:0,maxWidth:'100%'}} aria-label="开发者日推荐模型" value={recommend ?? ''} disabled={!!pending || !options.length}
        onChange={e => setChoice(e.target.value)}>
        <option value="">{options.length ? '本次不推荐' : '暂无符合项目要求的版本'}</option>
        {options.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}
      </select>
    </>}
    {row ? <div className="spread">
      <b className="mint" role="status">活动已列入计划</b>
      <button className="minor" onClick={() => undo(plan.rows.indexOf(row))}>撤销活动</button>
    </div> : <Act primary a={{ kind: 'meetup', ...(recommend && { recommend }) }}>举办活动</Act>}
  </>
}

export function Community(){
 const {g,me}=useGame()
 const { community, research, peer, peerResearch } = openRewards(me)
 const recent=[...(g.community||[])].reverse().slice(0,12)
 const jobs=g.finish?[]:communityJobs(g)
 return <div className="cols two program-page">
   <div className="stack">
    {!g.finish&&<section className="panel stack tight">
      <h3>开发者日</h3>
      <Meetup/>
    </section>}
    <section className="panel stack tight">
      <div className="spread flow"><h3 className="inline"><Globe2 className="mint" size={19}/> 开发者项目
        <Tooltip title="社区评选规则">
          每个项目每家公司只取评分最高的版本。按任务表现、效率和版本新旧评选，每轮选一个模型，同分抽签。私有部署和代为托管的产品不参选。
          <br />开发者中心让设备上限放宽一档，开源维护仅给开源版本再放宽一档。版本按发布时间每年扣 2.4 分，最多扣 20 分。结算时计入本轮开发者日的加分。
          <br />开源入选获 {research} 科研和 {community} 生态分。自研 API 每次接入获 {PROJECT_REWARD.research} 科研和 {PROJECT_REWARD.community} 生态分，该版本用户计入生态。{API_DAY_RULE}
          <br />开源采用和 API 接入每满 4 次，计 1 次衍生成就。累计获选 12 次可获得「开发者之选」。
        </Tooltip>
      </h3>
      <Jump to="market" tab="programs">开源维护 +6 分</Jump></div>
      <small>开源权重从下轮起自动参选。自研商业 API 只在开发者日参选。</small>
    </section>
    {jobs.map(job=><Job key={job.sector} job={job}/>)}
    {!jobs.length&&!g.finish&&<section className="panel"><p>首批项目下轮公布。可先发布开源模型或商业 API。</p><Jump to="model" tab="editor">发布模型</Jump></section>}
   </div>
   <div className="stack">
    <Section title="社区足迹">
      <div className="spread rule">
        <span><Term id="openWeights" /></span>
        <b>{me.openCount}</b>
      </div>
      <div className="spread rule">
        <span>同行衍生</span>
        <b>{me.forks}</b>
      </div>
      <div className="spread rule">
        <span>开源采用</span>
        <b>{me.communityForks || 0}</b>
      </div>
      <div className="spread rule">
        <span>API 接入次数</span>
        <b>{apiAdoptions(me)}</b>
      </div>
      <div className="spread rule">
        <span>生态覆盖领域</span>
        <b>{ecosystemCoverage(me)} / 5</b>
      </div>
      <div className="spread rule">
        <span>{g.finish ? '末轮' : '上轮'}生态用户</span>
        <b>{n1(ecosystemUsers(g.companies[me.id]))} 万</b>
      </div>
      <div className="spread rule">
        <span>采用外部权重</span>
        <b>{me.licensed}</b>
      </div>
      <div className="spread rule">
        <span>累计生态</span>
        <b>{me.eco}</b>
      </div>
      <p className="fine">
        每次同行衍生 · 生态分 +{peer} · 声誉 +0.5{peerResearch > 0 && ' · 科研 +1'}{' '}
        <Tooltip title="同行衍生奖励">你开放权重后，同行从下一轮起就能用它训练新模型。同行每发布一款基于这些权重的衍生模型，你就能获得奖励。你的开源模型仍可收取托管费用。</Tooltip>
      </p>
      <div className="spread">
        <Jump to="model" tab="library">浏览开放权重</Jump>
        <Jump to="market" tab="portfolio">管理在售产品</Jump>
      </div>
    </Section>
    <section className="panel stack tight">
      <h3 className="inline"><Network size={17}/> 开发者网络</h3>
      <div className="project-rank"><small>公司</small><small>衍生</small><small>项目</small></div>
      {[...g.companies].sort((a,b)=>projectAdoptions(b)-projectAdoptions(a)||b.forks-a.forks).map(c=><div className="project-rank" key={c.id}><CompanyLabel c={c} me={me.id} size={24}/><b>{c.forks}</b><b className="mint">{projectAdoptions(c)}</b></div>)}
    </section>
    {recent.length>0&&<Section title="最近入选">
     {recent.map(x=>{
       const c=g.companies[x.owner],m=(x.api?[...c.models,...c.retired]:c.opened).find(a=>a.id===x.model)
       return <div className="project-score" key={x.turn+'-'+x.sector} style={mark(FACTIONS[c.faction].color)}><Brand size={22} f={c.faction}/><div><b>{x.name}</b><small>{m?.name||c.name} · {x.api?'API 接入':'开源采用'} · {turnLabel(g,x.turn)}</small></div><span className="color">{x.value}</span></div>
     })}
    </Section>}
   </div>
 </div>
}
