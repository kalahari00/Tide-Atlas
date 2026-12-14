// North-up black-access.png covers 26–43° E, 40–48° N at one arc minute.
// Zero lies outside the basin. Positive bytes encode the depth of access
// from the central lake, including any intervening ridge.
const width=1020,height=480,north=48,step=Math.PI/10800,radius=6371.0088
const aspect=width*Math.cos((north-height/120)*Math.PI/180)/height
const choices=[[-107,'Low'],[-70,'Mid'],[-37,'High']]

function areaTable(depth){
 const area=new Float64Array(256)
 for(let y=0,i=0;y<height;y++){
  const top=north*Math.PI/180-y*step
  const cell=radius**2*step*(Math.sin(top)-Math.sin(top-step))
  for(let x=0;x<width;x++,i++)if(depth[i])area[depth[i]]+=cell
 }
 for(let i=254;i>0;i--)area[i]+=area[i+1]
 return level=>{
  if(!Number.isFinite(level)||level< -255)return 0
  return area[Math.max(1,Math.ceil(-level))]
 }
}
function silhouette(canvas,depth,level){
 canvas.width=width;canvas.height=height
 canvas.style.aspectRatio=String(aspect)
 canvas.setAttribute('aria-hidden','true')
 const context=canvas.getContext('2d'),image=context.createImageData(width,height)
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue
  const p=i*4,wet=level>=-depth[i]
  image.data[p]=wet?54:229
  image.data[p+1]=wet?175:179
  image.data[p+2]=wet?169:103
  image.data[p+3]=255
 }
 context.putImageData(image,0,0)
}

export function blackLevels(host,depth,select){
 if(depth.length!==width*height)throw Error('Unexpected Black Sea access grid')
 const area=areaTable(depth)
 const create=tag=>host.ownerDocument.createElement(tag)
 const buttons=choices.map(([level,label])=>{
  const button=create('button'),map=create('canvas'),caption=create('span')
  const heading=create('strong'),estimate=create('small')
  const km2=(Math.round(area(level)/1000)*1000).toLocaleString('en-US')
  button.type='button'
  button.dataset.level=level
  button.setAttribute('aria-pressed','false')
  button.setAttribute('aria-label',label+' lake, '+(-level)+' metres below present sea level, about '+km2+' square kilometres')
  button.onclick=()=>select(level)
  silhouette(map,depth,level)
  heading.textContent=label+' −'+(-level)+' m'
  estimate.textContent='≈ '+km2+' km²'
  caption.append(heading,estimate)
  button.append(map,caption)
  return button
 })
 host.replaceChildren(...buttons)
 let last=-1
 return function update(level){
  const current=choices.findIndex(([n])=>n===level)
  if(current!==last){
   if(last>=0)buttons[last].setAttribute('aria-pressed','false')
   if(current>=0)buttons[current].setAttribute('aria-pressed','true')
   last=current
  }
  return area(level)
 }
}
