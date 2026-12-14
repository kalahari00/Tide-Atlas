import {placePhoto} from './site-photos.js'
import {init,json,frame,focus,paint,clamp,wrap,rad} from './terrain.js?atlas=3'
import {sea,startSeries,val} from './time.js?pulses=1'
import {openExport} from './print.js?fields=1'
import {addArrows} from './place-pages.js'
import {date,year,parseAge,format} from './field-model.js'
import {types,pins,pickMarker,visible} from './submerged-pins.js'
import {inDryas} from './younger-dryas.js'
const $=id=>document.getElementById(id),vp=$('viewport'),c=$('surface'),pick=$('pick')
const q=new URLSearchParams(location.search)
const press=(el,b)=>el.setAttribute('aria-pressed',String(b))
let all,list,site,mode,view,hits=[],ready=false,task,moving=false,running=false,clock,delay,toast,updateArrows
let age=parseAge(q.get('age'),q.get('place')==='kalambo'?0:q.get('place')==='shigir'?12050:12500,24000)
function notify(text){
 $('toast').textContent=text;$('toast').hidden=false
 clearTimeout(toast);toast=setTimeout(()=>$('toast').hidden=true,4000)
}
function refresh(){if(ready&&!task)task=requestAnimationFrame(draw)}
function fast(){moving=true;clearTimeout(delay);delay=setTimeout(()=>{moving=false;refresh()},140);refresh()}
function siteView(ratio){
 const span=Math.max(8.6,5.5*ratio/Math.cos(site.lat*rad))
 return {lon:site.lon,lat:site.lat,span}
}
function extent(next){
 mode=next
 for(const id of ['local','globe','compare'])press($(id),mode===id)
 vp.hidden=mode==='compare'
 vp.classList.toggle('local',mode==='local')
 $('pair').hidden=mode!=='compare'
 $('save').disabled=mode==='compare'
 $('save').title=mode==='compare'?'Choose a single map to export':'Export map'
 if(mode==='globe')view={lon:17,lat:12,span:360}
 if(mode==='local')view=siteView(vp.clientWidth/vp.clientHeight)
 refresh()
}
function options(t,points=list){
 return {age:t,level:sea(t),terrain:true,coast:t!==0,labels:false,shelf:true,rivers:false,motion:false,
  underwater:{points,selected:site.id},annotate:(ctx,f,o)=>{o.underwater.hits=pins(ctx,f,points,o.underwater.selected,false,o.gray)}}
}
function one(canvas,v,t,places){
 const f=frame(v,canvas.clientWidth,canvas.clientHeight)
 const o=options(t,places)
 paint(canvas,f,o,moving||running?Math.min(1,860/f.w):Math.max(1.5,Math.min(2,devicePixelRatio)))
 focus(f)
 return o.underwater.hits
}
function draw(){
 task=null
 if(mode==='compare'){
  const v=siteView($('past').clientWidth/$('past').clientHeight)
  one($('past'),v,age,[site]);one($('now'),v,0,[site])
  $('pastLabel').textContent=date(age)+' · '+val(sea(age),1)+' m'
 }else hits=one(c,view,age,list)
 $('stamp').textContent=date(age)
 $('era').textContent=inDryas(age)?'Younger Dryas':age?year(age):''
 $('heightSea').textContent='Sea '+val(sea(age),1)+' m'
 $('slider').value=24000-age
 $('slider').setAttribute('aria-valuetext',date(age))
 $('world').href='atlas.html?sites=1&age='+age
 for(const btn of document.querySelectorAll('[data-t]'))press(btn,+btn.dataset.t===age)
 $('goDate').disabled=site.age===age
 for(const b of $('estimates').children)press(b,Number(b.dataset.age)===age)
 if(!moving&&!running){
  const u=new URLSearchParams({place:site.id,age,view:mode})
  for(const id of ['kind','region'])if($(id).value)u.set(id,$(id).value)
  const url='?'+u+location.hash
  if(url!==location.search+location.hash)history.replaceState(null,'',url)
 }
}
function note(){
 const box=$('detail');box.replaceChildren()
 pick.value=site.id;updateArrows()
 function add(tag,label,cls){
  const el=document.createElement(tag);el.textContent=label;el.className=cls||'';box.append(el);return el
 }
 add('div',types[site.kind][0],'tag').style.setProperty('--tone',types[site.kind][1])
 add('h3',site.name)
 add('div',site.area,'siteRegion')
 add('div',site.period,'period')
 placePhoto(box,site.id)
 add('strong',site.title,'title')
 add('p',site.note)
 for(const [text,url] of [[site.source,site.url],[site.more,site.moreUrl]])if(url){
  const a=add('a',text+' →','source')
  a.target='_blank';a.rel='noopener';a.href=url
 }
 if(['ohalo','kalambo','bouldnor','shigir'].includes(site.id)){
  const a=add('a','Compare preserved woodworking →','source');a.href='#wood'
 }
 if(site.id==='kalambo'){
  add('p','The researchers used luminescence to estimate when sand surrounding the wood was last exposed to light. That sediment provides the age estimate for the joint.','fine')
 }
 if(site.id==='yonaguni'){
  const a=add('a','Could travelers have worked an existing ledge? →','source');a.href='#stone'
 }
 $('toNotes').textContent=site.number+' · '+site.name+' · Read notes ↓'
 const estimates=$('estimates')
 estimates.replaceChildren()
 estimates.hidden=!site.estimates?.length
 for(const option of site.estimates||[]){
  const b=document.createElement('button'),by=document.createElement('small')
  b.dataset.age=option.age
  by.textContent=option.study
  b.append('≈ '+format(option.age-1950)+' BCE',by)
  b.onclick=()=>{go(option.age);$('explore').scrollIntoView({block:'start'})}
  estimates.append(b)
 }
 $('goDate').hidden=site.age===null
 $('goDate').textContent=site.age===null?'':'View '+date(site.age)
 $('when').textContent=site.id==='shigir'?'Compare two estimates for the carving. The map marks the bog area. Sea level does not model this inland wetland.':site.id==='kalambo'?'Waterlogged river site. For location only, well beyond the ocean record.':site.id==='ohalo'?'The study date marks the occupation. Lake Kinneret had its own water level, independent of the global ocean.':site.age===null?'No study date is assigned on this timeline. The ocean slider is for comparison only.':'The study button sets a reference year for the find. The year of submergence can be different.'
 for(const button of $('siteList').children)press(button,button.dataset.id===site.id)
}
function choose(p,zoom=false){
 stop();site=p;note()
 if(mode==='local'||zoom)extent('local')
 else refresh()
}
function filter(id,changed){
 let kind=$('kind').value,region=$('region').value
 list=visible(all,kind,region)
 if(!list.length){
  const reset=changed==='kind'?'region':'kind'
  $(reset).value=''
  list=visible(all,$('kind').value,$('region').value)
  notify('No joint matches. Cleared the '+(reset==='kind'?'evidence':'region')+' filter.')
 }
 site=list.find(p=>p.id===id)||list[0]
 $('total').textContent=list.length+' of '+all.length+' places'
 pick.replaceChildren(...list.map(p=>new Option(p.number+' · '+p.name,p.id)))
 $('siteList').replaceChildren()
 for(const p of list){
  const b=document.createElement('button')
  b.dataset.id=p.id;b.style.setProperty('--tone',types[p.kind][1])
  for(const [tag,txt] of [['b',p.number],['span',p.name],['small',types[p.kind][0]+' · '+p.area]]){
   const el=document.createElement(tag);el.textContent=txt;b.append(el)
  }
  b.onclick=()=>{choose(p,true);$('explore').scrollIntoView({block:'start'})}
  $('siteList').append(b)
 }
 note()
 if(ready){stop();extent(mode)}
}
function stop(){running=false;$('animate').textContent='Play';refresh()}
function go(t){stop();age=t;refresh()}
function tick(now){
 if(!running)return
 if(now-clock>=70){
  age=Math.max(0,age-Math.round(Math.min(400,now-clock)*.52));clock=now;refresh()
  if(age===0)return stop()
 }
 requestAnimationFrame(tick)
}
function zoom(a){
 if(mode==='globe'&&view.span===360&&a<1){extent('local');return}
 view.span=clamp(view.span*a,1.4,360);fast()
}
function bind(){
 for(const [id,[name,color]] of Object.entries(types)){
  if(!all.some(p=>p.kind===id))continue
  $('kind').add(new Option(name,id))
  const s=document.createElement('span'),dot=document.createElement('i')
  s.style.setProperty('--tone',color);s.append(dot,name)
  $('legendPlaces').append(s)
 }
 for(const area of new Set(all.map(p=>p.region)))$('region').add(new Option(area,area))
 for(const id of ['kind','region']){
  if(q.has(id))$(id).value=q.get(id)
  $(id).onchange=()=>filter(site.id,id)
 }
 $('clear').onclick=()=>{$('kind').value=$('region').value='';filter(site.id)}
 updateArrows=addArrows(pick,$('reader'))
 pick.onchange=()=>choose(list[pick.selectedIndex])
 for(const m of ['globe','local','compare'])$(m).onclick=()=>extent(m)
 $('goDate').onclick=()=>{if(site.age!==null)go(site.age);extent(mode==='compare'?mode:'local');$('explore').scrollIntoView({block:'start'})}
 $('zoomHere').onclick=()=>{extent('local');$('explore').scrollIntoView({block:'start'})}
 $('plus').onclick=()=>zoom(.67);$('minus').onclick=()=>zoom(1/.67)
 $('reset').onclick=()=>extent(mode)
 for(const b of document.querySelectorAll('[data-t]'))b.onclick=()=>go(+b.dataset.t)
 $('slider').oninput=e=>{go(24000-Number(e.target.value));fast()}
 $('animate').onclick=()=>{
  if(running)return stop()
  if(!age)age=24000
  running=true;clock=performance.now();$('animate').textContent='Pause';requestAnimationFrame(tick)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 $('save').onclick=()=>{stop();openExport($('modal'),$('dialogBody'),view,options(age),notify)}
 let start
 c.onpointerdown=e=>{if(!start){start=[e.clientX,e.clientY,false,e.pointerId];c.setPointerCapture(e.pointerId)}}
 c.onpointermove=e=>{
  if(start?.[3]!==e.pointerId)return
  const dx=e.clientX-start[0],dy=e.clientY-start[1]
  if(!start[2]&&Math.hypot(dx,dy)<5)return
  const f=frame(view,vp.clientWidth,vp.clientHeight)
  view.lon=wrap(view.lon-dx/f.sx);view.lat=clamp(view.lat+dy/f.sy,-75,75)
  start=[e.clientX,e.clientY,true,e.pointerId];fast()
 }
 c.onpointerup=e=>{
  if(start?.[3]!==e.pointerId)return
  if(!start[2]){
   const b=c.getBoundingClientRect(),item=pickMarker(hits,e.clientX-b.left,e.clientY-b.top)
   if(item)choose(item)
  }
  start=null
 }
 c.onlostpointercapture=c.onpointercancel=()=>{start=null}
 new ResizeObserver(refresh).observe(vp.parentElement)
}
try{
 const [,series,data]=await Promise.all([init(refresh,notify),json('record.json'),json('submerged-places.json?v=2')])
 startSeries(series);all=data;bind();filter(q.get('place'))
 const m=q.get('view')
 extent(['local','globe','compare'].includes(m)?m:q.has('place')?'local':'globe')
 ready=true;draw()
 $('animate').disabled=false;$('loading').hidden=true
 document.fonts.ready.then(()=>{
  refresh()
  const id=location.hash.slice(1)
  if(['explore','directory','reader','methods','stone','survival','wood','shigir'].includes(id)){
   const item=id==='reader'&&matchMedia('(min-width:961px)').matches?$('explore'):$(id)
   item.scrollIntoView({block:'start'})
  }
 })
}catch(e){console.error(e);$('loading').textContent='The map could not load. Reload the page to try again.'}
