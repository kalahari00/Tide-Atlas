import {active} from './field-model.js'
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
function trace(lines,f,close=false){
 const p=new Path2D()
 for(const l of lines){
  for(let i=0;i<l.length;i++){
   const x=f.x(l[i][0]),y=f.y(l[i][1])
   if(i===0)p.moveTo(x,y);else p.lineTo(x,y)
  }
  if(close)p.closePath()
 }
 return p
}
// Cache static paths while the date cursor moves.
const paths=new WeakMap()
function path(lines,f,close=false){
 const key=[f.lon(0),f.lat(0),f.sx,f.sy,close].join(',')
 let hit=paths.get(lines)
 if(hit?.key!==key){hit={key,p:trace(lines,f,close)};paths.set(lines,hit)}
 return hit.p
}
const colors={light:'#f6bb6070',foraging:'#068064a6',farming:'#bb2053ed'}
const gray={light:'#ffffff4f',foraging:'#51515170',farming:'#111111ce'}
function catalog(c,f,s,g){
 const data=s.catalog
 if(!data)return
 if(s.record.kind==='land'){
  for(const group of data.slices[s.layer]){
   const p=path(group.rings,f,true)
   c.fillStyle=(g?gray:colors)[group.id]
   c.fill(p,'evenodd')
   if(group.id==='farming'){c.lineWidth=.7;c.strokeStyle=g?'#000':'#ffe6c9';c.stroke(p)}
  }
  return
 }
 const size=s.record.kind==='bronze'?.25:.5
 for(const cell of data.cells){
  const n=cell[s.layer]
  if(!n)continue
  const x=f.x(cell.lon-size/2),y=f.y(cell.lat+size/2)
  const w=f.sx*size,h=f.sy*size
  if(x>f.w||x+w<0||y>f.h||y+h<0)continue
  const color=g?'30,30,30':s.layer==='dates'?'23,77,170':'161,34,93'
  c.fillStyle='rgba('+color+','+Math.min(.91,.45+Math.log2(n)*.10)+')'
  c.fillRect(x,y,w,h)
  c.strokeStyle='#fff9dfd9';c.lineWidth=.7;c.strokeRect(x,y,w,h)
  if(w>19&&h>15){
   c.fillStyle='white';c.font='600 11px DM, sans-serif'
   c.textAlign='center';c.textBaseline='middle';c.lineWidth=2.6;c.strokeStyle='#241c37ab'
   c.strokeText(n,x+w/2,y+h/2);c.fillText(n,x+w/2,y+h/2)
  }
 }
}
export function cellAt(c,f,s,x,y){
 if(!s.catalog)return
 if(s.record.kind==='land')return s.catalog.slices[s.layer].find(d=>c.isPointInPath(path(d.rings,f,true),x,y,'evenodd'))
 const d=s.record.kind==='bronze'?.125:.25
 return s.catalog.cells.find(a=>a[s.layer]&&Math.abs(a.lon-f.lon(x))<=d&&Math.abs(a.lat-f.lat(y))<=d)
}
function rivers(c,f,s,g){
 const width=clamp(f.sx/41,.74,1.28)
 const line=(arr,color,w,edge)=>{
  const p=path(arr,f)
  if(edge){c.strokeStyle=edge;c.lineWidth=w+1.45;c.stroke(p)}
  c.strokeStyle=color;c.lineWidth=w;c.stroke(p)
 }
 if(s.flow){
  line(s.net.minor,g?'#444':'#216887b3',.77*width)
  line(s.net.major,g?'#333':'#075f87d1',1.17*width,g?'#fff':'#d7eff38c')
 }
 if(s.modern)line(s.net.modern,g?'#fff':'#c6f7ff',1.46*width,g?'#131313':'#114567')
}
function scale(c,f,g){
 const km=111.195*Math.cos(f.lat(f.h/2)*Math.PI/180)/f.sx
 const target=km*Math.min(104,f.w*.2)
 const t=10**Math.floor(Math.log10(target))
 const dist=[5,2,1].find(n=>n*t<=target)*t
 const x=17,y=f.h-15,w=dist/km
 c.fillStyle=g?'#181818':'#0a1f30da'
 c.beginPath();c.roundRect(x-8,y-24,w+16,32,5);c.fill()
 c.fillStyle='white';c.textAlign='center';c.textBaseline='middle';c.font='500 11px DM, sans-serif'
 c.fillText(dist>=1?dist+' km':Math.round(dist*1000)+' m',x+w/2,y-13)
 c.strokeStyle='white';c.lineWidth=1.6
 c.beginPath();c.moveTo(x,y-4);c.lineTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w,y-4);c.stroke()
}
const riverText={
 indus:[[69.7,26.7,'Indus'],[74.5,31.25,'Sutlej'],[74.1,30.7,'Ravi'],[80,25.3,'Yamuna'],[85.8,25.6,'Ganges'],[92.6,26.42,'Brahmaputra'],[76.6,22.3,'Narmada'],[80.4,18.4,'Godavari'],[78.4,16.2,'Krishna']],
 anatolia:[[38.1,37.55,'Euphrates'],[40.85,37.72,'Tigris'],[34.2,39.6,'Kızılırmak'],[30.6,40.1,'Sakarya'],[41,39.05,'Murat'],[43.1,40,'Aras']]
}
function markers(c,f,s,g){
 const a=s.selected
 const entries=s.points.filter(e=>!s.only||active(e,s.age)).slice()
 entries.sort((b,d)=>Number(d===a)-Number(b===a)||Number(active(d,s.age))-Number(active(b,s.age)))
 const boxes=[],dots=[],used=new Set(),small=f.w<540
 const font=small?11.5:clamp(f.w/64,12,16)
 const occupied=(x,y,w,h)=>x+w>f.w-4||x-w<4||y+h>f.h-3||y-h<3||(x+w>f.w-55&&y-h<139)||(x-w<133&&y+h>f.h-42)||boxes.some(b=>Math.abs(b.x-x)<w+b.w+4&&Math.abs(b.y-y)<h+b.h+3)
 c.textBaseline='middle';c.textAlign='center'
 for(const p of entries){
  const x=f.x(p.lon),y=f.y(p.lat),loc=p.lon+','+p.lat
  if(x<0||x>f.w||y<0||y>f.h||used.has(loc))continue
  used.add(loc)
  dots.push({x,y,p})
 }
 // Try label positions around each anchor. A leader line indicates displacement.
 if(s.names)for(const d of dots){
  const {x,y,p}=d,selected=p===a
  const name=p.name.split(' · ')[0]
  c.font='600 '+font+'px DM,sans-serif'
  const w=c.measureText(name).width/2+6,h=font/2+4
  let best,score=Infinity
  for(let i=0;i<8;i++){
   const dy=(2*h+4)*i
   for(const dir of [1,-1])for(const side of [0,-1,1]){
    let u=clamp(x+(w+10)*side,w+4,f.w-w-4),v=y+dir*(dy+(side?0:h+9))
    if(occupied(u,v,w,h)||dots.some(t=>Math.abs(t.x-u)<w+6&&Math.abs(t.y-v)<h+6))continue
    const cost=Math.hypot((u-x)*.68,y-v)+(side===0?0:2)
    if(cost<score){best={x:u,y:v,w,h,p,d,name};score=cost}
   }
  }
  if(best&&(score<(small?94:135)||selected))boxes.push(best)
 }
 for(const b of boxes){
  c.beginPath();c.moveTo(b.d.x,b.d.y);c.lineTo(b.x,b.y)
  c.lineWidth=2.6;c.strokeStyle='#081825bb';c.stroke()
  c.lineWidth=1;c.strokeStyle='#fff7da';c.stroke()
 }
 for(const {x,y,w,h,p,name} of boxes){
  const selected=p===a,lit=active(p,s.age)
  c.fillStyle=g?(selected?'#fff':'#1b1b1b'):selected?'#ffda85':lit?'#133f51':'#0c2334e6'
  c.beginPath();c.roundRect(x-w,y-h,2*w,2*h,5);c.fill()
  if(lit&&!selected){c.strokeStyle=g?'white':'#6ff0df';c.lineWidth=1.6;c.stroke()}
  c.fillStyle=selected?'#0c1e2b':'#fff'
  c.fillText(name,x,y)
 }
 for(const {x,y,p} of dots.slice().reverse()){
  const selected=p===a
  c.strokeStyle='#102536';c.lineWidth=1.65
  c.fillStyle=g?'#fff':selected?'#ffd474':active(p,s.age)?'#56f0d1':'#e4eef5'
  c.beginPath();c.arc(x,y,selected?5.6:3.8,0,Math.PI*2);c.fill();c.stroke()
  if(selected){c.beginPath();c.arc(x,y,8.4,0,Math.PI*2);c.lineWidth=1.5;c.strokeStyle=g?'#000':'#fff8cb';c.stroke()}
 }
 if(s.names&&s.modern&&f.span>3){
  c.font='italic '+(small?11:14)+'px Georgia,serif'
  for(const [lon,lat,name] of riverText[s.key]){
   const x=f.x(lon),y=f.y(lat),w=c.measureText(name).width/2+4
   if(occupied(x,y,w,10)||dots.some(d=>Math.abs(d.x-x)<w&&Math.abs(d.y-y)<12))continue
   c.lineWidth=3;c.strokeStyle=g?'#fff':'#e4f9ffdc';c.fillStyle=g?'#111':'#073d61'
   c.strokeText(name,x,y);c.fillText(name,x,y);boxes.push({x,y,w,h:10})
  }
 }
 return {dots,boxes:boxes.filter(b=>b.p)}
}
export function annotate(c,f,o){
 const s=o.field,g=o.gray
 c.save();c.beginPath();c.rect(0,0,f.w,f.h);c.clip()
 c.lineCap='round';c.lineJoin='round'
 catalog(c,f,s,g)
 rivers(c,f,s,g)
 if(s.lake){
  const p=path(s.lake.rings,f,true)
  c.fillStyle=g?'#222c':'#0984afb5';c.fill(p,'evenodd')
  c.strokeStyle=g?'#fff':'#acffff';c.lineWidth=1.65;c.stroke(p)
 }
 s.hits=markers(c,f,s,g)
 scale(c,f,g)
 c.restore()
}
