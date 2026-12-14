// Screen shading only. All levels, marine connections and lake volumes use
// the numerical grid. Each optional 10° tile adds 15″ GEBCO hill shading.
const coverage = [
 [50,130,140], [40,20,30,40,50,120,130,140], [30,20,30,40,50,110,120,130,140],
 [20,30,40,50,60,70,80,90,110,120], [10,30,40,60,70,80,90,100,110,120],
 [0,70,80,90,100,110,120], [-10,90,100,110,120]
]
const tiles=Array(648).fill(null),names=new Map(),recent=new Set(),pending=new Map(),failed=new Map()
for(const [lat,...longitudes] of coverage){
 for(const lon of longitudes)names.set((8-lat/10)*36+18+lon/10,
  (lat<0?'S':'N')+String(Math.abs(lat)).padStart(2,'0')+'E'+String(lon).padStart(3,'0'))
}
const side=2400,capacity=8
function touch(k){
 recent.delete(k);recent.add(k)
 if(recent.size>capacity){
  const drop=recent.values().next().value
  tiles[drop]=null;recent.delete(drop)
 }
}
async function readTile(k){
 const img=new Image()
 img.src='detail/'+names.get(k)+'.webp'
 await img.decode()
 if(img.width!==side||img.height!==side)throw Error('Unexpected hillshade size')
 const c=document.createElement('canvas')
 c.width=side;c.height=side
 const ctx=c.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(img,0,0)
 const shade=new Uint8Array(side*side)
 // Read stripes to avoid an additional full-size RGBA image on phones.
 for(let row=0;row<side;row+=120){
  const stripe=ctx.getImageData(0,row,side,120).data
  for(let i=0,p=row*side;i<stripe.length;i+=4)shade[p++]=stripe[i]
 }
 c.width=c.height=1
 tiles[k]=shade;touch(k)
}
export function detailKeys(west,north,east,south){
 const keys=[]
 for(let j=Math.max(0,Math.floor((90-north)/10));j<=Math.min(17,Math.floor((90-south)/10));j++){
  for(let i=Math.floor((west+180)/10);i<=Math.floor((east+180)/10);i++){
   const k=j*36+(i+36)%36
   if(names.has(k))keys.push(k)
  }
 }
 if(keys.length<=capacity)return keys
 const x=(west+east)/20+18,y=9-(north+south)/20
 const dist=k=>(k%36+.5-x)**2+(Math.floor(k/36)+.5-y)**2
 return keys.sort((a,b)=>dist(a)-dist(b)).slice(0,capacity)
}
let queue=Promise.resolve()
export function loadDetail(keys,refresh){
 const jobs=[]
 for(const k of keys){
  if(tiles[k]){touch(k);continue}
  if((failed.get(k)||0)>Date.now())continue
  if(!pending.has(k)){
   // One decode at a time bounds transient memory even at tile corners.
   queue=queue.then(()=>readTile(k)).catch(()=>failed.set(k,Date.now()+60000)).finally(()=>pending.delete(k))
   pending.set(k,queue)
   if(refresh)queue.then(refresh)
  }
  jobs.push(pending.get(k))
 }
 return Promise.all(jobs)
}
export function hasDetail(keys){return keys.some(k=>tiles[k])}
// Input coordinates are measured in 1′ cells from 180° W, 90° N.
export function hill(x,y){
 if(x<0)x+=21600;else if(x>=21600)x-=21600
 if(y<0||y>=10800)return 0
 const col=(x/600)|0,row=(y/600)|0
 const k=row*36+col,t=tiles[k]
 if(!t)return 0
 const px=(x-col*600)*4-.5,py=(y-row*600)*4-.5
 const u=Math.min(2398,Math.max(0,px|0)),v=Math.min(2398,Math.max(0,py|0))
 const a=Math.max(0,Math.min(1,px-u)),b=Math.max(0,Math.min(1,py-v))
 const i=v*side+u
 const light=(t[i]*(1-a)+t[i+1]*a)*(1-b)+(t[i+side]*(1-a)+t[i+side+1]*a)*b-128
 // Fade toward uncovered territory or neighbors still on the way.
 if(px<22||py<22||px>2377||py>2377)
  return light*Math.min(1,tiles[k-1]?1:(px+.5)/22,tiles[k+1]?1:(2399.5-px)/22,
   tiles[k-36]?1:(py+.5)/22,tiles[k+36]?1:(2399.5-py)/22)
 return light
}
