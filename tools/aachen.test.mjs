import assert from 'node:assert/strict'
import test from 'node:test'
import {Vector3,Object3D} from '../three.module.js'
import {ground} from '../terrain.js'
import {street,steps,local,pavement,station,keepOnPath,shoreWalk,threshold,keepOnShore} from '../aachen-route.js'
import {companion} from '../companion.js'

const floor=()=>pavement
test('the beach walk turns left and reaches the portal on dry sand',()=>{
 const p=shoreWalk.atDistance(0)
 assert.equal(p.x,-4.25)
 assert.equal(p.z,-97.6)
 assert.ok(threshold.x<p.x-30)
 for(let n=0;n<=shoreWalk.length;n+=.1){
  const q=shoreWalk.atDistance(n),safe=keepOnShore(q.x,q.z)
  assert.ok(ground(q.x,q.z)>.15)
  assert.ok(Math.hypot(safe.x-q.x,safe.z-q.z)<.001)
 }
 for(const side of [-2,2]){
  const q=keepOnShore(threshold.x,threshold.z+side)
  assert.ok(Math.abs(q.z-threshold.z)<.35)
 }
})
test('the portal opens in the Katschhof facing south and the path curves north to the lab',()=>{
 const p=steps.atDistance(0)
 assert.deepEqual(p,street(-4.7,42))
 assert.ok(steps.atDistance(10).z<p.z)
 assert.ok(steps.atDistance(44).z>steps.atDistance(34).z)
 for(let n=0;n<steps.length;n+=.05){
  const q=steps.atDistance(n),safe=keepOnPath(q.x,q.z)
  assert.ok(Math.hypot(safe.x-q.x,safe.z-q.z)<.001,'clear corridor at '+n)
 }
 assert.ok(station.distanceTo(street(14.1,36))<.001)
})
test('the open square is walkable between both landmarks and clear of street furniture',()=>{
 for(let d=16;d<=87;d++)for(const x of [-6,0,6]){
  const p=street(x,d)
  assert.deepEqual(keepOnPath(p.x,p.z),p)
 }
 const p=street(-11.8,67),safe=keepOnPath(p.x,p.z)
 assert.ok(street(-12.3,67).distanceTo(safe)>1.61)
 for(const [d,limit] of [[0,16],[100,87.5]]){
  const p=street(0,d),safe=keepOnPath(p.x,p.z)
  assert.equal(local(safe.x,safe.z).d,limit)
 }
})
for(const speed of [2.88,4.45])test('Bagh leads around the square at '+speed+' m/s',()=>{
 const body=new Object3D()
 steps.atDistance(5.1,body.position)
 body.rotation.y=Math.PI
 const advance=companion(body,floor,[]),player=new Vector3()
 const dt=1/30
 for(let i=0;i<2000;i++){
  const at=Math.max(0,i*dt-2.7)*speed
  if(at>steps.length-5)break
  steps.atDistance(at,player)
  player.y=floor(player.x,player.z)+1.55
  advance(dt,player,{heading:Math.PI,lead(p){steps.atDistance(at+5.1,p)}})
  assert.ok(steps.project(body.position.x,body.position.z)<1.8)
  if(at>=2){
   const mark={}
   steps.project(body.position.x,body.position.z,mark)
   assert.ok(mark.along>at+1.7,'tiger must stay ahead near '+at)
  }
 }
})
