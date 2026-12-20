import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../three.module.js'
import {clearing,ground,shore,site} from '../terrain.js'
import {atDistance,bendDistance,project} from '../riverbend.js'

// Trace from a standing visitor to the roof, chimney and porch. The
// terrain alone should screen the home before the trees have streamed.
function local(x,y,z){
 return new Vector3(x,y,z).applyAxisAngle(new Vector3(0,1,0),site.yaw)
  .add(new Vector3(site.x,site.y,site.z))
}
function hidden(eye,x,y,z){
 const target=local(x,y,z)
 const p=new Vector3()
 for(let i=1;i<120;i++){
  p.lerpVectors(eye,target,i/120)
  if(p.y<ground(p.x,p.z))return true
 }
 return false
}

test('the riverside walk stays on dry ground and leads Bagh around both bends',()=>{
 assert.ok(bendDistance>=35)
 const reading={}
 let prev=atDistance(0)
 for(let m=0;m<bendDistance;m+=.2){
  const p=atDistance(m)
  assert.ok(p.x<shore(p.z)-1.25)
  assert.ok(Math.abs(ground(p.x,p.z)-ground(prev.x,prev.z))<.13)
  assert.ok(project(p.x,p.z,reading)<.075)
  assert.ok(Math.abs(reading.along-m)<.075)
  prev=p
 }
})

test('the hut is concealed at the greeting and revealed after the headland',()=>{
 for(const x of [-1.15,0,.91]){
  const eye=new Vector3(x,1.62,-15.35)
  for(const p of [[0,4.9,-3],[0,4.9,3],[1.8,5.35,-.78],[3,3,3],[-3,3,3],[0,1,3]]){
   assert.ok(hidden(eye,...p))
  }
 }
 for(let m=0;m<=18;m+=.5){
  const eye=atDistance(m)
  eye.y=ground(eye.x,eye.z)+1.55
  assert.ok(hidden(eye,0,1,3))
 }
 for(let m=25;m<=bendDistance+2;m+=.5){
  const eye=atDistance(m)
  eye.y=ground(eye.x,eye.z)+1.55
  assert.equal(hidden(eye,0,1,3),false)
  assert.equal(hidden(eye,0,4.9,3),false)
  // Canopy placement uses a 1.6 m margin. Don't let a tree take
  // the place of the missing hill once the forest is populated.
  const door=local(0,1,3)
  for(let i=0;i<40;i++){
   const p=eye.clone().lerp(door,i/40)
   assert.ok(clearing(p.x,p.z,1.6)||project(p.x,p.z)<1.64)
  }
 }
})

test('the right side of the hut stays clear from the steps to the rear exit',()=>{
 for(let offset=-.8;offset<=.8;offset+=.4){
  for(let z=-5;z<=5;z+=.25){
   const p=local(4.8+offset,0,z)
   assert.ok(clearing(p.x,p.z))
  }
  for(let x=0;x<=4.8;x+=.25){
   for(const z of [5,-5]){
    const p=local(x,0,z+offset)
    assert.ok(clearing(p.x,p.z))
   }
  }
 }
})
