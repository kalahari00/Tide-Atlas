import assert from 'node:assert/strict'
import {valley,evolve} from '../divide.js'
import {cases,ridgeCases,message,bayHistory} from '../lake-cases.js'
import {readFileSync} from 'node:fs'

// Recompute storage by keeping a single total. Excess above the local pass
// becomes available to the other side. No water leaves by the pass.
let n=0,err=0
for(let h=6;h<=21;h++){
 let l=valley(h)
 for(let a of [.1,.5,.85,1.1,1.55,1.8])for(let b of [.1,.18,.38,.5,1.2]){
 let series=evolve(l,a,b,750)
 for(let i=0;i<series.length-1;i++){
  let s=series[i],u=series[i+1],w=s.w,e=s.e
  let total=w.v+e.v
  for(let j=0;j<4;j++){
   total+=(a+b-(w.a+e.a)*.00075)/4
   if(total>l.west.cap+l.east.cap){const h=l.joint.invert(total).h;w=l.west.invert(l.west.volume(h))}
   else{let x=w.v+.25*(a-w.a*.00075);w=l.west.invert(Math.max(total-l.east.cap,Math.min(l.west.cap,x)))}
   e=l.east.invert(total-w.v)
  }
  let d=Math.abs(total-u.w.v-u.e.v)
  assert(u.w.v>=0&&u.e.v>=0)
  if(u.joined)assert(Math.abs(u.w.h-u.e.h)<1e-7)
  err=Math.max(err,d)
  n++
 }
 }
}
console.log('Water balance',n,'annual steps, maximum error in km³',err)
assert(err<1e-8)

const runs=ridgeCases.map(([s,q1,q2])=>evolve(valley(s),q1,q2,750))
assert.equal(runs[0].findIndex(s=>!s.joined),18)
assert(runs[0].at(-1).w.h>runs[0].at(-1).e.h)
assert(runs[1].at(-1).spill>0)
assert(runs[2].every(s=>s.joined))
const file=p=>readFileSync(new URL('../'+p,import.meta.url))
const annual=JSON.parse(file('aral-history.json'))
const satellite=JSON.parse(file('whole-aral.json'))
assert.equal(annual.length,59)
assert.equal(satellite.paths.length,19)
assert.equal(satellite.northPaths.length,19)
assert.equal(satellite.dates.length,19)
const baseline=new Map([[1960,68900],[1970,58920],[1980,49210],[1990,36420],[2000,25550],[2014,7660],[2018,6990]])
for(const [i,r] of annual.entries()){
 assert.equal(r.t,1960+i)
 if(baseline.has(r.t))assert.equal(r.total,baseline.get(r.t))
 if(r.t>=1986)assert.equal(r.north+r.south,r.total)
 if(r.t>=2007)assert.equal(r.west+r.east,r.south)
 assert.equal(!!r.interpolated,(r.t>=1966&&r.t<=1969)||(r.t>=1976&&r.t<=1979))
 if(r.t<2000)assert(r.path.startsWith('M')&&r.path.endsWith('Z'))
 else{
  assert.equal(satellite.dates[r.t-2000].slice(0,7),r.t+'-08')
  assert.equal(file('aral/'+r.t+'.jpg').readUInt16BE(0),0xffd8)
  for(const key of ['paths','northPaths'])assert(satellite[key][r.t-2000].length>100)
 }
 for(const key of ['aral','north','south']){
  if(key!=='aral'&&r.t<2000)continue
  const y=key==='aral'?r.total:r[key]
  assert(y>=cases[key].range[0]&&y<=cases[key].range[1])
  assert(!message(key,r).includes('undefined'))
 }
}
console.log('Lake scenarios, all 59 annual values and 19 dated satellite frames passed')

// Switching to the bay must never change the default example or use the Aral years.
assert.equal(Object.keys(cases)[0],'aral')
const bay=bayHistory()
assert.equal(bay.length,16)
assert.deepEqual(bay.map(s=>s.t),Array.from({length:16},(_,i)=>1978+i))
assert.deepEqual(bay.slice(2,6).map(s=>s.y),[0,0,0,0])
assert.equal(bay[2].a,9500)
assert.equal(bay[6].a,350)
assert.equal(bay[14].a,4600)
assert.equal(bay.at(-1).y,31.6)
assert(bay.every(s=>s.share>0&&s.share<1&&message('bay',s)))
for(const [year] of cases.bay.jumps)assert(bay.some(s=>s.t===year))
for(const name of ['caspian-mask.png','caspian-lagoon.png']){
 const p=file(name)
 assert.equal(p.readUInt32BE(16),1440)
 assert.equal(p.readUInt32BE(20),1680)
}
assert.match(file('index.html').toString(),/href="lakes\.html#bay">Caspian bay history/)
console.log('Caspian bay history, reference areas, map layers and Aral default passed')
