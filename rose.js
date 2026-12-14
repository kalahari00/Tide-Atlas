import {placePhoto} from './site-photos.js'
import {init,frame,paint,focus,clamp,json,rad} from './terrain.js?atlas=3'
import {startSeries,sea,fmt,val} from './time.js?pulses=1'
import {openExport} from './print.js?zones=1'
import {regions,themes,stageIndex,regionAt,landscapes,feeders,regionNames} from './rose-landscapes.js'
import {figureNumber,wireIndex} from './rose-compare.js?paper=3&photos=1&timeline=1'
import {addArrows} from './place-pages.js'
import {gulfWater,habitat} from './gulf-water.js'
import {phaseAt,dateLabel} from './gulf-time.js'
const $=id=>document.getElementById(id)
const vp=$('viewport'),canvas=$('gulfMap'),q=new URLSearchParams(location.search)
const stages=[
 ['I · The exposed shelf','Rainfall varied through this long interval. Rose proposes that during dry spells, groups could have moved toward springs and river valleys on the shelf.'],
 ['II · Before the sea returned','The Gulf floor lies open to view. Follow the river southeast through the low basins. A dry climate could have left some basins empty even when the ocean was far away.'],
 ['III · The sea advances','As water entered through Hormuz, low channels and depressions became arms of the sea. Farther inland, the water table could rise ahead of the coast.'],
 ['IV · A new shoreline','Coastal sites become easier to see in the archaeological record. Select Sites for examples of exchange, food and travel around the Gulf.']
]
// The fifth item is an illustrative map date. Figure 5 uses the same
// evidence windows as Gulf communities on the Arabia map instead.
const siteIds={h3:'h3',halili:'g7',abu:'g3',dosariyah:'dosariyah',ain:'g4',dalma:'dalma',marawah:'marawah'}
let gulfDates
const siteRecord=p=>gulfDates[siteIds[p[0]]]
const firstEvidence=p=>siteRecord(p).spans[0][0]
const places={
 land:regions,
 water:[
  ['pools','Gulf lake basins',53.76,26.35,18000,'Rose · p. 850, fig. 2','Rose describes a large lake basin along the Ur-Schatt. The atlas finds several separate hollows. Their outlines here depend on the water you give them. Lower the lake slider to see which hollows empty first.'],
  ['valley','Ur-Schatt valley',50.6,27.95,18000,'Rose · pp. 850, 853–854','River silt in cores points to an active valley beneath the Gulf. The dashed line tests one route across modern seabed slopes. It connects the hollows even where a real river might have ended in a lake.'],
  ['join','Tigris & Euphrates',47.47,30.97,18000,'Rose · pp. 849–850','The two rivers now meet in southern Iraq and continue as the Shatt al-Arab. Rose traces the older drainage far beyond today’s mouth. Solid reaches mark modern waterways for orientation.'],
  ['karun','Karun & Khuzestan',48.8,30.5,8750,'Rose · pp. 850, 854','The Karun brings water from the Iranian highlands. Peat in Lower Khuzestan records a marsh phase around 9,000–8,500 calendar years BP. The point locates the plain. The green layer tests possible shallow margins on the shelf separately.'],
  ['batin','Wadi Batin',46.0,28.45,18000,'Rose · pp. 849–850, fig. 2','Rose includes this Arabian drainage among the sources of the Ur-Schatt. The broad alluvial fan extending toward Kuwait records earlier flows. Its existence cannot tell us how often water reached the Gulf during the glacial low.'],
  ['springs','Bahrain springs',50.55,26.23,18000,'Rose · p. 853','Fresh water emerges through limestone near Bahrain. Rose asks whether similar springs sustained people on the exposed shelf during periods of reduced runoff. No individual ancient spring is located by this point.'],
  ['zagros','Zagros runoff',52.65,29.45,18000,'Rose · pp. 850, 853','Mountain streams could have fed the eastern side of the valley. Reduced alluvial deposits suggest less runoff between about 20,000 and 12,000 years ago.']
 ],
 sites:[
  ['h3','H3 · Kuwait',48.15,29.64,7250,'Rose · p. 864','At H3, archaeologists recovered bitumen bearing reed impressions and barnacles, a model boat and a painted boat image. They give us a glimpse of how people travelled between communities.'],
  ['halili','Halili · Bushehr',50.8,28.9,7500,'Rose · fig. 5 · Carter et al. (2006)','The Halileh area on Iran’s Bushehr Peninsula yielded pottery with connections to both Khuzestan and southern Mesopotamia. This regional marker locates the peninsula. The original H200 findspot was difficult to relocate.'],
  ['abu','Abu Khamis',49.15,27.5,7500,'Rose · fig. 5 · Drechsler (2018)','North of Jubail, surveys and test excavations at Abu Khamis produced Ubaid ceramics. Compare this part of the Arabian shore with Halili on the Iranian side.'],
  ['dosariyah','Dosariyah',49.6,26.9,7000,'Rose · fig. 5 · Drechsler (2018)','At this settlement south of Jubail, fishing and shellfish gathering accompanied animal husbandry and stone working. Ubaid pottery links local material culture to wider exchange.'],
  ['ain','Ain Qannas',49.6,25.6,7500,'Rose · p. 864','Rose highlights an earlier occupation layer beneath material associated with Ubaid pottery. This unusual sequence matters when asking whether the new settlements grew out of earlier camps.'],
  ['dalma','Dalma Island',52.31,24.51,7000,'Rose · fig. 5 and p. 864 · Beech (2002)','Dalma is one of the island sites in Rose’s final stage. Fishing and recovered date stones help describe a coastal diet. A date stone by itself does not tell us whether people cultivated a palm.'],
  ['marawah','Marawah · MR11',53.3,24.3,7500,'Rose · p. 864 · Beech et al. (2020)','Rose cites animal remains on the island as evidence for boat transport. Later work at MR11 investigated stone architecture and early pearling. Coastal households combined several ways of making a living.'],
 ],
 earlier:[
  ['qatar','Ras ‘Ushayriq',51.0,26.0,11000,'Rose · fig. 2, no. 19 · p. 857','Stone tools on the northwest side of Qatar invite comparison with the nearby shelf. Their age remains uncertain.'],
  ['barakah','Jebel Barakah',52.3,24.0,50000,'Rose · fig. 2, no. 20 · p. 857','A handaxe and scraper from western Abu Dhabi offer clues about activity near the southern margin. These surface finds lack secure dates.'],
  ['fili','Fili',56.05,25.1,50000,'Rose · fig. 2, no. 21 · p. 857','In the Hajar foothills, scatters of worked stone include tools shaped on both faces. Rose compares them with material at Faya and Jebel Barakah.'],
  ['jam','Jam-o-Riz Plain',52.1,28.0,11000,'Rose · fig. 2, no. 16 · pp. 859–860, 863','Surveyors identified several stone-working traditions along a route through the southern Zagros. Their relative ages are still uncertain.'],
  ['wutayya','Wadi Wutayya',58.5,23.6,10000,'Rose · fig. 2, no. 24 · p. 863','The Muscat region contains evidence of early Holocene camps. Rose discusses these dates together with those from Sharjah. His uncalibrated dates are separate from the atlas clock.'],
  ['faya','Jebel Faya',55.85,25.1,10000,'Rose · pp. 856–857, 863','Faya preserves several periods of occupation. Rose discusses distinctive Fasad stone points in the early Holocene. The radiocarbon ages he lists for these camps are pooled and uncalibrated. The map date is illustrative.'],
  ['iran','Izeh Plain',49.86,31.83,11000,'Rose · p. 863','In the foothills of the Zagros, a survey recorded 54 assemblages with small stone blades. Rose asks how people along these tributaries related to other groups around the Gulf. Their precise dates remain uncertain.']
 ],
 climate:[
  ['dawasir','Wadi ad Dawasir',44.8,20.5,9000,'Matter et al. (2016) · regional comparison','Sediments and freshwater shells record renewed flow along older channels during a wetter part of the Holocene. Rain in the Asir mountains supplied water far into the dry interior. This example is independent of the shelf simulation.'],
  ['mundafan','Lake Mundafan',45.32,18.57,9000,'Crassard et al. (2013) · regional comparison','Ancient lake beds in the Rub’ al Khali preserve evidence of much wetter conditions. Archaeologists found stone tools associated with different wet periods. The marker identifies the basin, without estimating its shoreline.'],
  ['sahba','Wadi Sahba',48.3,24.15,9000,'Rose · fig. 2 · Matter et al. (2016)','The Sahba drainage east of central Arabia is another example of an old river system. A gravel fan can outlast the climate that built it. A connection to a particular Gulf channel at a given date remains uncertain.'],
  ['fan','Al-Batin fan',46.5,29.1,18000,'Al-Sulaimi & Pitty (1995) · regional comparison','A broad fan of sediment extends from the valley toward Kuwait and southwestern Iraq. These deposits reveal an older drainage system. The date button shows what lay downstream during a glacial low.'],
  ['iranwet','Marshes in Khuzestan',49.0,30.55,8750,'Rose · p. 854','A rising water table changed the northern floodplain before marine conditions took over. The peat record gives evidence for local wetlands. Zoom in to compare the flat coastal plain with the mountain catchments farther east.']
 ]
}
const all=Object.values(places).flat()
const defaultLand=regions.find(p=>p[0]==='central')
let selected=all.find(p=>p[0]===q.get('place'))||(Number(q.get('age'))>=6000&&Number(q.get('age'))<=8500?places.sites[0]:defaultLand)
let group=Object.keys(places).find(k=>places[k].includes(selected))
let age=q.has('age')&&Number.isFinite(+q.get('age'))?clamp(Math.round(+q.get('age')),6000,74000):18000
if(q.has('drop')&&Number.isFinite(+q.get('drop')))$('drop').value=clamp(+q.get('drop'),0,34)
let labelBoxes=[],updatePicker
let view,ready=false,data,zones,routes,paperIndex,req,timer,play=false,last,animation,quick=false,idle,fit=true
function message(s){
 $('toast').hidden=false;$('toast').textContent=s
 clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,4400)
}
function fitView(){
 const bounds=group==='climate'?[50,25.3,18,16]:group==='earlier'?[53.1,27.7,13.4,9.7]:[51.65,27.55,14.7,9.65]
 const [lon,lat,width,height]=bounds
 const ratio=vp.clientWidth/Math.max(1,vp.clientHeight)
 view={lon,lat,span:Math.max(width,height*ratio/Math.cos(lat*rad))}
 fit=true;render()
}
function settings(){
 const water={rivers:$('rivers').checked,lakes:$('lakes').checked,marsh:$('marsh').checked,drop:+$('drop').value}
 const index=stageIndex(age)
 const study={areas:$('areas').checked,streams:$('streams').checked,opacity:+$('ink').value/100,
  index,belt:$('belt').checked,active:group==='land'?selected[0]:null,
  names:group==='land'&&!$('markers').hidden,year:zones.bands[index].age,theme:themes[index][0]}
 return {age,level:sea(age),coast:$('coast').checked,motion:false,terrain:true,shelf:true,labels:false,grid:false,
  oasis:true,water,study,annotate:(c,f,o)=>{
   landscapes(c,f,zones,o)
   gulfWater(c,f,data,o)
   feeders(c,f,routes,o)
   o.study.labelBoxes=regionNames(c,f,o)
  }}

}
function render(){
 if(!ready||req)return
 req=requestAnimationFrame(draw)
}
function flash(){
 quick=true;clearTimeout(idle);idle=setTimeout(()=>{quick=false;render()},180);render()
}
function draw(){
 req=0
 if(!vp.clientWidth||!vp.clientHeight)return
 const f=frame(view,vp.clientWidth,vp.clientHeight),o=settings()
 const d=play||quick?Math.min(1,750/f.w):Math.min(2,Math.max(1.5,devicePixelRatio),Math.sqrt(2900000/(f.w*f.h)))
 paint(canvas,f,o,d);focus(f)
 labelBoxes=o.study.labelBoxes||[]
 const idx=o.study.index
 $('pins').hidden=group==='land'&&(!o.study.areas||!o.study.opacity)
 $('inkValue').textContent=$('ink').value+'%'
 $('ink').disabled=!o.study.areas&&!o.study.belt
 $('beltNote').hidden=!o.study.belt
 $('beltNote').textContent=themes[idx][1]
 $('theme').textContent=o.study.belt?'Stage shading · '+themes[idx][0]:o.study.areas?'Five reference areas':'Atlas terrain'
 if(o.study.belt)$('theme').dataset.style=idx
 else delete $('theme').dataset.style
 $('mapStatus').textContent=group==='land'&&o.study.areas&&o.study.opacity?'Tap a region or its name':group==='sites'?'Seven localities · Figure 5':group==='earlier'?'Selected finds · Figure 2':'Reference locations'
 $('notesLink').hidden=false
 $('notesLink').textContent=selected[1]+' · Read notes ↓'
 $('pins').textContent=($('markers').hidden?'Show ':'Hide ')+(group==='land'?'labels':'pins')
 $('stage').textContent=stages[idx][0];$('situation').textContent=stages[idx][1]
 document.querySelectorAll('.stageRow button').forEach((b,i)=>b.setAttribute('aria-pressed',i===idx))
 $('age').textContent=fmt(age)+' BP';$('date').value=74000-age;$('date').setAttribute('aria-valuetext',fmt(age)+' calendar years BP')
 $('ocean').textContent='Sea '+val(o.level,1)+' m'
 $('depth').textContent=o.water.drop?o.water.drop+' m':'0 m'
 $('poolControl').hidden=!o.water.lakes&&!o.water.marsh
 const area=habitat(data,o.level,o.water.drop)
 const total=Math.round((area.lake+area.margin)/100)*100
 $('poolArea').textContent=total?'Across all layers, pools could cover about '+fmt(total)+' km², including '+fmt(Math.round(area.margin/100)*100)+' km² of shallow margins.':'No substantial pools remain at this setting.'
 $('poolArea').title='All modeled depressions, including hidden layers. Fixed modern terrain.'
 if(!play)$('start').textContent=age<=6000?'Replay':'Play'
 $('atlasLink').href='atlas.html?region=gulf&age='+age+(age<=21000?'&pulse=all':'')
 const floodAge=clamp(age,6500,15000)
 $('full').href=$('footerTimeline').href='gateways.html?scenario=oasis&age='+floodAge
 const boundary=age===floodAge?'':' at '+fmt(floodAge)+' BP'
 $('full').textContent='Explore the flooding timeline'+boundary+' →'
 $('footerTimeline').textContent='Gulf timeline'+boundary
 const arabiaAge=Math.min(21000,age)
 $('arabiaMap').href='arabia.html?age='+arabiaAge
 $('paperWide').href='arabia.html?mode=places&place=ref'+$('paperNumber').value+'&age='+arabiaAge+'#explore'
 const note=$('point').querySelector('.fullNote')
 if(note)note.href=(group==='sites'?'arabia.html?mode=shore&place='+siteIds[selected[0]]:'arabia.html?mode=places&place=ref'+figureNumber[selected[0]])+'&age='+arabiaAge+'#reader'
 $('arabiaMap').textContent='Explore all Arabia · Figure 2'+(age>21000?' at 21,000 BP':'')+' →'
 position(f)
 if(!play&&!quick){
  const url='?age='+age+'&place='+selected[0]+'&drop='+o.water.drop+location.hash
  if(url!==location.search+location.hash)history.replaceState(null,'',url)
 }
}
function syncSites(){
 const timing={future:'Later evidence · pin hidden',current:'Within the evidence range',earlier:'Earlier evidence · faded pin'}
 let current=0,earlier=0,next=null
 for(const b of $('markers').children){
  const p=places.sites[b.dataset.i],phase=phaseAt(siteRecord(p),age)
  if(phase==='current')current++
  if(phase==='earlier')earlier++
  if(phase==='future'&&(!next||firstEvidence(p)>firstEvidence(next)))next=p
  if(b.dataset.phase!==phase){
   b.dataset.phase=phase
   b.title=p[1]+' · '+timing[phase]
   b.setAttribute('aria-label',(+b.dataset.i+1)+' · '+b.title)
  }
  if(phase==='future')b.hidden=true
  if(p===selected){
   const status=$('point').querySelector('.siteTiming')
   if(status.textContent!==timing[phase])status.textContent=timing[phase]
  }
 }
 const summary=$('markers').hidden?'Site pins hidden':current+' in range · '+earlier+' earlier (faded) · '+(places.sites.length-current-earlier)+' later'
 if($('siteCount').textContent!==summary)$('siteCount').textContent=summary
 const jump=$('nextSite')
 jump.hidden=!next||$('markers').hidden
 if(next&&jump.dataset.place!==next[0]){
  jump.dataset.place=next[0]
  jump.textContent='Next · '+next[1].split(' · ')[0]+' · '+fmt(firstEvidence(next))+' BP →'
  jump.onclick=()=>{setAge(firstEvidence(next));showPlace(next,true)}
 }
}
function position(f){
 if(group==='sites')syncSites()
 if(group==='land'||$('markers').hidden)return
 const boxes=[],pins=[]
 const list=places[group]
 const buttons=[...$('markers').children].filter(b=>b.dataset.phase!=='future')
 const shownPlaces=buttons.map(b=>list[b.dataset.i])
 for(const b of buttons.sort((a,b)=>Number(b.getAttribute('aria-pressed')==='true')-Number(a.getAttribute('aria-pressed')==='true'))){
  const p=list[+b.dataset.i],x=f.x(p[2]),origY=f.y(p[3])
  let y=origY
  // Separate near neighbours on phone screens. A leader identifies the
  // regional location whenever a pin has to move.
  const clearance=f.w<600?26:30
  for(const dy of [0,clearance,-clearance,2*clearance,-2*clearance]){
   if(pins.every(([u,v])=>Math.hypot(u-x,v-origY-dy)>=clearance)&&origY+dy>14&&origY+dy<f.h-14){
    y=origY+dy;break
   }
  }
  b.style.setProperty('--leader',Math.abs(y-origY)+'px')
  b.classList.toggle('shifted',y!==origY)
  b.classList.toggle('above',y<origY)
  b.classList.toggle('crowded',y!==origY&&pins.some(([a,b])=>Math.hypot(a-x,b-origY)<clearance*.58))
  b.style.left=x+'px';b.style.top=y+'px'
  b.hidden=x<13||x>f.w-13||y<14||y>f.h-14
  if(b.hidden)continue
  pins.push([x,y])
  const active=p===selected
  b.classList.remove('hiddenLabel')
  const w=b.firstChild.offsetWidth
  let visible=false
  if(f.w>=590||active)for(const left of [x>f.w*.62,x<=f.w*.62]){
   const a=left?x-w-22:x+22,r=a+w
   if(a<2||r>f.w-2||(r>f.w-59&&y<141))continue
   if(shownPlaces.some(v=>v!==p&&Math.abs(f.y(v[3])-y)<31&&f.x(v[2])>=a-16&&f.x(v[2])<=r+16))continue
   if(boxes.some(([l,t,z])=>Math.abs(t-y)<29&&l<r+5&&z>a-5))continue
   visible=true;boxes.push([a,y,r]);b.classList.toggle('left',left);break
  }
  b.classList.toggle('hiddenLabel',!visible)
 }
}
function showPlace(p,recenter=false){
 if($('markers').hidden)$('pins').click()
 selected=p
 if(group==='earlier')paperIndex.choose(figureNumber[p[0]])
 $('pick').value=p[0];updatePicker()
 for(const b of $('markers').children)b.setAttribute('aria-pressed',places[group][b.dataset.i]===p)
 const record=group==='sites'?siteRecord(p):null
 const target=record?firstEvidence(p):p[4]
 $('point').innerHTML='<h3>'+p[1]+'</h3><small>'+p[5]+'</small><p>'+p[6]+'</p><button class="atDate">'+(record?'See evidence at ':'View at ')+fmt(target)+' BP</button>'
 if(record){
  const range=document.createElement('strong'),status=document.createElement('span'),evidence=document.createElement('p'),source=document.createElement('a')
  range.className='siteRange';range.textContent=(record.quality==='broad'?'Broad estimate':'Dated evidence')+' · '+dateLabel(record)
  status.className='siteTiming'
  evidence.className='siteEvidence';evidence.textContent=record.note+' '
  source.href=record.source;source.textContent='Dating source';evidence.append(source)
  $('point').querySelector('p').before(range,status)
  $('point').querySelector('button').before(evidence)
 }
 if(group==='land'){
  const chip=document.createElement('i');chip.className='zone';chip.style.background=p[8]
  $('point').querySelector('h3').prepend(chip)
 }
 $('point').querySelector('button').onclick=()=>{setAge(target);if($('markers').hidden)$('pins').click();if(!fit){view.lon=p[2];view.lat=p[3]}vp.scrollIntoView({block:'nearest'})}
 const closeUp=document.createElement('button')
 closeUp.className='atDate zoomTo';closeUp.textContent='Zoom here'
 closeUp.onclick=()=>{
  stop();view={lon:p[2],lat:p[3],span:group==='land'?6.5:4.2};fit=false;render()
  vp.scrollIntoView({block:'nearest'})
 }
 $('point').append(closeUp)
 if(group==='earlier'||record){
  if(!record)placePhoto($('point'),'rose'+figureNumber[p[0]],$('point').querySelector('p'))
  const link=document.createElement('a')
  link.textContent=record?'Read this site’s story on the Arabia map →':'Read the full place note →'
  link.className='fullNote'
  $('point').append(link)
 }
 if(recenter&&!fit){view.lon=p[2];view.lat=p[3]}
 render()
}
function showGroup(k,p=places[k][0],keepView=false){
 const change=['earlier','climate'].some(s=>(k===s)!==(group===s))
 group=k
 const site=k==='sites'||k==='earlier'
 for(const key of ['land','water','climate','sites'])$(key).setAttribute('aria-pressed',key==='sites'?site:key===k)
 $('whichSites').hidden=!site
 $('siteClock').hidden=k!=='sites'
 if(!site)paperIndex.open(false)
 $('laterSites').setAttribute('aria-pressed',k==='sites')
 $('olderSites').setAttribute('aria-pressed',k==='earlier')
 $('contextNote').textContent=k==='land'?'Five broad study areas drawn from modern terrain. Outlines stay fixed as the water changes. They are not boundaries of ancient settlements.':
 k==='sites'?'Each pin marks an approximate locality and fades after its evidence range. The dates tell us when people left traces here. Founding and abandonment may have happened at other times.':
 site?'Markers indicate approximate localities, not the area of a settlement. The dates give a view of the landscape. Several sites have only tentative ages.':
 'Reference places stay visible through time. They do not indicate continuous occupation or flowing water.'
 $('markers').replaceChildren();$('pick').replaceChildren()
 places[k].forEach((v,i)=>{
  const number=figureNumber[v[0]]??i+1
  $('pick').add(new Option((k==='land'?'':number+' · ')+v[1],v[0]))
  if(k==='land')return
  const b=document.createElement('button'),label=document.createElement('span')
  b.dataset.i=i;b.setAttribute('aria-label',String(number)+' · '+v[1])
  b.title=v[1];label.textContent=v[1];b.append(label,String(number))
  b.onclick=()=>showPlace(v)
  $('markers').append(b)

 })
 if(!keepView&&(change||!fit))fitView()
 showPlace(p)
}
function stop(){play=false;cancelAnimationFrame(animation);render()}
function setAge(t){stop();age=t;render()}
function tick(now){
 if(!play)return
 const elapsed=Math.min(650,now-last)
 if(elapsed>=35){
  last=now;age=Math.max(6000,age-Math.round(elapsed*(age>24000?2.6:.58)));render()
  if(age<=6000)return stop()
 }
 animation=requestAnimationFrame(tick)
}
function zoom(k){
 view.span=clamp(view.span*k,3,45);fit=false;flash()
}
function wire(){
 updatePicker=addArrows($('pick'),$('reader'))
 paperIndex=wireIndex($,id=>{
  const p=places.earlier.find(item=>item[0]===id)
  if(!p)return
  stop();showGroup('earlier',p);fitView()
  vp.scrollIntoView({block:'nearest'})
 })
 $('pins').onclick=()=>{
  const m=$('markers')
  m.hidden=!m.hidden;$('pins').setAttribute('aria-pressed',!m.hidden)
  $('pins').textContent=m.hidden?'Show pins':'Hide pins';render()
 }
 for(const b of document.querySelectorAll('.stageRow button'))b.onclick=()=>{
  setAge(+b.dataset.age)
  if(age===7500)showGroup('sites')
  else if(group==='sites'||group==='earlier')showGroup('land',defaultLand)
  if(!fit)fitView()
 }
 for(const k of ['land','water','sites','climate'])$(k).onclick=()=>{
  if(k==='land'){
   $('areas').checked=true
   if(+$('ink').value===0)$('ink').value=82
  }
  showGroup(k,k==='land'?defaultLand:places[k][0])
 }
 $('laterSites').onclick=()=>showGroup('sites')
 $('olderSites').onclick=()=>showGroup('earlier')
 $('pick').onchange=()=>showPlace(places[group].find(p=>p[0]===$('pick').value),true)
 for(const b of document.querySelectorAll('[data-place]'))b.onclick=()=>{
  const v=all.find(p=>p[0]===b.dataset.place)
  showGroup(Object.keys(places).find(k=>places[k].includes(v)),v)
  if(group==='sites')stop()
  else setAge(v[4])
  fitView();$('explore').scrollIntoView()
 }
 $('date').onpointerdown=()=>{if(play)stop()}
 $('date').oninput=()=>{setAge(74000-Number($('date').value));flash()}
 $('start').onclick=()=>{
  if(play)return stop()
  if(age<=6000)age=18000
  play=true;$('start').textContent='Pause';last=performance.now();animation=requestAnimationFrame(tick)
 }
 for(const k of ['coast','rivers','lakes','marsh','areas','belt','streams'])$(k).onchange=render
 $('ink').oninput=flash
 $('drop').oninput=flash
 $('save').onclick=()=>{stop();openExport($('modal'),$('dialogBody'),view,settings(),message)}
 $('more').onclick=()=>zoom(.68);$('less').onclick=()=>zoom(1/.68);$('reset').onclick=fitView
 let drag,origin
 canvas.onpointerdown=e=>{origin=drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!drag||drag===origin&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])<5)return
  const f=frame(view,vp.clientWidth,vp.clientHeight)
  view.lon=clamp(view.lon-(e.clientX-drag[0])/f.sx,42,60)
  view.lat=clamp(view.lat+(e.clientY-drag[1])/f.sy,17,35)
  fit=false;drag=[e.clientX,e.clientY];flash()
 }
 canvas.onpointerup=e=>{
  if(origin===drag&&drag){
   const rect=canvas.getBoundingClientRect(),f=frame(view,vp.clientWidth,vp.clientHeight)
   const x=e.clientX-rect.left,y=e.clientY-rect.top
   if($('areas').checked&&+$('ink').value>0){
    const label=labelBoxes.find(([a,b,w])=>Math.abs(a-x)<=w+3&&Math.abs(b-y)<=14)
    const p=label?regions.find(r=>r[0]===label[3]):regionAt(zones,f.lon(x),f.lat(y))
    if(p){stop();showGroup('land',p,true)}
   }
  }
  drag=origin=null
 }
 canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=origin=null}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 new ResizeObserver(()=>fit?fitView():render()).observe(vp)
}
try{
 const [,record,rivers,areas,paths,dates]=await Promise.all([init(render,message),json('record.json'),json('gulf-river.json'),json('gulf-zones.json'),json('gulf-feeders.json'),json('gulf-dates.json')])
 gulfDates=dates
 data=rivers;zones=areas;routes=paths;startSeries(record)
 wire();showGroup(group,selected);fitView()
 ready=true;draw()
 $('start').disabled=$('save').disabled=false;$('load').hidden=true
 document.fonts.ready.then(render)
}catch(err){console.error(err);$('load').textContent='Map unavailable. Reload to try again. The paper guide is below.'}
