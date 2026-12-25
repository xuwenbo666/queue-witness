import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { once } from 'node:events'
import { resolve } from 'node:path'

// Small single-flight JSON-RPC client for a real local MCP stdio server.
export async function useMount(config, fn) {
  const child = spawn(process.execPath, [resolve('node_modules/@knolo/mcp/bin/knolo-mcp.mjs'), '--config',resolve(config)],
    {stdio:['pipe','pipe','inherit'], windowsHide:true})
  const closed = once(child,'close')
  const lines = createInterface({input:child.stdout})[Symbol.asyncIterator]()
  let id = 0
  function send(msg) { child.stdin.write(JSON.stringify({jsonrpc:'2.0',...msg})+'\n') }
  async function request(method,params) {
    send({id:++id,method,params})
    const timeout = setTimeout(()=>child.kill(),20000)
    try {
      for (;;) {
        const line = await lines.next()
        if (line.done) throw Error('MCP stream ended before '+method+' completed')
        const r = JSON.parse(line.value)
        if (r.id === undefined) continue
        if (r.id !== id) throw Error('Unexpected response')
        if (r.error || r.result.isError) throw Error(JSON.stringify(r.error || r.result))
        return r.result
      }
    } finally { clearTimeout(timeout) }
  }
  try {
    await request('initialize',{protocolVersion:'2025-11-25',capabilities:{},
      clientInfo:{name:'queue-witness',version:'1.0.0'}})
    send({method:'notifications/initialized'})
    return await fn(async (name,args)=>{
      const r = await request('tools/call',{name,arguments:args})
      return r.structuredContent ?? JSON.parse(r.content[0].text)
    })
  } finally {
    child.stdin.end()
    const timeout=setTimeout(()=>child.kill(),2000)
    try { await closed } finally {clearTimeout(timeout)}
  }
}
