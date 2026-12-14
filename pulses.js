// Ages run from older to younger. A peak is a point, not the duration
// of an event. Windows centered on peaks are for comparison and playback.
const definitions=[
 ['19k','19k','Early deglacial rise',19500,18500,19000,'Clark et al. (2004) proposed an abrupt rise near 19,000 BP. The atlas has only widely spaced samples here. The dotted marker indicates an approximate age.'],
 ['1a','1A','Meltwater pulse 1A',14500,14000,null,'Lambeck et al. (2014) estimated about 20 m of global rise. The coarser atlas curve smooths this interval. Coral dates at Tahiti give a somewhat earlier window.'],
 ['1b','1B?','Meltwater pulse 1B · debated',11450,11100,null,'Webster et al. (2025) examined this interval in reef cores. The existence and size of a distinct global jump remain disputed. The dashed band marks the interval studied.'],
 ['10k','10.3k','Early Holocene peak',10550,10050,10300,'Hijma et al. (2025) identified a peak near 10,300 BP in a North Sea reconstruction. Its timing provides a comparison with the atlas curve.'],
 ['8k','8.3k','Early Holocene peak',8550,8050,8300,'Hijma et al. (2025) found a second acceleration near 8,300 BP. Its rate and timing come from a different reconstruction.'],
 ['gulf1','12–11k','First Gulf shoreline advance',12000,11000,null,'Rose (2010) describes rapid inland shoreline movement in the Gulf. Shallow slopes can let the coast migrate far even during a modest vertical rise.'],
 ['gulf2','9–8k','Second Gulf shoreline advance',9000,8000,null,'Rose (2010) places another rapid advance here and allows that it may have happened as late as 8,000–7,000 BP. The band shows his first estimate.']
]
export const events=definitions.map(([id,label,name,older,younger,peak,note])=>({
 id,label,name,older,younger,peak,note,
 kind:id.startsWith('gulf')?'coast':peak?'peak':id==='1b'?'debated':'rise'
}))
export const pulsesFor=mode=>events.filter(e=>(mode==='oasis'||e.kind!=='coast')&&
 (mode!=='gateway'&&mode!=='oasis'||e.older<=15000))
export function extent(p){
 const margin=Math.round((p.older-p.younger)/2)
 return [p.older+margin,p.younger-margin]
}
export function pulseStats(p,sea){
 const rise=sea(p.younger)-sea(p.older)
 return {rise,rate:1000*rise/(p.older-p.younger)}
}
const number=(x,k=0)=>x.toLocaleString('en-US',{maximumFractionDigits:k})
const span=p=>number(p.older)+'–'+number(p.younger)+' BP'
const title=p=>p.name+' · '+(p.peak?'≈ '+number(p.peak)+' BP':span(p))
export function markPulses(ctx,x,past,recent,top,bottom,mode,selected){
 if(bottom<=top)return
 ctx.save()
 ctx.beginPath();ctx.rect(x(past),top,x(recent)-x(past),bottom-top);ctx.clip()
 for(const p of selected?[selected]:pulsesFor(mode)){
  const a=p.peak??p.older,b=p.peak??p.younger
  if(b>past||a<recent)continue
  const l=x(Math.min(past,a)),r=x(Math.max(recent,b)),mid=(l+r)/2
  const color=p.kind==='coast'?'#ffad73':'#cab4ff'
  const y=p.kind==='coast'?bottom:top,direction=p.kind==='coast'?-1:1
  ctx.fillStyle=color
  ctx.globalAlpha=selected?.21:.14
  if(!p.peak)ctx.fillRect(l,top,Math.max(1,r-l),bottom-top)
  ctx.globalAlpha=1
  ctx.strokeStyle=color;ctx.lineWidth=selected?1.6:1.2
  ctx.setLineDash(p.peak?[2,3]:p.kind==='debated'?[5,3]:[])
  ctx.beginPath()
  for(const t of p.peak?[a]:[a,b]){
   if(t>past||t<recent)continue
   ctx.moveTo(x(t),top);ctx.lineTo(x(t),bottom)
  }
  ctx.stroke()
  ctx.setLineDash([])
  const size=past-recent>50000?2.4:4.3
  ctx.beginPath()
  ctx.moveTo(mid-size,y);ctx.lineTo(mid+size,y);ctx.lineTo(mid,y+direction*(size+2));ctx.fill()
 }
 ctx.restore()
}
export function pulseControls(host,{sea,choose,replay,stop,area}){
 const dialog=document.createElement('dialog')
 dialog.className='riseInfo'
 dialog.setAttribute('aria-label','Sea-level pulses and shoreline changes')
 document.body.append(dialog)
 let current,mode,last='',ageKey=''
 const localArea=p=>p.kind==='coast'&&area?area(sea(p.older),sea(p.younger)):null
 const desc=p=>{
  const {rise,rate}=pulseStats(p,sea),km=localArea(p)
  return '<b>+'+number(rise,1)+' m</b> · '+number(rate,1)+' mm/yr'+
    (km==null?'':' · ≈'+number(Math.round(km/100)*100)+' km²')
 }
 function explain(){
  stop()
  const list=current?[current]:pulsesFor(mode)
  const gulf=list.some(p=>p.kind==='coast')
  dialog.innerHTML='<button class="close" aria-label="Close pulse details">×</button><h2>'+(current?current.name:'When did the sea rise quickly?')+'</h2>'+
   '<p>BP counts calendar years before 1950. A steep line means faster rise. The values below are changes on the atlas curve and average rates over each window.</p>'+
   (current?'':'<p>Solid bands mark intervals. A dashed band marks a debated pulse. Dotted lines locate approximate peaks. Select a date to zoom in.</p>')+
   list.map(p=>'<section class="riseEntry '+p.kind+'"><strong>'+title(p)+'</strong><p>'+p.note+'</p>'+
     '<div class="riseValues">'+(p.peak?'Comparison window · ':'')+span(p)+'<br>'+desc(p)+'</div>'+
     '<button type="button" class="shade" data-rise="'+p.id+'">'+(current?'Replay interval':'Show on timeline')+'</button></section>').join('')+
   (gulf?'<p>Orange marks local Gulf shoreline advances. Area is the estimated additional seabed reachable by the ocean west of 55.5° E on fixed present terrain. It does not locate settlements.</p>':'')+
   '<a href="sources.html#pulses">Studies, uncertainty and data credits</a>'
  dialog.showModal();dialog.scrollTop=0
 }
 dialog.onclick=e=>{
  const b=e.target.closest('button')
  if(!b&&e.target!==dialog)return
  dialog.close()
  if(b?.dataset.rise){
   if(current)replay(current)
   else choose(events.find(p=>p.id===b.dataset.rise))
  }
 }
 host.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.rise)choose(events.find(p=>p.id===b.dataset.rise))
  else if(b.hasAttribute('data-reset'))choose(null)
  else if(b.hasAttribute('data-play'))replay(current)
  else explain()
 }
 return (group,selected,age)=>{
  current=selected;mode=group
  host.hidden=!mode
  if(!mode)return
  const key=mode+'-'+current?.id
  if(last!==key){
   last=key;ageKey=''
   if(current){
    host.innerHTML='<button data-reset aria-label="Return to pulse overview">‹ All</button>'+
     '<button class="riseRead '+current.kind+'" data-info title="'+title(current)+' · Study and interval details"><span>'+current.label+' · '+span(current)+'</span><span>'+desc(current)+' <i>i</i></span></button>'+
     '<button class="risePlay" data-play aria-label="Replay selected interval">Replay</button>'
   }else{
    host.innerHTML='<button data-info class="riseHelp" title="How to read the pulse markers" aria-label="About sea-level pulses">Pulses <i>i</i></button>'+
    pulsesFor(mode).map((p,i)=>'<button data-rise="'+p.id+'" class="riseTag '+p.kind+'" aria-label="'+title(p)+'" title="'+title(p)+'">'+
      (p.kind==='coast'?'<span>Gulf </span>':p.id.startsWith('1')&&p.id!=='10k'&&p.id!=='19k'?'<span>MWP </span>':'')+p.label+'</button>').join('')+
    (mode==='world'?'<button class="riseOverview" data-reset title="Zoom to the last 21,000 years">Last 21k</button>':'')
   }
  }
  if(!current){
   const inside=age==null?[]:pulsesFor(mode).filter(p=>age<=p.older&&age>=p.younger).map(p=>p.id)
   if(inside.join()!==ageKey){
    ageKey=inside.join()
    for(const b of host.querySelectorAll('[data-rise]'))b.classList.toggle('atRise',inside.includes(b.dataset.rise))
   }
  }
 }
}
