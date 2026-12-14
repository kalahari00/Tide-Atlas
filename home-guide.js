import {placePhoto} from './site-photos.js'

// The locator uses the same unprojected world raster as the atlas. The
// regional view zooms into the Old World without changing the source grid.
export function overviewBounds(group){
 return group==='studies'?{west:-9,north:72,span:164}:{west:-180,north:90,span:360}
}
export function placeMarkers(points,group,w,h){
 const {west,north,span}=overviewBounds(group)
 const r=w<470?16:19
 const placed=points.map(([lon,lat])=>{
  const x=(lon-west)*w/span,y=(north-lat)*h/(span/2)
  return {x,y,anchorX:x,anchorY:y,r}
 })
 // Spread closely spaced circles in pairs, so that both move a little.
 // Ease them back towards the real coordinates before the last passes.
 const hold=(n,max)=>Math.max(r+1,Math.min(max-r-1,n))
 for(let pass=0;pass<100;pass++){
  let worst=0
  for(const [i,a] of placed.entries()){
   if(pass<50){
    a.x+=(a.anchorX-a.x)*.09
    a.y+=(a.anchorY-a.y)*.09
   }
   for(let j=0;j<i;j++){
    const b=placed[j],dx=a.x-b.x,dy=a.y-b.y
    const d=Math.hypot(dx,dy),space=2*r+1-d
    if(space<=0)continue
    worst=Math.max(worst,space)
    const x=d?dx*space/(2*d):space/2,y=d?dy*space/(2*d):0
    a.x+=x;a.y+=y;b.x-=x;b.y-=y
   }
  }
  for(const p of placed){p.x=hold(p.x,w);p.y=hold(p.y,h)}
  if(pass>=50&&worst<.1)break
 }
 return placed
}

function navigation(){
 const menu=document.getElementById('exploreMenu')
 const close=()=>{menu.open=false}
 document.addEventListener('click',e=>{
  if(!menu.contains(e.target)||e.target.closest('a'))close()
 })
 document.addEventListener('focusin',e=>{if(!menu.contains(e.target))close()})
 menu.addEventListener('keydown',e=>{
  if(e.key==='Escape'){close();menu.querySelector('summary').focus()}
 })
}

function locator(){
 const el=id=>document.getElementById(id)
 const map=el('locator'),pins=el('locatorPins'),lines=el('leaders'),image=map.querySelector('img')
 const groups=[...el('mapChoices').children]
 const lists=[...document.querySelectorAll('.placeIndex')]
 let current,entries,markers
 function highlight(i){
  const link=entries[i]
  el('visitPin').textContent=link.textContent+' →'
  el('visitPin').href=link.getAttribute('href')
  el('pinNote').textContent=link.dataset.note
  entries.forEach((a,j)=>{
   markers[j].setAttribute('aria-pressed',String(j===i))
   a.classList.toggle('chosen',j===i)
  })
 }
 function fit(){
  const w=map.clientWidth,h=map.clientHeight
  if(!w||!h)return
  const pts=placeMarkers(entries.map(a=>[+a.dataset.lon,+a.dataset.lat]),current,w,h)
  lines.replaceChildren()
  pins.hidden=pts.length!==markers.length
  function draw(tag,attributes){
   const shape=document.createElementNS('http://www.w3.org/2000/svg',tag)
   for(const [name,val] of Object.entries(attributes))shape.setAttribute(name,val)
   lines.append(shape)
  }
  pts.forEach(({x,y,anchorX,anchorY,r},i)=>{
   const button=markers[i]
   button.style.left=x+'px';button.style.top=y+'px'
   button.style.width=button.style.height=2*r+'px'
   if(Math.hypot(x-anchorX,y-anchorY)>r*.55){
    draw('line',{x1:x,y1:y,x2:anchorX,y2:anchorY})
    draw('circle',{cx:anchorX,cy:anchorY,r:2.3})
   }
  })
 }
 function choose(group){
  current=group.dataset.index
  for(const btn of groups)btn.setAttribute('aria-pressed',String(group===btn))
  for(const list of lists)list.hidden=list.id!==current+'List'
  entries=[...el(current+'List').querySelectorAll('a')]
  const {west,north,span}=overviewBounds(current)
  Object.assign(image.style,{width:36000/span+'%',height:36000/span+'%',left:-(180+west)*100/span+'%',top:-(90-north)*200/span+'%'})
  markers=entries.map((link,i)=>{
   const b=document.createElement('button')
   b.type='button'
   b.textContent=i+1
   b.title=link.textContent
   b.setAttribute('aria-label','Preview '+link.textContent)
   b.setAttribute('aria-controls','pinReadout')
   b.onclick=()=>highlight(i)
   for(const item of [b,link]){
    const mark=on=>{
     link.classList.toggle('pinOver',on);b.classList.toggle('pinOver',on)
    }
    item.onmouseenter=item.onfocus=()=>mark(true)
    item.onmouseleave=item.onblur=()=>mark(false)
   }
   return b
  })
  pins.replaceChildren(...markers)
  fit();highlight(0)
 }
 for(const btn of groups)btn.onclick=()=>choose(btn)
 el('overview').hidden=false
 el('mapChoices').hidden=false
 el('indexHint').hidden=false
 el('regions').classList.add('interactive')
 choose(groups[0])
 if('ResizeObserver' in window)new ResizeObserver(fit).observe(map)
 else window.addEventListener('resize',fit)
}
if(typeof document!=='undefined'){
 navigation()
 locator()
 placePhoto(document.getElementById('excavation'),'abuhureyra')
}
