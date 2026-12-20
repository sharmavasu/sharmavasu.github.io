import test from 'node:test'
import assert from 'node:assert/strict'
import {assembly,operate,tolerance} from '../lantern.js'

for(const hz of [10,30,60,120]){
 test('Seat parts in order and release with alternating hands at '+hz+' Hz',()=>{
  const m=assembly()
  const move=(l,r,n)=>{for(let i=0;i<n;i++)operate(m,1/hz,l,r)}
  move(1,1,hz*3)
  assert.equal(m.step,0)
  assert.equal(m.offset[1],.57)
  assert.ok(m.offset[0]<-tolerance)
  for(let i=0;i<2;i++){
   for(let t=0;t<4*hz&&Math.abs(m.offset[i])>tolerance;t++){
    move(i?0:-1,i?1:0,1)
   }
   move(0,0,hz*2)
   assert.equal(m.step,i+1)
   assert.equal(m.offset[i],0)
  }
  move(-1,0,hz*2)
  assert.equal(m.release[0],.27)
  for(let i=0;i<4;i++){move(0,-1,hz);move(-1,0,hz)}
  assert.equal(m.step,3)
  assert.ok(m.lit>0)
 })
}
