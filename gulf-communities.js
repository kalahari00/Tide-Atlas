// Chronological scenes move the coast. Places have independent archaeological dates.
export function shoreStory(t){
 if(t>8500)return ['Across the low plain','Follow the old river out into the Gulf. Where would a family go as salt water reached its freshwater pools? The markers show where people would later leave traces around the new shore.']
 if(t>7000)return ['A crossing replaces a walk','On the islands people were already fishing and building in stone. At H3 in Kuwait, the remains of a reed boat help explain how households could stay in touch as the sea widened between them.']
 if(t>5900)return ['When water reached the walls','At Ain as-Sayh, barnacles attached to the plaster of reed structures. Some families may have moved toward springs on higher ground. The question is whether many such moves brought households together.']
 if(t>4300)return ['From households to a city','Move north to Uruk. By about 3200 BCE, people there built monumental buildings and recorded goods on clay tablets. The city grew more than a thousand years after the surge in recorded coastal sites.']
 return ['Read the modern shore','The ancient sites remain on the map. Compare their locations with today’s islands, salt flats and river mouths. Some coastal camps now lie well inland.']
}
export const categories={shore:'Gulf localities',survey:'Survey finds',link:'Inland and urban comparisons'}
export function drawHypothesis(c,f,gray){
 // Broad directions in the low plain. No observed route or distance is encoded.
 for(const [lon,lat,toX,toY] of [[50.6,28.3,49.1,27.7],[51.25,26.1,49.65,26.2],[53.45,25.9,53.05,24.45]]){
  const x=f.x(lon),y=f.y(lat),dx=f.x(toX)-x,dy=f.y(toY)-y,len=Math.hypot(dx,dy)
  if(len<18)continue
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.lineJoin=c.lineCap='round'
  for(const [tone,w] of [[gray?'white':'#ffe7fa',6],[gray?'#373737':'#b01068',3]]){
   c.beginPath();c.setLineDash([8,7]);c.moveTo(0,0);c.lineTo(len-8,0)
   c.lineWidth=w;c.strokeStyle=tone;c.stroke()
   c.setLineDash([]);c.beginPath();c.moveTo(len-12,-7);c.lineTo(len,0);c.lineTo(len-12,7);c.stroke()
  }
  c.restore()
 }
}
export function shoreMarks(c,f,s,gray){
 const list=s.points.map(p=>({p,x:f.x(p[2]),y:f.y(p[3])}))
  .filter(a=>a.x>2&&a.x<f.w-2&&a.y>3&&a.y<f.h-6)
 const priority=a=>a.p[0]===s.current?0:a.p[9]==='survey'?3:a.p[9]==='link'?2:1
 list.sort((a,b)=>priority(a)-priority(b))
 const hits=[],boxes=[],placed=[]
 c.font='600 '+(f.w<500?11:13)+'px DM,sans-serif';c.textBaseline='middle';c.textAlign='left'
 for(const {p,x,y} of list){
  const [id,title]=p,active=id===s.current,kind=p[9],weight=active?7:kind==='survey'?3.8:5
  if(!active&&placed.some(a=>Math.hypot(a.x-x,a.y-y)<7))continue
  placed.push({p,x,y,weight,active,kind})
  const text=title.startsWith('Marawah')?title.replace(' · ',' '):title.startsWith('Umm al-Quwain')?title.split(' · ')[1]:title.split(' · ')[0],w=c.measureText(text).width+12
  let label
  if(s.names&&(active||kind!=='survey'||f.span<3.8))for(const [u,v] of [[x+9,y],[x-9-w,y],[x-w/2,y+21],[x-w/2,y-21],[x+12,y-25],[x-w-12,y+25]]){
   const left=Math.min(f.w-w-3,Math.max(3,u))
   if(v<12||v>f.h-20||v<140&&left+w>f.w-53)continue
   if(boxes.some(([a,b,d])=>Math.abs(b-v)<25&&left<a+d+3&&left+w+3>a))continue
   if(!active&&list.some(t=>t.p!==p&&t.x>=left-7&&t.x<=left+w+7&&Math.abs(t.y-v)<16))continue
   if(Math.abs(v-y)>8){c.beginPath();c.moveTo(x,y);c.lineTo(left+w/2,v);c.strokeStyle='#30424a';c.lineWidth=1.4;c.stroke()}
   boxes.push([left,v,w]);label=[left+w/2,v,w/2,id,x,y]
   c.fillStyle=active?'#ffe4a9':'#071f30ed';c.beginPath();c.roundRect(left,v-10.5,w,21,5);c.fill()
   c.fillStyle=active?'#162d37':'#fff';c.fillText(text,left+6,v);break
  }
  hits.push(label||[x,y,weight,id,x,y])
 }
 for(const {p,x,y,weight:r,active,kind} of placed.reverse()){
  const color=gray?'white':kind==='survey'?'#f8edcc':kind==='link'?'#ffb54f':'#35f1d2'
  c.beginPath()
  if(kind==='link'){c.moveTo(x,y-r-2);c.lineTo(x+r+2,y);c.lineTo(x,y+r+2);c.lineTo(x-r-2,y);c.closePath()}
  else if(kind==='survey')c.rect(x-r,y-r,2*r,2*r)
  else c.arc(x,y,r,0,7)
  c.fillStyle=color;c.fill();c.strokeStyle='#102537';c.lineWidth=1.7;c.stroke()
  if(active){c.strokeStyle='#fff0b3';c.lineWidth=2;c.beginPath();c.arc(x,y,r+4,0,7);c.stroke()}
 }
 return hits
}
