import test from 'node:test'
import assert from 'node:assert/strict'
import {launchRun,advance,pulse,repair,target,pull,center,tolerance} from '../motor.js'

test('a field a quarter cycle ahead gives the strongest acceleration',()=>{
 assert.equal(pull(center),1)
 assert.ok(pull(center-tolerance)>0&&pull(center-tolerance)<1)
 assert.ok(pull(1)<0)
})
test('no automatic launch, repeat pulses or unpowered acceleration',()=>{
 const m=launchRun()
 advance(m,10)
 assert.equal(m.phase,center)
 assert.ok(pulse(m))
 assert.ok(!pulse(m))
 for(let i=0;i<600;i++)advance(m,.05)
 assert.equal(m.speed,1.25)
 assert.equal(m.streak,0)
 assert.ok(!m.fault)
})
test('three badly timed pulses trip the coils, cooling preserves momentum',()=>{
 const m=launchRun()
 pulse(m)
 for(let i=0;i<3;i++){
  while(m.fired)advance(m,.04)
  pulse(m)
 }
 assert.ok(m.fault)
 assert.ok(!pulse(m))
 repair(m)
 assert.ok(!m.fault&&!m.fired&&m.heat===0)
 assert.equal(m.speed,1.25)
 advance(m,m.period/2)
 pulse(m)
 assert.equal(m.speed,2.5)
})
for(const fps of [10,30,60,120])for(const reduced of [true,false]){
 test('launch at '+fps+' fps, reduced motion '+reduced,()=>{
  const m=launchRun(reduced)
  for(let i=0;i<fps*18&&!m.done;i++){
   if(m.phase>=center)pulse(m)
   advance(m,1/fps)
  }
  assert.ok(m.done&&m.speed>=target)
  assert.equal(m.best,5)
  assert.ok(!pulse(m))
  const elapsed=m.elapsed
  advance(m,.5)
  assert.equal(m.elapsed,elapsed)
  assert.ok(m.finishTime>=.5)
 })
}
