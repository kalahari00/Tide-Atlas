// Reference windows, not interpolation. A value of -1 means no lake test
// is selected. Neither the size of a gap nor a model boundary dates drying.
export function levels(t,manual={}){
 const inRange=(old,young)=>t<=old&&t>=young
 return {
  chad:manual.chad??(inRange(11500,10400)||inRange(9400,8100)||inRange(6600,5000)?2:inRange(4700,3100)?0:inRange(3099,2900)?1:-1),
  faiyum:manual.faiyum??(inRange(8400,6200)?2:inRange(4400,3000)?0:-1),
  shati:manual.shati??(inRange(7400,5300)?2:-1),
  // West Nubia is left manual. The paper reports radiocarbon years.
  nubia:manual.nubia??-1
 }
}
export function phase(age){
 if(age>14800)return ['Before the monsoon advanced','During the glacial low, dunes spread into the Chad basin. Watch the continental shelves shrink as the ocean rises.']
 if(age>12900)return ['A wetter interval begins','Less dust reached the Atlantic. Runoff increased in parts of the Sahara and the Chad basin began to fill.']
 if(age>11500)return ['The Younger Dryas','Rainfall weakened again in parts of North Africa. Offshore records differ from one latitude to another.']
 if(age>8200)return ['The Green Sahara','High beaches mark the former shore of Lake Mega-Chad. Look for fishing communities at Gobero and Takarkori.']
 if(age>7100)return ['An interruption','A dry episode near 8,200 BP appears in several records. Gobero has a gap in occupation. The duration of local drought varied.']
 if(age>5500)return ['Water becomes less reliable','Some lakes returned to high levels just as camps in the Egyptian desert became less common. Compare the dated records.']
 if(age>4500)return ['A shifting population','The large Chad lake retreated around 5,000 BP. Communities persisted near some wadis, in highlands and along the Nile.']
 return ['Different refuges','Many ancient basins are dry today. People continued to live near water in the Sahel, oases and river valleys.']
}
export function nearest(series,t){
 if(t<series[0][0]||t>series.at(-1)[0])return null
 return series.reduce((a,b)=>Math.abs(a[0]-t)<=Math.abs(b[0]-t)?a:b)
}
