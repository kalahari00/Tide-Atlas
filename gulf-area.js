// build-gateways.py writes a 1′ grid from 31° N southward, cut at 55.5° E.
// Integrate each cell between its latitude edges on the atlas reference sphere.
const width=600,rows=480,step=Math.PI/(180*60),radiusKm=6371.0088
const cellArea=Float64Array.from({length:rows},(_,row)=>{
 const north=(31*60-row)*step
 return radiusKm**2*step*(Math.sin(north)-Math.sin(north-step))
})

// Area in km² gaining ocean access between two levels in metres relative to
// present. Zero bytes are outside the mask. For nonzero bytes, the threshold
// is the negative of the encoded spill depth, inclusive at first contact.
export function gulfAdvance(depth,olderLevel,youngerLevel){
 if(!(depth instanceof Uint8Array)||depth.length!==width*rows)
  throw new TypeError('Expected a 600 × 480 single-channel Gulf access grid')
 if(!Number.isFinite(olderLevel)||!Number.isFinite(youngerLevel))
  throw new TypeError('Expected two finite sea levels in metres')
 if(youngerLevel<=olderLevel)return 0
 let area=0
 for(let row=0,i=0;row<rows;row++){
  let count=0
  for(const end=i+width;i<end;i++){
   const d=depth[i]
   if(d&&olderLevel< -d&&youngerLevel>= -d)count++
  }
  area+=count*cellArea[row]
 }
 return area
}
