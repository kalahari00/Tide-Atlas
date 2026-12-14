// Modern coastline from Natural Earth 1:10m, encoded by build-shore.py.
// Segment boundaries allow viewport culling, including views across ±180°.
export async function closeCoast(){
 const response=await fetch(new URL('./shore.bin.gz',import.meta.url))
 if(!response.ok)throw Error('Close-up shoreline unavailable')
 let buffer=await response.arrayBuffer()
 // Some hosts already decompress a gzip asset when delivering it.
 if(new Uint8Array(buffer)[0]===31){
  const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
  buffer=await new Response(stream).arrayBuffer()
 }
 const data=new DataView(buffer),lines=[]
 if(data.getUint32(0)!==0x54415331)throw Error('Invalid shoreline header') // TAS1
 const count=data.getUint32(4,true)
 let pos=8
 for(let i=0;i<count;i++){
  const edges=data.getUint8(pos++),p=new Float32Array(2*(edges+1))
  let x=data.getInt32(pos,true),y=data.getInt32(pos+4,true)
  pos+=8
  let x1=x,x2=x,y1=y,y2=y
  p[0]=x/16384;p[1]=y/16384
  for(let j=1;j<=edges;j++){
   x+=data.getInt16(pos,true);y+=data.getInt16(pos+2,true)
   pos+=4
   p[2*j]=x/16384;p[2*j+1]=y/16384
   x1=Math.min(x,x1);x2=Math.max(x,x2);y1=Math.min(y,y1);y2=Math.max(y,y2)
  }
  lines.push({p,x1:x1/16384,x2:x2/16384,y1:y1/16384,y2:y2/16384})
 }
 if(pos!==buffer.byteLength||!count)throw Error('Invalid shoreline length')
 return lines
}
