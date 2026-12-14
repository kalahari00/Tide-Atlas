// Cell coordinates originate at 47 E, 31 N. Use the same ocean-access
// threshold as the base map. Potential habitats are illustrative.
const cellSize=Math.PI/10800
const km=Array.from({length:480},(_,i)=>{
 const top=31*Math.PI/180-i*cellSize
 return 6371.0088**2*cellSize*(Math.sin(top)-Math.sin(top-cellSize))
})
export function habitat(data,sea,drop,visit){
 let lake=0,margin=0
 for(const [x,y,sill,maxDepth] of data.pools){
  if(sea>=sill||maxDepth<=drop)continue
  const shallow=maxDepth-drop<=2
  if(shallow)margin+=km[y]
  else lake+=km[y]
  if(visit)visit(x,y,shallow)
 }
 return {lake,margin}
}
export function channel(data,sea){
 const end=data.shelf.findIndex(p=>p[2]<=sea)
 return end<0?data.shelf:data.shelf.slice(0,end+1)
}
export function gulfWater(ctx,f,data,o){
 const {level,gray,water}=o
 if(!water||!data)return
 ctx.save()
 ctx.lineCap=ctx.lineJoin='round'
 if(water.lakes||water.marsh){
  const w=f.sx/60,h=f.sy/60,left=f.x(47),top=f.y(31)
  const colors=gray?['#414141','#aaaaaa']:['#007d96','#67af54']
  habitat(data,level,water.drop,(x,y,shallow)=>{
   if(shallow?!water.marsh:!water.lakes)return
   ctx.fillStyle=colors[+shallow]
   ctx.fillRect(left+x*w,top+y*h,w+.45,h+.45)
  })
 }
 if(water.rivers){
  const width=Math.min(2.5,Math.max(1.45,f.w/440))
  function river(points,shelf){
   if(points.length<2)return
   ctx.beginPath()
   for(const [lon,lat] of points)ctx.lineTo(f.x(lon),f.y(lat))
   ctx.setLineDash([])
   ctx.lineWidth=width+1.4;ctx.strokeStyle=gray?'#fff':'#092f49d9';ctx.stroke()
   ctx.lineWidth=width;ctx.strokeStyle=gray?'#121212':shelf?'#48f2ff':'#c2f7ff'
   if(shelf)ctx.setLineDash([5,3])
   ctx.stroke()
  }
  for(const group of Object.values(data.modern))for(const line of group)river(line,false)
  const path=channel(data,level)
  river(path.map(([j,i])=>[47+(j+.5)/60,31-(i+.5)/60]),true)
 }
 ctx.restore()
}
