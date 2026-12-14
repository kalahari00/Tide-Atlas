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
const {cellDetails}=await import('../landscapes/model.js')
for(const [index,t,total,label] of [[1901,5900,4,'Neolithic'],[1901,4200,4,'Bronze'],[1758,5900,47,'Neolithic'],[1758,4200,334,'Bronze']]){
 const groups=cellDetails(china,index,t)
 assert.equal(groups.reduce((sum,x)=>sum+x.total,0),total)
 assert.ok(groups.every(x=>x.culture.includes(label)))
 assert.equal(cells(china,t).values[index],total)
}
assert.equal(china.dali.filter(r=>r.lon&&r.lat).length,13)
for(const k of keys){
 const d=src(k)
 assert(d.context.length>=8)
 for(const [label,x,y,type,w,note,ref,url] of d.context){
  assert(label&&ref&&note&&w>0&&url.startsWith('https:'))
  assert(['land','river','basin','site'].includes(type))
  assert(x>=d.bounds[0]&&x<=d.bounds[2]&&y>=d.bounds[1]&&y<=d.bounds[3])
 }
 if(k==='doggerland')continue
 const network=src(k+'-rivers')
 assert(network.majorKm2===2000&&network.minor.length>0&&network.major.length>0)
 for(const path of network.major.concat(network.minor))assert(path.length>1&&path.every(([x,y])=>isFinite(x)&&isFinite(y)))
}
const guidePage=read('mongolia.html')
assert(guidePage.indexOf('id="viewport"')<guidePage.indexOf('id="storyNext"'))
assert(guidePage.indexOf('id="storyNext"')<guidePage.indexOf('id="layerPanel"'))
assert(guidePage.includes('id="ridgePick"')&&!guidePage.includes('id="samples"'))
assert.equal(story.tour.length,8)
for(const [n,row] of story.tour.entries()){
 assert(row[7].length>100&&row[8].length>25)
 if(n)assert(row[0]<story.tour[n-1][0])
}
assert.equal(china.dali.filter(r=>r.age===1600).length,2)
