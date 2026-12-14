import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {levels,phase,nearest} from '../sahara-model.js'
import {contains} from '../rose-landscapes.js'
const data=name=>JSON.parse(readFileSync(new URL('../sahara-'+name+'.json',import.meta.url)))
const lakes=data('lakes'),rain=data('rain'),net=data('network')
for(const [id,basin] of Object.entries(lakes)){
 assert.equal(basin.levels.length,3)
 for(const [n,l] of basin.levels.entries()){
  assert(contains(l.rings,basin.lon,basin.lat))
  assert(l.km2>0&&(!n||l.km2>basin.levels[n-1].km2))
  assert.equal(levels(0,{[id]:n})[id],n)
 }
}
for(let t=0;t<=21000;t+=5){
 const tests=levels(t)
 assert.equal(tests.nubia,-1)
 assert.equal(typeof phase(t)[1],'string')
 assert.equal(levels(t,{chad:0}).chad,0)
}
assert.equal(levels(9000).chad,2)
assert.equal(levels(3800).chad,0)
assert.equal(levels(3000).chad,1)
assert.equal(levels(21000).chad,-1)
assert.equal(levels(6100).shati,2)
assert.equal(levels(7500).faiyum,2)
assert.equal(rain.length,4)
assert.equal(rain.reduce((n,c)=>n+c.samples.length,0),229)
for(const {samples} of rain){
 assert.equal(nearest(samples,0),null)
 for(const [i,p] of samples.entries()){
  assert(p[0]<=21000&&(!i||samples[i-1][0]<p[0]))
  assert(p[2]<=p[1]&&p[1]<=p[3])
  assert.deepEqual(nearest(samples,p[0]),p)
 }
}
for(const k of ['major','minor','modern'])assert(net[k].length>30)
console.log('Sahara dates, 12 lake outlines, drainage references and 229 climate samples passed')
