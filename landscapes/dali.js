// The two maps have independent extents. Only the large map responds to
// pan and zoom. Both share the date, selected place and evidence layers.
import {paint,frame,focus} from '../terrain.js?atlas=3'
import {fmt} from '../time.js?pulses=1'
import {heightAt} from './model.js?v=2'
const $=id=>document.getElementById(id)
const bp=t=>t?fmt(t)+' BP':'Modern reference'
const signed=(v,e)=>fmt(v,1)+(e==null?'':' ± '+fmt(e,1))
const text=(el,t)=>{if(el.textContent!==t)el.textContent=t}
function label(c,f,place,tint,offset=0){
 const [title,lon,lat]=place,x=f.x(lon),y=f.y(lat)
 c.font='600 12px DM,sans-serif';c.textBaseline='middle';c.textAlign='left'
 const width=c.measureText(title).width+12
 const left=x+width+11>f.w?Math.max(2,x-width-9):x+9
 const top=Math.min(f.h-20,Math.max(1,y-10+offset))
 c.fillStyle=tint?'#ffe0a0':'#071c29ef'
 c.beginPath();c.roundRect(left,top,width,20,4);c.fill()
 c.fillStyle=tint?'#122837':'white';c.fillText(title,left+6,top+10)
 c.beginPath();c.arc(x,y,4.8,0,Math.PI*2);c.fillStyle=tint?'#ffda86':'#b9fff5';c.strokeStyle='#102433';c.lineWidth=1.8;c.fill();c.stroke()
}
export function locator(d,site,o,mode,arrows){
 const canvas=$('locator'),w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const f=frame({lon:104.9,lat:41.55,span:43},w,h)
 const selected=d.places[site]
 const pair=mode==='jade'?[8,7]:mode==='move'?[1,6]:null
 const names=pair?pair.map(i=>d.places[i][0]).join(' to '):selected[0]
 const alt='Regional map · '+names
 if(canvas.getAttribute('aria-label')!==alt)canvas.setAttribute('aria-label',alt)
 paint(canvas,f,{...o,labels:false,annotate(c){
  if(pair){
   arrows(c,f,[mode])
   label(c,f,d.places[pair[0]],false,-22)
   label(c,f,d.places[pair[1]],true,21)
  }else{
   const anchor=site===0||site===7||site===9||site===1?10:0
   label(c,f,d.places[anchor],false)
   label(c,f,selected,true)
  }
 }},Math.min(2,Math.max(1.4,devicePixelRatio)))
 focus(f)
}

// The chart uses a linear age axis. The two 1,600 BP readings have their
// own hit targets and are also individually addressable from the selector.
export function makeShoreChart(d,rows,onSelect){
 const plot=$('graph'),picker=$('ridgePick'),ctx=plot.getContext('2d')
 const basin=d.basins[0]
 for(const [i,r] of rows.entries())picker.add(new Option((r.lon?r.id+' · ':'')+bp(r.age),String(i)))
 let current=-1,points=[]
 const choose=i=>onSelect(Math.min(Math.max(0,i),rows.length-1))
 picker.onchange=()=>choose(+picker.value)
 plot.onkeydown=e=>{
  const action={ArrowLeft:current-1,ArrowRight:current+1,Home:0,End:rows.length-1}[e.key]
  if(action!=null){e.preventDefault();choose(action)}
 }
 plot.onclick=e=>{
  const near=points.map(([x,y],i)=>({i,dist:Math.hypot(x-e.offsetX,y-e.offsetY)})).sort((a,b)=>a.dist-b.dist)
  let index=near[0].i
  if(index===current&&near[1].dist<12&&rows[near[1].i].age===rows[index].age)index=near[1].i
  choose(index)
 }
 return function render(age,height,active){
  const w=plot.clientWidth,H=plot.clientHeight
  if(w<90||H<50)return
  const ratio=Math.min(3,Math.max(1.5,devicePixelRatio))
  if(plot.width!==Math.round(w*ratio)||plot.height!==Math.round(H*ratio)){
   plot.width=Math.round(w*ratio);plot.height=Math.round(H*ratio)
  }
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,H)
  const left=46,right=w-13,bottom=H-25,top=23
  const X=t=>left+(right-left)*(1-t/d.start),Y=z=>bottom-(bottom-top)*(z-1220)/70
  function line(x,y,x2,y2,color,weight=1){
   ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()
  }
  ctx.font='12px DM,sans-serif';ctx.fillStyle='#bdd5dd'
  ctx.textAlign='left';ctx.fillText('Elevation (m)',1,12)
  ctx.textAlign='right'
  for(const z of [1280,1260,1240,1220]){
   line(left,Y(z),right,Y(z),'#365362')
   ctx.fillText(fmt(z),left-7,Y(z)+4)
  }
  for(const t of (w<480?[12000,6000,0]:[12000,9000,6000,3000,0])){
   ctx.textAlign=t===0?'right':'center';ctx.fillText(t?fmt(t)+' BP':'Today',X(t)+(t===0?9:0),H-5)
  }
  const curve=basin.curve
  ctx.beginPath()
  for(const [i,[t,z]] of curve.entries()){
   if(i)ctx.lineTo(X(t),Y(z));else ctx.moveTo(X(t),Y(z))
  }
  ctx.lineWidth=1.7;ctx.strokeStyle='#60cec6';ctx.stroke()
  ctx.lineTo(right,bottom);ctx.lineTo(left,bottom);ctx.closePath()
  const shade=ctx.createLinearGradient(0,top,0,bottom)
  shade.addColorStop(0,'#36c9bf36');shade.addColorStop(1,'#36c9bf05')
  ctx.fillStyle=shade;ctx.fill()
  const index=active>=0?active:rows.reduce((a,r,i)=>Math.abs(age-r.age)<Math.abs(age-rows[a].age)?i:a,0)
  const r=rows[index],exact=age===r.age&&Math.abs(height-r.elevation)<.01
  current=index
  points=rows.map(p=>[X(p.age),Y(p.elevation)])
  line(X(age),top-7,X(age),bottom,'#a5dbe0')
  for(const [i,p] of rows.entries())if(p.error){
   const lo=X(Math.min(d.start,p.age+p.error)),hi=X(Math.max(0,p.age-p.error)),y=Y(p.elevation)
   line(lo,y,hi,y,i===index?'#ffe8b1':'#c2a973',i===index?2.3:1.4)
  }
  function dot(x,y,r,fill,stroke){
   ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();ctx.stroke()
  }
  for(const [i,[x,y]] of points.entries())if(i!==index)dot(x,y,4.6,rows[i].error?'#ffcd77':'#94f0e4','#102130')
  const [x,y]=points[index]
  dot(x,y,7,r.error?'#ffcb74':'#94f0e4','#fff5dc')
  ctx.textAlign=x>right-70?'right':'left'
  ctx.font='600 12px DM,sans-serif';ctx.fillStyle='#ffe5ab'
  if(r.error)ctx.fillText(r.id,x+(x>right-70?-8:8),y-10)
  if(!exact)dot(X(age),Y(height??heightAt(curve,age)),4,'#fff','#0b1d29')
  if(picker.value!==String(index))picker.value=String(index)
  text($('ridgeLabel'),exact?'Selected shoreline':'Nearest shoreline record')
  text($('sampleNote'),r.error?'Beach '+r.id+' · '+fmt(r.age)+' ± '+fmt(r.error)+' years before 1950'+(r.age===1600?' · R10 and R12 have separate elevations.':''):'The modern lake used in the study.')
  text($('recordArea'),signed(r.area,r.areaError)+' km²')
  text($('recordVolume'),signed(r.volume,r.volumeError)+' km³')
  text($('recordLevel'),fmt(r.elevation,1)+' m')
 }
}
