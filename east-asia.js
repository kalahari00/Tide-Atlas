import {init,paint,focus,frame,clamp,rad,json,shift} from './terrain.js?atlas=3'
import {simulate,gates,openCount} from './lake-model.js'
import {startSeries,sea,fmt,val,plot,matches} from './time.js?pulses=1'
import {extent,pulseControls,pulsesFor} from './pulses.js'
import {openExport} from './print.js?pulses=1'
import {setupPapers} from './paper-settings.js?pulses=1'
import {tributaries} from './japan-rivers.js'
const $=id=>document.getElementById(id),vp=$('viewport'),map=$('map'),cursor=$('cursor'),graph=$('graph')
const qs=new URLSearchParams(location.search)
const layers={coast:true,labels:true,grid:true,rivers:true,pins:true}
let budget=qs.get('mode')!=='history',age=21000,level=-134,elapsed=500,states=[],rows,mask
let papers,pulse=null,replayTo=null
const period=()=>pulse?extent(pulse):[21000,0]
function selectPulse(p){
 pause();pulse=p
 atTime(p?p.older:age??21000)
}
const pulseBar=pulseControls($('pulseBar'),{
 sea,choose:selectPulse,stop:pause,
 replay(p){selectPulse(p);replayTo=p.younger;togglePlay()}
})
let view={lon:132,lat:39.5,span:48},fitted=true,ready=false,selected=null,queue,playing=false,rate=1,activeFrame,last,redrawTimer,overlayTimer,lowRes=false
const inputs=()=>['rivers','rain','evap'].map(id=>Number($(id).value))
const geo=()=>frame(view,vp.clientWidth,vp.clientHeight)
const showLevel=n=>val(n,1)+' m'
function notice(t){clearTimeout(overlayTimer);$('toast').textContent=t;$('toast').hidden=false;overlayTimer=setTimeout(()=>$('toast').hidden=true,3500)}
function progress(e){e.style.setProperty('--prog',100*(e.value-e.min)/(e.max-e.min)+'%')}
async function loadMask(){
 const image=new Image();image.src='japan-lake.png';await image.decode()
 const c=document.createElement('canvas');c.width=image.width;c.height=image.height
 const g=c.getContext('2d');g.drawImage(image,0,0)
 const raw=g.getImageData(0,0,c.width,c.height).data,values=new Uint8Array(raw.length/4)
 let cells=0
 for(let i=0;i<values.length;i++){values[i]=raw[4*i];if(values[i])cells++}
 if(c.width!==900||c.height!==1020||cells!==319923)throw Error('Unexpected basin mask')
 return values
}
function fitLake(){
 const aspect=vp.clientWidth/vp.clientHeight
 view={lon:135,lat:42,span:Math.max(19,19.5*aspect/Math.cos(42*rad))}
 fitted=false;selectGate(null);$('lakeFocus').setAttribute('aria-pressed','true');render()
}
function resetView(){
 const a=vp.clientWidth/vp.clientHeight
 view={lon:133.1,lat:39.7,span:Math.min(93,Math.max(32,31.5*a/Math.cos(39.7*rad)))}
 fitted=true;selectGate(null);render()
}
function model(){
 const [river,rain,evap]=inputs()
 states=simulate(rows,river,rain,evap,$('variable').checked)
 elapsed=Math.min(elapsed,states.length-1)
 for(let id of ['rivers','rain','evap'])progress($(id))
 $('riv').value=fmt(river,2)+' km³/yr'
 $('pr').value=fmt(rain,2)+' mm/yr'
 $('ev').value=fmt(evap,2)+' mm/yr'
 render()
}
function opts(){
 const state=states[Math.round(elapsed)]
 return {...layers,eastAsia:true,level:budget?-152.4:level,age:budget||age===null?0:age,
  custom:budget||age===null,terrain:true,motion:!budget&&age!==null,shelf:true,
  lakeHeight:budget?state.level:null,lakeGrid:mask,elapsed:state.yr,flux:inputs(),annual:$('variable').checked,annotate}
}
function render(){if(!ready||queue)return;queue=requestAnimationFrame(draw)}
function fast(){lowRes=true;clearTimeout(redrawTimer);redrawTimer=setTimeout(()=>{lowRes=false;render()},125);render()}
function draw(){
 queue=null
 pulseBar(budget?null:'east',pulse,age)
 const f=geo(),o=opts(),s=states[Math.round(elapsed)],gateCount=openCount(o.level)
 if(!f.w||!f.h)return
 const ratio=(playing||lowRes)?Math.min(1.25,1030/f.w):Math.min(2,Math.max(1.5,devicePixelRatio),Math.sqrt(3400000/(f.w*f.h)))
 paint(map,f,o,ratio)
 if(!lowRes||f.span<32)focus(f)
 $('retreat').hidden=!budget||s.level>=-136
 $('waterKey').hidden=gateCount>0;$('modern').hidden=!layers.coast
 $('markers').hidden=!layers.pins
 for(const gate of gates){
  const button=$('mark-'+gate.id)
  const [x,y]=o.motion?shift(gate.lon,gate.lat,-o.age):[gate.lon,gate.lat]
  const px=f.x(x),py=f.y(y)
  button.hidden=px<0||px>f.w||py<0||py>f.h
  button.style.left=px+'px';button.style.top=py+'px'
  const open=o.level>=gate.sill
  button.classList.toggle('open',open);button.classList.toggle('active',selected===gate)
  button.classList.toggle('west',px>f.w-125||(gate.id==='tsushima'&&px>150))
  button.setAttribute('aria-label',gate.name+' · '+(open?'open':'closed')+'. Zoom to passage')
  const state=$('gate-'+gate.id)
  state.textContent=open?'Open':'Closed';state.classList.toggle('open',open)
 }
 if(selected){
  const g=selected;$('gateHeading').textContent=g.name+' · '+(o.level>=g.sill?'Open':'Closed')
 }
 if(budget){
  $('lakeLevel').textContent=showLevel(s.level)
  $('net').textContent=val(s.balance,1)+' km³/yr'
  $('annual').hidden=!$('variable').checked
  const weather=states[Math.max(0,s.yr-1)]
  $('annual').textContent=(s.yr?'Year '+fmt(s.yr):'First year')+' · Rivers '+fmt(weather.runoff)+' km³ · Rain '+fmt(weather.precip)+' mm · Evap. '+fmt(weather.loss)+' mm'
  if(s.yr>0)$('net').textContent=val(weather.balance,1)+' km³/yr'
  const diff=s.level+136,con=(s.concentration-1)*100,lim=s.yr===states.length-1&&s.level<=-335
  const lead=lim?'Model depth limit reached. ':s.spilled>0&&weather.overflow>0?'The lake is spilling over the sill. ':Math.abs(diff)<.05?'':('The lake is '+fmt(Math.abs(diff),1)+' m '+(diff>0?'above':'below')+' its starting level. ')
  $('finding').textContent=lead+'Water covers '+fmt(Math.round(s.area/100)*100)+' km².'
  $('salt').textContent='Average salt concentration '+val(con,2)+'% since isolation.'
  $('when').textContent=fmt(s.yr);$('timeUnits').textContent=s.yr===1?'year after closure':'years after closure'
  $('graphKey').textContent='Lake level'
  cursor.max=states.length-1;cursor.value=s.yr;cursor.setAttribute('aria-label','Years after closure');cursor.setAttribute('aria-valuetext',s.yr+' years, lake level '+showLevel(s.level))
  lakePlot(s)
 }else{
  $('when').textContent=age===null?'Scenario':age<.5?'Present':fmt(age)
  $('timeUnits').textContent=age===null?'No matching date':age<.5?'':'years ago'
  $('graphKey').textContent='Global sea level'
  $('ocean').value=level;progress($('ocean'))
  $('os').value=showLevel(level)+' · '+val(level/.3048)+' ft'
  $('numberOpen').textContent=gateCount+' of 4 open'
  $('oceanStatus').textContent=['Isolated basin','One sea route','Two sea routes','Three sea routes','All straits open'][gateCount]
  $('routeText').textContent=[
   'All four gates close. The teal area uses the selected height for reference. Switch to Closed basin to let the lake rise or fall independently.',
   'Only Tsugaru is open. Water clears the modeled sill by '+fmt(o.level+135,1)+' m. Actual local sea level is uncertain.',
   'The two southern passages are open. Hokkaido remains joined to the mainland via Sakhalin in this model.',
   'The passage between Hokkaido and Sakhalin is open. Sakhalin still has a modeled land connection to the mainland.',
   'Water can reach the basin through all four straits. This test measures connectivity, not the strength of currents.'
  ][gateCount]
  document.querySelectorAll('[data-level]').forEach(el=>el.setAttribute('aria-pressed',String(Math.abs(level-Number(el.dataset.level))<.001)))
  const span=period(),[past,recent]=span
  cursor.max=past-recent;cursor.value=age===null?0:past-age
  cursor.setAttribute('aria-label','Time from '+fmt(past)+' to '+fmt(recent)+' years before present')
  cursor.setAttribute('aria-valuetext',age===null?'Hypothetical level':fmt(age)+' years before present')
  graph.setAttribute('aria-label','Global sea level from '+fmt(past)+' to '+fmt(recent)+' BP'+(pulse?', '+pulse.name:''))
  plot(graph,span,age??past,level,age===null,null,'east',pulse)
 }
 papers?.update(budget,age,level)
}
function lakePlot(s){
 const w=graph.clientWidth,h=graph.clientHeight,r=Math.max(2,devicePixelRatio)
 if(!w||!h)return
 if(graph.width!==Math.round(w*r)||graph.height!==Math.round(h*r)){graph.width=Math.round(w*r);graph.height=Math.round(h*r)}
 const c=graph.getContext('2d'),style=getComputedStyle(graph.parentElement)
 const l=parseFloat(style.getPropertyValue('--left')),right=w-parseFloat(style.getPropertyValue('--right')),base=h-22,top=8
 const high=-132,low=Math.min(-154,Math.floor(Math.min(...states.map(pt=>pt.level))/10)*10-2)
 const X=n=>l+n/(states.length-1)*(right-l),Y=a=>top+(high-a)/(high-low)*(base-top)
 c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h)
 const line=(x,y,xx,yy,color,weight=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=color;c.lineWidth=weight;c.stroke()}
 c.textAlign='right';c.textBaseline='middle';c.fillStyle='#b1c8d3';c.font='500 12px DM, sans-serif'
 for(let z of [-135,Math.round((high+low)/2),low+2]){
  line(l,Y(z),right,Y(z),'#bcdcec29');c.fillText(fmt(z)+' m',l-7,Y(z),l-9)
 }
 c.textAlign='center'
 const n=w<520?4:5
 for(let i=0;i<=n;i++){
  const yr=Math.round(i/n*(states.length-1))
  line(X(yr),top,X(yr),base,'#bfd9e922');c.fillText(fmt(yr),X(yr),h-8)
 }
 let p=new Path2D();states.forEach((pt,i)=>p[i?'lineTo':'moveTo'](X(i),Y(pt.level)))
 const a=new Path2D(p);a.lineTo(right,base);a.lineTo(l,base);a.closePath()
 const grad=c.createLinearGradient(0,top,0,base);grad.addColorStop(0,'#44c8b955');grad.addColorStop(1,'#4fd5c310');c.fillStyle=grad;c.fill(a)
 c.strokeStyle='#73e1d5';c.lineWidth=2;c.stroke(p)
 line(X(s.yr),2,X(s.yr),base,'#ffcf7c',2)
 c.beginPath();c.arc(X(s.yr),Y(s.level),5.5,0,2*Math.PI);c.fillStyle='#ffce78';c.fill();c.strokeStyle='#fff3d7';c.lineWidth=1.6;c.stroke()
}
function annotate(c,f,o){
 c.save()
 if(o.rivers){
  c.beginPath()
  for(const [,path] of tributaries)path.forEach(([x,y],j)=>c[j?'lineTo':'moveTo'](f.x(x),f.y(y)))
  c.lineJoin='round';c.strokeStyle='#09263bba';c.lineWidth=2.6;c.stroke();c.strokeStyle=o.gray?'#fff':'#bff3ff';c.lineWidth=1.3;c.stroke()
 }
 if(o.labels){
  const places=[
    [134.45,39.75,'Sea of Japan|East Sea',1],[125.5,31,'East China Sea',1],[152,35,'Pacific|Ocean',1],
    [116.3,39.2,'CHINA'],[127.55,37.68,'KOREA'],[138.65,36.3,'HONSHU'],[143,43.3,'HOKKAIDO'],[143,49,'SAKHALIN'],
    [131,32.4,'KYUSHU'],[131.8,47.5,'RUSSIA'],[120.8,23.7,'TAIWAN'],[123,36.45,'Yellow Sea',1],
    [151,49.6,'Sea of Okhotsk',1],[140.7,41.9,'Tsugaru Strait',1,13],[129.7,34.9,'Korea Strait',1,13],[142,46.1,'Sōya Strait',1,13],[141,52.7,'Tatar Strait',1,13]
  ]
  const occupied=[]
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
  for(const [x,y,title,water,limit] of places){
   if(limit&&f.span>limit)continue
   const px=f.x(x),py=f.y(y),lines=title.split('|'),size=(water?16:13)*Math.min(1.2,Math.max(.85,f.w/880))
   c.font=water?'italic '+size+'px Georgia,serif':'600 '+size+'px Source,Georgia,serif'
   c.letterSpacing=water?'0.6px':'1.65px'
   const width=Math.max(...lines.map(s=>c.measureText(s).width))/2+5,height=size*lines.length*.65
   if(px<width||px>f.w-width||py<height||py>f.h-height||occupied.some(([a,b,r,s])=>Math.abs(px-a)<width+r&&Math.abs(py-b)<height+s))continue
   if(o.pins&&gates.some(g=>{
     const xx=f.x(g.lon),yy=f.y(g.lat),west=xx>f.w-125||(g.id==='tsushima'&&xx>150),len=g.id==='tsushima'?148:90
     return xx>=0&&xx<=f.w&&yy>=0&&yy<=f.h&&px+width>xx-(west?len:9)&&px-width<xx+(west?9:len)&&Math.abs(py-yy)<height+15
   }))continue
   occupied.push([px,py,width,height]);c.fillStyle='#fffff0';c.lineWidth=2.25;c.strokeStyle='#0b2038aa';c.shadowColor='#011429bf';c.shadowBlur=4
   lines.forEach((word,i)=>{const yy=py+(i-(lines.length-1)/2)*size*1.1;c.strokeText(word,px,yy);c.fillText(word,px,yy)})
  }
 }
 c.restore()
}
function tab(isBudget){
 pause()
 if(budget!==isBudget)pulse=null
 budget=isBudget
 $('budget').hidden=!budget;$('history').hidden=budget
 $('basinMode').setAttribute('aria-pressed',String(budget));$('seaMode').setAttribute('aria-pressed',String(!budget))
 $('graph').setAttribute('aria-label',budget?'Lake level in metres by years after isolation':'Global sea level for the last 21,000 years')
 render()
}
function setSea(v){
 pulse=null;replayTo=null
 level=clamp(v,-170,0)
 const possible=matches(level).find(([a])=>a<=21000)
 age=level===-134?21000:possible?possible[0]:null
 progress($('ocean'));render()
}
function atTime(v){
 age=clamp(v,0,21000)
 if(pulse){
  const [past,recent]=period()
  if(age>past||age<recent){pulse=null;replayTo=null}
 }
 level=sea(age);render()
}
function pause(){
 playing=false;replayTo=null;cancelAnimationFrame(activeFrame);$('run').setAttribute('aria-label','Play')
 $('stateIcon').innerHTML='<path d="M7 4l13 8-13 8z"/>'
 render()
}
function togglePlay(){
 if(!ready)return
 if(playing){pause();return}
 if(budget&&elapsed>=states.length-1)elapsed=0
 const [past,recent]=period(),end=replayTo??recent
 if(!budget&&(age===null||age<=end))atTime(past)
 const yearsPerSecond=pulse?(pulse.older-pulse.younger)/10:700
 playing=true;last=performance.now()
 $('run').setAttribute('aria-label','Pause')
 $('stateIcon').innerHTML='<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>'
 function tick(now){
  if(!playing)return
  const dt=Math.min((now-last)*.001,.25)
  if(dt>=.045){
    last=now
    if(budget)elapsed=Math.min(states.length-1,elapsed+rate*(states.length-1)*dt/30)
    else atTime(Math.max(end,age-rate*yearsPerSecond*dt))
    render()
    if(budget?elapsed>=states.length-1:age<=end){pause();return}
  }
  activeFrame=requestAnimationFrame(tick)
 }
 activeFrame=requestAnimationFrame(tick)
}
function selectGate(g){
 selected=g
 $('lakeFocus').setAttribute('aria-pressed','false')
 const info=$('gateInfo');info.hidden=!g
 if(!g){render();return}
 pause();fitted=false
 view={lon:g.lon,lat:g.lat,span:Math.max(g.span,vp.clientWidth/vp.clientHeight*g.span*.42)}
 info.innerHTML='<button id="closeGate" class="close" aria-label="Close detail">×</button><strong id="gateHeading"></strong><p>'+g.text+'</p><div class="actions"><button id="below" class="shade">'+showLevel(g.sill-1)+'</button><button id="above" class="shade">'+showLevel(g.sill+1)+'</button></div>'
 $('below').onclick=()=>{tab(false);setSea(g.sill-1)}
 $('above').onclick=()=>{tab(false);setSea(g.sill+1)}
 $('closeGate').onclick=resetView;render()
}
function makeGates(){
 for(const g of gates){
  const b=document.createElement('button');b.id='mark-'+g.id;b.className='marker';b.innerHTML='<b></b><span>'+g.name+'</span>';b.onclick=()=>selectGate(g);$('markers').append(b)
  const r=document.createElement('button');r.innerHTML=g.name+'<span>'+showLevel(g.sill)+'</span><b id="gate-'+g.id+'"></b>';r.onclick=()=>{selectGate(g);scrollMap()};$('gateList').append(r)
  const d=document.createElement('button');d.innerHTML='<strong>'+showLevel(g.sill)+'</strong><span>'+g.name+'</span><small>'+g.area+'</small>'
  d.onclick=()=>{tab(false);setSea(g.sill);selectGate(g);scrollMap()};$('gateCards').append(d)
 }
}
function scrollMap(){if(vp.getBoundingClientRect().top<0||vp.getBoundingClientRect().bottom>innerHeight)vp.scrollIntoView({block:'start'})}
function pan(){
 $('lakeFocus').setAttribute('aria-pressed','false')
 view.lon=clamp(view.lon,113,153);view.lat=clamp(view.lat,20,55);fitted=false;fast()
}
function zoom(k,px=vp.clientWidth/2,py=vp.clientHeight/2){
 let f=geo();view.span=clamp(view.span*k,2.5,92);const n=geo()
 view.lon+=f.lon(px)-n.lon(px);view.lat+=f.lat(py)-n.lat(py);pan()
}
function wire(){
 makeGates()
 $('basinMode').onclick=()=>tab(true);$('seaMode').onclick=()=>tab(false)
 $('variable').onchange=()=>{pause();model()}
 $('restoreBudget').onclick=()=>{pause();$('variable').checked=true;for(const id of ['rivers','rain','evap'])$(id).value=$(id).defaultValue;elapsed=500;model()}
 for(let id of ['rivers','rain','evap'])$(id).oninput=()=>{pause();model();fast()}
 $('ocean').oninput=e=>{pause();setSea(+e.target.value);fast()}
 document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{pause();setSea(+b.dataset.level)})
 $('run').onclick=togglePlay
 $('speedBtn').onclick=()=>{rate=rate===1?2:rate===2?4:rate===4?.5:1;$('speedBtn').textContent=rate+'×'}
 cursor.oninput=()=>{pause();if(budget)elapsed=+cursor.value;else atTime(period()[0]-cursor.value);fast()}
 $('lakeFocus').onclick=()=>$('lakeFocus').getAttribute('aria-pressed')==='true'?resetView():fitLake()
 $('more').onclick=()=>zoom(.62);$('less').onclick=()=>zoom(1/.62);$('resetView').onclick=resetView
 $('layersBtn').onclick=()=>{$('layerPanel').hidden=!$('layerPanel').hidden;$('layersBtn').setAttribute('aria-expanded',String(!$('layerPanel').hidden))}
 $('layerPanel').onchange=e=>{layers[e.target.dataset.layer]=e.target.checked;render()}
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.layerPanel,#layersBtn')){$('layerPanel').hidden=true;$('layersBtn').setAttribute('aria-expanded','false')}})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 $('save').onclick=()=>{pause();openExport($('modal'),$('dialogBody'),view,{...opts(),pins:false},notice)}
 map.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.0025,-.5,.5)),e.offsetX,e.offsetY)}
 map.ondblclick=e=>zoom(.5,e.offsetX,e.offsetY)
 map.onkeydown=e=>{
  if(['+','='].includes(e.key))zoom(.65);else if(e.key==='-')zoom(1.5)
  else if(e.key==='Home')resetView()
  else if(e.key.startsWith('Arrow')){
   view.lon+=((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*view.span/10
   view.lat+=((e.key==='ArrowUp')-(e.key==='ArrowDown'))*view.span/12
   pan()
  }else return
  e.preventDefault()
 }
 const points=new Map(),loc=e=>[e.clientX-vp.getBoundingClientRect().left,e.clientY-vp.getBoundingClientRect().top]
 function center(){let [[x,y],p]=points.values();if(!p)return [x,y,1];return [(p[0]+x)/2,(p[1]+y)/2,Math.max(1,Math.hypot(x-p[0],y-p[1]))]}
 map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);points.set(e.pointerId,loc(e))}
 map.onpointermove=e=>{
  if(!points.has(e.pointerId))return
  const [x,y,d]=center();points.set(e.pointerId,loc(e));const [a,b,k]=center()
  if(points.size>1)zoom(d/k,x,y)
  const f=geo();view.lon+=(x-a)/f.sx;view.lat+=(b-y)/f.sy;pan()
 }
 map.onpointercancel=map.onpointerup=map.onlostpointercapture=e=>points.delete(e.pointerId)
 new ResizeObserver(()=>{if(fitted)resetView();else render()}).observe(vp)
}
try{
 const [,record,meta,pixels]=await Promise.all([init(render,notice),json('record.json'),json('japan-lake.json'),loadMask()])
 startSeries(record);rows=meta.rows;mask=pixels;model();wire();tab(budget)
 papers=setupPapers({
   pause,
   climate(values){
    tab(true);$('variable').checked=false;elapsed=500
    ;['rivers','rain','evap'].forEach((id,i)=>{if(values[i]!==null)$(id).value=values[i]})
    model()
   },
   history(ref){
    tab(false);resetView()
    if(ref.gate)selectGate(gates.find(g=>g.id===ref.gate))
    if(ref.level!=null)setSea(ref.level)
    else atTime(ref.age)
   }
 })
 const requestedPulse=pulsesFor('east').find(p=>p.id===qs.get('pulse')?.toLowerCase())
 if(requestedPulse){tab(false);selectPulse(requestedPulse)}
 if(qs.get('ref'))papers.apply(qs.get('ref'))
 if(qs.has('weather')){$('variable').checked=qs.get('weather')==='vary';model()}
 if(!budget&&qs.has('level')&&Number.isFinite(+qs.get('level')))setSea(+qs.get('level'))
 ready=true;$('loading').hidden=true;$('save').disabled=false;if(!selected)resetView();else render()
 if(qs.get('view')==='lake')fitLake()
 if(qs.has('gate'))selectGate(gates.find(g=>g.id===qs.get('gate'))||null)
 await document.fonts.ready;render()
}catch(e){console.error(e);$('loading').innerHTML='The map could not load. <button class="shade" onclick="location.reload()">Retry</button>'}
