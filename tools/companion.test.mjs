import test from 'node:test'
import assert from 'node:assert/strict'
import {Object3D,Vector3} from '../three.module.js'
import {companion} from '../companion.js'

function setup(){
 const body=new Object3D()
 body.position.set(-.49,.733,-17.79)
 body.rotation.set(0,.69,0,'YXZ')
 const player=new Vector3(.67,1.55,-15.39)
 return {body,player,step:companion(body,()=>0,[])}
}

for(const fps of [12,30,60])for(const speed of [2.55,4.45]){
 test('Bagh leads and settles at '+speed+' m/s, '+fps+' fps',()=>{
  for(const [dx,dz] of [[0,-1],[0,1],[1,0],[-1,0]]){
   const {body,player,step}=setup()
   let paws=[],gait
   for(let i=0;i<11*fps;i++){
    if(i>=fps&&i<8*fps){player.x+=dx*speed/fps;player.z+=dz*speed/fps}
    const frame=step(1/fps,player,null)
    gait=frame.gait
    const next=frame.feet.flat().map(f=>f.point.clone())
    for(const [k,prev] of paws.entries()){
     if(!prev.y&&!next[k].y)assert.ok(prev.distanceTo(next[k])<1e-6,'planted paw moved')
    }
    paws=next
    if(i>=7*fps){
     const ahead=(body.position.x-player.x)*dx+(body.position.z-player.z)*dz
     assert.ok(ahead>2,'Bagh should walk in front and wait ahead')
    }
   }
   const gap=Math.hypot(body.position.x-player.x,body.position.z-player.z)
   assert.ok(gap>3.5&&gap<6.5)
   assert.ok(gait<.01)
   assert.ok(paws.every(p=>p.y===0))
  }
 })
}

test('Bagh watches with his head and never rotates in place',()=>{
 const {body,player,step}=setup()
 const waiting=body.position.clone()
 waiting.hold=true
 const yaw=body.rotation.y
 for(let i=0;i<120;i++){
  player.x=5*Math.sin(i/21)
  player.z=body.position.z+5*Math.cos(i/21)
  step(1/30,player,waiting)
  assert.equal(body.rotation.y,yaw)
 }
 for(let i=0;i<180;i++){
  player.z-=.085
  const before=body.position.clone(),heading=body.rotation.y
  step(1/30,player,null)
  const distance=Math.hypot(before.x-body.position.x,before.z-body.position.z)
  assert.ok(Math.abs(heading-body.rotation.y)<=distance*1.55+1e-6)
 }
})

test('Bagh backs away from danger while keeping his head towards the cave',()=>{
 const {body,player,step}=setup()
 body.rotation.y=Math.PI
 const mark=body.position.clone(),start=body.position.z
 mark.hold=true
 mark.retreat=1.22
 for(let i=0;i<60;i++){
  if(i===24)mark.retreat=0
  step(1/30,player,mark)
  assert.ok(Math.abs(body.rotation.y-Math.PI)<.001)
 }
 assert.ok(body.position.z>start+.7&&body.position.z<start+1.3)
})
