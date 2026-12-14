import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {blackLevels} from '../black-levels.js'

// Decode the atlas's grayscale PNG without native browser or package dependencies.
const png=readFileSync(new URL('../black-access.png',import.meta.url))
const width=png.readUInt32BE(16),height=png.readUInt32BE(20)
assert.deepEqual([width,height,...png.subarray(24,29)],[1020,480,8,0,0,0,0])
const blocks=[]
for(let i=8;i<png.length;){
 const size=png.readUInt32BE(i)
 if(png.toString('ascii',i+4,i+8)==='IDAT')blocks.push(png.subarray(i+8,i+8+size))
 i+=size+12
}
const scan=inflateSync(Buffer.concat(blocks)),depth=new Uint8Array(width*height)
assert.equal(scan.length,(width+1)*height)
for(let y=0,i=0,j=0;y<height;y++){
 const filter=scan[j++]
 assert.ok(filter<=4)
 for(let x=0;x<width;x++,i++){
  const a=x?depth[i-1]:0,b=y?depth[i-width]:0,c=x&&y?depth[i-width-1]:0
  const pa=Math.abs(b-c),pb=Math.abs(a-c),pc=Math.abs(a+b-2*c)
  const paeth=pa<=pb&&pa<=pc?a:pb<=pc?b:c
  depth[i]=scan[j++]+[0,a,b,(a+b)>>1,paeth][filter]
 }
}

function element(tag){
 return {
  tag,dataset:{},style:{},children:[],
  append(...values){this.children.push(...values)},
  setAttribute(k,v){this[k]=String(v)},
  getContext:type=>{
   assert.equal(type,'2d')
   return {
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData(img){images.push(img.data)}
   }
  }
 }
}
const images=[],picks=[]
const host={ownerDocument:{createElement:element},replaceChildren(...buttons){this.children=buttons}}
assert.throws(()=>blackLevels(host,depth.slice(1),()=>{}),/grid/)
const area=blackLevels(host,depth,v=>picks.push(v))
const levels=[-107,-70,-37],counts=[127598,136962,152078],rounded=['321,000','344,000','382,000']
assert.equal(host.children.length,3)
for(const [j,button] of host.children.entries()){
 const [canvas,caption]=button.children
 assert.equal(button.type,'button')
 assert.ok(button['aria-label'].includes(rounded[j]))
 assert.equal(caption.children[1].textContent,'≈ '+rounded[j]+' km²')
 assert.equal(canvas.width,width);assert.equal(canvas.height,height)
 assert.ok(Math.abs(+canvas.style.aspectRatio-width*Math.cos(44*Math.PI/180)/height)<1e-10)
 button.onclick()
 area(levels[j])
 assert.deepEqual(host.children.map(b=>b['aria-pressed']),levels.map((_,i)=>String(i===j)))
 let wet=0
 for(let i=0;i<depth.length;i++){
  const pixel=images[j][i*4+3]!==0
  assert.equal(pixel,depth[i]>0)
  if(!pixel)continue
  const teal=images[j][i*4]<images[j][i*4+1]
  assert.equal(teal,levels[j]>=-depth[i])
  if(teal)wet++
 }
 assert.equal(wet,counts[j])
}
assert.deepEqual(picks,levels)
for(const level of [-300,-182,-181,-120,-107,-70.1,-70,-69.9,-37,-35,-1,0,10]){
 // Direct sum using latitude at the cell center and the spherical strip identity.
 let expected=0
 const step=Math.PI/10800
 for(let y=0;y<height;y++){
  const latitude=(48*60-y-.5)*step
  const cellArea=2*6371.0088**2*step*Math.cos(latitude)*Math.sin(step/2)
  let count=0
  for(let x=0;x<width;x++){
   const d=depth[y*width+x]
   if(d&&level>=-d)count++
  }
  expected+=count*cellArea
 }
 assert.ok(Math.abs(expected-area(level))<1e-5)
}
assert.deepEqual(host.children.map(b=>b['aria-pressed']),['false','false','false'])
assert.equal(area(null),0)
console.log('Black Sea access grid, spherical areas, miniature maps and three level controls passed')
