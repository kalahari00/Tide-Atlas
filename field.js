import {placePhoto} from './site-photos.js'
import {init,json,paint,focus,frame,rad,clamp} from './terrain.js?atlas=3'
import {startSeries,sea,val} from './time.js?pulses=1'
import {openExport} from './print.js?fields=1'
import {addArrows} from './place-pages.js'
import {config,active,format,date,year,horizon,scaleAt,readStart,recordStyle,lakeView} from './field-model.js'
import {inDryas} from './younger-dryas.js'
import {annotate,cellAt} from './field-draw.js'
import {createChart} from './field-chart.js'
const $=id=>document.getElementById(id)
const key=document.body.dataset.map,indus=key==='indus',meta=config[key],other=indus?'anatolia':'indus'
const vp=$('viewport'),canvas=$('surface'),pick=$('pick'),q=new URLSearchParams(location.search)
const layers=['flow','modern','coast','only','lock']
let groups,net,basins,records,mode,age,selected,range,view,baseWindow,auto=true,names=true
let level=-1,basin,layer='none',record=null,chart=()=>{},refreshArrows,lastDraw,task,ready=false
let running=false,moving=false,settle,toast,pointer,clock
const touch=()=>matchMedia('(max-width:960px)').matches
const all=selector=>document.querySelectorAll(selector)
const press=(el,b)=>el.setAttribute('aria-pressed',String(b))
const say=s=>{$('toast').hidden=false;$('toast').textContent=s;clearTimeout(toast);toast=setTimeout(()=>$('toast').hidden=true,4000)}
function refresh(){if(ready&&!task)task=requestAnimationFrame(draw)}
function quick(){
 moving=true;clearTimeout(settle);settle=setTimeout(()=>{moving=false;refresh()},120);refresh()
}
function fit(w){
 const [lon,lat,width,h]=baseWindow=w
 view={lon,lat,span:Math.max(width,h*vp.clientWidth/Math.max(1,vp.clientHeight)/Math.cos(lat*rad))}
 auto=true;refresh()
}
function center(p){
 const local=lakeView(p.id)
 const span=local??[p.lon,p.lat,p.id==='delta'?6.7:indus?4.9:3.9,indus?3.1:2.25]
 fit(span);auto=false
}
function zoom(n){
 auto=false;view.span=clamp(view.span*n,.09,indus?77:53);quick()
}
function mapTop(){vp.parentElement.scrollIntoView({block:'start'})}
function scale(n){
 range=n
 if(indus)$('range').value=n
 $('dateSlide').max=n
 $('coldBand').hidden=n!==21000
 $('ticks').replaceChildren()
 const total=n===21000?3:4
 for(let j=total;j>=0;j--){
  const span=document.createElement('span')
  span.textContent=j===0?'0 BP':format(n*j/total)
  $('ticks').append(span)
 }
}
function setAge(t,adjust=true){
 stop()
 age=t
 if(adjust&&(age>range||scaleAt(age)<range))scale(scaleAt(age))
 refresh()
}
function saveState(){
 const u=new URLSearchParams({place:selected.id,age})
 if(!auto){u.set('x',view.lon.toFixed(4));u.set('y',view.lat.toFixed(4));u.set('span',view.span.toFixed(5))}
 else if(baseWindow===meta.view)u.set('all',1)
 if(layer!=='none')u.set('layer',layer)
 if(level>=0)u.set(basin,level)
 if(range!==scaleAt(age))u.set('range',range)
 for(const id of layers)if($(id).checked!==$(id).defaultChecked)u.set(id,+$(id).checked)
 if(!names)u.set('names',0)
 const url='?'+u+location.hash
 if(location.search+location.hash!==url)history.replaceState(null,'',url)
}
function options(){
 const locator=age>horizon
 const lake=level<0?null:basins[basin].levels[level]
 const field={key,title:meta.name,net,age,locator,mode,selected,points:groups[mode],only:$('only').checked,
  names,flow:$('flow').checked,modern:$('modern').checked,lake,basin:basins[basin].name,
  layer,record,catalog:record?records[record.kind]:null}
 return {age,level:locator?0:sea(age),coast:$('coast').checked,terrain:true,shelf:true,labels:false,
  motion:false,rivers:indus&&field.modern,field,annotate}
}
function draw(){
 task=null
 if(!vp.clientWidth||!vp.clientHeight)return
 const f=frame(view,vp.clientWidth,vp.clientHeight),o=options(),s=o.field
 const ratio=Math.min(2,Math.max(devicePixelRatio,1.5),Math.sqrt(3100000/(f.w*f.h)))
 paint(canvas,f,o,moving||running?Math.min(1,775/f.w):ratio);focus(f)
 lastDraw={f,s}
 $('dateSlide').value=range-age
 $('dateSlide').setAttribute('aria-valuetext',date(age)+' '+year(age))
 $('stamp').textContent=date(age);$('era').textContent=age?year(age):''
 $('heightSea').textContent=s.locator?'Modern locator':'Sea '+val(o.level,1)+' m'
 const tag=[s.locator?'Modern map · outside sea-level record':inDryas(age)?'Younger Dryas':'',s.record?'Overlay · '+s.record.title:'',s.lake?'Test · '+s.basin+' '+s.lake.height+' m':''].filter(Boolean)
 $('mapLabel').textContent=tag.join(' · ')
 press($('cold'),inDryas(age))
 for(const b of all('[data-stop]'))press(b,+b.dataset.age===age&&b.dataset.stop===selected.id)
 for(const b of all('[data-visit]'))press(b,+b.dataset.visit===age)
 if(!indus)press($('present'),age===0)
 const match=active(selected,age)
 $('when').textContent=(selected.age===null?'No date assigned to this marker.':match?'Within this study’s date range.':s.only?'Outside the study dates. Marker hidden.':'The map date is outside this study’s range.')+(s.locator?' Earlier than 330,000 BP, the map shows today’s coast for orientation.':'')
 $('goDate').hidden=selected.age===null
 $('goDate').textContent=selected.age===null?'':'View '+date(selected.age)
 $('goDate').disabled=age===selected.age
 $('compare').href='settlement.html?region='+key+(age<=15000?'&age='+age:'')+'#compare'
 $('compare').textContent=age<=15000?'Compare at '+date(age):'Compare early cities'
 $('world').href='atlas.html?region='+(indus?'south':'med')+(!s.locator?'&age='+age:'')
 $('other').href=other+'.html'+(age<=21000?'?age='+age:'')
 chart(age)
 if(!moving&&!running)saveState()
}
function explain(){
 const p=selected,box=$('detail')
 pick.value=p.id;refreshArrows()
 $('toNotes').textContent=p.name+' · Read notes ↓'
 box.replaceChildren()
 function line(tag,text,cls){
  const d=document.createElement(tag);d.textContent=text
  if(cls)d.className=cls
  box.append(d);return d
 }
 line('h3',p.name)
 line('div',p.area,'siteRegion')
 line('div',p.period,'period')
 placePhoto(box,p.id)
 line('strong',p.title,'title')
 line('p',p.note)
 for(const [label,url] of [[p.source,p.url],[p.more,p.moreUrl]])if(label&&url){
  const a=line('a',label+' →','source');a.href=url;a.target='_blank';a.rel='noopener'
 }
 if(basins[p.id]&&basin!==p.id){basin=p.id;level=-1;lakePanel()}
 refresh()
}
function group(n,place){
 mode=n
 const list=groups[n]
 selected=place||list.find(p=>active(p,age))||list[0]
 for(const b of all('[data-mode]'))press(b,+b.dataset.mode===mode)
 $('placeLabel').textContent=meta.tabs[n]+' · place notes'
 pick.replaceChildren(...list.map(p=>new Option(p.name,p.id)))
 explain()
}
function select(p,move=true){
 stop()
 selected=p
 if(!$('lock').checked&&p.age!==null)setAge(p.age)
 if($('only').checked&&!active(p,age))$('only').checked=false
 if(move){
  if(!auto){
   if(view.span<1||lakeView(p.id))center(p)
   else{view.lon=p.lon;view.lat=p.lat}
  }else if(lastDraw){
   const f=lastDraw.f
   if(f.x(p.lon)<4||f.x(p.lon)>f.w-4||f.y(p.lat)<4||f.y(p.lat)>f.h-4)fit(meta.windows[mode])
  }
 }
 if(!names){names=true;showNames()}
 explain()
}
function showNames(){
 $('names').textContent=names?'Hide names':'Show names'
 press($('names'),names);refresh()
}
function stop(){running=false;$('animate').textContent='Play';refresh()}
function tick(now){
 if(!running)return
 const d=now-clock
 if(d>58){
  age=Math.max(0,age-Math.round(Math.min(400,d)*range/44000))
  clock=now;refresh()
  if(!age)return stop()
 }
 requestAnimationFrame(tick)
}
function jump(id,t,scroll=false){
 setAge(t);showLayer('none',false);level=-1;lakePanel()
 $('only').checked=false;names=true;showNames()
 const n=groups.findIndex(g=>g.some(p=>p.id===id))
 const p=groups[n].find(p=>p.id===id)
 group(n,p)
 fit(meta.windows[n])
 if(scroll)mapTop()
}
function showLayer(id,change=true){
 record=recordStyle(key,id)
 layer=record?id:'none'
 for(const b of all('[data-layer]'))press(b,b.dataset.layer===layer)
 $('cell').textContent='';$('layerLegend').replaceChildren()
 const note=$('dataNote')
 if(!record){
  note.textContent=indus?'Compare two reconstructions of hunting, gathering and farming across South Asia.':'Explore 483 Bronze Age sites or the geographical spread of 2,902 radiocarbon records.'
  if(change)fit(meta.windows[mode])
  return
 }
 const swatch=(color,text)=>{
  const label=document.createElement('span'),icon=document.createElement('i')
  icon.style.background=color;label.append(icon,text);$('layerLegend').append(label)
 }
 const data=records[record.kind]
 if(indus){
  swatch('#eabb72','Occasional use');swatch('#329d7e','Foraging & fishing')
  if(id==='6000')swatch('#c82757','Farming')
  note.textContent='Fixed land-use model for '+date(+id)+' ± 250 years, even if you change the ocean date. Most cells have limited evidence. Tap a color for the underlying grid count.'
  if(change)setAge(+id)
 }else if(id==='dates'){
  swatch('#356bc4','Records per ½° cell')
  note.textContent='2,902 records from 144 site IDs in Türkiye. Darker cells have more records. This layer covers all periods, including flagged dates. Tap a cell for details.'
 }else{
  swatch('#b24f78','Sites per ¼° cell')
  note.textContent=format(data[id])+' sites in the western Anatolia catalogue. Darker cells contain more sites. The two phases overlap at 332 locations. Counts stay fixed as the ocean date changes. Tap a cell for details.'
 }
 if(change){
  stop()
  if(!indus&&id!=='dates'){
   if(!$('lock').checked&&(age<3150||age>3950))setAge(3200)
   if(mode!==1||selected.lon>35)group(1,groups[1].find(p=>p.id==='hattusa'))
  }
  fit(record.window)
 }
 refresh()
}
function lakePanel(){
 const b=basins[basin],panel=$('lakePanel')
 $('basin').value=basin;panel.replaceChildren()
 for(let n=-1;n<3;n++){
  const button=document.createElement('button')
  press(button,n===level)
  button.textContent=n<0?'Off':b.levels[n].height+' m'
  button.onclick=()=>{
   stop();level=n
   if(n>=0){
    showLayer('none',false);$('only').checked=false
    group(2,groups[2].find(p=>p.id===basin))
    fit(lakeView(basin));auto=false
    mapTop()
   }
   lakePanel();refresh()
  }
  panel.append(button)
 }
 $('lakeResult').textContent=level<0?'Choose a height to see the lake footprint.':format(b.levels[level].km2)+' km² · terrain test'
}
function mapTap(x,y){
 if(!lastDraw)return
 const {s,f}=lastDraw
 const hit=s.hits.boxes.find(b=>Math.abs(b.x-x)<b.w+1&&Math.abs(b.y-y)<b.h+3)||s.hits.dots.find(d=>Math.hypot(d.x-x,d.y-y)<10)
 if(hit){
  let p=hit.p
  const shared=s.points.filter(d=>p.lon===d.lon&&p.lat===d.lat&&(!s.only||active(d,age)))
  if(shared.includes(selected))p=shared[(shared.indexOf(selected)+1)%shared.length]
  return select(p,false)
 }
 if(!s.record)return
 const ctx=canvas.getContext('2d')
 ctx.save();ctx.resetTransform()
 const record=cellAt(ctx,f,s,x,y)
 ctx.restore()
 const text=!record?'No entry in this layer here.':indus?record.name+' · '+format(record.cells)+' original grid cells in this class, including '+format(record.lowQuality)+' with low evidence quality.':s.layer==='dates'?record.dates+' record'+(record.dates===1?'':'s')+' · '+record.sites+' site ID'+(record.sites===1?'':'s')+' · '+record.flagged+' flagged':record.sites+(record.sites===1?' site · ':' sites · ')+record.mba+' Middle · '+record.lba+' Late · '+record.both+' in both phases'
 $('cell').textContent=text;say(text)
}
function wire(){
 refreshArrows=addArrows(pick,$('reader'))
 pick.onchange=()=>select(groups[mode][pick.selectedIndex])
 for(const b of all('[data-mode]'))b.onclick=()=>{
  const n=+b.dataset.mode
  if(n!==2){level=-1;lakePanel()}
  stop();names=true;showNames();$('only').checked=false
  if(!$('lock').checked&&!groups[n].some(p=>active(p,age)))setAge(meta.ages[n])
  group(n);fit(meta.windows[n])
 }
 for(const b of all('[data-layer]'))b.onclick=()=>showLayer(b.dataset.layer)
 for(const b of all('[data-stop]'))b.onclick=()=>jump(b.dataset.stop,+b.dataset.age)
 for(const b of all('[data-visit]'))b.onclick=()=>jump(indus?'fahienreturn':+b.dataset.visit===11000?'gobekli':'abuhureyra',+b.dataset.visit,true)
 $('cold').onclick=()=>jump(indus?'fahienreturn':'abuhureyra',12500)
 if(!indus)$('present').onclick=()=>setAge(0)
 if(indus)$('range').onchange=e=>{
  stop();scale(+e.target.value)
  if(age>range)age=range
  refresh()
 }
 $('animate').onclick=()=>{
  if(running)return stop()
  if(!age)age=range
  running=true;clock=performance.now();$('animate').textContent='Pause';requestAnimationFrame(tick)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 $('dateSlide').oninput=e=>{setAge(range-Number(e.target.value),false);quick()}
 for(const id of layers){
  $(id).onchange=refresh
  if(q.has(id))$(id).checked=q.get(id)==='1'
 }
 $('names').onclick=()=>{names=!names;showNames()}
 $('zoomHere').onclick=()=>{stop();center(selected);mapTop()}
 $('showAll').onclick=()=>{fit(meta.view);mapTop()}
 $('reset').onclick=()=>fit(record?.window||meta.windows[mode])
 $('plus').onclick=()=>zoom(.68);$('minus').onclick=()=>zoom(1/.68)
 $('goDate').onclick=()=>{if(selected.age!==null)setAge(selected.age);mapTop()}
 $('save').onclick=()=>{stop();openExport($('modal'),$('dialogBody'),view,options(),say)}
 $('basin').replaceChildren(...Object.keys(basins).map(id=>new Option(basins[id].name,id)))
 $('basin').onchange=()=>{level=-1;basin=$('basin').value;lakePanel();refresh()}
 canvas.onpointerdown=e=>{
  if(pointer)return
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(pointer?.id!==e.pointerId)return
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
  if(!pointer.moved&&Math.hypot(dx,dy)<5)return
  const f=frame(view,vp.clientWidth,vp.clientHeight)
  view.lon=clamp(view.lon-dx/f.sx,indus?60:24,indus?98:47)
  view.lat=clamp(view.lat+dy/f.sy,indus?4:34,indus?39:44)
  auto=false;pointer.moved=true;pointer.x=e.clientX;pointer.y=e.clientY;quick()
 }
 canvas.onpointerup=e=>{
  if(pointer?.id!==e.pointerId)return
  const box=canvas.getBoundingClientRect()
  if(!pointer.moved)mapTap(e.clientX-box.left,e.clientY-box.top)
  pointer=null
 }
 canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(pointer?.id===e.pointerId)pointer=null}
 new ResizeObserver(()=>auto?fit(baseWindow):refresh()).observe(vp)
}
try{
 const [,series,places,paths,lakes,more]=await Promise.all([init(refresh,say),json('record.json'),json(key+'-places.json'),json(key+'-network.json'),json(indus?'indus-lakes.json':'konya.json'),indus?json('indus-land.json').then(land=>({land})):Promise.all([json('anatolia-bronze.json'),json('anatolia-dates.json')]).then(([bronze,dates])=>({bronze,dates}))])
 startSeries(series);groups=places;net=paths;basins=lakes;records=more
 const initial=readStart(key,groups,q)
 age=initial.age;scale(indus&&[21000,330000,1600000].includes(+q.get('range'))&&+q.get('range')>=age?+q.get('range'):scaleAt(age))
 basin=Object.keys(basins).find(id=>q.has(id)&&[0,1,2].includes(+q.get(id)))||Object.keys(basins)[0]
 if(q.has(basin)&&[0,1,2].includes(+q.get(basin)))level=+q.get(basin)
 wire();group(initial.mode,initial.selected);lakePanel()
 names=q.get('names')!=='0';showNames()
 showLayer(q.get('layer'),false)
 fit(q.has('all')?meta.view:record?.window||meta.windows[mode])
 if(['x','y','span'].every(id=>q.has(id)&&Number.isFinite(+q.get(id)))){
  view={lon:clamp(+q.get('x'),indus?60:24,indus?98:47),lat:clamp(+q.get('y'),indus?4:34,indus?39:44),span:clamp(+q.get('span'),.09,indus?77:53)}
  auto=false
 }else if(q.has('zoom'))center(selected)
 ready=true;draw()
 $('loading').hidden=true;$('save').disabled=$('animate').disabled=false
 const target=location.hash.slice(1)
 const scroll=()=>{
  if(target==='reader')(touch()?$('reader'):vp.parentElement).scrollIntoView({block:'start'})
  else if(['explore','waterRecord','dryas','methods','people'].includes(target))$(target).scrollIntoView({block:'start'})
 }
 document.fonts.ready.then(()=>{refresh();scroll()})
 try{
  const raw=await json(indus?'indus-core.json':'anatolia-water.json')
  chart=createChart($('waterRecord'),key,raw,t=>setAge(t));chart(age)
  if(['methods','waterRecord','people'].includes(target))scroll()
 }catch(e){console.error(e);$('waterRecord').textContent='The climate record could not load. Reload the page to try again.'}
}catch(e){console.error(e);$('loading').textContent='The map could not load. Reload to try again. The studies below remain available.'}
