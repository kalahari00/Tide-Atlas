// The snapshots, annual series and illustrative scenarios have independent sources.
const credit='<p>Source: EC JRC/Google · <a href="https://global-surface-water.appspot.com/download">Global Surface Water v1.5</a> · <a href="https://doi.org/10.1038/nature20584">Pekel et al. (2016)</a>. The atlas ranks shoreline cells by Landsat water occurrence in 1984–2024 and proximity to the lake. Water fills connected cells until it reaches the selected area. These outlines approximate where water might spread. They cannot reconstruct the exact shore on a particular date. Land relief uses Natural Earth and GEBCO 2025.</p>'
export const cases={
 caspian:{
  label:'Caspian Sea',tag:'Water balance experiment',title:'Can a shrinking lake stabilize?',
  intro:'Zoom to the north shore and press Play. As the lake shrinks, less water evaporates and river inflow can catch up.',
  metrics:['Lake level','Surface area','Rate of change'],axis:'Lake level · m',range:[-29,-26,1],
  views:['Whole sea','North shore'],base:'Starting shore',keys:['Water','Exposed bed','New water'],
  presets:['Steady example','1940–1977','1977–1995','2008–2015'],
  notes:'<p>Each run starts at −27.5 m and keeps the water budget fixed. The three dates apply the published period averages. The steady example uses illustrative inputs. The model assumes 380,000 km² at −26 m, with 7,684 km² of area change per metre. It stops before leaving the −29 to −26 m range and omits groundwater and transfers to the eastern bay, shown for orientation. The dashed gold line marks equilibrium when it falls in range.</p><p>Adapted from M. Akbari et al., <a href="https://doi.org/10.1088/1748-9326/abaad8">Vulnerability of the Caspian Sea shoreline to changes in hydrology and climate</a>, <i>Environmental Research Letters</i> 15, 115002 (2020), Table 1 and section 3.3, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>'+credit
 },
 aral:{
  label:'North Aral Sea',tag:'Satellite images · 2000–2014',title:'Why did the north refill?',
  intro:'The 2005 Kok-Aral Dam held river water in the north. Watch that basin refill, then switch to the whole sea.',
  metrics:['North Aral area','Since 2004','Dam status'],axis:'North Aral area · km²',range:[2800,3400,200],mark:2005,
  views:['North basin','Whole sea'],base:'2004 shore',keys:['August shore','1960 shore'],
  jumps:[[2000,'2000'],[2004,'Before · 2004'],[2005,'Dam · 2005'],[2007,'2007'],[2014,'2014']],
  notes:'<p>Images from <a href="https://science.nasa.gov/earth/earth-observatory/world-of-change/aral-sea/all-images/">NASA Earth Observatory, World of Change · Shrinking Aral Sea</a>, Terra/MODIS. NASA’s yellow line traces the 1960 extent. Tide Atlas adds the approximate dam location, labels and North Aral water edges traced from August images. Water color, sediment and wetlands can affect these outlines.</p><p>The 15 plotted areas are annual values from <a href="https://www.revistaespacios.com/a18v39n37/18393720.html">Karlykhanov et al. (2018), Table 1</a>. A single August photograph can differ from the annual figure. The North Aral had already separated before the permanent dam was built. The dam helped it retain inflow, and the area continued to fluctuate. The southern basin also responded to irrigation withdrawals and drought. See <a href="https://science.nasa.gov/earth/earth-observatory/north-aral-sea-recovery-7645/">NASA’s comparison</a>.</p>'
 },
 bay:{
  label:'Caspian bay',tag:'Kara-Bogaz-Gol · 1978–1993',title:'What if a dam cuts off the inflow?',
  intro:'A barrier cut off the flow from the Caspian in 1980. Watch Kara-Bogaz-Gol shrink, then follow the return of water.',
  metrics:['From Caspian','Bay area ≈','Passage'],axis:'Annual inflow to bay · km³',range:[0,32,8],mark:1980,
  views:['Bay','Whole sea'],base:'1980 shore',keys:['Water','Salt flat','New water'],
  jumps:[[1978,'1978'],[1980,'Closed · 1980'],[1984,'1984'],[1992,'Reopened · 1992'],[1993,'1993']],
  notes:'<p>The graph shows annual flow into the bay from <a href="https://www.jodc.go.jp/info/ioc_doc/Workshop/138836eo.pdf#page=19">IOC Workshop Report 108 supplement, Table 4</a>. A limited supply resumed in September 1984. The dam came down in June 1992, so the 1992 graph includes months after reopening while the map uses the April reference.</p><p>Bay outlines illustrate a sequence of approximate areas. <a href="https://archive.iwlearn.org/caspianenvironment.org/NewSite/DocCenter/Contract%20Reports/Climate_Change/Report_Panin_TDA_CC_1.pdf#page=35">Panin, p. 35</a>, gives 9,500 km² before closure and 300–400 km² in 1984. <a href="https://doi.org/10.3319/TAO.2008.19.1-2.71(SA)">Lebedev and Kostianoy (2008), §8</a>, give 4,600 km² in April 1992. We hold the 1980 area for earlier years, use 350 km² in 1984 and connect these stages linearly, including a step toward the full satellite footprint by 1996. The parent sea stays fixed for context. See <a href="https://eros.usgs.gov/earthshots/kbg-water-level">USGS imagery</a>.</p>'+credit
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
export const areas=[2899,2919,2882,3091,2884,2940,3180,3240,3169,3235,3340,3197,3244,3240,3340]
export const flows=[5.7,7.1,0,0,0,0,1,1.8,2,1.6,1.6,1.6,1.6,1.6,12.7,31.6]
export const ridgeCases=[[16,.85,.38],[16,1.55,.18],[7,1.5,.5]]
export function history(id){
 if(id==='aral')return areas.map((a,i)=>({t:i+2000,y:a}))
 return flows.map((y,i)=>{
   const t=1978+i
   const a=t<=1980?9500:t<=1984?9500-9150*(t-1980)/4:t<=1992?350+4250*(t-1984)/8:4600+(18428-4600)*(t-1992)/4
   return {t,y,a,share:a/18428}
 })
}
