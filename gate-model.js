// BP increases into the past. Published ages and the threshold experiment
// intentionally use separate clocks. A specific crest need not reproduce a
// paper's calibrated date on a global mean sea-level curve.
import {sea,matches} from './time.js?pulses=1'
export const records = {
 gradual:{
  title:'High lake · gradual exchange',paper:'Aksu & Hiscott (2022)',start:9500,view:11100,
  points:[[11100,'Delta builds'],[10200,'Salt wedge'],[9500,'Shell signal'],[7500,'Faunal change']],
  note:'The review interprets a delta south of the Bosporus as evidence of outflow. Salt water may have entered underneath the outward current later. These dates mark evidence for exchange. The lake and sill lines are a test of that interpretation.'
 },
 nicholas:{
  title:'Low lake · 400-year rise',paper:'Nicholas et al. (2011)',start:9600,view:9700,years:400,bed:-107,
  points:[[9600,'Rise begins'],[9200,'Shelf inundation']],
  note:'Peat and shell dates support a proposed rise from about −107 m between 9,600 and 9,200 calendar years BP. The map interpolates the rise linearly to the global curve. Salinity continued changing for at least another millennium.'
 },
 rapid:{
  title:'Low lake · rapid flood',paper:'Yanchilina et al. (2017)',start:9300,view:9320,years:20,bed:-120,
  points:[[9320,'Before'],[9300,'Proposed flood'],[9280,'After']],
  note:'The authors propose rapid shelf drowning around 9,300 calendar years BP. This illustration uses a −120 m lake and a 20-year rise. Both are scenario choices within a disputed interpretation. The exact starting level and duration remain uncertain.'
 },
 soulet:{
  title:'Marine inflow · dated markers',paper:'Soulet et al. (2011)',start:8995,view:8995,
  points:[[9140,'Older bound'],[8995,'Inflow'],[8850,'Younger bound'],[8080,'Lake fauna fade']],
  note:'Initial marine inflow is dated to 8,995 ± 145 calendar years BP. Lake species disappear around 8,080 ± 250 BP. The authors infer a former sill near −23 ± 5 m. This view marks water exchange on a reference shoreline at global sea level. It does not infer a rise from the fossil dates.'
 },
 barrier:{
  title:'Higher barrier · breach test',paper:'Test a former sill',view:9100,
  note:'Raise the crest to delay overtopping. This experiment holds the lake at its starting level until the ocean reaches the crest. It then lowers the crest toward −35 m and raises the lake over the interval you select. You choose the duration. The model does not calculate flow speed.'
 },
 oasis:{
  title:'Gulf Oasis · Rose (2010)',paper:'Jeffrey I. Rose (2010)',view:14000,
  points:[[14000,'Gulf plain'],[12000,'First advance'],[9000,'Later advance'],[8500,'New coast'],[7500,'Coastal settlements'],[6500,'More recorded sites']],
  note:'Did people move from the river valley to the new coast? Rose proposed that some did. He reports an increase from about ten known shoreline sites to more than sixty between 7,500 and 6,500 years ago. The buttons select dates from his discussion. Tide Atlas draws the shoreline. It cannot identify settlements or trace migrations.'
 },
 gulf:{
  title:'Hormuz · barrier test',paper:'Test the western approach',view:14400,
  points:[[11500,'Western Gulf'],[10400,'Advance'],[9200,'Advance'],[8800,'Marine conditions']],
  note:'The atlas has a −83 m threshold for the eastern depression. Raising the crest tests a hypothetical lost barrier. The spill path still controls which interior basins can fill. The date buttons refer to western Gulf cores studied by Naderi Beni et al. (2024).'
 }
}
export const isTest=id=>id==='gulf'||id==='barrier'
export const outlets={
 '-40':'Georgievski & Stanev (2006) used −40 m in their model. Hiscott et al. (2007) infer a lake above about −40 m for overflow.',
 '-37':'Aksu & Hiscott (2022) cite today’s southern Bosporus sill at −37 m. The ancient crest remains uncertain.',
 '-30':'Ryan et al. (2003) argue for a spillway shallower than −30 m and a later drawdown. This tests their approximate boundary only.'
}
export function experiment(id,crest,bed,duration,sill=-37,head=0){
 const rec=records[id],gulf=id==='gulf',test=isTest(id)
 if(id==='oasis'){
  // Archaeological dates provide context only. Use the unmodified atlas.
  return {stateAt(age){
   const phase=age>14000?'Exposed plain':age>12000?'The sea advances':age>=11000?'First Gulf shoreline advance':
    age>9000?'The coastline moves inland':age>=8000?'Second Gulf shoreline advance':age>7500?'The new shoreline':'More recorded coastal sites'
   return {ocean:sea(age),local:null,crest:null,phase}
  }}
 }
 const start=test?matches(crest)[0][0]:rec.start
 const years=test?duration:rec.years||0
 const prior=test?bed:rec.bed
 const base=gulf?-83:-35
 function stateAt(age){
  const ocean=sea(age)
  if(id==='gradual')return {ocean,local:Math.max(sill+head,ocean),crest:sill,marine:age<=9500,
   phase:age>11100?'High lake reference':age>10200?'Delta evidence for outflow':age>9500?'Salt wedge in the strait':age>7500?'Marine signal in shells':'Salt-tolerant fauna'}
  if(id==='soulet')return {ocean,local:ocean,crest:null,marine:age<=start,
   phase:age>start?'Lake reference':age>8080?'Initial marine inflow':'Lake species disappear'}
  const fraction=Math.min(1,Math.max(0,(start-age)/years))
  const local=fraction===1?ocean:gulf?(fraction===0?null:-83+(ocean+83)*fraction):prior+(ocean-prior)*fraction
  return {ocean,local,crest:test?crest+(base-crest)*fraction:null,marine:age<=start,
   phase:age>start?(gulf?'Marine entry blocked':'Lake before inflow'):fraction<1?'Water entering basin':'Connected to ocean'}
 }
 return {stateAt,start,end:start-years,years}
}
