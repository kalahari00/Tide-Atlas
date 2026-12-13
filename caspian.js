import {caspianCases,caspian} from './lake-model.js'
import {fmt,val} from './time.js'
const $=id=>document.getElementById(id)
const controls=[...document.querySelectorAll('[data-case]')]
const run=$('casPlay'),time=$('casTime'),q=$('casQ'),e=$('casE'),chart=$('casChart')
let timer,series
function stop(){
 clearInterval(timer);timer=null
 run.textContent=+time.value===+time.max?'Replay':'Play'
}
function draw(){
 const {points,equilibrium}=series
 const max=points.length-1,year=+time.value,s=points[year]
 $('casLevel').textContent=fmt(s.h,2)+' m'
 $('casArea').textContent=fmt(Math.round(s.a/100)*100)+' km²'
 $('casRate').textContent=val(s.rate,2)+' cm/yr'
 $('casYear').value='Year '+year
 time.setAttribute('aria-valuetext','Year '+year+', '+fmt(s.h,2)+' metres')
 const w=chart.clientWidth,h=chart.clientHeight,d=Math.max(2,devicePixelRatio)
 if(!w||!h)return
 chart.width=Math.round(w*d);chart.height=Math.round(h*d)
 const c=chart.getContext('2d')
 c.scale(d,d)
 const X=i=>48+(w-67)*i/max,Y=z=>11+(-26-z)*(h-39)/3
 function line(x,y,a,b,color,weight=1){
   c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=weight;c.strokeStyle=color;c.stroke()
 }
 c.font='500 12px DM, sans-serif';c.fillStyle='#c4d5dc';c.textAlign='right';c.textBaseline='middle'
 for(let z=-29;z<=-26;z++){
   line(X(0),Y(z),X(max),Y(z),'#badde138');c.fillText(fmt(z)+' m',X(0)-6,Y(z))
 }
 c.textAlign='center'
 const n=Math.min(max,w<425?4:5)
 for(let i=0;i<=n;i++){
   const t=Math.round(i*max/n)
   c.fillText(t,X(t),h-10)
   line(X(t),Y(-26),X(t),Y(-29),'#badde11e')
 }
 if(equilibrium>=-29&&equilibrium<=-26){
   c.setLineDash([4,4])
   line(X(0),Y(equilibrium),X(max),Y(equilibrium),'#ffce78',1.4)
   c.setLineDash([])
 }
 const path=new Path2D()
 points.forEach(({h},i)=>path[i?'lineTo':'moveTo'](X(i),Y(h)))
 c.lineWidth=2.6;c.strokeStyle='#7ce2d5';c.stroke(path)
 const shade=c.createLinearGradient(0,Y(-26),0,Y(-29))
 shade.addColorStop(0,'#54e2cb73');shade.addColorStop(1,'#54e2cb05')
 path.lineTo(X(max),Y(-29));path.lineTo(X(0),Y(-29));c.fillStyle=shade;c.fill(path)
 line(X(year),Y(-26),X(year),Y(-29),'#ffce78',1.5)
 c.beginPath();c.arc(X(year),Y(s.h),5,0,2*Math.PI);c.fillStyle='#ffce78';c.fill()
}
function update(){
 series=caspian(+q.value,+e.value)
 const {points,target,equilibrium}=series
 const i=caspianCases.findIndex(([r,n])=>r===+q.value&&n===+e.value)
 time.max=points.length-1;time.value=0;stop()
 controls.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)))
 $('casSource').textContent=i<0?'Custom inputs. Select a date range to restore the published averages.':i===0?'Illustrative inputs. Choose a period to compare published averages.':'Akbari et al. (2020) · Figure 5, point '+['','II','I','III'][i]+'. Period averages held constant.'
 $('casFlux').value=q.value+' km³/yr';$('casDepth').value=e.value+' mm/yr'
 const inRange=equilibrium>=-29&&equilibrium<=-26
 const area=fmt(Math.round(target/100)*100)+' km²'
 $('casOutcome').textContent=(inRange?'At '+area+', river inflow balances net evaporation. The dashed line marks that level at '+fmt(equilibrium,2)+' m.':'Balance would require '+area+', outside the modeled range.')+
   (points.length<251?' The lake '+(points[0].rate<0?'falls':'rises')+' beyond the chart after year '+time.max+'.':'')
 chart.setAttribute('aria-label','Simulated Caspian level from −27.5 m to '+fmt(points.at(-1).h,2)+' m over '+time.max+' years.')
 draw()
}
controls.forEach((b,i)=>b.onclick=()=>{[q.value,e.value]=caspianCases[i];update()})
q.oninput=e.oninput=update
time.oninput=()=>{stop();draw()}
run.onclick=()=>{
 if(timer){stop();return}
 if(+time.value>=+time.max)time.value=0
 run.textContent='Pause';draw()
 timer=setInterval(()=>{
   time.stepUp();draw()
   if(+time.value>=+time.max)stop()
 },Math.max(32,5000/time.max))
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
update()
new ResizeObserver(draw).observe(chart)
document.fonts.ready.then(draw)
