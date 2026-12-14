import {caspianCases,caspian} from './lake-model.js'
import {valley,evolve} from './divide.js'
import {cases,history as records,ridgeCases} from './lake-cases.js'
import {prepareMap,photo,drawAral,drawCaspian,drawDivide} from './lake-maps.js'
import {fmt,val} from './time.js'

const $=id=>document.getElementById(id)
const root=$('lakeLab'),embedded=!!$('caspian')
let id,config,table,settings,values,scenario,rows,terrain,idx,timer,playing,near,reference,assets,mapRequest=0,firstSplit
const tabList=Object.keys(cases)
const heading=embedded?'h2':'h1'
const range=(name,key,min,max,step)=>'<label>'+name+'<output id="lkOut'+key+'"></output><input data-parameter="'+key+'" type="range" aria-label="'+name+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>'
const controls={
 caspian:range('River inflow',0,230,330,1)+range('Evaporation minus rain',1,620,850,1),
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
    $('lkOut'+i).value=fmt(values[i],2)+(id==='natural'&&i===0?' m':id==='caspian'&&i===1?' mm/yr':' km³/yr')
  })
 }
 let bound
 if(id==='caspian'){
   const model=caspian(...values)
   bound=model.equilibrium
   rows=model.points.map((s,t)=>({...s,t,y:s.h}))
   const a=fmt(Math.round(model.target/100)*100)
   $('lkCaption').textContent=(scenario>0?'Akbari et al. · '+config.presets[scenario]+' averages. ':scenario===0?'Illustrative inputs. ':'Custom inputs. ')+(bound>=-29&&bound<=-26?'Inflow balances evaporation minus rain at '+a+' km², near '+fmt(bound,2)+' m.':'Balance at '+a+' km² lies outside this elevation range.')+(rows.length<=250?' The run stops at the edge of the study range.':'')
 }else if(id==='natural'){
   if(terrain?.sill!==values[0])terrain=valley(values[0])
   bound=values[0]
   rows=evolve(terrain,values[1],values[2],750).map(s=>({...s,y:s.w.h,y2:s.e.h}))
   firstSplit=rows.findIndex(s=>!s.joined)
   const split=$('lkSplit');split.disabled=firstSplit<0
   split.textContent=firstSplit<0?'No split':'Split · year '+firstSplit
 }else rows=records(id)
 config={...config,bound}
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
 for(let v=low;v<=high;v+=step){line(x(0),y(v),x(n),y(v),'#c5e3ec2c');g.fillText(fmt(v),x(0)-6,y(v))}
 g.textAlign='center'
 const ticks=Math.min(n,w<380?4:5)
 for(let i=0;i<=ticks;i++){
   const j=Math.round(i*n/ticks)
   line(x(j),y(high),x(j),y(low),'#c5e3ec19')
   g.fillText(rows[j].t,x(j),h-8)
 }
 if(config.bound>=low&&config.bound<=high){
   g.setLineDash([5,4]);line(x(0),y(config.bound),x(n),y(config.bound),'#efc275',1.25);g.setLineDash([])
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
   if(config.mark)rows.forEach((s,i)=>dot(i,s.y,3.35,tint))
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
   else{
    const data=await assets
    if(version!==mapRequest)return
    if(id==='aral'){
      const wait=setTimeout(()=>{if(version===mapRequest){status.textContent='Loading August '+s.t+'…';status.hidden=false}},90)
      const img=await photo(s.t).finally(()=>clearTimeout(wait))
      if(version!==mapRequest)return
      drawAral(m,data,img,s,!near,reference)
      if(s.t<2014)photo(s.t+1).catch(()=>{})
    }else drawCaspian(m,data,s,id==='bay',near,reference)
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
 let stats,note
 if(id==='caspian'){
   stats=[fmt(s.h,2)+' m',fmt(Math.round(s.a/100)*100)+' km²',val(s.rate,2)+' cm/yr']
 }else if(id==='aral'){
   stats=[fmt(s.y)+' km²',val(s.y-2884)+' km²',s.t<2005?'Before':s.t===2005?'Built':'In place']
   note=s.t<2005?'The two basins already exist. Toggle the 2004 shoreline to compare the northern basin before the dam.':s.t===2005?'The permanent dam was completed this year. The August scene may precede completion.':'From 2006 to 2014, the northern lake varied between 3,169 and 3,340 km². The southern shoreline kept changing.'
 }else if(id==='bay'){
   stats=[fmt(s.y,1)+' km³',fmt(Math.round(s.a/50)*50)+' km²',s.t<1980?'Open':s.t<1984?'Closed':s.t<1992?'Limited':'Open']
   note=s.t<1980?'The bay receives water through a narrow channel.':s.t<1984?'The barrier cuts off the supply. With evaporation continuing, the bay shrinks.':s.t===1984?'By midyear the bay was nearly dry. A small opening began supplying water in September.':s.t<1992?'A small flow returns through the barrier. The bay remains much smaller than before closure.':s.t===1992?'The map shows April. In June the dam was removed. The graph totals the entire year.':'Water rushes back into the bay. The map interpolates toward a refilled bay by 1996.'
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
   timer=setTimeout(()=>{idx++;advance()},Math.max(28,8500/(rows.length-1)))
 }
 advance()
}
function mount(key){
 halt();mapRequest++;id=key;config=cases[id]
 const exp=!!controls[id],isValley=id==='natural',isAral=id==='aral',isBay=id==='bay'
 near=id!=='caspian';reference=true;idx=0;scenario=0
 table=isValley?ridgeCases:caspianCases
 values=table[0].slice()
 assets=prepareMap(id)
 const toggles=(list,attr)=>list.map((title,i)=>'<button data-'+attr+'="'+i+'" aria-pressed="'+(i===0)+'">'+title+'</button>').join('')
 const label=id==='caspian'?'Source: EC JRC/Google · Modeled shore':isAral?'NASA Earth Observatory · Terra/MODIS':isValley?'Illustrative terrain · 250 m grid':'Source: EC JRC/Google · Illustrative shore'
 root.innerHTML='<nav class="lkNav" aria-label="Lake views">'+tabList.map(k=>'<a href="#'+k+'" data-view="'+k+'" '+(k===id?'aria-current="page"':'')+'>'+cases[k].label+'</a>').join('')+'</nav>'+
 '<div class="lkHeading"><div class="lkTag">'+config.tag+'</div><'+heading+'>'+config.title+'</'+heading+'><p>'+config.intro+'</p></div>'+
 '<div class="lkBoard" data-lake="'+id+'"><div class="lkVisual">'+
 '<div class="lkMapWrap"><canvas id="lkMap" role="img"></canvas><span id="lkStatus" role="status">Loading map…</span><span class="lkCredit">'+label+'</span></div>'+
 '<div class="lkTools">'+(config.views.length?'<div class="lkZoom">'+toggles(config.views,'zoom')+'</div>':'')+
 '<label class="lkRef"><input type="checkbox" id="lkRef" checked>'+config.base+'</label></div>'+
 '<div class="lkKeys">'+config.keys.map((k,i)=>'<span><i class="lkColor'+i+'"></i>'+k+'</span>').join('')+'</div></div>'+
 '<div class="lkData"><div class="lkStats">'+config.metrics.map((t,i)=>'<div><span>'+t+'</span><strong id="lkMetric'+i+'"></strong></div>').join('')+'</div>'+
 '<div class="lkAxis">'+config.axis+(isValley?'<span>– – Ridge</span>':'')+'</div>'+
 '<div class="lkPlot"><canvas id="lkChart" role="img"></canvas></div>'+
 '<div class="lkPlayer"><button class="gold" id="lkPlay">Play</button><input type="range" id="lkTime" min="0" aria-label="'+config.label+' year"><output id="lkYear"></output></div>'+
 '<div class="lkOptions">'+(exp?toggles(config.presets,'preset'):config.jumps.map(([t,u])=>'<button data-index="'+(t-(isAral?2000:1978))+'">'+u+'</button>').join(''))+'</div>'+
 (exp?'<div class="lkInputs">'+controls[id]+'</div>':'')+
 (isValley?'<div class="lkMarks"><button data-index="0">Start</button><button id="lkSplit"></button><button data-index="200">Year 200</button></div>':'')+
 '<p id="lkCaption"></p>'+(isBay?'<small>Bay area is interpolated between reference dates. The graph shows published annual flow.</small>':'')+
 '</div></div><details class="lkNotes"><summary>How to read this map and graph · Sources</summary>'+config.notes+'</details>'+
 '<div class="lkMore"><a href="'+(embedded?'lakes.html#'+id:'east-asia.html?view=lake')+'">'+(embedded?'Open the full lake explorer':'Explore the Sea of Japan')+'</a><a href="index.html">Return to world map</a></div>'
 settings=exp?[...root.querySelectorAll('[data-parameter]')]:null
 settings?.forEach((el,i)=>el.oninput=()=>{values[i]=+el.value;idx=0;update()})
 root.querySelectorAll('[data-preset]').forEach((b,i)=>b.onclick=()=>{values=table[i].slice();idx=0;update()})
 root.querySelectorAll('[data-zoom]').forEach((b,i)=>b.onclick=()=>{
   near=id==='caspian'?i===1:i===0
   root.querySelectorAll('[data-zoom]').forEach(btn=>btn.setAttribute('aria-pressed',btn===b));map()
 })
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
function route(){
 const key=location.hash.slice(1)
 if(!id||tabList.includes(key)&&id!==key)mount(tabList.includes(key)?key:'caspian')
 if(embedded&&tabList.includes(key))$('caspian').scrollIntoView()
}
root.addEventListener('click',e=>{
 const link=e.target.closest('a[data-view]')
 if(link){e.preventDefault();history.pushState(null,'',link.href);route()}
})
window.addEventListener('hashchange',route)
document.addEventListener('visibilitychange',()=>{if(document.hidden)halt()})
route()
document.fonts.ready.then(()=>{chart();map()})
