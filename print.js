import {paint,focus,frame} from './terrain.js?atlas=3&rise=1'
import {records} from './gate-model.js?pulses=1'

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

const site='https://kalahari00.github.io/Tide-Atlas/'
const ccBy='https://creativecommons.org/licenses/by/4.0/'
const gebco='10.5285/37c52e96-24ea-67ce-e063-7086abc05f29'
const plateData='https://github.com/fraxen/tectonicplates'
const odcBy='https://opendatacommons.org/licenses/by/1-0/'
const height=v=>v==null?'dry':Number(v.toFixed(1)).toLocaleString('en-US').replace('-','−')+' m'

// At a join the interpolation uses a sample from each adjacent record.
function seaCredits(age,lines,notes){
 notes.push('BP means years before 1950. Tide Atlas interpolates global mean sea levels between samples.')
 if(age<24000)notes.push('Lambeck et al. (2014), Sea level and global ice volumes from the Last Glacial Maximum to the Holocene. https://doi.org/10.1073/pnas.1411762111')
 if(age<14250){
  lines.push('Lambeck et al. (2014) via Creel et al. (2023) · CC BY 4.0 archive · doi:10.5281/zenodo.7986160')
  notes.push('Roger Creel, Jacqueline Austermann, Robert Kopp, Nicole Khan, Torsten Albrecht and Jonathan Kingslake (2023). Global mean sea level higher than present in the Holocene, supporting code and data, v1. https://doi.org/10.5281/zenodo.7986160 · CC BY 4.0 · '+ccBy,
   'Tide Atlas uses the high-viscosity esl column of lambeck2014_holocene.txt for 0–13,979 BP and converts ages from thousands of years to years.')
 }
 if(age>13979&&age<24000){
  lines.push('Sea-level estimates from Lambeck et al. (2014), Figure 4B · doi:10.1073/pnas.1411762111')
  notes.push('The 14,250–23,000 BP segment uses approximate numerical readings from Figure 4B.')
 }
 if(age>23000){
  lines.push('Spratt & Lisiecki (2016) · NOAA/WDS study 19982 · doi:10.25921/rd66-5820')
  notes.push('R. M. Spratt and L. E. Lisiecki (11 April 2016), NOAA/WDS Paleoclimatology – Global Sea Level Reconstruction using Stacked Records from 0–800 ka. NOAA National Centers for Environmental Information, study 19982. https://doi.org/10.25921/rd66-5820',
   'https://www.ncei.noaa.gov/access/paleo-search/study/19982 · Accessed 13 December 2026. NOAA disclaims warranties. https://www.ncei.noaa.gov/metadata/geoportal/rest/metadata/item/noaa-ocean-19982/html',
   'Tide Atlas converts ages to years for the 24–330 ka subset. SeaLev_shortPC1 supplies water height. SeaLev_shortPC1_err_sig gives the associated one-standard-deviation uncertainty.',
   'Spratt and Lisiecki (2016), A Late Pleistocene sea level stack. https://doi.org/10.5194/cp-12-1079-2016 · Article © the authors, CC BY 3.0 · https://creativecommons.org/licenses/by/3.0/ · The dataset has separate NOAA use terms.')
 }
}

function lakeCredits(o,lines,notes){
 const [river,rain,evap]=o.flux
 lines.push((o.annual?'Variable climate, means':'Steady inputs')+' · Rivers '+river+' km³/yr · Rain '+rain+' mm/yr · Evaporation '+evap+' mm/yr')
 const lee=rain===521.95&&evap===788.4,zheng=rain===919.8&&evap===693.5,modern=rain===1080.4&&evap===1193.55
 if(lee||zheng||modern){
  lines.push('Climate reference · '+(lee?'Lee et al. (2008)':zheng?'Zheng et al. (2023)':'Yanagi via Lee et al. (2008) and Zheng et al. (2023)'))
  if(lee||modern)notes.push('Lee et al. (2008) · https://doi.org/10.1016/j.quaint.2007.03.021')
  if(zheng||modern)notes.push('Zheng et al. (2023) · https://doi.org/10.1029/2022PA004486')
 }
 notes.push('Tide Atlas models an isolated Sea of Japan / East Sea with a fixed Pacific level. It uses annual water balances with the selected inflow, precipitation and evaporation. Isolation and climate variability are experimental assumptions.')
}

function gateCredits(g,lines,notes){
 const id=Object.keys(records).find(k=>records[k].title===g.setting)
 const doi={gradual:'10.1016/j.earscirev.2022.103960',nicholas:'10.1016/j.quascirev.2011.09.018',rapid:'10.1016/j.margeo.2016.11.001',soulet:'10.1016/j.quascirev.2011.03.001'}[id]
 let setup='Scenario · '+g.setting
 if(doi){
  setup+=' · '+records[id].paper
  notes.push(records[id].paper+' · https://doi.org/'+doi)
 }
 if(g.initial!=null)setup+=' · Crest '+height(g.initial)+(g.bed!=null?' · Start '+height(g.bed):'')+' · '+g.years+' yr fill'
 else if(id==='gradual'&&g.crest!=null)setup+=' · Sill '+height(g.crest)+' · Head '+height(g.head??0)
 else if(g.years&&g.bed!=null)setup+=' · Start '+height(g.bed)+' · '+g.years+' yr fill'
 lines.push(setup)
 notes.push('Tide Atlas illustrates an assumed basin history. The map cannot establish flood duration or flow speed.')
 if(id==='gradual'){
  notes.push('The minimum lake level is the selected sill elevation plus the assumed water depth above it. Tide Atlas raises the level further when the ocean rises above that minimum.')
  if(g.crest===-40){
   lines.push('Sill reference · Georgievski & Stanev (2006) and Hiscott et al. (2007)')
   notes.push('Georgievski & Stanev (2006) · https://doi.org/10.1007/s00382-006-0123-y','Hiscott et al. (2007) · https://doi.org/10.1016/j.quaint.2006.11.007')
  }else if(g.crest===-30){
   lines.push('Sill comparison · Ryan et al. (2003) · Approximate boundary')
   notes.push('Ryan et al. (2003) · https://doi.org/10.1146/annurev.earth.31.100901.141249')
  }
 }
 if(id==='gulf')notes.push('Western Gulf chronology for comparison · Naderi Beni et al. (2024) · https://doi.org/10.1002/jqs.3614')
}

function describe(o){
 const sea=(o.level>0?'+':'')+height(o.level)
 const when=o.custom?'Hypothetical level':o.age<.5?'Present':Math.round(o.age).toLocaleString('en-US')+' years BP'
 const lake=Number.isFinite(o.lakeHeight),moving=o.motion&&o.age>0
 const lines=[],notes=[
  site,
  'Creative Commons Attribution 4.0 International applies to the original Tide Atlas cartography. Credit Salman Akhtar, link the license and identify changes. Third-party data retain their own terms.',
  'GEBCO Compilation Group (2025), GEBCO 2025 Grid. https://doi.org/'+gebco+' · Public domain. https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use',
  'Tide Atlas uses GEBCO via Generic Mapping Tools for terrain, shaded relief and ocean access. The model uses a one-arc-minute grid, a six-arc-minute overview and local 15-arc-second relief where available. GEBCO, IHO and IOC do not endorse this map. Unsuitable for navigation or flood planning.',
  'Natural Earth · Tom Patterson, Nathaniel Vaughn Kelso and contributors. Public domain. https://www.naturalearthdata.com/about/terms-of-use/ · Tide Atlas resamples land, lakes and Natural Earth II colors and simplifies linework.',
  'Modeled coastlines · '+(moving?'Horizontal plate motion':'Fixed terrain')+(o.boundaries?' · Modern plate boundaries':'')
 ]
 let label=when+'   ·   '+sea+' relative to present'
 if(o.regional){
  const r=o.regional
  label=r.title+' · '+label
  if(r.levels)lines.push((r.manual?'Manual test':'Illustrative levels')+' · '+r.levels)
  if(r.symbol)lines.push(r.symbol)
  lines.push(r.credit,'Regional sources and changes · '+site+r.key+'.html#sources')
  notes.push('Study markers span different periods. Lake tests use connected modern terrain, independent of ocean level.')
  for(const [title,url,note] of r.refs)notes.push(title+' · '+url+' · '+note)
 }else if(o.underwater){
  const u=o.underwater
  const selection=u.points.find(p=>p.id===u.selected)
  label='Submerged places · '+label
  lines.push('Study locations across periods · Map date applies only to the ocean')
  if(selection)lines.push('Selected · '+selection.number+' · '+selection.name+' · '+selection.period)
  lines.push('Evidence, claims and sources · '+site+'submerged.html#directory')
  notes.push('Locations are rounded and symbols may be displaced. The sea-level model cannot establish occupation or date local inundation.')
  for(const p of u.points)notes.push(p.number+' · '+p.name+' · '+p.kind+' · '+p.period+' · '+p.source+' '+p.url+' · '+p.more+' '+p.moreUrl)
 }else if(o.field){
  const s=o.field
  label=s.title+' · '+when+(s.locator?' · Modern locator only':' · '+sea+' relative to present')
  lines.push('Regional references · '+(s.only?'Dated matches':'Selected group across periods')+' · '+site+'sources.html#'+s.key)
  if(s.flow||s.modern)lines.push([s.flow?'Possible drainage from terrain':'',s.modern?'Modern river references':''].filter(Boolean).join(' · '))
  if(s.record){
   lines.push(s.record.title+' · Independent of ocean date',s.record.credit)
   notes.push(s.catalog.source,s.catalog.credit,s.catalog.license,s.catalog.units)
   if(s.record.kind==='land'){
    lines.push('Hill & LandCover6k · Bates et al. (2025) · doi:10.1371/journal.pone.0313409')
    notes.push('Dissolved land-use cells. Light ochre for occasional use, green for foraging and fishing, red for farming.')
   }
   if(s.record.kind==='bronze')lines.push('Aşınmaz, Mutlu & Zangger (2025) · doi:10.1038/s41597-025-06241-9')
   if(s.record.kind==='dates')lines.push('Near East Radiocarbon Dates · doi:10.5334/joad.90 · Sampling coverage, all periods')
  }
  if(s.lake)lines.push(s.basin+' · '+s.lake.height+' m above modern sea level · Undated terrain test')
  if(s.locator)notes.push('Older than the atlas curve. Modern coast for orientation only. No sea level is assigned.')
  notes.push('Rounded place markers. Archaeological evidence may be older or younger than this shoreline. Source links for the displayed research group:')
  for(const p of s.points)notes.push(p.name+' · '+p.period+' · '+p.source+' '+p.url+(p.moreUrl?' · '+p.more+' '+p.moreUrl:''))
 }else if(o.landscape){
  const s=o.landscape,arab=s.key==='arabia'
  label=(arab?'Arabia':'North Africa')+' · '+label
  const info=[s.flow?'Potential drainage':'',s.fan?'Alluvial study areas':'',s.low?'Depressions':'',s.modern?'Modern rivers':''].filter(Boolean)
  if(info.length)lines.push(info.join(' · '))
  if(s.shore){
   lines.push('Gulf communities · solid marks have local dates, outlines have wider ranges, faint marks are earlier'+(s.moves?' · dashed arrows show hypothetical movement':''))
   notes.push('Rose (2010), pp. 863–864 · doi:10.1086/657397 · Independent multi-period place guide · '+site+'arabia.html#shoreStory')
   notes.push('Circles · Gulf localities. Squares · survey finds. Diamonds · comparison locations. Evidence intervals, approximate locations and optional undated marks. Dating notes · '+site+'gulf-dates.json')
   for(const p of s.points)notes.push(p[1]+' · '+s.timeline.states[p[0]].phase+' · '+p[5]+' · '+p[7]+' '+p[8])
  }else if(arab)lines.push('Regional context · Rose (2010), Fig. 2 · doi:10.1086/657397')
  const lakeNames={athelah:'Umm Athelah',chad:'Chad',shati:'Shati',nubia:'West Nubia',faiyum:'Faiyum'}
  const tests=s.wet?Object.entries(s.levels).filter(([k,n])=>n>=0).map(([k,n])=>lakeNames[k]+' '+s.heights[k][n]+' m'):[]
  if(tests.length)lines.push('Lake tests relative to sea level · '+tests.join(' · '))
  if(!arab&&tests.length)notes.push('Terrain scenarios and dated windows · '+site+'sources.html#sahara-water · Chad, Armitage et al. (2015), doi:10.1073/pnas.1417655112 · Faiyum, Marks et al. (2018), doi:10.1111/bor.12251 · West Nubia, Hoelzmann et al. (2001), doi:10.1016/S0031-0182(01)00211-5 · Wadi ash Shati, Drake et al. (2018), doi:10.1016/j.quascirev.2018.09.042')
  if(!arab&&s.mode)notes.push('Regional archaeological intervals · '+site+'sahara.html#people · Population size and migration routes are not inferred from these marks.')
  if(arab&&s.wet&&s.levels.athelah>=0)lines.push('Umm Athelah · Zaki et al. (2025) · doi:10.1038/s43247-025-02224-1')
  notes.push('Terrain-derived drainage and regional reference areas are illustrative. Inland lake levels are scenarios. The ocean date does not establish the date of a deposit, lake or settlement. '+site+'sources.html#drylands')
 }else if(o.oasis){
  label='Persian Gulf · '+label
  lines.push('Gulf Oasis chronology · Jeffrey I. Rose (2010) · doi:10.1086/657397')
  notes.push('Rose, Jeffrey I. (2010). New Light on Human Prehistory in the Arabo-Persian Gulf Oasis. https://doi.org/10.1086/657397 · Article © 2010 The Wenner-Gren Foundation for Anthropological Research. Rose provides historical context. Tide Atlas calculates the coastline.')
 }else if(o.gate){
  const g=o.gate
  label=g.name+' · '+when+' · Ocean '+sea+' · Basin '+height(g.local)
  gateCredits(g,lines,notes)
 }else if(lake){
  label='Closed basin test · Year '+o.elapsed+' · Lake '+height(o.lakeHeight)+' · Pacific '+sea
  lakeCredits(o,lines,notes)
 }else{
  lines.push('Modeled coastlines · '+(moving?'Horizontal plate motion':'Fixed terrain')+(o.custom?' · User-selected water level':''))
 }
 if(o.modern){
  lines.push('Lowlands · Vernimmen (2022), GLL_DTM v2 · doi:10.5281/zenodo.7228643 · CC BY 4.0')
  lines.push('Tide Atlas adaptation · 0.01° connected cells · mean sea level · '+site+'sources.html#rise')
  notes.push('GLL_DTM v2 (Vernimmen and Hooijer, doi:10.1029/2022EF002880), combined with the GEBCO-based present mask. 0.1 m screening increments through +3 m. Coarser terrain fills gaps. Tides, levees and storm surge are omitted. Overview pixels mark locations. Unsuitable for site-level predictions.')
  label='Modern rise   ·   '+sea+' above mean sea level'+(o.level>3?'   ·   Coarse extension':'')
 }
 if(!o.custom&&!lake&&!o.field?.locator)seaCredits(o.age,lines,notes)
 lines.push('Tide Atlas cartography © Salman Akhtar · CC BY 4.0 · '+ccBy,
  'GEBCO Compilation Group (2025), GEBCO 2025 Grid · doi:'+gebco,
  'Natural Earth · Third-party terms and references · '+site+'sources.html')
 if(moving||o.boundaries){
  lines.push('Contains PB2002 data by Peter Bird (2003), Hugo Ahlenius/Nordpil and csterling · ODC-By 1.0',
   plateData+' · '+odcBy)
  notes.push('Contains information from PB2002, available under the Open Data Commons Attribution License 1.0. '+plateData+' · '+odcBy,
   'Peter Bird (2003), An updated digital model of plate boundaries. https://doi.org/10.1029/2001GC000252 · GIS conversion by Hugo Ahlenius, Nordpil. GeoJSON conversion by csterling.',
   'Tide Atlas samples 52 plate polygons at 0.1°, simplifies modern boundaries to 0.04° and transforms rotation vectors to a no-net-rotation frame. The derived plate data retain ODC-By 1.0. '+site+'PLATES.txt')
 }
 if(o.blackRivers){
  lines.push('River reference · Natural Earth · Dashed shelf routes modeled by Tide Atlas')
  notes.push('Possible down-shelf routes to the selected Black Sea lake level on modern depths. '+site+'sources.html#lake-area')
 }
 if(o.water){
  const layers=[o.water.rivers?'dashed channel':'',o.water.lakes?'lake interiors':'',o.water.marsh?'shallow margins':''].filter(Boolean)
  if(layers.length)lines.push('Hypothetical '+layers.join(', ')+(o.water.lakes||o.water.marsh?' · '+o.water.drop+' m below spill levels':''))
  notes.push('Possible environments on modern terrain, independent of occupation. Shallow water of up to 2 m is a marsh scenario. '+site+'rose.html#methods')
 }
 if(o.study){
  const s=o.study,parts=[]
  if(s.areas&&s.opacity)parts.push('Five study areas')
  if(s.belt&&s.opacity)parts.push(s.theme+' · '+s.year.toLocaleString('en-US')+' BP')
  if(s.streams)parts.push('Possible tributaries')
  if(parts.length){
   lines.push('Tide Atlas interpretation · '+parts.join(' · '))
   notes.push('Schematic regions derived independently from modern terrain. No surveyed occupation limits. Stage patterns use a fixed reference year. Dashed paths assume sufficient runoff. See '+site+'sources.html#gulf-drawings')
  }
 }
 if(o.rivers)notes.push('Natural Earth supplies modern river data. Tide Atlas models possible shelf channels using terrain slopes. The dashed courses are hypotheses.')
 return {label,lines,metadata:[label,...lines,'',...notes].join('\n')}
}

// Use the same baselines for sizing and drawing, even with the key hidden.
const creditY=(caption,index)=>(caption?.546:.132)+.123*index
function drawCaption(c,g,o,caption,description){
 const ctx=c.getContext('2d'),{width,mapH,dpi}=g
 const {label,lines}=description
 ctx.resetTransform()
 ctx.textAlign='left'
 ctx.letterSpacing='0px'
 ctx.fillStyle=o.gray?'#ffffff':'#faf8f2'
 ctx.fillRect(0,mapH,c.width,c.height-mapH)
 ctx.fillStyle=o.gray?'#252525':'#102839'
 const pad=dpi*.125,space=width-2*pad
 ctx.textBaseline='middle'
 if(caption){
  ctx.font='600 '+(dpi*.172)+'px Source, Georgia, serif'
  ctx.fillText(label,pad,mapH+dpi*.16,space)
  const items=[]
  if(o.regional?.levels)items.push('Shaded water · inland lake test')
  if(o.level<0&&o.shelf)items.push((o.gray?'Mid-gray':'Gold')+' exposed shelf')
  if(o.modern)items.push(o.gray?'Light: connected · Mid-gray: low at 0 m':'Cyan: new access · Gold: low at 0 m · Blue: coarser terrain')
  else if(o.level>0&&!o.gray)items.push('Turquoise flooded land')
  if(o.coast)items.push('Modern coast (dashed)')
  if(o.boundaries)items.push('Plate edges (solid)')
  if(o.rivers&&!o.field?.locator&&o.level<0)items.push('Modeled channels')
  if(o.field){
   const s=o.field
   if(s.locator)items.push('No ancient coastline assigned')
   if(s.record?.kind==='land')items.push(o.gray?'Light to dark: occasional, foraging, farming':'Ochre: occasional · Green: foraging · Rose: farming')
   if(s.record&&s.record.kind!=='land')items.push(s.record.kind==='dates'?'Blue grid: record counts':'Rose grid: site counts')
   if(s.lake)items.push('Lake test')
  }
  if(Number.isFinite(o.lakeHeight))items.splice(0,items.length,o.gray?'Mid-gray shelf, light gray lake, dark rim of retreat':'Teal lake, rust rim of retreat, gold exposed shelf', ...(o.rivers?['Dashed channels are modeled']:[]))
  else if(o.gate&&!o.gate.marine&&o.gate.local!=null)items.push(o.gray?'Gray lake':'Teal lake')
  else if(o.water){
   if(o.water.lakes)items.push(o.gray?'Dark pools':'Blue pools')
   if(o.water.marsh)items.push(o.gray?'Gray shallow margins':'Green shallow margins')
  }
  else if(!o.gate&&!o.landscape&&o.level< -35&&!o.oasis)items.push(o.gray?'Gray enclosed basin':'Teal enclosed basin')
  if(!items.length)items.push('Global sea level applied to modern topography')
  ctx.font='500 '+(dpi*.104)+'px DM, sans-serif'
  ctx.fillText(items.join(' · '),pad,mapH+dpi*.354,space)
 }
 ctx.fillStyle=o.gray?'#444444':'#364e5b'
 ctx.font='400 '+(dpi*.096)+'px DM, sans-serif'
 lines.forEach((s,i)=>ctx.fillText(s,pad,mapH+dpi*creditY(caption,i),space))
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
 const description=describe(o)
 const vp=document.getElementById('viewport')
 const aspect=vp.clientWidth/Math.max(1,vp.clientHeight)
 dlg.setAttribute('aria-label','Export map')
 body.innerHTML=`
  <button class="close" aria-label="Close export" type="button"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none"><path d="M5 5l14 14M19 5 5 19"/></svg></button>
  <h2>Export map</h2>
  <p>${description.label}</p>
  <label>Map extent<select id="exFrame"><option value="view">Current view</option><option value="wide">Wide map · 2 to 1</option></select></label>
  <div style="display:flex;gap:15px"><label style="flex:1">Print width<select id="exWidth"><option value="6">6 inches</option><option value="8">8 inches</option></select></label>
  <label style="flex:1">Resolution<select id="exDPI"><option value="300">300 dpi</option><option value="600">600 dpi</option></select></label></div>
  <label>Palette<select id="exColor"><option value="color">Atlas color</option><option value="gray">Grayscale for print</option></select></label>
  <label class="choice">Date, sea level and map key<input id="exCaption" type="checkbox" checked></label>
  <hr><div role="status" aria-live="polite" id="exNote" style="color:var(--aqua);margin:10px 0"></div>
  <small>Maps include the <a href="index.html#author">author credit</a> and <a href="sources.html">data sources</a>. Higher print resolution makes labels and lines sharper. It cannot add detail to the terrain data.</small>
  <button class="gold" type="button" id="exSave">Download PNG</button>`
 const field=id=>body.querySelector('#ex'+id),save=field('Save'),status=field('Note')
 const dimensions=()=>{
  const dpi=Number(field('DPI').value),inches=Number(field('Width').value),width=inches*dpi
  const ratio=field('Frame').value==='view'?aspect:2
  const mapH=Math.round(width/ratio),last=creditY(field('Caption').checked,description.lines.length-1)
  const height=mapH+Math.ceil(dpi*(last+.132))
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
   drawCaption(c,g,{...o,gray},caption,description)
   if(gray)monochrome(c)
   const png=await new Promise(resolve=>c.toBlob(resolve,'image/png'))
   if(!png)throw Error('Encoding failed')
   const file=await tagPNG(png,g.dpi,description.metadata)
   if(!valid())return
   const link=document.createElement('a')
   link.href=URL.createObjectURL(file)
   link.download='Tide-Atlas-'+(o.custom?'scenario':Math.round(o.age)+'BP')+'-'+(o.field?.locator?'modern-locator':Number(o.level.toFixed(1))+'m')+'-'+g.dpi+'dpi'+(gray?'-gray':'')+'.png'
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
