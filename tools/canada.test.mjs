import test from 'node:test'
import assert from 'node:assert/strict'
import {origin,trailhead,entrance,ambush,track,corridor,height,footprints,crossingPose} from '../winter-trail.js'
import {lesson,loads} from '../den.js'

test('the cave extends the forest trail and keeps the player clear of its walls',()=>{
 assert.ok(entrance-trailhead>=90)
 assert.ok(ambush-entrance>=20)
 for(let d=trailhead;d<=ambush;d+=.1){
  const z=origin-d,x=track(d)
  assert.deepEqual(corridor(x,z),{x,z})
  assert.ok(Math.abs(height(x,z)-height(track(d+.1),z-.1))<.05)
  if(d>=entrance)for(const side of [-10,10])assert.ok(Math.abs(corridor(side,z).x-x)<1)
 }
 assert.deepEqual(corridor(0,origin-80),{x:0,z:origin-ambush})
})
test('fresh tracks match each stride across the path and all the way to the encounter',()=>{
 const prints=footprints().filter(p=>p.at>0)
 assert.ok(prints[0].x<-4)
 assert.ok(origin-prints.at(-1).z>=ambush-1.5)
 let side=0
 for(const [i,p] of prints.entries()){
  const {x,z,yaw}=crossingPose(p.at)
  const lateral=(p.x-x)*Math.cos(yaw)-(p.z-z)*Math.sin(yaw)
  assert.ok(Math.abs(Math.abs(lateral)-.27)<.001)
  if(i){
   assert.ok(lateral*side<0)
   const prev=prints[i-1]
   assert.ok(Math.hypot(p.x-prev.x,p.z-prev.z)<1.85)
  }
  if(origin-z>=-8)assert.ok(Math.abs(p.x-track(origin-p.z))<.55)
  side=lateral
 }
})
test('pressure cutout and excess diesel block an unsafe or wasteful example',()=>{
 const m=lesson()
 m.change(20)
 assert.equal(m.level,8)
 assert.match(m.teach(),/Pressure/)
 m.change(-22)
 assert.equal(m.level,0)
 assert.match(m.teach(),/diesel/)
 assert.equal(m.index,0)
 assert.equal(m.recall(0),undefined)
})
test('the yeti recalls actual choices when he runs the loads in a different order',()=>{
 for(const limit of ['min','max']){
  const m=lesson()
  for(const load of loads){
   m.change(load[limit]-m.level)
   assert.equal(m.teach(),'')
  }
  assert.ok(m.done)
  for(const i of [2,0,1])assert.equal(m.recall(i),loads[i][limit])
  assert.equal(lesson().index,0)
 }
})
