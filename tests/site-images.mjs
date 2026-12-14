import {readFileSync, readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pictures,external} from '../site-images.js'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const files=readdirSync(new URL('../photos/',import.meta.url)).filter(k=>k!=='README.md')
const names=new Set()
const attribution=read('photos/README.md')
const identifiers=new Set()
for(const p of [...pictures,...Object.values(external)]){
 const url=new URL(p.page,'https://kalahari00.github.io/Tide-Atlas/')
 const section=url.pathname.split('/').pop().replace('.html','')
 const id=url.searchParams.get('place')
 if(p.id?.startsWith('franchi')){
  const anchor=url.hash.slice(1)
  assert.equal(JSON.parse(read('landscapes/kalahari.json')).paperImages[anchor],p.id)
  assert.ok(read('kalahari.html').includes('id="'+anchor+'"'))
  assert.ok(read('sitemap.xml').includes('/'+p.src+'</image:loc>'))
 }else if(url.hash==='#places'){
  const d=JSON.parse(read('landscapes/'+section+'.json'))
  assert(read(section+'.html').includes('id="places"'))
  assert.equal(d.places[+id-1][0],p.name)
  assert.equal(d.guide[p.name].image,p.id)
  assert.ok(read('sitemap.xml').includes('/'+p.src+'</image:loc>'))
  assert.equal(d.places[+id-1][3],url.searchParams.has('age')?+url.searchParams.get('age'):null)
 }else{
  assert.ok(id&&url.hash==='#reader'&&read(section+'.html').includes('id="reader"'))
  if(section==='arabia'&&url.searchParams.get('mode')==='shore'){
   const target=JSON.parse(read('gulf-communities.json')).find(r=>r[0]===id)
   const {spans}=JSON.parse(read('gulf-dates.json'))[id]
   if(spans.length)assert(+url.searchParams.get('age')<=spans[0][0],p.name)
   else assert.equal(url.searchParams.get('undated'),'on')
   assert.equal(target[10],p.id)
   assert.equal(target[1],p.name)
   assert(read('sitemap.xml').includes('/'+p.src+'</image:loc>'))
  }else if(section==='arabia'){
   assert.match(id,/^ref([1-9]|[1-3][0-9]|40)$/)
   assert.equal(url.searchParams.get('mode'),'places')
  }else if(section==='sahara'){
   const parts=read('sahara.js').split('const people=')
   assert.ok(parts[url.searchParams.has('mode')?1:0].includes("['"+id+"'"))
  }else{
   const sites=JSON.parse(read(section+'-places.json')).flat()
   assert.ok(sites.some(v=>v.id===id),p.name)
  }
 }
 assert.equal(new URL(p.file).protocol,'https:')
 if(!p.src)continue
 assert.equal(section,p.region)
 assert.ok(p.caption&&p.credit&&p.title&&p.license&&p.w>0&&p.h>0)
 assert.equal(new URL(p.terms).protocol,'https:')
 if(p.study)assert.equal(new URL(p.study).hostname,'doi.org')
 assert.ok(attribution.includes(p.credit)&&attribution.includes(p.terms)&&attribution.includes(p.file))
 assert.ok(files.includes(p.src.slice('photos/'.length)))
 names.add(p.src)
 identifiers.add(p.id)
}
assert.equal(names.size,files.length)
assert.equal(identifiers.size,pictures.length)
for(const page of readdirSync(new URL('../',import.meta.url)).filter(n=>n.endsWith('.html')&&n!=='intro.html')){
 assert.ok(read(page).includes('Tide Atlas™'),page)
}
for(const file of ['index.html','sources.html','README.md'])assert.ok(read(file).includes('Logo artwork © 2026 Salman Akhtar'))
console.log(pictures.length+' local images and credits, '+Object.keys(external).length+' source-only links, map destinations and branding verified')
