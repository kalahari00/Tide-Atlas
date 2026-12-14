// All area figures use the same annual series. Reported values and August
// water outlines are independent records, with their own temporal coverage.
const observations='<p>The annual areas come from <a href="https://www.cawater-info.net/library/eng/aral-sic-icwc-2020-e.pdf#page=16">UNESCO, <i>Aral Sea and the Aral Region</i> (2020), Table 2.1, pp. 16–17</a>, compiled by SIC ICWC. The atlas converts thousands of square kilometres to km². From 1986 the total adds the northern and southern values. From 2007 the southern figure adds the eastern and western lobes.</p>'
const satellites='<p><a href="https://science.nasa.gov/earth/earth-observatory/world-of-change/aral-sea/all-images/">NASA Earth Observatory · Terra/MODIS</a> provides one August image for each year from 2000 through 2018. The gold line is NASA’s 1960 shoreline. Tide Atlas traces the main bodies of visible water in turquoise. Wet mud, cloudy water and narrow channels make the edges approximate. The graph uses published yearly areas. A single summer image can show more or less water.</p>'
const estimate='<p>Before 2000 the colored lake is an illustration. The atlas fits each year’s reported area to the 1960 boundary using relative elevations from <a href="https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29">GEBCO 2025</a>. The fixed land background comes from NASA’s August 2014 image. The estimated shapes do not establish the exact shoreline or the date when a channel closed. Areas for 1966–69 and 1976–79 are linearly interpolated across gaps in the table.</p>'
const cause='<p>Beginning in the 1960s, water from the Amu Darya and Syr Darya was diverted for irrigation. Less reached the lake. See <a href="https://science.nasa.gov/earth/earth-observatory/world-of-change/aral-sea/">NASA’s account of the retreat</a> and <a href="https://science.nasa.gov/earth/earth-observatory/north-aral-sea-recovery-7645/">the northern recovery</a>. The pin marks the approximate site of the permanent dam completed in 2005.</p>'
export const cases={
 aral:{
  label:'Aral Sea',tag:'Whole sea · 1960–2018',title:'Where did the Aral Sea go?',
  intro:'Irrigation diverted the rivers that fed this inland sea. Press Play to watch nearly 90% of its water surface disappear, then compare the two remaining basins.',
  metrics:['Water area','Since 1960','Area lost'],axis:'Aral Sea area · km²',range:[0,75000,15000],
  base:'2000 shore',keys:['Selected shore','1960 shore'],
  jumps:[[1960,'1960'],[1980,'1980'],[1990,'1990'],[2000,'2000'],[2014,'2014'],[2018,'2018']],
  notes:observations+estimate+satellites+cause
 },
 north:{
  label:'North Aral',tag:'Kok-Aral Dam · 2000–2018',title:'Why did the north refill?',
  intro:'The permanent dam held more Syr Darya water in the north from 2005 onward. Compare the 2004 shoreline with the years after construction.',
  metrics:['North area','Since 2004','Dam status'],axis:'North Aral area · km²',range:[2400,3600,300],mark:2005,
  base:'2004 shore',keys:['August shore','1960 shore'],
  jumps:[[2000,'2000'],[2004,'2004'],[2005,'2005'],[2007,'2007'],[2014,'2014'],[2018,'2018']],
  notes:satellites+observations+cause
 },
 south:{
  label:'South Aral',tag:'Western and eastern lobes · 2000–2018',title:'The disappearing eastern basin',
  intro:'Watch the shallow eastern lobe fade while the deeper western channel remains. Compare the dry summer of 2014 with the return of water in 2015.',
  metrics:['South area','Since 2000','Area lost'],axis:'South Aral area · km²',range:[0,25000,5000],
  base:'2000 shore',keys:['August shore','1960 shore'],
  jumps:[[2000,'2000'],[2009,'2009'],[2010,'2010'],[2014,'2014'],[2015,'2015'],[2018,'2018']],
  notes:satellites+observations+cause
 },
 natural:{
  label:'Natural divide',tag:'Illustrative terrain · 200 years',title:'Can one lake become two?',
  intro:'As the water falls below a ridge, each basin can settle at its own level. Change the ridge height or either river to test it.',
  metrics:['West level','East level','Total water area'],axis:'Lake levels · m',range:[0,25,5],
  views:[],base:'Starting shore',keys:['West or joined','Exposed bed','East'],
  presets:['Two lakes','West spills east','One lake'],
  notes:'<p>This is an invented valley for testing natural separation. A real example is ancient <a href="https://pubs.usgs.gov/wri/1985/4262/report.pdf">Lake Lahontan</a>, where low passes controlled which basins shared water. Its history illustrates the mechanism. The values here are hypothetical.</p><p>Both sides start at 23 m above the western floor. The eastern floor is 3 m higher. Each side receives its own river flow and loses 750 mm of water per year after rain. We calculate storage and surface area from the same 250 m grid used for the map, taking four steps per year. Adjusting the ridge changes the inner slopes of both basins. The dashed line on the graph marks the lowest pass.</p><p>Above the pass the two basins share a level. Below it, each side keeps its water until one reaches the pass and spills into the other. Under steady inputs a smaller lake can balance whenever its river supply equals net evaporation over its surface. The model omits seepage, erosion and delays in flow through the pass.</p>'
 }
}
export const ridgeCases=[[16,.85,.38],[16,1.55,.18],[7,1.5,.5]]

export function message(id,s){
 const t=s.t
 if(id==='north'){
   if(t<2005)return 'The northern lake is already separate. The dam site is at the narrow outlet near its southern edge.'
   if(t===2005)return 'The permanent Kok-Aral Dam was completed this year. The August image alone cannot date its completion.'
   if(t<=2008)return 'The expanding northeast bay shows the recovery. Switch to South Aral to compare the same year.'
   return 'The dam retained river water, but the lake still fluctuated. From 2007 to 2018 its reported area ranged from 3,030 to 3,430 km².'
 }
 if(t<1986)return 'The Amu Darya and Syr Darya once sustained a single sea. As less river water reached it, evaporation exposed more of the lake bed.'
 if(t<2000)return 'The record now gives the north and south separately. The northern basin covers '+s.north.toLocaleString('en-US')+' km² and the southern basin '+s.south.toLocaleString('en-US')+' km².'
 if(t===2014)return 'In August the eastern lobe dried out. The annual record still reports 960 km² there. Select 2015 to see water return.'
 if(t===2015)return 'Water has returned to the eastern basin. Compare the long western channel, which held water through the previous summer.'
 if(t===2018)return 'The north retained a lake behind the dam. The south had lost more than four fifths of its 2000 surface area.'
 if(t===2010||t===2017)return 'The eastern shallows have flooded again. Compare the previous year to see how far the shore moved.'
 if(t===2005)return 'The Kok-Aral Dam was completed in the north this year. The southern lake continued to contract.'
 if(t>=2006&&t<=2009)return 'Drought reduced water reaching the south through the Amu Darya. The shallow eastern lobe shrank especially fast.'
 if(t>=2011)return 'Compare the retreat of the eastern shallows with the long, narrow lake that remains in the west.'
 return 'The two basins are now clearly separate. The gold line traces the much larger lake of 1960.'
}
