import {markPulses} from './pulses.js'
// Horizontal coordinates stay in CSS pixels so the scrubber can use the same scale.
const years=new Intl.NumberFormat('en-US',{maximumFractionDigits:2})
const colors={ocean:'#6ddbd7',local:'#c1abff',crest:'#ffce78'}

export function chart(canvas,from,to,age,stateAt,mode='gateway',pulse=null){
 const w=canvas.clientWidth,h=canvas.clientHeight,duration=from-to
 if(!w||!h||duration<=0)return
 const ratio=Math.min(3,Math.max(2,globalThis.devicePixelRatio||1))
 const nx=Math.round(w*ratio),ny=Math.round(h*ratio)
 if(canvas.width!==nx||canvas.height!==ny){canvas.width=nx;canvas.height=ny}
 const g=canvas.getContext('2d')
 g.save()
 g.setTransform(nx/w,0,0,ny/h,0,0)
 g.clearRect(0,0,w,h)
 g.font='500 '+(w<460?12:13)+'px DM, sans-serif'
 g.textBaseline='middle'
 const left=Math.ceil(g.measureText('−135 m').width)+9
 const right=w-Math.ceil(g.measureText(years.format(to)).width/2)-3
 canvas.axis={left,right}
 const width=right-left,top=10,bottom=h-26
 if(width<60||bottom<=top){g.restore();return}
 const x=t=>left+(from-t)/duration*width
 let levels=[0,-45,-90,-135]
 if(pulse){
  const heights=[]
  for(let i=0;i<=48;i++){
   const s=stateAt(from-duration*i/48)
   for(const v of [s.ocean,s.local,s.crest])if(Number.isFinite(v))heights.push(v)
  }
  const high=Math.max(...heights),low=Math.min(...heights)
  const step=Math.max(1,Math.ceil((high-low+2)/3))
  const first=Math.ceil(high+1)
  levels=[first,first-step,first-2*step,first-3*step]
 }
 const y=v=>top+(levels[0]-v)/(levels[0]-levels.at(-1))*(bottom-top)
 function line(ax,ay,bx,by,ink,weight=1){
  g.beginPath()
  g.moveTo(ax,ay);g.lineTo(bx,by)
  g.strokeStyle=ink;g.lineWidth=weight;g.stroke()
 }
 g.fillStyle='#bad0d8'
 g.textAlign='right'
 for(const v of levels){
  const py=y(v)
  line(left,py,right,py,'#adcbd336')
  g.fillText((v<0?'−'+(-v):v)+' m',left-8,py)
 }
 // Label both ends and choose interior dates that leave room for commas.
 const gap=Math.max(58,g.measureText(years.format(from)).width+17,w<480?0:79)
 const ideal=duration*gap/width
 const unit=10**Math.floor(Math.log10(ideal))
 const step=unit*[1,2,2.5,5,10].find(n=>n*unit>=ideal)
 const ticks=[from]
 for(let t=Math.floor(from/step)*step;t>to;t-=step){
  if(x(t)-x(ticks.at(-1))>=gap-1 && right-x(t)>=gap-1)ticks.push(t)
 }
 if(ticks.length===1&&width>=2*gap)ticks.push((from+to)/2)
 ticks.push(to)
 g.textAlign='center'
 for(const t of ticks){
  const px=x(t)
  line(px,top,px,bottom+3,'#b8dbe526')
  g.fillText(years.format(t),px,h-10)
 }

 markPulses(g,x,from,to,top,bottom,mode,pulse)
 // Sample fractional years in close-up. Even on a phone the full timeline
 // takes at least five samples across a forty-year rise.
 const steps=Math.max(Math.ceil(duration/8),Math.ceil(width*1.75))
 const curves={ocean:new Path2D(),local:new Path2D(),crest:new Path2D()}
 const shared=new Path2D()
 let previous={},overlap=false
 for(let i=0;i<=steps;i++){
  const t=i===steps?to:from-duration*i/steps
  const s=stateAt(t),px=x(t)
  for(const key of ['ocean','local','crest']){
   if(!Number.isFinite(s[key]))continue
   if(Number.isFinite(previous[key]))curves[key].lineTo(px,y(s[key]))
   else curves[key].moveTo(px,y(s[key]))
  }
  // Widen the ocean trace only where a second line would cover it.
  const together=Number.isFinite(s.ocean)&&Number.isFinite(s.local)&&Math.abs(y(s.ocean)-y(s.local))<2
  if(together){
   if(overlap)shared.lineTo(px,y(s.ocean))
   else shared.moveTo(px,y(s.ocean))
  }
  overlap=together;previous=s
 }
 g.save()
 g.beginPath();g.rect(left,top-3,width,bottom-top+6);g.clip()
 g.lineJoin='round'
 function stroke(path,ink,size){
  g.strokeStyle=ink;g.lineWidth=size;g.stroke(path)
 }
 stroke(curves.ocean,colors.ocean,2.3)
 stroke(shared,colors.ocean,5.2)
 stroke(curves.local,colors.local,2.3)
 g.setLineDash([6,4])
 stroke(curves.crest,'#081923a1',3.2)
 stroke(curves.crest,colors.crest,1.8)
 g.restore()

 if(age>=to&&age<=from){
  const px=x(age),s=stateAt(age)
  line(px,top-5,px,bottom+4,'#f7f6efbf',1.25)
  const dots=Object.keys(colors).filter(key=>Number.isFinite(s[key])&&s[key]>=-135&&s[key]<=0)
  for(const [i,key] of dots.entries()){
   const py=y(s[key])
   const stacked=dots.slice(i+1).filter(k=>Math.abs(y(s[k])-py)<5).length
   g.beginPath();g.arc(px,py,3.5+stacked*2.5,0,Math.PI*2)
   g.fillStyle=colors[key];g.fill()
   g.strokeStyle='#091b29';g.lineWidth=1.2;g.stroke()
  }
 }
 g.restore()
}
