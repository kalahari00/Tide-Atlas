// Aral Sea area figures use the same annual series. Reported values and August
// water outlines are independent records, with their own temporal coverage.
const observations='<p>The annual areas come from <a href="https://www.cawater-info.net/library/eng/aral-sic-icwc-2020-e.pdf#page=16">UNESCO, <i>Aral Sea and the Aral Region</i> (2020), Table 2.1, PDF pp. 16–17</a>, compiled by SIC ICWC. The report is © UNESCO, 2020. The atlas converts thousands of square kilometres to km². From 1986 the total adds the northern and southern values. From 2007 the southern figure adds the eastern and western lobes.</p>'
const satellites='<p><a href="https://science.nasa.gov/earth/earth-observatory/world-of-change/aral-sea/all-images/">NASA Earth Observatory · Terra/MODIS</a> provides one August image for each year from 2000 through 2018. The gold line is NASA’s 1960 shoreline. See <a href="https://science.nasa.gov/earth/faq/">NASA’s image reuse terms</a>. Tide Atlas traces the main bodies of visible water in turquoise. Wet mud, cloudy water and narrow channels make the edges approximate. The graph uses published yearly areas. A single summer image can show more or less water.</p>'
const estimate='<p>Before 2000 the colored lake is an illustration. The atlas fits each year’s reported area to the 1960 boundary using relative elevations from <a href="https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29">GEBCO 2025</a>. The fixed land background comes from NASA’s August 2014 image. The estimated shapes do not establish the exact shoreline or the date when a channel closed. Areas for 1966–69 and 1976–79 are linearly interpolated across gaps in the table.</p>'
const cause='<p>Beginning in the 1960s, water from the Amu Darya and Syr Darya was diverted for irrigation. Less reached the lake. See <a href="https://science.nasa.gov/earth/earth-observatory/world-of-change/aral-sea/">NASA’s account of the retreat</a> and <a href="https://science.nasa.gov/earth/earth-observatory/north-aral-sea-recovery-7645/">the northern recovery</a>. The pin marks the approximate site of the permanent dam completed in 2005.</p>'
const bayCredit='<p>Source: EC JRC/Google · <a href="https://global-surface-water.appspot.com/download">Global Surface Water v1.5</a> · <a href="https://doi.org/10.1038/nature20584">Pekel et al. (2016)</a>. Contains modified <a href="https://ewds.climate.copernicus.eu/licences/ec-sentinel">Copernicus Service information</a> 2026. The atlas ranks shoreline cells by Landsat water occurrence in 1984–2024 and proximity to the lake. Water fills connected cells until it reaches the selected area. These outlines approximate where water might spread. They cannot reconstruct the exact shore on a particular date. Land relief uses Natural Earth and GEBCO 2025. The main Caspian area scale draws on <a href="https://doi.org/10.1088/1748-9326/abaad8">Akbari et al. (2020)</a> under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. See <a href="sources.html#bay">full credits and reuse terms</a>.</p>'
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
 bay:{
  label:'Caspian bay',tag:'Kara-Bogaz-Gol · 1978–1993',title:'Why did the bay dry up?',
  intro:'A dam cut off the bay’s water supply from the Caspian Sea in 1980. Press Play to see the bay shrink and water return after the strait reopened.',
  metrics:['From Caspian','Bay area ≈','Passage'],axis:'Annual inflow to bay · km³',range:[0,32,8],mark:1980,
  views:['Bay','Whole sea'],base:'1980 shore',keys:['Caspian Sea','Bay water','Salt flat'],
  jumps:[[1978,'1978'],[1980,'Closed · 1980'],[1984,'1984'],[1988,'1988'],[1992,'1992'],[1993,'1993']],
  notes:'<p>The graph shows annual flow into the bay from <a href="https://www.jodc.go.jp/info/ioc_doc/Workshop/138836eo.pdf#page=19">Shiklomanov, Georgievsky and Kopaliani (1995), IOC Workshop Report 108 supplement, Table 4</a>. A limited supply resumed in September 1984. The dam came down in June 1992, so the 1992 graph includes months after reopening while the map uses the April reference.</p><p>Bay outlines illustrate a sequence of approximate areas. <a href="https://archive.iwlearn.net/caspianenvironment.org/NewSite/DocCenter/Contract%20Reports/Climate_Change/Report_Panin_TDA_CC_1.pdf?dir=NewSite%2FDocCenter%2FContract+Reports%2FClimate_Change%2F&amp;file=Report_Panin_TDA_CC_1.pdf#page=35">Panin, p. 35</a>, gives 9,500 km² before closure and 300–400 km² in 1984. <a href="https://doi.org/10.3319/TAO.2008.19.1-2.71(SA)">Lebedev and Kostianoy (2008), §8</a>, give 4,600 km² in April 1992. We hold the 1980 area for earlier years, use 350 km² in 1984 and connect these stages linearly, including a step toward the full satellite footprint by 1996. The parent sea stays fixed for context. See <a href="https://eros.usgs.gov/earthshots/kbg-water-level">USGS imagery</a>.</p>'+bayCredit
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

export const flows=[5.7,7.1,0,0,0,0,1,1.8,2,1.6,1.6,1.6,1.6,1.6,12.7,31.6]
export function bayHistory(){
 return flows.map((y,i)=>{
   const t=1978+i
   const a=t<=1980?9500:t<=1984?9500-9150*(t-1980)/4:t<=1992?350+4250*(t-1984)/8:4600+(18428-4600)*(t-1992)/4
   return {t,y,a,share:a/18428}
 })
}

export function message(id,s){
 const t=s.t
 if(id==='bay'){
   if(t<1980)return 'The strait carries Caspian water into the shallow bay. Evaporation leaves salt behind.'
   if(t<1984)return 'The dam blocks inflow. Evaporation continues, exposing the salt flats.'
   if(t===1984)return 'By midyear the bay was nearly dry. A small opening began supplying water in September.'
   if(t<1992)return 'A small flow passes through the dam, but the bay still covers much less ground than before closure.'
   if(t===1992)return 'The map shows the bay in April. The dam came down in June. The graph includes the full year of inflow.'
   return 'With the strait open again, the bay is refilling. Its outline is estimated between the 1992 reference and the later full extent.'
 }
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
