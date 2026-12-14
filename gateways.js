import {init,focus,paint,frame,clamp,rad,json} from './terrain.js?atlas=3'
import {startSeries,fmt,val} from './time.js'
import {openExport} from './print.js?atlas=4'
import {chart} from './gate-chart.js'
import {experiment,isTest,records} from './gate-model.js?rose=1'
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
 const [lon,lat,sx,sy]=detail?(gulf?[55.85,26.5,4.8,3.2]:[29.07,41.13,2.6,1.1]):
   (gulf?[52.8,26.9,13.3,8.9]:[34.45,43.7,18.5,9.7])
 view={lon,lat,span:Math.max(sx,sy*vp.clientWidth/vp.clientHeight/Math.cos(lat*rad)),focus:detail?'strait':'whole'}
 pressed('whole',!detail);pressed('strait',detail);render()
}
function options(){
 const state=run.stateAt(age),gulf=isGulf(id)
 return {level:state.ocean,age,coast:$('coast').checked,terrain:true,shelf:true,labels:true,grid:false,motion:true,
  gate:id==='oasis'?null:{...basin,...state,name:gulf?'Persian Gulf':'Black Sea',setting:records[id].title,
   initial:isTest(id)?+$('crest').value:null,years:run.years,bed:gulf?null:run.stateAt(from>run.start?from:run.start+1).local},
  oasis:id==='oasis',
  annotate(c,f){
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
 chart(plot,from,to,age,run.stateAt)
 clock.max=from-to;clock.value=from-age;clock.setAttribute('aria-valuetext',fmt(age)+' calendar years before present')
 clock.style.left=plot.axis.left+'px';clock.style.width=(plot.axis.right-plot.axis.left)+'px'
 plot.setAttribute('aria-label','Calendar timeline, '+fmt(from)+' to '+fmt(to)+' BP. Ocean '+display(s.ocean)+(o.oasis?'':', basin '+display(s.local)))
 if(!playing)$('play').textContent=age<=to?'Restart':'Play'
}
function scaleTime(close){
 near=close
 const margin=run.years?Math.max(3,run.years*.5):450
 from=near?(id==='oasis'?8500:id==='gradual'?11500:Math.ceil(run.start+margin)):15000
 to=near?(id==='oasis'?6500:id==='gradual'?7200:id==='soulet'?7750:Math.floor(run.end-margin)):6500
 age=clamp(age,to,from)
 pressed('all',!near);pressed('near',near);render()
}
function stop(){playing=false;cancelAnimationFrame(anim);render()}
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
   age=Math.max(to,age-(from-to)*Math.min(180,now-last)/(near?9200:32000))
   last=now;render()
   if(age<=to){stop();return}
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
 run=experiment(id,crest,bed,years)
 if(isTest(id))$('testNote').textContent='Modeled overtopping at ≈ '+fmt(Math.round(run.start/10)*10)+' calendar years BP. '+(gulf?'A higher Hormuz barrier is hypothetical.':'Former crest estimates are hypotheses. The date comes from the atlas curve.')
 scaleTime(near)
}
function choose(next,keepAge=false){
 stop()
 const changed=!view||isGulf(id)!==isGulf(next)
 id=next
 const rec=records[id],gulf=isGulf(id)
 if(gulf)gulfId=id
 else blackId=id
 const oasis=id==='oasis'
 $('before').textContent=oasis?'Previous':'Before'
 $('after').textContent=oasis?'Next':'After'
 $('near').textContent=oasis?'Later years':'Close-up'
 $('pageTitle').textContent=oasis?'Where did people go as the Gulf filled?':'When did the sea break through?'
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
 for(const b of $('presets').children)b.onclick=()=>{stop();$('crest').value=b.dataset.height;recalc();go(run.start+1)}
 near=false
 if(!keepAge)age=rec.view
 recalc()
 if(changed)center()
 if(ready)history.replaceState(null,'','?scenario='+id)
}
function zoom(k,x=vp.clientWidth/2,y=vp.clientHeight/2){
 const old=geo()
 view.span=clamp(view.span*k,2.5,60)
 const next=geo();view.lon+=old.lon(x)-next.lon(x);view.lat+=old.lat(y)-next.lat(y);pan()
}
function pan(){
 view.focus=null;pressed('whole',false);pressed('strait',false)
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
 $('near').onclick=()=>{stop();scaleTime(true);age=from}
 $('whole').onclick=()=>center();$('strait').onclick=()=>center(true)
 $('coast').onchange=render
 $('play').onclick=play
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
 new ResizeObserver(()=>{if(view.focus)center(view.focus==='strait');else render()}).observe(vp)
}
try{
 const [,data,black,gulf]=await Promise.all([init(render,notice),json('record.json'),readAccess('black',1020),readAccess('gulf',600)])
 cache.black=black;cache.gulf=gulf;startSeries(data)
 wire();choose(id)
 if(requested.has('age')&&Number.isFinite(+requested.get('age')))go(+requested.get('age'))
 ready=true;$('loading').hidden=true;$('play').disabled=$('save').disabled=false;render()
 document.fonts.ready.then(render)
}catch(err){console.error(err);$('loading').textContent='The map could not load. Refresh to retry.'}
