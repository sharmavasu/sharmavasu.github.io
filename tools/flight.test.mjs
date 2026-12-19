import test from 'node:test'
import assert from 'node:assert/strict'
import {newFlight,fly,gates} from '../flight.js'

test('idle, circling one lobe or cutting across the middle cannot finish',()=>{
 const f=newFlight()
 for(let i=0;i<120;i++)fly(f,.1,null)
 assert.equal(f.wh,0)
 for(const target of [gates[6],gates[12],gates[18],gates[24]]){
  for(let i=0;i<40;i++)fly(f,.1,target)
 }
 assert.equal(f.done,false)
 assert.ok(f.next<12)
})
for(const keys of [false,true])for(const fps of [12,60]){
 test((keys?'keyboard':'pointer')+' can generate energy and close both loops at '+fps+' fps',()=>{
  const f=newFlight()
  let energy=0
  for(let i=0;i<30*fps&&!f.done;i++){
   const g=gates[f.next],dx=g.x-f.x,dy=g.y-f.y
   const input=keys?{keys,x:Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0,y:Math.abs(dx)>Math.abs(dy)?0:Math.sign(dy)}:g
   fly(f,1/fps,input)
   assert.ok(f.wh>=energy)
   energy=f.wh
  }
  assert.ok(f.done&&f.peak>1&&f.wh>0)
  assert.ok(Math.hypot(f.x,f.y)<.13)
  fly(f,1,gates[3])
  assert.equal(f.wh,energy)
 })
}
