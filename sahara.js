import {json} from './terrain.js?atlas=3'
import {fmt} from './time.js?pulses=1'
import {levels,nearest,phase as regionalPhase} from './sahara-model.js'
import {dryas,dryasBand,shadeDryas,inDryas} from './younger-dryas.js'
const doi='https://doi.org/'
// The North Atlantic marker ends slightly before the first automatic Chad lake test.
function phase(t){
 if(inDryas(t))return ['The Younger Dryas','Dust off Cap Blanc records a drier spell. Compare the four <a href="#rain">rainfall records</a> to see how the estimates differ across latitudes.']
 if(t<dryas.younger&&t>11500)return ['After the Younger Dryas','The cold interval in the North Atlantic has ended. The first dated Lake Mega-Chad highstand window on this map begins at 11,500 BP.']
 return regionalPhase(t)
}
const features=[
 ['chad','Lake Mega-Chad',15.6,15.5,17,'A shoreline across the desert','High beaches and dated sediments record a vast lake that connected the Chad and Bodélé basins. Compare the 325 m test with the smaller southern lake after the northern basin was cut off.','Armitage et al. (2015)',doi+'10.1073/pnas.1417655112'],
 ['shati','Wadi ash Shati',13.9,27.4,3,'A salt lake in Fezzan','A core records changes in salinity from about 7,400 to 5,300 BP. The high test approximates the scale of the Holocene playa. A far larger lake existed in an earlier interglacial.','Drake et al. (2018)',doi+'10.1016/j.quascirev.2018.09.042'],
 ['faiyum','Faiyum',30.6,29.45,3.8,'A lake linked to the Nile','Water from the Nile entered this depression. The 20 m highstand is debated. On today’s terrain that test also floods part of Wadi el-Rayan. Compare 12 m and −20 m.','Marks et al. (2018)',doi+'10.1111/bor.12251'],
 ['nubia','West Nubia',25.4,18.54,5,'A disputed shoreline','Try the three survey elevations. At 555 m, the terrain calculation gives 11,733 km², roughly twice the published estimate. The grid and the survey differ in height. The study uses radiocarbon years, so these tests are manual.','Hoelzmann et al. (2001)',doi+'10.1016/S0031-0182(01)00211-5'],
 ['arguin','Tamanrasset',-16.1,20.4,12,'A possible route to the Atlantic','Radar reveals buried channels near the Arguin coast of Mauritania. They appear to have carried sediment toward an offshore canyon during wet phases. The inland lines test slopes on the modern dunes.','Skonieczny et al. (2015)',doi+'10.1038/ncomms9751'],
 ['howar','Wadi Howar',28.4,17.6,11,'When the Nile had a western tributary','Former channels, springs and freshwater lakes suggest that water once flowed east through lower Wadi Howar. Along the valley, people could find water long after other areas dried.','Pachur & Kröpelin (1987)',doi+'10.1126/science.237.4812.298'],
 ['yoa','Lake Yoa',20.52,19.05,6,'Droughts during the humid period','Thin sediment layers in northern Chad preserve evidence of dry episodes near 9,300 and 8,200 BP. Even a relatively wet climate could include severe droughts.','Sylvestre et al. (2026)',doi+'10.1038/s41586-026-10336-7'],
 ['nile','Nile Valley',32.8,25.12,11,'A possible destination','Water remained accessible along the Nile as parts of the eastern desert became less habitable. Compare the decline of desert sites with later settlement concentration beside the floodplain.','Compare the Nile, Gulf and China','settlement.html?age=5300'],
 ['niger','Niger bend',-3,16.6,12,'A southern comparison','The Niger turns east and then south toward the Gulf of Guinea. Follow the modern river at the edge of the Sahara. Did movement toward southern waterways happen at the same time as movement toward the Nile?','Read the archaeological evidence','#people']
]
const people=[
 ['gobero','Gobero',9.5,16.9,8,'Two periods of lakeside occupation','Fisher communities and burials are recorded around 9,650–8,150 and 7,150–4,450 BP. The gap separates two archaeological occupations. It cannot tell us where people went.','Sereno et al. (2008)',doi+'10.1371/journal.pone.0002995',[[9650,8150],[7150,4450]]],
 ['takarkori','Takarkori',10.5,24.5,7,'A long occupation in Libya','Food remains record the changing use of aquatic resources. DNA from two women buried roughly 7,000 and 6,400 years ago offers evidence of deep regional ancestry.','Salem et al. (2025)',doi+'10.1038/s41586-025-08793-7',[[10200,4650]]],
 ['gilf','Gilf Kebir',26,23.3,6,'A highland refuge','After about 7,250 BP many camps farther east fell out of use. People continued to occupy better watered uplands. Compare distinctive grinding tools here and at Laqiya.','Kuper & Kröpelin (2006)',doi+'10.1126/science.1130989',[[7250,5450]]],
 ['laqiya','Laqiya',27.53,20.1,5,'South toward Sudan','Grinding tools similar to examples from Gilf Kebir appear farther south. This evidence suggests possible links between communities, without identifying the people who moved.','Kuper & Kröpelin (2006)',doi+'10.1126/science.1130989',[[5450,3450]]],
 ['nekhen','Hierakonpolis',32.78,25.1,6,'Households near the Nile','Settlement became more concentrated near the floodplain around 3500–3200 BCE. A denser town could reflect a combination of local growth, arrivals and people regrouping from nearby communities.','Compare the urban chronologies','settlement.html?age=5300',[[5450,5150]]]
]
const dates={chad:[11000,9000,5800,3800,3000],shati:[6400],faiyum:[7500,3700],nubia:[]}
const stageText={chad:'Highstand clusters and lower southern lake tests',faiyum:'Proposed high and later brackish phase',shati:'Illustrative levels for a playa in Libya',nubia:'Survey heights only · no automatic dates'}
export async function setup({$,basins,levelChoice,refresh,go,closeup,group}){
 const cores=await json('sahara-rain.json')
 let active='chad',last='',series=cores[3],date
 const picker=$('testBasin')
 for(const k of Object.keys(basins))picker.add(new Option(basins[k].name,k))
 function drawPanel(){
  const b=basins[active];picker.value=active
  $('lakePanel').innerHTML='<p>'+stageText[active]+'</p><div class="levels">'+[-1,0,1,2].map(i=>'<button data-level="'+i+'">'+(i===-1?'Off':b.levels[i].height+' m')+'</button>').join('')+'</div><output id="areaNow"></output><div id="sampleYears">'+dates[active].map(t=>'<button data-jump="'+t+'">'+fmt(t)+' BP</button>').join('')+'</div>'
  $('lakePanel').querySelectorAll('[data-level]').forEach(btn=>btn.onclick=()=>{
   levelChoice[active]=+btn.dataset.level
   $('wet').checked=true
   const p=features.find(v=>v[0]===active)
   group(false,active);closeup(p)
  })
  $('sampleYears').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
   delete levelChoice[active];$('wet').checked=true;go(+btn.dataset.jump)
  })
  last=''
 }
 function show(p){
  if(basins[p[0]]){active=p[0];drawPanel()}
  if(p[9]){
   const div=document.createElement('div');div.className='datesSmall'
   p[9].forEach(([a,b])=>{
    const button=document.createElement('button')
    button.textContent=fmt(a)+'–'+fmt(b)+' BP'
    button.onclick=()=>go((a+b)/2)
    div.append(button)
   })
   $('detail').append(div)
  }
 }
 picker.onchange=()=>{active=picker.value;group(false,active);closeup(features.find(v=>v[0]===active))}
 $('automatic').onclick=()=>{for(const k of Object.keys(levelChoice))delete levelChoice[k];$('wet').checked=true;refresh()}
 drawPanel()
 function update(t,selected,s){
  date=t
  const idx=s.levels[active],isManual=Object.hasOwn(levelChoice,active)
  const label=[active,idx,isManual,s.wet,JSON.stringify(levelChoice)].join()
  if(last!==label){
   last=label
   const level=basins[active].levels[idx]
   $('areaNow').textContent=!s.wet?'Lake layer hidden':level?(isManual?'Manual':'Date window')+' · '+level.height+' m · '+fmt(level.km2)+' km²':isManual?'Manually hidden':'No assigned level for this date'
   for(const b of $('lakePanel').querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',s.wet&&+b.dataset.level===idx)
   const overrides=Object.keys(levelChoice)
   $('automatic').textContent=overrides.length?'Reset '+overrides.length+' manual '+(overrides.length===1?'level':'levels'):'Following dates'
   $('automatic').disabled=!overrides.length&&s.wet
  }
  const p=selected[9]
  $('evidenceNow').hidden=!p
  if(p)$('evidenceNow').textContent=p.some(([a,b])=>a>=t&&b<=t)?'Within the highlighted study interval':'Outside the highlighted study interval'
  rainfall(t)
 }
 const plot=$('rainChart')
 function rainfall(t){
  const w=plot.clientWidth,h=plot.clientHeight
  if(!w||!h)return
  const d=Math.min(2,devicePixelRatio||1)
  if(plot.width!==Math.round(w*d))plot.width=Math.round(w*d)
  if(plot.height!==Math.round(h*d))plot.height=Math.round(h*d)
  const c=plot.getContext('2d')
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h)
  const x=u=>52+(w-73)*(1-u/21000),max=Math.ceil(Math.max(...series.samples.map(a=>a[3]))/1000)*1000
  const y=v=>h-29-(h-50)*v/max
  plot.coords={left:x(21000),right:x(0),past:21000,recent:0,y,hi:max,lo:0}
  shadeDryas(plot)
  const [start,width]=dryasBand(plot.coords)
  c.font='600 12px DM, sans-serif';c.textAlign='center';c.fillStyle='#a8dcff'
  c.fillText(w<520?'Younger Dryas':'Younger Dryas · 12,900–11,700 BP',start+width/2,14)
  c.font='12px DM, sans-serif';c.lineWidth=1;c.textAlign='right';c.fillStyle='#b1cbd7'
  for(let v=0;v<=max;v+=max/4){
   c.strokeStyle='#91b0bb38';c.beginPath();c.moveTo(52,y(v));c.lineTo(w-20,y(v));c.stroke();c.fillText(fmt(v),44,y(v)+4)
  }
  c.textAlign='center'
  for(let u=0;u<=21000;u+=w<550?7000:3500)c.fillText(u?fmt(u):'0',x(u),h-9)
  c.fillStyle='#46ced132';c.beginPath()
  for(const [a,,,hi] of series.samples)c.lineTo(x(a),y(hi))
  for(const [a,,lo] of [...series.samples].reverse())c.lineTo(x(a),y(lo))
  c.closePath();c.fill()
  c.strokeStyle='#6bded5';c.lineWidth=1.9;c.beginPath()
  for(const [a,v] of series.samples)c.lineTo(x(a),y(v))
  c.stroke()
  c.fillStyle='#f5fded'
  for(const [a,v] of series.samples){c.beginPath();c.arc(x(a),y(v),2,0,Math.PI*2);c.fill()}
  c.strokeStyle='#ffd080';c.lineWidth=1.5;c.beginPath();c.moveTo(x(t),y(max));c.lineTo(x(t),h-28);c.stroke()
  const point=nearest(series.samples,t)
  if(point){
   const [a,v,lo,hi]=point
   c.fillStyle='#ffcf79';c.beginPath();c.arc(x(a),y(v),5,0,Math.PI*2);c.fill()
   $('rainValue').textContent=fmt(t)+' BP · Nearest sample at '+fmt(a)+' BP · '+fmt(v)+' mm/yr ('+fmt(lo)+'–'+fmt(hi)+')'
  }else $('rainValue').textContent=fmt(t)+' BP · Outside this core’s sample range'
 }
 for(const v of cores)$('core').add(new Option(v.id+' · '+v.lat.toFixed(1)+'° N',v.id))
 $('core').value=series.id
 $('core').onchange=()=>{series=cores.find(v=>v.id===$('core').value);rainfall(date)}
 plot.onclick=e=>{
  const px=e.clientX-plot.getBoundingClientRect().left
  const n=21000*(1-(px-52)/(plot.clientWidth-73))
  const point=series.samples.reduce((a,b)=>Math.abs(a[0]-n)<Math.abs(b[0]-n)?a:b)
  go(point[0])
 }
 plot.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  const row=e.key==='ArrowLeft'?series.samples.find(v=>v[0]>date):[...series.samples].reverse().find(v=>v[0]<date)
  if(row)go(row[0])
 }
 return {levels,phase,show,update,features,people}
}
