import {pictures,external} from './site-images.js?guides=3'
const groups={anatolia:'Anatolia & Syria',indus:'South Asia',arabia:'Arabia & the Gulf',sahara:'Green Sahara',submerged:'Submerged places',gulf:'Gulf communities',mongolia:'Green Mongolia',turkana:'Lake Turkana',doggerland:'Doggerland',bonneville:'Great Basin',altiplano:'Altiplano',kalahari:'Kalahari'}
const find=id=>pictures.find(p=>p.id===id)
const node=(tag,cls='',text='')=>{
 const el=document.createElement(tag)
 if(cls)el.className=cls
 if(text)el.textContent=text
 return el
}
function link(text,href,external=false){
 const a=node('a','',text)
 a.href=href
 if(external){a.target='_blank';a.rel='noopener noreferrer'}
 return a
}
function provenance(p){
 const author=node('span','picCredit',p.credit+' · ')
 const source=link(p.file.includes('commons.wikimedia.org')?'Wikimedia Commons':p.file.includes('nasa.gov')?'NASA':'Published figure',p.file,true)
 source.title=p.title
 author.append(source,' · ',link(p.license,p.terms,true))
 if(p.study)author.append(' · ',link('Study',p.study,true))
 return author
}
function attribution(p){
 return [p.title,p.credit,p.file,p.study,p.license+' '+p.terms,p.detail,'Source image shown in full by Tide Atlas.'].filter(Boolean).join(' · ')
}
function image(p,zoomed=false){
 const img=node('img')
 img.alt=p.caption
 img.width=p.w;img.height=p.h;img.decoding='async'
 if(!zoomed)img.loading='lazy'
 img.src=p.src
 return img
}
function preview(p,list){
 const b=node('button','picButton')
 b.type='button'
 b.setAttribute('aria-label','Enlarge image of '+p.name)
 const icon=node('span','picIcon','⤢')
 icon.setAttribute('aria-hidden','true')
 b.append(image(p),icon)
 b.onclick=()=>enlarge(p,list())
 return b
}

// Keep the modal independent of the map's export dialog and time controls.
function enlarge(start,items){
 const d=node('dialog','picViewer')
 d.setAttribute('aria-labelledby','picTitle')
 const bar=node('div','picBar')
 const position=node('span','picPosition')
 function control(label,name,fn){
  const b=node('button','',label)
  b.type='button';b.setAttribute('aria-label',name);b.onclick=fn
  bar.append(b);return b
 }
 const prev=control('←','Previous image',()=>move(-1))
 bar.append(position)
 const next=control('→','Next image',()=>move(1))
 const close=control('Close ×','Close image',()=>d.close())
 close.className='closePic';close.autofocus=true
 prev.hidden=next.hidden=items.length<2
 const body=node('div','picBody')
 d.append(bar,body)
 document.body.append(d)
 let i=items.indexOf(start)
 if(i<0){items=[start];i=0}
 function move(delta){
  i=(i+delta+items.length)%items.length
  const p=items[i]
  position.textContent=items.length>1?(i+1)+' / '+items.length:groups[p.region]
  const txt=node('div','picDescription')
  const title=node('h2','',p.name)
  title.id='picTitle';title.setAttribute('aria-live','polite')
  const src=link(p.title,p.file,true)
  src.className='picTitleLink'
  txt.append(title,node('p','',p.caption),provenance(p),src)
  if(p.detail)txt.append(node('div','picExtra',p.detail))
  const controls=node('div','picActions')
  const showMap=document.body.matches('.photoPage,.survey')||p.id.startsWith('gulf')
  const review=link(showMap?'Open on map →':'All site images →',showMap?p.page:'photos.html#'+p.id)
  const copy=node('button','','Copy credit')
  const manual=node('textarea')
  manual.readOnly=true;manual.hidden=true;manual.value=attribution(p)
  manual.setAttribute('aria-label','Image credit to copy')
  copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(manual.value);copy.textContent='Credit copied'}
   catch{manual.hidden=false;manual.focus();manual.select();copy.textContent='Select and copy'}
  }
  controls.append(review,copy)
  txt.append(controls,manual)
  const full=link('',p.src,true)
  full.className='picFull';full.title='Open image in a new tab'
  full.append(image(p,true))
  body.replaceChildren(full,txt)
  d.scrollTop=0
 }
 d.onkeydown=e=>{
  e.stopPropagation()
  if(e.target.tagName==='TEXTAREA'||e.altKey||e.metaKey||e.ctrlKey)return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
 }
 d.onclick=e=>{
  if(e.target===d){
   const r=d.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
  }
 }
 d.onclose=()=>d.remove()
 move(0);d.showModal()
}

// Called by the same selection handler as each reading note.
export function placePhoto(box,id,before=null){
 box.querySelector('.placePhoto')?.remove()
 const p=find(id==='fahienreturn'?'fahien':id)
 if(external[id]){
  const a=link('View '+external[id].name+' on Wikimedia Commons →',external[id].file,true)
  a.className='placePhoto externalPhoto'
  box.insertBefore(a,before)
  return
 }
 if(!p)return
 const fig=node('figure','placePhoto')
 if(p.h>p.w*1.12)fig.classList.add('portrait')
 const cap=node('figcaption','',p.caption+' ')
 cap.append(provenance(p))
 fig.append(preview(p,()=>p.id.startsWith('gulf')?pictures.filter(v=>v.id.startsWith('gulf')):box.id==='illustration'?pictures.filter(v=>v.region===p.region):[p]),cap)
 box.insertBefore(fig,before)
}

function card(p,getList){
 const el=node('article','picCard')
 el.id=p.id
 const txt=node('div','picMeta')
 const heading=node('h3')
 heading.append(link(p.name,p.page))
 txt.append(heading,node('p','',p.caption),provenance(p))
 el.append(preview(p,getList),txt)
 return el
}
export function startPhotos(){
 const collection=document.getElementById('picGrid')
 if(!collection)return
 if(!document.body.classList.contains('photoPage')){
  const picks=['karahantepe','mohenjodaro','kekova'].map(find)
  for(const p of picks)collection.append(card(p,()=>picks))
  return
 }
 const filters=document.getElementById('picFilters')
 const query=document.getElementById('picSearch')
 const info=document.getElementById('picCount')
 const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i')
 const region=new URLSearchParams(location.search).get('region')
 let chosen=Object.hasOwn(groups,region)?region:'',list=pictures
 const choices=Object.entries({'':'All regions',...groups})
 for(const [key,label] of choices){
  const btn=node('button','',label)
  btn.dataset.key=key
  btn.onclick=()=>{chosen=key;query.value='';update()}
  filters.append(btn)
 }
 function update(){
  const q=clean(query.value.trim())
  list=pictures.filter(p=>(!chosen||p.region===chosen||chosen==='gulf'&&p.id.startsWith('gulf'))&&clean([p.name,p.credit,p.caption,p.title,groups[p.region]].join(' ')).includes(q))
  for(const btn of filters.children)btn.setAttribute('aria-pressed',String(btn.dataset.key===chosen))
  info.textContent=list.length===1?'1 image':list.length+' images'
  collection.replaceChildren(...list.map(p=>card(p,()=>list)))
  if(!list.length){
   const clear=node('button','picReset','No images found. Clear filters')
   clear.onclick=()=>{chosen='';query.value='';update();query.focus()}
   collection.append(clear)
  }
 }
 query.oninput=update
 update()
 const more=document.getElementById('moreImages')
 for(const p of Object.values(external))more.append(link(p.name+' →',p.file,true))
 const selected=find(new URLSearchParams(location.search).get('image'))
 if(selected)enlarge(selected,list)
 const id=location.hash.slice(1)
 if(find(id))document.getElementById(id).scrollIntoView({block:'center'})
}
