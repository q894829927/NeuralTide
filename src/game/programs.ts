import { endpointEligible } from './pivots'
import { inStudio } from './traits'
import type { Action, Company, CommunityJob, CommunityWin, Match, Model, Plan, Program, Route, Service } from './types'
import {FACTIONS,SECTORS} from './catalog'
import { yearOf, yearsSince } from './history'
import {maxBy,range,round,rng,shuffled,pick,sum} from './math'
import {weightedAccuracy} from './demand'

export const SERVICES:Record<Service,{title:string;cost:number;description:string}>={
 free:{title:'免费体验',cost:1,description:'搜索助手和创意内容可以提供免费版，吸引更多用户。'},
 priority:{title:'企业专享',cost:3,description:'为工业、办公或科研客户提供优先服务，单价提高 15%。提高可靠性和通过认证都能增加吸引力。'},
 support:{title:'开源维护',cost:2,description:'提高在售开源产品的吸引力。你在同一领域开放的所有版本都能获得部署支持，社区采用评分提高 6 分，设备上限放宽一档。'}
}
export const serviceKeys=Object.keys(SERVICES) as Service[]
export function availableProgram(c:Company,sector:number):Service|undefined{
 const m=c.models.find(m=>m.sector===sector)
 if(m?.license==='api')return sector===1||sector===2?'free':'priority'
 if(m?.license==='open')return 'support'
}
export const programTitle = (c: Company, service: Service, endpoint?: true) =>
  endpoint ? '高级托管' : service === 'free' && c.faction === 0 ? '公开体验' : SERVICES[service].title
export function programOptions(c: Company, sector: number): Service[] {
  const mode = availableProgram(c, sector)
  return mode === 'priority' && c.faction === 0 ? ['priority', 'free'] : mode ? [mode] : []
}
export function programReason(c:Company,sector:number,service:Service|'off',endpoint?:true){
 if(endpoint!==undefined&&(endpoint!==true||service!=='support'||!c.models.some(m=>m.sector===sector&&endpointEligible(c,m))))
  return '高级托管需要过去两轮内被社区采用或同行衍生的在售开源版'
 if(!Number.isInteger(sector)||!SECTORS[sector])return '请选择领域'
 if(service==='off')return c.program?.sector===sector?'':'本领域还没有专项计划'
 if(!serviceKeys.includes(service))return '请选择有效方案'
 if(service===c.program?.service&&sector===c.program.sector&&endpoint===c.program.endpoint)return '正在执行'
 if(service==='free' && c.models.some(m=>m.sector===sector && m.pricing==='studio'))return '专业制作锁价期间不能开启免费体验'
 if(!programOptions(c,sector).includes(service))return service==='support'?'需要在售的开源模型':'请选择对应的商业 API'
 return ''
}
export function reconcile(c:Company){
 const p=c.program
 if(p&&!programOptions(c,p.sector).includes(p.service))delete c.program
 else if(p?.endpoint&&!c.models.some(m=>m.sector===p.sector&&endpointEligible(c,m)))
  c.program={service:'support',sector:p.sector,start:p.start}
}
export function programFee(c:Company){return c.program?SERVICES[c.program.service].cost:0}
export function applies(o:Program|undefined,m:Model){
 if(!o||m.sector!==o.sector||m.license!==(o.service==='support'?'open':'api'))return undefined
 return o.service
}
export const trialRate = (faction: number, pivot = -1) => faction === 0 ? (pivot === 1 ? 0.8 : 0.7) : faction === 10 ? 0.75 : 0.55
export function programRate(o: Program | undefined, m: Model, faction: number, pivot = -1) {
  const active = applies(o, m)
  return active === 'free' ? trialRate(faction, pivot) : active === 'priority'
    ? (faction === 4 && m.certified && (m.sector === 3 || m.sector === 4) ? 1.25 : 1.15) : 1
}
export function programAppeal(g:Match,c:Company,m:Model){
 const a=applies(c.program,m)
 if(!a)return 0
 const continuity = Math.min(1, yearsSince(g, c.program!.start))
 if(a==='free')return 0.68+0.27*continuity
 if(a==='priority')return -0.12+Math.min(0.4,m.stat[4]/190)+(m.certified?0.18:0)+0.09*continuity
 return 0.1
}
const PROJECTS=[
 ['工地巡检','车间质检','水下相机','护理机器人'],
 ['乡村图书馆','掌上翻译','无障碍阅读','博物馆导览'],
 ['插画工具','独立动画','游戏配音','音频剪辑'],
 ['政务热线','发票助手','工单分类','会议纪要'],
 ['开源编辑器','单元测试','实验室助手','课堂编程']
]
// 开源权重从次轮起持续参选，开发者日另带上本轮实际在售的自研接口。
export const developerApi = (m: Model) => m.license === 'api' && m.provider === undefined
export const canMeetDevelopers = (c: Company) => c.openCount > 0 || c.models.some(developerApi)
export const ecosystemModel = (m: Model) => m.license === 'open' || (developerApi(m) && !!m.apiAdoptions)

export function ecosystemUsers(c: Company) {
  return sum(c.sales.filter(s => c.models.some(m => m.id === s.id && ecosystemModel(m))).map(s => s.units))
}

// 下架保留接入历史。只查产品原件，开放权重副本不重复计算。
export function apiAdoptions(c: Company) {
  return sum([...c.models, ...c.retired].map(m => m.apiAdoptions ?? 0))
}
export const projectAdoptions = (c: Company) => (c.communityForks ?? 0) + apiAdoptions(c)
export function ecosystemCoverage(c: Company) {
  const sectors = new Set(c.opened.map(m => m.sector))
  for (const m of [...c.models, ...c.retired]) if (m.apiAdoptions) sectors.add(m.sector)
  return sectors.size
}

export function communityJobs(g:Match):CommunityJob[]{
 if(g.turn<=0)return []
 const roll=rng(g.config.seed+'/community/'+g.turn)
 return shuffled(range(5),roll).slice(0,Math.ceil(g.config.seats/2)).map(sector=>({
  sector,name:pick(PROJECTS[sector],roll),limit:Math.floor(roll()*4),weight:pick([0.15,0.3,0.45],roll)
 }))
}
export function recommendedModel(g:Match,id:string) {
 return g.companies.flatMap(c=>c.opened).find(m=>m.id===id)
}
export function fitProject(g:Match,c:Company,m:Model,job:CommunityJob,meet:boolean,recommend?:string){
 if(m.sector!==job.sector)return
 const supported=m.license==='open'&&c.program?.service==='support'&&c.program.sector===job.sector
 const featured = m.license==='open' && recommend===m.id
 if (m.size > job.limit + Number(featured) + Number(supported) + Number(c.center === 'hub') + Number(c.faction === 7 && m.size === 1 && m.license === 'open')) return
 const age = yearsSince(g, m.released)
 const usefulness=weightedAccuracy(g,job.sector,m.stat)*(1-job.weight)+m.stat[3]*job.weight
 const value=round(usefulness-Math.min(20,age*2.4)*(featured?0.5:1)+Number(supported)*6+Number(meet)*3)
 return {value,model:m,supported}
}
export function proposal(g:Match,c:Company,job:CommunityJob,meet=false,recommend?:string){
 const opened = g.companies[c.id].opened
 const candidates = meet ? [...opened, ...c.models.filter(developerApi)] : opened
 const choices=candidates.flatMap(m=>fitProject(g,c,m,job,meet,recommend)??[])
 return maxBy(choices,x=>x.value)
}
// 每个领域只保留一个在售版本。入选触发奖励，档位看本轮计划执行后的全部在售自研商业 API。
const API_DAY_BONUSES = [0, 6, 8, 10, 11, 11]
export const apiDayBonus = (c: Company) => API_DAY_BONUSES[c.models.filter(developerApi).length]
export const API_DAY_RULE = 'API 入选后，按在售自研商业 API 覆盖的领域数奖励生态分，每场一次。' +
  API_DAY_BONUSES.slice(1).map((points, i) => (i + 1) + ' 个 +' + points).join('，') + '。'
export const PROJECT_REWARD = { community: 0.5, research: 1 }
export const openRewards = (c: Company) =>
  c.faction === 15
    ? { peer: 0.8, community: 0.5, research: 2, peerResearch: 1 }
    : { peer: 0.7, ...PROJECT_REWARD, peerResearch: 0 }

export function settleCommunity(g:Match,old:Match,plans:Plan[]){
 const jobs=communityJobs(old)
 if(!jobs.length)return
 const rngTie=rng(g.config.seed+'/project/'+g.turn)
 const current:CommunityWin[]=[]
 const hub=plans.find(p=>p.me.faction===15&&p.me.pivot===0)
 const event=hub?.rows.find(r=>r.action.kind==='meetup')?.action
 const recommend=event?.kind==='meetup'?event.recommend:undefined
 const entrants=plans.map(p=>({c:p.me,meet:p.rows.some(r=>r.action.kind==='meetup')}))
 for(const job of jobs){
  const proposals=entrants.flatMap(({c,meet})=>proposal(old,c,job,meet,recommend)??[])
  const best=maxBy(shuffled(proposals,rngTie),x=>x.value)
  if(!best)continue
  const {model,value}=best
  const c=g.companies[model.owner]
  const api = developerApi(model)
  // 项目数随席位增加，接入奖励每场活动只发一次。
  const bonus = api && !current.some(w => w.owner === c.id && w.api) ? apiDayBonus(c) : 0
  current.push({...job,turn:g.turn,model:model.id,owner:c.id,value,...(api && {api:true as const})})
  if(hub&&recommend===model.id){
   const host=hub.me, report=g.reports[host.id]
   if(host.id!==c.id){
    host.meetupCredit=true
    host.science+=2
    report.science+=2
    host.eco=round(host.eco+1)
   }
   report.lines.push({kind:'good',text:'开发者日推荐的「'+model.name+'」入选'+job.name+'。'+
    (host.id===c.id?'推荐自家模型没有额外奖励。':'采用次数计入 '+c.name+' 名下。你因推荐获得 2 点科研和 1 点生态分，下次开发者日省 6M，优惠不叠加。')})
  }
  // 接入只记在本版本。开源作者的额外科研、托管资格和专属订单仍只认开放权重。
  if (api) model.apiAdoptions = (model.apiAdoptions ?? 0) + 1
  else c.communityForks=(c.communityForks||0)+1
  const { community, research } = api ? PROJECT_REWARD : openRewards(c)
  c.eco = round(c.eco + community + bonus)
  c.science += research
  const r = g.reports[c.id]
  r.science += research
  if (projectAdoptions(c) >= 12 && !c.medals.includes('开发者之选')) {
    c.medals.push('开发者之选')
    r.lines.push({ kind: 'star', text: '里程碑 · 开发者之选' })
  }
  r.lines.push({
    kind: 'good',
    text:
      job.name + (api ? '接入了「' + model.name + '」的商业 API。该版本的用户计入生态。' :
        '项目采用了「' + model.name + '」。你的社区采用次数增加 1 次。') +
      '获得 ' + community + ' 点生态分和 ' + research + ' 点科研。' +
      (bonus ? '本场开发者日有 API 入选，另获 ' + bonus + ' 点生态分，本场只计一次。' : ''),
  })
 }
 if(current.length)g.community=[...(old.community||[]),...current].slice(-40)
}
export function recommendProgram(g:Match,c:Company,route:Route):Action|undefined{
 if(yearOf(g)<2016 && ![0,4,10].includes(c.faction))return
 const active=c.program
 if(c.cash<18)return active?{kind:'program',service:'off',sector:active.sector}:undefined
 if(c.faction===15 && c.pivot===1){
   const host=maxBy(c.models.filter(m=>endpointEligible(c,m)),m=>
     (c.sales.find(s=>s.id===m.id)?.units ?? 0) * m.price)
   if(host){
     if(active?.endpoint && active.sector===host.sector)return
     return {kind:'program',sector:host.sector,service:'support',endpoint:true}
   }
 }
 if (active && yearsSince(g, active.start) < 1) return
 const pickOne = rng(g.config.seed + '/product/' + (yearOf(g) - 2012) + '/' + c.id)
 const opportunities=communityJobs(g)
 const offers=c.models.flatMap(m=>{
   if (inStudio(g, m)) return []
   const mode=c.faction===0 && m.license==='api' && c.cash>=45 && g.expansion?.stage!==g.industry.waves.length ? 'free' : availableProgram(c,m.sector)
   if(!mode)return []
   const home=FACTIONS[c.faction].sector===m.sector
   const recent=c.sales.find(s=>s.sector===m.sector)
   const profit=recent?recent.revenue-recent.service:0
   const weight=mode==='priority'?profit*0.12+Number(!!m.certified)*0.8+(route==='market'||route==='civic'?1.1:0):
         mode==='free'?(m.unit*1.9<m.price&&profit>=0&&c.cash>=([0,10].includes(c.faction)?26:52)?1.2+(route==='market'?0.7:0):-4):
         route==='eco'&&opportunities.some(x=>x.sector===m.sector)?1.8:0
   return [{mode,sector:m.sector,weight:weight+Number(mode==='priority'&&c.faction===4&&m.certified)+Number(home)*0.6+pickOne()*0.8+Number(active?.sector===m.sector)*0.6}]
 })
 const chosen=maxBy(offers,x=>x.weight)
 if(!chosen||chosen.weight<1.65)return active?{kind:'program',sector:active.sector,service:'off'}:undefined
 if(active?.sector!==chosen.sector || active.service!==chosen.mode)return {kind:'program',sector:chosen.sector,service:chosen.mode}
}
