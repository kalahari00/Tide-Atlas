import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {heightAt,cells} from '../landscapes/model.js'
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const src=f=>JSON.parse(read('landscapes/'+f+'.json'))
const china=src('china-data')
assert.equal(china.dali.length,14)
assert.equal(cells(china,5900).count,3786)
assert.equal(cells(china,4200).count,9720)
assert.equal(cells(china,12000),null)
assert.equal(heightAt([[1000,123],[500,null],[0,120]],250),null)
const cards=read('index.html').split('class="landscapeCards">')[1].split('</div>')[0]
const keys=[...cards.matchAll(/href="([a-z]+).html"/g)].map(m=>m[1])
assert.deepEqual(keys,['mongolia','turkana','doggerland','bonneville','altiplano','kalahari'])
for(const k of keys){
 const data=src(k),water=src(k+'-water'),page=read(k+'.html')
 assert.ok(read('sitemap.xml').includes('/'+k+'.html</loc>')&&read('sources.html').includes(k+'.html#sources'))
 assert.ok(read('landscapes/'+k+'.svg').includes('data:image/webp'))
 for(const other of keys)if(other!==k)assert(page.includes('data-other="'+other+'"'))
 for(const [i,[t,title,note,ref]] of data.stops.entries()){
  assert.ok(data.refs[ref]&&title&&note&&t>=0&&t<=data.start)
  if(i)assert(t<data.stops[i-1][0])
 }
 for(const [label,x,y,t,zoom,note,ref] of data.places){
  const [w,s,e,n]=data.bounds
  assert(x>=w&&x<=e&&y>=s&&y<=n&&zoom>0&&data.refs[ref]&&note&&label,label)
  assert(t==null||t>=0&&t<=data.start)
  const guide=data.guide[label]
  assert.ok(guide.detail.length>80&&guide.story.length>80,label)
  assert.ok(guide.sources.every(n=>data.refs[n]))
  if(guide.image)assert.ok(read('site-images.js').includes('"id": "'+guide.image+'"'))
  assert.ok(page.includes('href="#places"'))
 }
 for(const [,url] of data.refs)assert.equal(new URL(url).protocol,'https:')
 for(const [i,b] of data.basins.entries()){
  const z=water.basins[i],grid=gunzipSync(Buffer.from(z.z,'base64'))
  assert.equal(grid.length,z.width*z.height*2)
  assert.equal(z.area.length,b.range[1]-b.range[0]+1)
  assert(z.area.at(-1)>0&&z.area.every((a,j)=>!j||a>=z.area[j-1]))
  for(const [j,[t,h]] of b.curve.entries()){
   if(j)assert(t<b.curve[j-1][0])
   assert.equal(heightAt(b.curve,t),h)
   assert(h==null||h>=b.range[0]&&h<=b.range[1])
  }
 }
 console.log(k,data.places.length,'places,',data.stops.length,'stops,',water.basins.length,'lake grids')
}
const north=src('north-sea')
assert.equal(north.cores.length,102)
assert.equal(north.slips.length,59)
assert.equal(north.finds.length,1)
for(const [x,y,id,region,t,older,younger,z] of north.slips){
 assert(older>=t&&t>=younger&&z<0&&region&&id)
 assert(x>-3&&x<11&&y>50&&y<58)
}
const story=src('mongolia')
for(const [t,view,point,mode,title,note,ref] of story.tour){
 assert(story.places[point]&&story.refs[ref]&&view.length===4&&t>0&&title&&note)
 assert(['','jade','move'].includes(mode))
}
assert.equal(story.tour[1][3],'jade')
assert.equal(story.tour[4][3],'move')
assert(!read('mongolia.html').includes('id="features" checked'))
const andes=src('altiplano'),lake=andes.basins[1].curve,titicaca=src('titicaca-data')
assert.equal(titicaca.length,78)
assert.equal(heightAt(lake,5000),null)
for(const [age,mean,lo,hi,cal] of titicaca){
 assert.equal(heightAt(lake,age),mean)
 assert.equal(age,1950-cal)
 assert(mean>=lo&&mean<=hi)
}
assert.equal(heightAt(lake,1450),3805.22)
