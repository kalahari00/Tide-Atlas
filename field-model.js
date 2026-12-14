// The atlas curve ends at 330 ka. Older evidence uses a modern locator.
export const horizon=330000
export const active=(p,t)=>p.older!==null&&p.younger<=t&&t<=p.older
export const format=n=>n.toLocaleString('en-US')
export const date=t=>t===0?'Present':format(t)+' BP'
export const year=t=>t>21000?'':t>1950?(t-1950)+' BCE':t===1950?'c. 1 CE':(1950-t)+' CE'
export const ranges=[21000,330000,1600000]
export const scaleAt=t=>ranges.find(n=>t<=n)??ranges.at(-1)
export const config={
 indus:{name:'South Asia',view:[78.4,20.5,36,32],windows:[[71.95,27.55,15.3,12.1],[78.4,19.25,25,29.3],[71.6,26.75,15.8,11.5]],tabs:['Indus towns','Deep time','Waterways'],ages:[4200,74000,8000]},
 anatolia:{name:'Anatolia & northern Syria',view:[35.3,38.8,22,9.4],windows:[[36.7,37.35,10.8,5.65],[34.4,38.95,20.8,8.1],[36.3,38.4,18.8,8.45]],tabs:['Early communities','Cities & shrines','Waterways'],ages:[11000,3200,12500]}
}
export function parseAge(raw,fallback,max){
 if(raw===null||!raw.trim()||!Number.isFinite(+raw))return fallback
 return Math.max(0,Math.min(max,Math.round(+raw)))
}
export function readStart(k,groups,q){
 const id=q.get('place'),a=groups.findIndex(ps=>ps.some(p=>p.id===id))
 const requested=+q.get('age')
 const fallback=k==='indus'&&requested>=12000&&requested<=13000?1:
   k==='indus'&&requested>21000?1:k==='anatolia'&&requested>0&&requested<=5350?1:0
 const mode=a>=0?a:q.has('group')&&[0,1,2].includes(+q.get('group'))?+q.get('group'):fallback
 const group=groups[mode],p=group.find(p=>p.id===id)
 const t=parseAge(q.get('age'),p?.age??config[k].ages[mode],k==='indus'?1600000:21000)
 return {mode,age:t,selected:p||group.find(d=>active(d,t))||group[0]}
}
export function recordStyle(k,id){
 if(!id||id==='none')return null
 if(k==='indus'&&['6000','12000'].includes(id))return {kind:'land',title:'Land use · '+date(+id)+' ± 250 years',age:+id,window:config.indus.view,credit:'LandCover6k · Hill (2025), CC BY 4.0 · doi:10.6084/m9.figshare.24356209.v1'}
 if(k==='anatolia'&&['sites','mba','lba'].includes(id))return {kind:'bronze',title:{sites:'Bronze Age sites',mba:'Middle Bronze Age',lba:'Late Bronze Age'}[id],window:[29.85,38.95,12.9,7.85],credit:'LuwianSiteAtlas · Zangger & Aşınmaz (2025), CC BY 4.0 · doi:10.5281/zenodo.17128262'}
 if(k==='anatolia'&&id==='dates')return {kind:'dates',title:'Radiocarbon coverage · all periods',window:config.anatolia.view,credit:'NERD v6 · Palmisano et al. (2022), CC BY 4.0 · doi:10.5281/zenodo.7107507'}
 return null
}
export function lakeView(id){
 return {konya:[33.18,37.64,2.7,1.55],sambhar:[75.067,26.952,.45,.27],didwana:[74.577,27.377,.14,.12]}[id]
}
