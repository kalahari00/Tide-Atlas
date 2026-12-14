import {init,focus,paint,frame,clamp,rad,json} from './terrain.js?atlas=3'
import {startSeries,fmt,val,sea} from './time.js?pulses=1'
import {extent,pulsesFor,pulseControls} from './pulses.js'
import {blackLevels} from './black-levels.js'
import {blackRivers} from './black-rivers.js'
import {gulfWater} from './gulf-water.js'
import {gulfAdvance} from './gulf-area.js'
import {openExport} from './print.js?pulses=1'
import {chart} from './gate-chart.js?pulses=1'
import {experiment,isTest,records,outlets} from './gate-model.js?pulses=1'
const $=s=>document.getElementById(s)
const vp=$('viewport'),map=$('map'),clock=$('clock'),plot=$('plot')
const requested=new URLSearchParams(location.search)
let id=Object.hasOwn(records,requested.get('scenario'))?requested.get('scenario'):'gradual'
const isGulf=key=>key==='gulf'||key==='oasis'
let blackId=isGulf(id)?'gradual':id,gulfId=isGulf(id)?id:'gulf'
let age=records[id].view,from=15000,to=6500,near=false,basin,run,view
let ready=false,request,playing=false,last,anim,quick=false,idle,toast
const cache={}
const settings={
 barrier:{crest:-20,bed:-107,duration:40},
 gulf:{crest:-83,bed:-107,duration:100}
}
let sill=Object.hasOwn(outlets,requested.get('sill'))?Number(requested.get('sill')):-37
let updateLake,pulse=null,replayTo=null
const pulseMode=()=>id==='oasis'?'oasis':'gateway'
const pulseBar=pulseControls($('pulseBar'),{
 sea,stop,choose:focusPulse,
 area:(older,younger)=>gulfAdvance(cache.gulf.depth,older,younger),
 replay(p){focusPulse(p);replayTo=p.younger;play()}
})
function focusPulse(p){
 stop();scaleTime(false)
 if(p){
  pulse=p
  const bounds=extent(p)
  from=bounds[0];to=bounds[1];age=p.older
  pressed('all',false)
 }
 render()
}
function selectLevel(level){
 settings.barrier.bed=level
 choose('barrier',true)
 if(age<=run.start)go(Math.ceil(run.start)+30)
}
function compare(s){
 const area=updateLake(s.local)
 $('areaNow').textContent='Basin ≈ '+fmt(Math.round(area/1000)*1000)+' km²'
 const gap=s.local-s.ocean
 const diff=Math.abs(gap)<.05?'Basin and global sea level coincide.':
  'Lake '+fmt(Math.abs(gap),1)+' m '+(gap>0?'above':'below')+' the global sea level at this date.'
 let flow=''
 if(id==='soulet')flow='This study dates marine inflow. The shoreline follows the global curve as a reference.'
 else if(id==='gradual'){
  if(s.ocean>=s.crest)flow='The outside water reaches the sill. Two-way exchange is possible.'
  else if(s.local===s.crest)flow='The lake just reaches the sill. More inflow could spill toward Marmara.'
  else flow='The lake stands '+fmt(s.local-s.crest,1)+' m above the sill. Outflow toward Marmara is possible.'
  if(s.ocean<s.crest && age<=10200)flow+=' The global curve here is too low for the proposed marine entry. Local water or sill levels would have to differ.'
  if(age>12300)flow+=' The high lake here is an illustrative extension.'
 }else if(id==='barrier'){
  if(age>run.start)flow='Both sides are below the crest. No water can cross.'
  else if(age>run.end)flow='The outside water reaches the crest and the basin fills in this test.'
  else flow='The modeled breach has filled the basin.'
 }else if(s.crest==null)flow='This rise scenario does not specify an outlet elevation.'
 $('flowReadout').textContent=id==='soulet'?flow:diff+' '+flow
}
let previousURL=''
function reflect(){
 const q=new URLSearchParams({scenario:id})
 if(id==='barrier')q.set('bed',settings.barrier.bed)
 if(isTest(id)){
  q.set('crest',settings[id].crest);q.set('duration',settings[id].duration)
 }
 if(id==='gradual'){q.set('sill',sill);q.set('head',$('head').value)}
 if(pulse)q.set('pulse',pulse.id)
 if(view.focus==='shelf')q.set('view','shelf')
 if(near)q.set('zoom','near')
 q.set('age',+age.toFixed(3))
 const next='?'+q+location.hash
 if(previousURL!==next){history.replaceState(null,'',next);previousURL=next}
}
const geo=()=>frame(view,vp.clientWidth,vp.clientHeight)
const display=value=>value==null?'dry':val(value,1)+' m'
const pressed=(el,bool)=>$(el).setAttribute('aria-pressed',bool)
function notice(str){
 $('toast').hidden=false;$('toast').textContent=str
 clearTimeout(toast);toast=setTimeout(()=>$('toast').hidden=true,3400)
}
async function readAccess(key,width){
 const image=new Image();image.src=key+'-access.png'
 await image.decode()
 if(image.width!==width||image.height!==480)throw Error('Basin grid size mismatch')
 const c=document.createElement('canvas');c.width=width;c.height=480
 const ctx=c.getContext('2d');ctx.drawImage(image,0,0)
 const data=ctx.getImageData(0,0,width,480).data,depth=new Uint8Array(width*480)
 for(let i=0;i<depth.length;i++)depth[i]=data[4*i]
 return {depth,width,x:key==='black'?12360:13620,y:key==='black'?2520:3540}
}
function center(detail=false){
 const gulf=isGulf(id)
 const shelf=detail==='shelf'&&!gulf
 const [lon,lat,sx,sy]=shelf?[30.85,45.2,6.9,3.95]:detail?(gulf?[55.85,26.5,4.8,3.2]:[29.07,41.13,2.6,1.1]):
   (gulf?[52.8,26.9,13.3,8.9]:[34.45,43.7,18.5,9.7])
 view={lon,lat,span:Math.max(sx,sy*vp.clientWidth/vp.clientHeight/Math.cos(lat*rad)),focus:shelf?'shelf':detail?'strait':'whole'}
 pressed('whole',!detail);pressed('strait',detail===true);pressed('shelfView',shelf);render()
}
function options(){
 const state=run.stateAt(age),gulf=isGulf(id)
 const water=id==='oasis'&&$('oasisWater').checked&&cache.water?{drop:0,marsh:true,lakes:true,rivers:true}:null
 return {level:state.ocean,age,coast:$('coast').checked,terrain:true,shelf:true,labels:true,grid:false,motion:!water,water,blackRivers:!gulf&&$('streams').checked,
  gate:id==='oasis'?null:{...basin,...state,name:gulf?'Persian Gulf':'Black Sea',setting:records[id].title,
   head:id==='gradual'?+$('head').value:null,initial:isTest(id)?+$('crest').value:null,years:run.years,bed:gulf?null:run.stateAt(from>run.start?from:run.start+1).local},
  oasis:id==='oasis',
  annotate(c,f,o){
   if(o.blackRivers)blackRivers(c,f,o.gate.local,o.gray)
   if(o.water)gulfWater(c,f,cache.water,o)
   const x=f.x(gulf?55.5:29.05),y=f.y(gulf?26.5:41.15)
   c.save();c.lineWidth=2;c.fillStyle='#122530';c.strokeStyle='#ffce78'
   c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill();c.stroke();c.restore()
  }}
}
function render(){if(ready&&!request)request=requestAnimationFrame(draw)}
function fast(){quick=true;clearTimeout(idle);idle=setTimeout(()=>{quick=false;render()},140);render()}
function draw(){
 request=null
 const f=geo(),o=options(),s=o.gate||run.stateAt(age)
 if(!f.w||!f.h)return
 const scale=quick||playing?Math.min(1.25,1000/f.w):Math.min(2,Math.max(1.5,devicePixelRatio),Math.sqrt(3300000/(f.w*f.h)))
 paint(map,f,o,scale);focus(f)
 $('year').textContent=fmt(age)+' BP'
 $('phase').textContent=s.phase
 $('oasisColors').hidden=!o.water
 if(o.oasis)$('roseMap').href=$('roseGuide').href='rose.html?age='+Math.round(age)
 $('atlasLink').href=isGulf(id)?'atlas.html?region=gulf&pulse=all&age='+Math.round(age):'atlas.html'
 $('lkKey').hidden=s.marine||isGulf(id)
 $('localKey').hidden=o.oasis
 $('before').disabled=o.oasis&&age>=records.oasis.points[0][0]
 $('after').disabled=o.oasis&&age<=records.oasis.points.at(-1)[0]
 $('localKey').textContent=(id==='gulf'?'Gulf ':'Basin ')+display(s.local)
 $('localKey').title=id==='gulf'?'Marine fill level west of the sill':'Illustrative level inside the basin'
 $('crestKey').hidden=s.crest==null
 if(s.crest!=null)$('crestKey').textContent='Sill '+display(s.crest)
 $('oceanKey').textContent='Ocean '+display(s.ocean)
 $('points').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.year===Math.round(age)))
 if(!isGulf(id))compare(s)
 pulseBar(pulseMode(),pulse,age)
 chart(plot,from,to,age,run.stateAt,pulseMode(),pulse)
 if(!playing&&!quick)reflect()
 clock.max=from-to;clock.value=from-age;clock.setAttribute('aria-valuetext',fmt(age)+' calendar years before present')
 clock.style.left=plot.axis.left+'px';clock.style.width=(plot.axis.right-plot.axis.left)+'px'
 plot.setAttribute('aria-label','Calendar timeline, '+fmt(from)+' to '+fmt(to)+' BP. Ocean '+display(s.ocean)+(o.oasis?'':', basin '+display(s.local)))
 if(!playing)$('play').textContent=age<=to?'Restart':'Play'
}
function scaleTime(close,keepDate=false){
 pulse=null;replayTo=null;near=close
 const margin=run.years?Math.max(3,run.years*.5):450
 from=near?(id==='oasis'?8500:id==='gradual'?11500:Math.ceil(run.start+margin)):15000
 to=near?(id==='oasis'?6500:id==='gradual'?7200:id==='soulet'?7750:Math.floor(run.end-margin)):6500
 // Changing a barrier can move the crossing away from the chosen year.
 // Return to the full chart instead of moving the date to follow the crest.
 if(keepDate&&near&&(age<to||age>from))return scaleTime(false)
 age=clamp(age,to,from)
 pressed('all',!near);pressed('near',near);render()
}
function stop(){replayTo=null;playing=false;cancelAnimationFrame(anim);render()}
function go(t){
 stop()
 if(t>from||t<to)scaleTime(false)
 age=clamp(t,to,from);render()
}
function play(){
 if(playing)return stop()
 if(age<=to)age=from
 playing=true;last=performance.now();$('play').textContent='Pause'
 function tick(now){
  if(!playing)return
  if(now-last>=36){
   age=Math.max(replayTo??to,age-(from-to)*Math.min(180,now-last)/(pulse?18000:near?9200:32000))
   last=now;render()
   if(age<=(replayTo??to)){stop();return}
  }
  anim=requestAnimationFrame(tick)
 }
 anim=requestAnimationFrame(tick)
}
function recalc(){
 const gulf=isGulf(id),crest=+$('crest').value,years=+$('duration').value
 $('bed').max=crest-1
 const bed=+$('bed').value
 if(isTest(id))settings[id]={crest,bed,duration:years}
 $('crestVal').textContent=display(crest)
 $('bedVal').textContent=display(bed)
 $('durationVal').textContent=years+(years===1?' year':' years')
 for(const btn of $('presets').children)btn.setAttribute('aria-pressed',+btn.dataset.height===crest)
 const head=+$('head').value
 run=experiment(id,crest,bed,years,sill,head)
 if(id==='gradual'){
  $('outSource').textContent=outlets[sill]
  $('headVal').textContent=fmt(head,1)+' m'
  for(const b of document.querySelectorAll('[data-sill]'))b.setAttribute('aria-pressed',+b.dataset.sill===sill)
 }
 if(isTest(id))$('testNote').textContent='Modeled overtopping at ≈ '+fmt(Math.round(run.start/10)*10)+' calendar years BP. '+(gulf?'A higher Hormuz barrier is hypothetical.':'Former crest estimates are hypotheses. The date comes from the atlas curve.')
 if(pulse)render();else scaleTime(near,id==='gulf')
}
function choose(next,keepAge=isGulf(id)&&isGulf(next)){
 stop()
 const changed=!view||isGulf(id)!==isGulf(next)
 id=next;pulse=null
 const rec=records[id],gulf=isGulf(id)
 if(gulf)gulfId=id
 else blackId=id
 const oasis=id==='oasis'
 $('before').textContent=oasis?'Previous':'Before'
 $('after').textContent=oasis?'Next':'After'
 $('near').textContent=oasis?'Later years':'Close-up'
 $('pageTitle').textContent=oasis?'Where did people go as the Gulf filled?':'When did the sea break through?'
 $('shelfView').hidden=$('comparison').hidden=$('areaNow').hidden=$('streamBox').hidden=$('flowReadout').hidden=gulf
 $('oasisKey').hidden=$('roseGuide').hidden=!oasis
 if(oasis&&!cache.water)json('gulf-river.json').then(data=>{cache.water=data;render()}).catch(()=>{notice('River layer unavailable');$('oasisWater').checked=false})
 $('outlet').hidden=id!=='gradual'
 $('otherView').hidden=!gulf
 $('otherView').textContent=oasis?'Test a barrier at Hormuz':'Explore Rose’s Gulf Oasis'
 $('otherView').onclick=()=>choose(oasis?'gulf':'oasis')
 basin=cache[gulf?'gulf':'black']
 pressed('black',!gulf);pressed('gulf',gulf)
 $('strait').textContent=gulf?'Hormuz':'Bosporus'
 $('scenario').value=id
 $('paper').textContent=rec.paper
 $('points').innerHTML=(rec.points||[]).map(([t,label])=>'<button data-year="'+t+'"><strong>'+fmt(t)+' BP</strong>'+label+'</button>').join('')
 $('points').querySelectorAll('button').forEach(b=>b.onclick=()=>go(+b.dataset.year))
 $('note').textContent=rec.note
 $('refs').href='sources.html#'+(oasis?'oasis':gulf?'gateways':'black-sea')
 $('experiments').hidden=!isTest(id);$('bedBox').hidden=gulf
 const presets=gulf?[[-83,'Atlas'],[-75,'Test'],[-65,'Test'],[-55,'Test']]:[[-35,'Atlas'],[-28,'Soulet range'],[-23,'Soulet'],[-20,'Genov']]
 $('presets').innerHTML=presets.map(([h,title])=>'<button data-height="'+h+'">'+title+' '+display(h)+'</button>').join('')
 $('crest').min=gulf?-83:-35;$('crest').max=gulf?-35:-10
 const saved=settings[id]||settings.barrier
 $('crest').value=saved.crest;$('bed').max=saved.crest-1
 $('bed').value=saved.bed;$('duration').value=saved.duration
 for(const b of $('presets').children)b.onclick=()=>{stop();$('crest').value=b.dataset.height;recalc();if(!gulf)go(run.start+1)}
 near=false
 if(!keepAge)age=rec.view
 recalc()
 if(changed)center()

}
function zoom(k,x=vp.clientWidth/2,y=vp.clientHeight/2){
 const old=geo()
 view.span=clamp(view.span*k,2.5,60)
 const next=geo();view.lon+=old.lon(x)-next.lon(x);view.lat+=old.lat(y)-next.lat(y);pan()
}
function pan(){
 view.focus=null;pressed('whole',false);pressed('strait',false);pressed('shelfView',false)
 view.lon=clamp(view.lon,18,64);view.lat=clamp(view.lat,16,55);fast()
}
function wire(){
 $('scenario').innerHTML=Object.entries(records).map(([key,r])=>'<option value="'+key+'">'+r.title+'</option>').join('')
 $('scenario').onchange=e=>choose(e.target.value)
 $('gulf').onclick=()=>{if(!isGulf(id))choose(gulfId,true)}
 $('black').onclick=()=>{if(isGulf(id))choose(blackId,true)}
 const dates=records.oasis.points.map(([t])=>t)
 $('before').onclick=()=>go(id==='oasis'?dates.findLast(t=>t>age):run.start+(run.years?1:100))
 $('after').onclick=()=>go(id==='oasis'?dates.find(t=>t<age):run.end-(run.years?1:100))
 $('replay').onclick=()=>{stop();scaleTime(id!=='oasis');age=from;play()}
 $('all').onclick=()=>{stop();scaleTime(false)}
 $('near').onclick=()=>{
  stop()
  const previous=age
  scaleTime(true)
  if(age!==previous)notice('Showing '+fmt(from)+'–'+fmt(to)+' BP. Your date was outside this interval.')
 }
 $('shelfView').onclick=()=>center('shelf')
 for(const b of document.querySelectorAll('[data-sill]'))b.onclick=()=>{stop();sill=+b.dataset.sill;recalc()}
 $('head').oninput=()=>{stop();recalc();fast()}
 $('whole').onclick=()=>center();$('strait').onclick=()=>center(true)
 $('streams').onchange=$('oasisWater').onchange=$('coast').onchange=render
 $('play').onclick=play
 clock.onpointerdown=()=>{if(playing)stop()}
 clock.oninput=()=>{go(from-Number(clock.value));fast()}
 for(const k of ['bed','crest','duration'])$(k).oninput=()=>{stop();recalc();fast()}
 $('save').onclick=()=>{stop();openExport($('modal'),$('dialogBody'),view,options(),notice)}
 $('more').onclick=()=>zoom(.62);$('less').onclick=()=>zoom(1/.62)
 map.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.0025,-.5,.5)),e.offsetX,e.offsetY)}
 map.ondblclick=e=>zoom(.5,e.offsetX,e.offsetY)
 map.onkeydown=e=>{
  if(['+','='].includes(e.key))zoom(.65);else if(e.key==='-')zoom(1.5)
  else if(e.key==='Home')center()
  else if(e.key.startsWith('Arrow')){
   view.lon+=((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*view.span/10
   view.lat+=((e.key==='ArrowUp')-(e.key==='ArrowDown'))*view.span/12
   pan()
  }else return
  e.preventDefault()
 }
 const points=new Map(),loc=e=>[e.clientX-vp.getBoundingClientRect().left,e.clientY-vp.getBoundingClientRect().top]
 function touch(){let [[x,y],p]=points.values();if(!p)return [x,y,1];return [(p[0]+x)/2,(p[1]+y)/2,Math.max(1,Math.hypot(x-p[0],y-p[1]))]}
 map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);points.set(e.pointerId,loc(e))}
 map.onpointermove=e=>{
  if(!points.has(e.pointerId))return
  const [x,y,d]=touch();points.set(e.pointerId,loc(e));const [a,b,k]=touch()
  if(points.size>1)zoom(d/k,x,y)
  const f=geo();view.lon+=(x-a)/f.sx;view.lat+=(b-y)/f.sy;pan()
 }
 map.onpointercancel=map.onpointerup=map.onlostpointercapture=e=>points.delete(e.pointerId)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 new ResizeObserver(()=>{if(view.focus)center(view.focus==='shelf'?'shelf':view.focus==='strait');else render()}).observe(vp)
}
try{
 const [,data,black,gulf]=await Promise.all([init(render,notice),json('record.json'),readAccess('black',1020),readAccess('gulf',600)])
 cache.black=black;cache.gulf=gulf;startSeries(data)
 updateLake=blackLevels($('levels'),black.depth,selectLevel)
 if(isTest(id)){
  const opt=settings[id]
  for(const [k,min,max] of [['crest',id==='barrier'?-35:-83,id==='barrier'?-10:-35],['bed',-130,opt.crest-1],['duration',1,500]]){
   const v=+requested.get(k)
   if(requested.has(k)&&Number.isInteger(v)&&v>=min&&v<=max)opt[k]=v
  }
 }
 if(requested.has('head')&&Number.isFinite(+requested.get('head')))$('head').value=clamp(+requested.get('head'),0,5)
 wire();choose(id)
 if(id==='barrier'&&requested.has('bed')&&age<=run.start)go(Math.ceil(run.start)+30)
 if(!isGulf(id)&&requested.get('view')==='shelf')center('shelf')
 const initialPulse=pulsesFor(pulseMode()).find(p=>p.id===requested.get('pulse'))
 if(initialPulse)focusPulse(initialPulse)
 else if(requested.get('zoom')==='near')scaleTime(true)
 if(requested.has('age')&&Number.isFinite(+requested.get('age')))go(+requested.get('age'))
 ready=true;$('loading').hidden=true;$('play').disabled=$('save').disabled=false;render()
 document.fonts.ready.then(render)
}catch(err){console.error(err);$('loading').textContent='The map could not load. Refresh to retry.'}
