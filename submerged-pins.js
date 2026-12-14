// Markers locate studies in modern coordinates. The map time never dates them.
export const types={
 settlement:['Settlement','#6aebd2'],trace:['Human evidence','#f9cf70'],landscape:['Landscape','#75c6ff'],
 historical:['Historical site','#deacff'],disputed:['Disputed claim','#ff9777']
}
export function pickMarker(markers,x,y){
 let nearest,d=14
 for(const item of markers){
  const r=Math.hypot(x-item.x,y-item.y)
  if(r<d){nearest=item.p;d=r}
 }
 return nearest
}
export function pins(c,f,places,current,compact=false,gray=false){
 const hits=[],anchors=[],large=!compact&&f.w>=530
 c.save();c.beginPath();c.rect(0,0,f.w,f.h);c.clip()
 const r=compact?6:large?11:9.5
 for(const p of [...places].sort((a,b)=>Number(b.id===current)-Number(a.id===current))){
  const x=f.x(p.lon),y=f.y(p.lat)
  if(x<0||x>f.w||y<0||y>f.h)continue
  let best=null,dist=Infinity
  for(let i=0;i<=7;i++){
   for(let a=0;a<(i?16:1);a++){
    const theta=a*Math.PI/8
    const u=x+i*(r+2)*Math.cos(theta),v=y+i*(r+2)*Math.sin(theta)
    if(u<r+2||v<r+2||u>f.w-r-2||v>f.h-r-2||(!compact&&u>f.w-53&&v<125)||hits.some(h=>Math.hypot(u-h.x,v-h.y)<2*r+2))continue
    const away=Math.hypot(u-f.w/2,v-f.h/2)
    if(away<dist){best={x:u,y:v,p};dist=away}
   }
   if(best)break
  }
  if(!best)continue
  if(Math.hypot(x-best.x,y-best.y)>r){
   c.beginPath();c.moveTo(x,y);c.lineTo(best.x,best.y)
   c.lineWidth=2.6;c.strokeStyle='#092134';c.stroke()
   c.lineWidth=.85;c.strokeStyle='white';c.stroke()
   anchors.push({x,y,p})
  }
  hits.push(best)
 }
 c.font='600 '+(large?12:10)+'px DM, sans-serif';c.textAlign='center';c.textBaseline='middle'
 for(const {x,y,p} of hits.slice().reverse()){
  const highlight=p.id===current
  c.fillStyle=gray?'#fff':types[p.kind][1];c.strokeStyle='#081e29';c.lineWidth=1.7
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke()
  if(!compact){
   c.fillStyle='#061c27';c.fillText(String(p.number),x,y+.5)
   if(highlight){c.beginPath();c.arc(x,y,r+2.6,0,Math.PI*2);c.lineWidth=2.7;c.strokeStyle='#fff';c.stroke()}
  }
 }
 c.restore()
 return [...hits,...anchors]
}
export function visible(list,kind,region){
 return list.filter(p=>(!kind||kind===p.kind)&&(!region||region===p.region))
}
