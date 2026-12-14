// Dates are years BP. A null breaks the illustrative line across evidence gaps.
export function heightAt(curve,t){
 if(!curve?.length||t>curve[0][0]||t<curve.at(-1)[0])return null
 for(let i=0;i<curve.length;i++){
  const [a,h]=curve[i]
  if(a===t)return h
  if(t>a){
   const [past,old]=curve[i-1]
   return old==null||h==null?null:old+(h-old)*(past-t)/(past-a)
  }
 }
 return null
}
export function cells(data,t){
 const {grid:g,groups}=data
 if(t>g.older||t<g.younger)return null
 const values=new Uint32Array(g.rows*g.cols)
 let count=0
 for(const [older,younger,list] of groups)if(older>=t&&t>=younger){
  for(let i=0;i<list.length;i+=2){values[list[i]]+=list[i+1];count+=list[i+1]}
 }
 return {values,count}
}
export function closest(items,t){
 return items.reduce((best,p)=>Math.abs(p[0]-t)<Math.abs(best[0]-t)?p:best)
}

// Grouping by published source lets visitors see why the same count can
// describe very different evidence on two dates.
export function cellDetails(data,index,age){
 const out=[]
 for(const [culture,older,younger,volume,pages,rows] of data.details){
  if(age>older||age<younger)continue
  for(let j=0;j<rows.length;j+=2)if(rows[j]===index){
   out.push({culture,older,younger,volume,pages,total:rows[j+1]})
   break
  }
 }
 return out.sort((a,b)=>b.total-a.total)
}
