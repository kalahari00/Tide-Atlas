import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {habitat,channel} from '../gulf-water.js'
import {startSeries,sea} from '../time.js?pulses=1'
const read=n=>JSON.parse(readFileSync(new URL('../'+n,import.meta.url)))
const data=read('gulf-river.json')
startSeries(read('record.json'))
assert.equal(data.shelf.length,638)
assert.ok(data.shelf[0][0]<100&&data.shelf.at(-1)[0]>540)
for(let j=1;j<data.shelf.length;j++){
 const [x,y]=data.shelf[j],[a,b]=data.shelf[j-1]
 assert.equal(Math.max(Math.abs(x-a),Math.abs(y-b)),1)
}
const area=(level,drop)=>{
 const {lake,margin}=habitat(data,level,drop)
 return lake+margin
}
assert.equal(Math.round(area(sea(18000),0)),24418)
assert.equal(Math.round(area(sea(11000),0)),11727)
assert.equal(Math.round(area(sea(7500),0)),4302)
assert.equal(area(sea(18000),34),0)
assert.equal(area(0,0),0)
for(let i=1;i<=34;i++)assert.ok(area(-122,i)<=area(-122,i-1))
for(let i=-129;i<=0;i++){
 assert.ok(area(i,0)<=area(i-1,0))
 assert.ok(channel(data,i).length<=channel(data,i-1).length)
}
const grid={pools:[[1,1,-30,4],[2,1,-30,2]]}
assert.equal(habitat(grid,-30,0).lake,0)
assert.equal(habitat(grid,-31,0).lake,habitat(grid,-31,0).margin)
assert.equal(habitat(grid,-31,2).lake,0)
console.log('Gulf route continuity, spill thresholds, model areas and 34 lake drawdowns passed')
