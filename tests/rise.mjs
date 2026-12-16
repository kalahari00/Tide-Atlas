import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackRise,riseBin} from '../rise.js'
const bytes=readFileSync(new URL('../rise.bin.gz',import.meta.url))
assert(bytes.length<1500000,'Review storage growth before releasing a larger grid')
const raw=gunzipSync(bytes),g=unpackRise(raw)
assert.throws(()=>unpackRise(raw.subarray(0,75)))
assert.equal(riseBin(3*.3048),9)
assert.equal(riseBin(3.01),30)
assert.equal(g.area[0],0)
for(let i=1;i<=30;i++){
 assert.equal(riseBin(i/10),i)
 assert(g.area[i]-g.coarse[i]>g.area[i-1]-g.coarse[i-1])
}
for(const [step,expected] of [[10,291571.7],[20,744339.5],[30,1114875.9]]){
 assert(Math.abs(g.area[step]-g.coarse[step]-expected)<.1)
}
// A rendering with one pixel per cell must agree with the point inspector.
function raster(lon,lat,width,height,level){
 const pixels=new Uint32Array(width*height)
 const f={lon:()=>lon,lat:()=>lat,sx:100,sy:100}
 g.render(pixels,width,height,f,1,level,false)
 let count=0,newSea=0
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const v=g.at(lon+(i+.5)/100,lat-(j+.5)/100)
  const show=v!==null&&v.bin<=riseBin(level)
  assert.equal(pixels[j*width+i]!==0,show)
  if(show){count++;if(v.bin>0)newSea++}
 }
 return {count,newSea}
}
for(const [x,y] of [[-82,26],[105,11],[4,53],[89,23],[31,32]]){
 const a=raster(x,y,200,100,0),b=raster(x,y,200,100,1),c=raster(x,y,200,100,3)
 assert.equal(a.newSea,0)
 assert(c.count>=b.count&&b.count>=a.count&&c.newSea>0)
}
for(const y of [72,66,-16])raster(178,y,400,300,3)
assert.equal(g.at(-80.795,25.345).bin,2)
assert.equal(g.at(279.205,25.345).bin,2)
assert.equal(g.at(0,0),null)
console.log('Modern rise passed. 31 bins, area checks, five coastal windows and date-line wrapping.')
