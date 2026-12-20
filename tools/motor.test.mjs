import test from 'node:test'
import assert from 'node:assert/strict'
import {motor,turn,steer,torque,repair,lead,quarter,goal,layout,tau} from '../motor.js'

test('field polarity and angle determine drive and braking torque',()=>{
 const m=motor()
 for(const [offset,expected] of [[0,0],[30,.5],[90,1],[150,.5],[180,0],[-90,-1]]){
  steer(m,m.angle+offset*Math.PI/180)
  assert.ok(Math.abs(torque(m)-expected)<.00001)
 }
})
test('no free energy from a motionless field, recover after cutoff',()=>{
 const m=motor()
 for(let i=0;i<200;i++)turn(m,.1)
 assert.equal(m.heat,0)
 steer(m,0)
 for(let i=0;i<200;i++)turn(m,.1)
 assert.ok(m.energy>0&&m.energy<.25)
 assert.ok(m.fault)
 const saved=m.energy
 repair(m)
 assert.ok(!m.fault&&m.heat===0&&m.energy===saved)
})
for(const fps of [10,30,60,120])for(const keyboard of [true,false]){
 test((keyboard?'key taps':'pointer')+' power the jets at '+fps+' fps',()=>{
  const m=motor()
  for(let i=0;i<fps*22&&!m.done;i++){
   if(!keyboard)steer(m,m.angle+quarter)
   turn(m,1/fps,keyboard&&lead(m)<quarter?1:0)
  }
  assert.equal(m.energy,goal)
  assert.ok(m.done&&!m.fault&&m.peak>2)
  assert.ok(m.angle>2*tau)
 })
}
test('the rotor and controls stay inside the viewport',()=>{
 for(const [w,h] of [[320,568],[390,844],[1024,768],[844,390],[1920,1080]]){
  const {x,y,radius}=layout(w,h)
  assert.ok(x>=radius*1.15&&x+radius*1.15<=w&&y>radius*1.15)
 }
})
