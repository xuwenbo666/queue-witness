// Generate the portable browser example from the same checker and fixtures as the pack.
import {readFileSync,writeFileSync} from 'node:fs'
import {check} from '../queue.mjs'
import {cases} from '../cases.mjs'
import assert from 'node:assert/strict'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
const out=new URL('../lab.html',import.meta.url)
const pin=JSON.parse(read('../evidence/pin.json'))
const receipts=Object.fromEntries(['overlap','barrier'].map(key=>{
  const {record,pack}=JSON.parse(read('../evidence/'+key+'.receipt.json'))
  assert.equal(pack.byteSha256,pin.sha256)
  assert.equal(pack.stateRoot,pin.stateRoot)
  const id=read('../evidence/'+key+'.receipt.json').match(/qr_[0-9a-f]{24}/)[0]
  return [key,id]
}))
const lab=read('lab.in.html')
  .replace('/*CHECKER*/',()=>check.toString())
  .replace('/*ARTIFACT*/',()=>JSON.stringify({cases,pin,receipts}).replaceAll('<','\\u003c'))
if (process.argv.includes('--check')) assert.equal(read('../lab.html'),lab)
else writeFileSync(out,lab)
