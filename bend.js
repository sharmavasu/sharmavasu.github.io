import * as T from './three.module.js'

import {trail,aroundHut} from './terrain.js?v=63'
import {atDistance,bendDistance,project} from './riverbend.js?v=63'
import {gate,guard} from './portal.js?v=63'
import {createQuiz} from './quiz.js?v=63'

const {smoothstep,lerp}=T.MathUtils
export function firstBend(camera,navigation,{point,open},ground,tiger,narrator){
 const panel=document.querySelector('#chapter')
 const prompt=panel.querySelector('#invitation')
 const {input,pause,move,resume}=navigation
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const position=new T.Vector3(),aim=new T.Vector3(),initial=new T.Quaternion()
 let state='trail',age=0,path,finish,mark,duration
 const quiz=createQuiz(exit)
 const porchAim=point(.46,1.32,1.72),doorAim=point(0,1.53,2.5),deskAim=point(-.08,1.27,-1.26)
 let approach,approaching=false
 const stairs=point(0,0,4.65),threshold=point(0,1.9,2.31)
 // Let the visitor inspect the trophies and open book before the round.
 let drag
 const gaze=new T.Quaternion()
 window.addEventListener('pointerdown',e=>{
  if(!quiz.atDesk||!e.target.matches('canvas'))return
  e.target.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,pitch:camera.rotation.x,yaw:camera.rotation.y}
 })
 window.addEventListener('pointermove',e=>{
  if(!quiz.atDesk||drag?.id!==e.pointerId)return
  const {clamp}=T.MathUtils
  const pitch=clamp(drag.pitch-(e.clientY-drag.y)*.004,-.97,.56)
  const yaw=clamp(drag.yaw-(e.clientX-drag.x)*.004,-.65,1.77)
  gaze.setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'))
 })
 window.addEventListener('pointerup',()=>{drag=null})
 window.addEventListener('pointercancel',()=>{drag=null})
 function show(next,atDesk=false){
  if(panel.contains(document.activeElement))document.activeElement.blur()
  state=next
  panel.hidden=!['invitation','quiz'].includes(state)
  prompt.hidden=state!=='invitation'
  quiz.show(state==='quiz',atDesk)
  if(state==='invitation')narrator?.porch()
  if(state==='quiz')gaze.copy(camera.quaternion)
 }
 function enter(){age=0;show('entering')}
 // The corner of the house conceals the rear clearing during the quiz.
 // Bagh is already there when the far door opens, including on a scene jump.
 const waiting=point(3.14,0,-7.92),outside=point(1.8,1.55,-4.64)
 waiting.restYaw=Math.atan2(outside.x-waiting.x,outside.z-waiting.z)-.52
 waiting.hold=true
 const view=gate.clone()
 const reading={along:0},ahead=new T.Vector3()
 // Walk ahead as soon as the visitor steps outside. Keep this destination
 // while they stand still, even if they turn the camera to look around.
 let departure=null
 function leadOut(line){
  resume()
  const z=input.z-6.25
  departure={x:input.x,z:input.z,goal:new T.Vector3(trail(z),0,z)}
  narrator?.say(line)
 }
 function passBy(){
  state='downstream'
  leadOut('Follow me. There’s a clearing just ahead.')
 }
 let guided=false
 function steering(){
  if(state==='trail'){
   const distance=project(input.x,input.z,reading)
   guided=distance<2.65
   if(!guided)return
   atDistance(reading.along+2.78,ahead)
  }else if(state==='explore'){
   const distance=aroundHut.project(input.x,input.z,reading)
   if(distance>4.2)return
   aroundHut.atDistance(reading.along+2.4,ahead)
  }else{
   if(Math.abs(input.x-trail(input.z))>3.25)return
   const z=input.z-3.65
   ahead.set(trail(z),0,z)
  }
  const yaw=Math.atan2(input.x-ahead.x,input.z-ahead.z)
  // Looking backwards lets a visitor retrace the path without fighting it.
  if(Math.cos(yaw-input.yaw)<-.36)return
  const speed=state==='trail'?(reading.along<26?1.18:1.35):1.48
  return {yaw,speed}
 }
 const guide={
  get heading(){return Math.PI+input.yaw},
  lead(goal){
   if(state==='trail'){
    if(guided)atDistance(reading.along+4.17,goal)
    return
   }
   if(state==='explore'){
    aroundHut.atDistance(reading.along+4.3,goal)
    return
   }
   if(state==='downstream'&&input.z< -83){
    const z=Math.max(-100.8,input.z-4.6)
    goal.set(trail(z)-1.42*smoothstep(-z,97,100),0,z)
    return
   }
   if(departure){
    if(Math.hypot(input.x-departure.x,input.z-departure.z)<.92){
     goal.copy(departure.goal)
     return
    }
    departure=null
   }
   // Keep the guide near the trail when walking downstream. The front
   // bend and rear path curve in different directions.
   const dx=trail(input.z)-input.x
   const onPath=(1-smoothstep(Math.abs(dx),1.9,4.3))*smoothstep(Math.cos(input.yaw),.56,.87)
   if(state==='roam'||state==='downstream'){
    const ahead=trail(goal.z)
    const correction=T.MathUtils.clamp(ahead-goal.x,-1.37,1.37)
    goal.x+=correction*onPath*.86
   }
  }
 }
 const desk=point(-.13,1.88,1.21),stop=point(1.79,1.83,-.29)
 const aisle=new T.CatmullRomCurve3([desk,point(.83,1.86,.84),point(1.59,1.85,.42),stop])
 const passage=new T.CatmullRomCurve3([stop,point(1.8,1.91,-2.42),
  point(1.8,1.88,-2.93),point(1.8,1.57,-3.84),outside])
 const jamb=point(1.8,1.36,-2.49),rearStep=point(1.8,0,-3.38)
 const exitDuration=5.86
 let returning
 function cross(t){
  // Face the closed door, allow time for the latch and hinge, then walk.
  const turn=smoothstep(t,0,1.73),swing=smoothstep(t,2.04,3.32)
  const walk=smoothstep(t,3.32,exitDuration)
  if(walk>0)passage.getPointAt(walk,camera.position)
  else aisle.getPointAt(turn,camera.position)
  open(0,swing,true)
  aim.copy(deskAim).lerp(jamb,turn).lerp(view,smoothstep(t,2.69,4.31))
  camera.lookAt(aim)
 }
 function backInside(){
  narrator?.clear()
  departure=null
  pause()
  initial.copy(camera.quaternion)
  returning=new T.CatmullRomCurve3([camera.position.clone(),point(1.8,1.91,-2.47),
   stop,point(1.59,1.85,.42),point(.83,1.86,.84),desk])
  age=0
  show('returning')
 }
 const hall=point(1.75,1.52,1.94)
 function returnToDesk(u){
  returning.getPointAt(u,camera.position)
  open(0,1-smoothstep(u,.41,.71),true)
  camera.lookAt(aim.copy(hall).lerp(deskAim,smoothstep(u,.33,.85)))
  camera.quaternion.slerp(initial,1-smoothstep(u,0,.26))
 }
 function exit(){
  age=0
  tiger.place(waiting.x,waiting.z,waiting.restYaw)
  show('exiting')
 }
 function arrive(){
  cross(exitDuration)
  show('beyond')
  leadOut('Follow me. There’s something I want you to see beyond the bend.')
 }
 function leave(){
  show('explore')
  resume()
  narrator?.say('Follow me around the hut. The trail carries on behind it.')
 }
 panel.querySelector('#keep-walking').onclick=leave
 panel.querySelector('#enter-hut').onclick=enter
 window.addEventListener('keydown',e=>{
  if(narrator?.talking||panel.hidden||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
  if(!['Enter','Escape','1','2','3','4'].includes(e.key))return
  if(e.key==='Enter'&&e.target.matches('button,a')){
   if(e.repeat)e.preventDefault()
   return
  }
  e.preventDefault()
  e.stopImmediatePropagation()
  if(e.repeat)return
  if(e.key==='Escape')state==='invitation'?leave():exit()
  else if(state==='quiz')quiz.key(e.key)
  else if(e.key==='Enter')enter()
 },true)
 function layout(){
  approaching=false
  const distance=Math.max(11.4,4.55/(camera.aspect*Math.tan(camera.fov*Math.PI/360))+3.9)
  finish=point(4.44,0,Math.min(distance,13.15))
  finish.y=ground(finish.x,finish.z)+1.56
  mark=point(-.09,0,6.45)
  mark.via=point(-1.48,0,7.18)
  mark.restYaw=Math.atan2(finish.x-mark.x,finish.z-mark.z)+.54
  approach=new T.CatmullRomCurve3([finish,point(2.1,1.59,7.65),point(.28,1.58,4.96),
   point(.02,1.88,3.6),point(.03,1.9,2.39),point(-.13,1.88,1.21)])
 }
 function doorway(u){
  approach.getPointAt(u,camera.position)
  open((approaching?smoothstep(u,.07,.39):smoothstep(u,.38,.72))*(1-smoothstep(u,.925,1)),0,u>.45)
  aim.copy(porchAim).lerp(doorAim,smoothstep(u,0,.47)).lerp(deskAim,smoothstep(u,.49,.78))
  if(approaching)aim.copy(deskAim)
  camera.lookAt(aim)
  if(approaching)camera.quaternion.slerp(initial,1-smoothstep(u,0,.39))
 }
 function restore(next){
  departure=null
  if(next==='portal'){
   layout()
   const z=gate.z+3.35
   camera.position.set(trail(z),ground(trail(z),z)+1.55,z)
   camera.lookAt(gate)
   show('roam')
   resume()
   return {...guard,restYaw:.2}
  }
  open(0)
  if(next==='downstream'){
   // The garage shortcut may have bypassed the entire hut visit.
   layout()
   const z=gate.z-1.25
   camera.position.set(trail(z),ground(trail(z),z)+1.55,z)
   camera.rotation.set(-.145,-.47,0,'YXZ')
   show('downstream')
   resume()
   return {x:trail(z-3.4)-1.28,z:z-3.4,restYaw:-.19,hold:true}
  }
  if(next==='beyond'){
   layout()
   arrive()
   return waiting
  }
  if(next!=='trail'){
   pause()
   layout()
   doorway(next==='invitation'?0:1)
  }
  show(next)
  return mark
 }
 function begin(){
  state='turn'
  age=0
  pause()
  initial.copy(camera.quaternion)
  layout()
  path=new T.LineCurve3(camera.position.clone(),finish)
  duration=reduced?1.3:Math.max(2.35,path.getLength()/1.32+.57)
 }
 function tick(dt){
  if(state==='quiz'){
   if(!quiz.atDesk){
    camera.lookAt(deskAim)
    gaze.slerp(camera.quaternion,reduced?1:1-Math.exp(-8*dt))
    camera.quaternion.copy(gaze)
   }else camera.quaternion.slerp(gaze,reduced?1:1-Math.exp(-24*dt))
   return mark
  }
  if(state==='downstream'){
   move(dt,tiger.position,steering())
   if(Math.hypot(input.x-rearStep.x,input.z-rearStep.z)<.69){
    backInside()
    return waiting
   }
   return guide
  }
  if(state==='beyond'||state==='roam'){
   // Once Bagh steps off the path the player can walk past at full speed.
   const guarding=Math.hypot(input.x-gate.x,input.z-gate.z)<6.95
   move(dt,guarding?null:tiger.position,steering())
   if(Math.hypot(input.x-rearStep.x,input.z-rearStep.z)<.69){
    backInside()
    return waiting
   }
   if(!departure)state='roam'
   // Leave the centre of the portal clear for the player.
   if(Math.hypot(input.x-gate.x,input.z-gate.z)<6.95)return guard
   return guide
  }
  if(state==='returning'){
   age+=dt
   const u=smoothstep(age,0,reduced?.35:3.2)
   returnToDesk(u)
   if(u===1){
    tiger.place(mark.x,mark.z,mark.restYaw)
    show('quiz',true)
    return mark
   }
   return waiting
  }
  if(state==='exiting'){
   age+=dt
   const t=reduced?age*12:age
   if(t>=exitDuration)arrive()
   else cross(t)
   return waiting
  }
  if(state==='entering'){
   age+=dt
   const u=smoothstep(age,0,reduced?.3:approaching?2.35:4.3)
   doorway(u)
   if(u===1)show('quiz',true)
   return mark
  }
  if(state==='trail'||state==='explore'){
   move(dt,tiger.position,steering())
   if(state==='explore'){
    const dx=input.x-finish.x,dz=input.z-finish.z
    if(reading.along>aroundHut.length-4.5&&Math.abs(input.x-trail(input.z))<3){
     state='roam'
     return guide
    }
    const nearby=Math.hypot(input.x-stairs.x,input.z-stairs.z)
    if(nearby>2.6)approaching=false
    if(!approaching&&nearby<2.1){
     narrator?.clear()
     approaching=true
     pause()
     initial.copy(camera.quaternion)
     finish=camera.position.clone()
     approach=new T.CatmullRomCurve3([finish,point(.02,1.67,4.56),point(0,1.88,3.69),threshold,point(-.13,1.88,1.21)])
     show('invitation')
     return mark
    }
    if(Math.hypot(dx,dz)>5.5&&input.z> -24)state='trail'
    return guide
   }
   const distance=project(input.x,input.z,reading)
   if(distance<2.65){
    narrator?.walk(Math.min(1,reading.along/bendDistance))
    if(reading.along>=bendDistance&&reading.along<bendDistance+6)begin()
   }
   if(state==='trail')return guide
  }
  if(state==='turn'){
   age+=dt
   const u=Math.min(1,age/duration)
   // Ease out of the walk, level the horizon and hold on the porch.
   const along=u+u*u-u*u*u
   path.getPointAt(along,position)
   position.y=lerp(position.y,ground(position.x,position.z)+1.55,.43*(1-u))
   if(!reduced)position.y+=.012*Math.sin(7*age)*Math.sin(Math.PI*u)
   camera.position.copy(position)
   aim.copy(porchAim)
   camera.lookAt(aim)
   camera.quaternion.slerp(initial,1-smoothstep(u,0,.76))
   if(u===1){
    document.activeElement?.blur()
    show('invitation')
   }

  }
  return mark
 }
 return {tick,restore,leadOut,passBy,get state(){return state}}
}
