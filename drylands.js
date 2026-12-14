import {placePhoto} from './site-photos.js?gulf=3'
import {init,json,frame,paint,focus,rad,clamp} from './terrain.js?atlas=3'
import {sea,startSeries,fmt,val} from './time.js?pulses=1'
import {openExport} from './print.js?dry=4'
import {arabia,clusters} from './regions.js?v=1'
import {keyEntries} from './rose-compare.js?paper=3'
import {placeNotes} from './rose-notes.js'
import {addArrows} from './place-pages.js'
import {gulfWater} from './gulf-water.js'
import {contains} from './rose-landscapes.js'
import {inDryas,dryasBand} from './younger-dryas.js'

const $=id=>document.getElementById(id)
const key=document.body.dataset.map,arab=key==='arabia',canvas=$('surface'),vp=$('viewport')
const q=new URLSearchParams(location.search)
const whole=arab?[47.3,24.9,30.3,26.6]:[8.9,23.5,59.5,30]
let age=q.has('age')&&Number.isFinite(+q.get('age'))?clamp(Math.round(+q.get('age')),0,21000):arab?18000:9000
let view,auto=true,playing=false,animation,ready=false,moving=false,task,finish,timer,points=[],hits=[],markerMode=q.get('mode')==='places',names=true
let shore=arab&&q.get('mode')==='shore',communities,coastGuide,timeData
let watching=false,pausedStory=false
if(shore&&!q.has('age'))age=7250
let updatePicker,selected,network,basins,fans,gulf,levelChoice={},extra
const index=keyEntries.map(({number,name,reference,country})=>{
 const [ids,x,y,area]=clusters.find(g=>g[0].includes(number))
 return ['ref'+number,number+' · '+name,x,y,5.2,...placeNotes[number],{area,country,reference,ids,number}]
})
function notify(s){$('toast').hidden=false;$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,4800)}
function refresh(){if(ready&&!task)task=requestAnimationFrame(draw)}
function quick(){moving=true;clearTimeout(finish);finish=setTimeout(()=>{moving=false;refresh()},150);refresh()}
function fit(){
 const [lon,lat,w,h]=shore?[50.9,27.53,11.95,8.95]:whole
 view={lon,lat,span:Math.max(w,h*vp.clientWidth/Math.max(1,vp.clientHeight)/Math.cos(lat*rad))}
 auto=true;refresh()
}
function closeup(p){
 stop();view={lon:p[2],lat:p[3],span:p[4]};auto=false;refresh()
 vp.scrollIntoView({block:'nearest'})
}
function scale(k){auto=false;view.span=clamp(view.span*k,.83,arab?63:94);quick()}
function path(shape,f,close){
 const line=new Path2D()
 for(const ring of shape){
  for(let i=0;i<ring.length;i++){
   const [x,y]=ring[i]
   if(!i)line.moveTo(f.x(x),f.y(y));else line.lineTo(f.x(x),f.y(y))
  }
  if(close)line.closePath()
 }
 return line
}
function patch(c,f,rings,fill,edge,dots=false){
 const p=path(rings,f,true)
 c.fillStyle=fill;c.fill(p,'evenodd')
 c.lineWidth=1;c.strokeStyle=edge;c.stroke(p)
 if(!dots)return
 c.save();c.clip(p,'evenodd')
 const step=Math.min(12,Math.max(6,.23*f.sx))
 c.beginPath()
 for(let i=0,y=f.y(27)%(2*step)-step;y<f.h;i++,y+=step)
  for(let x=f.x(50)%step+(i%2)*step/2-step;x<f.w;x+=step)c.rect(x,y,1.8,1.1)
 c.fillStyle=edge;c.fill();c.restore()
}
function ink(c,f,data,color,w,halo){
 if(!data)return
 const p=path(data,f,false)
 if(halo){c.strokeStyle=halo;c.lineWidth=w+1.4;c.stroke(p)}
 c.lineWidth=w;c.strokeStyle=color;c.stroke(p)
}
function layers(c,f,o){
 const s=o.landscape,g=o.gray
 c.save();c.beginPath();c.rect(0,0,f.w,f.h);c.clip()
 c.lineCap=c.lineJoin='round'
 if(s.fan)for(const rings of Object.values(fans))patch(c,f,rings,g?'#eeeeeeaf':'#ffb673ab',g?'#333':'#933f21',true)
 if(s.low)for(const [id,b] of Object.entries(basins)){
  if(id==='athelah')continue
  b.levels.forEach((l,i)=>patch(c,f,l.rings,g?'#626262ac':id==='samim'&&!i?'#39877aa5':'#105f58e0',g?'#222':'#073f42'))
 }
 if(s.flow){
  const w=clamp(f.sx/25,.81,1.75)
  ink(c,f,network.minor,g?'#444':'#11597fcc',w*.79)
  ink(c,f,network.major,g?'#202020':'#05517e',w*1.19,'#d2f4ff96')
 }
 if(s.modern)ink(c,f,network.modern,g?'#eee':'#c8f5ff',1.45,g?'#222':'#07679c')
 if(arab)gulfWater(c,f,gulf,{...o,water:{rivers:s.flow,marsh:false,lakes:s.wet,drop:0}})
 if(s.wet)for(const [id,n] of Object.entries(s.levels)){
  if(n<0)continue
  patch(c,f,basins[id].levels[n].rings,g?'#383838':'#149fc2e8',g?'#fff':'#a3fbff')
 }
 if(s.shore){
  if(s.moves)coastGuide.drawHypothesis(c,f,g)
  s.boxes=coastGuide.shoreMarks(c,f,s,g)
 }else if(s.names)s.boxes=labels(c,f,s,g)
 // Local east-west map scale at the centre latitude.
 const kmPx=111.195*Math.cos(f.lat(f.h/2)*rad)/f.sx
 const target=Math.min(115,f.w*.22)*kmPx
 const size=10**Math.floor(Math.log10(target))
 const length=[5,2,1].find(n=>n*size<=target)*size
 const bar=length/kmPx
 c.fillStyle=g?'#303030':'#061a27dc'
 c.beginPath();c.roundRect(9,f.h-37,bar+20,29,5);c.fill()
 c.font='500 11px DM, sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.fillStyle='white';c.fillText(length+' km',19+bar/2,f.h-27)
 c.strokeStyle='white';c.lineWidth=1.5;c.beginPath();c.moveTo(19,f.h-18);c.lineTo(19,f.h-14);c.lineTo(19+bar,f.h-14);c.lineTo(19+bar,f.h-18);c.stroke()
 c.restore()
}
function labels(c,f,s,g){
 const boxes=[]
 const fs=clamp(f.w/69,11,16)
 c.textBaseline='middle';c.textAlign='center';c.font='600 '+fs+'px DM, sans-serif'
 const numbered=arab&&s.mode
 let labels=numbered?clusters.map(([ids,x,y])=>{
  const first=ids.includes(+s.current.slice(3))?+s.current.slice(3):ids[0]
  const title=ids.includes(+s.current.slice(3))?String(first):ids.length===1?String(ids[0]):ids[1]===ids[0]+1?ids[0]+'–'+ids.at(-1):ids.join(',')
  return ['ref'+first,title,x,y]
 }):s.points.slice()
 labels.sort((a,b)=>Number(b[0]===s.current)-Number(a[0]===s.current))
 for(const [id,name,lon,lat] of labels){
  const x=f.x(lon),y=f.y(lat)
  if(x<0||y<0||x>f.w||y>f.h)continue
  const active=id===s.current
  const span=s.mode&&!arab?s.points.find(p=>p[0]===id)?.[9]:null
  const relevant=span?.some(([a,b])=>a>=s.date&&s.date>=b)
  const w=c.measureText(name).width/2+5,h=fs/2+4
  let label
  // At phone width, leave secondary locations as dots until zoomed.
  const dotsOnly=f.w<510&&f.span>26&&!numbered&&!s.mode&&!active&&
    ['sahba','matti','najran','huqf','hajar','yoa','howar','niger'].includes(id)
  const candidates=dotsOnly?[]:numbered?[[0,0],[0,24],[0,-24],[30,0],[-30,0]]:[[0,-20],[0,20],[w+9,0],[-w-9,0],[w*.7,25],[-w*.7,-25],[w*.7,-25],[-w*.7,25],[0,-42],[0,42]]
  for(const [dx,dy] of candidates){
   const u=clamp(x+dx,w+2,f.w-w-2),v=clamp(y+dy,h+2,f.h-h-2)
   if(v<135&&u+w>f.w-50)continue
   if(boxes.some(([a,b,half])=>Math.abs(a-u)<half+w+3&&Math.abs(b-v)<2*h+3))continue
   if(!numbered&&!active&&labels.some(t=>t[0]!==id&&Math.abs(f.x(t[2])-u)<w+4&&Math.abs(f.y(t[3])-v)<h+5))continue
   label=[u,v,w,id,x,y];break
  }
  if(label){
   boxes.push(label)
   const [u,v]=label
   if(Math.hypot(x-u,y-v)>4){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
    c.strokeStyle='#102535';c.lineWidth=2.8;c.stroke();c.strokeStyle='#fff9df';c.lineWidth=.95;c.stroke()
   }
   c.fillStyle=relevant&&!g?'#ffac60':active&&!g&&!span?'#ffdb91':span?'#243441ca':'#081f2ee6'
   c.beginPath();c.roundRect(u-w,v-h,w*2,h*2,5);c.fill()
   if(span&&active){c.strokeStyle='#ffdf95';c.lineWidth=2;c.stroke()}
   c.fillStyle=(relevant||active&&!span)&&!g?'#132434':'white';c.fillText(name,u,v)
  }else boxes.push([x,y,4,id,x,y])
  if(!numbered||!label||Math.abs(label[1]-y)>14||Math.abs(label[0]-x)>20){
   c.fillStyle=g?'white':span?relevant?'#ff9c41':'#b1c5ce':active?'#ffcb62':s.mode?'#ffb576':'#a2ffeb'
   c.strokeStyle='#102536';c.lineWidth=1.6;c.beginPath();c.arc(x,y,active?4.5:3.2,0,Math.PI*2);c.fill();c.stroke()
  }
 }
 return boxes
}
const on=id=>!!$(id)?.checked
function options(){
 const levels=arab?{athelah:levelChoice.athelah??-1}:extra.levels(age,levelChoice)
 const landscape={key,shore,moves:shore&&on('retreat')&&age>5900&&age<=11000,levels,date:age,heights:Object.fromEntries(Object.entries(basins).map(([k,b])=>[k,b.levels.map(l=>l.height)])),fan:on('fan'),low:on('low'),flow:on('flow'),modern:on('modern'),wet:on('wet'),names,mode:markerMode,current:selected[0],points}
 if(shore){
  landscape.timeline=coastGuide.evidenceAt(points,timeData,age,{earlier:on('earlierMarks'),pottery:on('pottery'),undated:on('undated')})
  landscape.points=landscape.timeline.visible
 }
 return {age,level:sea(age),coast:on('coast'),terrain:true,motion:false,shelf:true,labels:false,grid:false,landscape,annotate:layers}
}
function arabTime(t){
 if(t>=15000)return ['At the glacial low','The Gulf plain is exposed. Desert channels preserve clues from other, wetter intervals.']
 if(inDryas(t))return ['The Younger Dryas','Follow the rising sea across the Gulf plain. The blue stripe marks the North Atlantic cold interval. Dating a stream or lake in Arabia takes local evidence.']
 if(t>=9000)return ['A rising Gulf','As the ocean entered the Gulf, inland basins still depended on rain, runoff and evaporation.']
 if(t>=5000)return ['Wetter intervals','Freshwater deposits in Arabia record renewed runoff in the early and middle Holocene.']
 return ['A changing desert','Many wadis flow intermittently today. Gravel fans and lake sediments can outlast the water that formed them.']
}
function draw(){
 task=0
 if(!vp.clientWidth||!vp.clientHeight)return
 const f=frame(view,vp.clientWidth,vp.clientHeight),o=options()
 paint(canvas,f,o,playing||moving?Math.min(1,800/f.w):Math.min(2,Math.max(devicePixelRatio,1.5),Math.sqrt(3000000/f.w/f.h)))
 focus(f);hits=o.landscape.boxes||[]
 $('stamp').textContent=age?fmt(age)+' BP':'Today'
 if(!playing)$('animate').textContent=age?'Play':'Replay'
 if(arab){
  $('atlasLink').href='atlas.html?region=gulf&pulse=all&age='+age
  $('gulfMap').href='rose.html?age='+Math.max(6000,age)
  $('gulfMap').textContent=age<6000?'Gulf detail at 6,000 BP':'Gulf detail'
  if($('gulfDetail'))$('gulfDetail').href=$('gulfMap').href
 }
 $('heightSea').textContent='Sea '+val(o.level,1)+' m'
 $('dateSlide').value=21000-age
 const cold=inDryas(age)
 $('dateSlide').setAttribute('aria-valuetext',age?age+' years before 1950'+(cold?', Younger Dryas':''):'Present')
 $('dryasRange').classList.toggle('within',cold)
 document.querySelectorAll('[data-age]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.age===age))
 if(shore){
  for(const btn of document.querySelectorAll('[data-shore]'))btn.setAttribute('aria-pressed',+btn.dataset.shore===age)
  $('shoreSea').textContent=$('heightSea').textContent
  coastGuide.updateEvidence(o.landscape.timeline,age,selected[0],watching,pausedStory)
 }
 const [title,note]=shore?coastGuide.shoreStory(age):arab?arabTime(age):extra.phase(age)
 if($('epoch').dataset.phase!==title){
  $('epoch').dataset.phase=title;$('epoch').innerHTML='<div class="cap">'+title+'</div><p>'+note+'</p>'
 }
 if(!arab)extra.update(age,selected,o.landscape)
 if(!playing&&!moving){
  if($('otherMap'))$('otherMap').href=(arab?'sahara.html':'arabia.html')+'?age='+age
  $('indusMap').href='indus.html?age='+age+'#explore'
  $('anatoliaMap').href='anatolia.html?age='+age+'#explore'
  if($('compareCities'))$('compareCities').href=age<=15000?'settlement.html?age='+age:'settlement.html'
  const u=new URLSearchParams({age,place:selected[0]})
  if(markerMode)u.set('mode','places')
  if(shore){
   u.set('mode','shore')
   if(!on('retreat'))u.set('moves','off')
   if(!on('earlierMarks'))u.set('earlier','off')
   if(!on('pottery'))u.set('pottery','off')
   if(on('undated'))u.set('undated','on')
  }
  if(!auto){u.set('x',view.lon.toFixed(4));u.set('y',view.lat.toFixed(4));u.set('span',view.span.toFixed(4))}
  for(const [k,n] of Object.entries(levelChoice))u.set(k,n)
  if(!on('wet'))u.set('water','off')
  const url='?'+u+location.hash
  if(url!==location.search+location.hash)history.replaceState(null,'',url)
 }
}
function display(p){
 selected=p;$('pick').value=p[0];updatePicker()
 $('toNotes').textContent=p[1]+' · Read notes ↓'
 const box=$('detail')
 box.replaceChildren()
 const line=(tag,txt,cls='')=>{
  const el=document.createElement(tag)
  el.textContent=txt;el.className=cls;box.append(el);return el
 }
 line('h3',p[1])
 if(arab&&markerMode)line('div','Approximate area · '+p[9].area+', '+p[9].country,'siteRegion')
 line('small',p[5])
 if(shore)coastGuide.placeDates(box,timeData[p[0]],t=>{
  if(t===undefined){stop();$('undated').checked=true}
  else{
   if(timeData[p[0]].quality==='pottery')$('pottery').checked=true
   go(t)
  }
  revealSite(p)
  vp.scrollIntoView({block:'nearest'})
 })
 placePhoto(box,shore?p[10]:arab&&markerMode?'rose'+p[9].number:p[0])
 line('p',p[6])
 const link=line('a',p[7]+' →')
 if(arab&&p[0]==='gulf')link.id='gulfDetail'
 link.href=p[8]
 if(!p[8].startsWith('#')){link.target='_blank';link.rel='noopener'}
 if(arab&&markerMode){
  line('p','Rose’s reference · '+p[9].reference,'studyRef')
  line('div','The map date sets the shoreline. The finds may be from a different period.','siteRegion')
 }
 if(shore){
  if(p[0]==='sayh')line('p','Survey areas A, B, C, D and F share this marker. At B, a painted sherd retained small barnacles. At F, pieces of plaster preserved the pattern of reeds.','cluster')
  if(p[0]==='khor'){
   line('p','Al Khor brings together five excavated localities in Carter’s table, FB, FPP, D, F and M.','cluster')
   line('a','Carter · Table 2 ↗').href='https://doi.org/10.1111/aae.12145'
  }
  if(p[0]==='h3')line('a',' · See Marta Momot’s Gulf map ↗').href='https://www.cambridge.org/core/journals/antiquity/article/first-pottery-in-the-arabian-gulf-origins-production-and-distribution/23200BD927E7368C4536881A32203BF6#fig01'
  if(p[0]==='g64')line('p','On the later frieze, a cow feeds a household without being slaughtered. Compare this glimpse of dairy work with the milk proteins and cheese preserved far to the east.','cluster')
  if(p[0]==='g64')line('a','Follow the dairy story →').href='mongolia.html?story=3#storyBox'
  coastGuide.dateSources(box,timeData[p[0]])
  line('p',coastGuide.categories[p[9]]+' · Approximate location.','siteRegion')
 }
 if(!arab)extra.show(p)
 refresh()
}
function revealSite(p){
 const f=frame(view,vp.clientWidth,vp.clientHeight),x=f.x(p[2]),y=f.y(p[3])
 if(x<14||y<14||x>f.w-14||y>f.h-14){auto=false;view.lon=p[2];view.lat=p[3]}
 refresh()
}
function group(mode,id){
 if(shore)stop()
 shore=arab&&mode==='shore'
 markerMode=mode===true
 if(arab){
  $('coastal').setAttribute('aria-pressed',shore)
  $('shorePanel').hidden=$('shoreOptions').hidden=!shore;$('arabNotice').hidden=shore
 }
 points=shore?communities:arab?(mode?index:arabia):(mode?extra.people:extra.features)
 $('geo').setAttribute('aria-pressed',!mode);$('places').setAttribute('aria-pressed',markerMode)
 $('placeLabel').textContent=shore?'60 Gulf locations · 6 comparisons':mode?(arab?'Figure 2 · Regional index':'Archaeological evidence'):'Explore a feature'
 $('pick').replaceChildren(...points.map(p=>new Option(p[1],p[0])))
 if(shore){
  const groups=Object.fromEntries(Object.entries(coastGuide.categories).map(([key,label])=>{
   const opt=document.createElement('optgroup');opt.label=label;return [key,opt]
  }))
  for(const [i,opt] of Array.from($('pick').options).entries())groups[points[i][9]].append(opt)
  $('pick').replaceChildren(...Object.values(groups))
 }
 display(points.find(p=>p[0]===id)||points[0]);names=true;toggleName()
}
function toggleName(){
 $('names').textContent=names?'Hide names':'Show names';$('names').setAttribute('aria-pressed',names);refresh()
}
function localLake(){
 const b=basins.athelah
 const n=levelChoice.athelah??-1
 $('lakePanel').innerHTML='<div class="levels">'+[-1,0,1,2].map(i=>'<button data-test="'+i+'" aria-pressed="'+(n===i)+'">'+(i<0?'Off':b.levels[i].height+' m')+'</button>').join('')+'</div><output>'+(n<0?'Choose a level to fill the hollow':fmt(b.levels[n].km2)+' km² · '+b.levels[n].km3+' km³')+'</output><small>15″ GEBCO model · <a href="https://doi.org/10.1038/s43247-025-02224-1">Zaki et al. (2025)</a></small>'
 for(const btn of $('lakePanel').querySelectorAll('button'))btn.onclick=()=>{
  levelChoice.athelah=+btn.dataset.test;localLake()
  if(levelChoice.athelah>=0){$('wet').checked=true;group(false,'athelah');closeup(selected)}
  else refresh()
 }
}
function stop(resume=false){
 pausedStory=resume===true&&watching
 watching=playing=false
 cancelAnimationFrame(animation);refresh()
}
function go(t){stop();age=clamp(Math.round(t),0,21000);refresh()}
function bind(){
 const [startPct,widthPct]=dryasBand({left:0,right:100,past:+$('dateSlide').max,recent:0})
 const track=$('dateSlide').parentElement
 track.style.setProperty('--band-start',startPct+'%')
 track.style.setProperty('--band-width',widthPct+'%')
 updatePicker=addArrows($('pick'),$('reader'))
 $('pick').onchange=()=>{
  const p=points.find(row=>row[0]===$('pick').value)
  if(!p)return
  if(watching)stop(true)
  if(!names){names=true;toggleName()}
  if(!auto){view.lon=p[2];view.lat=p[3];if(arab&&markerMode)view.span=Math.max(4,view.span)}
  display(p)
 }
 if(arab){
  $('retreat').checked=q.get('moves')!=='off'
  $('earlierMarks').checked=q.get('earlier')!=='off'
  $('pottery').checked=q.get('pottery')!=='off'
  $('undated').checked=q.get('undated')==='on'
  for(const id of ['retreat','earlierMarks','pottery','undated'])$(id).onchange=refresh
  function frameStory(){
   const play=$('shorePlay')
   if(vp.getBoundingClientRect().bottom>innerHeight||play.getBoundingClientRect().top<0)play.scrollIntoView({block:'start'})
  }
  $('nextShore').onclick=()=>{
   const next=options().landscape.timeline.next
   if(!next)return
   const [t,id]=next,p=communities.find(row=>row[0]===id)
   go(t);display(p);revealSite(p);frameStory()
  }
  $('watchShore').onclick=()=>{
   if(watching)return stop(true)
   const resume=pausedStory
   stop()
   if(!resume){
    age=8500
    display(communities.find(p=>p[0]==='ghagha'))
    fit()
   }
   watching=true;play();frameStory()
  }
  $('coastal').onclick=()=>{stop();group('shore');fit()}
  for(const btn of document.querySelectorAll('[data-shore]'))btn.onclick=()=>{
   go(+btn.dataset.shore)
   display(communities.find(p=>p[0]===btn.dataset.locus))
   fit()
   refresh()
  }
 }
 $('geo').onclick=()=>{group(false);fit()}
 $('places').onclick=()=>{group(true);fit()}
 $('names').onclick=()=>{names=!names;toggleName()}
 $('zoomHere').onclick=()=>closeup(selected);$('showAll').onclick=()=>{fit();vp.scrollIntoView({block:'nearest'})}
 $('reset').onclick=fit;$('plus').onclick=()=>scale(.69);$('minus').onclick=()=>scale(1/.69)
 for(const b of document.querySelectorAll('[data-age]'))b.onclick=()=>go(+b.dataset.age)
 $('dateSlide').onpointerdown=()=>{if(playing)stop()}
 $('dateSlide').oninput=e=>{go(21000- +e.target.value);quick()}
 let last=0
 function tick(now){
  if(!playing)return
  if(now-last>55){
   const speed=watching ? .105 : shore&&age<=8500&&age>=5100 ? .18 : .59
   let target=Math.max(watching?5150:0,age-Math.round(Math.min(now-last,500)*speed))
   if(shore){
    // Always render an event at its own year, even on a slow device.
    const next=options().landscape.timeline.next
    if(next&&next[0]>=target){
     target=next[0]
     if(watching)display(communities.find(p=>p[0]===next[1]))
    }
   }
   age=target;last=now;refresh()
   if(!age||watching&&age===5150)return stop()
  }
  animation=requestAnimationFrame(tick)
 }
 function play(){
  last=performance.now();playing=true;$('animate').textContent='Pause';animation=requestAnimationFrame(tick);refresh()
 }
 $('animate').onclick=()=>{
  if(playing)return stop(true)
  if(age===0)age=21000
  pausedStory=false;play()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop(true)})
 document.querySelectorAll('.layers input').forEach(el=>el.onchange=refresh)
 $('save').onclick=()=>{stop();openExport($('modal'),$('dialogBody'),view,options(),notify)}
 let drag,start
 canvas.onpointerdown=e=>{start=drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!drag||start===drag&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<5)return
  const f=frame(view,vp.clientWidth,vp.clientHeight)
  view.lon=clamp(view.lon-(e.clientX-drag[0])/f.sx,arab?31:-20,arab?63:38)
  view.lat=clamp(view.lat+(e.clientY-drag[1])/f.sy,8,39)
  auto=false;drag=[e.clientX,e.clientY];quick()
 }
 canvas.onpointerup=e=>{
  if(start===drag&&start){
   const box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top
   const hit=hits.find(([a,b,w])=>Math.abs(a-x)<w+2&&Math.abs(y-b)<13)||hits.find(h=>Math.hypot(h[4]-x,h[5]-y)<10)
   let id=hit?.[3]
   if(arab&&markerMode&&id===selected[0]){
    const {ids,number}=selected[9]
    id='ref'+ids[(ids.indexOf(number)+1)%ids.length]
   }
   if(!id&&!markerMode&&!shore){
    const f=frame(view,vp.clientWidth,vp.clientHeight),lon=f.lon(x),lat=f.lat(y)
    const keys=options().landscape.levels
    id=Object.keys(basins).find(k=>{const level=k in keys?(on('wet')?keys[k]:-1):on('low')?0:-1;return level>=0&&contains(basins[k].levels[level].rings,lon,lat)})
    if(!id&&on('fan'))id=Object.keys(fans).find(k=>contains(fans[k],lon,lat))
   }
   if(id){const p=points.find(t=>t[0]===id);if(p){if(watching)stop(true);display(p)}}
  }
  drag=start=null
 }
 canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=start=null}
 new ResizeObserver(()=>auto?fit():refresh()).observe(vp)
}
try{
 const [,record,net,water,areas,trunk]=await Promise.all([init(refresh,notify),json('record.json'),json(key+'-network.json'),json(arab?'arabia-basins.json':'sahara-lakes.json'),arab?json('arabia-fans.json'):null,arab?json('gulf-river.json'):null])
 network=net;basins=water;fans=areas;gulf=trunk;startSeries(record)
 for(const [id,b] of Object.entries(basins))if(b.levels.length===3&&q.has(id)&&Number.isInteger(+q.get(id))&&+q.get(id)>=-1&&+q.get(id)<3)levelChoice[id]=+q.get(id)
 if(q.get('water')==='off')$('wet').checked=false
 if(arab){
  [communities,coastGuide,timeData]=await Promise.all([json('gulf-communities.json?dates=1'),import('./gulf-communities.js?dates=1'),json('gulf-dates.json')])
  localLake()
 }
 else extra=await (await import('./sahara.js?v=2')).setup({$,basins,levelChoice,refresh,go,closeup,group})
 bind();group(shore?'shore':markerMode,q.get('place'));fit()
 if(['x','y','span'].every(k=>q.has(k)&&Number.isFinite(+q.get(k)))){
  view={lon:clamp(+q.get('x'),arab?31:-20,arab?63:38),lat:clamp(+q.get('y'),8,39),span:clamp(+q.get('span'),.83,arab?63:94)};auto=false
 }else if(q.has('zoom')){view={lon:selected[2],lat:selected[3],span:selected[4]};auto=false}
 ready=true;draw()
 $('loading').hidden=true;$('save').disabled=$('animate').disabled=false
 document.fonts.ready.then(()=>{
  refresh()
  if(location.hash==='#explore'&&shore)$('explore').scrollIntoView({block:'start'})
  if(location.hash==='#reader'){
   const start=matchMedia('(min-width:961px)').matches?vp.parentElement:$('reader')
   start.scrollIntoView({block:'start'})
  }
 })
}catch(e){console.error(e);$('loading').textContent='Could not load the map. Reload to try again. The research notes are available below.'}
