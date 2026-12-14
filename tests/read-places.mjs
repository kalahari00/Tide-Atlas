import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {keyEntries} from '../rose-compare.js'
import {placeNotes} from '../rose-notes.js'
import {clusters,arabia} from '../regions.js'
import {step,addArrows} from '../place-pages.js'
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
assert.deepEqual(Object.keys(placeNotes),keyEntries.map(p=>String(p.number)))
const entries=Object.values(placeNotes)
for(const field of [0,1])assert.equal(new Set(entries.map(r=>r[field])).size,40)
for(const {number,country} of keyEntries){
 const [title,body,credit,url]=placeNotes[number]
 assert.ok(country && title && credit && body.split(/\s+/).length>35)
 assert.equal(new URL(url).protocol,'https:')
 assert.equal(clusters.filter(c=>c[0].includes(number)).length,1)
}
assert.equal(step(0,-1,40),39)
assert.equal(step(39,1,40),0)
assert.equal(step(0,1,0),-1)
for(const f of ['arabia','rose','sahara']){
 const html=read(f+'.html')
 assert.ok(html.includes('id="reader"')&&html.includes('id="pick"')&&html.includes('place-pages.css'))
}
// Simulate native selections, programmatic map changes, keyboard and button use.
const prev={},next={},count={}
const row={setAttribute(){},querySelector:()=>count,querySelectorAll:()=>[prev,next]}
globalThis.document={createElement:()=>row}
for(const list of [keyEntries.map(p=>p.name),arabia.map(p=>p[1])]){
 const select=Object.assign(new EventTarget(),{options:list.map(text=>({text})),length:list.length,selectedIndex:0})
 const sync=addArrows(select,{append:r=>assert.equal(r,row)})
 const visited=[]
 select.addEventListener('change',()=>visited.push(list[select.selectedIndex]))
 for(let i=1;i<=list.length;i++){
  assert.equal(count.textContent,i+' of '+list.length)
  assert.equal(prev.title,list.at(i-2))
  assert.equal(next.title,list[i%list.length])
  next.onclick()
 }
 assert.deepEqual(visited,[...list.slice(1),list[0]])
 prev.onclick()
 assert.equal(select.selectedIndex,list.length-1)
 row.onkeydown({key:'ArrowRight',preventDefault(){}})
 assert.equal(select.selectedIndex,0)
 select.selectedIndex=3
 sync()
 assert.equal(count.textContent,'4 of '+list.length)
 row.onkeydown({key:'ArrowLeft',preventDefault(){}})
 assert.equal(select.selectedIndex,2)
}
console.log('All 40 place notes and 14 named features, navigation, wraparound, counts and sources passed')
