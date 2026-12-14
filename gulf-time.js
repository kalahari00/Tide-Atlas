// Dates are calendar years before 1950. Crossing the older end makes
// evidence eligible for display. This does not date a site's foundation.
export function phaseAt(record,age){
 if(!record.spans.length)return 'undated'
 if(record.spans.some(([old,young])=>age<=old&&age>=young))return 'current'
 return age>record.spans[0][0]?'future':'earlier'
}
export function evidenceAt(places,dates,age,settings){
 const visible=[],states={},events=[]
 let earlier=0,local=0,broad=0,period=0,unknown=0
 for(const p of places){
  const id=p[0],record=dates[id],phase=phaseAt(record,age)
  const survey=record.quality==='pottery'
  const hidden=phase==='future'||phase==='earlier'&&(!settings.earlier||survey)||survey&&!settings.pottery||phase==='undated'&&!settings.undated
  const city=record.cityBP!=null&&age<=record.cityBP
  const recent=(city&&record.cityBP-age<=90)||record.spans.some(([first])=>first>=age&&first-age<=90)
  states[id]={phase,hidden,city,recent:recent&&!survey,quality:record.quality}
  if(!survey)for(const [t] of record.spans)events.push([t,id])
  if(record.cityBP)events.push([record.cityBP,id])
  if(hidden)continue
  visible.push(p)
  if(phase==='earlier')earlier++
  else if(phase==='undated')unknown++
  else if(survey)period++
  else if(record.quality==='broad')broad++
  else local++
 }
 events.sort((a,b)=>b[0]-a[0])
 return {visible,states,earlier,local,broad,period,unknown,
  next:events.find(([t])=>t<age),last:events.findLast(([t])=>t>=age)}
}
export const dateLabel=r=>r.spans.map(([a,b])=>(a===b?'≈ '+a.toLocaleString('en-US'):a.toLocaleString('en-US')+'–'+b.toLocaleString('en-US'))+' BP').join(' · ')||'No independent date'
