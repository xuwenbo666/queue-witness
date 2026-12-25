import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const {sha256,stateRoot}=JSON.parse(readFileSync('evidence/pin.json','utf8'))
const path=resolve('evidence/files.v5')
assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),sha256)
const auditDir=resolve('.work/audit')
mkdirSync(auditDir,{recursive:true})
const file=resolve('.work/knolo-mcp.json')
const mounts=[{id:'files',path,sha256,stateRoot,policyPath:resolve('evidence/policy.json'),
  agents:['box'],principal:'box:reader'}]
writeFileSync(file,JSON.stringify({agentId:'box',auditDir,mounts},null,2)+'\n')
console.log(file)
