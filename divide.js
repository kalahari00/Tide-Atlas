// An idealized valley with two hollows. Lengths in km, height in metres.
// Area and volume are calculated from the same 250 m grid used for the map.
export const width=640, height=420, cellArea=.25*.25, initial=23
const bins=1600, step=.05
const sq=x=>x*x
export function valley(sill){
 const bed=new Float32Array(width*height)
 const counts=[new Uint32Array(bins),new Uint32Array(bins)]
 for(let i=0;i<width;i++){
  const x=(i-width/2)*.25,side=+(x>=0),r=Math.abs(x)/(side?33:36)
  const floor=side?3:0
  const axis=5*Math.sin(.077*x)+3*Math.sin(.17*x)+1.1*Math.sin(.32*x)
  const base=floor+sq(r*r-1)*(r<1?sill-floor:13)
  const span=(side?25:29)*(1+.1*Math.cos(.25*x)+.09*Math.cos(.43*x+.2)+.045*Math.sin(1.01*x))
  for(let j=0;j<height;j++){
   const y=(j-height/2)*.25,dy=y-axis
   const detail=.12*Math.sin(.47*x+.13*y)*Math.sin(.33*y)+.06*Math.sin(.72*y-.9*x)+.03*Math.sin(x*2.3+y)
   const z=base+sq(dy/span)*24*(1+detail)
   const k=Math.min(bins-1,Math.round(z/step))
   bed[j*width+i]=k*step
   counts[side][k]++
  }
 }
 const table=arr=>{
   const a=[],v=[0]
   let area=0
   for(let k=0;k<bins;k++){
     area+=arr[k]*cellArea
     a.push(area)
     v.push(v[k]+area*step/1000)
   }
   function volume(h){
     const k=Math.min(bins-1,Math.floor(h/step))
     return v[k]+(h-step*k)*a[k]/1000
   }
   function invert(w){
     let lo=0,hi=bins
     while(hi-lo>1){
       const k=(lo+hi)>>1
       // At an exact elevation, cells on the rim have zero depth.
       // Suppress roundoff from splitting a shared volume at the sill.
       if(v[k]<w-1e-10)lo=k
       else hi=k
     }
     if(w<=1e-10)return {v:w,h:a.findIndex(n=>n>0)*step,a:0}
     const h=Math.abs(w-v[hi])<1e-10?step*hi:step*lo+(w-v[lo])*1000/a[lo]
     return {v:w,h,a:a[lo]}
   }
   return {volume,invert,cap:volume(sill)}
 }
 const [west,east]=counts.map(table)
 const joint=table(counts[0].map((n,i)=>n+counts[1][i]))
 return {bed,west,east,joint,sill}
}
export function evolve({west,east,joint,sill},qWest,qEast,loss){
 let w=west.invert(west.volume(initial)),e=east.invert(east.volume(initial))
 const series=[]
 // Four equal steps per year. Net loss is E−P in mm/y, fluxes in km³/y.
 for(let yr=0;yr<=200;yr++){
   let spill=0
   if(yr)for(let i=0;i<4;i++){
     let a=w.v+.25*(qWest-w.a*loss/1e6)
     let b=e.v+.25*(qEast-e.a*loss/1e6)
     if(a+b>west.cap+east.cap){
       const h=joint.invert(a+b).h
       const vol=west.volume(h)
       b=a+b-vol;a=vol
     }else if(a>west.cap){
       spill+=a-west.cap;b+=a-west.cap;a=west.cap
     }else if(b>east.cap){
       spill-=b-east.cap;a+=b-east.cap;b=east.cap
     }
     w=west.invert(Math.max(0,a));e=east.invert(Math.max(0,b))
   }
   const joined=w.h>sill+1e-6&&e.h>sill+1e-6
   series.push({t:yr,w,e,spill,joined,sill,area:w.a+e.a})
 }
 return series
}
