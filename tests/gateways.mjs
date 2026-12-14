import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {sea,startSeries} from '../time.js?pulses=1'
import {records,experiment} from '../gate-model.js'
import {detailKeys} from '../detail.js'
import {magnify} from '../terrain.js'

const local=path=>new URL('../'+path,import.meta.url)
startSeries(JSON.parse(readFileSync(local('record.json'))))
const approx=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
for(const [key,rec] of Object.entries(records)){
 if(key==='oasis'){
  const model=experiment(key)
  for(const [t] of rec.points){
   const s=model.stateAt(t)
   assert.equal(s.ocean,sea(t));assert.equal(s.crest,null);assert.equal(s.local,null)
  }
  continue
 }
 const model=experiment(key,key==='gulf'?-83:-20,-107,40)
 for(let age=15000;age>=6500;age-=10){
  const s=model.stateAt(age)
  assert.equal(s.ocean,sea(age))
  assert.equal(s.marine,age<=model.start)
  assert.ok(s.local===null||Number.isFinite(s.local))
  if(age<=model.end)approx(s.local,s.ocean)
 }
 for(const [age] of rec.points||[])assert.ok(age>=6500&&age<=15000)
}
for(const [scenario,min,max] of [['barrier',-35,-10],['gulf',-83,-35]]){
 let older=Infinity
 for(let crest=min;crest<=max;crest++){
  const {stateAt,start,end}=experiment(scenario,crest,-107,40)
  assert.ok(older>start&&end>6500&&start<15000)
  older=start
  approx(stateAt(start).ocean,crest)
  approx(stateAt(start+1).crest,crest)
  approx(stateAt(end+20).crest,(min+crest)/2)
  approx(stateAt(end-1).crest,min)
  assert.equal(stateAt(start+1).local,scenario==='gulf'?null:-107)
 }
}
assert.equal(experiment('rapid').stateAt(9320).local,-120)
assert.equal(experiment('nicholas').stateAt(9600).local,-107)
assert.equal(experiment('gradual').stateAt(11100).local,-37)
assert.equal(experiment('soulet').stateAt(8996).marine,false)
assert.equal(experiment('soulet').stateAt(8995).marine,true)
const files=readdirSync(local('detail'))
assert.equal(files.length,45)
for(const file of files){
 const [,hemi,lat,lon]=file.match(/^([NS])(\d\d)E(\d\d\d)\.webp$/)
 const y=(hemi==='N'?1:-1)*Number(lat),x=Number(lon)
 assert.deepEqual(detailKeys(x+2,y+8,x+8,y+2),[(8-y/10)*36+18+x/10])
}
assert.deepEqual(detailKeys(170,8,190,-8),[])
// Class boundaries remain sharp in a close-up, with continuous relief inside.
const patch={cells:new Uint32Array([0,0x00000064,0x010000c8,0x010000c8]),left:0,top:0,stride:2,edge:.08}
assert.equal(magnify(patch,.5,0,0)&255,50)
assert.equal(magnify(patch,.5,.1,0)&255,50)
assert.equal(magnify(patch,.5,.5,0)&255,125)
assert.equal(magnify(patch,.5,.9,0)&255,200)
assert.equal(magnify(patch,.5,.9,75)&255,255)
console.log('Six reconstructions, Gulf Oasis chronology, 75 crest settings, 45 detail tiles and shoreline sampling passed')
