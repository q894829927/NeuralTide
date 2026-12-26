import { test } from 'node:test'
import assert from 'node:assert/strict'
import { archiveMatch,replayTurn,takeOver, annualStandings,MILESTONES,ROSTER,CAMPAIGNS,ENTRY, type Behavior, type Notebook } from '../src/game/chronicle'
import { resolve } from '../src/game/engine'
import { preview } from '../src/game/plan'
import { botOrders } from '../src/game/bot'
import { yearOf } from '../src/game/history'
import { summarize } from '../src/game/legacy'
import { compare,top,summary } from './history'
test('年代开局的前史只用正式行动。按经营方式重演，年末数据与对照实验吻合',()=>{
 const seed='复现 · 史料'
 const origin=archiveMatch(seed),before=JSON.stringify(origin)
 const batch=compare(seed)
 assert.equal(MILESTONES.length,65)
 assert.deepEqual(origin.companies.map(x=>x.faction),ROSTER)
 for(const row of [...MILESTONES,...CAMPAIGNS]){
  assert.ok(ROSTER.includes(row.faction))
  assert.equal(new URL(row.url).protocol,'https:')
 }
 for(const mode of ['history','strategy','hold','entry','auto'] as Behavior[]){
   let g=origin
   const book:Notebook=[]
   while(g.turn<30){
    const {plans,next}=replayTurn(g,mode,book)
    if(mode==='entry')for(const [i,c] of g.companies.entries()){
     if(yearOf(g)+g.turn%2/2<(ENTRY[c.faction]||2012))assert.deepEqual(plans[i],[])
    }
    assert.ok(plans.every((plan,i)=>!preview(g,i,plan).error))
    if(mode==='history')assert.deepEqual(next,resolve(g,plans))
    if(next.turn===28||next.turn===30){
       const expected=mode==='hold'?(next.turn===28?batch.history.y25:batch.history.hold!):batch[mode][next.turn===28?'y25':'y26']
       const {peer,external,yearly,outside,...same}=expected
       assert.deepEqual(annualStandings(next,g),same)
       assert.ok(outside>=0)
       same.cards.forEach((n,i)=>{
        assert.ok(yearly[i]<=n)
        assert.equal(n,peer[i]+external[i])
        assert.equal(same.allForks[i],same.forks[i]+same.community[i])
       })
    }
    g=next
   }
   assert.equal(yearOf(g),2027)
   const keys=MILESTONES.filter(m=>mode!=='auto'&&(mode!=='hold'||m.year<2026))
   assert.equal(book.filter(Boolean).length,keys.length)
   for(const [i,m] of MILESTONES.entries())if(book[i]){
      assert.equal(2012+Math.floor(book[i]!.turn/2),m.year)
      assert.ok(book[i]!.turn%2>=m.half)
   }
 }
 assert.equal(JSON.stringify(origin),before)
})
test('任一席可从同一残局接手。读档、终局与战绩保留原席位，重演保持公司顺序',()=>{
 let g=archiveMatch('SAME-8')
 const book:Notebook=[]
 while(g.turn<30)g=replayTurn(g,'strategy',book).next
 const json=JSON.stringify(g)
 for(const c of g.companies){
   const branch=takeOver(g,c.id,'strategy')
   assert.equal(branch.companies[c.id].name,c.name)
   assert.deepEqual(branch.chosen.filter(x=>!x.bot).map(x=>x.faction),[c.faction])
   assert.deepEqual(branch.companies.map(x=>x.faction),ROSTER)
   assert.equal(branch.companies.filter(x=>!x.bot).length,1)
   assert.deepEqual(branch.handoff,{seat:c.id,mode:'strategy',year:2026})
   let restored=JSON.parse(JSON.stringify(branch)) as typeof branch
   if(c.id===6){
     while(!restored.finish)restored=resolve(restored,restored.companies.map(x=>botOrders(restored,x.id)))
     const record=summarize(restored,c.id,false)
     assert.equal(record.faction,c.faction)
     assert.deepEqual(record.handoff,branch.handoff)
     assert.equal(record.turns,restored.turn-29)
   }
 }
 assert.equal(JSON.stringify(g),json)
})
test('不把并列和没有交易的公司计为独占第一，四项共现要求同一个世界同时领先',()=>{
 assert.equal(top([0,0]),-2)
 assert.equal(top([3,2,3]),-1)
 assert.equal(top([1,2,0]),1)
 const base=compare('判定').auto.y26
 const topAt=(i:number)=>ROSTER.map((_,k)=>Number(i===k))
 const all={...base,units:topAt(2),api:topAt(5),forks:topAt(6),cards:topAt(0)}
 assert.deepEqual(summary([all,{...all,units:topAt(3),api:topAt(1)},{...all,cards:[0,0],forks:[1,1]}]),{leads:[2,2,2,2],all:1,counts:[0,0,2,0,1]})
})
