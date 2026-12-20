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

test('Bagh sets off from the hut, garage and meadow without any player input',async t=>{
 const {firstBend}=await import('../bend.js')
 const {PerspectiveCamera,Vector3,Object3D}=await import('../three.module.js')
 const {companion}=await import('../companion.js')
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
 const hut={point:(x,y,z)=>new Vector3(x,y,z).applyAxisAngle(new Vector3(0,1,0),site.yaw).add(site),open(){}}
 const input={}
 const nav={input,pause(){},move(){},resume(){Object.assign(input,camera.position,{yaw:camera.rotation.y})}}
 const lines=[]
 const body=new Object3D()
 const bend=firstBend(camera,nav,hut,ground,body,{say:line=>lines.push(line)})
 for(const stage of ['beyond','downstream','meadow']){
  let mark=bend.restore(stage==='beyond'?'beyond':'downstream')
  if(stage==='meadow'){
   camera.position.set(trail(-78.5),2.4,-78.5)
   mark={x:trail(-82)-.5,z:-82,restYaw:-.4}
  }
  if(stage!=='beyond')bend.leadOut('Follow me.')
  assert.match(lines.pop(),/^Follow me/)
  body.position.set(mark.x,ground(mark.x,mark.z)+.7,mark.z)
  body.rotation.set(0,mark.restYaw,0,'YXZ')
  const step=companion(body,ground,[])
  for(let i=0;i<210;i++)step(1/30,camera.position,bend.tick(1/30))
  assert.ok(body.position.z<mark.z-1.3,stage+' should walk ahead')
  assert.ok(camera.position.z-body.position.z<7,stage+' should wait nearby')
 }
})

test('declining the hut and the garage keeps Bagh leading on one continuous walk',async t=>{
 const buttons=new Map()
 function el(id){
  if(!buttons.has(id))buttons.set(id,{contains:()=>false,querySelector:el,setAttribute(){},style:{},append(){},replaceChildren(){}})
  return buttons.get(id)
 }
 globalThis.document={getElementById:el,querySelector:el,createElement:el,addEventListener(){}}
 globalThis.matchMedia=()=>({matches:false})
 globalThis.window={addEventListener(){}}
 for(const name of ['onkeydown','onkeyup','onblur'])globalThis[name]=null
 t.after(()=>{
  for(const name of ['document','window','matchMedia','onkeydown','onkeyup','onblur'])delete globalThis[name]
 })
 const {firstBend}=await import('../bend.js')
 const {controls}=await import('../navigation.js')
 const {PerspectiveCamera,Vector3,Object3D}=await import('../three.module.js')
 const {companion}=await import('../companion.js')
 const camera=new PerspectiveCamera(61,1)
 camera.rotation.order='YXZ'
 const hut={point:(x,y,z)=>new Vector3(x,y,z).applyAxisAngle(new Vector3(0,1,0),site.yaw).add(site),open(){}}
 const body=new Object3D(),step=companion(body,ground,[])
 const view={addEventListener(){},setPointerCapture(){}}
 const nav=controls(view,camera,ground,[])
 const lines=[]
 const bend=firstBend(camera,nav,hut,ground,body,{say:line=>lines.push(line),porch(){}})
 const start=bend.restore('invitation')
 body.position.copy(start)
 body.rotation.set(0,start.restYaw,0,'YXZ')
 el('#keep-walking').onclick()
 assert.match(lines.pop(),/around the hut/)
 const dt=1/30
 function walk(){
  step(dt,camera.position,bend.tick(dt))
  for(const pos of [camera.position,body.position]){
   const u=(pos.x-site.x)*Math.cos(site.yaw)-(pos.z-site.z)*Math.sin(site.yaw)
   const v=(pos.x-site.x)*Math.sin(site.yaw)+(pos.z-site.z)*Math.cos(site.yaw)
   if(v<3.8&&v> -2.6)assert.ok(u>3.5,'stay clear of the walls')
  }
 }
 for(let i=0;i<90;i++)walk()
 assert.ok(body.position.distanceTo(start)>2)
 // Supply a forward input through the controller's key handler.
 globalThis.AudioContext=class {
  createGain(){return {gain:{setTargetAtTime(){}},connect(){}}}
  resume(){}
  decodeAudioData(){return {}}
  createBufferSource(){return {connect:n=>n,start(){}}}
 }
 const fetch=globalThis.fetch
 globalThis.fetch=async()=>new Response(new Uint8Array(1))
 t.after(()=>{delete globalThis.AudioContext;globalThis.fetch=fetch})
 onkeydown({code:'KeyW',preventDefault(){}})
 for(let i=0;i<1100&&camera.position.distanceTo(gate)>enterRadius;i++)walk()
 assert.equal(bend.state,'roam')
 assert.ok(camera.position.distanceTo(gate)<=enterRadius)
 bend.passBy()
 assert.equal(bend.state,'downstream')
 assert.match(lines.pop(),/Follow me/)
 for(let i=0;i<650&&camera.position.z> -78.5;i++)walk()
 assert.ok(camera.position.z<=-78.5)
 assert.ok(body.position.z<camera.position.z-2)
})
