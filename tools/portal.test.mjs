import test from 'node:test'
import assert from 'node:assert/strict'
import {gate,revealRadius,enterRadius} from '../portal.js'
import {site,trail,ground,shore} from '../terrain.js'

test('the walk from the hut doubles before both the reveal and the Enter prompt',()=>{
 const s=Math.sin(site.yaw),c=Math.cos(site.yaw)
 // Rear step in hut-local coordinates, mirrored from bend.js.
 const x=site.x+1.8*c-4.64*s,z=site.z-1.8*s-4.64*c
 const distance=Math.hypot(gate.x-x,gate.z-z)
 const original=13.96246
 assert.ok(Math.abs(distance-revealRadius-2*(original-6.8))<.01)
 assert.ok(Math.abs(distance-enterRadius-2*(original-4.15))<.01)
 for(let i=0;i<=100;i++){
  const t=i/100,px=x+(gate.x-x)*t,pz=z+(gate.z-z)*t
  assert.ok(Math.abs(px-trail(pz))<1.65,'walking straight ahead stays on the trail')
  assert.ok(px<shore(pz)&&ground(px,pz)>.55,'the route stays above water')
 }
})

test('taking the garage shortcut still lets the player return through the hut',async t=>{
 const {firstBend}=await import('../bend.js')
 const {PerspectiveCamera,Vector3}=await import('../three.module.js')
 const element=()=>({contains:()=>false,querySelector:element,append(){},replaceChildren(){}})
 globalThis.document={getElementById:element,querySelector:element,createElement:element}
 globalThis.window={addEventListener(){}}
 globalThis.matchMedia=()=>({matches:true})
 t.after(()=>{
  delete globalThis.document
  delete globalThis.window
  delete globalThis.matchMedia
 })
 const camera=new PerspectiveCamera(61,1)
 const hut={point:(x,y,z)=>new Vector3(x,y,z),open(){}}
 const input={x:1.8,z:-3.38}
 const nav={input,pause(){},move(){},resume(){}}
 let placement
 const tiger={place(...args){placement=args}}
 const bend=firstBend(camera,nav,hut,ground,tiger)
 bend.restore('downstream')
 bend.tick(.1)
 assert.equal(bend.state,'returning')
 bend.tick(.4)
 assert.equal(bend.state,'quiz')
 assert.ok(placement.every(Number.isFinite))
})
