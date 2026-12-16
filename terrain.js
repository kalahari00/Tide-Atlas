import {detailKeys,loadDetail,hasDetail,hill} from './detail.js'
import {closeCoast} from './shore.js'
import {drawRivers} from './rivers.js'
// Tide Atlas. 1 arc minute marine access thresholds, with a 6' overview.
export const rad=Math.PI/180, clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), wrap=x=>x-360*Math.floor((x+180)/360)
export const json=f=>fetch(f).then(r=>{if(!r.ok)throw Error(f);return r.json()})
const pix=async path=>{
 const img=new Image();img.src=path;await img.decode()
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height
 const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0)
 const a=g.getImageData(0,0,c.width,c.height).data;c.width=1;c.height=1;return a
}
const tile=async n=>{
 const [rgb,z]=await Promise.all(['','d'].map(s=>pix('maps/'+n+s+'.webp')))
 const a=new Uint16Array(z.length/4)
 for(let i=0;i<a.length;i++)a[i]=z[i*4]+256*z[i*4+1]
 return {color:new Uint32Array(rgb.buffer),a}
}
async function coast(file){
 const d=new Uint16Array(await (await fetch(file)).arrayBuffer()), lines=[]
 for(let i=0;i<d.length;){
  const n=d[i++],p=new Float32Array(n*2);let x1=181,x2=-181,y1=90,y2=-90
  for(let j=0;j<n*2;j+=2){
   let x=p[j]=d[i++]/180-180,y=p[j+1]=d[i++]/180-90
   x1=Math.min(x,x1);x2=Math.max(x,x2);y1=Math.min(y,y1);y2=Math.max(y,y2)
  }
  lines.push({p,x1,x2,y1,y2})
 }
 return lines
}
const cache=Array(72).fill(null),inflight=new Map(),lru=new Set()
let base,ids,poles,bounds,coarse,fine,refresh=()=>{},errorNotice=()=>{}
export async function init(onReady,onFail){
 refresh=onReady;errorNotice=onFail
 const pending=await Promise.all([tile('earth'),pix('plates.png'),json('poles.json'),json('boundaries.json'),coast('coast.bin')])
 base=pending[0];ids=new Uint8Array(3600*1800);for(let i=0;i<ids.length;i++)ids[i]=pending[1][4*i]
 poles=pending[2];bounds=pending[3].coordinates;coarse=pending[4]
 coast('fine.bin').then(c=>{fine=c;refresh()}).catch(()=>{})
}
function want(k){
 if(cache[k]){lru.delete(k);lru.add(k);return Promise.resolve()}
 if(inflight.has(k))return inflight.get(k)
 const task=tile(k).then(t=>{lru.add(k);cache[k]=t
   while(lru.size>16){const ev=lru.values().next().value;lru.delete(ev);cache[ev]=null}
 }).finally(()=>inflight.delete(k))
 inflight.set(k,task);return task
}
export function frame(view,w,h){
 const sx=w/view.span, t=clamp((view.span-90)/220,0,1)
 const sy=sx*(t*clamp(h/(sx*144),.78,1.14)+(1-t)/Math.max(.27,Math.cos(view.lat*rad)))
 const cy=h/2,cx=w/2
 const x=lon=>cx+wrap(lon-view.lon)*sx,y=lat=>cy-(lat-view.lat)*sy
 const lon=px=>wrap(view.lon+(px-cx)/sx),lat=py=>view.lat+(cy-py)/sy
 return {x,y,lat,lon,sx,sy,cx,cy,w,h,span:view.span}
}
let shore,shoreJob
function shadedRegion(f){
 const left=f.lon(0)
 return f.span>=15?[]:detailKeys(left-.45,f.lat(0)+.45,left+f.span+.45,f.lat(f.h)-.45)
}
export async function focus(f,wait=false){
 if(f.span>107)return
 const jobs=[loadRegional(f,wait)]
 if(f.span<25){
  if(!shoreJob)shoreJob=closeCoast().then(data=>{shore=data;refresh()}).catch(()=>{})
  jobs.push(shoreJob)
 }
 if(f.span<15)jobs.push(loadDetail(shadedRegion(f),refresh))
 await Promise.all(jobs)
}
async function loadRegional(f,wait){
 if(f.span>107)return
 const keys=[],margin=.65
 for(let y=Math.max(0,Math.floor((90-f.lat(0)-margin)/30));y<=Math.min(5,Math.floor((90-f.lat(f.h)+margin)/30));y++){
  for(let x=Math.floor((180+f.lon(0)-margin)/30);x<=Math.floor((180+f.lon(0)+f.span+margin)/30);x++)keys.push(y*12+(x+12)%12)
 }
 if(keys.length>16)return
 const need=keys.some(k=>!cache[k]&&(wait||!inflight.has(k)))
 if(!need)return
 try{await Promise.all(keys.map(want));refresh()}catch(e){if(wait)throw e;errorNotice('Regional detail unavailable. Showing the world grid.')}
}
function plate(x,y){return poles[ids[clamp(Math.floor((90-y)*10),0,1799)*3600+clamp(Math.floor((x+180)*10),0,3599)]]}
// Rotate a location on the past Earth forward to sample the modern terrain.
export function shift(lon,lat,age,p=plate(lon,lat)){
 const {wx:a,wy:b,wz:c}=p, n=Math.hypot(a,b,c), angle=n*age/1e6
 const X=Math.cos(lat*rad)*Math.cos(lon*rad),Y=Math.cos(lat*rad)*Math.sin(lon*rad),Z=Math.sin(lat*rad)
 const d=a*X+b*Y+c*Z,u=Math.sin(angle)/n,v=Math.cos(angle),k=(1-v)*d/(n*n)
 const x=X*v+(b*Z-c*Y)*u+k*a,y=Y*v+(c*X-a*Z)*u+k*b,z=Z*v+(a*Y-b*X)*u+k*c
 return [wrap(Math.atan2(y,x)/rad),Math.asin(clamp(z,-1,1))/rad,6371.0088*2*Math.asin(Math.min(1,Math.hypot(X-x,Y-y,Z-z)/2)),p.name]
}
export async function inspect(x,y,age){
 const [lon,lat,km,name]=shift(x,y,age),a=clamp(Math.floor((lon+180)*60),0,21599),b=clamp(Math.floor((90-lat)*60),0,10799)
 const k=Math.floor(b/1800)*12+Math.floor(a/1800)
 await want(k)
 const h=cache[k].a[(b%1800)*1800+a%1800]
 return {z:(h&255)-181,sill:(h>>8)-181,name,km}
}
// Displacement table shared across changes in time. The renderer interpolates
// the unit-time horizontal velocity on the destination map. Exact spherical
// rotation is used for inspection and the displacement lookup.
let field,fieldKey
function offsets(f,w,h,dpr){
 const key=[w,h,f.span,f.lon(0),f.lat(0),f.sx,f.sy,dpr].join('/')
 if(fieldKey===key)return field
 const step=8,n=Math.ceil(w/step)+1,m=Math.ceil(h/step)+1
 const dx=new Float32Array(n*m),dy=new Float32Array(n*m)
 for(let j=0;j<m;j++){
  const y=clamp(f.lat(j*step/dpr),-89.85,89.85)
  for(let i=0;i<n;i++){
   const x=f.lon(i*step/dpr),p=shift(x,y,330000)
   dx[j*n+i]=wrap(p[0]-x)*60;dy[j*n+i]=(y-p[1])*60
  }
 }
 fieldKey=key;field={dx,dy,n};return field
}
// Classify the original cell BEFORE interpolation. The upper byte holds
// a surface ID until the very last step. We never filter encoded elevations,
// sill values, lake sentinel codes, or the closed-basin mask.
function classify(d,c,ix,iy,opt,lim){
 const {level,shelf,gray,terrain,lakeGrid}=opt,independent=Number.isFinite(opt.lakeHeight)
 const z=d&255,sill=d>>8,lake=z===233,gate=opt.gate
 let water=lim>=sill,basin=0,localWet=false
 if(gate&&ix>=gate.x&&ix<gate.x+gate.width&&iy>=gate.y&&iy<gate.y+480){
   basin=gate.depth[(iy-gate.y)*gate.width+ix-gate.x]
   if(basin){
    localWet=gate.local!=null&&gate.local>=-basin
    water=gate.marine&&localWet
    lim=gate.local==null?0:181+gate.local
   }
 }
 let r=c&255,green=(c>>8)&255,blue=(c>>16)&255
 // Keep land colors out of the turquoise sea and prevent blue halos on
 // magnified peninsulas where an RGB cell straddles the modern shoreline.
 if(terrain&&opt.closeColor&&!lake){
  if(z>181&&blue>r+12){r=green+19;blue=green-20}
  if(z<181&&water&&blue<r+22){r=53;green=133;blue=151}
 }
 if(!terrain){
  if(water||lake){r=22;green=59;blue=82}
  else{r=143;green=156;blue=126}
 }
 // Closed Japan Sea. Use the connected basin mask, not a hand-drawn polygon.
 // The main atlas can detect the same deep basin from the marine spill code.
 const inside=ix>=18420&&ix<19320&&iy>=2340&&iy<3360
 const code=inside&&lakeGrid?lakeGrid[(iy-2340)*900+ix-18420]:0
 const pocket=inside&&sill===46&&z<=lim&&lim<46
 const black=ix>=12360&&ix<13380&&iy>=2520&&iy<3000&&sill===146&&z<=lim&&lim<146
 const inland=basin?localWet&&!water:black?true:independent?code>0&&code>=-135-opt.lakeHeight:
    level< -135&&(lakeGrid?code>0&&code>=-135-level:pocket)
 const retreat=independent&&code>0&&!inland
 if(inland){
   const detail=(green-72)*.48
   r=37+detail*.55;green=170+detail;blue=167+detail*.84
 }else if(retreat){
   r=193;green=113;blue=65
 }else if(!lake&&!water&&z<181){
  const isolated=lim>=z
  if(!basin&&isolated&&z===0){r=49;green=157;blue=164;}
  else if(shelf){
   const light=.5*(green-115)+(z-115)*.12
   r=Math.min(255,231+light*.5);green=176+light*.72;blue=89+light*.74
   if(isolated){r-=36;green-=22;blue+=12}
  }else{r=145+green*.22;green=117+green*.25;blue=90}
 }else if(water&&z>181){r=68;green=181;blue=193}
 else if(water&&z>0&&lim-z<35){r+=13;green+=16;blue+=13}
 if(gray){
  const t=inland?194:retreat?146:water?232:lake?202:z<181?169:Math.min(143,40+.42*green)
  r=t;green=t;blue=t
 }
 const tag=inland||(!basin&&!lake&&!water&&z===0&&lim>=z)?6:retreat?7:lake?5:water?(z>181?4:1):z<181?(lim>=z?3:2):0
 return (tag<<24)|(blue<<16)|(green<<8)|r
}

// At high zoom each 2′ color cell spans four 1′ cells. Reconstruct color
// from neighboring centers across tile edges, including the date line.
function rgbAt(x,y){
 x=(x+10800)%10800;y=clamp(y,0,5399)
 const t=cache[((y/900)|0)*12+((x/900)|0)]
 return t?t.color[(y%900)*900+x%900]:base.color[((y/3)|0)*3600+((x/3)|0)]
}
function reliefColor(x,y,t){
 const i=x>>1,j=y>>1,di=x&1?1:-1,dj=y&1?1:-1
 const a=t.color[(j%900)*900+i%900],b=rgbAt(i+di,j),c=rgbAt(i,j+dj),d=rgbAt(i+di,j+dj)
 // Bilinear weights 9:3:3:1. Red/blue fit into independent 16-bit lanes.
 return ((((a&0xff00ff)*9+((b&0xff00ff)+(c&0xff00ff))*3+(d&0xff00ff))>>>4)&0xff00ff)|
        ((((a&0xff00)*9+((b&0xff00)+(c&0xff00))*3+(d&0xff00))>>>4)&0xff00)
}
function classifiedWindow(x0,y0,sx,sy,w,h,opt,lim,offset,age){
 let mx=0,my=0
 if(age){
  for(let i=0;i<offset.dx.length;i++){
   mx=Math.max(mx,Math.abs(offset.dx[i]*age))
   my=Math.max(my,Math.abs(offset.dy[i]*age))
  }
 }
 const left=Math.floor(x0-mx)-2,top=Math.floor(y0-my)-2
 const stride=Math.ceil(w*sx+2*mx)+6,rows=Math.ceil(h*sy+2*my)+6
 if(stride*rows>5100000)return null
 const cells=new Uint32Array(stride*rows)
 opt={...opt,closeColor:true}
 for(let j=0,k=0;j<rows;j++){
  const iy=clamp(j+top,0,10799)
  for(let i=0;i<stride;i++,k++){
   const ix=(i+left+21600)%21600
   const tile=cache[((iy/1800)|0)*12+((ix/1800)|0)]
   if(tile){
    cells[k]=classify(tile.a[(iy%1800)*1800+ix%1800],reliefColor(ix,iy,tile),ix,iy,opt,lim)
   }else{
    const p=((iy/6)|0)*3600+((ix/6)|0)
    cells[k]=classify(base.a[p],base.color[p],ix,iy,opt,lim)
   }
  }
 }
 return {cells,stride,left:left+.5,top:top+.5,edge:Math.max(.055,Math.min(.49,.63*Math.max(sx,sy)))}
}
function coverage(v,width){
 const t=Math.max(0,Math.min(1,(v-.5)/width*.5+.5))
 return t*t*(3-2*t)
}
// Interpolate color continuously inside each surface. At a shoreline use
// the fractional coverage of each surface to make a narrow antialiased edge.
export function magnify(patch,x,y,light){
 const {cells,stride,left,top,edge}=patch
 const u=x-left,v=y-top,i=u|0,j=v|0,k=j*stride+i
 const a=cells[k],b=cells[k+1],c=cells[k+stride],d=cells[k+stride+1]
 const rx=u-i,ry=v-j
 let wa=(1-rx)*(1-ry),wb=rx*(1-ry),wc=(1-rx)*ry,wd=rx*ry
 if(((a^b)|(a^c)|(a^d))>>>24){
  const A=a>>>24,B=b>>>24,C=c>>>24,D=d>>>24
  // A given class can occupy several corners of this cell. Preserve the
  // local proportions if three or more classes meet at a point.
  const sa=wa+(A===B?wb:0)+(A===C?wc:0)+(A===D?wd:0)
  const sb=wb+(B===A?wa:0)+(B===C?wc:0)+(B===D?wd:0)
  const sc=wc+(C===A?wa:0)+(C===B?wb:0)+(C===D?wd:0)
  const sd=wd+(D===A?wa:0)+(D===B?wb:0)+(D===C?wc:0)
  const na=wa*coverage(sa,edge)/(sa||1),nb=wb*coverage(sb,edge)/(sb||1)
  const nc=wc*coverage(sc,edge)/(sc||1),nd=wd*coverage(sd,edge)/(sd||1)
  const sum=na+nb+nc+nd
  if(sum>.001){wa=na/sum;wb=nb/sum;wc=nc/sum;wd=nd/sum}
 }
 const r=(a&255)*wa+(b&255)*wb+(c&255)*wc+(d&255)*wd+light
 const g=((a>>8)&255)*wa+((b>>8)&255)*wb+((c>>8)&255)*wc+((d>>8)&255)*wd+light
 const blue=((a>>16)&255)*wa+((b>>16)&255)*wb+((c>>16)&255)*wc+((d>>16)&255)*wd+light
 const tag=(ry<.5?(rx<.5?a:b):(rx<.5?c:d))&0xff000000
 return tag|(clamp(blue,0,255)<<16)|(clamp(g,0,255)<<8)|clamp(r,0,255)
}
export function paint(canvas,f,opt,dpr=1,extra=0){
 if(!base)return
 const w=Math.round(f.w*dpr),h=Math.round((f.h+extra)*dpr)
 if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h
 const ctx=canvas.getContext('2d',{alpha:false}),img=ctx.createImageData(w,h),out=new Uint32Array(img.data.buffer)
 // A modern rise uses the present shore underneath the sparse access map.
 // From +4 m, retain the +3 m footprint and add coarser whole-metre thresholds.
 const level=opt.modern&&opt.level<4?0:opt.level,lim=181+level,age=opt.motion?opt.age/330000:0
 const offset=offsets(f,w,h,dpr),{dx,dy,n}=offset
 const full=f.span<=107,st=60/(dpr*f.sx),ys=60/(dpr*f.sy),x0=(f.lon(0)+180)*60+st/2,y0=(90-f.lat(0))*60+ys/2
 const gray=opt.gray
 const patch=full&&f.span<=35&&(st<.86||ys<.72&&st<1.26)?classifiedWindow(x0,y0,st,ys,w,h,opt,lim,offset,age):null
 const gain=patch&&opt.terrain&&hasDetail(shadedRegion(f))?clamp((15-f.span)/5,0,1)*(gray?.45:1):0
 const sea=base.color,bz=base.a
 let enclosedVisible=false
 for(let j=0;j<h;j++){
  let v=y0+j*ys,q=j*w
  if(v<0||v>=10800){out.fill(0xff352211,q,q+w);continue}
  const g=(j>>3)*n,ty=(j&7)/8,ay=age*ty,by=age-ay
  let a=dx[g]*by+dx[g+n]*ay,b=dy[g]*by+dy[g+n]*ay
  for(let i=0;i<w;i+=8){
   const p=g+(i>>3)+1,ax=dx[p]*by+dx[p+n]*ay,bx=dy[p]*by+dy[p+n]*ay
   let x=x0+i*st+a,y=v+b
   const inc=st+(ax-a)/8,incy=(bx-b)/8,end=Math.min(w,i+8)
   a=ax;b=bx
   if(patch){
    for(let u=i;u<end;u++,x+=inc,y+=incy,q++){
     const rgba=magnify(patch,x,y,gain?gain*hill(x,y):0)
     if(rgba>>>24===6&&j<f.h*dpr)enclosedVisible=true
     out[q]=0xff000000|rgba
    }
    continue
   }
   for(let u=i;u<end;u++,x+=inc,y+=incy,q++){
    let ix=Math.floor(x),iy=y|0
    if(ix<0)ix+=21600;else if(ix>=21600)ix-=21600
    if(iy<0)iy=0;else if(iy>=10800)iy=10799
    let tileData=full&&cache[((iy/1800)|0)*12+((ix/1800)|0)],c,d
    if(tileData){
     const tx=ix%1800,ty=iy%1800
     d=tileData.a[ty*1800+tx];c=tileData.color[(ty>>1)*900+(tx>>1)]
    }else{
     const idx=((iy/6)|0)*3600+((ix/6)|0)
     d=bz[idx];c=sea[idx]
    }
    const rgba=classify(d,c,ix,iy,opt,lim)
    if(rgba>>>24===6&&j<f.h*dpr)enclosedVisible=true
    out[q]=0xff000000|rgba
   }
  }
 }
 if(opt.modern&&opt.riseData)opt.riseData.render(out,w,h,f,dpr,opt.level,gray)
 ctx.putImageData(img,0,0)
 ctx.setTransform(dpr,0,0,dpr,0,0)
 if(!gray){ctx.fillStyle='rgba(4,19,28,.115)';ctx.fillRect(0,0,f.w,f.h+extra)}
 overlays(ctx,f,opt,extra)
 if(opt.annotate)opt.annotate(ctx,f,opt)
 return enclosedVisible
}
function overlays(c,f,o,extra){
 const {sx,sy,span}=f,w=f.w,h=f.h+extra
 if(o.grid){
  const step=span>220?30:span>90?15:span>40?10:span>20?5:span>8?2:span>4?1:.5
  c.lineWidth=.65;c.strokeStyle=o.gray?'#0003':'#c7e9fb3b';c.beginPath()
  for(let i=-180;i<180;i+=step){let x=f.x(i);if(x<0||x>w)continue;c.moveTo(x,0);c.lineTo(x,h)}
  for(let i=-90;i<=90;i+=step){let y=f.y(i);if(y<0||y>h)continue;c.moveTo(0,y);c.lineTo(w,y)}
  c.stroke()
 }
 if(o.boundaries){
  c.strokeStyle=o.gray?'#333':'#ff9984';c.lineWidth=1.4;c.beginPath()
  for(const line of bounds){
   let prev
   for(let [lon,lat] of line){
    const x=f.x(lon),y=f.y(lat);if(prev===undefined||Math.abs(x-prev)>sx*180)c.moveTo(x,y);else c.lineTo(x,y);prev=x
   }
  }
  c.stroke()
 }
 if(o.coast){
  c.beginPath()
  const left=f.lon(0),right=left+span,top=f.lat(0),bottom=f.lat(h),lines=span<25&&shore?shore:(span<135&&fine)?fine:coarse
  for(const {p,x1,x2,y1,y2} of lines){
   if(y2<bottom||y1>top)continue
   for(let off=0;off<=360;off+=360){
    if(x2+off<left||x1+off>right)continue
    const start=(off-left)*sx
    c.moveTo(p[0]*sx+start,(top-p[1])*sy)
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i]*sx+start,(top-p[i+1])*sy)
   }
  }
  c.lineJoin='round';c.setLineDash(span>130?[2.5,2.3]:[5,3.7]);c.strokeStyle='#00000048';c.lineWidth=span>130?1.3:2.2;c.stroke()
  c.strokeStyle=o.gray?'#1a1a1a':span>130?'rgba(255,251,230,.8)':'#fff7df';c.lineWidth=span>130?.8:1.25;c.stroke();c.setLineDash([])
 }
 if(o.rivers)drawRivers(c,f,o)
 if(o.labels&&!o.eastAsia)labels(c,f,o)
}
const continents=[[-104,48,'NORTH|AMERICA'],[-59,-13,'SOUTH|AMERICA'],[17,7,'AFRICA'],[21,53,'EUROPE'],[89,47,'ASIA'],[134,-24,'AUSTRALIA'],[32,-79,'ANTARCTICA']]
const oceans=[[-139,-4,'Pacific|Ocean'],[-33,22,'Atlantic|Ocean'],[78,-21,'Indian|Ocean'],[158,4,'Pacific|Ocean'],[56,80,'Arctic Ocean'],[-60,-60,'Southern Ocean']]
const regional=[
 [135.6,39.7,'Sea of Japan|East Sea',82,1], [67.55,24.2,'Indus delta',21],[66.3,25.9,'PAKISTAN',34],[70.43,23.63,'KUTCH',15],[71.72,21.33,'GUJARAT',24],[72.65,21.43,'Gulf of Khambhat',9,1],
 [89.9,22.4,'Bengal delta',28],[88.3,17.9,'Bay of Bengal',75,1],[80.7,7.8,'SRI LANKA',42],[79.6,9.64,'Palk Strait',13,1],[77.95,11.1,'TAMIL NADU',14],
 [42.51,13.76,'Hanish sill',12,1],[43.44,12.51,'Bab el-Mandeb',16,1],[44.32,13.61,'YEMEN',17],[41.95,13,'ERITREA',10],[47.22,12.3,'Gulf of Aden',45,1],[37.7,17.7,'SUDAN',28],
 
 [51,26.4,'Persian Gulf',46,1],[56.51,26.7,'Strait of Hormuz',21,1],[59,24.6,'Gulf of Oman',36,1],[48,31,'MESOPOTAMIA',27],[47,24,'ARABIA',58],[54,30,'IRAN',45],[53.5,23.2,'ARABIAN PENINSULA',20],[51,25.25,'QATAR',9],[44,35,'Tigris',20,1],[51.2,28.8,'Zagros Mountains',16,1],
 [107,4.6,'SUNDALAND',130],[132,-14,'SAHUL',100],[100,-1,'SUMATRA',80],[114,1,'BORNEO',80],[110,-7.5,'JAVA',80],[111,13,'South China Sea',75,1],[101.25,9,'Gulf of Thailand',64,1],[122,14,'PHILIPPINES',60],[142,-5,'NEW GUINEA',70],
 [-170,66,'BERINGIA',165],[-149,65,'ALASKA',86],[157,67,'SIBERIA',112],[-178,57,'Bering Sea',120,1],[-170,71,'Chukchi Sea',53,1],[-168.8,65.8,'Bering Strait',22,1],
 [2,55,'DOGGERLAND',100],[-3,53,'BRITAIN',50],[10,61,'SCANDINAVIA',73],[20,58,'Baltic Sea',61,1],[35,43,'Black Sea',78,1],[29,41.16,'Bosporus',15,1],[28.2,40.7,'Sea of Marmara',9,1],[15,36,'Mediterranean Sea',118,1],[34,25,'Red Sea',70,1],[24,27,'SAHARA',131],
 [-42,73,'GREENLAND',150],[-86,25,'Gulf of Mexico',92,1],[-74,15,'Caribbean Sea',99,1],[-70,-26,'ANDES',74],[-60,-4,'AMAZONIA',110],[79,23,'INDIA',105],[109,35,'CHINA',89],[127.8,36.8,'KOREA',73],[124,35,'Yellow Sea',60,1],[126,28,'East China Sea',74,1],[121,23.8,'TAIWAN',57],[83,31,'HIMALAYA',85],[138,37,'JAPAN',90],[60,45,'Aral Sea',38,1],[52,42,'Caspian Sea',60,1],[64,11,'Arabian Sea',92,1],[-93,59,'Hudson Bay',95,1],[124,-8,'Timor Sea',33,1],
 [-7,32,'MOROCCO',47],[13,43,'ITALY',51],[25,39,'Aegean Sea',27,1],[30,27,'EGYPT',35],[15,20,'NORTH AFRICA',95],[27,-25,'SOUTHERN AFRICA',82],[-107,51,'CANADA',120],[-100,36,'NORTH AMERICA',150],[-104,23,'MEXICO',60],[128,-24,'AUSTRALIA',125],[147,-39,'Bass Strait',50,1],[173,-42,'NEW ZEALAND',80]]
function labels(c,f,o){
 const taken=[],s=f.span,scale=clamp(f.w/1380,.84,1.22)
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
 function add(item,kind){
  const [a,b,txt]=item,xx=f.x(a),yy=f.y(b),words=txt.split('|'),ocean=kind===1||kind===3
  if(xx<0||xx>f.w||yy<0||yy>f.h)return
  const size=(kind===1?20:kind===0?16:ocean?17:14)*scale
  const track=(kind===0?3.4:kind===1?1.6:ocean?.55:2.2)*scale
  c.letterSpacing=track+'px';c.font=(ocean?'italic '+size+'px Georgia, serif':'600 '+size+'px Source,Georgia,serif')
  let hw=Math.max(...words.map(w=>c.measureText(w).width))/2+6,hh=words.length*size*.67
  if(xx-hw<1||xx+hw>f.w-1||yy-hh<0||yy+hh>f.h-3||taken.some(([x,y,w,h])=>Math.abs(xx-x)<hw+w&&Math.abs(yy-y)<hh+h))return
  taken.push([xx,yy,hw,hh])
  c.shadowColor='rgba(3,16,25,.9)';c.shadowBlur=ocean?3:4;c.shadowOffsetY=1
  c.fillStyle=ocean?(o.gray?'#222':'#cae8f4'):'#fffdf0';c.strokeStyle=ocean&&o.gray?'#ffffffae':'#152a3690';c.lineWidth=ocean?1.5:2
  for(let i=0;i<words.length;i++){
   let y=yy+(i-(words.length-1)/2)*size*1.28
   c.strokeText(words[i],xx,y);c.fillText(words[i],xx,y)
  }
  c.shadowBlur=0;c.shadowOffsetY=0;c.shadowColor='transparent';c.letterSpacing='0px'
 }
 if(s>115){continents.forEach(p=>add(p,0));oceans.forEach(p=>add(p,1))}
 regional.forEach(p=>{if(!(o.rivers&&p[2]==="CHINA")&&s<=p[3]&&(!['SUNDALAND','SAHUL','BERINGIA','DOGGERLAND'].includes(p[2])||o.level<-30))add(p,p[4]?3:2)})
}
