// Water and conservative salt in a tidally disconnected basin.
// Annual flux units: km³/yr for runoff, mm/yr for precipitation and evaporation.
// The bed-height table has 1 m bins from −135 down to −335 m.
// Absolute salt mass is arbitrary. Initial concentration is exactly one.
// One repeatable illustrative weather sequence, not a paleoclimate reconstruction.
// Correlated multi-year fluctuations and shorter variations share a fixed seed.
// Center and normalize so the 1,000 applied annual anomalies average to zero.
function weatherSequence(){
 let seed=124731,slow=0
 const noise=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1}
 const series=Array.from({length:1000},()=>{
  slow=.967*slow+.21*noise()
  return Math.tanh(slow*1.7+.34*noise())
 })
 const mean=series.reduce((a,b)=>a+b,0)/1000
 const radius=Math.max(...series.map(x=>Math.abs(x-mean)))
 return series.map(x=>(x-mean)/radius)
}
const climate=weatherSequence()
export function simulate(rows,river,rain,evap,variable=false){
 if(rows.length!==201||rows[0][0]!==-135||rows[200][0]!==-335||
    ![river,rain,evap].every(v=>Number.isFinite(v)&&v>=0))throw Error('Invalid water budget')
 const cap=rows[0][2],min=rows[200][2],initial=rows[1][2]
 let volume=initial,salt=initial,series=[],spilled=0
 for(let yr=0;yr<=1000;yr++){
  // Exact inversion between tabulated volumes. The bed heights are integers.
  let i=0,j=rows.length-1
  while(j-i>1){
   const k=(i+j)>>1
   if(rows[k][2]>=volume)i=k
   else j=k
  }
  const d=(rows[i][2]-volume)/(rows[i][2]-rows[j][2])
  const level=rows[i][0]-d
  const area=rows[d<1e-8?i:j][1]
  const anomaly=variable?climate[Math.min(999,yr)]:0
  const runoff=river*(1+.55*anomaly),precip=rain*(1+.32*anomaly),loss=evap*(1-.2*anomaly)
  const balance=runoff+area*(precip-loss)/1e6
  const overflow=Math.max(0,volume+balance-cap)
  series.push({yr,runoff,precip,loss,anomaly,volume,level,area,balance,overflow,spilled,concentration:salt/volume})
  if(yr===1000||volume<=min)break
  volume+=balance
  if(volume>cap){
    // Remove excess water at the mixed concentration. Evaporation removes no salt.
    salt*=cap/volume
    volume=cap
    spilled+=overflow
  }
  if(volume<min)volume=min
 }
 return series
}

export const gates=[
 {id:'tsugaru',name:'Tsugaru',lon:140.3083,lat:41.3583,sill:-135,span:6.6,area:'Honshu and Hokkaido',text:'The last marine route to close in this grid runs between Honshu and Hokkaido. At −134 m it clears the barrier by just one metre.'},
 {id:'tsushima',name:'Korea / Tsushima',lon:129.1083,lat:34.3917,sill:-121,span:9,area:'Korea and Kyushu',text:'Tsushima divides the southern passage into two channels. The map tests the easiest route across the whole strait. A narrow western channel may have persisted during the glacial low.'},
 {id:'soya',name:'Sōya',lon:141.9583,lat:45.7917,sill:-60,span:7,area:'Hokkaido and Sakhalin',text:'A land connection to Sakhalin forms here when sea level falls below the sill. This crossing alone would not take a traveler to Honshu.'},
 {id:'tatar',name:'Tatar',lon:141.5417,lat:52.4417,sill:-5,span:5,area:'Sakhalin and the mainland',text:'The shallow Nevelskoy narrows sit at the northern end of the Tatar Strait. This is the first of the four routes to close as sea level falls.'}
]
export const openCount=level=>gates.filter(g=>level>=g.sill).length

// Akbari et al. (2020), section 3.3, Fig. 5 and Table 1.
// First pair illustrates equilibrium, others are historical period means.
// Discharge (km³/y), evaporation less rain (mm/y).
export const caspianCases=[[270,750],[264,755],[305,690],[260,786]]
export function caspian(q,e) {
 const slope=7684, area=h=>380000+slope*(h+26)
 const target=q*1e6/e, equilibrium=-26+(target-380000)/slope
 const points=[]
 let h=-27.5
 for(let t=0;t<=250&&h>=-29&&h<=-26;t++){
   const a=area(h),balance=q-a*e/1e6
   points.push({h,a,rate:1e5*balance/a})
   // Solve ΔV = (A Δh + slope Δh²/2) / 1000 exactly for this year's flux.
   h+=2000*balance/(a+Math.sqrt(a*a+2000*slope*balance))
 }
 return {points,target,equilibrium}
}
