import {archiveMatch, replayTurn, MILESTONES, ROSTER, type Behavior, type Notebook} from '../src/game/chronicle'
import {annualStandings} from '../src/game/chronicle'
import {basename} from 'node:path'
import {yearOf, LAST_REAL} from '../src/game/history'
import type { Match } from '../src/game/types'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// 一局只存两年的聚合量。定量口径在开始模拟之前固定，统计不参与决策。
const zeros=()=>ROSTER.map(()=>0)
type Hardware={peer:number[];external:number[];outside:number}
function snapshot(g:Match,earlier:Match,previous:number[],hardware:Hardware){
 const measures=annualStandings(g,earlier)
 const {peer,external,outside}=hardware
 for(let i=0;i<measures.cards.length;i++)assert.equal(measures.cards[i],peer[i]+external[i])
 return {...measures,peer:peer.slice(),external:external.slice(),outside,yearly:measures.cards.map((a,i)=>a-previous[i])}
}
const evaluate=(g:Match,policy:Behavior,book:Notebook,hw:Hardware)=>{
 const previous=g.companies.map(c=>c.sold||0)
 const half=yearOf(g)
 const advance=(g:Match)=>{
   const {next}=replayTurn(g,policy,book)
   for(const trade of next.trades||[]){
     if(trade.turn!==g.turn)continue
     if(trade.vendor<0){hw.outside+=trade.quantity;continue}
     assert.notEqual(trade.vendor,trade.buyer)
     const tally=trade.buyer>=0?hw.peer:hw.external
     tally[trade.vendor]+=trade.quantity
   }
   return next
 }
 const earlier=advance(g),end=advance(earlier)
 assert.equal(yearOf(end),half+1)
 return {end,tally:snapshot(end,earlier,previous,hw)}
}
function run(start:Match,mode:Behavior){
 let g=start
 const book:Notebook=[],hw={peer:zeros(),external:zeros(),outside:0}
 while(yearOf(g)<LAST_REAL-1)g=evaluate(g,mode,book,hw).end
 const prev=evaluate(g,mode,book,hw)
 // 这一支复制同局上一个年末状态，全体恢复自由决策 2 轮。
 const hold=mode==='history'?evaluate(prev.end,'auto',[],{peer:hw.peer.slice(),external:hw.external.slice(),outside:hw.outside}).tally:undefined
 const current=evaluate(prev.end,mode,book,hw)
 assert.equal(current.end.turn,30)
 if(mode!=='auto')for(const [i,m] of MILESTONES.entries()){
    assert.ok(book[i],m.name)
    assert.equal(2012+Math.floor(book[i]!.turn/2),m.year)
 }
 const milestones=book.map(x=>x!.state==='done'?1:x!.state==='prior'?2:0).join('')
 return {y25:prev.tally,y26:current.tally,milestones,hold}
}
export function compare(seed:string){
 const start=archiveMatch(seed)
 const before=JSON.stringify(start)
 const auto=run(start,'auto'),history=run(start,'history'),entry=run(start,'entry'),strategy=run(start,'strategy')
 assert.equal(JSON.stringify(start),before)
 return {seed,auto,history,entry,strategy}
}
export type BatchRow = ReturnType<typeof compare>
export type Tally = ReturnType<typeof snapshot>
export const keyNames=['units','api','forks','cards'] as const
export const top=(values:number[])=>{
 const high=Math.max(...values)
 return !high?-2:values.filter(x=>x===high).length>1?-1:values.indexOf(high)
}
export function summary(batch:Tally[]){
 const matches=batch.map(r=>keyNames.map((k,i)=>top(r[k])===ROSTER.indexOf([0,4,6,3][i])))
 return {leads:keyNames.map((_,i)=>matches.filter(x=>x[i]).length),all:matches.filter(r=>r.every(Boolean)).length,counts:[0,1,2,3,4].map(n=>matches.filter(r=>r.filter(Boolean).length===n).length)}
}
if(/^(history|backtest|htrial)[a-z0-9_-]*\.(?:ts|cjs)$/i.test(basename(process.argv[1]||''))){
 const n=Number(process.argv[2]||1),first=Number(process.env.FROM||0)
 const rows=Array.from({length:n},(_,i)=>compare('history-'+(i+first)))
 if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(rows))
 const stats={n,first,auto:summary(rows.map(r=>r.auto.y26)),history:summary(rows.map(r=>r.history.y26)),hold:summary(rows.map(r=>r.history.hold!)),entry:summary(rows.map(r=>r.entry.y26)),strategy:summary(rows.map(r=>r.strategy.y26)),steps:MILESTONES.length}
 console.log(JSON.stringify(stats))
}
