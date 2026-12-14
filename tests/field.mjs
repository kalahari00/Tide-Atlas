import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {parseAge,readStart,scaleAt,horizon,recordStyle,active,lakeView,date} from '../field-model.js'
import {inDryas} from '../younger-dryas.js'
import {contains} from '../rose-landscapes.js'
const read=k=>readFileSync(new URL('../'+k,import.meta.url),'utf8')
const data=k=>JSON.parse(read(k+'.json'))
assert.equal(data('record').at(-1)[0],horizon)
assert.equal(parseAge(' ',11000,21000),11000)
assert.equal(date(12500),'12,500 BP')
assert.deepEqual([12901,12900,12500,11700,11699].map(inDryas),[false,true,true,true,false])
assert.equal(scaleAt(385000),1600000)
assert.equal(scaleAt(330000),330000)
for(const key of ['indus','anatolia']){
 const groups=data(key+'-places'),all=groups.flat()
 assert.deepEqual(groups.map(a=>a.length),key==='indus'?[10,9,7]:[10,8,6])
 assert.equal(new Set(all.map(p=>p.id)).size,all.length)
 const search=q=>readStart(key,groups,new URLSearchParams(q))
 for(const p of all){
  assert.equal(search('place='+p.id).selected,p)
  assert.equal(search('place='+p.id+'&age=12500').age,12500)
  assert.ok(p.title&&p.area&&p.note.length>100&&Number.isFinite(p.lon)&&Number.isFinite(p.lat))
  assert.ok(p.url.startsWith('https://')&&p.source)
  if(p.age!==null){
   assert(active(p,p.age));assert(!active(p,p.older+1));assert(!active(p,p.younger-1))
   assert.equal(search('place='+p.id).age,p.age)
  }else assert(!active(p,0))
 }
 for(const segment of Object.values(data(key+'-network')))assert(segment.length>30&&segment.every(a=>a.length>=2))
 for(const [,id] of read(key+'.html').matchAll(/data-stop="([^"]+)"/g))assert(all.some(e=>e.id===id))
 for(const [id,b] of Object.entries(data(key==='indus'?'indus-lakes':'konya'))){
  assert(lakeView(id)&&groups[2].some(p=>p.id===id))
  for(const [n,v] of b.levels.entries()){
   assert(contains(v.rings,b.lon,b.lat))
   if(n)assert(v.km2>b.levels[n-1].km2)
  }
 }
 assert.equal(recordStyle(key,'bogus'),null)
}
assert.equal(data('indus-core').samples.length,808)
assert.equal(data('timta').length,362)
assert.equal(Object.values(data('anatolia-water')).flat().length,465)
for(const [id,values] of Object.entries(data('indus-land').slices)){
 assert.equal(recordStyle('indus',id).age,+id)
 assert.deepEqual(values.map(v=>v.cells),id==='6000'?[45090,55940,471]:[30278,57714])
 for(const g of values)assert(g.rings.every(r=>r.length>=4))
}
for(const f of ['anatolia-dates','anatolia-bronze']){
 const g=data(f)
 for(const k of ['sites','dates','flagged','mba','lba','both','unassigned'])if(g[k]!==undefined)assert.equal(g.cells.reduce((n,c)=>n+c[k],0),g[k])
}
console.log('50 regional notes, six climate records, three lake experiments, land-use classifications, coverage grids and navigation passed')
