import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {startSeries,sea} from '../time.js?pulses=1'
import {experiment,outlets} from '../gate-model.js?pulses=1'
import {events,extent,pulsesFor,pulseStats,markPulses} from '../pulses.js'

const data=readFileSync(new URL('../record.json',import.meta.url),'utf8')
startSeries(JSON.parse(data))
assert.deepEqual(pulsesFor('world').map(p=>p.id),['19k','1a','1b','10k','8k'])
assert.deepEqual(pulsesFor('world'),pulsesFor('east'))
assert.deepEqual(pulsesFor('gateway').map(p=>p.id),['1a','1b','10k','8k'])
assert.deepEqual(pulsesFor('oasis').map(p=>p.id),['1a','1b','10k','8k','gulf1','gulf2'])
const rise={'19k':6,'1a':15.096,'1b':4.038,'10k':6.846,'8k':5.624,gulf1:7.700,gulf2:13.166}
for(const p of events){
 const [a,b]=extent(p),t=p.older-p.younger
 assert.ok(a>p.older&&t>0&&p.younger>b)
 if(p.peak)assert.equal(p.peak,(p.older+p.younger)/2)
 const s=pulseStats(p,sea)
 assert.ok(Math.abs(rise[p.id]-s.rise)<.001)
 assert.equal(s.rate,1000*s.rise/t)
 const bands=[],ctx=new Proxy({fillRect(...args){bands.push(args)}},{get(o,k){return o[k]??(()=>{})}})
 markPulses(ctx,t=>a-t,a,b,10,110,'oasis',p)
 assert.deepEqual(bands,p.peak?[]:[[a-p.older,10,t,100]])
}
for(const v of Object.keys(outlets).map(Number)){
 for(let head=0;head<=5;head+=.5){
  const m=experiment('gradual',null,null,null,v,head)
  const at=m.stateAt(11100)
  assert.equal(at.local,v+head)
  assert.equal(at.crest,v)
  assert.equal(m.stateAt(6500).local,sea(6500))
  assert.equal(at.ocean,sea(11100))
  if(v===-37&&head===0)assert.equal((at.local-at.ocean).toFixed(1),'19.9')
 }
}
for(const level of [-107,-70,-37]){
 const m=experiment('barrier',-20,level,40)
 assert.equal(m.stateAt(9100).local,level)
 assert.equal(m.stateAt(9100).marine,false)
 assert.equal(m.stateAt(m.end).local,sea(m.end))
}
console.log('Seven dated markers, regional filters, comparison windows, 33 spill settings and three lake scenarios passed')
