import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dryas,inDryas,dryasBand,shadeDryas} from '../younger-dryas.js'
import {extent,pulsesFor} from '../pulses.js'
import {plot,startSeries,sea} from '../time.js?pulses=1'

assert.equal(dryas.jump,12500)
for(const age of [11700,12500,12900])assert(inDryas(age))
for(const age of [11699,12901,null])assert(!inDryas(age))
const project=(past,recent)=>dryasBand({left:50,right:1050,past,recent})
assert.deepEqual(project(15000,10000),[470,240])
assert.deepEqual(project(12000,11000),[50,300])
assert.deepEqual(project(13500,12500),[650,400])
assert.deepEqual(project(12500,12000),[50,1000])
assert.equal(project(11700,0),null)
assert.equal(project(330000,12900),null)
for(const event of pulsesFor('world'))assert.equal(project(...extent(event)),null)

// Exercise the shared chart's actual scale, including its compact layout.
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
startSeries(JSON.parse(read('record.json')))
globalThis.devicePixelRatio=1
globalThis.getComputedStyle=()=>({getPropertyValue:name=>name==='--left'?50:25})
globalThis.Path2D=class {moveTo(){} lineTo(){} closePath(){}}
for(const [w,h] of [[1075,120],[325,70]]){
 const rects=[]
 const ctx=new Proxy({
  measureText:()=>({width:24}),
  createLinearGradient:()=>({addColorStop(){}}),
  fillRect:(...args)=>rects.push(args)
 },{get:(target,k)=>target[k]??(()=>{})})
 const chart={clientWidth:w,clientHeight:h,getContext:()=>ctx}
 plot(chart,[15000,10000],12500,sea(12500),false)
 const n=rects.length
 shadeDryas(chart)
 assert.equal(rects.length,n+3)
 assert.deepEqual(rects.at(-1),[50+.42*(w-75),8,.24*(w-75),h-(h<75?20:25)-8])
}
assert(read('atlas.html').includes('indus.html?age=12500#dryas'))
assert(read('app.js').includes('focusDryas(requested)'))
console.log('Younger Dryas boundaries, clipping, pulse separation and chart alignment passed')
