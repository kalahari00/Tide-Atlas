import {fmt,sea,val} from './time.js?pulses=1'
const $=id=>document.getElementById(id)
const lee='https://doi.org/10.1016/j.quaint.2007.03.021',zheng='https://doi.org/10.1029/2022PA004486',oba='https://doi.org/10.1029/91PA00560'
const climate=[
 {id:'lee',label:'Lee 2008',title:'Lee et al. · Glacial',values:[null,521.95,788.40],color:'#ffcd76',url:lee,
  summary:'Rain and evaporation applied. River inflow stays at your setting.',
  info:'Rain 1.43 mm/day and evaporation 2.16 mm/day. The authors could not quantify glacial runoff. This preset keeps the current river inflow.'},
 {id:'zheng',label:'Zheng 2023',title:'Zheng et al. · Glacial',values:[103.31,919.8,693.5],color:'#a9a4ff',url:zheng,
  summary:'Glacial climate means with river inflow calculated from their rainfall relation.',
  info:'Mean rain 2.52 mm/day and evaporation 1.90 mm/day. Their rounded coefficient of 0.0013 Sv per mm/day of rain gives about 103.31 km³/yr of river inflow.'},
 {id:'modern',label:'Modern',title:'Modern comparison',values:[138.76,1080.4,1193.55],color:'#f39aba',url:lee,other:zheng,
  summary:'Modern climate and runoff applied to the hypothetical closed basin.',
  info:'Yanagi’s modern estimates, as reported by Lee and Zheng. Rain 2.96 mm/day, evaporation 3.27 mm/day and river inflow 0.0044 Sv. The basin remains closed for this comparison.'}
]
const history=[
 {id:'lgm',label:'Lambeck et al. 2014',age:21000,title:'Last Glacial Maximum',url:'https://doi.org/10.1073/pnas.1411762111',info:'Ocean level about −134 m at 21,000 years BP. This global estimate leaves one passage open on the atlas grid.'},
 {id:'minimum',label:'Zheng et al. 2023',age:20000,title:'Lowest surface salinity',url:zheng,info:'Their upper-water model reaches a salinity of 20.2. This sets the date. It does not assign that salinity to the whole basin.'},
 {id:'dark',label:'Gorbarenko et al. 2021',age:17000,title:'End of dark layer 2',url:'https://doi.org/10.3389/feart.2021.647495',info:'A laminated layer formed about 23,500–17,000 years ago. This point sets the younger end of that interval.'},
 {id:'tides',label:'Wang et al. 2022',age:15000,title:'Tidal flat on the China shelf',url:'https://doi.org/10.3389/fmars.2022.863245',info:'Core SFK-1, sample OSL8. Sediment burial age 15,000 ± 2,000 years, applied at the central estimate.'},
 {id:'shelf',label:'Wang et al. 2022',age:12500,title:'A younger tidal flat',url:'https://doi.org/10.3389/fmars.2022.863245',info:'Core SFK-1, sample OSL6. Sediment burial age 12,500 ± 1,000 years.'},
 {id:'tsushima',label:'Oba et al. 1991',age:10000,title:'Warm Tsushima water returns',url:oba,info:'Oki Ridge sediment indicates warm water returning near this date. The strait could have opened earlier.'},
 {id:'currents',label:'Oba et al. 1991',age:8000,title:'Modern circulation emerges',url:oba,info:'The authors placed the emergence of broadly modern current conditions at about 8,000 years ago.'},
 {id:'shell',label:'Zhang et al. 2022',age:4966,title:'Yellow Sea foraminifera',url:'https://doi.org/10.3389/feart.2022.889268',info:'Core H10, a sample at 12–13 cm. Its calibrated age dates the sample, not initial flooding.'},
 {id:'korea',label:'Lee et al. 2008',title:'Korea Strait at −130 m',level:-130,gate:'tsushima',url:lee,info:'The paper considers a possible open western channel. The one-minute atlas grid closes it at this level. The displayed date is the atlas match.'}
]
const source=(entry)=>'<a href="'+entry.url+'" target="_blank" rel="noopener">Source</a>'+(entry.other?' · <a href="'+entry.other+'" target="_blank" rel="noopener">Runoff source</a>':'')
const dot=p=>'<i class="studyDot" style="--tint:'+p.color+'"></i>'
const cards=()=>climate.map(p=>'<div><button data-pick="'+p.id+'">'+dot(p)+p.title+'</button><p>'+p.info+'</p>'+source(p)+'</div>').join('')
export function setupPapers(api){
 let chosen=climate[0],point=null,previous='',tag=''
 const modal=$('modal'),body=$('dialogBody')
 const jump=()=>{
   const top=$('viewport').getBoundingClientRect().top
   if(top<0||top>innerHeight/2)document.querySelector('.work').scrollIntoView({block:'start'})
   document.querySelector('.settings').scrollTop=0
 }
 function use(p){
   if(!p)return
   if(modal.open)modal.close()
   if(p.values){
     chosen=p;api.climate(p.values)
   }else{
     point=p;api.history(p)
   }
   previous='';jump()
 }
 function apply(id){use([...climate,...history].find(p=>p.id===id))}
 $('climatePresets').innerHTML=climate.map(c=>'<button data-pick="'+c.id+'" title="'+c.info+'">'+dot(c)+c.label+'</button>').join('')
 $('paperGrid').innerHTML=cards()
 const sliders=['rivers','rain','evap']
 for(const [i,id] of sliders.entries()){
   const slider=$(id),box=document.createElement('div')
   box.className='dotRange'
   slider.before(box);box.append(slider)
   for(const c of climate){
    if(c.values[i]===null)continue
    const b=document.createElement('button')
    b.className='settingDot';b.style.setProperty('--pos',c.values[i]/Number(slider.max));b.style.setProperty('--tint',c.color)
    b.dataset.pick=c.id;b.title=c.label+' · '+slider.labels[0].firstChild.nodeValue.trim()+' '+fmt(c.values[i],2)+(i?' mm/yr':' km³/yr')
    b.setAttribute('aria-label','Apply '+b.title);box.append(b)
   }
 }
 $('restoreBudget').addEventListener('click',()=>{chosen=climate[0];previous=''})
 const links=$('timeLinks')
 function dates(){
   const graph=$('graph'),w=graph.clientWidth,h=graph.clientHeight
   if(!w||!h||!graph.coords)return
   const {left,right,past,recent,y,lo,hi}=graph.coords
   const k=[w,h,left,right,past,recent,lo,hi].join('/')
   if(k===tag)return
   tag=k;links.replaceChildren()
   let prior=-99
   for(const p of history){
    if(p.age==null||p.age>past||p.age<recent)continue
    const height=sea(p.age)
    if(height<lo||height>hi)continue
    const x=left+(right-left)*(past-p.age)/(past-recent)
    if(x-prior<25)continue
    prior=x
    const b=document.createElement('button')
    b.className='timeDot';b.dataset.pick=p.id;b.title=p.title+' · '+fmt(p.age)+' BP · '+p.label
    b.setAttribute('aria-label',b.title);b.style.left=x+'px';b.style.top=y(height)+'px'
    links.append(b)
   }
 }
 function update(budget,age,level){
   links.hidden=budget
   if(!budget)dates()
   if(chosen&&chosen.values.some((a,i)=>a!=null&&Math.abs(a-Number($(sliders[i]).value))>.002))chosen=null
   if(point&&(point.age!=null?age!==point.age:Math.abs(level-point.level)>.0001))point=null
   const id=[budget,chosen?.id,point?.id,point?.age,point?.title].join('/')
   if(id===previous)return
   previous=id
   $('citation').innerHTML=chosen?chosen.summary+' '+source(chosen):'Custom inputs. Select a colored dot to load the study settings.'
   for(const b of document.querySelectorAll('.climatePresets button,.settingDot'))b.setAttribute('aria-pressed',String(b.dataset.pick===chosen?.id))
   $('dated').hidden=!point
   if(point)$('dated').innerHTML='<strong>'+point.title+' · '+point.label+'</strong> '+point.info+' '+source(point)
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)apply(b.dataset.pick)})
 function open(mode){
   if(!modal.open)modal.showModal()
   modal.setAttribute('aria-label','Paper settings')
   body.innerHTML='<button class="close" id="closePapers" aria-label="Close paper settings">×</button><h2>Paper settings</h2><div class="groups">'+[['model','Climate'],['date','Dates & levels'],['cores','Samples']].map(([id,n])=>'<button aria-pressed="'+(mode===id)+'" data-group="'+id+'">'+n+'</button>').join('')+'</div><div id="paperBody"></div>'
   $('closePapers').onclick=()=>modal.close();modal.scrollTop=0
   body.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>open(b.dataset.group))
   const target=$('paperBody')
   if(mode==='model'){
     target.innerHTML='<p>Select a climate to load the values below. Each experiment holds the Pacific at −500 ft. The closed basin and the optional annual fluctuations are atlas assumptions.</p><div class="paperGrid">'+cards()+'</div><button class="shade" id="goAral">Explore the shrinking Aral Sea</button>'
     $('goAral').onclick=()=>{modal.close();location.hash='aral';$('aral').scrollIntoView()}
   }else if(mode==='date'){
     target.innerHTML='<p>Choose a reference to set the map. Dated points use the atlas sea-level curve. A proxy or event date alone cannot tell us when a strait opened.</p>'+history.map(p=>'<button class="sample" data-pick="'+p.id+'"><span><b>'+p.title+'</b><small>'+p.label+'</small></span><strong>'+(p.age?fmt(p.age)+' BP':val(p.level)+' m')+'</strong></button>').join('')
   }else showCores(target)
 }
 let data
 async function showCores(target){
   target.innerHTML='<p>Loading dated samples…</p>'
   try{
    data??=await Promise.all(['cores.json','shelf.json?pulses=1'].map(f=>fetch(f).then(r=>r.json()))).then(l=>l.flat())
    if(!$('paperBody')||$('paperBody')!==target)return
    target.innerHTML='<p>Choose a sample to set its age on the map. The atlas supplies sea level. Water temperature and shell chemistry are independent evidence.</p><label>Published core<select id="which">'+data.map((d,i)=>'<option value="'+i+'">'+d.id+' · '+(d.area||d.variable)+'</option>').join('')+'</select></label><div id="obs"></div>'
    const display=()=>{
     const d=data[+$('which').value],obs=$('obs')
     let title=d.id
     const credit=d.dataDOI?d.citation+' <a target="_blank" rel="noopener" href="https://doi.org/'+d.dataDOI+'">Data</a> · <a href="https://doi.org/'+d.studyDOI+'" target="_blank" rel="noopener">Paper</a> · <a href="'+d.licenseURL+'" target="_blank" rel="noopener">'+d.license+'</a>'+(d.ageDOI?'<br>'+d.ageCitation+' <a href="https://doi.org/'+d.ageDOI+'" target="_blank" rel="noopener">Ages</a>':'')+'<br>Selected through 21 ka. Ages converted to years BP.':d.source+' · '+source(d)+' · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Selected dates and sample details.'
     const attribution=(d.copyright?' '+d.copyright:'')+' <a href="sources.html#cores">Core data and credits</a>'
     obs.innerHTML='<p class="coreDetails">'+d.lat+'° N · '+d.lon+'° E</p><p>'+ (d.notes||d.summary+' '+d.ageNote)+'</p><details><summary>Sources and data credits</summary><p>'+credit+attribution+'</p></details>'
     const entries=d.points?d.points.map(([age,v])=>({age,info:d.variable+' '+fmt(v,4)+' '+d.unit})):d.samples.map(s=>({age:s.years,info:s.detail+' · '+(Array.isArray(s.depthM)?s.depthM.join('–'):s.depthM)+' m below seabed'+(s.uncertaintyYears?' · ±'+fmt(s.uncertaintyYears)+' years':s.range?' · '+s.range.map(v=>fmt(v)).join('–')+' BP':'')}))
     for(let {age,info} of entries.sort((a,b)=>b.age-a.age)){
       const btn=document.createElement('button');btn.className='sample';btn.innerHTML='<span>'+info+'</span><strong>'+fmt(age)+' BP</strong>'
       btn.onclick=()=>use({title,label:fmt(age)+' BP',age,info:info+'. The map uses the sample age.'+attribution,url:d.url||'https://doi.org/'+d.dataDOI})
       obs.append(btn)
     }
    }
    $('which').onchange=display;display()
   }catch(e){target.innerHTML='<p>Sample records could not be loaded. Reopen this tab to retry.</p>';console.error(e)}
 }
 $('papers').disabled=false;$('papers').onclick=()=>{api.pause();open('model')}
 $('browse').onclick=()=>{api.pause();open('cores')}
 return {apply,update}
}
