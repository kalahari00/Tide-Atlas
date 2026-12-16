// Sparse rows of land cells reachable from today's sea at or below +3 m.
// Each record is a gap in row-major addresses and a threshold/source byte.
const W=36000,H=18000,N=1739073
export const riseBin=h=>Math.min(30,Math.max(0,Math.floor(h*10+1e-7)))

export function unpackRise(raw){
 if(String.fromCharCode(...raw.subarray(0,4))!=='TAR1')throw Error('Unexpected coastal grid')
 const cols=new Uint16Array(N),codes=new Uint8Array(N),rows=new Uint32Array(H+1)
 const area=new Float64Array(31),coarse=new Float64Array(31)
 const rad=Math.PI/18000,base=6371.0088**2*rad*2*Math.sin(rad/2)
 let cell=-1,n=0,row=0,km=0
 for(let p=4;p<raw.length;){
  let gap=0,b,shift=0
  do{
   if(p>=raw.length||shift>28)throw Error('Invalid coastal index')
   b=raw[p++];gap+=(b&127)*2**shift;shift+=7
  }while(b&128)
  cell+=gap+1
  if(cell>=W*H||p===raw.length||n>=N)throw Error('Invalid coastal cell')
  const y=Math.floor(cell/W),code=raw[p++],bin=code&31
  if(bin>30||code>62)throw Error('Invalid coastal threshold')
  if(row<=y){
   while(row<=y)rows[row++]=n
   km=base*Math.sin((y+.5)*rad)
  }
  cols[n]=cell-y*W;codes[n++]=code
  if(bin){area[bin]+=km;if(code&32)coarse[bin]+=km}
 }
 if(n!==N)throw Error('Incomplete coastal grid')
 while(row<=H)rows[row++]=n
 for(let j=1;j<=30;j++){area[j]+=area[j-1];coarse[j]+=coarse[j-1]}
 function lower(y,x){
  let l=rows[y],r=rows[y+1]
  while(l<r){const k=(l+r)>>>1;if(cols[k]<x)l=k+1;else r=k}
  return l
 }
 function at(lon,lat){
  const y=Math.floor((90-lat)*100),x=Math.floor(((lon+180)%360+360)%360*100)
  if(y<0||y>=H)return null
  const k=lower(y,x)
  return k<rows[y+1]&&cols[k]===x?{bin:codes[k]&31,coarse:!!(codes[k]&32)}:null
 }
 // Resolve a cell at its geographical footprint when zoomed in. At a
 // continental scale a subpixel hit is a locational marker, not an area.
 // Colors are packed as in terrain.js. Never change the underlying heights.
 function render(out,w,h,f,dpr,level,gray){
  const dx=dpr*f.sx/100,dy=dpr*f.sy/100,left=(180+f.lon(0))*100,top=(90-f.lat(0))*100
  const first=Math.max(0,Math.floor(top)),end=Math.min(H,Math.ceil(top+h/dy))
  const bin=riseBin(level),right=left+w/dx
  const fresh=gray?0xffededed:0xffefe91d,extra=gray?0xffc7c7c7:0xfffb8139
  const zero=gray?0xffa6a6a6:0xff54bdff
  function segment(a,b,offset){
   const from=Math.floor(a),to=Math.ceil(b)
   for(let y=first;y<end;y++){
    if(rows[y]===rows[y+1])continue
    const v=(y-top)*dy
    const y0=Math.max(0,dy<1?Math.floor(v+dy/2):Math.round(v))
    const y1=Math.min(h,dy<1?y0+1:Math.round(v+dy))
    const last=rows[y+1]
    for(let k=lower(y,from);k<last&&cols[k]<to;k++){
     const code=codes[k],z=code&31
     if(z>bin)continue
     const u=(cols[k]+offset-left)*dx
     const x0=Math.max(0,dx<1?Math.floor(u+dx/2):Math.round(u))
     const x1=Math.min(w,dx<1?x0+1:Math.round(u+dx))
     const ink=z===0?zero:code&32?extra:fresh
     for(let j=y0;j<y1;j++){
      const start=j*w+x0
      if(x1===x0+1){
       if((dy>=1&&dx>=1)||out[start]!==fresh)out[start]=ink
      }else if(x1>x0)out.fill(ink,start,j*w+x1)
     }
    }
   }
  }
  segment(left,Math.min(W,right),0)
  if(right>W)segment(0,right-W,W)
 }
 return {area,coarse,at,render}
}

export async function loadRise(){
 const r=await fetch(new URL('./rise.bin.gz',import.meta.url))
 if(!r.ok)throw Error('Coastal grid unavailable')
 let buf=await r.arrayBuffer()
 if(new Uint8Array(buf)[0]===31){
  buf=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 }
 return unpackRise(new Uint8Array(buf))
}
