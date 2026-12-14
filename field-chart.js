// Dated observations in calendar years BP, ascending by age in both archives.
// Keep the primary measurements and the published averages on their own dates.
const records={
 van:['Lake Van','Eastern Anatolia',12100,
  'As the Younger Dryas cooled the region, Lake Van fell and vegetation thinned. More moisture arrived at the start of the Holocene. Oak woods expanded much later. This digitized record uses the archive’s adjusted dates.',
  'Wick et al. (2003)','10.1191/0959683603hl653rp'],
 eski:['Eski Acıgöl','Cappadocia',6500,
  'Fine layers once settled in deep water inside this crater. Around 6,500 BP the lake fell, and pollen from moisture-loving trees became less common. The oldest sediment dates are less certain.',
  'Roberts et al. (2001)','10.1191/09596830195744'],
 akgol:['Akgöl','Konya Basin',10950,
  'A large ice-age lake broke into smaller basins. The water in each responded differently to its surroundings. Akgöl records one part of that story. The gap from 9,032 to 6,381 BP reflects missing samples.',
  'Leng et al. (1999)','10.1023/A:1008024127346'],
 golhisar:['Gölhisar','Southwestern Anatolia',9450,
  'Between about 10,600 and 8,800 BP the lake carbonates suggest a wetter climate, yet pollen points to dry conditions. Did the plants around the lake take longer to respond to a change in rainfall?',
  'Eastwood et al. (2007)','10.1002/jqs.1062'],
 timta:['Timta Cave','Western Himalaya',13900,
  'A stalagmite grew as drops left thin layers of calcite on the cave floor. The team inferred a stronger summer monsoon during the warmer Bølling–Allerød interval than during the Younger Dryas. This inland record offers a regional comparison with the coast.',
  'Sinha et al. (2005)','10.1130/G21498.1'],
 indus:['63KA','Arabian Sea',4200,
  'Tiny plankton shells settled in the mud offshore. Staubwasser and colleagues interpreted a shift around 4,200 BP as a sign that less fresh water reached the sea. Compare the timing with the cities on the map.',
  'Staubwasser et al. (2003)','10.1029/2002GL016822']
}
const numbers=new Intl.NumberFormat('en-US')
const fmt=n=>numbers.format(n)
const bp=n=>fmt(n)+' BP'
const isotope=(v,digits=2)=>v.toFixed(digits).replace('-','−')+'‰'
const link=(name,doi)=>'<a href="https://doi.org/'+doi+'" target="_blank" rel="noopener">'+name+' →</a>'
const rawGap=1000
const timeOf=row=>Array.isArray(row)?row[0]:row
function nearest(rows,t){
 // Binary search also works for the single repeated age in core 63KA.
 let l=0,r=rows.length-1
 while(l<r){
  const m=(l+r)>>1
  if(timeOf(rows[m])<t)l=m+1
  else r=m
 }
 return l>0&&t-timeOf(rows[l-1])<timeOf(rows[l])-t?l-1:l
}
function at(rows,t){
 if(!rows.length||t<rows[0][0]||t>rows.at(-1)[0])return null
 const i=nearest(rows,t)
 const j=i+(rows[i][0]<t?1:-1)
 if(rows[i][0]!==t&&rows[j]&&Math.abs(rows[i][0]-rows[j][0])>rawGap)return null
 return rows[i]
}

export function createChart(container,key,raw,onAge){
 const south=key==='indus'
 const keys=south?['indus','timta']:['van','eski','akgol','golhisar']
 const picker='<label>'+(south?'Record':'Lake')+' <select class="fc-core">'+keys.map(k=>
  '<option value="'+k+'"'+(k==='timta'?' disabled':'')+'>'+(k==='indus'?'Indus margin · 63KA':records[k][0])+'</option>').join('')+'</select></label>'
 const ourData=south?{indus:raw.samples}:raw
 let marine=south,full,focus
 container.classList.add('field-record')
 container.innerHTML=`
  <div class="cap">${south?'South Asia · Sea and cave records':'Türkiye · Four lake records'}</div>
  <h2>${south?'How did the monsoon change?':'How did the lakes of Anatolia change?'}</h2>
  <p class="fc-intro">${south?'Compare the oxygen isotope ratio in shells off the Indus delta with a stalagmite in northern India. Both respond to changes in water supply. Sea temperature, currents and ice volume also affect the shells, so their values cannot tell us exactly how much water the river carried.':'The oxygen isotope ratio in lake carbonates reflects water entering and evaporating from each basin. Local water sources and temperature also matter. Compare the timing of changes across lakes. The numbers cannot be read as rainfall or lake depth.'}</p>
  <div class="fc-controls">
   ${picker}
   <div class="fc-ranges" role="group" aria-label="Chart time span">
    <button type="button" aria-pressed="true">Full record</button>
    <button type="button" aria-pressed="false"></button>
   </div>
   <button type="button" class="fc-dryas">Younger Dryas · 12,500 BP</button>
   <a href="#explore">See map ↑</a>
  </div>
  <div class="fc-content">
   <div class="fc-panel">
    <div class="fc-key"><span></span><span class="fc-dot"></span><span class="fc-line">210-year mean</span><span class="fc-yd-key">Younger Dryas</span><span class="fc-marker">Map date</span></div>
    <div class="fc-graph" role="slider" tabindex="0" aria-label="Dated isotope samples, oldest to newest" aria-valuemin="1" aria-orientation="horizontal" aria-describedby="fc-help"></div>
    <div class="fc-reading"><strong></strong><span></span></div>
    <div class="fc-help" id="fc-help">Tap the graph or use the left and right arrow keys to move the map to a sample date. BP counts years before 1950.</div>
   </div>
   <div class="fc-story">
    <div class="cap"></div><h3></h3><p></p>
    <button type="button" class="fc-jump"></button>
    <div class="fc-links"></div>
   </div>
  </div>
  <p class="fc-yd-note">Blue shading marks the Younger Dryas, about 12,900–11,700 BP, where the record covers it. Did water conditions here change when the North Atlantic cooled? Local shifts could occur at different times.</p>`
 const find=selector=>container.querySelector(selector)
 const plot=find('.fc-graph'),dateLabel=find('.fc-reading strong'),reading=find('.fc-reading span')
 const buttons=container.querySelectorAll('.fc-ranges button')
 let range,active=keys[0],age=null,data,means,ages,values,scale
 let line,mark1,mark2,averageMark
 function chooseCore(){
  const [name,area,sample,story,author,doi]=records[active]
  marine=active==='indus'
  const cave=active==='timta'
  const code=south?(cave?'10.25921/bpbp-q022':'10.25921/s962-f780'):'10.25921/tqev-zn70'
  full=south?(cave?[15500,11500]:[13000,0]):[21000,0]
  focus=south?(cave?[13200,11600]:[6000,2000]):[12000,6000]
  buttons[1].textContent=fmt(focus[0])+'–'+bp(focus[1])
  find('.fc-core').value=active
  find('.fc-dryas').textContent=(active==='golhisar'?'Lake Van · ':'')+'Younger Dryas · 12,500 BP'
  find('.fc-key span').textContent=cave?'δ¹⁸O (‰ VPDB)':marine?'δ¹⁸O (‰ PDB)':'δ¹⁸O (‰)'
  find('.fc-line').hidden=!marine
  find('.fc-dot').classList.toggle('fc-shell',marine)
  data=ourData[active]
  means=marine?raw.average:[]
  // Two individual measurements share one age. Preserve both in the readout.
  values=new Map()
  for(const [t,v] of data){
   if(!values.has(t))values.set(t,[])
   values.get(t).push(v)
  }
  find('.fc-story .cap').textContent=area+' · '+fmt(data.at(-1)[0])+'–'+bp(data[0][0])
  find('.fc-story h3').textContent=marine?'Core '+name:name
  find('.fc-story p').textContent=story
  const t=data[nearest(data,sample)][0]
  const jump=find('.fc-jump')
  jump.textContent='View sample at '+bp(t)
  jump.onclick=()=>{
   if(t<range[1]||t>range[0])setRange(full)
   select(t)
  }
  find('.fc-links').innerHTML=link(author,doi)+link('NOAA archive',code)
     +(active==='van'?link('Adjusted chronology','10.1016/j.quascirev.2009.03.002'):'')
  setRange(full)
 }
 function setRange(next){
  range=next
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(next===(i?focus:full))))
  draw()
 }
 function select(t){
  if(!Number.isFinite(t))return
  update(t)
  onAge(t)
 }
 function draw(){
  const [start,end]=range
  const within=([t])=>start>=t&&t>=end
  const samples=data.filter(within),avg=means.filter(within)
  ages=[...new Set(samples.map(timeOf))]
  const w=plot.clientWidth,h=plot.clientHeight
  if(w<=0||h<=0||!ages.length)return
  const left=marine?43:36,right=w-14,top=14,bottom=h-32
  const x=t=>left+(right-left)*(start-t)/(start-end)
  const vals=data.map(r=>r[1]),step=marine ? 0.5 : Math.ceil((Math.max(...vals)-Math.min(...vals))/5)
  const low=step*Math.floor(Math.min(...vals)/step),high=step*Math.ceil(Math.max(...vals)/step)
  const y=v=>bottom-(bottom-top)*(v-low)/(high-low)
  scale={left,right,x,y,samples,avg}
  let s='<svg width="100%" height="100%" viewBox="0 0 '+w+' '+h+'" aria-hidden="true">'
  const ydStart=Math.min(12900,start,data.at(-1)[0])
  const ydEnd=Math.max(11700,end,data[0][0])
  find('.fc-yd-key').hidden=ydStart<=ydEnd
  if(ydStart>ydEnd){
   s+='<rect x="'+x(ydStart)+'" y="'+top+'" width="'+(x(ydEnd)-x(ydStart))+'" height="'+(bottom-top)+'" fill="#406186" opacity=".78"/>'
  }
  for(let v=low;v<=high;v+=step){
   s+='<path stroke="#345260" d="M'+left+' '+y(v)+'H'+right+'"/><text x="'+(left-8)+'" y="'+(y(v)+4)+'" text-anchor="end">'+String(v).replace('-','−')+'</text>'
  }
  const count=w<380?2:w<580?3:w<800?4:6
  for(let i=0;i<=count;i++){
   const t=Math.round((start-(start-end)*i/count)/100)*100
   const pos=i===0?'start':i===count?'end':'middle'
   s+='<text text-anchor="'+pos+'" x="'+x(t)+'" y="'+(bottom+22)+'">'+fmt(t)+(i===0?' BP':'')+'</text>'
  }
  let last=null,path=''
  for(const [t,v] of marine?avg:samples){
   const px=x(t).toFixed(2)
   if(last!==null&&t-last>rawGap){
    const l=x(t),width=x(last)-l
    s+='<rect x="'+l+'" y="'+top+'" width="'+width+'" height="'+(bottom-top)+'" fill="#8298ad" opacity=".12"/>'
    if(width>47)s+='<text x="'+(l+width/2)+'" y="'+(top+15)+'" text-anchor="middle">Gap</text>'
   }
   path+=(last===null||t-last>rawGap?'M':'L')+px+' '+y(v).toFixed(2)
   last=t
  }
  s+='<g fill="'+(marine?'#8db7e8':'#b9f8f2')+'" opacity="'+(marine?'.75':'1')+'">'
  for(const [t,v] of samples)s+='<circle cx="'+x(t).toFixed(2)+'" cy="'+y(v).toFixed(2)+'" r="'+(marine?1.65:2.6)+'"/>'
  s+='</g><path d="'+path+'" fill="none" stroke="#64dcd4" stroke-width="'+(marine?2.5:1.5)+'" stroke-linejoin="round"/>'
  s+='<line stroke="#ffce78" stroke-width="1.6" y1="4" y2="'+bottom+'"/>'
  s+='<circle fill="#ffce78" stroke="#071925" stroke-width="1.5" r="5.5"/>'.repeat(2)
  s+='<circle fill="#64dcd4" stroke="#071925" stroke-width="1.5" r="4.5"/></svg>'
  plot.innerHTML=s
  line=plot.querySelector('line')
  const dots=plot.querySelectorAll('svg>circle')
  mark1=dots[0];mark2=dots[1];averageMark=dots[2]
  plot.setAttribute('aria-valuemax',ages.length)
  find('.fc-dot').textContent=fmt(samples.length)+(south?' measurements':' three-point means')
  show()
 }
 function mark(node,t,v){
  node.style.display=v==null?'none':''
  if(v!=null){
   node.setAttribute('cx',scale.x(t))
   node.setAttribute('cy',scale.y(v))
  }
 }
 function show(){
  if(!scale)return
  if(age===null){
   for(const node of [line,mark1,mark2,averageMark])node.style.display='none'
   return
  }
  const [start,end]=range
  const visible=age>=end&&age<=start
  const inside=age>=data[0][0]&&age<=data.at(-1)[0]
  const point=visible&&at(scale.samples,age),avg=visible&&at(scale.avg,age)
  const t=point?.[0],row=values.get(t)
  line.style.display=visible?'':'none'
  if(visible){
   const x=scale.x(age)
   line.setAttribute('x1',x)
   line.setAttribute('x2',x)
  }
  mark(mark1,t,row?.[0])
  mark(mark2,t,row?.[1])
  mark(averageMark,avg?.[0],avg?.[1])
  dateLabel.textContent='Map · '+bp(age)
  find('.fc-dryas').setAttribute('aria-pressed',String(age===12500))
  let note
  if(!inside)note='Outside the dates covered by this record.'
  else if(!visible)note='Outside this window. Choose Full record to see this date.'
  else if(!point)note=at(data,age)?'Between this window’s edge and its nearest sample.':'No observations in this gap.'
  else{
   note=(t===age?'':('Nearest at '+bp(t)+' · '))+row.map(v=>isotope(v,active==='timta'?3:2)).join(' and ')
   if(avg)note+=' · 210-year mean '+isotope(avg[1])+(avg[0]===t?'':' at '+bp(avg[0]))
  }
  reading.textContent=note
  plot.setAttribute('aria-valuenow',ages.length-nearest(ages,age))
  plot.setAttribute('aria-valuetext',bp(age)+'. '+note)
 }
 function update(t){
  if(!Number.isFinite(t)||age===t)return
  age=t
  show()
 }
 plot.onclick=e=>{
  if(!scale)return
  const px=e.clientX-plot.getBoundingClientRect().left
  const [start,end]=range
  const t=start-(start-end)*(px-scale.left)/(scale.right-scale.left)
  select(ages[nearest(ages,t)])
 }
 plot.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!ages.length)return
  let t
  if(e.key==='Home')t=ages.at(-1)
  else if(e.key==='End')t=ages[0]
  else if(e.key==='ArrowLeft'||e.key==='ArrowDown')t=ages.find(a=>a>age)??ages.at(-1)
  else if(e.key==='ArrowRight'||e.key==='ArrowUp')t=ages.findLast(a=>a<age)??ages[0]
  else return
  e.preventDefault()
  select(t)
 }
 buttons[0].onclick=()=>setRange(full)
 buttons[1].onclick=()=>setRange(focus)
 const core=find('.fc-core')
 core.onchange=e=>{active=e.target.value;chooseCore()}
 find('.fc-dryas').onclick=()=>{
  if(active==='golhisar'){
   active='van'
   chooseCore()
  }
  setRange(active==='timta'?focus:marine?[13000,10000]:[14500,10500])
  select(12500)
 }
 chooseCore()
 if(south){
  // A separate record lets the marine chart work even if the cave file fails.
  const setCave=rows=>{
   ourData.timta=rows.map(([t,v])=>[Math.round(t),v])
   core.querySelector('[value="timta"]').disabled=false
  }
  if(raw.timta)setCave(raw.timta)
  else fetch('timta.json').then(r=>r.json()).then(setCave).catch(()=>{
   core.querySelector('[value="timta"]').textContent='Timta Cave · unavailable'
  })
 }
 new ResizeObserver(draw).observe(plot)
 return update
}
