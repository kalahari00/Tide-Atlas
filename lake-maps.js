import {width,height,initial} from './divide.js'

const images=new Map()
function image(path){
 if(!images.has(path)){
   const im=new Image();im.src=path
   images.set(path,im.decode().then(()=>im))
 }
 return images.get(path)
}
async function pixels(path,mono=true){
 const img=await image(path),c=document.createElement('canvas')
 c.width=img.width;c.height=img.height
 const g=c.getContext('2d')
 g.drawImage(img,0,0)
 const data=g.getImageData(0,0,c.width,c.height).data
 if(!mono)return data
 const channel=new Uint8Array(img.width*img.height)
 for(let i=0;i<channel.length;i++)channel[i]=data[4*i]
 return channel
}
let rasters
export async function loadBay(){
 rasters??=Promise.all(['caspian-mask.png','caspian-lagoon.png'].map(p=>pixels(p)).concat([19,20,18].map(n=>pixels('maps/'+n+'.webp',false))))
 const [main,lagoon,earth,east,west]=await rasters
 return {main,lagoon,earth,east,west}
}
export const photo=year=>image('aral/'+year+'.jpg')
const read=async path=>{
 const r=await fetch(path)
 if(!r.ok)throw Error('Missing '+path)
 return r.json()
}
let records
export function loadAral(){
 return records??=Promise.all([read('aral-history.json'),read('whole-aral.json')])
}

function title(g,x,y,text,size=15,water=false){
 g.save()
 g.textAlign='center';g.textBaseline='middle'
 g.font=water?'italic '+size+'px Georgia,serif':'600 '+size+'px DM,sans-serif'
 g.lineWidth=3;g.lineJoin='round';g.strokeStyle='#031923bf';g.fillStyle='#fffae8'
 g.shadowColor='#031923bf';g.shadowBlur=4
 const lines=text.split('|')
 lines.forEach((w,i)=>{
   const yy=y+(i-(lines.length-1)/2)*size*1.12
   g.strokeText(w,x,yy);g.fillText(w,x,yy)
 })
 g.restore()
}
function pin(g,x,y,text,dx,dy,tint='#ffd278'){
 const end=x+dx,b=y+dy
 g.save();g.font='600 12px DM, sans-serif'
 const w=g.measureText(text).width+18
 const a=Math.max(4,Math.min(g.canvas.clientWidth-w-4,end-w/2))
 g.beginPath();g.moveTo(x,y);g.lineTo(end,b);g.lineWidth=3;g.strokeStyle='#071923aa';g.stroke()
 g.lineWidth=1.4;g.strokeStyle=tint;g.stroke()
 g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fillStyle=tint;g.fill();g.strokeStyle='#0a2332';g.lineWidth=2;g.stroke()
 g.beginPath();g.roundRect(a,b-12,w,24,6)
 g.fillStyle='#071c2bf0';g.fill();g.textAlign='center';g.textBaseline='middle';g.fillStyle=tint;g.fillText(text,a+w/2,b)
 g.restore()
}
function scale(g,h,units,px){
 g.save()
 g.fillStyle='#071b28bf';g.beginPath();g.roundRect(10,h-36,px+20,27,5);g.fill()
 g.strokeStyle='#fff';g.fillStyle='#fff';g.textAlign='center';g.font='11px DM, sans-serif'
 g.fillText(units+' km',20+px/2,h-21)
 g.beginPath();g.moveTo(20,h-19);g.lineTo(20,h-16);g.lineTo(20+px,h-16);g.lineTo(20+px,h-19);g.stroke()
 g.restore()
}
function setup(canvas,density=2){
 const w=canvas.clientWidth,h=canvas.clientHeight
 const ratio=Math.min(density,Math.max(1.35,devicePixelRatio)),nx=Math.round(w*ratio),ny=Math.round(h*ratio)
 if(canvas.width!==nx||canvas.height!==ny){canvas.width=nx;canvas.height=ny}
 const g=canvas.getContext('2d')
 g.setTransform(nx/w,0,0,ny/h,0,0)
 return {g,w,h,nx,ny}
}
export function drawAral(canvas,data,img,s,region,reference,trace){
 const {g,w,h}=setup(canvas)
 const north=region==='north',south=region==='south',historic=s.t<2000
 const k=north?Math.min(w/305,h/222):south?Math.min(w/450,h/510):Math.min(w/575,h/718)
 const x=w/2-k*(north?437:south?303:360)
 const y=north?(h-219*k)/2:h/2-k*(south?349:360)
 const i=s.t-2000,edge=historic?s.path:north?data.northPaths[i]:data.paths[i]
 const frame=new Path2D(edge)
 const old=new Path2D(data.baselinePath)
 g.save()
 // Neutral margins maintain a consistent scale across the entire record.
 const matte=g.createLinearGradient(0,0,0,h)
 matte.addColorStop(0,'#152f3d');matte.addColorStop(1,'#0b1c29')
 g.fillStyle=matte;g.fillRect(0,0,w,h)
 g.translate(x,y);g.scale(k,k)
 g.drawImage(img,0,0)
 if(historic){
   g.fillStyle='#142d3b35';g.fillRect(0,0,720,720)
   g.fillStyle='#d5ac72e6';g.fill(old,'evenodd')
   const blue=g.createLinearGradient(150,650,500,50)
   blue.addColorStop(0,'#084667');blue.addColorStop(.46,'#0a6684');blue.addColorStop(1,'#27acac')
   g.fillStyle=blue;g.fill(frame,'evenodd')
   g.save();g.clip(frame,'evenodd')
   // Soft edge on the water side emphasizes the modeled shoreline.
   g.lineWidth=8;g.strokeStyle='#91fcff26';g.stroke(frame)
   g.lineWidth=20;g.strokeStyle='#91fcff0e';g.stroke(frame);g.restore()
   g.lineWidth=1.7/k;g.strokeStyle='#ffcf77';g.stroke(old)
 }
 if(reference){
   const ref=new Path2D(north?data.northPaths[4]:data.paths[0])
   g.setLineDash([4/k,3/k]);g.strokeStyle='#0c2028aa';g.lineWidth=3/k;g.stroke(ref)
   g.strokeStyle='#fffcef';g.lineWidth=1.3/k;g.stroke(ref);g.setLineDash([])
 }
 if(trace){
   g.strokeStyle='#061f2966';g.lineWidth=2.5/k;g.stroke(frame)
   g.strokeStyle='#6defe0';g.lineWidth=1.25/k;g.stroke(frame)
 }
 g.restore()
 if(!historic){
  const [dx,dy]=data.dam
  pin(g,x+dx*k,y+dy*k,s.t<2005?'Future dam site':s.t===2005?'Dam year':'Kok-Aral Dam',north?65:56,north?(w<400?26:36):29)
 }
 if(north){
  title(g,x+409*k,y+99*k,'North Aral Sea',w<370?14:18,true)
  title(g,x+531*k,y+178*k,'Syr Darya',13,true)
 }else if(south){
  title(g,x+160*k,y+365*k,'West',16,true)
  title(g,x+352*k,y+405*k,'Eastern basin',15,true)
 }else if(s.t<1986){
  title(g,x+325*k,y+325*k,'Aral Sea',w<385?19:25,true)
 }else{
  title(g,x+392*k,y+93*k,'North Aral',w<390?13:15,true)
  title(g,x+(historic?338:193)*k,y+383*k,'South Aral',w<390?14:17,true)
 }
}
const bound=n=>Math.max(0,Math.min(255,n))
function rgba(r,g,b){return (255<<24)|(bound(b)<<16)|(bound(g)<<8)|bound(r)}
const ramp=Array.from({length:256},(_,i)=>rgba(17+.19*i,68+.41*i,93+.31*i))
function water(n){return ramp[bound(n)|0]}
let cache={}
function dataLayer(g,nx,ny,key,build){
 if(cache.key!==key||cache.nx!==nx||cache.ny!==ny)
   cache={nx,ny,key,im:g.createImageData(nx,ny),...build()}
 return cache
}
export function drawBay(canvas,data,s,near,reference){
 const {g,w,h,nx,ny}=setup(canvas,1.65)
 // Local equirectangular view. Images are georeferenced by outer pixel edges.
 const [lon,lat,spanX,spanY]=near?[53.48,41.25,4.3,2.95]:[51.1,42.05,10.5,13.9]
 const cos=Math.cos(lat*Math.PI/180),sy=Math.min(h/spanY,w/(spanX*cos)),sx=sy*cos
 const X=v=>w/2+(v-lon)*sx,Y=v=>h/2+(lat-v)*sy
 const stage=128,lag=256-Math.round(255*s.share)
 const cacheKey=['bay',near,w,h].join(':')
 const {im,land,depth,base,mask,wet,pale}=dataLayer(g,nx,ny,cacheKey,()=>{
   const count=nx*ny,land=new Uint32Array(count),depth=new Uint32Array(count),base=new Uint8Array(count),mask=new Uint8Array(count),wet=new Uint8Array(count),pale=new Uint32Array(count)
   const L=new Float32Array(nx)
   for(let i=0;i<nx;i++)L[i]=lon+((i+.5)/nx-.5)*w/sx
   for(let j=0;j<ny;j++){
    const phi=lat-( (j+.5)/ny-.5)*h/sy
    for(let i=0;i<nx;i++){
      const k=j*nx+i,x=Math.floor((L[i]-45)*120),y=Math.floor((49-phi)*120)
      const m=x>=0&&x<1440&&y>=0&&y<1680?y*1440+x:-1
      const tile=L[i]>=60?data.east:L[i]<30?data.west:data.earth
      const p=4*(Math.min(899,Math.max(0,Math.floor((60-phi)*30)))*900+Math.floor((L[i]%30)*30))
      let r=tile[p],v=tile[p+1],b=tile[p+2]
      const a=mask[k]=data.main[m]||0,t=wet[k]=data.lagoon[m]||0
      const light=5*Math.sin(i*12.548+j*8.23)+3*Math.sin(i*.71-j*1.31)+3*Math.sin(i*.32+j*.23)
      if(b>r+24&&L[i]>45&&L[i]<57&&phi>35&&phi<48.7){
        r=184+light;v=158+light;b=111+light
      }
      land[k]=rgba(r*.86+6,v*.87+10,b*.83+13)
      pale[k]=rgba(218+light,193+light,149+light)
      if(a||t){
       const d=Math.min(31,Math.round(31*120/sy*h/ny))
       const edge=([1,3,7,15].reduce((sum,k)=>{
          const e=Math.max(1,Math.round(d*k*.1))
          return sum+[e,-e,1440*e,-1440*e].filter(z=>!data.main[m+z]).length
       },0))
       depth[k]=t?rgba(46+light,147+light,151+light):water(73+Math.min(115,Math.max(-34,(phi-40)*16))+edge*9+light*.55)
       base[k]=+(t>=256-Math.round(255*9500/18428))
      }
    }
   }
   return {land,depth,base,mask,wet,pale}
 })
 const pixels=new Uint32Array(im.data.buffer)
 for(let k=0;k<pixels.length;k++){
    pixels[k]=wet[k]?(wet[k]>=lag?depth[k]:pale[k]):mask[k]>=stage?depth[k]:land[k]
    if(reference&&base[k]&&(!base[k-1]||!base[k+1]||!base[k-nx]||!base[k+nx])&&k%8<5&&k>nx&&k<pixels.length-nx&&k%nx>0&&k%nx<nx-1)pixels[k]=0xfffef7ff
 }
 g.putImageData(im,0,0)
 const text=(x,y,t,size=14,isWater=false)=>{if(X(x)>24&&X(x)<w-24&&Y(y)>13&&Y(y)<h-16)title(g,X(x),Y(y),t,size,isWater)}
 if(near){
    text(52.24,41.91,'Caspian|Sea',16,true);text(53.75,41.41,'Kara-Bogaz-Gol',w<380?14:17,true)
    text(54.06,40.21,'TURKMENISTAN',12)
    pin(g,X(52.91),Y(41.08),s.t<1980?'Open strait':s.t>1992?'Dam removed':s.t===1992?'Dam removal year':s.t>=1984?'Limited inflow':'Strait closed',-33,55)
 }else{
    text(50.8,41.53,'Caspian|Sea',w<380?16:19,true)
    text(46.4,45.85,'RUSSIA',12);text(54.4,47.5,'KAZAKHSTAN',12);text(w<440?47.9:49.7,36.45,'IRAN',12)
    text(55.7,39,'TURKMENISTAN',11);text(46.0,40,'AZERBAIJAN',11)
    pin(g,X(52.91),Y(41.08),'Kara-Bogaz-Gol',Math.min(w*.2,90),-43)
 }
 const units=near?30:200
 scale(g,h,units,units*sy/111.195)
}
// Continuous shaded ground outside the modeled water. The display texture
// never changes bed elevations or water storage.
const random=new Float32Array(65536)
let seed=87651
for(let i=0;i<random.length;i++){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 random[i]=seed/2147483648-1
}
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),k=j*256+i
 let a=x-i,b=y-j
 a=a*a*(3-2*a);b=b*b*(3-2*b)
 return (1-b)*((1-a)*random[k&65535]+a*random[(k+1)&65535])+b*((1-a)*random[(k+256)&65535]+a*random[(k+257)&65535])
}
function stream(g,cx,cy,factor,z,west,W,bed){
 const step=west?1:-1
 g.save()
 g.beginPath()
 for(let u=west?0:W;west?u<=cx:u>=cx;u+=step){
   const x=(u-cx)/factor*.25
   const y=5*Math.sin(.077*x)+3*Math.sin(.17*x)+1.1*Math.sin(.32*x)
   const j=Math.round(height/2+4*y),i=Math.round(width/2+4*x)
   if(i>=0&&i<width&&bed[j*width+i]<=z)break
   g.lineTo(u,cy+factor*4*y)
 }

 g.lineWidth=3.4;g.strokeStyle='#394b42a1';g.stroke()
 g.lineWidth=1.7;g.strokeStyle='#92deec';g.stroke()
 g.restore()
}
export function drawDivide(canvas,terrain,s,reference){
 const {g,w,h,nx,ny}=setup(canvas,1.6)
 const factor=Math.min(w/554,h/360),cx=w*.5,cy=h*.5
 const {im,dry,beds}=dataLayer(g,nx,ny,'divide:'+terrain.sill+':'+w+':'+h,()=>{
  const dry=new Uint32Array(nx*ny),beds=new Float32Array(nx*ny)
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=((i+.5)*w/nx-cx)/factor+width/2,y=((j+.5)*h/ny-cy)/factor+height/2
    const a=Math.min(width-2,Math.max(1,Math.round(x))),b=Math.min(height-2,Math.max(1,Math.round(y)))
    const k=b*width+a,z=terrain.bed[k],l=j*nx+i
    const slope=(terrain.bed[k+1]-terrain.bed[k-1]+terrain.bed[k+width]-terrain.bed[k-width])
    const large=noise(x/75,y/75),mid=noise(x/31,y/31)
    const rough=9*noise(x/7,y/7)+5*noise(x/3,y/3)+4*noise(x,y)
    const fade=Math.max(0,Math.min(1,(z-initial)/23))
    const tone=(1-fade)*Math.tanh(slope*.7)*13+large*15+mid*10+rough
    const high=fade*(.8+.4*large+.24*mid)
    const contour=z<initial&&z%5<.3?12:0
    dry[l]=z<initial?rgba(231+tone*.55-contour,175+tone*.62-contour,96+tone*.6-contour):
       rgba(162+tone-56*high,162+tone-33*high,114+tone-13*high)
    beds[l]=z
  }
  return {dry,beds}
 })
 const out=new Uint32Array(im.data.buffer)
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const k=j*nx+i,z=beds[k],a=i<nx/2,depth=(a?s.w.h:s.e.h)-z
   const d=Math.max(0,1-depth/24)
   out[k]=depth>0?(s.joined||a?water(30+190*d):rgba(35+48*d,77+76*d,139+70*d)):dry[k]
   if(reference&&z<initial&&(beds[k-1]>=initial||beds[k+1]>=initial||beds[k-nx]>=initial||beds[k+nx]>=initial)&&((i+j)%13)<9)out[k]=0xfff7f5fc
 }
 g.putImageData(im,0,0)
 stream(g,cx,cy,factor,s.w.h,true,w,terrain.bed)
 stream(g,cx,cy,factor,s.e.h,false,w,terrain.bed)
 title(g,cx-142*factor,cy-9*factor,'West',17,true);title(g,cx+132*factor,cy+5*factor,'East',17,true)
 pin(g,cx,cy,'Ridge · '+s.sill+' m',0,-Math.min(105,cy*.66))
 if(!s.joined&&Math.abs(s.spill)>.001&&Math.max(s.w.h,s.e.h)>=s.sill-1e-6)title(g,cx,cy+18,s.spill>0?'Flow east':'Flow west',13)
 scale(g,h,20,80*factor)
}
