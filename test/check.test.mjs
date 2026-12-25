import {test} from 'node:test'
import assert from 'node:assert/strict'
import {check} from '../queue.mjs'
import {cases} from '../cases.mjs'
import {brute,replay,compare} from '../compare.mjs'

for (const c of cases) test(c.name,()=>{
  const result=check(c.calls)
  assert.equal(result.legal,c.legal)
  assert.equal(result.legal,brute(c.calls))
  assert.equal(check(c.calls.toReversed()).legal,result.legal)
  if (result.legal) {
    assert.deepEqual([...result.order].sort(),c.calls.map((_,i)=>i))
    assert(replay(c.calls,result.order))
  } else {
    assert(result.example.blocked.length>0)
  }
})
test('all labeled four-call histories in the two priority scenarios',()=>{
  for (const r of compare()) {
    assert.equal(r.total,22680)
    assert.equal(r.mismatch,0)
    assert(r.missBoth>0 && r.consistent>r.missBoth)
  }
})
test('invalid traces cannot silently become evidence',()=>{
  for (const bad of [
    [[1,3,'poll',null],[3,4,'peek',null]], [[2,1,'poll','job']],
    [[1,2,'offer','x',1],[3,4,'offer','x',2]], [[1,2,'peek']],
    [[1,2,'take',null]], [[1,2,'offer','x',1.5]], [[1,2,'size',0]],
    Array.from({length:17},(_,i)=>[2*i,2*i+1,'poll',null])
  ]) assert.throws(()=>check(bad))
})
test('empty trace and upper bound',()=>{
  assert.deepEqual(check([]),{legal:true,order:[]})
  const polls=Array.from({length:16},(_,i)=>[2*i,2*i+1,'poll',null])
  assert.equal(check(polls).order.length,16)
})
