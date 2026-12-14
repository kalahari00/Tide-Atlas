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
export async function focus(f,wait=false){
 if(f.span>107)return
 const keys=[],margin=.65
 for(let y=Math.max(0,Math.floor((90-f.lat(0)-margin)/30));y<=Math.min(5,Math.floor((90-f.lat(f.h)+margin)/30));y++){
  for(let x=Math.floor((180+f.lon(0)-margin)/30);x<=Math.floor((180+f.lon(0)+f.span+margin)/30);x++)keys.push(y*12+(x+12)%12)
 }
 if(keys.length>16)return
 const need=keys.some(k=>!cache[k])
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
export function paint(canvas,f,opt,dpr=1,extra=0){
 if(!base)return
 const w=Math.round(f.w*dpr),h=Math.round((f.h+extra)*dpr)
 if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h
 const ctx=canvas.getContext('2d',{alpha:false}),img=ctx.createImageData(w,h),out=new Uint32Array(img.data.buffer)
 const level=opt.level,lim=181+level,age=opt.motion?opt.age/330000:0
 const {dx,dy,n}=offsets(f,w,h,dpr)
 const full=f.span<=107,st=60/(dpr*f.sx),ys=60/(dpr*f.sy),x0=(f.lon(0)+180)*60+st/2,y0=(90-f.lat(0))*60+ys/2
 const shelf=opt.shelf,gray=opt.gray,terrain=opt.terrain
 const sea=base.color,bz=base.a
 const lakeGrid=opt.lakeGrid,independent=Number.isFinite(opt.lakeHeight)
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
    const z=d&255,sill=d>>8,water=lim>=sill,lake=z===233
    let r=c&255,green=(c>>8)&255,blue=(c>>16)&255
    if(!terrain){
     if(water||lake){r=22;green=59;blue=82}
     else{r=143;green=156;blue=126}
    }
    // Closed Japan Sea. Use the connected basin mask, not a hand-drawn polygon.
    // The main atlas can detect the same deep basin from the marine spill code.
    const inside=ix>=18420&&ix<19320&&iy>=2340&&iy<3360
    const code=inside&&lakeGrid?lakeGrid[(iy-2340)*900+ix-18420]:0
    const pocket=inside&&sill===46&&z<=lim&&lim<46
    const inland=independent?code>0&&code>=-135-opt.lakeHeight:
       level< -135&&(lakeGrid?code>0&&code>=-135-level:pocket)
    const retreat=independent&&code>0&&!inland
    if(inland){
      const detail=(green-72)*.48
      r=37+detail*.55;green=170+detail;blue=167+detail*.84
      if(j<f.h*dpr)enclosedVisible=true
    }else if(retreat){
      r=193;green=113;blue=65
    }else if(!lake&&!water&&z<181){
     const isolated=lim>=z
     if(isolated&&z===0){r=49;green=157;blue=164;if(j<f.h*dpr)enclosedVisible=true}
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
    out[q]=0xff000000|(blue<<16)|(green<<8)|r
   }
  }
 }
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
  const left=f.lon(0),right=left+span,top=f.lat(0),bottom=f.lat(h),lines=(span<135&&fine)?fine:coarse
  for(const {p,x1,x2,y1,y2} of lines){
   if(y2<bottom||y1>top)continue
   for(let off=0;off<=360;off+=360){
    if(x2+off<left||x1+off>right)continue
    const start=(off-left)*sx
    c.moveTo(p[0]*sx+start,(top-p[1])*sy)
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i]*sx+start,(top-p[i+1])*sy)
   }
  }
  c.setLineDash(span>130?[2.5,2.3]:[5,3.7]);c.strokeStyle='#00000048';c.lineWidth=span>130?1.3:2.2;c.stroke()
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
