import {valley,evolve} from './divide.js'
import {cases,message,ridgeCases,bayHistory} from './lake-cases.js?pulses=1'
import {loadAral,photo,drawAral,drawDivide,loadBay,drawBay} from './lake-maps.js?atlas=3'
import {fmt,val} from './time.js?pulses=1'

const $=id=>document.getElementById(id)
const root=$('lakeLab'),embedded=!!$('aral')
let id,config,table,settings,values,scenario,rows,terrain,idx,timer,playing,reference,series,data,trace=true,nearBay=true,short=false,mapRequest=0,firstSplit
const tabList=Object.keys(cases)
const heading=embedded?'h2':'h1'
const range=(name,key,min,max,step)=>'<label>'+name+'<output id="lkOut'+key+'"></output><input data-parameter="'+key+'" type="range" aria-label="'+name+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>'
const controls={
 natural:range('Ridge height',0,6,21,1)+range('West river',1,.1,1.8,.01)+range('East river',2,.1,1.2,.01)
}
let runId=0
function halt(){
 runId++
 clearTimeout(timer);playing=false
 if($('lkPlay'))$('lkPlay').textContent=idx===rows?.length-1?'Replay':'Play'
}
function go(t){
 idx=Math.min(rows.length-1,Math.max(0,t));halt();show()
}
function update(){
 halt()
 if(settings){
  scenario=table.findIndex(entry=>entry.every((n,i)=>n===values[i]))
  settings.forEach((el,i)=>{
    el.value=values[i]
    $('lkOut'+i).value=fmt(values[i],2)+(i===0?' m':' km³/yr')
  })
 }
 let bound
 if(id==='natural'){
   if(terrain?.sill!==values[0])terrain=valley(values[0])
   bound=values[0]
   rows=evolve(terrain,values[1],values[2],750).map(s=>({...s,y:s.w.h,y2:s.e.h}))
   firstSplit=rows.findIndex(s=>!s.joined)
   const split=$('lkSplit');split.disabled=firstSplit<0
   split.textContent=firstSplit<0?'No split':'Split · year '+firstSplit
 }else if(id==='bay'){
   rows=bayHistory()
 }else{
   rows=series.filter(s=>s.t>=((id==='aral'&&!short)?1960:2000))
      .map(s=>({...s,y:id==='aral'?s.total:s[id]}))
   idx=Math.max(0,Math.min(idx,rows.length-1))
   root.querySelectorAll('[data-year]').forEach(b=>b.hidden=+b.dataset.year<rows[0].t)
 }
 config={...config,bound}
 if(id==='aral')config.range=short?[0,30000,6000]:[0,75000,15000]
 if(config.presets)root.querySelectorAll('[data-preset]').forEach((btn,i)=>btn.setAttribute('aria-pressed',i===scenario))
 $('lkTime').max=rows.length-1
 $('lkChart').setAttribute('aria-label',config.axis+' · '+rows[0].t+' to '+rows.at(-1).t)
 show()
}
function chart(){
 const c=$('lkChart'),w=c.clientWidth,h=c.clientHeight
 if(!w||!h)return
 const d=Math.max(2,devicePixelRatio)
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h)
 let [low,high,step]=config.range
 if(id==='natural')high=Math.max(25,Math.ceil(Math.max(...rows.map(s=>s.y),...rows.map(s=>s.y2))/5)*5)
 const n=rows.length-1,x=i=>43+(w-62)*i/n,y=v=>12+(h-36)*(1-(v-low)/(high-low))
 function line(a,b,l,m,col,weight=1){
  g.beginPath();g.moveTo(a,b);g.lineTo(l,m);g.lineWidth=weight;g.strokeStyle=col;g.stroke()
 }
 g.textBaseline='middle';g.fillStyle='#cadbe1';g.font='12px DM,sans-serif';g.textAlign='right'
 for(let v=low;v<=high;v+=step){line(x(0),y(v),x(n),y(v),'#c5e3ec2c');g.fillText(high>=10000&&v?fmt(v/1000)+'k':fmt(v),x(0)-6,y(v))}
 g.textAlign='center'
 const ticks=Math.min(n,w<380?4:5)
 const positions=id==='natural'?Array.from({length:ticks+1},(_,i)=>Math.round(i*n/ticks)):
   id==='bay'?(w<380?[0,5,10,15]:[0,3,6,9,12,15]):
   n===58?(w<380?[0,20,40,58]:[0,10,20,30,40,50,58]):[0,5,10,15,18]
 for(const j of positions){
   line(x(j),y(high),x(j),y(low),'#c5e3ec19')
   g.fillText(rows[j].t,x(j),h-8)
 }
 if(config.bound>=low&&config.bound<=high){
   g.setLineDash([5,4]);line(x(0),y(config.bound),x(n),y(config.bound),'#efc275',1.25);g.setLineDash([])
 }
 if(id==='aral'&&!short){
   const p=x(40)
   g.fillStyle='#7ce2d50d';g.fillRect(p,7,x(n)-p,y(low)-7)
   g.setLineDash([3,4]);line(p,7,p,y(low),'#76d8d1aa');g.setLineDash([])
   g.fillStyle='#a8d5d5';g.textAlign='left';g.fillText('Satellite',p+5,13)
 }
 if(config.mark){
   const p=x(config.mark-rows[0].t)
   g.setLineDash([4,4]);line(p,6,p,y(low),'#f9cb7c',1.5);g.setLineDash([])
   g.fillStyle='#ffce78';g.textAlign='left';g.fillText('Dam · '+config.mark,p+7,11)
 }
 const dot=(i,v,size,tint)=>{
   g.beginPath();g.arc(x(i),y(v),size,0,2*Math.PI);g.fillStyle=tint;g.fill();g.strokeStyle='#0c2936';g.lineWidth=1;g.stroke()
 }
 function curve(field,tint){
   const p=new Path2D()
   rows.forEach((s,i)=>p[i?'lineTo':'moveTo'](x(i),y(s[field])))
   g.strokeStyle=tint;g.lineWidth=2.5;g.stroke(p)
   if(id!=='natural'){
     p.lineTo(x(n),y(low));p.lineTo(x(0),y(low));p.closePath()
     const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#59d7c84a');grad.addColorStop(1,'#59d7c805');g.fillStyle=grad;g.fill(p)
   }
   if(id!=='natural')rows.forEach((s,i)=>{
     if(s.interpolated)return
     if(n<20||s.t%5===0||i===n)dot(i,s.y,n<20?3.35:2.6,tint)
   })
 }
 if(id==='natural')curve('y2','#88b9ff')
 curve('y','#73e0d1')
 line(x(idx),4,x(idx),y(low),'#ffce78',1.7)
 if(id==='natural')dot(idx,rows[idx].y2,5,'#88b9ff')
 dot(idx,rows[idx].y,5.4,'#ffce78')
}
async function map(){
 const version=++mapRequest
 const m=$('lkMap'),s=rows[idx],status=$('lkStatus')
 if(!m.clientWidth||!m.clientHeight)return
 try{
   if(id==='natural')drawDivide(m,terrain,s,reference)
   else if(id==='bay'){
    const layers=await loadBay()
    if(version!==mapRequest)return
    drawBay(m,layers,s,nearBay,reference)
   }else{
    const year=s.t<2000?2014:s.t
    const wait=setTimeout(()=>{if(version===mapRequest){status.textContent='Loading map…';status.hidden=false}},90)
    const img=await photo(year).finally(()=>clearTimeout(wait))
    if(version!==mapRequest)return
    drawAral(m,data,img,s,id,reference,trace)
    if(s.t>=1996&&s.t<2018)photo(Math.max(s.t+1,2000)).catch(()=>{})

   }
   status.hidden=true
 }catch(err){
   if(version!==mapRequest)return
   console.error(err);status.hidden=false;status.textContent='The map could not load. Refresh to try again.';halt()
 }
}
function show(){
 const s=rows[idx],year=settings?'Year '+s.t:String(s.t)
 $('lkYear').textContent=year
 $('lkTime').value=idx
 $('lkTime').setAttribute('aria-valuetext',year)
 root.querySelectorAll('[data-index]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.index===idx))
 root.querySelectorAll('[data-year]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.year===s.t))
 let stats,note
 if(id==='bay'){
   const passage=s.t<1980?'Open':s.t<1984?'Closed':s.t<1992?'Limited':s.t===1992?'Reopened':'Open'
   stats=[fmt(s.y,1)+' km³',fmt(Math.round(s.a/50)*50)+' km²',passage]
   note=message(id,s)
   $('lkCredit').textContent='Source: EC JRC/Google · Illustrative shore'
   $('lkDate').textContent=s.t
   $('lkSource').textContent='The graph shows reported yearly inflow. The map estimates bay area between reference dates.'
 }else if(id!=='natural'){
   const north=id==='north'
   const base=north?2810:id==='south'?22930:68900
   const change=s.y-base
   stats=[fmt(s.y)+' km²',val(100*change/base,1)+'%',north?(s.t<2005?'Before':s.t===2005?'Built':'In place'):fmt(-change)+' km²']
   note=message(id,s)
   const historic=s.t<2000
   $('lkCredit').textContent=historic?'Estimated shore · GEBCO + NASA backdrop':'NASA · Terra/MODIS · '+Number(data.dates[s.t-2000].slice(-2))+' Aug '+s.t
   $('lkDate').textContent=s.t
   $('lkSource').textContent=s.interpolated?'Interpolated area between published years.':historic?'UNESCO area estimate · Modeled shoreline':'UNESCO annual area · August satellite image'
   if(id==='south'&&s.t>=2007)$('lkSource').textContent+=' · East '+fmt(s.east)+' km² · West '+fmt(s.west)+' km²'
 }else{
   stats=[fmt(s.w.h,2)+' m',fmt(s.e.h,2)+' m',fmt(s.area)+' km²']
   note=idx===firstSplit?'The ridge has emerged. The two water levels can now change independently.':s.joined?'One lake. Both sides share the same level above the '+s.sill+' m ridge.':Math.abs(s.spill)>.001?(s.spill>0?'The west spills into the east':'The east spills into the west')+' at '+fmt(Math.abs(s.spill),2)+' km³ this year.':'Two lakes. The west covers '+fmt(s.w.a)+' km² and the east covers '+fmt(s.e.a)+' km². Each now has its own water balance.'
 }
 if(note)$('lkCaption').textContent=note
 stats.forEach((value,i)=>$('lkMetric'+i).textContent=value)
 $('lkMap').setAttribute('aria-label',config.label+' overhead view, '+year+'. '+stats.map((s,i)=>config.metrics[i]+' '+s).join(', '))
 chart();return map()
}
async function play(){
 if(playing){halt();return}
 if(idx===rows.length-1)idx=0
 playing=true;$('lkPlay').textContent='Pause'
 const version=++runId
 const advance=async()=>{
   if(!playing||runId!==version)return
   await show()
   if(!playing||runId!==version)return
   if(idx===rows.length-1){halt();return}
   timer=setTimeout(()=>{idx++;advance()},id==='natural'?43:rows.length>20?275:625)
 }
 advance()
}
function mount(key,year){
 halt();mapRequest++;id=key;config=cases[id]
 const exp=!!controls[id],isValley=id==='natural',isAral=id==='aral',isBay=id==='bay'
 reference=id==='north'||isBay;nearBay=true;trace=true
 if(!isAral)short=false
 const begin=isBay?1978:isAral&&!short?1960:2000
 idx=exp?0:Math.max(0,Math.min(isBay?1993:2018,year||begin)-begin);scenario=0
 table=ridgeCases
 values=table[0].slice()
 const toggles=(list,attr)=>list.map((title,i)=>'<button data-'+attr+'="'+i+'" aria-pressed="'+(i===0)+'">'+title+'</button>').join('')
 if(!embedded)document.title=(isValley?'Natural divide':isBay?'Caspian bay history':config.label)+' · Changing lakes · Tide Atlas'
 const label=isValley?'Illustrative terrain · 250 m grid':''
 root.innerHTML='<nav class="lkNav" aria-label="Lake views">'+tabList.map(k=>'<a href="#'+k+'" data-view="'+k+'" '+(k===id?'aria-current="page"':'')+'>'+cases[k].label+'</a>').join('')+'</nav>'+
 '<div class="lkHeading"><div class="lkTag">'+config.tag+'</div><'+heading+'>'+config.title+'</'+heading+'><p>'+config.intro+'</p></div>'+
 '<div class="lkBoard" data-lake="'+id+'"><div class="lkVisual">'+
 '<div class="lkMapWrap"><canvas id="lkMap" role="img"></canvas>'+(isValley?'':'<span id="lkDate"></span>')+'<span id="lkStatus" role="status">Loading map…</span><span class="lkCredit" id="lkCredit">'+label+'</span></div>'+
 '<div class="lkTools">'+(isAral||isBay?'<div class="lkZoom">'+toggles(isBay?config.views:['Full record','Satellite years'],'zoom')+'</div>':'')+
 (isValley||isAral||isBay?'':'<label class="lkRef"><input type="checkbox" id="lkTrace" checked>Trace shore</label>')+
 '<label class="lkRef"><input type="checkbox" id="lkRef" '+(reference||isValley?'checked':'')+'>'+config.base+'</label></div>'+
 '<div class="lkKeys">'+config.keys.map((k,i)=>'<span><i class="lkColor'+i+'"></i>'+k+'</span>').join('')+'</div></div>'+
 '<div class="lkData"><div class="lkStats">'+config.metrics.map((t,i)=>'<div><span>'+t+'</span><strong id="lkMetric'+i+'"></strong></div>').join('')+'</div>'+
 '<div class="lkAxis">'+config.axis+(isValley?'<span>– – Ridge</span>':'')+'</div>'+
 '<div class="lkPlot"><canvas id="lkChart" role="img"></canvas></div>'+
 '<div class="lkPlayer"><button class="gold" id="lkPlay">Play</button><input type="range" id="lkTime" min="0" aria-label="'+config.label+' year"><output id="lkYear"></output></div>'+
 '<div class="lkOptions">'+(exp?toggles(config.presets,'preset'):config.jumps.map(([t,u])=>'<button data-year="'+t+'">'+u+'</button>').join(''))+'</div>'+
 (exp?'<div class="lkInputs">'+controls[id]+'</div>':'')+
 (isValley?'<div class="lkMarks"><button data-index="0">Start</button><button id="lkSplit"></button><button data-index="200">Year 200</button></div>':'')+
 '<p id="lkCaption"></p>'+(isValley?'':'<small id="lkSource"></small>')+
 '</div></div><details class="lkNotes"><summary>How to read this map and graph · Sources</summary>'+config.notes+'</details>'+
 '<div class="lkMore"><a href="'+(embedded?'lakes.html#'+id:'east-asia.html?view=lake')+'">'+(embedded?'Open the full lake explorer':'Explore the Sea of Japan')+'</a><a href="atlas.html">Return to world map</a>'+(embedded?'':'<a href="index.html#author">Salman Akhtar · CC BY 4.0</a><a href="sources.html">Data sources and papers</a>')+'</div>'
 if(isValley)reference=true
 settings=exp?[...root.querySelectorAll('[data-parameter]')]:null
 settings?.forEach((el,i)=>el.oninput=()=>{values[i]=+el.value;idx=0;update()})
 root.querySelectorAll('[data-preset]').forEach((b,i)=>b.onclick=()=>{values=table[i].slice();idx=0;update()})
 root.querySelectorAll('[data-zoom]').forEach((b,i)=>{
   b.setAttribute('aria-pressed',Boolean(i)===short)
   b.onclick=()=>{
     if(isBay){
       nearBay=i===0
       root.querySelectorAll('[data-zoom]').forEach(btn=>btn.setAttribute('aria-pressed',btn===b))
       map();return
     }
     const t=rows[idx].t
     short=i===1
     mount('aral',short?Math.max(t,2000):1960)
   }
 })
 if($('lkTrace'))$('lkTrace').onchange=()=>{trace=$('lkTrace').checked;map()}
 root.querySelectorAll('[data-year]').forEach(b=>b.onclick=()=>go(+b.dataset.year-rows[0].t))
 root.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>go(+b.dataset.index))
 if(isValley)$('lkSplit').onclick=()=>go(firstSplit)
 $('lkRef').onchange=()=>{reference=$('lkRef').checked;map()}
 $('lkTime').oninput=()=>go(+$('lkTime').value)
 $('lkPlay').onclick=play
 const plot=$('lkChart')
 const seek=e=>go(Math.round((e.offsetX-43)/(plot.clientWidth-62)*(rows.length-1)))
 plot.onpointerdown=e=>{plot.setPointerCapture(e.pointerId);seek(e)}
 plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))seek(e)}
 update()
 observer.disconnect();observer.observe($('lkMap'));observer.observe(plot)
}
const observer=new ResizeObserver(()=>{chart();map()})
function route(retain=false){
 const fragment=location.hash.slice(1)
 const key=fragment==='caspian'?'bay':fragment
 if(tabList.includes(key)||!embedded||!id){
   const target=tabList.includes(key)?key:'aral'
   // Only the three Aral views share a calendar. Start a new case at its first year.
   const shareYear=['aral','north','south'].includes(id)&&['aral','north','south'].includes(target)
   const year=retain?(shareYear?rows[idx].t:null):Math.round(Number(new URLSearchParams(location.search).get('year')))
   if(target!==id){short=false;mount(target,year)}
   if(embedded&&tabList.includes(key))$('aral').scrollIntoView()
 }
}
root.addEventListener('click',e=>{
 const link=e.target.closest('a[data-view]')
 if(link){
   e.preventDefault()
   const url=new URL(link.href)
   url.searchParams.delete('year')
   if(location.href!==url.href)history.pushState(null,'',url)
   route(true)
 }
})
window.addEventListener('hashchange',()=>route())
document.addEventListener('visibilitychange',()=>{if(document.hidden)halt()})
try{
 ;[series,data]=await loadAral()
 route()
 document.fonts.ready.then(()=>{chart();map()})
}catch(e){
 console.error(e)
 root.innerHTML='<p>The lake record could not load. <button class="shade" id="reloadLake">Retry</button></p>'
 $('reloadLake').onclick=()=>location.reload()
}

