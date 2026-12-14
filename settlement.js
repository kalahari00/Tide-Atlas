// Ages are calendar years before 1950. The bands describe dated evidence,
// never amounts of population or archaeological probabilities.
const doi = id => 'https://doi.org/'+id
const rose = 'https://www.academia.edu/386944/New_Light_on_Human_Prehistory_in_the_Arabo_Persian_Gulf_Oasis'
const yiluo = doi('10.1016/j.quaint.2019.05.025')
const liangzhu = doi('10.1073/pnas.1710516114')
export const regions = ['Sahara & Nile Valley','Persian Gulf & southern Mesopotamia','Lower Yangtze · China','Middle Yellow River · China']
export const events = [
 [0,'water','Humid Sahara',14800,5500,'Rain returns to the Sahara','Less dust reached the Atlantic off Mauritania during the African Humid Period. Drier conditions interrupted it during the Younger Dryas. Local lakes and pastures could disappear centuries apart across this vast area.','deMenocal et al. (2000)',doi('10.1016/S0277-3791(99)00081-5')],
 [0,'village','Desert withdrawal',7250,5450,'Families leave parts of the desert','Many camps in the Egyptian Sahara fell out of use. Some groups may have moved toward the Nile. Archaeology also points to refuges in higher ground and routes south into Sudan.','Kuper & Kröpelin (2006)',doi('10.1126/science.1130989')],
 [0,'city','Hierakonpolis',5450,5150,'Homes cluster beside the Nile','At Hierakonpolis in Upper Egypt, homes shifted from scattered locations near the desert edge toward denser settlement by the floodplain. The phase began around 3500 or 3400 BCE. Did new families arrive, or did nearby households move closer?','The origins of urban society · §4.3',doi('10.1017/CBO9781139942119.006')],
 [1,'water','Marine advance',12000,6000,'The Gulf plain changes character','Sediment cores contain mud from increasingly brackish and marine environments above older river deposits. This long transition included faster advances across low ground. The date the sea reached any one site depended on its height.','Rose (2010) · p. 854',rose],
 [1,'village','Coastal sites',7500,6500,'More sites appear by the new coast','Rose reports an increase from about ten to over sixty known sites around the Gulf. Some people may have moved from the flooded plain. Submergence also makes older sites harder to find.','Rose (2010) · pp. 863–864',rose],
 [1,'city','Uruk',5550,5050,'Uruk expands in southern Iraq','Uruk grew rapidly during the later fourth millennium BCE. By around 3200 BCE, urban life included large public buildings and written accounts. The earlier rise in Gulf coastal sites preceded this expansion by roughly a millennium.','The birth of the state · Cambridge','https://www.cambridge.org/core/books/worlds-of-the-indian-ocean/birth-of-the-state/B1C0C980A44DFF3EC38C4FFBBA0F7D12'],
 [2,'water','Estuary erosion',10000,8000,'Rising water erodes tidal flats','A reconstruction using 344 sediment cores traces erosion at the mouth of the Yangtze during rapid sea-level rise. Around 8,000 BP the delta began building outward as river sediment accumulated.','Yangtze delta reconstruction',doi('10.1016/j.earscirev.2018.08.012')],
 [2,'water','Taihu salt marsh',7000,6500,'Salt marshes near Lake Taihu','A coastal wetland south of Taihu records salt marsh conditions. Persistent freshwater wetlands developed later, around 5,600 BP, opening different opportunities for rice farming.','South Taihu wetland record',doi('10.1016/j.palaeo.2018.03.012')],
 [2,'city','Liangzhu dams',5200,4800,'Building reservoirs at Liangzhu','Most radiocarbon dates for the high dams cluster here. Grass bundled into earthen structures helped researchers date the work. Some reservoirs were probably in place before the main urban construction phase.','Liangzhu dam chronology',liangzhu],
 [2,'city','Liangzhu city',4900,4600,'Building the city at Liangzhu','Most of the city was built in this interval. The walled area covered about 300 hectares. This phase falls later than the main interval of settlement concentration beside the Nile shown above.','Liangzhu urban chronology',liangzhu],
 [3,'village','Yangshao growth',5440,4810,'More settlements in the Yiluo region','An archaeological survey inland along tributaries of the Yellow River records growth in the middle and late Yangshao period. Settlement counts provide clues about population, although families could move between sites within a single phase.','Yiluo survey · §5',yiluo],
 [3,'village','Early Longshan',4965,4630,'An early Longshan comparison','The survey identified 61 early Longshan sites. Differences in the length of archaeological phases make it difficult to compare raw counts. A village can also shift position several times.','Yiluo survey · §5',yiluo],
 [3,'village','Late Longshan',4380,3730,'A wider spread of Longshan sites','The survey identified 156 late Longshan sites. This later interval is considerably longer than the early phase. These findings alone cannot distinguish arrivals, local births and changes in the frequency of moves.','Yiluo survey · §5',yiluo],
 [3,'city','Erlitou region',3840,3360,'A large center at Erlitou','The band covers the main cluster of regional radiocarbon dates associated with Erlitou material. Some overlap with late Longshan. The urban center expanded to roughly 300 hectares during its later phases. The dates do not specify a founding year.','Yiluo survey · §5',yiluo]
].map(([region,type,label,older,younger,title,note,source,href])=>({region,type,label,older,younger,title,note,source,href}))
export const full=[15000,0], focus=[9000,3000]
export function dateFromQuery(raw){
 return raw!==null&&raw.trim()&&Number.isFinite(+raw)?Math.max(0,Math.min(full[0],Math.round(+raw/5)*5)):5300
}
export function extent(event,[start,end]){
 const a=Math.min(event.older,start),b=Math.max(event.younger,end)
 return a<=b?null:{left:100*(start-a)/(start-end),width:100*(a-b)/(start-end)}
}
export const activeAt=t=>events.filter(e=>e.older>=t&&e.younger<=t)
export const n=t=>t.toLocaleString('en-US')
export const civil=t=>t>1950?(t-1950)+' BCE':t===1950?'around 1 CE':(1950-t)+' CE'
const bp=t=>n(t)+' BP'
const span=e=>n(e.older)+'–'+bp(e.younger)
const types={water:'Water & climate',village:'Settlement',city:'Cities & public works'}
const $=id=>document.getElementById(id)
function button(text,fn){
 const b=document.createElement('button')
 b.type='button'
 b.textContent=text
 b.onclick=fn
 return b
}
export function launch(){
 let age=dateFromQuery(new URLSearchParams(location.search).get('age'))
 let selected=activeAt(age).find(e=>e.type==='city')||activeAt(age)[0]
 let windowBP=full
 let water,low
 let rows=[]
 const percent=t=>100*(windowBP[0]-t)/(windowBP[0]-windowBP[1])
 const cursor=$('cursor')
 function linkDate(){
  const url=new URL(location.href)
  url.searchParams.set('age',String(age))
  if(location.href!==url.href)history.replaceState(null,'',url)
 }
 function pick(e){
  selected=e
  if(!activeAt(age).includes(e)){
   const center=(Math.min(windowBP[0],e.older)+Math.max(windowBP[1],e.younger))/2
   age=5*Math.round(center/5)
  }
  update(true)
  linkDate()
  if(window.matchMedia('(max-width: 960px)').matches){
   $('evidence').scrollIntoView({block:'nearest'})
  }
 }
 function build(range){
  windowBP=range
  const [start,end]=range
  $('whole').setAttribute('aria-pressed',range===full)
  $('narrow').setAttribute('aria-pressed',range===focus)
  if(age>start||age<end)age=5300
  cursor.max=start-end
  $('ticks').replaceChildren()
  for(let i=0;i<=5;i++){
   const label=document.createElement('span')
   const date=start-i*(start-end)/5
   label.textContent=date?String(date/1000)+'k':'0'
   label.style.left=i*20+'%'
   $('ticks').append(label)
  }
  $('bands').replaceChildren()
  rows=[]
  regions.forEach((region,index)=>{
   const group=document.createElement('div')
   group.className='region'
   group.setAttribute('role','group')
   group.setAttribute('aria-label',region)
   const heading=document.createElement('h3')
   heading.textContent=region
   group.append(heading)
   for(const e of events.filter(item=>item.region===index)){
    const box=extent(e,range)
    if(!box)continue
    const b=button('',()=>pick(e))
    b.className='entry '+e.type
    b.title=e.title+' · '+span(e)
    b.setAttribute('aria-label',e.label+' · '+types[e.type]+' · '+span(e))
    const name=document.createElement('span')
    name.textContent=e.label
    const lane=document.createElement('span')
    const bar=document.createElement('i')
    bar.style.left=box.left+'%'
    bar.style.width=box.width+'%'
    bar.classList.toggle('cut',e.older>start)
    lane.append(bar)
    b.append(name,lane)
    group.append(b)
    rows.push([b,e])
   }
   $('bands').append(group)
  })
  drawSea()
  update()
 }
 function drawSea(){
  if(!water)return
  const [start,end]=windowBP
  low=Math.floor(water.sea(start)/5)*5
  const points=[[start,water.sea(start)],...water.series.filter(([t])=>t> end&&t<start).reverse(),[end,water.sea(end)]]
  const path=points.map(([t,h],i)=>(i?'L':'M')+(percent(t)*10).toFixed(2)+' '+(h/low*54+3).toFixed(2)).join('')
  $('line').setAttribute('d',path)
  $('fill').setAttribute('d',path+'L1000 60H0Z')
  $('curve').setAttribute('aria-label','Global sea level relative to present. The vertical scale runs from '+low+' m to 0 m.')
  $('curve').closest('.sea').hidden=false
 }
 function update(keepFocus=false){
  const matches=activeAt(age)
  if(!matches.includes(selected))selected=matches[0]
  $('bp').textContent=bp(age)
  $('civil').textContent=civil(age)
  cursor.value=windowBP[0]-age
  cursor.setAttribute('aria-valuetext',bp(age)+', '+civil(age))
  $('compare').style.setProperty('--position',percent(age)+'%')
  if(water){
   const h=water.sea(age)
   $('metres').textContent=water.val(h,1)+' m'
   $('seaPoint').style.top=(h/low*90+5)+'%'
  }
  for(const [button,e] of rows){
   button.classList.toggle('crossed',matches.includes(e))
   button.setAttribute('aria-pressed',e===selected)
  }
  $('atDate').textContent='At '+bp(age)
  const panel=$('matches')
  const held=keepFocus&&panel.contains(document.activeElement)
  panel.replaceChildren()
  for(const e of matches){
   const b=button(e.label,()=>pick(e))
   b.className=e.type
   b.setAttribute('aria-pressed',e===selected)
   panel.append(b)
   if(held&&e===selected)b.focus({preventScroll:true})
  }
  if(!matches.length)panel.textContent='The cursor falls between the periods shown. Move it onto a band or select a row.'
  const note=$('where').parentNode
  note.hidden=!selected
  if(selected){
   const e=selected
   $('where').textContent=regions[e.region]
   $('title').textContent=e.title
   $('interval').textContent=span(e)+' · '+civil(e.older).replace(' BCE','')+'–'+civil(e.younger)
   $('explanation').textContent=e.note
   $('publication').textContent=e.source+' →'
   $('publication').href=e.href
  }
  $('linksTitle').textContent='Explore maps at '+bp(age)
  $('africa').href='sahara.html?age='+age
  $('gulf').href='arabia.html?age='+age
  $('china').href='atlas.html?region=china&age='+age
 }
 cursor.oninput=()=>{age=windowBP[0]-Number(cursor.value);update()}
 cursor.onchange=linkDate
 $('whole').onclick=()=>build(full)
 $('narrow').onclick=()=>{build(focus);linkDate()}
 build(full)
 $('compare').hidden=false
 // The comparison and references remain available even if the curve fails.
 Promise.all([import('./time.js?pulses=1'),fetch('record.json').then(r=>r.json())]).then(([module,rec])=>{
  module.startSeries(rec)
  water=module
  drawSea()
  update()
 }).catch(()=>{$('curve').closest('.sea').hidden=true})
}
if(typeof document!=='undefined')launch()
