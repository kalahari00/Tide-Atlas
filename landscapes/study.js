import {init,paint,frame,focus,clamp,rad,json} from '../terrain.js?atlas=3'
import {sea,startSeries,fmt,val} from '../time.js?pulses=1'
import {openExport} from '../print.js?regional=1'
import {placePhoto} from '../site-photos.js?papers=1'
import {heightAt,closest,cells,cellDetails} from './model.js?v=2'
const $=id=>document.getElementById(id),key=document.body.dataset.key
const q=new URLSearchParams(location.search),vp=$('viewport'),canvas=$('surface'),clock=$('clock')
const bp=t=>t===0?'Today':fmt(t)+' BP'
let d,water,extra,age,b=0,p=0,manual=null,view,ready=false,job,playing=false,anim,last,quick=false,idle,timer,marks=[],sample=null
function notice(s){clearTimeout(timer);$('toast').textContent=s;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,4100)}
function fit([lon,lat,w,h]){
 view={lon,lat,span:Math.max(w,h*vp.clientWidth/Math.max(1,vp.clientHeight)/Math.cos(lat*rad))}
 render()
}
const fNow=()=>frame(view,vp.clientWidth,vp.clientHeight)
function render(){if(ready&&!job)job=requestAnimationFrame(draw)}
function preview(){quick=true;clearTimeout(idle);idle=setTimeout(()=>{quick=false;render()},145);render()}
function stop(){playing=false;cancelAnimationFrame(anim);render()}
function clearArrows(){if(d.tour)for(const id of ['jade','move'])$(id).setAttribute('aria-pressed',false)}
function go(t){ridgeIndex=-1;if(beach>=0)closeFeature();stop();clearArrows();age=clamp(Math.round(t),0,d.start);manual=null;sample=null;$('sampleNote').textContent='';render()}
function play(){
 if(playing)return stop()
 ridgeIndex=-1
 if(beach>=0)closeFeature()
 if(!age)age=d.start
 manual=null;sample=null;$('sampleNote').textContent='';playing=true;last=performance.now();render()
 function tick(now){
  if(!playing)return
  if(now-last>=45){
   age=Math.max(0,age-Math.max(1,Math.round(d.start*Math.min(200,now-last)/42000)));last=now;render()
   if(!age)return stop()
  }
  anim=requestAnimationFrame(tick)
 }
 anim=requestAnimationFrame(tick)
}
async function unpack(layer){
 const raw=Uint8Array.from(atob(layer.z),c=>c.charCodeAt(0))
 const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))
 layer.data=new Uint16Array(await new Response(stream).arrayBuffer())
 if(layer.data.length!==layer.width*layer.height)throw Error('Incomplete lake grid')
 layer.canvas=document.createElement('canvas')
 layer.canvas.width=layer.width;layer.canvas.height=layer.height
}
function waterMask(c,f,layer,level,comparison){
 if(level==null)return
 const {width:w,height:h,canvas:mask,data:z}=layer
 const m=Math.round(level)
 if(layer.last!==m||layer.compare!==comparison){
  const cx=mask.getContext('2d'),im=cx.createImageData(w,h),a=im.data
  const dry=i=>!z[i]||z[i]>m
  for(let i=0;i<z.length;i++){
   if(dry(i)){
    if(comparison&&z[i]&&z[i]<=comparison){
     a[i*4]=204;a[i*4+1]=165;a[i*4+2]=94;a[i*4+3]=158
    }
    continue
   }
   const edge=dry(i-1)||dry(i+1)||dry(i-w)||dry(i+w)
   const j=i*4,k=Math.max(0,40-(m-z[i])*2)
   a[j]=edge?186:6+k;a[j+1]=edge?251:116+k;a[j+2]=edge?245:142+k;a[j+3]=edge?255:239
  }
  cx.putImageData(im,0,0);layer.last=m;layer.compare=comparison
 }
 c.imageSmoothingEnabled=true
 c.drawImage(mask,f.x(layer.west),f.y(layer.north),w*f.sx/240,h*f.sy/240)
}
function lines(c,f,paths,color,width,dash=[]){
 c.beginPath()
 for(const line of paths)for(let i=0;i<line.length;i++){
  const [x,y]=line[i]
  if(i)c.lineTo(f.x(x),f.y(y));else c.moveTo(f.x(x),f.y(y))
 }
 c.setLineDash(dash);c.lineWidth=width;c.strokeStyle=color;c.stroke();c.setLineDash([])
}
const bins=[[1,'1','#ffe7a1'],[2,'2–5','#ffbd53'],[6,'6–20','#f38437'],[21,'21–50','#bc4124'],[51,'51+','#781633']]
let cell=null
function cellAt(x,y){
 const g=extra.grid,f=fNow()
 const i=Math.floor((f.lon(x)-g.west)/g.step),j=Math.floor((f.lat(y)-g.south)/g.step)
 return i>=0&&i<g.cols&&j>=0&&j<g.rows?j*g.cols+i:-1
}
let flow,feature=-1,beach=-1
function reveal(el){requestAnimationFrame(()=>el.scrollIntoView({block:"nearest"}))}
function closeFeature(){
 feature=-1;beach=-1;$('featurePick').value='';$('featureNote').hidden=true
 $('featureView').disabled=true
 render()
}
function focusInfo(name,note,title,href){
 $('pinLink').hidden=true;cell=null;reveal($('featureNote'))
 $('featureNote').hidden=false;$('featureTitle').textContent=name
 $('featureBody').textContent=note;$('featureSource').textContent=title+' ↗';$('featureSource').href=href
}
function inspectFeature(i,zoomIn){
 if(i<0)return closeFeature()
 const [name,lon,lat,kind,width,note,source,url]=d.context[i]
 stop();clearArrows()
 feature=i;beach=-1
 $(kind==='site'?'human':'geography').checked=true
 $('featurePick').value=String(i);$('featureView').disabled=false
 if(key==='bonneville'||key==='altiplano'){
  const other=key==='bonneville'?Number(lon<-116):Number(lat>-17.1)
  if(other!==b)chooseLake(other)
 }
 if(zoomIn)fit([lon,lat,width,width*.54])
 else if(fNow().x(lon)<0||fNow().x(lon)>vp.clientWidth||fNow().y(lat)<0||fNow().y(lat)>vp.clientHeight){view.lon=lon;view.lat=lat}
 focusInfo(name,note,source,url)
 render()
}
function inspectBeach(i,zoomIn){
 const r=extra.dali[i]
 if(r.lon==null)return
 go(r.age);closeFeature();beach=i;ridgeIndex=i;manual=r.elevation;$('ridges').checked=true
 if(zoomIn)fit([116.72,43.43,.25,.16])
 focusInfo('Beach '+r.id+' · '+bp(r.age),'Sand here dates to '+fmt(r.age)+' ± '+fmt(r.error)+' years ago. Waves reached '+fmt(r.elevation,1)+' m. The reconstructed lake covered '+fmt(r.area,1)+' ± '+fmt(r.areaError,1)+' km². The blue shape tests that height on today’s terrain.','Han (2019) · ridge data',d.refs[0][1])
 render()
}
function geographicMarks(c,f,hit,arrows){
 if(arrows.length)return
 const used=hit.filter(m=>m.label).map(m=>[m.label[0],m.y,m.label[1]])
 c.font='600 12px DM,sans-serif';c.textAlign='left';c.textBaseline='middle'
 const list=d.context.map((row,i)=>({row,i})).sort((a,b)=>(b.i===feature)-(a.i===feature)||(b.row[3]==='site')-(a.row[3]==='site'))
 for(const {row:[title,lon,lat,kind],i} of list){
  const site=kind==='site',x=f.x(lon),y=f.y(lat),active=i===feature
  if(!$(site?'human':'geography').checked||x<4||x>f.w-4||y<7||y>f.h-32)continue
  if(!active&&hit.some(m=>Math.hypot(m.x-x,m.y-y)<10||m.label&&Math.abs(m.y-y)<14&&x>m.label[0]-4&&x<m.label[0]+m.label[1]+4))continue
  const item={x,y,feature:i},color=site?'#9d2e42':'#006562',w=c.measureText(title).width+12
  const labels=f.sx>23&&!$('features').checked||!extra?.grid||active
  if(labels)for(const a of [x+10,x-10-w]){
   if(a<3||a+w>f.w-3||y<13||used.some(([u,v,l])=>Math.abs(v-y)<26&&u<a+w+4&&u+l+4>a))continue
   if(hit.some(m=>m.x>a-9&&m.x<a+w+9&&Math.abs(m.y-y)<18))continue
   c.fillStyle=color+'ee';c.beginPath();c.roundRect(a,y-10,w,20,4);c.fill()
   c.fillStyle='white';c.fillText(title,a+6,y)
   item.label=[a,w];used.push([a,y,w]);break
  }
  c.save();c.translate(x,y);if(!site)c.rotate(Math.PI/4)
  c.fillStyle=color;c.strokeStyle=active?'#ffda78':'#fff6de';c.lineWidth=active?3:1.6
  c.fillRect(-5,-5,10,10);c.strokeRect(-5,-5,10,10);c.restore()
  if(active)hit.unshift(item);else hit.push(item)
 }
 if($('ridges')?.checked&&f.sx>100){
  for(const [i,r] of extra.dali.entries())if(r.lon!=null){
   const x=f.x(r.lon),y=f.y(r.lat)
   if(x<0||x>f.w||y<0||y>f.h)continue
   c.beginPath();c.arc(x,y,i===beach?6:3.6,0,Math.PI*2);c.fillStyle=i===beach?'#ffdf7e':'#622891';c.fill();c.strokeStyle='#fff8ff';c.lineWidth=1.25;c.stroke()
   hit.push({x,y,beach:i})
  }
 }
}
function setupGeography(){
 const pick=$('featurePick')
 pick.add(new Option('Explore a river, basin or site…',''))
 const kinds={river:'Rivers and outlets',basin:'Basins and wetlands',site:'Archaeology and people',land:'Landforms and fields'}
 for(const [kind,label] of Object.entries(kinds)){
  const group=document.createElement('optgroup');group.label=label
  d.context.forEach(([n,,,k],i)=>{if(k===kind)group.append(new Option(n,i))})
  if(group.childElementCount)pick.append(group)
 }
 pick.onchange=()=>pick.value===''?closeFeature():inspectFeature(+pick.value,true)
 $('featureView').disabled=true
 $('featureView').onclick=()=>{if(feature>=0){inspectFeature(feature,true);zoom(.68)}}
 $('closeFeature').onclick=closeFeature
 for(const id of ['shelfBand','drainage','geography','human','ridges']){
  if($(id))$(id).onchange=()=>{
   if(id==='geography'||id==='human'||id==='ridges')closeFeature()
   render()
  }
 }
 if(!extra?.grid)return
 $('visitRidge').onclick=()=>inspectBeach(extra.dali.findIndex(r=>r.id==='R1'),true)
 function example(index,t){
  closeFeature();go(t);cell=index;reveal($('cellInfo'));$('features').checked=true
  fit(index===1901?[117.03,43.24,1.7,.95]:[120.625,42.375,1.55,.86])
  render()
 }
 $('exampleTile').onclick=()=>example(1901,5900)
 $('villageTile').onclick=()=>example(1758,5900)
 for(const btn of document.querySelectorAll('[data-example]'))btn.onclick=()=>example(cell,+btn.dataset.example)
}

function showCell(summary){
 const grid=extra.grid,on=$('features').checked
 $('gridHelp').hidden=!on
 $('gridDate').textContent=bp(age)
 $('cellInfo').hidden=!on||cell==null
 if(!on||cell==null)return
 $('cellGroups').replaceChildren()
 $('cellCompare').hidden=![1758,1901].includes(cell)
 for(const btn of document.querySelectorAll('[data-example]'))btn.setAttribute('aria-pressed',age===+btn.dataset.example)
 if(cell<0){$('cellTitle').textContent='Outside the survey';$('cellText').textContent='No data beyond 110–123° E and 34–46° N.';return}
 const n=summary?.values[cell]
 if(n)for(const g of cellDetails(extra,cell,age)){
  const box=document.createElement('div'),meta=document.createElement('small')
  const name=g.culture.replace('undistinguished ','').replace(' cultures','')
  box.textContent=fmt(g.total)+' · '+name+' · '+fmt(g.older)+'–'+fmt(g.younger)+' BP'
  meta.textContent=g.volume.replace(' Autonomous Region','')+' · atlas p. '+g.pages
  box.append(meta);$('cellGroups').append(box)
 }
 const lon=grid.west+cell%grid.cols*grid.step,lat=grid.south+Math.floor(cell/grid.cols)*grid.step
 $('cellTitle').textContent=summary?fmt(n)+' matching site record'+(n===1?'':'s')+' · '+bp(age):'Outside the dated survey'
 $('cellText').textContent=summary?
  fmt(lon,2)+'–'+fmt(lon+grid.step,2)+'° E, '+fmt(lat,2)+'–'+fmt(lat+grid.step,2)+'° N. '+(n?'The published ranges include this year. Each record may span many centuries.':'The catalogue has no match here. People may still have used this area.'):
  'The regional records span 10,000 to 2,221 BP. Choose a year inside that range.'
 if(summary&&cell===1901)$('cellText').textContent='East of Dali, the same square shows four Neolithic records at 5,900 BP and four different Bronze Age records at 4,200 BP. The count stays the same. The evidence changes.'
 if(summary&&cell===1758)$('cellText').textContent='Around Xinglonggou, 47 Neolithic records give way to 334 Bronze Age records. They share broad dates, so hundreds light up at once. The change appears sharper than the dating can resolve.'
}
function gridLayer(c,f,grid,summary){
 if(!summary)return
 const {west,south,step,cols}=grid
 for(const [i,n] of summary.values.entries())if(n){
  const x=f.x(west+(i%cols)*step),y=f.y(south+(Math.floor(i/cols)+1)*step),w=f.sx*step,h=f.sy*step
  if(x>f.w||y>f.h||x+w<0||y+h<0)continue
  const k=bins.findLastIndex(([v])=>n>=v)
  c.fillStyle=bins[k][2];c.globalAlpha=.82
  c.fillRect(x+.4,y+.4,Math.max(w-.8,1),Math.max(h-.8,1))
  c.globalAlpha=1
  if(w>31){c.font='600 12px DM, sans-serif';c.textAlign='center';c.fillStyle=k>=3?'white':'#281b14';c.fillText(n,x+w/2,y+h/2+4)}
 }
 if(cell!=null&&cell>=0){
  c.strokeStyle='#102339';c.lineWidth=2.5
  c.strokeRect(f.x(west+(cell%cols)*step),f.y(south+(Math.floor(cell/cols)+1)*step),f.sx*step,f.sy*step)
 }
}
function sites(c,f,selected,arrows){
 const hit=[],used=[]
 c.font='600 13px DM, sans-serif';c.textBaseline='middle';c.textAlign='left'
 for(const i of [selected,...d.places.map((_,j)=>j).filter(j=>j!==selected)]){
  if(arrows.length&&!(arrows.includes('jade')&&[7,8].includes(i)||arrows.includes('move')&&[1,6].includes(i)))continue
  const [label,lon,lat]=d.places[i],x=f.x(lon),y=f.y(lat)
  if(x<0||y<0||x>f.w||y>f.h-32)continue
  const active=i===selected,w=c.measureText(label).width+16
  const item={i,x,y}
  hit.push(item)
  for(const a of [x+11,x-11-w]){
   if(a<3||a+w>f.w-3||y<14||used.some(([u,v,length])=>Math.abs(v-y)<26&&u<a+w+5&&u+length+5>a))continue
   if(!active&&!arrows.length&&d.places.some(([,lon,lat])=>Math.abs(f.y(lat)-y)<16&&f.x(lon)>a-8&&f.x(lon)<a+w+8))continue
   used.push([a,y,w]);item.label=[a,w]
   c.fillStyle=active?'#ffda92':'#061a2bdc';c.beginPath();c.roundRect(a,y-11,w,22,5);c.fill()
   c.fillStyle=active?'#102332':'#fff9ec';c.fillText(label,a+8,y+.5);break
  }
 }
 for(const {x,y,i} of [...hit].reverse()){
  c.beginPath();c.arc(x,y,i===selected?6:4.4,0,Math.PI*2);c.fillStyle=i===selected?'#ffe1a0':'#ffbe6f';c.fill()
  c.strokeStyle='#162736';c.lineWidth=1.8;c.stroke()
 }
 return hit
}
function seabed(c,f,features,hit){
 function polygons(name,fill,edge,width){
  c.fillStyle=fill;c.strokeStyle=edge;c.lineWidth=width
  for(const polygon of extra[name]){
   c.beginPath()
   for(const ring of polygon){
    ring.forEach(([lon,lat],i)=>i?c.lineTo(f.x(lon),f.y(lat)):c.moveTo(f.x(lon),f.y(lat)))
    c.closePath()
   }
   c.fill('evenodd');c.stroke()
  }
 }
 if(features){
  polygons('deltas','#f2a34180','#9a541c',.65)
  polygons('marshes','#7ec382b5','#237354',.85)
  polygons('lakes','#2089a5cc','#0f607c',1)
  polygons('channels','#298bacaa','#156484',.85)
  polygons('peat','#b888dfaa','#8652aa',1)
  polygons('finds','#ff796991','#98251d',1.7)
 }
 if($('routes').checked)polygons('routes','#326f8cd9','#063f5d',1.3)
 function dot(lon,lat,r,fill,stroke){
  const x=f.x(lon),y=f.y(lat)
  if(x<0||x>f.w||y<0||y>f.h)return
  c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=1.3;c.stroke()
 }
 if($('cores').checked)for(const [lon,lat] of extra.cores)dot(lon,lat,3,'#c8ccd4','#243b50')
 if($('points').checked)for(const [i,row] of extra.slips.entries()){
  const [lon,lat,id,region,t,old,recent]=row
  const active=sample===i||age<=old&&age>=recent
  dot(lon,lat,active?6:3.5,active?'#fff8be':'#f59851','#38302f')
  hit.push({x:f.x(lon),y:f.y(lat),row:i})
 }
}
let scene=0,storyMap,shorePlot,ridgeIndex=-1
function arrowKeys(){
 return d.tour?['jade','move'].filter(id=>$(id).getAttribute('aria-pressed')==='true'):[]
}
function inScene(){
 return age===d.tour[scene][0]&&manual==null&&p===d.tour[scene][2]&&!playing
}
function storyStep(index){
 scene=index;closeFeature()
 const [t,,place,mode]=d.tour[scene]
 go(t);select(place,true)
 for(const id of ['jade','move'])$(id).setAttribute('aria-pressed',id===mode)
 cell=null;render()
}
function narrative(o){
 const [t,,site,mode,title,body,ref,more,caption,other]=d.tour[scene],same=inScene()
 const id=same?String(scene):''
 const turn=(same?scene+1:scene)+' / '+d.tour.length
 $('part').textContent=same?turn+' · '+bp(t):'Exploring'
 $('progress').style.width=((scene+1)/d.tour.length*100)+'%'
 $('storyBack').disabled=same&&scene===0
 $('storyNext').textContent=!same?'Resume':scene===d.tour.length-1?'Restart':'Next →'
 $('storyNext').title=!same?'Return to '+title:d.tour[(scene+1)%d.tour.length][4]
 if($('scenePick').value!==id)$('scenePick').value=id
 $('chapterText').hidden=$('secondHalf').hidden=!same
 $('phase').hidden=$('openPlace').hidden=same
 if(same&&$('chapterText').dataset.index!==id){
  $('chapterText').dataset.index=id
  $('scenePlace').textContent='Visit '+d.places[site][0]+' ↓'
  $('scene').textContent=title;$('sceneBody').textContent=body;$('sceneMore').textContent=more
  const [name,url]=d.refs[ref]
  $('sceneRef').textContent=name+' ↗';$('sceneRef').href=url
  $('sceneMoreRef').hidden=other==null
  if(other!=null){
   const [label,href]=Array.isArray(other)?other:d.refs[other]
   $('sceneMoreRef').textContent=label+' ↗';$('sceneMoreRef').href=href
  }
  $('sceneRef').parentElement.open=false
 }
 $('regionCaption').textContent=same?caption:'The gold marker locates '+d.places[p][0]+'. Choose Resume to return to the story.'
 $('arrowText').textContent='Teal connects the source and find region of jade. Dashed pink shows a proposed migration south. Choose either to examine the wider landscape.'
 $('waterPreview').textContent=$('height').textContent+' · '+(manual==null?'Timeline':'Manual')
 const jumpTo=d.stops.findIndex(s=>s[0]===age)
 $('timeJump').value=jumpTo<0?'':String(jumpTo)
 storyMap(d,p,o,same?mode:'',journeyArrows)
}
function chooseShore(i){
 const r=extra.dali[i]
 go(r.age);closeFeature();cell=null;ridgeIndex=i
 // These records have the same central age but different measured elevations.
 if(Math.abs(heightAt(d.basins[0].curve,r.age)-r.elevation)>.01)manual=r.elevation
 if(r.lon!=null){beach=i;$('ridges').checked=true}
 if(view.lon<115.5||view.lon>117.6||view.lat<42.6||view.lat>43.9||view.span>5)fit(d.view)
 render()
}
function journeyArrows(c,f,ids){
 for(const id of ids){
  const jade=id==='jade'
  const [x,y,u,v,bend]=jade?[f.x(120.6),f.y(41.55),f.x(115.05),f.y(40.62),-.21]:[f.x(115.7),f.y(42.64),f.x(114.3),f.y(35.2),.22]
  const dx=u-x,dy=v-y,len=Math.hypot(dx,dy)
  if(len<26)continue
  const cx=(x+u)/2-dy*bend,cy=(y+v)/2+dx*(jade?.21:bend)
  const angle=Math.atan2(v-cy,u-cx),a=Math.cos(angle),b=Math.sin(angle)
  const color=jade?'#006865':'#b00865',ink=jade?'#b2fff1':'#ffe2f3'
  c.save();c.lineCap='round'
  for(const [width,tint] of [[7,ink],[3.8,color]]){
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(cx,cy,u-19*a,v-19*b)
   c.setLineDash(jade?[]:[10,9]);c.strokeStyle=tint;c.lineWidth=width;c.stroke()
  }
  c.setLineDash([]);c.translate(u-7*a,v-7*b);c.rotate(angle)
  c.beginPath();c.moveTo(0,0);c.lineTo(-16,-8);c.lineTo(-16,8);c.closePath()
  c.strokeStyle=ink;c.lineWidth=2.5;c.stroke();c.fillStyle=color;c.fill();c.restore()
  for(const [px,py] of [[x,y],[u,v]]){
   c.beginPath();c.arc(px,py,5,0,Math.PI*2);c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke()
  }
 }
}

const band=i=>$('shelfBand')?.checked?(d.basins[i].comparison||d.basins[i].reference||d.basins[i].range[1]):null
function model(){
 const arrows=arrowKeys()
 const h=d.basins.map((basin,i)=>i===b&&manual!=null?manual:heightAt(basin.curve,age))
 const paths=$('paths').checked,shores=$('shores').checked,pins=$('pins').checked,features=$('features').checked
 const summary=extra?.grid&&features?cells(extra,age):null
 const levels=h.map((z,i)=>d.basins[i].name+' '+(z==null?'unassigned':fmt(z,1)+' m')).join(' · ')
 const runoff=flow&&$('drainage').checked
 const symbol=[runoff?'Possible drainage from modern relief':'',band(b)?'Ochre · below comparison shore':'',$('human').checked?'Red squares · sites':'',$('geography').checked?'Teal diamonds · landscape':'',$('ridges')?.checked?'Purple · sampled beaches':'',arrows.includes('jade')?'Solid · jade regions 5,300–4,800 BP':'',arrows.includes('move')?'Dashed · migration hypothesis 4,200–3,800 BP':'',$('points')?.checked?'Peat samples':'',$('routes')?.checked?'Proposed routes':'',$('cores')?.checked?'Boreholes':'',paths?'Modern rivers':'',shores?'Modern shores':'',features?d.feature:'',pins?'Place guide':''].filter(Boolean).join(' · ')
 return {age,level:sea(age),terrain:true,motion:false,coast:shores,shelf:true,labels:false,grid:false,
  regional:{title:d.title,levels,manual:manual!=null,symbol,summary,h,credit:d.credit,refs:d.refs,key},
  annotate(c,f,o){
   c.save();c.beginPath();c.rect(0,0,f.w,f.h);c.clip()
   if(runoff){
    if(f.sx>44)lines(c,f,flow.minor,'#076778af',1)
    lines(c,f,flow.major,'#075f68',2)
    lines(c,f,flow.major,'#62ebe0',.85)
   }
   if(paths){
    lines(c,f,water.rivers,'#134d6dbe',2.6)
    lines(c,f,water.rivers,'#99e4f6',1.15)
   }
   for(const [i,layer] of water.basins.entries())waterMask(c,f,layer,h[i],band(i))
   if(shores)lines(c,f,water.shores,'#f6f5e6',1.1,[4,3])
   if(summary){c.save();gridLayer(c,f,extra.grid,summary);c.restore()}
   const evidence=[]
   if(extra?.channels)seabed(c,f,features,evidence)
   if(features&&d.traces)for(const [older,younger,points] of d.traces)if(age<=older&&age>=younger)lines(c,f,[points],'#582f52',2.2,[6,4])
   // Off-screen routes belong to the locator, leaving the close lake view intact.
   const visibleRoutes=arrows.filter(id=>{
    const ids=id==='jade'?[7,8]:[1,6]
    return ids.every(i=>{const [,x,y]=d.places[i];return f.x(x)>0&&f.x(x)<f.w&&f.y(y)>0&&f.y(y)<f.h})
   })
   if(visibleRoutes.length)journeyArrows(c,f,visibleRoutes)
   const hit=pins?sites(c,f,p,visibleRoutes):[]
   geographicMarks(c,f,hit,visibleRoutes)
   if(c.canvas===canvas)marks=hit.concat(evidence)
   c.restore()
  }}
}
function graph(h){
 const graph=$('graph'),w=graph.clientWidth,H=graph.clientHeight
 if(!w||!H)return
 const k=2
 if(graph.width!==w*k||graph.height!==k*H){graph.width=w*k;graph.height=H*k}
 const c=graph.getContext('2d')
 c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,w,H)
 const basin=d.basins[b],curve=basin?.curve||[],[lo,hi]=basin?.range||[-140,0]
 const x=t=>48+(w-48)*(1-t/d.start),y=z=>10+(H-22)*(hi-z)/(hi-lo)
 c.font='12px DM,sans-serif';c.textAlign='right'
 function line(x,y,u,v,color){c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 if(d.start>=12900){c.fillStyle='#69a5fc36';c.fillRect(x(12900),4,x(11700)-x(12900),H-7)}
 for(const z of [hi,Math.round((hi+lo)/2),lo]){
  line(48,y(z),w,y(z),'#a3c1d432');c.fillStyle='#b5cdd6';c.fillText(fmt(z),43,y(z)+4)
 }
 c.strokeStyle='#67dad2';c.lineWidth=2;c.beginPath()
 let up=true
 const chain=basin?curve:Array.from({length:321},(_,i)=>{let t=d.start*(1-i/320);return [t,sea(t)]})
 for(const [t,z] of chain){if(z==null){up=true;continue}if(up)c.moveTo(x(t),y(z));else c.lineTo(x(t),y(z));up=false}
 c.stroke();c.lineWidth=1
 if(basin?.reference&&Array.isArray(extra)){
  for(const [t,z,low,high] of extra)line(x(t),y(Math.max(lo,low)),x(t),y(Math.min(hi,high)),'#f8c88180')
 }
 const dots=extra?.dali?.map(row=>[row.age,row.elevation,row.error])||extra?.slips?.map(row=>[row[4],row[7]])||curve
 c.fillStyle='#ffd38a'
 for(const [t,z,e] of dots)if(z!=null){
  if(e)line(x(t-e),y(z),x(Math.min(d.start,t+e)),y(z),'#ffc27199')
  c.beginPath();c.arc(x(t),y(z),2.8,0,Math.PI*2);c.fill()
 }
 line(x(age),0,x(age),H,'#f8e4be')
 if(h!=null){
  if(manual!=null){c.setLineDash([4,4]);line(48,y(h),w,y(h),'#fff');c.setLineDash([])}
  c.fillStyle='#fff9de';c.beginPath();c.arc(x(age),y(h),4.5,0,7);c.fill()
 }
}
function draw(){
 job=0
 const f=fNow()
 if(!f.w||!f.h)return
 const o=model(),{summary,h}=o.regional,z=h[b],lake=d.basins[b]
 paint(canvas,f,o,playing||quick?Math.min(1,950/f.w):Math.min(2,Math.max(1.5,devicePixelRatio)));focus(f)
 $('year').textContent=bp(age);clock.value=d.start-age;clock.setAttribute('aria-valuetext',bp(age))
 $('play').textContent=playing?'Pause':age?'Play':'Replay'
 $('sea').textContent='Ocean '+val(o.level,1)+' m'
 const km=f.w*.16*111.195*Math.cos(view.lat*rad)/f.sx
 const unit=10**Math.floor(Math.log10(km)),n=unit*([5,2,1].find(r=>r*unit<=km)||1)
 $('distance').textContent=fmt(n,1)+' km';$('distance').style.width=f.w*.16*n/km+'px'
 const stop=key==='bonneville'&&age<=17999&&age>16750?d.stops[2]:closest(d.stops,age)
 $('period').textContent='Nearest stop · '+bp(stop[0])
 $('phaseTitle').textContent=stop[1];$('explanation').textContent=stop[2];$('reference').href=d.refs[stop[3]][1]
 if(key==='altiplano'&&b===1&&age<=7950){
  const r=extra.find(row=>row[0]===age)
  if(r){
   $('period').textContent='Titicaca · '+bp(age)
   $('phaseTitle').textContent=age===1450?'Tiwanaku':age===4350?'Titicaca low':'A changing shore'
   $('explanation').textContent=(age===1450||age===4350?stop[2]+' ':'')+'The study estimates '+fmt(r[1],2)+' m, with bounds of '+fmt(r[2],2)+' to '+fmt(r[3],2)+' m. Compare the ochre lakebed on either side of Tiquina.'
   $('reference').href=d.refs[3][1]
  }
 }
 if(d.tour&&p>=10&&view.lon<110){
  $('period').textContent='Across the steppe · '+bp(d.places[p][3])
  $('phaseTitle').textContent=d.places[p][0]
  $('explanation').textContent='The map has moved west of Dali Lake. The lake graph still shows the eastern shoreline at the same date. Select Opening view to return to the lake.'
  $('reference').href=d.refs[d.places[p][6]][1]
 }
 for(const btn of document.querySelectorAll('[data-stop]'))btn.setAttribute('aria-pressed',d.stops[btn.dataset.stop][0]===age)
 $('plotTitle').textContent=(lake?lake.name+' · illustrative surface (m above sea level)':'Ocean curve · local peat observations in gold (m)')+(d.start>=12900?' · Blue band shows Younger Dryas':'')
 if(shorePlot)shorePlot(age,z,ridgeIndex)
 else graph(lake?z:o.level)
 if(extra?.grid)showCell(summary)
 $('count').textContent=extra?.grid&&$('features').checked?(summary?fmt(summary.count)+' overlapping records across the region.':'Outside the site catalogue’s date range.'):''
 $('tag').textContent=lake?(z==null?'No lake level assigned':lake.name+' · '+fmt(z,1)+' m'+(manual!=null?' · manual':' · model')):'Ocean · '+val(o.level,1)+' m'
 if(d.tour&&view.lon<110)$('tag').textContent='Steppe and desert · '+bp(age)
 if(extra?.slips){
  $('count').textContent=sample==null?'Orange dots mark dated peat. Select a dot or choose below. Grey circles are boreholes.':
    'Peat #'+extra.slips[sample][2]+' · local '+val(extra.slips[sample][7],2)+' m at '+bp(age)
  if(sample!=null)$('tag').textContent=$('count').textContent
 }
 if(lake){
  const layer=water.basins[b],area=z==null?null:layer.area[Math.round(z)-lake.range[0]]
  const top=band(b),gap=top&&area!=null?layer.area[top-lake.range[0]]-area:0
  $('changeText').textContent=gap>0?'Ochre · about '+fmt(gap)+' km² between this lake and the '+fmt(top)+' m shore'+(top>=layer.edge?' inside the study window':''):z==null?'The record has a gap here. Choose a water height to explore.':top?'Lower the water below '+fmt(top)+' m to reveal the former lakebed.':'Look for the rivers entering the basin.'
  $('height').textContent=z==null?'Unassigned':fmt(z,1)+' m'
  $('area').textContent=area==null?'':area?'≈ '+fmt(area)+' km²':'No connected cells'
  $('water').value=Math.round(z??lake.range[0]);$('water').setAttribute('aria-valuetext',$('height').textContent)
  $('auto').textContent=manual==null?'Following timeline':'Follow timeline'
  $('auto').setAttribute('aria-pressed',manual==null)
  for(const button of $('heights').children)button.setAttribute('aria-pressed',+button.dataset.z===z)
  $('status').textContent=(z==null?'No test for this date. Choose a height to explore.':manual!=null?'Manual test. Move time to resume the model.':'Test heights in metres above sea level. The map uses the nearest metre.')+(z!=null&&z>=layer.edge?' Estimate clipped to the study window.':'')
 }
 $('lookFor').textContent=key==='mongolia'&&view.lon<110?'Follow the dry Kongque River past Gumugou toward Lop Nur. The graph tracks distant Dali Lake, farther east.':d.lookFor[b]
 if(!lake)$('changeText').textContent='Look for a river beneath the North Sea'
 if(d.tour)narrative(o)
 if(!playing&&!quick)sync()
}
function sync(){
 const u=new URLSearchParams({age,place:p+1})
 if(d.tour&&scene&&age===d.tour[scene][0]&&manual==null&&p===d.tour[scene][2])u.set('story',scene+1)
 if(ridgeIndex>=0)u.set('ridge',extra.dali[ridgeIndex].id)
 if(feature>=0)u.set('feature',feature+1)
 if(cell!=null&&cell>=0&&$('features').checked)u.set('cell',cell)
 if(b)u.set('basin',b)
 if(manual!=null)u.set('level',manual)
 const path='?'+u+location.hash
 if(path!==location.search+location.hash)history.replaceState(null,'',path)
 $('atlasLink').href='atlas.html?age='+age+(age<=21000?'&pulse=all':'')
 $('compareTitle').textContent='Visit another landscape at '+bp(age)
 let limited=false
 for(const a of document.querySelectorAll('[data-other]')){
  const other=a.dataset.other,bound=Number(a.dataset.max||21000),year=Math.min(age,bound)
  if(!a.dataset.name)a.dataset.name=a.textContent
  limited||=year!==age
  a.textContent=a.dataset.name+(age>bound?' · '+bp(year):'')
  a.href=other+'.html?age='+year+'#explore'
 }
 $('limits').textContent=limited?'Where the record starts later, the link shows the oldest available date.':'The regional maps share a calendar. Each basin follows its own water history.'
}
function chooseLake(i){
 b=i;manual=null;sample=null;$('lake').value=String(b)
 const basin=d.basins[b]
 if(!basin)return
 const range=$('water');range.min=basin.range[0];range.max=basin.range[1]
 $('lakeName').textContent=d.basins.length>1?'Inspect a basin':basin.name
 $('heights').replaceChildren()
 if(d.tour)return
 for(const z of basin.levels){
  const btn=document.createElement('button');btn.dataset.z=z;btn.textContent=fmt(z)+' m'
  btn.onclick=()=>{stop();manual=z;sample=null;render()};$('heights').append(btn)
 }
 render()
}
function select(i,keepView=false){
 if(ready)closeFeature()
 p=i
 if(ready&&d.placeBasins&&b!==d.placeBasins[i])chooseLake(d.placeBasins[i])
 const [name,lon,lat,t,zoom,note,ref]=d.places[i]
 $('pick').value=String(p);$('num').textContent=' · '+(p+1)+' / '+d.places.length
 $('description').textContent=note
 const g=d.guide[name]
 $('placeTitle').textContent=name
 $('previewText').textContent=note
 $('readPlace').textContent=name+' · Read the story ↓'
 $('pinLink').hidden=true;$('pinLink').textContent='Read about '+name+' ↓'
 $('continueGuide').textContent=(p===d.places.length-1?'Return to ':'Next stop · ')+d.places[(p+1)%d.places.length][0]+' →'
 $('detail').textContent=g.detail;$('meaning').textContent=g.story
 const box=$('illustration')
 box.replaceChildren();box.hidden=!g.image
 if(g.image)placePhoto(box,g.image)
 $('guideRefs').replaceChildren(...[...new Set([ref,...g.sources])].map(n=>{
  const link=document.createElement('a')
  link.textContent=d.refs[n][0]+' ↗';link.href=d.refs[n][1]
  return link
 }))
 $('guideRefs').parentElement.open=false
 $('dateHere').hidden=t==null;$('dateHere').textContent='View '+bp(t)
 $('dateHere').onclick=()=>{go(t);$('view').click()}
 $('view').onclick=()=>{stop();fit([lon,lat,zoom,zoom*.54]);vp.scrollIntoView({block:'nearest'})}
 if(!d.tour)$('locate').onclick=$('view').onclick
 if(ready){
  clearArrows();cell=null;stop()
  if(!keepView){$('pins').checked=true;view.lon=lon;view.lat=lat}
  sync();render()
 }
}
function jump(i){
 go(d.stops[i][0])
 if(d.stopBasins){
  const target=d.stopBasins[i]
  if(target!==b||view.lon<d.basins[b].bounds[0]||view.lon>d.basins[b].bounds[2])fit(d.basins[target].view)
  chooseLake(target)
 }
}
function samples(){
 if(d.tour)return
 for(const [t,label,hint,fn] of sampleRows()){
  const btn=document.createElement('button'),sub=document.createElement('small')
  btn.textContent=label;sub.textContent=hint;btn.append(sub)
  btn.onclick=()=>{
   go(t);fn?.();render()
   $('sampleNote').textContent='Selected '+label+' · '+hint
   vp.scrollIntoView({block:'start'})
  }
  $('samples').append(btn)
 }
}
function sampleRows(){
 if(extra?.slips)return extra.slips.map(([lon,lat,id,region,t,older,younger,z,plus,minus],i)=>[t,
  '#'+id+' · '+region+' · '+bp(t),
  fmt(older)+'–'+fmt(younger)+' BP · '+val(z,2)+' m (+'+fmt(plus,2)+' / −'+fmt(minus,2)+')',()=>{
   sample=i;$('points').checked=true;fit([lon,lat,2.8,1.5])
  }])
 const records=d.stops.map(([t,title],i)=>[t,bp(t),title,()=>jump(i)])
 if(key==='altiplano'){
  for(const [t,mean,lo,hi,year] of [...extra].reverse()){
   const label=year===0?'1 BCE / 1 CE':fmt(Math.abs(year))+(year>0?' CE':' BCE')
   records.push([t,label+' · '+bp(t),fmt(mean,2)+' m · bounds '+fmt(lo,2)+'–'+fmt(hi,2)+' m',()=>{
    chooseLake(1);fit(d.basins[1].view)
   }])
  }
 }
 return records
}
function zoom(factor,x=vp.clientWidth/2,y=vp.clientHeight/2){
 const old=fNow();view.span=clamp(view.span*factor,.35,55)
 const next=fNow();view.lon+=old.lon(x)-next.lon(x);view.lat+=old.lat(y)-next.lat(y);pan()
}
function pan(){
 const [west,south,east,north]=d.bounds
 view.lon=clamp(view.lon,west,east);view.lat=clamp(view.lat,south,north);preview()
}
function wire(){
 setupGeography()
 if(extra?.grid){
  $('bins').innerHTML='Records per cell '+bins.map(([,n,color])=>'<span><i style="background:'+color+'"></i>'+n+'</span>').join('')
  $('hideCell').onclick=()=>{cell=null;render()}
  $('features').addEventListener('change',()=>{cell=null;stop()})
 }
 for(const btn of document.querySelectorAll('[data-sample]'))btn.onclick=()=>{
  go(+btn.dataset.sample);chooseLake(1);p=5;select(5);fit(d.basins[1].view)
 }
 if(d.tour){
  $('returnMap').onclick=()=>{chooseShore(+$('ridgePick').value);fit(d.view)}
  $('scenePick').onchange=e=>storyStep(+e.target.value)
  $('timeJump').onchange=e=>{if(e.target.value!=='')jump(+e.target.value)}
  $('locate').onclick=()=>{stop();fit(inScene()?d.tour[scene][1]:[d.places[p][1],d.places[p][2],d.places[p][4],d.places[p][4]*.55])}
  $('storyBack').onclick=()=>storyStep(Math.max(0,scene-1))
  $('storyNext').onclick=()=>storyStep(inScene()?(scene+1)%d.tour.length:scene)
  for(const id of ['jade','move'])$(id).onclick=()=>{
   stop();const enable=!arrowKeys().includes(id)
   $(id).setAttribute('aria-pressed',enable)
   if(enable){closeFeature();cell=null;$('pins').checked=true;fit(arrowKeys().length===2?d.overview:d.tour.find(step=>step[3]===id)[1])}
   render()
  }
 }
 $('play').onclick=play
 clock.onpointerdown=stop;clock.oninput=()=>{go(d.start-Number(clock.value));preview()}
 $('water').oninput=e=>{stop();if(beach>=0)closeFeature();ridgeIndex=-1;manual=+e.target.value;preview()}
 $('auto').onclick=()=>go(age)
 $('lake').onchange=e=>{stop();chooseLake(+e.target.value);fit(d.basins[b].view||d.view)}
 for(const btn of document.querySelectorAll('[data-stop]'))btn.onclick=()=>jump(+btn.dataset.stop)
 for(const el of document.querySelectorAll('.layers input'))el.onchange=render
 $('pick').onchange=()=>select(+$('pick').value)
 $('prev').onclick=()=>select((p+d.places.length-1)%d.places.length)
 $('next').onclick=()=>select((p+1)%d.places.length)
 $('continueGuide').onclick=()=>{
  $('next').click()
  $('pick').focus({preventScroll:true})
  $('places').scrollIntoView({block:'start'})
 }
 $('fit').onclick=()=>{closeFeature();cell=null;fit(d.overview)};$('home').onclick=()=>{closeFeature();cell=null;clearArrows();fit(d.view)}
 $('in').onclick=()=>zoom(.65);$('out').onclick=()=>zoom(1.54)
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.002,-.5,.5)),e.offsetX,e.offsetY)}
 canvas.onkeydown=e=>{
  if(e.key==='+'||e.key==='=')zoom(.65)
  else if(e.key==='-')zoom(1.54)
  else if(e.key.startsWith('Arrow')){view.lon+=((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*view.span/9;view.lat+=((e.key==='ArrowUp')-(e.key==='ArrowDown'))*view.span/12;pan()}
  else return
  e.preventDefault()
 }
 const pointers=new Map()
 let drag=false,origin
 const metrics=()=>{const [a,b]=pointers.values();return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]:[...a,1]}
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.offsetX,e.offsetY])
  if(pointers.size===1){drag=false;origin=metrics()}else drag=true
 }
 canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return
  if(Math.hypot(e.offsetX-origin[0],e.offsetY-origin[1])>4)drag=true
  const [x,y,r]=metrics();pointers.set(e.pointerId,[e.offsetX,e.offsetY])
  if(!drag)return
  const [X,Y,R]=metrics()
  if(pointers.size===2)zoom(r/R,x,y)
  const f=fNow();view.lon+=(x-X)/f.sx;view.lat+=(Y-y)/f.sy;pan()
 }
 canvas.onpointerup=e=>{
  if(!drag&&pointers.has(e.pointerId)){
   const ridge=marks.filter(m=>m.beach!=null&&Math.hypot(m.x-e.offsetX,m.y-e.offsetY)<8).sort((a,b)=>Math.hypot(a.x-e.offsetX,a.y-e.offsetY)-Math.hypot(b.x-e.offsetX,b.y-e.offsetY))[0]
   const hit=ridge||marks.find(({x,y,label})=>Math.hypot(x-e.offsetX,y-e.offsetY)<12||label&&Math.abs(e.offsetY-y)<13&&e.offsetX>=label[0]&&e.offsetX<=label[0]+label[1])
   if(hit?.feature!=null)inspectFeature(hit.feature,false)
   else if(hit?.beach!=null)inspectBeach(hit.beach,false)
   else if(hit?.row!=null)$('samples').children[hit.row].click()
   else if(hit){select(hit.i);$('pinLink').hidden=false}
   else if(extra?.grid&&$('features').checked){stop();closeFeature();cell=cellAt(e.offsetX,e.offsetY);render();reveal($('cellInfo'))}
  }
  pointers.delete(e.pointerId)
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
 new ResizeObserver(render).observe(vp)
 $('save').onclick=()=>{stop();openExport($('modal'),$('dialogBody'),view,model(),notice)}
 $('modal').onclick=e=>{if(e.target===$('modal'))$('modal').close()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
}
try{
 const [cfg,map,rec,,network]=await Promise.all([json('landscapes/'+key+'.json?layers=4'),json('landscapes/'+key+'-water.json'),json('record.json'),init(render,notice),key==='doggerland'?null:json('landscapes/'+key+'-rivers.json')])
 flow=network;d=cfg;water=map;startSeries(rec)
 map.basins.forEach((layer,i)=>layer.reference=d.basins[i].reference)
 await Promise.all([Promise.all(map.basins.map(unpack)),d.extra?json('landscapes/'+d.extra+'?layers=2').then(v=>extra=v):null])
 age=q.has('age')&&Number.isFinite(+q.get('age'))?clamp(Math.round(+q.get('age')),0,d.start):d.initial
 chooseLake(Object.hasOwn(d.basins,q.get('basin'))&&Number.isInteger(+q.get('basin'))?+q.get('basin'):0)
 if(d.basins[b]&&q.has('level')&&Number.isFinite(+q.get('level')))manual=clamp(+q.get('level'),...d.basins[b].range)
 fit(d.view);select(clamp(Math.round(+q.get('place')||1)-1,0,d.places.length-1))
 if(d.tour){
  const {makeShoreChart,locator}=await import('./dali.js?v=1')
  shorePlot=makeShoreChart(d,extra.dali,chooseShore);storyMap=locator
  new ResizeObserver(render).observe($('locator'))
 }
 for(const [anchor,id] of Object.entries(d.paperImages||{}))placePhoto($(anchor),id)
 samples();wire();ready=true
 const index=Number(q.get('story'))-1,step=d.tour?.[index]
 if(step&&(!q.has('age')||age===step[0])&&manual==null&&(!q.has('place')||p===step[2]))storyStep(index)
 else if(q.has('place')&&+q.get('place')===p+1){
  const [,lon,lat,,width]=d.places[p]
  if(!q.has('basin')&&d.placeBasins)chooseLake(d.placeBasins[p])
  if(p||location.hash==='#places')fit([lon,lat,width,width*.54])
 }
 if(d.tour&&q.has('ridge')){
  const i=extra.dali.findIndex(r=>r.id===q.get('ridge'))
  if(i>=0)chooseShore(i)
 }
 if(q.has('feature')&&d.context[+q.get('feature')-1])inspectFeature(+q.get('feature')-1,true)
 const n=+q.get('cell')
 if(extra?.grid&&q.has('cell')&&Number.isInteger(n)&&n>=0&&n<extra.grid.rows*extra.grid.cols){
  cell=n;$('features').checked=true
  const g=extra.grid
  fit([g.west+(n%g.cols+.5)*g.step,g.south+(Math.floor(n/g.cols)+.5)*g.step,1.7,.95])
 }
 draw()
 if(['#places','#storyBox','#records','#lake-story',...Object.keys(d.paperImages||{}).map(id=>'#'+id)].includes(location.hash))document.fonts.ready.then(()=>$(location.hash.slice(1))?.scrollIntoView({block:'start'}))
 $('save').disabled=$('play').disabled=false;$('loading').hidden=true
 document.fonts.ready.then(render)
}catch(err){console.error(err);$('loading').textContent='Map unavailable. Reload this page to retry. Field notes and sources are below.'}
