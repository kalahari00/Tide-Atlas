import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {overviewBounds,placeMarkers} from '../home-guide.js'
import {dryas,inDryas} from '../younger-dryas.js'
import {timelineQuery,noteAt} from '../settlement.js'
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const html=read('index.html'), base='https://kalahari00.github.io/Tide-Atlas/'
const section=id=>html.split('id="'+id+'"')[1].split('</section>')[0]
const chapters=[...section('guide').matchAll(/<li><a href="#([^"]+)">([^<]*)<\/a>/g)]
assert.equal(chapters.length,12)
let last=0
for(const [i,[,id,label]] of chapters.entries()){
 const pos=html.indexOf('id="'+id+'"')
 assert.ok(pos>last,id);last=pos
 const title=section(id).match(/class="eyebrow(?: shelfTitle)?">([^<]+)</)[1]
 assert.equal(title,(i+1)+' &nbsp; / &nbsp; '+label)
}
assert.match(html,/id="compare"[^>]+aria-label=/)
assert.match(html,/value="43" id="compare"/)
assert.match(html,/id="exploreMenu"/)
const total=new Set()
for(const group of ['coasts','studies','sites']){
 const slots=[...section(group+'List').matchAll(/href="([^"]+)" data-lon="([^"]+)" data-lat="([^"]+)" data-note="([^"]+)"/g)]
 const pts=slots.map(([,href,x,y])=>{
  const url=new URL(href.replaceAll('&amp;','&'),base)
  const file=url.pathname.split('/').pop()
  total.add(url.href)
  assert.ok(url.href.startsWith(base))
  const source=read(file),id=url.searchParams.get('place')
  if(url.hash&&file!=='lakes.html')assert.ok(source.includes('id="'+url.hash.slice(1)+'"'),href)
  if(file==='atlas.html')assert.ok(read('app.js').includes(url.searchParams.get('region')+':['),href)
  if(file==='lakes.html')assert.ok(['#aral','#bay'].includes(url.hash))
  if(file==='sahara.html')assert.equal(id,'chad')
  else if(id){
   const item=JSON.parse(read(file.replace('.html','-places.json'))).flat().find(p=>p.id===id)
   assert.ok(item,id)
   if(group==='sites')assert.deepEqual([item.lon,item.lat],[+x,+y])
  }
  return [+x,+y]
 })
 assert.equal(pts.length,group==='studies'?12:10)
 const b=overviewBounds(group)
 // The map occupies less than 90 percent of a phone screen.
 for(let width=257;width<=940;width+=4){
  const height=width/2
  const markers=placeMarkers(pts,group,width,height)
  assert.equal(markers.length,pts.length)
  markers.forEach(({x,y,r,anchorX,anchorY},i)=>{
   assert.ok(x>=r&&y>=r&&x+r<=width&&y+r<=height)
   assert.ok(Math.hypot(x-anchorX,y-anchorY)<26,group+' at '+width)
   assert.ok(Math.abs(b.west+anchorX*b.span/width-pts[i][0])<1e-6)
   assert.ok(Math.abs(b.north-anchorY*b.span/width-pts[i][1])<1e-6)
   for(const m of markers.slice(0,i))assert.ok(Math.hypot(m.x-x,m.y-y)>=2*r,group+' at '+width)
  })
 }
}
assert.equal(total.size,32)
const stops=[...section('dryas').matchAll(/href="(settlement.html[^"]+)">(Before|During|After)<span>/g)]
assert.equal(stops.length,3)
for(const [,link,period] of stops){
 const url=new URL(link.replaceAll('&amp;','&'),base)
 const {age,first}=timelineQuery(url.search)
 assert.ok(noteAt(age,first))
 assert.equal(inDryas(age),period==='During')
 assert.equal(age>dryas.older,period==='Before')
 assert.equal(age<dryas.younger,period==='After')
}
assert.ok(html.includes('pos(dryas.older)')&&html.includes('pos(dryas.younger)'))
console.log('Homepage chapters, 32 destinations, marker positions across 171 widths and three Younger Dryas links passed')
