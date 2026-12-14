// Load the second map only when the visitor approaches it.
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
  const [,data,record]=await Promise.all([terrain.init(()=>{}),terrain.json('gulf-river.json'),terrain.json('record.json')])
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
