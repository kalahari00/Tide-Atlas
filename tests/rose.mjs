import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {regions,regionAt,stageIndex,contains,dryRoute} from '../rose-landscapes.js'
import {frame} from '../terrain.js?atlas=3'
import {keyEntries,numberAt,readPanels,readRegion} from '../rose-compare.js'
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
for(const [w,h] of [[344,390],[870,460]]){
 const f=frame({lon:46.7,lat:24.9,span:Math.max(31,27*w/h/.907)},w,h)
 for(const {lon,lat,number,x,y,w:width,h:height} of keyEntries){
  assert.ok(x>=0&&y>=0&&x+width<=1127&&y+height<=556&&height>=40)
  assert.equal(numberAt(f,f.x(lon),f.y(lat)).number,number)
 }
 assert.equal(numberAt(f,0,0),undefined)
}
for(const reader of [readPanels,readRegion]){
 await assert.rejects(reader(new Blob(['not a paper'])))
 await assert.rejects(reader(new Blob(['%PDF-',new Uint8Array(300000)])),/not found/i)
}
assert.doesNotMatch(read('print.js'),/rose-compare|paperMap|readPanels|readRegion/)
assert.doesNotMatch(read('rose-compare.js'),/fetch\(|XMLHttpRequest|localStorage|sendBeacon|indexedDB/)
console.log('Five landscape hits, four reference stages, 19 routes, 40 figure number hits, PDF rejection and export separation passed')
