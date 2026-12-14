import {paint,focus,frame} from './terrain.js?atlas=3'

// Canvas encoders typically mark a PNG as 96 dpi. Replace that chunk with a
// single, CRC-checked physical pixel density before the first IDAT chunk.
function chunk(name,bytes){
 const out=new Uint8Array(12+bytes.length),v=new DataView(out.buffer)
 v.setUint32(0,bytes.length)
 out.set(new TextEncoder().encode(name),4)
 out.set(bytes,8)
 let crc=0xffffffff
 for(let i=4;i<out.length-4;i++){
  crc^=out[i]
  for(let b=0;b<8;b++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
 }
 v.setUint32(out.length-4,(crc^0xffffffff)>>>0)
 return out
}
async function tagPNG(blob,dpi,source){
 const data=new DataView(await blob.arrayBuffer())
 const phys=new Uint8Array(9),pv=new DataView(phys.buffer)
 pv.setUint32(0,Math.round(dpi/.0254))
 pv.setUint32(4,Math.round(dpi/.0254))
 phys[8]=1
 const parts=[blob.slice(0,8)]
 for(let p=8;p<data.byteLength;){
  const end=p+data.getUint32(p)+12
  if(end>data.byteLength)throw Error('Invalid PNG')
  const tag=data.getUint32(p+4)
  if(tag!==0x70485973)parts.push(blob.slice(p,end)) // pHYs
  if(tag===0x49484452){ // IHDR
   parts.push(chunk('pHYs',phys))
   parts.push(chunk('iTXt',new TextEncoder().encode('Description\x00\x00\x00\x00\x00'+source)))
  }
  p=end
 }
 return new Blob(parts,{type:'image/png'})
}

const credit=[
 'Tide Atlas © Salman Akhtar · https://kalahari00.github.io/Tide-Atlas/ · CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/',
 'GEBCO Compilation Group (2025), GEBCO 2025 Grid • doi:10.5285/37c52e96-24ea-67ce-e063-7086abc05f29',
 'Natural Earth • PB2002, Peter Bird (2003), H. Ahlenius/Nordpil and csterling, under ODC-By 1.0',
 'https://github.com/fraxen/tectonicplates  •  https://opendatacommons.org/licenses/by/1-0/'
]
function describe(o){
 const sea=(o.level>0?'+':'')+Number(o.level.toFixed(1)).toLocaleString('en-US').replace('-','−')+' m'
 const when=o.custom?'Hypothetical level':o.age<.5?'Present':Math.round(o.age).toLocaleString('en-US')+' years BP'
 const source=o.custom?'User-selected water level':o.age>=24000?'Spratt & Lisiecki (2016), NOAA/WDS':o.age>23000?'Lambeck et al. (2014) and Spratt & Lisiecki (2016)':'Lambeck et al. (2014) via Creel et al. and Fig. 4B'
 const label=when+'   ·   '+sea+' relative to present'
 const method='Tide Atlas  •  '+source+'  •  '+(o.motion&&o.age>0?'Horizontal plate motion':'Fixed terrain')+'  •  Modeled coastlines'
 if(o.oasis)return {label:'Persian Gulf · '+label,lines:['Atlas coastline · Gulf Oasis chronology, Rose (2010), doi:10.1086/657397 · '+source,...credit]}
 if(o.gate){
  const g=o.gate
  const height=v=>v==null?'dry':Number(v.toFixed(1)).toLocaleString('en-US').replace('-','−')+' m'
  const label=g.name+' · '+when+' · Ocean '+sea+' · Basin '+height(g.local)
  const setup='Scenario · '+g.setting+(g.initial!=null?' · Crest '+height(g.initial)+(g.bed!=null?' · Start '+height(g.bed):'')+' · '+g.years+' yr fill':'')+' · '+source
  return {label,lines:[setup,...credit]}
 }
 if(Number.isFinite(o.lakeHeight)){
  const model='Closed basin experiment • '+o.elapsed+' yr after isolation  ·  Lake '+o.lakeHeight.toFixed(1).replace('-','−')+' m  ·  Pacific −152.4 m'
  const detail='Tide Atlas  •  '+(o.annual?'Variable climate, means':'Steady inputs')+'  •  Rivers '+o.flux[0]+' km³/yr  •  Rain '+o.flux[1]+' mm/yr  •  Evaporation '+o.flux[2]+' mm/yr'
  return {label:model,lines:[detail,...credit]}
 }
 return {label,lines:[method,...credit]}
}
function drawCaption(c,g,o,caption){
 const ctx=c.getContext('2d'),{width,mapH,dpi}=g
 const {label,lines}=describe(o)
 ctx.resetTransform()
 ctx.fillStyle=o.gray?'#ffffff':'#faf8f2'
 ctx.fillRect(0,mapH,c.width,c.height-mapH)
 ctx.fillStyle=o.gray?'#252525':'#102839'
 const pad=dpi*.125,space=width-2*pad
 ctx.textBaseline='middle'
 if(caption){
  ctx.font='600 '+(dpi*.172)+'px Source, Georgia, serif'
  ctx.fillText(label,pad,mapH+dpi*.16,space)
  const items=[]
  if(o.level<0&&o.shelf)items.push((o.gray?'Mid-gray':'Gold')+' shows exposed shelf')
  if(o.level>0&&!o.gray)items.push('Turquoise shows flooded land')
  if(o.coast)items.push('Dashed line shows modern coast')
  if(o.boundaries)items.push('Solid lines show plate boundaries')
  if(o.rivers)items.push('Dashed channels are modeled')
  if(Number.isFinite(o.lakeHeight))items.splice(0,items.length,o.gray?'Medium gray shows shelf, light gray lake, dark rim retreat':'Teal shows lake, rust shows retreat, gold shows exposed shelf', ...(o.rivers?['Dashed channels are modeled']:[]))
  else if(o.gate&&!o.gate.marine&&o.gate.local!=null)items.push(o.gray?'Gray lake':'Teal lake')
  else if(!o.gate&&o.level< -35)items.push(o.gray?'Gray enclosed basin':'Teal enclosed basin')
  if(!items.length)items.push('Global sea level applied to modern topography')
  ctx.font='500 '+(dpi*.104)+'px DM, sans-serif'
  ctx.fillText(items.join('   ·   '),pad,mapH+dpi*.354,space)
 }
 ctx.fillStyle=o.gray?'#444444':'#364e5b'
 ctx.font='400 '+(dpi*.096)+'px DM, sans-serif'
 lines.forEach((s,i)=>ctx.fillText(s,pad,mapH+dpi*((caption?.548:.13)+.119*i),space))
 return [label,...lines,'Data sources and papers · https://kalahari00.github.io/Tide-Atlas/sources.html'].join('\n')
}
function monochrome(c){
 const ctx=c.getContext('2d')
 for(let y=0;y<c.height;y+=128){
  const img=ctx.getImageData(0,y,c.width,Math.min(128,c.height-y)),a=img.data
  for(let i=0;i<a.length;i+=4)a[i]=a[i+1]=a[i+2]=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2]
  ctx.putImageData(img,0,y)
 }
}

export function openExport(dlg,body,view,options,notice){
 const snap={...view},o={...options}
 const vp=document.getElementById('viewport')
 const aspect=vp.clientWidth/Math.max(1,vp.clientHeight)
 dlg.setAttribute('aria-label','Export map')
 body.innerHTML=`
  <button class="close" aria-label="Close export" type="button"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none"><path d="M5 5l14 14M19 5 5 19"/></svg></button>
  <h2>Export map</h2>
  <p>${describe(o).label}</p>
  <label>Map extent<select id="exFrame"><option value="view">Current view</option><option value="wide">Wide map · 2 to 1</option></select></label>
  <div style="display:flex;gap:15px"><label style="flex:1">Print width<select id="exWidth"><option value="6">6 inches</option><option value="8">8 inches</option></select></label>
  <label style="flex:1">Resolution<select id="exDPI"><option value="300">300 dpi</option><option value="600">600 dpi</option></select></label></div>
  <label>Palette<select id="exColor"><option value="color">Atlas color</option><option value="gray">Grayscale for print</option></select></label>
  <label class="choice">Date, sea level and map key<input id="exCaption" type="checkbox" checked></label>
  <hr><div role="status" aria-live="polite" id="exNote" style="color:var(--aqua);margin:10px 0"></div>
  <small>Maps include the <a href="intro.html#author">author credit</a> and <a href="sources.html">data sources</a>. Higher print resolution makes labels and lines sharper. It cannot add detail to the terrain data.</small>
  <button class="gold" type="button" id="exSave">Download PNG</button>`
 const field=id=>body.querySelector('#ex'+id),save=field('Save'),status=field('Note')
 const dimensions=()=>{
  const dpi=Number(field('DPI').value),inches=Number(field('Width').value),width=inches*dpi
  const ratio=field('Frame').value==='view'?aspect:2
  const mapH=Math.round(width/ratio),height=mapH+Math.round(dpi*(field('Caption').checked?1.16:.745))
  return {dpi,inches,width,mapH,height}
 }
 function update(){
  const g=dimensions()
  save.disabled=g.width*g.height>16777216||g.height>8192
  status.textContent=save.disabled?'Choose a wide map, a smaller width or 300 dpi to fit the browser’s image limit.':
   g.width.toLocaleString('en-US')+' × '+g.height.toLocaleString('en-US')+' px  ·  '+g.inches+' × '+(g.height/g.dpi).toFixed(2)+' in with credits'
 }
 body.querySelectorAll('select,input').forEach(s=>s.onchange=update)
 body.querySelector('.close').onclick=()=>dlg.close()
 save.onclick=async()=>{
  const g=dimensions(),caption=field('Caption').checked,gray=field('Color').value==='gray'
  const fields=body.querySelectorAll('select,input,button.gold')
  fields.forEach(s=>s.disabled=true)
  const valid=()=>dlg.open&&body.contains(save)
  const c=document.createElement('canvas')
  try{
   status.textContent='Preparing map and credits…'
   const scale=g.dpi/145,f=frame(snap,g.width/scale,g.mapH/scale)
   await Promise.all([document.fonts.ready,focus(f,true)])
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   if(!valid())return
   paint(c,f,{...o,gray},scale,(g.height-g.mapH)/scale)
   if(c.width!==g.width||c.height!==g.height)throw Error('Map data unavailable')
   const desc=drawCaption(c,g,{...o,gray},caption)
   if(gray)monochrome(c)
   const png=await new Promise(resolve=>c.toBlob(resolve,'image/png'))
   if(!png)throw Error('Encoding failed')
   const file=await tagPNG(png,g.dpi,desc)
   if(!valid())return
   const link=document.createElement('a')
   link.href=URL.createObjectURL(file)
   link.download='Tide-Atlas-'+(o.custom?'scenario':Math.round(o.age)+'BP')+'-'+Number(o.level.toFixed(1))+'m-'+g.dpi+'dpi'+(gray?'-gray':'')+'.png'
   body.append(link)
   link.click()
   link.remove()
   setTimeout(()=>URL.revokeObjectURL(link.href),60000)
   dlg.close()
   notice('PNG ready · '+g.width+' × '+g.height+' px at '+g.dpi+' dpi')
  }catch(err){
   if(valid()){
    status.textContent='The map could not be exported. Check your connection and try a smaller image.'
    fields.forEach(s=>s.disabled=false)
   }
  }finally{c.width=1;c.height=1}
 }
 update()
 dlg.showModal()
 dlg.scrollTop=0
}
