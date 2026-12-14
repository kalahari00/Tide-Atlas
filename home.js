// Load regional maps as the visitor approaches them. Share the base tiles.
let boot
function loadTerrain(terrain){return boot??=terrain.init(()=>{})}
import {gulfWater} from './gulf-water.js'
const box=document.getElementById('gulfPreview'),canvas=document.getElementById('gulfSample')
const note=document.getElementById('gulfNote')
const dates=box.querySelectorAll('[data-view]')
let age=18000,ready=false,loading=false,draw
const descriptions={
 18000:'Gold marks the exposed plain. Blue pools and green shallows show where water could have collected. The dashed river route is a hypothesis.',
 11000:'The sea has crossed the eastern sill. Follow the shortened river course to the new shoreline.',
 7500:'Most of the plain lies beneath the sea. Explore the coastal sites Rose discusses in his paper.'
}
async function load(){
 if(loading)return
 loading=true
 try{
  const [terrain,clock]=await Promise.all([import('./terrain.js?atlas=3'),import('./time.js?pulses=1')])
  const view=terrain.frame({lon:52,lat:27.35,span:17.4},580,337.33)
  const [,data,record]=await Promise.all([loadTerrain(terrain),terrain.json('gulf-river.json'),terrain.json('record.json')])
  clock.startSeries(record)
  draw=()=>{
   terrain.paint(canvas,view,{age,level:clock.sea(age),terrain:true,coast:true,shelf:true,labels:false,motion:false,
    water:{lakes:true,marsh:true,drop:0,rivers:true},annotate:(c,f,o)=>gulfWater(c,f,data,o)},1.5)
   note.textContent=descriptions[age]
   canvas.setAttribute('aria-label','Gulf at '+clock.fmt(age)+' BP. '+descriptions[age]+' Open the interactive map.')
   document.getElementById('gulfLink').href='rose.html?age='+age
  }
  await terrain.focus(view,true)
  ready=true;draw()
 }catch{
  canvas.hidden=true;canvas.style.display='none'
  box.querySelector('.dates').style.display='none'
  note.textContent='Open the Gulf Oasis map to compare the three dates.'
 }
}
for(const b of dates)b.onclick=()=>{
 age=Number(b.dataset.view)
 for(const other of dates)other.setAttribute('aria-pressed',b===other)
 if(ready)draw();else load()
}
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){observer.disconnect();load()}
 },{rootMargin:'500px'})
 observer.observe(box)
}else load()

const chad=document.getElementById('chadPreview')
async function chadMap(){
 const c=document.getElementById('chadSample'),note=document.getElementById('chadNote')
 try{
  const t=await import('./terrain.js?atlas=3')
  const [,lake]=await Promise.all([loadTerrain(t),t.json('sahara-lakes.json')])
  const f=t.frame({lon:16.5,lat:15.7,span:16.8},576,420)
  const levels=lake.chad.levels
  await t.focus(f,true)
  const paths=levels.map(level=>{
   const p=new Path2D()
   for(const ring of level.rings){
    ring.forEach(([x,y],i)=>i?p.lineTo(f.x(x),f.y(y)):p.moveTo(f.x(x),f.y(y)))
    p.closePath()
   }
   return p
  })
  const buttons=chad.querySelectorAll('[data-lake]')
  function render(n){
   const level=levels[n],area=level.km2.toLocaleString('en-US')
   t.paint(c,f,{age:0,level:0,terrain:true,coast:false,shelf:true,labels:false,motion:false,
    annotate(ctx){
     ctx.save()
     ctx.fillStyle='#0f91af';ctx.strokeStyle='#99f5f0';ctx.lineWidth=1.4
     ctx.fill(paths[n],'evenodd');ctx.stroke(paths[n])
     if(n!==2){ctx.strokeStyle='#ffffed';ctx.setLineDash([4,4]);ctx.stroke(paths[2]);ctx.setLineDash([])}
     ctx.fillStyle='#09212ce6';ctx.beginPath();ctx.roundRect(15,15,185,61,8);ctx.fill()
     ctx.fillStyle='#ffc872';ctx.font='600 23px DM, sans-serif';ctx.fillText(area+' km²',27,43)
     ctx.fillStyle='white';ctx.font='15px DM, sans-serif';ctx.fillText('Water at '+level.height+' m',27,64)
     ctx.textAlign='center';ctx.lineJoin='round';ctx.font='600 16px DM, sans-serif'
     for(const [x,y,name] of [[17.9,16.8,'Bodélé basin'],[14.3,13.04,'Chad basin']]){
      ctx.lineWidth=4;ctx.strokeStyle='#102537';ctx.strokeText(name,f.x(x),f.y(y));ctx.fillText(name,f.x(x),f.y(y))
     }
     ctx.restore()
    }},1.5)
   c.setAttribute('aria-label',area+' square kilometres of modeled lake at '+level.height+' metres')
   note.textContent=n===2?'At 325 m, the southern lake joins the Bodélé basin. Select a lower level to see where they separate.':'The dashed line marks the 325 m comparison. Blue shows the connected southern lake at '+level.height+' m.'
   document.getElementById('chadLink').href='sahara.html?place=chad&zoom=1&age='+[3800,3000,9000][n]
   buttons.forEach(btn=>btn.setAttribute('aria-pressed',Number(btn.dataset.lake)===n))
  }
  buttons.forEach(btn=>btn.onclick=()=>render(Number(btn.dataset.lake)))
  render(2)
 }catch{
  c.style.display='none';chad.querySelector('.dates').hidden=true
  note.textContent='Open the Green Sahara map to compare the lake outlines.'
 }
}
if(chad&&'IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){observer.disconnect();chadMap()}
 },{rootMargin:'450px'})
 observer.observe(chad)
}else if(chad)chadMap()

// These are location guides. Modern rivers give context for places of different ages.
// The full maps carry the selected dates and independent shoreline controls.
const locationViews={
 anatolia:{
  view:{lon:38.77,lat:36.70,span:4.9},
  stops:[
   ['gobekli','west','Hearths and traces of bead making reveal daily life alongside monumental buildings.'],
   ['karahantepe','east','In one room, a human head carved out of the wall faces ten columns left standing in the bedrock.'],
   ['jerf','west','People ground wild barley in large quantities. Did they also sow the grain?'],
   ['abuhureyra','east','Charred seeds preserve a shift in the plants people gathered as the climate cooled.']
  ]
 },
 indus:{
  view:{lon:70,lat:27.3,span:17.2},
  stops:[
   ['harappa','east','Generations built on the remains of earlier houses, leaving more than 13 metres of deposits.'],
   ['mehrgarh','west','Tooth enamel from 23 burials helped archaeologists revise the date of an early farming community.'],
   ['mohenjodaro','east','Builders sealed the Great Bath with natural tar. A well in the next room may have supplied the water.'],
   ['dholavira','east','Reservoirs stored seasonal runoff. Could boats once have reached the city across today’s salt flats?']
  ]
 }
}
async function placeMap(figure){
 const region=figure.dataset.region,{view,stops}=locationViews[region]
 const panel=figure.querySelector('.localMap')
 try{
  const t=await import('./terrain.js?atlas=3')
  const frame=t.frame(view,576,360)
  const [,groups,water]=await Promise.all([loadTerrain(t),t.json(region+'-places.json'),t.json(region+'-network.json')])
  await t.focus(frame,true)
  t.paint(panel.querySelector('canvas'),frame,{age:0,level:0,terrain:true,coast:true,shelf:false,labels:false,motion:false,
   annotate(c,f){
    c.save();c.lineJoin='round';c.lineCap='round';c.beginPath()
    for(const line of water.modern)line.forEach(([lon,lat],i)=>{
     if(i)c.lineTo(f.x(lon),f.y(lat))
     else c.moveTo(f.x(lon),f.y(lat))
    })
    c.lineWidth=2.9;c.strokeStyle='#f1fff9b0';c.stroke()
    c.lineWidth=1.55;c.strokeStyle='#005a84';c.stroke();c.restore()
   }
  },1.5)
  const details=figure.querySelector('figcaption span'),link=figure.querySelector('figcaption a')
  const pins=stops.map(([id,side,note],i)=>{
   const p=groups[0].find(place=>place.id===id)
   const pin=document.createElement('button'),label=document.createElement('span')
   pin.type='button';pin.className=side
   label.textContent=p.name;pin.append(label)
   pin.style.left=100*frame.x(p.lon)/frame.w+'%'
   pin.style.top=100*frame.y(p.lat)/frame.h+'%'
   pin.setAttribute('aria-pressed',String(i===0))
   pin.onclick=()=>{
    for(const b of pins)b.setAttribute('aria-pressed',String(b===pin))
    link.href=region+'.html?age='+p.age+'&place='+id+'#reader'
    link.textContent=p.name+' · '+p.age.toLocaleString('en-US')+' BP →'
    details.textContent=note
   }
   return pin
  })
  panel.append(...pins)
  panel.setAttribute('aria-busy','false')
 }catch{
  panel.hidden=true
  figure.querySelector('.chart-title').textContent='Read a place note'
 }
}
const nearby='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){nearby.unobserve(e.target);placeMap(e.target)}
},{rootMargin:'360px'}):null
for(const fig of document.querySelectorAll('.localGuide')){
 const panel=fig.querySelector('.localMap')
 panel.setAttribute('aria-busy','true');panel.hidden=false
 if(nearby)nearby.observe(fig)
 else placeMap(fig)
}
