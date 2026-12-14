// Calendar years before 1950. Rounded North Atlantic climate interval.
// Regional timing varies. See Cheng et al. (2020), doi:10.1073/pnas.2007869117.
export const dryas={older:12900,younger:11700,jump:12500}
export const inDryas=age=>age>=dryas.younger&&age<=dryas.older

// Use the chart's own axis bounds. A clipped time span can intersect
// either end of the interval, or lie entirely inside it.
export function dryasBand({left,right,past,recent}){
 const start=Math.min(past,dryas.older),end=Math.max(recent,dryas.younger)
 if(start<=end||right<=left)return null
 const scale=(right-left)/(past-recent)
 return [left+(past-start)*scale,(start-end)*scale]
}

export function shadeDryas(chart){
 if(!chart.coords)return
 const band=dryasBand(chart.coords)
 if(!band)return
 const [x,width]=band,{y,hi,lo}=chart.coords
 const top=y(hi),bottom=y(lo)
 if(bottom<=top)return
 const ctx=chart.getContext('2d')
 ctx.save()
 // Keep the existing cursor, sea-level curve and pulse marks in front.
 ctx.globalCompositeOperation='destination-over'
 ctx.fillStyle='#79caff'
 if(width>3){
  ctx.globalAlpha=.85
  ctx.fillRect(x,top,1,bottom-top)
  ctx.fillRect(x+width-1,top,1,bottom-top)
 }
 ctx.globalAlpha=width>3?.23:.8
 ctx.fillRect(x,top,width,bottom-top)
 ctx.restore()
}
