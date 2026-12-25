// Bounded, single-use tickets. Smaller priority wins. Ties are unordered.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

export function check(calls) {
  if (!Array.isArray(calls) || calls.length > 16) throw Error('Expected 0 to 16 completed calls')
  const stamps = new Set(), tickets = new Set()
  const id = s => typeof s === 'string' && /^[a-zA-Z][a-zA-Z0-9_-]{0,31}$/.test(s)
  for (const c of calls) {
    if (!Array.isArray(c)) throw Error('Each call is an array')
    const [start, end, op, ticket, rank] = c
    if (![start,end].every(Number.isSafeInteger) || start >= end || stamps.has(start) || stamps.has(end))
      throw Error('Use unique integer event positions, start before end')
    stamps.add(start).add(end)
    if (op === 'offer') {
      if (c.length !== 5 || !id(ticket) || tickets.has(ticket) || !Number.isSafeInteger(rank))
        throw Error('Expected a fresh ticket and a safe integer priority')
      tickets.add(ticket)
    } else if (!['peek','poll','take'].includes(op) || c.length !== 4 ||
               !(id(ticket) || (op !== 'take' && ticket === null))) {
      throw Error('Expected poll/peek with ticket or null, or a completed take with a ticket')
    }
  }
  const all = (1 << calls.length) - 1
  const required = calls.map(([s]) => calls.reduce((mask, [,e], j) => e < s ? mask | (1 << j) : mask, 0))
  // An executed set fixes live membership: every successful removal names its one ticket.
  // This makes a mask a complete memo key even for overlapping peeks and tied offers.
  const seen = new Set()
  let deepest = null
  function visit(mask, live, prefix) {
    if (mask === all) return prefix
    if (seen.has(mask)) return null
    seen.add(mask)
    const blocked = []
    const best = Math.min(...live.values())
    const head = [...live.keys()].filter(t => live.get(t) === best)
    for (let i=0; i<calls.length; i++) {
      if ((mask & (1 << i)) || (required[i] & ~mask)) continue
      const [, , op, ticket, rank] = calls[i]
      if (op !== 'offer' && !(ticket === null ? live.size === 0 : head.includes(ticket))) {
        blocked.push({call:i, observed:ticket, allowed:head.length ? head : (op==='take' ? [] : [null])})
        continue
      }
      const next = new Map(live)
      if (op === 'offer') next.set(ticket,rank)
      else if (op !== 'peek' && ticket !== null) next.delete(ticket)
      const answer = visit(mask | (1 << i), next, [...prefix,i])
      if (answer) return answer
    }
    if (!deepest || prefix.length > deepest.prefix.length) deepest = {prefix, blocked}
    return null
  }
  const order = visit(0, new Map(), [])
  return order ? {legal:true, order} : {legal:false, exhausted:seen.size, example:deepest}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(check(JSON.parse(readFileSync(process.argv[2] || 0, 'utf8'))), null, 2))
}
