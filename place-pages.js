// Keep the map, native select and keyboard navigation on the same entry.
export function step(index,delta,count){
 return count ? (index+delta+count)%count : -1
}
export function addArrows(select,box){
 const arrow='<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 10H3m6-6-6 6 6 6"/></svg>'
 const row=document.createElement('div')
 row.className='placeArrows'
 row.setAttribute('role','group')
 row.setAttribute('aria-label',select.id==='paperNumber'?'Rose’s place index':'Map selection')
 row.innerHTML='<button type="button" aria-label="Previous place">'+arrow+'Previous</button><span></span><button type="button" aria-label="Next place">Next'+arrow+'</button>'
 const count=row.querySelector('span')
 const [prev,next]=row.querySelectorAll('button')
 box.append(row)
 function update(){
  const n=select.length,i=select.selectedIndex
  count.textContent=n&&i>=0?(i+1)+' of '+n:''
  prev.disabled=next.disabled=n<2
  if(n>1){
   prev.title=select.options[step(i,-1,n)].text
   next.title=select.options[step(i,1,n)].text
  }
 }
 function turn(delta){
  if(select.length<2)return
  select.selectedIndex=step(select.selectedIndex,delta,select.length)
  select.dispatchEvent(new Event('change',{bubbles:true}))
  update()
 }
 prev.onclick=()=>turn(-1)
 next.onclick=()=>turn(1)
 row.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  turn(e.key==='ArrowLeft'?-1:1)
 }
 select.addEventListener('change',update)
 update()
 return update
}
