// Independent oracle for tiny histories. Generate orders first, then simulate in a list.
import {check} from './queue.mjs'
import {pathToFileURL} from 'node:url'

function* permutations(todo) {
  if (!todo.length) yield []
  for (const item of todo) {
    for (const rest of permutations(todo.filter(x=>x!==item))) yield [item,...rest]
  }
}

export function replay(calls, order) {
  const active=[]
  for (const i of order) {
    const [, , op, id, priority]=calls[i]
    if (op==='offer') active.push({id,priority})
    else if (!active.length) {
      if (id!==null || op==='take') return false
    } else {
      const pos=active.findIndex(x=>x.id===id)
      if (pos<0 || active.some(t=>t.priority<active[pos].priority)) return false
      if (op!=='peek') active.splice(pos,1)
    }
  }
  return true
}
function possible(calls, order) {
  for (let i=0; i<order.length; i++)
    for (let j=i+1; j<order.length; j++)
      if (calls[order[j]][1]<calls[order[i]][0]) return false
  return true
}
export function brute(calls) {
  for (const p of permutations(calls.map((_,i)=>i)))
    if (possible(calls,p) && replay(calls,p)) return true
  return false
}
export function compare() {
  const stats=[]
  const allOrders=[...permutations([0,1,2,3])]
  for (const bPriority of [1,2]) {
    const row={bPriority,total:0,consistent:0,missStart:0,missEnd:0,missBoth:0,mismatch:0}
    const by=(times,k)=>[0,1,2,3].sort((i,j)=>times[i][k]-times[j][k])
    // Each pair of offsets gives one call's event positions. Ignore backwards pairs.
    for (const a of permutations([1,2,3,4,5,6,7,8])) {
      if (a[0]>a[1] || a[2]>a[3] || a[4]>a[5] || a[6]>a[7]) continue
      const t=[0,2,4,6].map(i=>[a[i],a[i+1]])
      const start=by(t,0), end=by(t,1)
      const orders=allOrders.filter(p=>possible(t,p))
      for (const p of ['a','b',null]) for (const v of ['a','b',null]) {
        const c=[[...t[0],'offer','a',1],[...t[1],'offer','b',bPriority],
                 [...t[2],'poll',p],[...t[3],'peek',v]]
        const legal=orders.some(o=>replay(c,o))
        const result=check(c)
        row.total++
        if (result.legal!==legal || (result.legal &&
            (!possible(c,result.order) || !replay(c,result.order)))) row.mismatch++
        if (legal) {
          row.consistent++
          const first=replay(c,start), last=replay(c,end)
          if (!first) row.missStart++
          if (!last) row.missEnd++
          if (!first && !last) row.missBoth++
        }
      }
    }
    stats.push(row)
  }
  return stats
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(compare(),null,2))
