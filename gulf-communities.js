// Chronological scenes move the coast. Places have independent archaeological dates.
export function shoreStory(t){
 if(t>8500)return ['Across the low plain','Follow the old river out into the Gulf. Where would a family go as salt water reached its freshwater pools? The first dated stone rooms in this guide will appear near the southern shore around 8,350 BP.']
 if(t>8350)return ['Before the first mark','Watch the southern islands. The map begins a little before our first local evidence. People may already have made their homes on stretches of the plain that now lie underwater.']
 if(t>7500)return ['Stone rooms on Ghagha','Find Ghagha near the southern shore. Fishers built stone rooms here. The charcoal in them records several stays, separated by gaps. As the sea spread, what could a family still reach on foot?']
 if(t>7000)return ['A crossing replaces a walk','On the islands people were already fishing and building in stone. At H3 in Kuwait, the remains of a reed boat help explain how households could stay in touch as the sea widened between them.']
 if(t>5900)return ['When water reached the walls','At Ain as-Sayh, barnacles attached to the plaster of reed structures. Some families may have moved toward springs on higher ground. The question is whether many such moves brought households together.']
 if(t>5150)return ['Villages by the marshes','On the plain to the north, small villages had grown up near Uruk. They shared the advantages of a marsh edge. Fish and reeds were close at hand, and boats could move heavy goods between households.']
 if(t>4300)return ['From households to a city','Move north to Uruk. By about 3200 BCE, people there built monumental buildings and recorded goods on clay tablets. The city grew more than a thousand years after the surge in recorded coastal sites.']
 return ['Read the modern shore','Keep earlier traces visible to see where people once lived. Compare their locations with today’s islands, salt flats and river mouths. Some coastal camps now lie well inland.']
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
 const list=s.points.map(p=>({p,state:s.timeline.states[p[0]],x:f.x(p[2]),y:f.y(p[3])}))
  .filter(a=>a.x>2&&a.x<f.w-2&&a.y>3&&a.y<f.h-6)
 const priority=a=>a.p[0]===s.current?-2:a.state.recent?-1:a.state.phase==='earlier'?5:a.p[9]==='survey'?3:a.p[9]==='link'?2:1
 list.sort((a,b)=>priority(a)-priority(b))
 const hits=[],boxes=[],placed=[]
 c.font='600 '+(f.w<500?11:13)+'px DM,sans-serif';c.textBaseline='middle';c.textAlign='left'
 for(const {p,x,y,state} of list){
  const [id,title]=p,active=id===s.current,kind=p[9],weight=state.city?8:active?7:kind==='survey'?3.8:5
  placed.push({p,x,y,weight,active,kind,state})
  const text=id==='uruk'?(state.city?'Uruk · city':'Uruk · villages'):title.startsWith('Marawah')?title.replace(' · ',' '):title.startsWith('Umm al-Quwain')?title.split(' · ')[1]:title.split(' · ')[0],w=c.measureText(text).width+12
  let label
  if(s.names&&(active||state.phase!=='earlier'&&(state.recent||kind!=='survey'||f.span<3.8)))for(const [u,v] of [[x+15,y],[x-15-w,y],[x-w/2,y+28],[x-w/2,y-28],[x+15,y-25],[x-w-15,y+25],[x-w-15,y-25],[x+15,y+25],[x-w/2,y-48],[x-w/2,y+48]]){
   const left=Math.min(f.w-w-3,Math.max(3,u))
   if(v<12||v>f.h-20||v<140&&left+w>f.w-53)continue
   if(boxes.some(([a,b,d])=>Math.abs(b-v)<25&&left<a+d+3&&left+w+3>a))continue
   if(list.some(t=>t.x>=left-12&&t.x<=left+w+12&&Math.abs(t.y-v)<23))continue
   if(Math.abs(v-y)>8){c.beginPath();c.moveTo(x,y);c.lineTo(left+w/2,v);c.strokeStyle='#30424a';c.lineWidth=1.4;c.stroke()}
   boxes.push([left,v,w]);label=[left+w/2,v,w/2,id,x,y]
   c.fillStyle=active||state.recent?'#ffe4a9':'#071f30ed';c.beginPath();c.roundRect(left,v-10.5,w,21,5);c.fill()
   c.fillStyle=active||state.recent?'#162d37':'#fff';c.fillText(text,left+6,v);break
  }
  hits.push(label||[x,y,weight,id,x,y])
 }
 for(const {p,x,y,weight:r,active,kind,state} of placed.reverse()){
  c.save()
  if(state.phase==='earlier')c.globalAlpha=active ? .76 : .42
  const color=gray?'white':kind==='survey'?'#f8edcc':kind==='link'?'#ffb54f':'#35f1d2'
  c.beginPath()
  if(kind==='link'){c.moveTo(x,y-r-2);c.lineTo(x+r+2,y);c.lineTo(x,y+r+2);c.lineTo(x-r-2,y);c.closePath()}
  else if(kind==='survey')c.rect(x-r,y-r,2*r,2*r)
  else c.arc(x,y,r,0,7)
  const solid=state.quality==='dated'
  if(solid){c.fillStyle=color;c.fill()}
  c.strokeStyle='#102537';c.lineWidth=solid?1.7:3.8;c.stroke()
  if(!solid){
   if(state.phase==='undated')c.setLineDash([2,2])
   c.strokeStyle=color;c.lineWidth=1.8;c.stroke();c.setLineDash([])
  }
  if(active||state.recent){
   c.beginPath();c.arc(x,y,r+5,0,7)
   c.strokeStyle='#102537';c.lineWidth=3.8;c.stroke()
   c.strokeStyle=state.recent?'#ffd450':'white';c.lineWidth=2;c.stroke()
  }
  c.restore()
 }
 return hits
}

import {evidenceAt,dateLabel} from './gulf-time.js'
export {evidenceAt}
const $=id=>document.getElementById(id)
const bp=t=>t.toLocaleString('en-US')+' BP'
function change(el,value){if(el.textContent!==value)el.textContent=value}
const milestones={
 8350:'Stone rooms on Ghagha',
 8200:'Charcoal beneath the pottery at Ain Qannas',
 8150:'Grain storage at Tell el-‘Oueili',
 7950:'A return to Ghagha and new pottery estimates',
 7940:'Early hearths on Marawah',
 7750:'Stone rooms on Marawah',
 7690:'The potters of Bahra 1',
 7650:'Fishers return to Ghagha',
 7550:'Houses and temples at Eridu',
 7540:'Shells at Ain as-Sayh',
 7500:'H3 and 26 survey finds with a shared pottery range',
 7450:'Pottery on both sides of the Gulf',
 7430:'Charcoal and date stones on Dalma',
 7250:'Pottery at Al Da’asa',
 7200:'Fishing and herding at Dosariyah',
 7150:'Seasonal visits to the spring at Jebel Buhais',
 6950:'Settlement at Ur and new traces along the coast',
 6750:'A camp at Ras Abruq',
 6685:'The lower layers at Abu Khamis',
 6650:'Fishing from Akab Island',
 6450:'Shells at Umm al-Quwain',
 6150:'Villages by the marshes near Uruk',
 5950:'Fishers at Al Markh',
 5150:'Uruk has grown into a city'
}
export function updateEvidence(timeline,age,id,watching,paused){
 const {local,broad,period,earlier,unknown,next,last,states}=timeline
 change($('shoreDate'),age?bp(age):'Today')
 change($('watchShore'),watching?'Pause story':paused?'Resume story':age<=5150?'Replay story':'Watch sites appear')
 $('nextShore').disabled=!next
 $('nextShore').title=next?'Go to '+bp(next[0]):'End of the dated sequence'
 const totals=[local+' locally dated',broad+' broader estimates']
 if(period)totals.push(period+' pottery finds')
 if(earlier)totals.push(earlier+' earlier')
 if(unknown)totals.push(unknown+' undated')
 change($('shoreCounts'),totals.join(' · '))
 let message='First in this guide · Ghagha, around 8,350 BP'
 if(age<4950)message='Compare earlier traces with the changing coast.'
 else if(last){
  const t=last[0]
  message='~'+bp(t)+' · '+(t===7500&&!period?'The boat builders of H3':milestones[t]||'New archaeological evidence')
 }
 change($('shoreMoment'),message)
 const state=states[id]
 let status=state.phase==='future'?'The map is still too early for this find.':
  state.phase==='undated'?'No independent date. '+(state.hidden?'Hidden on the map.':'Shown at every date.'):
  state.quality==='pottery'?(state.phase==='earlier'?'The pottery period has passed.':state.hidden?'Pottery layer hidden.':'Within the shared pottery period.'):
  state.phase==='earlier'?(state.hidden?'Earlier evidence hidden.':'Earlier evidence · faded on the map.'):
  state.city?'Uruk has grown into a city.':id==='uruk'?'Villages near the marshes.':
  state.quality==='broad'?'Within a broad estimate · outlined on the map.':'Within the dated range · solid on the map.'
 change($('dateStatus'),status)
}
export function placeDates(box,record,jump){
 const status=document.createElement('div')
 status.id='dateStatus';box.append(status)
 function button(text,t){
  const b=document.createElement('button')
  b.className='evidenceJump';b.textContent=text;b.onclick=()=>jump(t)
  box.append(b)
 }
 if(!record.spans.length)button('Show undated finds')
 else{
  for(const [i,[t]] of record.spans.entries())button((record.quality==='pottery'?'Pottery period':i?'Return':'View evidence')+' · '+bp(t),t)
  if(record.cityBP)button('City · '+bp(record.cityBP),record.cityBP)
 }
}
export function dateSources(box,r){
 const div=document.createElement('div'),b=document.createElement('b')
 div.className='dateBasis';b.textContent=dateLabel(r)
 div.append(b,r.note,document.createElement('br'))
 for(const [url,label] of [[r.source,'Dating source ↗'],[r.periodSource,' · Period dates ↗']]){
  if(!url)continue
  const a=document.createElement('a')
  a.href=url;a.textContent=label;a.target='_blank';a.rel='noopener';div.append(a)
 }
 box.append(div)
}
