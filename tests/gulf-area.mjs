import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {gulfAdvance} from '../gulf-area.js'
import {startSeries,sea} from '../time.js'

const file=path=>readFileSync(new URL('../'+path,import.meta.url))
const close=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)
const grid=new Uint8Array(600*480)
assert.equal(gulfAdvance(grid,-100,0),0)
grid[0]=83
grid[1]=65
grid[grid.length-1]=50
const north=gulfAdvance(grid,-83.01,-83)
const south=gulfAdvance(grid,-50.01,-50)
const delta=Math.PI/10800
close(north,(6371.0088*delta)**2*Math.cos((31*60-.5)*delta))
close(south,(6371.0088*delta)**2*Math.cos((23*60+.5)*delta))
assert.ok(south>north)
assert.equal(gulfAdvance(grid,-83,-65.001),0)
close(gulfAdvance(grid,-83,-65),north)
close(gulfAdvance(grid,-84,10),north*2+south)
assert.equal(gulfAdvance(grid,-65,-65),0)
assert.equal(gulfAdvance(grid,-50,-84),0)
assert.throws(()=>gulfAdvance(new Uint8Array(10),-84,0),TypeError)
assert.throws(()=>gulfAdvance(grid,NaN,0),TypeError)

// Read the actual noninterlaced grayscale PNG without a browser or packages.
function gulfMask(){
 const png=file('gulf-access.png')
 assert.equal(png.readUInt32BE(16),600)
 assert.equal(png.readUInt32BE(20),480)
 assert.deepEqual([...png.subarray(24,29)],[8,0,0,0,0])
 const blocks=[]
 for(let at=8;at<png.length;){
  const length=png.readUInt32BE(at)
  if(png.toString('ascii',at+4,at+8)==='IDAT')blocks.push(png.subarray(at+8,at+8+length))
  at+=length+12
 }
 const raw=inflateSync(Buffer.concat(blocks))
 assert.equal(raw.length,601*480)
 const dst=new Uint8Array(600*480)
 for(let y=0,i=0;y<480;y++){
  const mode=raw[y*601]
  assert.ok(mode<=4)
  for(let x=0;x<600;x++,i++){
   const a=x?dst[i-1]:0,b=y?dst[i-600]:0,c=x&&y?dst[i-601]:0
   let prediction=0
   if(mode===1)prediction=a
   if(mode===2)prediction=b
   if(mode===3)prediction=(a+b)>>1
   if(mode===4){
    const p=a+b-c,da=Math.abs(p-a),db=Math.abs(p-b),dc=Math.abs(p-c)
    prediction=da<=db&&da<=dc?a:db<=dc?b:c
   }
   dst[i]=raw[y*601+1+x]+prediction
  }
 }
 return dst
}
const depth=gulfMask()
startSeries(JSON.parse(file('record.json')))
// Independently summed with Pillow / NumPy and spherical cell areas.
for(const [past,recent,expected] of [
 [12000,11000,18321.603543],[9000,8000,50115.395774],[8000,7000,25740.870019],
 [14500,6500,209835.777618],[20000,0,225181.910077]
])close(gulfAdvance(depth,sea(past),sea(recent)),expected,.001)
console.log('Gulf area checks passed for synthetic thresholds, cell areas and five atlas intervals')
