import assert from 'node:assert/strict'
import {valley,evolve} from '../divide.js'
import {caspian,caspianCases} from '../lake-model.js'
import {areas,flows,ridgeCases} from '../lake-cases.js'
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
for(const [q,e] of caspianCases){
 const {points,equilibrium}=caspian(q,e)
 for(let j=1;j<points.length;j++){
  const a=points[j-1],b=points[j]
  assert(b.h>=-29&&b.h<=-26)
  assert(Math.abs(b.h-equilibrium)<=Math.abs(a.h-equilibrium)+1e-9)
  assert(Math.abs((b.h-a.h)*(a.a+b.a)/2000-(q-e*a.a/1e6))<1e-8)
 }
}
const file=p=>readFileSync(new URL('../'+p,import.meta.url))
const aral=JSON.parse(file('north-aral.json'))
assert.equal(aral.dates.length,areas.length)
aral.dates.forEach((date,i)=>{
 const year=2000+i
 assert.equal(+date.slice(0,4),year)
 assert(aral.paths[i].length>80)
 assert.equal(file('aral/'+year+'.jpg').readUInt16BE(0),0xffd8)
})
assert.equal(flows.length,16)
console.log('Lake scenarios and dated records passed')
