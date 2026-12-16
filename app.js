import {loadRise,riseBin} from './rise.js'
import {pins,pickMarker} from './submerged-pins.js'
import {riverCount} from './rivers.js'
import {init,paint,frame,focus,shift,clamp,wrap,inspect,json,rad} from './terrain.js?atlas=3&rise=1'
import {series,sea,fmt,val,short,matches,plot,startSeries} from './time.js?pulses=1&slider=1'
import {pulsesFor,extent,pulseControls} from './pulses.js'
import {dryas,inDryas,shadeDryas} from './younger-dryas.js'
import {openExport} from './print.js?pulses=1&rise=1'
import {openRegionalLevel} from './coast_rsl.mjs'
import {sources} from './sources.js?pulses=1&timeline=1&rise=1'
// Keep the original event URL usable from older bookmarks.
if(new URLSearchParams(location.search).get('event')==='black'){
 const route=new URL('gateways.html',location.href)
 route.search=location.search;route.searchParams.delete('event')
 location.replace(route)
}
const $=id=>document.getElementById(id)
const paths={
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
 down:'M5 9l7 7 7-7',waves:'M2 6q2 2 5 0t5 0 5 0 5 0M2 12q2 2 5 0t5 0 5 0 5 0M2 18q2 2 5 0t5 0 5 0 5 0',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7v.45',
 download:'M12 2v13M7 10l5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
 fit:'M4 4h5M4 4v5M20 4h-5M20 4v5M4 20h5M4 20v-5M20 20h-5M20 20v-5M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
 expand:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
 minus:'M5 12h14',plus:'M5 12h14M12 5v14',
 play:'M7 4l13 8-13 8z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',
 chart:'M2 16l6-7 6 6 8-10M2 21h20',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
 close:'M6 6l12 12M6 18 18 6'
}
function icon(k){return '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'"><path d="'+paths[k]+'"/></svg>'}
document.querySelectorAll('i[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon))
const vp=$('viewport'),map=$('map'),pop=$('pop'),chart=$('chart'),clock=$('time'),card=$('eventCard'),dlg=$('modal'),meter=$('level')
let submerged=[],sitePins=[]
async function loadSites(){
 if(!submerged.length){
  try{submerged=await json('submerged-places.json?v=2')}
  catch{opt.sites=false;notice('Site locations could not load. Try again.')}
 }
 draw()
}
const opt={sites:false,age:21000,level:-134,custom:false,coast:true,shelf:true,grid:true,labels:true,terrain:true,motion:true,boundaries:false,rivers:false}
const regions={
 world:['World view',0,13,360,145],
 gulf:['Persian Gulf',53.2,26.7,14,8],sunda:['Sundaland',108,2,34,23],china:['East China Sea',122,33.7,34,24],
 indus:['Indus delta',67.47,24.15,7.8,4.8],south:['Indian subcontinent',79,19,39,32],
 gujarat:['Gujarat coast',71.3,21.7,11,7.5],bengal:['Bengal delta',89.9,22.1,11,8],
 palk:['India & Sri Lanka',79.7,9.6,9,8.5],red:['Red Sea',39,20.5,19,21],hanish:['Bab el-Mandeb',42.97,13.17,4,2.9],
 beringia:['Beringia',-170,64,60,18],dogger:['Doggerland',2.6,55,23,13],black:['Black Sea',34.3,43,23,10],
 med:['Mediterranean',17.8,37,57,19],sahul:['Sahul',135,-16,63,42],india:['Indian Ocean',72,4,84,52],
 japan:['Japan',137,37,25,17],caribbean:['Caribbean',-77,21,41,22],
 everglades:['South Florida',-80.94,25.55,3.75,2.12],mekong:['Mekong delta',105.7,9.92,5,3.4],
 netherlands:['Netherlands',5.37,52.4,6.4,3.7],nile:['Nile delta',31,31,5.95,2.7],
 florida:['Florida & Bahamas',-81,26,17,11],amazon:['Amazon delta',-49,0,21,13],africa:['South Africa',24,-33,24,13],
 patagonia:['Patagonian shelf',-62,-47,24,22],guinea:['Gulf of Guinea',4,2,29,14],brazil:['Brazilian shelf',-41,-18,22,21],malacca:['Strait of Malacca',100.8,3.1,9,6],britain:['British Isles',-4,54,18,15],alaska:['Alaska',-152,62,44,16],antarctica:['Antarctica',0,-70,152,37]
}
const events={
 gulf:{name:'Eastern Persian Gulf',h:-83,x:54.342,y:26.192,r:'gulf',text:'A low passage admits seawater to the depression west of Hormuz.'},
 central:{name:'Central Persian Gulf',h:-65,x:51.308,y:27.175,r:'gulf',text:'The sea reaches a second depression farther west. The eastern basin is already connected.'},
 thailand:{name:'Gulf of Thailand',h:-54,x:102.508,y:7.842,r:'sunda',text:'Water passes a sill on the Sunda Shelf, reaching a deeper interior basin.'},
 north:{name:'Southern North Sea',h:-43,x:4.258,y:54.992,r:'dogger',text:'A shallow North Sea depression gains a marine connection as Doggerland shrinks.'}
}
const steps=[[21000,'One connected shelf'],[14000,'The sea advances'],[11000,'Gulf of Thailand sill approaches'],[10600,'Gulf of Thailand connected'],[10200,'Java separates'],[9450,'Borneo separates'],[9000,'Sumatra separates'],[0,'Modern coastline']]
const presets=[[330000,0,'330k years'],[330000,243000,'Oldest cycle'],[243000,125000,'Middle cycle'],[125000,0,'Last cycle'],[30000,0,'30k years'],[21000,0,'21k years'],[15000,0,'15k years']]
let view={lon:0,lat:13,span:360},region='world',stage=presets[0],story=null,spot=null,playing=false,speed=1,ready=false
let dispatch=0,settle,fast=false,noticeTimer,lastFrame,anim,anchor,regional,inspectionID=0,mapTouched=false
function notice(str){$('toast').hidden=false;$('toast').textContent=str;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('toast').hidden=true,3400)}
function date(t){return t<.5?'Present':fmt(t)+' years ago'}
function coords(x,y){return fmt(Math.abs(y),2)+'°'+(y<0?'S':'N')+'  '+fmt(Math.abs(x),2)+'°'+(x<0?'W':'E')}
function geographic(){return frame(view,vp.clientWidth,vp.clientHeight)}
function regionView(id){
 const [label,lon,lat,span,height]=regions[id],a=vp.clientWidth/vp.clientHeight
 region=id;mapTouched=false;$('place').textContent=label
 if(id==='world'){
   view={lon:a<1.3?54:0,lat:a<1.3?16:13,span:Math.min(360,a*166)}
 }else{
   view={lon,lat,span:Math.min(360,Math.max(span,a*height/Math.max(.28,Math.cos(lat*rad))))}
   if(story&&innerWidth>=800)view.lon-=view.span*.075
   if(story&&innerWidth<700)view.lat+=Math.min(11,view.span/a*.17)
 }
 draw()
}
function era(t){
 if(opt.custom)return 'Undated coastline'
 if(t<1)return 'Modern coastline'
 if(inDryas(t))return 'Younger Dryas'
 if(t<dryas.younger)return 'Holocene'
 if(t<19000)return 'Last deglaciation'
 if(t<=26500)return 'Last Glacial Maximum'
 if(t<115000)return 'Last glacial period'
 if(t<=130000)return 'Last interglacial'
 if(t<=191000)return 'Marine isotope stage 6'
 if(t<243000)return 'Marine isotope stage 7'
 if(t<300000)return 'Marine isotope stage 8'
 return 'Marine isotope stage 9'
}
let pulse=null,replayTo=null
const pulseBar=pulseControls($('pulseBar'),{sea,choose:focusPulse,stop,replay(p){
 focusPulse(p);replayTo=p.younger;play()
}})
function focusPulse(p){
 backward=false;stop();dismissPoint();endStory(false)
 range(p?[...extent(p),p.label]:presets.find(r=>r[0]===21000))
 pulse=p;setTime(p?p.older:clamp(opt.age,0,21000))
}
function focusDryas(t=dryas.jump){
 backward=false;stop();dismissPoint();endStory(false)
 range([15000,10000,'15k – 10k'])
 setTime(t)
}
$('dryasJump').onclick=()=>{if(ready){closePop();focusDryas()}}
function range(r){pulse=null;replayTo=null;stage=r;$('timeRange').querySelector('span').textContent=r[2];clock.max=r[0]-r[1]}
function setTime(t){
 riseFocus=false
 opt.modern=false;opt.riseData=null
 opt.custom=false;opt.age=clamp(t,0,330000);opt.level=sea(opt.age)
 if(opt.age>stage[0]||opt.age<stage[1]){endStory(false);range(presets[0])}
 draw()
}
// Loading the modern terrain layer must never change the controls under a drag.
// Only an explicit Modern sea rise selection or a dedicated link replaces the timeline.
let riseFocus=false
let lowlands=null,riseJob=null,riseError=false
function loadLowlands(){
 if(lowlands||riseJob)return
 riseError=false
 riseJob=loadRise().then(grid=>{
   lowlands=grid
   if(opt.modern)opt.riseData=grid
 }).catch(()=>{
   riseError=true
   if(opt.modern&&!riseFocus)notice('Lowland grid unavailable. Open Modern sea rise to retry.')
 }).finally(()=>{riseJob=null;draw()})
}
function openRise(h){
 riseFocus=true
 endStory(false)
 setLevel(h)
}
function modern(h){
 stop()
 if(!lowlands&&!riseError)loadLowlands()
 opt.modern=true;opt.riseData=lowlands;opt.custom=true
 opt.level=clamp(h,0,30);flashDraw()
}
function updateRise(){
 const active=!!opt.modern,h=opt.level,bin=riseBin(h)
 $('deck').classList.toggle('isRise',riseFocus)
 $('risePanel').hidden=!riseFocus
 $('riseZero').hidden=!active||!lowlands
 $('riseExtra').hidden=!active||!lowlands||bin===0
 $('export').disabled=active&&!lowlands
 $('restore').lastChild.textContent=riseFocus?' Show levels':' Show timeline'
 if(!riseFocus)return
 $('riseLevel').value=bin
 $('riseLevel').setAttribute('aria-valuetext',(bin/10).toFixed(1)+' metres above mean sea level')
 $('riseMore').disabled=h>=3
 $('riseLess').disabled=h<=0
 for(const el of document.querySelectorAll('[data-modern]'))el.setAttribute('aria-pressed',+el.dataset.modern===h)
 $('riseRetry').hidden=!active||!riseError
 const note=$('riseText')
 if(!active){
   note.textContent='Below present sea level. Choose 0 m to return to the modern comparison.'
   return
 }
 if(!lowlands){
   note.textContent=riseError?'Lowland data unavailable. Showing the base map.':'Opening the global lowland grid…'
   return
 }
 if(h>3){
   note.textContent='Above +3 m, coarse terrain adds whole-metre steps to the +3 m footprint.'
 }else{
   const rounded=Math.round((lowlands.area[bin]-lowlands.coarse[bin])/1000)*1000
   const prefix=h>bin/10+1e-7?'Mapped at '+(bin/10).toFixed(1)+' m. ':''
   note.textContent=prefix+(bin===0?'Gold marks low land with a sea path at mean sea level.':
     'Cyan covers about '+fmt(rounded)+' km² worldwide. Regional estimate · ~1 km grid.')
 }
}
$('riseRetry').onclick=()=>{loadLowlands();draw()}
$('riseLevel').oninput=e=>modern(+e.target.value/10)
$('riseLess').onclick=()=>modern(opt.level>3?3:Math.max(0,Math.ceil(opt.level*10-1e-7)-1)/10)
$('riseMore').onclick=()=>modern(Math.min(30,riseBin(opt.level)+1)/10)
for(const el of document.querySelectorAll('[data-modern]'))el.onclick=()=>modern(+el.dataset.modern)
$('past').onclick=()=>{stop();setTime(opt.age);$('seaReadout').focus()}
function setLevel(h){
 if(h>0||(riseFocus&&h===0))return modern(h)
 opt.modern=false;opt.riseData=null
 stop()
 // Keep the lever within the displayed span and on the last deglaciation
 // when following it. A few centimetres above present otherwise jumps to MIS 5.
 const oldest=opt.age<=21000?Math.min(21000,stage[0]):stage[0]
 const nearest=matches(h)
  .filter(([a,b])=>a<=oldest&&b>=stage[1])
  .map(([a,b])=>clamp(opt.age,a,b))
  .sort((a,b)=>Math.abs(a-opt.age)-Math.abs(b-opt.age))[0]
 if(nearest!==undefined){opt.age=nearest;opt.custom=false}
 else opt.custom=true
 opt.level=h;flashDraw()
}
function refreshReadouts(){
 const {level:h,age:t,custom}=opt
 if(!playing){
  const restart=backward?t>=stage[0]:t<=stage[1]
  $('play').setAttribute('aria-label',restart?'Restart':'Play')
  $('play').title=restart?'Restart timeline':backward?'Play toward the past':'Play toward the present'
 }
 $('year').textContent=custom?'Custom':t<.5?'Present':fmt(t)
 $('ago').textContent=custom?'level':t<.5?'':'years ago'
 $('era').textContent=era(t)
 updateRise()
 $('meters').textContent=val(h,opt.modern?3:1)+' m';$('feet').textContent=val(h/.3048,opt.modern?2:0)+' ft'
 meter.value=h;meter.style.setProperty('--p',((h+170)/2)+'%');meter.setAttribute('aria-valuetext',val(h,1)+' metres')
 clock.value=stage[0]-t;clock.setAttribute('aria-valuetext',custom?'Hypothetical level':date(t))
 $('shelfKey').hidden=opt.modern?(!lowlands||riseBin(h)===0):(!opt.shelf||h===0)
 $('shelfKey').querySelector('span').textContent=opt.modern?'New sea access':h>0?'Flooded land':'Exposed land'
 $('shelfKey').querySelector('b').style.background=opt.modern?'#1de9ef':h>0?'#45b5c1':'#f3bc62'
 $('coastKey').hidden=!opt.coast;$('plateKey').hidden=!opt.boundaries
 const south=!opt.modern&&opt.rivers&&view.span<=100&&view.lat>12&&view.lat<42&&view.lon>=62&&view.lon<99
 $('riverKey').hidden=!south
 if(south)$('riverKey').textContent='Possible river paths · '+riverCount(h,'india')+' of 5 South Asian groups exposed'
 $('legend').hidden=!opt.modern&&(!opt.shelf||h===0)&&!opt.coast&&!opt.boundaries&&!south
 if(riseFocus)return
 pulseBar('world',pulse,custom?null:t)
 plot(chart,stage,t,h,custom,story?.h!==undefined?story:null,'world',pulse)
 shadeDryas(chart)
 $('dryasJump').classList.toggle('atDryas',!custom&&inDryas(t))
}
function draw(){
 if(dispatch||!ready)return
 dispatch=requestAnimationFrame(()=>{
   dispatch=0
   const f=geographic()
   if(!f.h||!f.w)return
   const extra=map.clientHeight-f.h
   const ratio=fast||playing?Math.min(1,1100/f.w):Math.min(2,Math.max(1.5,devicePixelRatio),Math.sqrt(4600000/(f.w*(f.h+extra))))
   const showInland=paint(map,f,{...opt,age:opt.custom?0:opt.age},ratio,extra)
   sitePins=opt.sites?pins(map.getContext('2d'),f,submerged,null,true):[]
   $('siteKey').hidden=!opt.sites
   $('inlandKey').hidden=!showInland
   if(!fast||f.span<32)focus(f)
   refreshReadouts();storyUI(f);inspectUI(f)
   if(!playing&&!fast&&/^https?:$/.test(location.protocol)){
    if(riseFocus||opt.modern||new URLSearchParams(location.search).has('rise'))saveRise()
    if(region==='gulf'&&!opt.custom)saveGulfDate()
   }
   const km=111.195*Math.cos(view.lat*rad)/f.sx,limit=km*(innerWidth<620?64:111)
   const length=[.5,1,2,5,10,20,25,50,100,200,250,500,1000,2000,2500,5000,10000].filter(i=>i<=limit).at(-1)||.5
   $('scale').style.width=length/km+'px';$('scale').textContent=fmt(length,1)+' km'
 })
}
function saveRise(){
 const u=new URL(location.href),q=u.searchParams
 q.set('age',Number(opt.age.toFixed(3)))
 if(riseFocus||opt.modern){
  q.set('rise',Number(opt.level.toFixed(4)))
  q.set('region',region)
  if(story)q.set('event',story.id)
  else q.delete('event')
 }else q.delete('rise')
 if(opt.modern&&!riseFocus)q.set('panel','timeline')
 else q.delete('panel')
 if(location.href!==u.href)history.replaceState(null,'',u)
}
function saveGulfDate(){
 const u=new URL(location.href),q=u.searchParams
 q.set('region','gulf')
 if(story)q.set('event',story.id)
 else q.delete('event')
 if(pulse)q.set('pulse',pulse.id)
 else if(stage[0]===21000&&stage[1]===0)q.set('pulse','all')
 else q.delete('pulse')
 q.set('age',+opt.age.toFixed(3))
 if(location.href!==u.href)history.replaceState(null,'',u)
}
function flashDraw(){fast=true;clearTimeout(settle);settle=setTimeout(()=>{fast=false;draw()},135);draw()}
let backward=false
function stop(){
 replayTo=null;playing=false;cancelAnimationFrame(anim)
 $('play').innerHTML=icon('play');$('play').setAttribute('aria-label','Play');$('play').title=backward?'Play toward the past':'Play toward the present';$('play').style.transform=backward?'rotate(180deg)':'';draw()
}
function play(restart=false){
 closePop()
 if(playing&&!restart){stop();return}
 if(restart)backward=false
 if(restart||(backward?opt.age>=stage[0]:opt.age<=stage[1]))setTime(stage[backward?1:0])
 else if(opt.custom)setTime(opt.age)
 playing=true;cancelAnimationFrame(anim);lastFrame=performance.now()
 $('play').innerHTML=icon('pause');$('play').setAttribute('aria-label','Pause');$('play').title='Pause'
 function tick(now){
  if(!playing)return
  let dt=Math.min(220,now-lastFrame)
  if(dt>=33){
    const length=stage[0]-stage[1],duration=length>120000?120:length>30000?79:length>5000?39:16
    setTime(clamp(opt.age+(backward?1:-1)*dt*.001*length*speed/duration,replayTo??stage[1],stage[0]))
    lastFrame=now
    if(backward?opt.age>=stage[0]:opt.age<=(replayTo??stage[1])){stop();return}
  }
  anim=requestAnimationFrame(tick)
 }
 anim=requestAnimationFrame(tick)
}
$('play').onclick=()=>play()
clock.onpointerdown=meter.onpointerdown=()=>{if(playing)stop()}
clock.oninput=()=>{stop();setTime(stage[0]-Number(clock.value));flashDraw()}
clock.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();stop();const dt=(stage[0]-stage[1])>50000?1000:stage[0]-stage[1]>5000?100:10
 setTime(clamp(opt.age+(['ArrowLeft','ArrowDown'].includes(e.key)?dt:-dt),stage[1],stage[0]))}}
clock.onpointermove=e=>{
 if(e.pointerType==='touch'||!chart.coords)return
 let {left,right}=chart.coords,x=e.clientX-chart.getBoundingClientRect().left
 let t=stage[0]-clamp((x-left)/(right-left),0,1)*(stage[0]-stage[1])
 const tip=$('tip');tip.hidden=false;tip.textContent=(inDryas(t)?'Younger Dryas · ':'')+date(t)+'  ·  '+val(sea(t),1)+' m';tip.style.left=clamp(x-tip.offsetWidth/2,0,chart.clientWidth-tip.offsetWidth)+'px'
}
clock.onpointerleave=()=>{$('tip').hidden=true}
meter.oninput=()=>setLevel(Number(meter.value))
function levelNotice(){
 if(opt.modern)return
 const n=matches(opt.level).length
 if(opt.custom)notice(n?'Custom level. Tap the sea level to choose a date from another interval.':'Hypothetical level. No date on this curve.')
 else if(n>1)notice('Showing the nearest date. Tap the sea level to see all matches.')
}
meter.onchange=levelNotice
function beacon(f,x,y,wet){
 const el=$('beacon'),px=f.x(x),py=f.y(y)
 el.hidden=px<0||px>f.w||py<0||py>f.h;el.style.left=px+'px';el.style.top=py+'px'
 if(!el.classList.contains('wet')&&wet){el.classList.remove('pulse');void el.offsetWidth;el.classList.add('pulse')}
 el.classList.toggle('wet',!!wet)
}
const closeButton='<button class="close" aria-label="Close">'+icon('close')+'</button>'
function dismissPoint(){spot=null;$('inspect').hidden=true;$('beacon').hidden=true}
function endStory(reset=true){
 if(story){story=null;card.hidden=true;$('beacon').hidden=true;if(reset)range(presets[0]);draw()}
}
function chooseRegion(id){
 stop();dismissPoint();endStory()
 if(!opt.modern&&(id==='sunda'||id==='china'||id==='hanish'||id==='black')){journey(id);return}
 if(['south','gujarat','bengal','indus'].includes(id))opt.rivers=true
 regionView(id)
}
function journey(id){
 backward=false;stop();dismissPoint();endStory()
 const sunda=id==='sunda',china=id==='china'
 if(id==='black'){
  story={id};range([12000,6500,'Reconnection']);setTime(9500);regionView(id)
 }else if(id==='hanish'){
  story={id};range([21000,0,'21k years']);setTime(21000);regionView(id)
 }else if(sunda||china){
  story={id};range([21000,0,'21k years']);opt.rivers=true
  setTime(china?16250:21000);regionView(id)
 }else{
  const ev=events[id],t=matches(ev.h)[0][0]
  story={...ev,id,t}
  range([Math.ceil((t+1300)/500)*500,Math.floor((t-1300)/500)*500,'Crossing'])
  setTime(t+500);regionView(ev.r)
 }
 card.hidden=false;card.dataset.rendered='';draw()
}
function storyUI(f){
 if(!story)return
 const {id,h,t}=story,wet=opt.level>=h
 if(h!==undefined)beacon(f,story.x,story.y,wet)
 if(id==='black')beacon(f,29.05,41.15,opt.level>=-35)
 const idx=opt.level<-96?0:opt.level<-60?1:opt.level<-54?2:opt.level<-45?3:opt.level<-34?4:opt.level<-30?5:opt.level<-.01?6:7
 const count=opt.rivers&&['sunda','china'].includes(id)?riverCount(opt.level,id):0
 const tag=[id,idx,wet,id==='black'&&opt.level>=-35,opt.custom,opt.rivers,count,opt.level>=-137].join('/')
 const gulf=id==='gulf'||id==='central'
 const gateway='gateways.html?scenario=gulf'+(opt.custom?'':'&age='+clamp(Math.round(opt.age),6500,15000))
 if(card.dataset.rendered===tag){
  if(gulf)card.querySelector('.guideJump').href=gateway
  return
 }
 card.dataset.rendered=tag
 let content=''
 if(id==='black'){
  content='<div class="status">Black Sea · fixed sill</div><h3>What if the barrier was higher?</h3><p>The −35 m grid threshold is a modern reference. Test different lake levels and a sand barrier that could have eroded.</p><a href="gateways.html" class="guideJump">Compare Black Sea reconstructions</a><div class="actions"><button class="shade" data-go="11100">11,100 BP</button><button class="shade" data-go="9500">9,500 BP</button><button class="shade" data-go="8080">8,080 BP</button></div>'
 }else if(id==='hanish'){
  const open=opt.level>=-137
  content='<div class="status '+(open?'wet':'')+'">'+(open?'Open sea passage':'Isolated in this scenario')+'</div><h3>Hanish sill</h3><p>North of Bab el-Mandeb, this shallow point controls the Red Sea connection. In this grid, the passage closes below −137 m.</p><div class="actions"><button class="shade" data-go="21000">Ice Age</button><button class="shade" id="deep">−500 ft</button><button class="shade" data-go="0">Present</button></div><p><small>−500 ft is a hypothetical level, beyond the dated curve.</small></p>'
 }else if(id==='sunda'||id==='china'){
  let sunda=id==='sunda'
  content='<div class="status">'+(sunda?'Sundaland · '+(idx+1)+' of 8':'East China & Yellow seas')+'</div><h3>'+(sunda?steps[idx][1]:'Rivers across the shelf')+'</h3>'
  content+='<p>'+(sunda?['Borneo, Sumatra and Java share land routes to mainland Asia.','Water advances into valleys across the exposed shelf.','A barrier still separates the deep basin from the open sea.','The Gulf fills. A land route to Java remains in this model.','The last modeled route from Java closes near −45 m.','Near −34 m, the sea cuts the last route to Borneo.','Near −30 m, Sumatra also loses its route to the peninsula.','The shelf lies underwater. Compare the islands with the first stage.'][idx]:'Trace the Yangtze and Yellow River beyond today’s coastline. Routes stop at the −120 m shore.')+'</p>'
  if(!sunda)content+='<a href="east-asia.html" class="guideJump">Explore the Sea of Japan</a>'
  content+='<div class="actions">'+(sunda?'<button class="shade" data-go="'+steps[Math.max(0,idx-1)][0]+'" '+(idx===0?'disabled':'')+'>Previous</button>':'<button class="shade" data-go="16250">−120 m</button>')+'<button class="gold" id="replay">Replay</button>'+(sunda?'<button class="shade" data-go="'+steps[Math.min(7,idx+1)][0]+'" '+(idx===7?'disabled':'')+'>Next stage</button>':'<button class="shade" data-go="0">Present</button>')+'</div>'
  content+=opt.rivers?'<p class="river"><small>Dashed cyan · Possible river paths</small><small>'+count+' of '+(sunda?9:2)+' model groups have ≥50 km exposed.'+(sunda?'':' Solid blue marks modern rivers.')+'</small></p>':'<p><small>Approximate dates and terrain estimates.</small></p>'
 }else{
  content='<div class="status '+(wet?'wet':'')+'">'+(wet?'Ocean connected':'Sea held back')+'</div><h3>'+story.name+'</h3><p>'+story.text+'</p><dl><dt>Modeled sill</dt><dd>'+val(h)+' m</dd><dt>Last rising crossing</dt><dd>~'+fmt(Math.round(t/100)*100)+' yr BP</dd></dl><div class="actions"><button class="shade" data-go="'+(t+100)+'">Before</button><button class="gold" id="replay">Replay</button><button class="shade" data-go="'+(t-100)+'">After</button></div><p><small>This shows when water can enter. Filling speed is unknown.</small></p>'
 }
 if(gulf)content+='<a class="guideJump" href="'+gateway+'">Test a higher Hormuz barrier</a>'
 card.innerHTML=closeButton+content
 card.querySelector('.close').onclick=()=>{stop();endStory()}
 card.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{stop();setTime(+b.dataset.go)})
 if($('replay'))$('replay').onclick=()=>play(true)
 if($('deep'))$('deep').onclick=()=>setLevel(-152.4)
}
function examine(x,y){
 if(Math.abs(y)>=90)return
 dismissPoint();endStory(false)
 spot={x,y};$('inspect').hidden=false;$('inspect').innerHTML=closeButton+'<p>Reading terrain…</p>'
 $('inspect').querySelector('button').onclick=dismissPoint
 if(!regional)openRegionalLevel().then(fn=>{regional=fn;draw()}).catch(()=>{})
 draw()
}
let lastInspect=0
async function inspectUI(f){
 if(!spot)return
 const {x,y}=spot
 beacon(f,x,y,false)
 if(playing&&performance.now()-lastInspect<230)return
 lastInspect=performance.now()
 const id=++inspectionID
 try{
 const age=opt.custom?0:opt.age,{z,sill,km,name}=await inspect(x,y,opt.motion?age:0)
 if(id!==inspectionID||!spot)return
 if(opt.modern){
  const hit=lowlands?.at(x,y),base=z===52?'Inland water':sill<=0?'Present sea':'Land'
  const reached=hit&&hit.bin<=riseBin(opt.level)
  const coarse=opt.level>=4&&sill<=opt.level&&base==='Land'
  const state=!lowlands?'Waiting for lowland grid':hit?.bin===0?'Low at mean sea level':reached||coarse?'New sea access':base
  const data=hit?(hit.coarse?'Coarser GEBCO terrain':'GLL_DTM v2 lowland terrain'):''
  const reading=hit?'<dt>First connected step</dt><dd>'+(hit.bin===0?'At baseline':val(hit.bin/10,1)+' m')+'</dd>':''
  $('inspect').innerHTML=closeButton+'<div class="status '+(reached||coarse?'wet':'')+'">'+state+'</div><h3>'+coords(x,y)+'</h3>'+
    (reading?'<dl>'+reading+'</dl><p>'+data+'</p>':base==='Land'&&lowlands?'<p>No mapped path through +3 m. Higher levels use the coarse grid.</p>':'')+
    '<p><small>Regional estimate at mean sea level. Tides and flood defenses can change local outcomes.</small></p>'
  $('inspect').querySelector('.close').onclick=dismissPoint
  return
 }
 const lake=z===52,wet=opt.level>=sill&&!lake
 const black=x>26&&x<43&&y>40&&y<48&&sill===-35&&z<=opt.level&&!wet
 const state=black?'Black Sea lake reference':lake?'Inland water reference':wet?z>0?'Flooded land':'Ocean connected':z>0?'Land':z<=opt.level?'Isolated basin':'Exposed shelf'
 const h=a=>a===-181?'Below −180 m':a===51?'Above +50 m':val(a)+' m'
 const local=!opt.custom&&regional?regional(y,x,age):null
 $('inspect').innerHTML=closeButton+'<div class="status '+(wet?'wet':'')+'">'+state+'</div><h3>'+coords(x,y)+'</h3><dl>'+
 (!lake?'<dt>Terrain estimate</dt><dd>'+h(z)+'</dd><dt>Sea reaches here</dt><dd>'+h(sill)+'</dd>':'')+
 '<dt>Tectonic plate</dt><dd>'+name+'</dd><dt>Horizontal shift</dt><dd>'+(opt.motion?fmt(km,2)+' km':'Off')+'</dd>'+
 (local!=null?'<dt>Regional estimate*</dt><dd>'+val(local,1)+' m</dd>':'')+'</dl>'+
 (local!=null?'<p><small>*Independent local sea level from De Groeve et al. The map uses global sea level.</small></p>':'')+
 (z<sill&&sill<=30&&matches(sill).length?'<button class="shade" id="cross">Jump to nearest crossing</button>':'')
 $('inspect').querySelector('.close').onclick=dismissPoint
 if($('cross'))$('cross').onclick=()=>setLevel(sill)
 }catch(e){if(spot)$('inspect').innerHTML='<p>Detail unavailable. Tap another point.</p><button id="done">Close</button>';if($('done'))$('done').onclick=dismissPoint}
}
function spatial(){
 view.lon=wrap(view.lon);view.lat=clamp(view.lat,-89,89)
 mapTouched=true;$('place').textContent='Custom view';flashDraw()
}
function zoom(k,x=vp.clientWidth/2,y=vp.clientHeight/2){
 const f=geographic(),a=f.lon(x),b=f.lat(y)
 view.span=clamp(view.span*k,2.5,360)
 let q=geographic();view.lon+=wrap(a-q.lon(x));view.lat+=b-q.lat(y);spatial()
}
$('in').onclick=()=>zoom(1/1.65);$('out').onclick=()=>zoom(1.65)
$('fit').onclick=()=>{dismissPoint();endStory(false);regionView('world')}
function expand(){
 const is=document.body.classList.toggle('expanded');$('restore').hidden=!is
 $('expand').title=is?'Restore timeline':'Expand map';$('expand').setAttribute('aria-label',$('expand').title);draw()
}
$('expand').onclick=$('restore').onclick=expand
map.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.0023,-.62,.62)),e.offsetX,e.offsetY)}
map.ondblclick=e=>{dismissPoint();zoom(.5,e.offsetX,e.offsetY)}
const pointers=new Map()
let dragged=false,downPos
function metrics(){
 const [p,b]=[...pointers.values()]
 if(!b)return {...p,d:1}
 return {x:(p.x+b.x)/2,y:(p.y+b.y)/2,d:Math.max(1,Math.hypot(p.x-b.x,p.y-b.y))}
}
const loc=e=>({x:e.clientX,y:e.clientY-map.getBoundingClientRect().top})
map.onpointerdown=e=>{
 if(e.button!==0)return
 map.setPointerCapture(e.pointerId);pointers.set(e.pointerId,loc(e))
 if(pointers.size===1){dragged=false;downPos=loc(e)}else dragged=true
}
map.onpointermove=e=>{
 let p=loc(e),f=geographic()
 $('coords').textContent=Math.abs(f.lat(p.y))<=90?coords(f.lon(p.x),f.lat(p.y)):''
 if(!pointers.has(e.pointerId))return
 if(Math.hypot(p.x-downPos.x,p.y-downPos.y)>4)dragged=true
 if(!dragged)return
 const old=metrics();pointers.set(e.pointerId,p);const next=metrics()
 if(pointers.size>1)zoom(old.d/next.d,old.x,old.y)
 view.lon+=(old.x-next.x)/f.sx;view.lat+=(next.y-old.y)/f.sy;spatial()
}
map.onpointerleave=()=>{$('coords').textContent=''}
map.onpointerup=e=>{
 if(!dragged&&pointers.size===1){
  const f=geographic(),p=loc(e),marker=opt.sites&&pickMarker(sitePins,p.x,p.y)
  if(marker){
   stop()
   location.href='submerged.html?place='+marker.id+(!opt.custom&&opt.age<=24000?'&age='+Math.round(opt.age):'')+'#reader'
  }else examine(f.lon(p.x),f.lat(p.y))
 }
 pointers.delete(e.pointerId)
}
map.onpointercancel=e=>pointers.delete(e.pointerId)
map.onkeydown=e=>{
 const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
 if(delta){view.lon+=delta[0]*view.span/9;view.lat+=delta[1]*view.span/14;spatial()}
 else if(e.key==='-'||e.key==='+')zoom(e.key==='-'?1.5:1/1.5)
 else if(e.key==='Enter')examine(view.lon,view.lat)
 else return
 e.preventDefault()
}
const menus={
 regions:()=>'<h3>Explore a region</h3><input type="search" id="find" placeholder="Find a region" aria-label="Filter regions"><a class="row guideLink" href="submerged.html" data-aliases="submerged underwater archaeology Yonaguni Dwarka China Japan Kalambo Shigir wood peat Urals Russia"><span>Submerged places</span><em>33 places</em></a><a class="row guideLink" href="indus.html" data-aliases="India Pakistan South Asia Harappa"><span>Indus Valley</span><em>Sites &amp; rivers</em></a><a class="row guideLink" href="anatolia.html" data-aliases="Turkey Türkiye Gobekli Göbekli Tepe"><span>Anatolia · Türkiye</span><em>Early sites</em></a><a class="row guideLink" href="east-asia.html"><span>Sea of Japan · East Sea</span><em>Lake model</em></a><a class="row guideLink" href="lakes.html#aral"><span>Aral Sea</span><em>1960–2018</em></a><a class="row guideLink" href="lakes.html#north"><span>North Aral Sea</span><em>Kok-Aral Dam</em></a><a class="row guideLink" href="lakes.html#south"><span>South Aral Sea</span><em>Eastern retreat</em></a><a class="row guideLink" href="lakes.html#bay"><span>Caspian bay history</span><em>1978–1993</em></a><a class="row guideLink" href="lakes.html#natural"><span>Natural divide</span><em>Two lakes</em></a>'+Object.entries(regions).map(([id,r])=>row('place',id,r[0],id==='sunda'?'8 stages':['china','south','gujarat','indus','bengal'].includes(id)?'Rivers':id==='hanish'?'Sill':'',!mapTouched&&region===id)).join('')+'<p id="none" hidden>No preset here. Pan and zoom the map to explore any other shore.</p>',
 eventsList:()=>'<h3>Flood events</h3><p>Explore a shelf or replay a crossing. Compare published dates with modeled crossings.</p><a class="row guideLink" href="gateways.html"><span>Black Sea</span><em>Flood hypotheses</em></a><a class="row guideLink" href="gateways.html?scenario=gulf"><span>Strait of Hormuz</span><em>Test a barrier</em></a><a class="row guideLink" href="east-asia.html"><span>Sea of Japan · East Sea</span><em>Lake model</em></a><a class="row guideLink" href="lakes.html#aral"><span>Aral Sea</span><em>1960–2018</em></a><a class="row guideLink" href="lakes.html#north"><span>North Aral Sea</span><em>Kok-Aral Dam</em></a><a class="row guideLink" href="lakes.html#south"><span>South Aral Sea</span><em>Eastern retreat</em></a><a class="row guideLink" href="lakes.html#bay"><span>Caspian bay history</span><em>1978–1993</em></a><a class="row guideLink" href="lakes.html#natural"><span>Natural divide</span><em>Two lakes</em></a><a class="row guideLink" href="rose.html"><span>Gulf Oasis</span><em>Rivers &amp; settlement</em></a>'+row('story','sunda','Sundaland','8 stages')+row('story','china','East China & Yellow seas','River routes')+row('story','hanish','Red Sea passage','−137 m')+'<hr>'+Object.entries(events).map(([k,v])=>row('story',k,v.name,val(v.h)+' m')).join(''),
 layerList:()=>'<h3>Map layers</h3>'+Object.entries({shelf:'Highlight exposed land',coast:'Modern coastline',rivers:'Possible river routes',sites:'Submerged places · all dates',motion:'Tectonic plate motion',boundaries:'Modern plate boundaries',terrain:'Shaded relief',labels:'Place names',grid:'Latitude and longitude'}).map(([id,l])=>'<label>'+l+'<input type="checkbox" data-layer="'+id+'" '+(opt[id]?'checked':'')+'></label>').join('')+'<a class="row guideLink" href="submerged.html"><span>Read the site notes</span><em>33 places</em></a><p>Tap a colored marker to open its study. Locations span all periods. Map exports omit the study pins. River routes cover selected parts of South Asia, Sundaland and the East China and Yellow seas. Tap the map for local details.</p><hr><a href="index.html" class="link">Introduction</a><button class="link" data-act="about">Data & methods</button>',
 ranges:()=>'<h3>Timeline span</h3><p>Equal distances always represent equal time. Dates run toward the present.</p>'+presets.map(([a,b,name],i)=>row('range',i,i===0?'All three cycles':name,short(a)+' – '+short(b),stage===presets[i])).join('')+row('range','near','Zoom around this date','5k years'),
 speeds:()=>'<h3>Playback</h3>'+row('direction','forward','Toward the present','',!backward)+row('direction','back','Toward the past','',backward)+'<hr>'+[.1,.25,.5,1,2,4].map(v=>row('speed',v,v+'×',v===1?'Normal':'',speed===v)).join(''),
 ages:()=>'<h3>Jump to a date</h3><p>Years before present (BP)</p><form id="dateForm"><input id="ageInput" aria-label="Years before present" type="number" min="0" max="330000" required value="'+Math.round(opt.age)+'"><button class="gold">Go</button></form><hr>'+[[0,'Present'],[8500,'Early Holocene'],[dryas.jump,'Younger Dryas'],[14500,'Meltwater pulse 1A'],[21000,'Last Glacial Maximum'],[125000,'Last interglacial'],[136000,'Glacial low · MIS 6'],[270000,'Glacial low · MIS 8'],[330000,'Start of timeline']].map(([y,l])=>row(y===14500?'pulse':y===dryas.jump?'dryas':'date',y,l,fmt(y)+' BP')).join(''),
 levels:()=>{
   const found=matches(opt.level)
   return '<h3>Sea level</h3>'+row('rise',opt.modern?Math.min(3,opt.level):1,'Modern sea rise','0 to +3 m')+'<p>Relative to present. Enter a value between −170 m and +30 m.</p><form id="levelForm"><input aria-label="Sea level value" type="number" id="num" required step="any" value="'+Number(opt.level.toFixed(4))+'"><select aria-label="Unit" id="unit"><option>m</option><option>ft</option></select><button class="gold">Set</button></form>'+row('level',-152.4,'Try −500 ft','Hypothetical')+'<hr>'+(found.length?'<p>'+found.length+' matching '+(found.length===1?'date or interval':'dates or intervals')+' on the curve. Select a date to switch intervals.</p>'+found.map(([a,b])=>row('date',a,a===b?date(a):fmt(a)+'–'+fmt(b)+' BP',val(opt.level,1)+' m',!opt.custom&&opt.age>=a-.01&&opt.age<=b+.01)).join(''):'<p>No matching date. This scenario uses present plate positions.</p>'+row('date',21000,'Return to dated map','21k BP'))
 }
}
function row(act,v,label,meta='',sel=false){return '<button class="row '+(sel?'selected':'')+'" data-act="'+act+'" data-key="'+v+'"><span>'+label+'</span><em>'+meta+'</em></button>'}
function closePop(){
 if(anchor)anchor.setAttribute('aria-expanded','false')
 pop.hidden=true;anchor=null
}
function showMenu(button){
 if(button===anchor){closePop();return}
 closePop();anchor=button
 const menu=button.dataset.menu
 if(!['speeds','layerList'].includes(menu))stop()
 button.setAttribute('aria-expanded','true')
 pop.innerHTML=menus[menu]();pop.hidden=false;pop.scrollTop=0
 if(menu==='eventsList'&&region==='gulf'&&!opt.custom){
  const year=Math.round(opt.age)
  pop.querySelector('a[href="rose.html"]').href='rose.html?age='+clamp(year,6000,74000)
  pop.querySelector('a[href="gateways.html?scenario=gulf"]').href+='&age='+clamp(year,6500,15000)
 }
 const r=button.getBoundingClientRect(),bottom=!!button.closest('#deck')
 pop.style.width=menu==='speeds'?'220px':''
 pop.style.maxHeight=Math.max(165,(bottom?r.top:innerHeight-r.bottom)-18)+'px'
 pop.style.left=clamp(r.left-(bottom?40:5),10,innerWidth-pop.offsetWidth-10)+'px'
 pop.style.top=(bottom?Math.max(8,r.top-pop.offsetHeight-10):r.bottom+10)+'px'
 if($('find'))$('find').oninput=()=>{
  let n=0
  pop.querySelectorAll('.row').forEach(b=>{b.hidden=!(b.textContent+' '+(b.dataset.aliases??(b.getAttribute('href')==='east-asia.html'?' Japan Korea lake East Asia':b.classList.contains('guideLink')?' lake':''))).toLowerCase().includes($('find').value.toLowerCase().trim());if(!b.hidden)n++})
  $('none').hidden=!!n
 }
 if($('dateForm'))$('dateForm').onsubmit=e=>{e.preventDefault();select('date',$('ageInput').value)}
 if($('levelForm')){
  $('unit').onchange=()=>{$('num').value=Number(($('unit').value==='m'?Number($('num').value)*.3048:Number($('num').value)/.3048).toFixed(3))}
  $('levelForm').onsubmit=e=>{
   e.preventDefault();const h=Number($('num').value)*($('unit').value==='ft'?.3048:1)
   if(h< -170||h>30){notice('Use a level between −170 m and +30 m.');return}
   select('level',h)
  }
 }
}
function select(act,v){
 closePop()
 if(act==='place')chooseRegion(v)
 if(act==='story')journey(v)
 if(act==='about')about()
 if(act==='pulse')focusPulse(pulsesFor('world').find(p=>p.id==='1a'))
 if(act==='dryas')focusDryas()
 if(act==='date'){stop();setTime(+v)}
 if(act==='rise')openRise(+v)
 if(act==='level'){setLevel(+v);if(opt.custom)levelNotice()}
 if(act==='direction'){replayTo=null;backward=v==='back';if(!playing)stop();else if(backward?opt.age>=stage[0]:opt.age<=stage[1])setTime(stage[backward?1:0]);notice(backward?'Playing toward older dates':'Playing toward the present')}
 if(act==='speed'){speed=+v;$('speed').querySelector('span').textContent=v+'×'}
 if(act==='range'){
  endStory(false)
  const b=clamp(Math.round(opt.age/100)*100-2500,0,325000)
  range(v==='near'?[b+5000,b,'5k years']:presets[+v])
  setTime(clamp(opt.age,stage[1],stage[0]))
 }
}
document.querySelectorAll('[data-menu]').forEach(b=>b.onclick=()=>{if(ready)showMenu(b)})
pop.onclick=e=>{const b=e.target.closest('[data-act]');if(b)select(b.dataset.act,b.dataset.key)}
pop.onchange=e=>{const layer=e.target.dataset.layer;if(layer){opt[layer]=e.target.checked;if(layer==='sites'&&opt.sites)loadSites();if(layer==='rivers'&&opt.rivers&&view.span>130)notice('Choose the Indus delta, Sundaland or East China Sea to see river routes.');draw()}}
document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!anchor.contains(e.target))closePop()})
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return
 if(e.key==='Escape'){
  if(anchor)closePop();else if(spot)dismissPoint();else if(story)endStory();else if(document.body.classList.contains('expanded'))expand()
 }
 if(!riseFocus&&e.key===' '&&!e.target.closest('button,a,input,select')&&ready){e.preventDefault();play()}
})
function about(){
 stop();closePop();$('dialogBody').innerHTML=closeButton+sources;dlg.setAttribute('aria-label','How Tide Atlas works')
 dlg.querySelector('.close').onclick=()=>dlg.close();dlg.showModal();dlg.scrollTop=0
}
$('about').onclick=about
$('export').onclick=()=>{if(ready){stop();openExport(dlg,$('dialogBody'),view,{...opt,age:opt.custom?0:opt.age},notice)}}
dlg.onclick=e=>{if(e.target===dlg)dlg.close()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
new ResizeObserver(()=>{closePop();if(!mapTouched)regionView(region);else draw()}).observe(vp)
try{
 const [,rec]=await Promise.all([init(draw,notice),json('record.json')]);startSeries(rec);ready=true
 const params=new URLSearchParams(location.search),id=params.get('event'),place=params.get('region')
 const hasRise=params.has('rise')&&params.get('rise').trim()&&+params.get('rise')>=-170&&+params.get('rise')<=30
 const focused=hasRise&&params.get('panel')!=='timeline'
 if(focused)regionView(Object.hasOwn(regions,place)?place:'world')
 else if(Object.hasOwn(events,id)||['sunda','china','hanish'].includes(id))journey(id)
 else chooseRegion(Object.hasOwn(regions,place)?place:'world')
 const initialPulse=pulsesFor('world').find(p=>p.id===params.get('pulse'))
 if(initialPulse||params.get('pulse')==='all')focusPulse(initialPulse||null)
 if(params.has('age')&&Number.isFinite(+params.get('age'))){
  const requested=+params.get('age')
  if(inDryas(requested)&&!story&&!params.has('pulse'))focusDryas(requested)
  else setTime(requested)
 }
 if(focused)openRise(+params.get('rise'))
 else if(hasRise)setLevel(+params.get('rise'))
 if(params.get('sites')==='1'){opt.sites=true;loadSites()}
 if(params.has('info'))about()
 $('loading').hidden=true;draw();document.fonts.ready.then(draw)
}catch(e){console.error(e);$('loading').innerHTML='The atlas couldn’t load. <button class="shade" onclick="location.reload()">Retry</button>'}
