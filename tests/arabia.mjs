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
