import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {clusters,arabia} from '../regions.js'
import {contains} from '../rose-landscapes.js'
const read=f=>JSON.parse(readFileSync(new URL('../'+f+'.json',import.meta.url)))
assert.deepEqual(clusters.flatMap(g=>g[0]).sort((a,b)=>a-b),Array.from({length:40},(_,i)=>i+1))
const basins=read('arabia-basins'),fans=read('arabia-fans')
for(const [k,v] of Object.entries(basins)){
 assert( arabia.some(p=>p[0]===k) )
 for(const level of v.levels)assert(contains(level.rings,v.lon,v.lat),k)
}
for(const [k,rings] of Object.entries(fans))assert(rings.length&&arabia.some(p=>p[0]===k))
assert.deepEqual(basins.athelah.levels.map(l=>l.height),[128,141,148])
assert.deepEqual(basins.athelah.levels.map(l=>l.km2),[479,820,1092])
for(const group of Object.values(read('arabia-network')))assert(group.length>100&&group.every(l=>l.length>1))
console.log('Arabian study areas, lake settings, drainage and all 40 references passed')
const gulf=read('gulf-communities')
assert.equal(gulf.length,66)
assert.equal(new Set(gulf.map(p=>p[0])).size,66)
assert.equal(gulf.filter(row=>row[10]).length,26)
for(const [id,name,lon,lat,zoom,period,note,credit,url,category] of gulf){
 assert(id&&name&&zoom&&period&&note&&credit&&url.startsWith('https:'))
 assert(lon>44&&lon<58&&lat>22&&lat<33)
 assert(['shore','survey','link'].includes(category))
}
const {shoreStory}=await import('../gulf-communities.js')
assert(shoreStory(6500)[1].includes('barnacles'))
assert(shoreStory(5150)[1].includes('Uruk'))

const {phaseAt,evidenceAt}=await import('../gulf-time.js')
const dates=read('gulf-dates')
assert.deepEqual(Object.keys(dates).sort(),gulf.map(p=>p[0]).sort())
const marks=(age,toggles={})=>evidenceAt(gulf,dates,age,{earlier:true,pottery:true,undated:false,...toggles})
for(const [id,r] of Object.entries(dates)){
 assert(['dated','broad','pottery','undated'].includes(r.quality))
 assert(r.source.startsWith('https://')&&r.note.length>25)
 if(r.quality==='undated'){
  assert(!r.spans.length&&marks(7000).states[id].hidden)
  continue
 }
 assert(r.spans.length)
 const start=r.spans[0][0]
 assert.equal(phaseAt(r,start+1),'future')
 assert(marks(start+1).states[id].hidden)
 assert(!marks(start).states[id].hidden)
 let limit=21001
 for(const [a,b] of r.spans){
  assert(a<limit&&a>=b&&b>0)
  assert.equal(phaseAt(r,a),'current')
  assert.equal(phaseAt(r,b),'current')
  assert.equal(phaseAt(r,b-1),'earlier')
  limit=b
 }
}
assert.equal(marks(8500).visible.length,0)
assert.deepEqual(marks(8500).next,[8350,'ghagha'])
assert.equal(marks(8100).states.ghagha.phase,'earlier')
assert(marks(8100,{earlier:false}).states.ghagha.hidden)
assert.equal(marks(7950).states.ghagha.phase,'current')
assert.equal(marks(7650).states.ghagha.phase,'current')
assert.equal(marks(7490,{undated:true}).unknown,3)
for(const [age,count] of [[7501,0],[7500,26],[6000,26],[5999,0]])assert.equal(marks(age).period,count)
assert.equal(marks(7450,{pottery:false}).period,0)
assert(!marks(6150).states.uruk.city&&marks(5150).states.uruk.city)
assert.equal(marks(5150).next,undefined)
assert.equal(marks(0,{earlier:false}).visible.length,0)
assert.equal(marks(0).earlier,37)
for(let t=8500;t>5100;t-=7){
 const n=marks(t)
 assert.equal(n.local+n.broad+n.unknown+n.earlier+n.period,n.visible.length)
 assert(n.visible.every(p=>phaseAt(dates[p[0]],t)!=='future'))
 if(n.next)assert(n.next[0]<t)
}
console.log('Gulf evidence windows, repeated visits, grouped pottery, city milestone and visibility passed')
