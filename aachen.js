import * as T from './three.module.js'
import {market} from './markt.js'
import {squareZ,steps,street,pavement,keepOnPath,shoreWalk,keepOnShore,threshold,station} from './aachen-route.js'
import {rathaus} from './rathaus.js'
import {buildTown} from './aachen-town.js'
import {cathedral} from './dom.js'
import {robotics} from './robotics.js'
import {chime} from './soundscape.js?v=69'
import {portal} from './portal.js?v=69'
import {skyDome} from './valley.js?v=66'

const el=id=>document.getElementById(id)
const {smoothstep}=T.MathUtils
const walk=[
 [0,'Welcome to Aachen. That’s the Dom. We’re standing in the Katschhof, right in the heart of the old city.'],
 [34,'See the twin towers of the Rathaus? That’s how I find my way. You can follow the smell of fresh bread.']
]
export function aachen({renderer,scene,cam,navigation,tiger,narrator,ground,...textures}){
 // Nothing in Aachen can enter the lake's reflection or the forest shadow pass.
 const town=new T.Scene(),preview=cam.clone(),root=new T.Group()
 town.background=new T.Color(0x91acc1)
 town.fog=new T.FogExp2(0x9cbbce,.0034)
 const sunlight=new T.Vector3(-.74,1.21,-.57).normalize()
 const sun=new T.DirectionalLight(0xffefd9,4.45)
 sun.castShadow=true
 sun.shadow.mapSize.setScalar(textures.quality==='compact'?2048:3072)
 Object.assign(sun.shadow.camera,{left:-58,right:58,bottom:-54,top:60,near:1,far:162})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.02
 sun.shadow.bias=-.00008
 const fill=new T.DirectionalLight(0xe2efff,1.36)
 fill.position.set(4,3,6)
 town.add(root,sun,sun.target,fill,new T.HemisphereLight(0xe1edff,0xd1b998,1.68))
 root.position.z=squareZ
 sun.target.position.copy(street(0,50))
 sun.target.position.y=5
 sun.position.copy(sun.target.position).addScaledVector(sunlight,79)
 let updateMarket,ring,across=false,through=false,opening=0,shoreLine=false
 const hud=el('old-town')
 const reading={},point=new T.Vector3(),from=new T.Quaternion(),to=new T.Quaternion()
 const waitHere=new T.Vector3(),glance=new T.Vector3()
 waitHere.hold=true
 const alongShore={heading:-Math.PI/2,lead(aim){
  const target=reading.along+5.1
  shoreWalk.atDistance(Math.min(target,shoreWalk.length-(opening<.95?2:0)),aim)
  if(opening>=.95)aim.x-=Math.max(0,target-shoreWalk.length)
 }}
 const lead={heading:0,lead(aim){steps.atDistance(reading.along+5.1,aim)}}
 let state='off',request,lab,age=0,next=0,ready=false
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const touch=matchMedia('(pointer:coarse)').matches
 const panels={loading:'town-wait',offer:'lab-door',finish:'town-end',near:'lab-hint'}
 function show(mode){
  if(hud.contains(document.activeElement))document.activeElement.blur()
  state=mode;age=0
  hud.hidden=!panels[mode]
  for(const [key,id] of Object.entries(panels))el(id).hidden=key!==mode
 }
 function warm(){
  if(ready||request)return
  const group=new T.Group(),options={root:group,...textures}
  request=Promise.all([buildTown(options),cathedral(options).then(materials=>rathaus(group,materials))])
   .then(()=>{
    updateMarket=market({...options,tiger})
    skyDome(town,sunlight)
    root.add(group)
    ready=true
    if(state==='loading')resumeShore()
   }).catch(error=>{
    request=null
    console.error('Aachen could not load',error)
    if(state==='loading'){
     el('town-wait').textContent='Aachen couldn’t load. Choose Aachen in Scenes to retry.'
    }
   })
 }
 function clear(){
  if(through)tiger.moveTo(scene)
  ring?.hide()
  across=through=shoreLine=false
  opening=0
  navigation.setPath(null)
  lab?.close()
  show('off')
 }
 function start(){
  navigation.resume()
  narrator.clear()
  next=0
  el('town-wait').textContent='Opening the way to Aachen…'
  warm()
  const center=threshold.clone()
  center.y=ground(center.x,center.z)+1.34
  ring??=portal(scene,reduced,center,Math.PI/2)
  from.copy(cam.quaternion)
  to.setFromEuler(new T.Euler(-.04,1.1,0,'YXZ'))
  shoreWalk.project(cam.position.x,cam.position.z,reading)
  show('turn')
  narrator.say('Follow me along the beach. I’ve found a way across that won’t cost us a single wet paw.')
 }
 function resumeShore(){
  show('shore')
  navigation.setPath(keepOnShore)
  navigation.resume(touch?'Left thumb to follow Bagh':'Hold W or ↑ to follow Bagh')
 }
 function squareView(camera){
  steps.atDistance(0,camera.position)
  camera.position.y=pavement+1.55
  camera.rotation.set(.215,-.06,0,'YXZ')
 }
 function sendBagh(){
  through=true
  tiger.moveTo(town)
  const p=steps.atDistance(5.1)
  tiger.place(p.x,p.z,Math.PI-.06)
 }
 function approach(dt){
  const p=cam.position
  shoreWalk.project(p.x,p.z,reading)
  const remaining=shoreWalk.length-reading.along
  if(!shoreLine&&reading.along>14){
   shoreLine=true
   narrator.say('Freiburg was a visit. This time, Vasu was leaving India to make a home in Germany.')
  }
  if(remaining<9.5&&ready){
   if(!opening){renderer.shadowMap.needsUpdate=true;chime(293.66)}
   opening=reduced?1:Math.min(1,opening+dt*.94)
  }
  if(!through&&opening===1&&tiger.position.x<=threshold.x+.04)sendBagh()
  if(remaining<3&&!ready){
   navigation.pause()
   show('loading')
   warm()
   return waitHere
  }
  shoreWalk.atDistance(reading.along+3.8,point)
  const yaw=Math.atan2(p.x-point.x,p.z-point.z)
  navigation.move(dt,through?null:tiger.position,{yaw,speed:2.88})
  if(p.x<=threshold.x+.39&&opening===1){
   if(!through)sendBagh()
   across=true
   ring.hide()
   squareView(cam)
   navigation.setPath(keepOnPath)
   navigation.resume()
   show('walk')
   reading.along=0
   return lead
  }
  return through?waitHere:alongShore
 }
 function enter(){
  narrator.clear()
  navigation.pause()
  lab??=robotics({renderer,onExit(won){
   lab.close()
   show('return')
   narrator.tell([won?
    'You gave them both a hand. Keep that lantern close. I have a feeling we’ll need it somewhere cold.' :
    'You can always come back. I’ll keep an eye on the arms. They look like the sort that steal things.'],()=>show('finish'))
  }})
  show('lab')
  lab.open()
 }
 function explore(){
  narrator.clear()
  show('explore')
  navigation.resume()
 }
 el('enter-lab').onclick=el('reopen-lab').onclick=el('repeat-lab').onclick=enter
 el('walk-square').onclick=el('wander').onclick=explore
 window.addEventListener('keydown',e=>{
  if(!['offer','near','finish'].includes(state)||!el('scene-menu').hidden||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
  if(e.key==='Enter'&&e.target.matches('button,a'))return
  if(e.key==='Enter')state==='finish'?explore():enter()
  else if(e.key==='Escape'&&state==='offer')explore()
  else if(e.key.toLowerCase()==='r'&&state==='finish')enter()
  else return
  e.preventDefault()
  e.stopImmediatePropagation()
 },true)
 function tick(dt){
  if(!el('scene-menu').hidden)return waitHere
  age+=dt
  const p=cam.position
  if(state==='turn'){
   const t=reduced?1:smoothstep(age,0,1.65)
   cam.quaternion.copy(from).slerp(to,t)
   if(t===1)resumeShore()
   return alongShore
  }
  if(state==='shore')return approach(dt)
  if(state==='walk'){
   steps.project(p.x,p.z,reading)
   steps.atDistance(reading.along+3.5,point)
   const yaw=Math.atan2(p.x-point.x,p.z-point.z)
   lead.heading=yaw+Math.PI
   // Look up towards each landmark, then back down to the lab.
   const u=reading.along
   const pitch=.215+.062*smoothstep(u,0,14)-.16*smoothstep(u,16,25)
    +.13*smoothstep(u,28,38)-.27*smoothstep(u,46,55)
   navigation.move(dt,tiger.position,{yaw,pitch,speed:2.88})
   if(next<walk.length&&reading.along>=walk[next][0]){
    if(next===1)chime(220)
    narrator.say(walk[next++][1])
   }
   if(p.distanceToSquared(station)<28&&tiger.position.distanceToSquared(station)<5.8){
    navigation.pause()
    from.copy(cam.quaternion)
    show('look')
   }
   return lead
  }
  if(state==='look'){
   const t=reduced?1:smoothstep(age,0,1.52)
   // Keep both the door and Bagh in the shot, including portrait screens.
   point.copy(tiger.position)
   point.x+=.63*Math.sin(tiger.heading)
   point.z+=.63*Math.cos(tiger.heading)
   point.lerp(station,.34)
   const yaw=Math.atan2(p.x-point.x,p.z-point.z)
   to.setFromEuler(new T.Euler(-.045,yaw,0,'YXZ'))
   if(!reduced||age>=1.04)cam.quaternion.copy(from).slerp(to,t)
   // Curve away from the doorway to turn back to the visitor.
   const a=tiger.heading+1.24
   if(age<1.04)return glance.set(tiger.position.x+1.74*Math.sin(a),0,tiger.position.z+1.74*Math.cos(a))
   if(t===1){
    show('intro')
    narrator.tell(['At RWTH Aachen, Vasu began his master’s in Robotic Systems Engineering. He taught two robot arms to work side by side without colliding.',
     'I manage four paws without a single line of code.'],()=>show('offer'))
   }
  }
  if(state==='explore'||state==='near'){
   navigation.move(dt)
   const near=p.distanceToSquared(station)<31
   if(near!==(state==='near'))show(near?'near':'explore')
  }
  return waitHere
 }
 return {warm,start,clear,tick,
  get across(){return across},
  render(draw){draw(0,false,null,town,sun,sunlight)},
  animate(time){
   if(!opening)return
   updateMarket(reduced?0:time)
   if(across)return
   const aperture=smoothstep(cam.position.x-threshold.x,.4,3.5)
   squareView(preview)
   preview.aspect=T.MathUtils.lerp(cam.aspect,1,aperture)
   preview.fov=T.MathUtils.lerp(cam.fov,59,aperture)
   preview.updateProjectionMatrix()
   ring.frameExit(cam,aperture)
   ring.animate(time,smoothstep(opening,0,1))
   const previous=renderer.getRenderTarget()
   renderer.setRenderTarget(ring.target)
   renderer.render(town,preview)
   renderer.setRenderTarget(previous)
  },
  draw(dt,time){lab.draw(dt,time)},
  height(x,z){return z<squareZ?pavement:ground(x,z)},
  get active(){return state!=='off'},
  get inside(){return state==='lab'}
 }
}
