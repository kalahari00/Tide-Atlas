// Tide Atlas interpretive geography, in lon/lat. The polygons are produced
// by build-gulf-zones.py from modern terrain, never from a traced plate.
export const regions=[
 ['plain','Northern plain',48.8,29.55,11000,'Lower Mesopotamia & Khuzestan','The Tigris, Euphrates and Karun feed a low plain at the head of the Gulf. This outline includes low ground beyond the present shore. Peat from Lower Khuzestan records a period of marsh development.','Northern plain','#81c591'],
 ['bahrain','Bahrain shallows',50.25,26.46,18000,'Eastern Arabia & Qatar','Bahrain’s limestone springs offer a clue to how water could reach the exposed plain. This region covers low shelf around Bahrain and the western side of Qatar. The site symbols along its edge record separate finds.','Bahrain shelf','#ffc276'],
 ['western','Western basin',51.15,27.45,14000,'North of Qatar','The older river valley opens into a broad trough. Zoom in to compare its outline with the smaller blue hollows that could retain water. In the atlas, seawater reaches one of these depressions near −65 m.','Western basin','#71cdd5'],
 ['central','Central basin',53.8,26.34,18000,'The valley toward Hormuz','A long depression follows the Iranian side of the Gulf toward Hormuz. Rose proposed that people could have gathered near water along this valley. The stippled belt in Stage II illustrates that idea. Only the small blue hollows show the separate lake experiment.','Central basin','#74a8e4'],
 ['banks','Southern banks',53.06,24.93,7500,'Dalma & Marawah','The broad shelf off Abu Dhabi includes shoals and hollows that became islands and bays as the sea rose. Compare the later island sites of Dalma and Marawah with the possible southern drainage routes.','Southern banks','#f39778']
]
export const themes=[
 ['Valley and shore margins','The green hatching follows low ground near the modeled river and the shore at 50,000 BP. The paper spans a much longer interval with changing rainfall.'],
 ['Possible refuge corridor','The violet stippling illustrates Rose’s proposed occupation zone. It follows the modeled valley at 18,000 BP. No archaeological boundary is known.'],
 ['Retreating margins','The green hatching marks low ground beside the river and the advancing sea at 11,000 BP. It suggests areas to investigate for wetlands.'],
 ['New coastal fringe','Gold hatching follows the shallow coastal fringe at 7,500 BP. The seven named locations in Figure 5 are separate archaeological references.']
]
export const stageIndex=age=>age>24000?0:age>14000?1:age>8500?2:3
export function contains(rings,x,y){
 let hit=false
 for(const ring of rings){
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [a,b]=ring[i],[c,d]=ring[j]
   if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit
  }
 }
 return hit
}
export function regionAt(zones,x,y){
 return regions.find(r=>contains(zones.regions[r[0]],x,y))
}
function geometry(rings,f){
 const path=new Path2D()
 for(const ring of rings){
  path.moveTo(f.x(ring[0][0]),f.y(ring[0][1]))
  for(let i=1;i<ring.length;i++)path.lineTo(f.x(ring[i][0]),f.y(ring[i][1]))
  path.closePath()
 }
 return path
}
function belt(c,f,shape,idx,gray){
 const path=geometry(shape,f)
 const refuge=idx===1
 const stroke=gray?'#101519':refuge?'#503377':idx===3?'#76410e':'#125c42'
 c.save()
 c.fillStyle=gray?'#dddddd73':refuge?'#c2a4e777':idx===3?'#ffc15a88':'#5eb07686'
 c.fill(path,'evenodd')
 c.lineWidth=2.8;c.strokeStyle='#fff8df94';c.stroke(path)
 c.strokeStyle=stroke;c.lineWidth=1.45;c.setLineDash([5,3]);c.stroke(path)
 c.clip(path,'evenodd')
 c.setLineDash([]);c.lineWidth=1
 const step=Math.min(14,Math.max(8,f.sx*.14))
 // Anchor the symbols to geography, including during pan and export.
 const startY=f.y(31)%(2*step)
 if(refuge){
  c.fillStyle=stroke;c.beginPath()
  for(let j=-2,y=startY-2*step;y<f.h+step;y+=step,j++){
   for(let x=(f.x(47)%step)+(j%2)*step/2-step;x<f.w+step;x+=step){
    c.moveTo(x+1.15,y);c.arc(x,y,1.15,0,Math.PI*2)
   }
  }
  c.fill()
 }else{
  c.strokeStyle=stroke;c.beginPath()
  for(let x=(f.x(47)+f.y(31))%step-step;x<f.w+f.h;x+=step){
   c.moveTo(x,0);c.lineTo(x-f.h,f.h)
  }
  c.stroke()
 }
 c.restore()
}
export function landscapes(c,f,zones,o){
 const s=o.study
 c.save()
 c.lineJoin='round'
 if(s.areas){
  for(const [id,,,,,,,,color] of regions){
   const path=geometry(zones.regions[id],f)
   const active=s.active===id
   c.globalAlpha=s.opacity*(active?.64:.45)
   c.fillStyle=o.gray?'#bbbbbb':color;c.fill(path,'evenodd')
   c.globalAlpha=s.opacity
   c.lineWidth=active?4.1:2.4;c.strokeStyle='#132f41ca';c.stroke(path)
   c.lineWidth=active?2.5:1.3;c.strokeStyle=o.gray?'white':active?'#fff5cf':color;c.stroke(path)
  }
 }
 if(s.belt){
  c.globalAlpha=s.opacity
  belt(c,f,zones.bands[s.index].rings,s.index,o.gray)
 }
 c.restore()
}
// Modern land has threshold 0. Stop at the first cell with marine access.
export function dryRoute(path,level){
 const i=path.findIndex(v=>v[2]<=level)
 return i<0?path:path.slice(0,i+1)
}
export function feeders(c,f,branches,o){
 if(!o.study.streams)return
 c.save()
 c.lineJoin='round';c.lineCap='round'
 c.beginPath()
 for(const {path} of branches){
  const lines=dryRoute(path,o.level)
  if(lines.length<2)continue
  c.moveTo(f.x(lines[0][0]),f.y(lines[0][1]))
  for(let k=1;k<lines.length;k++)c.lineTo(f.x(lines[k][0]),f.y(lines[k][1]))
 }
 const width=Math.max(1.15,Math.min(2.3,f.w/560))
 c.globalAlpha=.96;c.strokeStyle=o.gray?'#fafafa':'#114863';c.lineWidth=width+1.45;c.stroke()
 c.setLineDash([4,3]);c.strokeStyle=o.gray?'#111':'#93f5ff';c.lineWidth=width;c.stroke()
 c.restore()
}
export function regionNames(c,f,o){
 if(!o.study.names||!o.study.areas||!o.study.opacity)return []
 c.save()
 const boxes=[]
 const width=f.w
 const compact=width<620
 const fs=Math.max(11,Math.min(17,width/65))
 c.font='600 '+fs+'px DM, sans-serif'
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
 const first=regions.slice().sort((a,b)=>Number(b[0]===o.study.active)-Number(a[0]===o.study.active))
 for(const [id,,lon,lat,,,,name] of first){
  const x=f.x(lon),y=f.y(lat)
  if(x<0||y<0||x>f.w||y>f.h)continue
  const [dx,dy]=({plain:[-.38,1.13],bahrain:[-1.72,-.53],western:[.55,1.23],central:[1.13,1.19],banks:[-.05,-1.24]})[id]
  const half=c.measureText(name).width/2+4
  const right=y+dy*-f.sy<137&&compact?f.w-52:f.w-3
  const tx=Math.min(right-half,Math.max(half+3,x+dx*f.sx))
  let ty=Math.min(f.h-14,Math.max(14,y-dy*f.sy))
  if(Math.abs(tx-x)>f.w*.37||Math.abs(ty-y)>f.h*.44)continue
  if(boxes.some(([a,b,w])=>Math.abs(a-tx)<w+half&&Math.abs(b-ty)<fs+7))continue
  boxes.push([tx,ty,half,id])
  c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty)
  c.lineWidth=2.7;c.strokeStyle='rgba(6,29,40,.8)';c.stroke()
  c.strokeStyle='#fff5da';c.lineWidth=1;c.stroke()
  c.fillStyle='#0a2030';c.beginPath();c.arc(x,y,2.75,0,Math.PI*2);c.fill();c.stroke()
  c.lineWidth=3.6;c.strokeStyle='#0a1c2c';c.strokeText(name,tx,ty)
  c.fillStyle=id===o.study.active&&!o.gray?'#ffe4a1':'white';c.fillText(name,tx,ty)
 }
 c.restore()
 return boxes
}
