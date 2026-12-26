import type { Company, Match, Design } from './types'
import { LAST_REAL, yearOf, turnsPerYear } from './history'
import { FACTIONS } from './catalog'

// 按产品系列维护候选；小数 .5 表示下半年。赛道可用于偏好排序，型号不参与能力计算。
type Edition = [number, string, number?, number?]
export const FAMILIES: Edition[][] = [
 [
  [2018,'GPT'],[2019,'GPT-2'],[2020,'GPT-3'],[2021.5,'Codex',4],[2022.5,'ChatGPT',1],[2022.5,'GPT-3.5'],
  [2023,'GPT-4'],[2023.5,'GPT-4 Turbo'],[2024,'GPT-4o'],[2024.5,'GPT-4o mini',undefined,0],
  [2024.5,'o1-mini',4,1],[2024.5,'o1',4,3],[2025,'o3-mini',4,1],[2025,'o3',4,3],[2025,'GPT-4.1'],
  [2025.5,'GPT-5'],[2025.5,'GPT-5 mini',undefined,0],[2026,'GPT-5.4'],[2026.5,'GPT-6.3 Astra']
 ],
 [
  [2016,'AlphaGo',4],[2018.5,'BERT',1],[2020.5,'AlphaFold',4],[2023.5,'Gemini Pro'],
  [2024,'Gemini 1.5 Flash',undefined,1],[2024,'Gemini 1.5 Pro',undefined,3],
  [2025,'Gemini 2.5 Pro',undefined,3],[2025,'Gemini 2.5 Flash',undefined,1],[2025,'Gemini 2.5 Flash-Lite',undefined,0],
  [2026,'Gemini 3.1 Pro'],[2026.5,'Gemini 4 Neon']
 ],
 [[2023,'LLaMA'],[2023.5,'Llama 2'],[2023.5,'Code Llama',4],[2024,'Llama 3'],[2024.5,'Llama 3.1'],[2024.5,'Llama 3.2',0],[2025,'Llama 4 Scout',undefined,1],[2025,'Llama 4 Maverick',undefined,3],[2026.5,'Muse Wonder',4]],
 [[2024,'Nemotron-4'],[2025.5,'Nemotron 3 Nano',undefined,0],[2026,'Nemotron 3 Super',undefined,2]],
 [[2023,'Claude'],[2023.5,'Claude 2'],[2024,'Claude 3 Haiku',undefined,0],[2024,'Claude 3 Opus',undefined,3],
 [2024,'Claude 3.5 Sonnet',undefined,2],[2024.5,'Claude 3.5 Haiku',undefined,0],
 [2025,'Claude Sonnet 4',undefined,2],[2025,'Claude Opus 4',undefined,3],[2025.5,'Claude Haiku 4.5',undefined,0],
 [2026,'Claude Opus 4.6',undefined,3],[2026.5,'Claude Sonnet 5.6',undefined,1],[2026.5,'Claude Opus 5.6',undefined,3]],
 [[2023.5,'DeepSeek Coder',4],[2023.5,'DeepSeek LLM'],[2024,'DeepSeek-V2'],[2024,'DeepSeek-Coder-V2',4],
 [2024.5,'DeepSeek-V3'],[2025,'DeepSeek-R1',4],[2025,'DeepSeek-V3-0324'],[2025.5,'DeepSeek-V3.2'],
 [2026,'DeepSeek-V4-Flash',undefined,1],[2026,'DeepSeek-V4-Pro',undefined,3],[2026.5,'DeepSeek-V4.1-Flash',undefined,1],
 [2026.5,'DeepSeek-V4.1-Flash-1214',4]],
 [[2023,'通义千问'],[2023.5,'Qwen-VL',0],[2024,'Qwen1.5'],[2024.5,'Qwen2.5'],[2024.5,'Qwen2.5-Coder',4],
 [2025,'Qwen2.5-Omni',2],[2025,'Qwen3'],[2025.5,'Qwen3-Coder',4],[2026.5,'Qwen3.8']],
 [[2023.5,'Mistral 7B',undefined,1],[2024,'Mistral Large',undefined,3],[2025,'Mistral Small 3.1',undefined,1]],
 [[2023,'文心一言',1],[2023.5,'文心大模型 4.0'],[2025,'文心 4.5']],
 [[2023.5,'腾讯混元'],[2025,'混元 3D 2.0',2]],
 [[2024,'豆包'],[2025,'Seedream 3.0',2],[2025,'Seedance 1.0',2]],
 [[2023,'ChatGLM'],[2024,'GLM-4'],[2025.5,'GLM-4.5']],
 [[2023.5,'盘古 3.0'],[2023.5,'盘古气象',4]],
 [[2022,'GitHub Copilot',4],[2023,'Microsoft 365 Copilot',3],[2023.5,'Microsoft Copilot',1],[2026.5,'Copilot Code',4]],
 [[2023.5,'Grok'],[2024,'Grok-1'],[2025,'Grok 3'],[2025.5,'Grok 4'],[2025.5,'Grok 4.1']],
 [[2024.5,'SmolLM'],[2024.5,'SmolLM2']],
 [[2023.5,'Kimi'],[2025,'Kimi k1.5'],[2025.5,'Kimi K2']],
 [[2025,'MiniMax-01'],[2025,'MiniMax-Speech',2]],
 [[2022.5,'Stable Diffusion',2],[2023.5,'SDXL 1.0',2],[2024.5,'Stable Diffusion 3.5',2]],
 [[2024,'AFM-on-device',undefined,0],[2024,'AFM-server',undefined,3]],
 [[2024.5,'Granite 3.0']],
 [[2024.5,'Amazon Nova Micro',undefined,0],[2024.5,'Amazon Nova Lite',undefined,1],[2024.5,'Amazon Nova Pro',undefined,3]],
 [[2024,'Command R'],[2025,'Command A']],
 [[2025,'Sonar',1],[2025,'Sonar Pro',1,3]],
 [[2023,'Gen-2',2],[2024,'Gen-3 Alpha',2]],
 [[2023.5,'商量 SenseChat',1],[2024,'日日新 5.0']],
 [[2023,'讯飞星火'],[2024,'讯飞星火 V4.0']],
 [[2024,'可灵',2],[2025,'可灵 2.0',2]],
 [[2025,'MiMo'],[2025,'MiMo-VL',0],[2025.5,'MiMo-V2-Flash'],[2026,'MiMo-V2.5-Pro',undefined,3]],
 [[2023.5,'Baichuan 2'],[2025,'Baichuan-M1',4]],
]

// 在同一代产品里给不同团队留出可辨认的系列。早期项目、细分款和后续世代沿用各自团队的命名习惯。
const LABS = ['OpenAI','Google Brain','FAIR','NVIDIA','Anthropic','DeepSeek','阿里','Mistral','百度','腾讯','字节','智谱','华为','Microsoft','xAI','Hugging Face','月之暗面','MiniMax','Stability','Apple','Watson','Amazon','Cohere','Perplexity','Runway','商汤','讯飞','快手','小米','百川']
const role=['Vision','Chat','Studio','Work','Code']
const cnRole=['视界','问答','画境','智办','智算']
const zh=(name:string)=>/[\u4e00-\u9fff]/.test(name)
type Brief = Pick<Design,'size'|'sector'>
function nextSeries(f:number, d:Brief, years:number) {
 const {size,sector}=d
 const small=size<2, code=sector===4, vision=sector===0||sector===2
 const v=Math.ceil(years/2)
 const tier=['Nano','Lite','Pro','Ultra'][size]
 const label=['轻量版','标准版','专业版','旗舰版'][size]
 switch(f){
  case 0:return code?'o'+(4+v)+(small?'-mini':''):'GPT-'+(6+v)+[' nano',' mini','',' Pro'][size]
  case 1:return 'Gemini '+(4+v)+' '+['Flash-Lite','Flash','Pro','Ultra'][size]
  case 2:return sector===4?'Muse Code '+v:'Llama '+(4+v)+' '+['Swift','Scout','Atlas','Maverick'][size]
  case 3:return 'Nemotron '+(3+v)+' '+['Nano','Edge','Super','Ultra'][size]
  case 4:return 'Claude '+['Haiku','Sonnet','Sonnet','Opus'][size]+' '+(5+v)+(years%2? '':'.5')
  case 5:return (code?'DeepSeek-R'+(1+v):'DeepSeek-V'+(4+v))+(small?'-Flash':size===3?'-Pro':'')
  case 6:return 'Qwen'+(3+v)+(vision?'-VL':code?'-Coder':'')+['-Flash','','-Plus','-Max'][size]
  case 7:return ['Ministral','Mistral Small','Mistral Medium','Mistral Large'][size]+' '+(4+v)
  case 8:return '文心 '+(5+v)+'.0 '+tier
  case 9:return (vision?'混元视觉':'混元')+' '+(3+v)+'.0 '+tier
  case 10:return (sector===2?'Seedance ':sector===0?'Seedream ':'豆包 ')+(2+v)+'.0 '+tier
  case 11:return 'GLM-'+(5+v)+(small?'-Flash':vision?'V':'')
  case 12:return '盘古 '+(6+v)+'.0 '+cnRole[sector]
  case 13:return (code?'GitHub Copilot ':sector===3?'M365 Copilot ':'Copilot ')+tier+' '+v
  case 14:return 'Grok '+(5+v)+(small?' Fast':size===3?' Heavy':'')
  case 15:return (vision?'SmolVLM':'SmolLM')+(3+v)+'-'+tier
  case 16:return 'Kimi K'+(2+v)+(code?' Thinking':small?' Turbo':'')
  case 17:return 'MiniMax-'+(vision?'Image-':'M')+(3+v)+(small?'-Fast':'')
  case 18:return (vision?'Stable Diffusion ':'Stable LM ')+(4+v)+(small?' Turbo':' XL')
  case 19:return 'AFM-'+(small?'on-device':'server')+' '+(3+v)
  case 20:return 'Granite '+(4+v)+(code?' Code':'')+' '+tier
  case 21:return 'Amazon Nova '+(2+v)+' '+['Micro','Lite','Pro','Premier'][size]
  case 22:return 'Command '+(code?'Code':small?'R':'A')+(size===3?'+':'')+' '+v
  case 23:return 'Sonar '+(code?'Reasoning ':'')+(small?'Fast':'Pro')+' '+v
  case 24:return 'Gen-'+(5+v)+(small?' Turbo':' Alpha')
  case 25:return '日日新 '+(6+v)+'.0 '+label
  case 26:return '讯飞星火 X'+(2+v)+' '+tier
  case 27:return '可灵 '+(3+v)+'.0 '+label
  case 28:return 'MiMo-'+(vision?'VL-':'')+'V'+(2+v)+'-'+(small?'Flash':'Pro')
  default:return 'Baichuan-'+(code?'M':'')+(3+v)+(small?'-Lite':'')
 }
}
function suffix(s:string,piece:string){
 const limit=24-piece.length
 if(s.length<=limit)return s+piece
 const brief=s.replace(/ (Mini|Max|Lite|Pro|Ultra)$/,'')
 if(brief.length<=limit)return brief+piece
 return brief.substring(0,limit).replace(/[-·. ]+$/,'')+piece
}
function modelDate(g:Match){
 const year = yearOf(g),
   speed = turnsPerYear(g)
 return year+(speed===1 || (g.turn%speed+1)*2>speed?0.5:0)
}
// 从公司自己的产品历史中去重，包括先前下架的版本和本轮已排入的计划。
export function suggestNames(g:Match,c:Company,d:Brief) {
 const year=yearOf(g),time=modelDate(g), f=c.faction
 const past=new Set([...c.models,...c.retired].map(m=>m.name))
 const {size,sector}=d
 const candidates=FAMILIES[f].filter(([t,,s])=>t<=time&&(s===undefined||s===sector))
 const rating=([t,,s,n]:Edition)=> (time-t)*3+(s===sector?-1.9:0)+(n===undefined?0.2:Math.abs(n-size)*1.25)
 const names=candidates.slice().reverse().sort((a,b)=>rating(a)-rating(b)).map(x=>x[1])
 const lab=LABS[f]
 const date =
   String(year).slice(-2) + String((12 * ((g.turn % turnsPerYear(g)) + 1)) / turnsPerYear(g)).padStart(2, '0')
 const suffixTier=[' Mini','',' Pro',' Max'][size]
 const base=zh(lab)?lab+'·'+cnRole[sector]:lab+' '+role[sector]
 const early=suffix(base,suffixTier)
 const family=FACTIONS[f].models
 const focus=zh(family)?family+'·'+cnRole[sector]:family+' '+role[sector]
 const future=year>LAST_REAL
 const primary=future?nextSeries(f,d,year-LAST_REAL):names[0]||early
 const themed=names.length||future?suffix(focus,suffixTier):early
 const options=new Set<string>()
 function add(value:string){
   if(value&&!past.has(value)&&value.length<=24)options.add(value)
 }
 add(primary)
 if(!future){
  for(const e of candidates.filter(([t])=>t>=year-0.5).reverse())add(e[1])
 }
 add(themed)
 add(suffix(primary,'-'+date))
 add(suffix(themed,'-'+date))
 if(!names.length&&!future)add(base+' XL')
 if(!future)for(const m of names)add(m)
 if(options.size<3)add(suffix(base,' v'+(c.count+1)))
 if(!options.size){
  let id=c.count+1
  while(!options.size)add(suffix(themed,' v'+(++id)))
 }
 return Array.from(options)
}
export const suggestedName=(g:Match,c:Company,d:Brief)=>suggestNames(g,c,d)[0]
