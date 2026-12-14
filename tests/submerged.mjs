import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {types,visible,pins,pickMarker} from '../submerged-pins.js'
import {frame} from '../terrain.js?atlas=3'
const data=JSON.parse(readFileSync(new URL('../submerged-places.json',import.meta.url)))
assert.equal(data.length,33)
const shigir=data.find(p=>p.id==='shigir')
assert.equal(shigir.age,null)
assert.deepEqual(shigir.estimates.map(e=>e.age-1950),[10100,9600])
assert.ok(shigir.estimates.every(e=>e.study))
assert.equal(new Set(data.map(p=>p.id)).size,data.length)
for(const p of data){
 assert.equal(data[p.number-1],p)
 assert.ok(types[p.kind]&&p.title&&p.area&&p.period&&p.note.length>120&&p.source&&p.more)
 assert.ok(Math.abs(p.lon)<=180&&Math.abs(p.lat)<85)
 for(const url of [p.url,p.moreUrl])assert.equal(new URL(url).protocol,'https:')
 assert.ok(p.age===null||p.age>0&&p.age<=24000&&p.kind!=='disputed')
 assert.ok(visible(data,p.kind,p.region).includes(p))
}
for(const id of ['yonaguni','khambhat','murujuga']){
 const p=data.find(d=>d.id===id)
 assert.equal(p.age,null)
 assert.equal(p.kind,'disputed')
}
const ctx=new Proxy({},{get:()=>()=>{}})
for(const [w,h] of [[350,270],[890,460],[1200,550]]){
 const markers=pins(ctx,frame({lon:17,lat:12,span:360},w,h),data,'yonaguni')
 for(const p of data){
  const m=markers.find(e=>e.p===p)
  assert.ok(m,p.name+' missing on '+w)
  assert.equal(pickMarker(markers,m.x,m.y),p)
 }
}
console.log('33 underwater and preservation entries, 66 study links, Shigir date presets, evidence categories and marker separation passed')
