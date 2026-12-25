import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,copyFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {buildBox,exportBox} from '@knolo/box'
import {cases} from '../cases.mjs'
import {check} from '../queue.mjs'
import {useMount} from './mount.mjs'

process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const mode = process.argv[2] ?? 'demo'
assert(['build','verify','demo'].includes(mode))
const release=resolve('evidence')
const env='.work'
mkdirSync(env,{recursive:true})
const work=mkdtempSync(resolve(env,'run-'))
const target=mode==='build'?release:work
const load=p=>JSON.parse(readFileSync(p,'utf8'))
const save=(p,obj)=>writeFileSync(p,JSON.stringify(obj,null,2)+'\n')
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const cli=(...args)=>execFileSync(process.execPath,['node_modules/@knolo/cli/bin/knolo.mjs','receipt',...args],
  {encoding:'utf8',windowsHide:true}).replaceAll('\r\n','\n').trim()
const image=join(target,'files.v5')
const pins=join(target,'pin.json')
const queries=['overlap','barrier']
const proof=(dir,n)=>join(dir,n+'.receipt.json')
function verify(dir) {
  const pack=join(dir,'files.v5')
  assert.equal(sha(pack),load(join(dir,'pin.json')).sha256)
  const lines=[]
  for (const name of queries) {
    const file=proof(dir,name)
    assert.equal(load(file).pack.stateRoot,load(join(dir,'pin.json')).stateRoot)
    for (const command of ['verify','cite']) {
      const output=cli(command,file,'--pack',pack)
      lines.push('> knolo receipt '+command+' '+name+'.receipt.json --pack files.v5', output)
    }
  }
  return lines.join('\n')+'\n'
}
if (mode==='verify') {
  const actual=verify(release)
  assert.equal(actual,readFileSync(join(release,'verification.txt'),'utf8').replaceAll('\r\n','\n'))
  console.log(actual)
  process.exit(0)
}

// Stage only rendered fixtures in a fresh directory. No home, repo, or user files.
const source=join(work,'notes')
mkdirSync(source)
for (const c of cases) {
  const r=check(c.calls)
  assert.equal(r.legal,c.legal)
  const label=r.legal?'CONSISTENT':'IMPOSSIBLE'
  const body=['# '+c.query+' | '+label,'',c.explanation,'',
    'Initially empty min queue. Unique tickets. Arbitrary ties. Indices start at zero.',
    'Rows: [invoke, respond, operation, ticket or null, priority for offer only].',
    ...c.calls.map((call,i)=>i+' '+JSON.stringify(call)),'',
    r.legal?'Witness order: '+r.order.join(' -> '):
      'Exhausted '+r.exhausted+' distinct prefix sets. One dead end: '+JSON.stringify(r.example),
    'Only completed calls are modeled. Check clock order and trace completeness first.',''].join('\n')
  writeFileSync(join(source,c.name+'.md'),body)
}
const output=join(work,'mount')
const config={output,grokHome:work,agents:['box'],agentId:'box',autoRebuild:false,
  scopes:{files:{roots:[source]},skills:{roots:[]},memory:{roots:[]},transcripts:{roots:[]}}}
await buildBox(config)
const report=await exportBox({config,out:join(work,'export'),license:'Apache-2.0',scopes:['files']})
assert(report.ok && !report.findings.length && !report.overrides.length,JSON.stringify(report))
assert.equal(report.images.length,1)
const {scope,sha256,stateRoot,bytes,chunks}=report.images[0]
assert.equal(scope,'files')
assert.equal(chunks,cases.length)
mkdirSync(target,{recursive:true})
copyFileSync(join(output,'files.v5'),image)
copyFileSync(join(output,'policy.json'),join(target,'policy.json'))
assert.equal(sha(image),sha256)
save(pins,{sha256,stateRoot,bytes,chunks})
console.log({sha256,stateRoot,bytes,chunks})
if (mode==='demo') assert.deepEqual(load(pins),load(join(release,'pin.json')))
const mount=join(output,'knolo-mcp.json')
const results=[]
await useMount(mount,async call=>{
  for (const c of cases) {
    const hit=await call('knolo_search',{query:c.query,limit:1})
    assert.equal(hit.hits[0]?.match,'all',c.query)
    assert.equal(hit.hits.length,1)
    const best=hit.hits[0]
    assert(best.excerpt.startsWith('source: notes/'+c.name+'.md'),c.name+' retrieval mismatch')
    assert(best.excerpt.includes(c.legal?'| CONSISTENT':'| IMPOSSIBLE'))
    results.push([c.query,c.name+'.md',c.legal?'consistent':'impossible'])
    if (queries.includes(c.name)) {
      cli('export',best.receiptId,'--config',mount,'--out',proof(target,c.name))
    }
  }
  for (const [query,expected] of [
    ['comparator stability','ties'],['verify clock unrelatedkeywords','none'],
    ['removal consumers','double'],['unlogged consumers exceptions','lost'],
    ['short poll delay','backtrack'],['observation schedule','split'],
    ['stale removal','late'],['priority inversion','overlap']
  ]) {
    const {hits}=await call('knolo_search',{query,limit:1})
    if (expected==='none') {assert(hits[0]?.match!=='all'); continue}
    assert(hits[0]?.excerpt.startsWith('source: notes/'+expected+'.md'),query)
    assert.equal(hits[0].match,'all',query)
    results.push([query,expected+'.md','body lookup'])
  }
  const miss=await call('knolo_search',{query:'zebraunrelated',limit:1})
  assert.equal(miss.hits.length,0)
})
save(join(target,'retrieval.json'),results)
const log=verify(target)
writeFileSync(join(target,'verification.txt'),log)
console.log(log)
console.log(results.length+' top-1 matches; unrelated query returned no hits.')
