import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {regions,regionAt,stageIndex,contains,dryRoute} from '../rose-landscapes.js'
import {keyEntries,figureNumber} from '../rose-compare.js'
import {startSeries,sea} from '../time.js?pulses=1'
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
const data=JSON.parse(read('gulf-zones.json')),paths=JSON.parse(read('gulf-feeders.json'))
startSeries(JSON.parse(read('record.json')))
assert.equal(regions.length,5)
assert.equal(data.bands.length,4)
for(const [id,name,x,y] of regions){
 assert.ok(contains(data.regions[id],x,y),name)
 assert.equal(regionAt(data,x,y)[0],id)
}
assert.equal(regionAt(data,37,26),undefined)
assert.deepEqual([74000,24001,24000,14001,14000,8501,8500,6000].map(stageIndex),[0,0,1,1,2,2,3,3])
for(const [i,b] of data.bands.entries()){
 assert.equal(stageIndex(b.age),i)
 assert.ok(Math.abs(sea(b.age)-b.level)<.051)
 assert.ok(b.rings.length)
}
for(const contours of [...Object.values(data.regions),...data.bands.map(b=>b.rings)]){
 for(const ring of contours){
  assert.ok(ring.length>=3)
  for(const [x,y] of ring)assert.ok(x>=44&&x<=58&&y>=23&&y<=32)
 }
}
assert.equal(new Set(paths.map(p=>p.id)).size,19)
for(const {path} of paths){
 assert.ok(path.length>1)
 let previous=Infinity
 for(const level of [-130,-100,-90,-70,-55,-30,-10,-1,0]){
  const reach=dryRoute(path,level)
  assert.ok(reach.length<=previous)
  assert.ok(reach.slice(0,-1).every(p=>p[2]>level))
  if(reach.length<path.length)assert.ok(reach.at(-1)[2]<=level)
  previous=reach.length
 }
}
assert.equal(keyEntries.length,40)
assert.deepEqual(keyEntries.map(p=>p.number),Array.from({length:40},(_,i)=>i+1))
assert.ok(keyEntries.every(item=>item.name&&item.reference))
assert.deepEqual(figureNumber,{iran:9,jam:16,qatar:19,barakah:20,fili:21,faya:22,wutayya:24})
for(const id of Object.keys(figureNumber))assert.ok(read('rose.js').includes("['"+id+"',"))
for(const file of ['rose.html','sources.html']){
 const html=read(file)
 for(const path of ['386944/','figures/1648644/','figures/1648631/']){
  assert.ok(html.includes('https://www.academia.edu/'+path))
 }
 assert.doesNotMatch(html,/type="file"|Compare PDF|Open Rose PDF|Private comparison/i)
}
assert.doesNotMatch(read('rose-compare.js'),/fetch\(|XMLHttpRequest|FileReader|arrayBuffer|readPanels/)
console.log('Five landscapes, four stages, 19 routes, 40 references and direct Academia.edu links passed')
