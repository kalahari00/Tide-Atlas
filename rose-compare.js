// Local comparison with J. I. Rose (2010), Current Anthropology 51,
// figs. 2 & 5, pp. 852, 859. doi:10.1086/657397. No source artwork ships
// with Tide Atlas. Only verified JPEGs are decoded. No PDF code runs.
export async function readPanels(file){
 return readFigure(file,5,859,107090,'071349ba9689f33d3fb36983832929f8b0b5c430fb340c84925915ab1038d882')
}
export async function readRegion(file){
 const image=await readFigure(file,2,852,258103,'1219c7e110b09969e8e1aeadf3db6a9f774591da6d8e60164462d0f9b551b61a')
 try{return registerRegion(image)}
 finally{image.close?.()}
}
async function readFigure(file,number,page,figureBytes,figureSHA){
 const otherEdition='Figure '+number+' was not found in this edition. Choose the 35-page Rose (2010) PDF with page '+page+'.'
 if(!file||file.size<figureBytes||file.size>8*1024*1024)throw Error('Choose the Rose (2010) PDF, up to 8 MB.')
 if(!globalThis.crypto?.subtle)throw Error('The private comparison needs a secure connection to verify the figure.')
 const bytes=new Uint8Array(await file.arrayBuffer())
 if(String.fromCharCode(...bytes.subarray(0,5))!=='%PDF-')throw Error('Choose a PDF of the Rose paper.')
 // The PDF may have different metadata. Only the original JPEG needs to
 // match. Bound digest work even for a malformed file.
 let attempts=0
 for(let i=bytes.indexOf(255);i>=0&&i+figureBytes<=bytes.length;i=bytes.indexOf(255,i+1)){
  if(bytes[i+1]!==216||bytes[i+2]!==255||bytes[i+figureBytes-2]!==255||bytes[i+figureBytes-1]!==217)continue
  if(++attempts>12)break
  const sample=bytes.subarray(i,i+figureBytes)
  const digest=await crypto.subtle.digest('SHA-256',sample)
  const hash=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')
  if(hash!==figureSHA)continue
  const jpeg=new Blob([sample],{type:'image/jpeg'})
  if(typeof createImageBitmap==='function')return createImageBitmap(jpeg)
  const img=new Image(),url=URL.createObjectURL(jpeg)
  try{
   img.src=url
   await img.decode()
   const canvas=document.createElement('canvas')
   canvas.width=img.naturalWidth;canvas.height=img.naturalHeight
   canvas.getContext('2d').drawImage(img,0,0)
   return canvas
  }finally{URL.revokeObjectURL(url)}
 }
 throw Error(otherEdition)
}

// Panel frame origins within the 1241 × 874 source. The same approximate
// registration is used for all four panels so the timeline cannot drift.
// Separate longitude and latitude scales come from a robust fit of the
// Stage IV shore to Natural Earth 1:10m. The drawing is schematic. Local
// discrepancies can span tens of kilometres, especially near the delta.
const origins=[[0,0],[670,0],[0,453],[672,456]]
export function drawPanel(ctx,f,image,idx,alpha){
 if(!image||!Number.isInteger(idx)||!origins[idx]||!Number.isFinite(alpha)||alpha<=0)return
 const [x,y]=origins[idx]
 const lon=u=>47.58+u/54.31,lat=v=>30.42-v/54.43
 // Trim each frame line and its external caption. Keep the diagram intact.
 const west=f.x(lon(2)),east=f.x(lon(566)),north=f.y(lat(2)),south=f.y(lat(372))
 ctx.save()
 try{
  ctx.globalAlpha=Math.min(1,alpha)
  ctx.imageSmoothingEnabled=true
  ctx.drawImage(image,x+2,y+2,564,370,west,north,east-west,south-north)
 }finally{ctx.restore()}
}

// Figure 2 has a different projection. Rectify its map body once on
// selection, including the internal key but excluding the printed site list.
// This approximate fit to Natural Earth 1:10m uses a linear map plus small
// quadratic corrections for curvature across Arabia. Numbers identify areas
// in the paper. They do not supply coordinates for individual sites.
// Hit targets are centres of printed numerals in the verified JPEG,
// never coordinates of archaeological sites. The lookup uses the number
// and column of the corresponding entry beneath the map in the user's PDF.
const numberTargets=[
 [473,50,'Shanidar Cave'],[540,121,'Bisitun'],[531,142,'Warwasi'],[532,159,'Kobeh'],
 [544,145,'Ghar-e-Khar'],[554,162,'Yafteh Cave'],[564,161,'Gar Arjeneh'],[616,192,'Kunji'],
 [618,253,'Izeh Plain'],[738,330,'Sarab Syah'],[758,334,'Qaleh Bozi'],
 [721,358,'Ghar-e-Boof'],[796,389,'Eshkaft-i-Gavi'],[821,417,'Bab Anar'],[831,432,'Jahrom'],
 [802,440,'Jam-o-Riz Plain'],[997,503,'Kuhestak'],[1097,515,'Konarak'],[733,518,'Ras ‘Ushayriq'],
 [798,594,'Jebel Barakah'],[920,524,'Fili'],[918,540,'Jebel Faya Rockshelter'],
 [922,555,'Nad al-Thamam'],[996,607,'Wadi Wutayya'],[986,687,'Haushi-Huqf'],[976,780,'Ad Duqm'],
 [844,839,'Nejd Plateau'],[750,904,'Mahra'],[685,879,'Wadi Wa’shah'],[618,926,'Hadramaut'],
 [555,942,'Shabwa'],[487,980,'‘Asir-Yemeni Highlands'],[454,986,'Shi’bat Dihya and Tihama'],
 [499,796,'Faw Fell assemblage'],[378,760,'Western Province'],[478,714,'Dawasir and Tathlith'],
 [503,636,'Saffaqah and Riyadh'],[655,614,'Yabrin and Wadi Sahba'],[408,502,'Northern Province'],
 [112,236,'Skhul and Qafzeh']
]
const columns=[
 [0,215,[1059,1105,1155,1205,1254,1304,1353,1403,1452,1502,1551,1615]],
 [215,514,[1059,1105,1155,1205,1254,1304,1353,1403,1452,1522,1571,1615]],
 [514,799,[1059,1105,1155,1205,1254,1344,1393,1443,1532,1615]],
 [799,1127,[1059,1147,1236,1285,1335,1404,1473,1523,1572,1615]]
]
export const keyEntries=numberTargets.map(([u,v,name],index)=>{
 const a=(u-580)/500,b=(v-530)/500
 const lon=32.33816+u/38.43696-.000528*v-.07559*a*b
 const lat=38.3624-v/42.49464-.0005314*u-.030626*a*a-.607756*b*b
 const col=index<11?0:index<22?1:index<31?2:3
 const row=index-[0,11,22,31][col],[x,right,ys]=columns[col]
 return {number:index+1,name,lon,lat,x,y:ys[row]-1059,w:right-x,h:ys[row+1]-ys[row]}
})
export function numberAt(f,x,y){
 let best,distance=Math.max(17,f.sx*.24)
 for(const item of keyEntries){
  const d=Math.hypot(f.x(item.lon)-x,f.y(item.lat)-y)
  if(d<distance){best=item;distance=d}
 }
 return best
}
const region={west:31.8,east:61.6,south:12.2,north:37.6}
function registerRegion(image){
 const src=document.createElement('canvas')
 src.width=image.width;src.height=1055
 const from=src.getContext('2d')
 from.drawImage(image,0,0)
 const rgb=from.getImageData(0,0,src.width,src.height).data
 const out=document.createElement('canvas')
 const w=out.width=1490,h=out.height=1270,stride=4*src.width
 const to=out.getContext('2d'),raster=to.createImageData(w,h),pixels=raster.data
 const {west,east,south,north}=region
 for(let j=0,k=0;j<h;j++){
  const lat=north-(north-south)*(j+.5)/h
  for(let i=0;i<w;i++,k+=4){
   const lon=west+(east-west)*(i+.5)/w
   // Invert the fitted pixel-to-world equations by fixed-point iteration.
   let u=(lon-32.33816)*38.43696,v=(38.3624-lat)*42.49464
   for(let n=0;n<4;n++){
    const a=(u-580)/500,b=(v-530)/500
    u=(lon-32.33816+.000528*v-.07559*a*b)*38.43696
    v=(38.3624-lat-.0005314*u-.030626*a*a-.607756*b*b)*42.49464
   }
   if(u<6||u>=1124||v<2||v>=1053)continue
   const x=Math.floor(u),y=Math.floor(v),p=y*stride+4*x
   const dx=u-x,dy=v-y
   // The source is monochrome. Interpolate its intensities for legible text.
   const a=rgb[p]*(1-dx)+rgb[p+4]*dx,b=rgb[p+stride]*(1-dx)+rgb[p+stride+4]*dx
   pixels[k]=pixels[k+1]=pixels[k+2]=a*(1-dy)+b*dy
   pixels[k+3]=255
  }
 }
 to.putImageData(raster,0,0)
 const key=out.key=document.createElement('canvas')
 key.width=image.width;key.height=image.height-1059
 key.getContext('2d').drawImage(image,0,-1059)
 return out
}

export function drawRegion(ctx,f,image,alpha){
 if(!image||!Number.isFinite(alpha)||alpha<=0)return
 const {west,east,south,north}=region,x=f.x(west),y=f.y(north)
 ctx.save()
 try{
  ctx.globalAlpha=Math.min(1,alpha)
  ctx.imageSmoothingEnabled=true
  ctx.drawImage(image,x,y,f.x(east)-x,f.y(south)-y)
 }finally{ctx.restore()}
}

// This canvas is separate from the atlas renderer and the export pipeline.
// Keep decoded images in memory only, and release both on Remove PDF.
export function comparisonUI($,change,stop,move){
 let panels=null,regionImage=null,mode=0,pending=0
 const surface=$('paperMap'),entry=$('citationRow'),picker=$('paperNumber')
 let current=keyEntries[18]
 for(const {number,name} of keyEntries)picker.add(new Option(number+' · '+name,number))
 function cite(item){
  if(!item||!regionImage)return
  current=item
  picker.value=String(item.number)
  entry.width=item.w;entry.height=item.h
  entry.setAttribute('aria-label',item.name+' · Figure 2, entry '+item.number+' · see page 852 for the reference')
  entry.getContext('2d').drawImage(regionImage.key,item.x,item.y,item.w,item.h,0,0,item.w,item.h)
 }
 function locate(){
  if(mode!==2)return
  stop();move(current.lon,current.lat)
 }
 picker.onchange=()=>{cite(keyEntries[+picker.value-1]);locate()}
 $('locateNumber').onclick=locate
 const status=s=>$('pdfStatus').textContent=s
 function show(next){
  stop()
  mode=next
  surface.hidden=!mode
  $('paperKey').hidden=mode!==2
  if(mode===2)cite(current)
  $('fig5').setAttribute('aria-pressed',mode===5)
  $('fig2').setAttribute('aria-pressed',mode===2)
  $('paperChoice').hidden=!panels&&!regionImage
  if(mode)status(mode===5?'Figure 5 · p. 859. Choose a stage above the map.':'Figure 2 · p. 852. Tap a printed number or choose one below the map to see its reference.')
  change()
 }
 function close(){
  $('private').hidden=true
  $('compare').setAttribute('aria-expanded','false')
  $('compare').textContent='Compare PDF'
  if(mode)show(0)
 }
 function release(){
  panels?.close?.()
  panels=null;regionImage=null
  surface.width=surface.height=1
  entry.width=entry.height=1
  current=keyEntries[18]
 }
 $('compare').onclick=()=>{
  if(!$('private').hidden){close();return}
  stop()
  $('private').hidden=false
  $('compare').setAttribute('aria-expanded','true')
  $('compare').textContent='Close comparison'
  if(panels||regionImage)show(panels?5:2)
 }
 $('paper').onchange=async()=>{
  const file=$('paper').files[0]
  $('paper').value=''
  if(!file)return
  const attempt=++pending
  status('Checking the figures on this device…')
  const [a,b]=await Promise.allSettled([readPanels(file),readRegion(file)])
  if(attempt!==pending){a.value?.close?.();return}
  if(!a.value&&!b.value){status(a.reason.message);return}
  release()
  panels=a.value;regionImage=b.value
  $('fig5').disabled=!panels;$('fig2').disabled=!regionImage
  $('chooseFile').hidden=true
  if(!$('private').hidden)show(panels?5:2)
 }
 $('fig5').onclick=()=>show(5)
 $('fig2').onclick=()=>show(2)
 $('forget').onclick=()=>{
  pending++;release()
  $('chooseFile').hidden=false
  show(0);status('PDF removed. Choose the original 35-page edition to compare again.')
 }
 function opacity(){
  $('paperPercent').textContent=$('paperOpacity').value+'%'
  surface.style.opacity=$('paperOpacity').value/100
 }
 $('paperOpacity').oninput=opacity
 opacity()
 return {
  get mode(){return mode},
  close,
  stage(){if(mode===2&&panels)show(5)},
  pick(f,x,y){
   if(mode!==2||+$('paperOpacity').value===0)return
   const hit=numberAt(f,x,y)
   if(hit){stop();cite(hit);move()}
  },
  paint(f,dpr,index){
   if(!mode)return
   const width=Math.round(f.w*dpr),height=Math.round(f.h*dpr)
   if(surface.width!==width)surface.width=width
   if(surface.height!==height)surface.height=height
   const c=surface.getContext('2d')
   c.setTransform(dpr,0,0,dpr,0,0)
   c.clearRect(0,0,f.w,f.h)
   if(mode===5)drawPanel(c,f,panels,index,1)
   else{
    drawRegion(c,f,regionImage,1)
    // The halo identifies a label on the paper, never an excavation limit.
    c.beginPath()
    c.arc(f.x(current.lon),f.y(current.lat),Math.max(9,.39*f.sx),0,Math.PI*2)
    c.lineWidth=4;c.strokeStyle='#fff';c.stroke()
    c.lineWidth=2;c.strokeStyle='#b62737';c.stroke()
   }
  }
 }
}
