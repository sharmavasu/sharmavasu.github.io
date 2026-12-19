import * as T from './three.module.js'

import {trail} from './terrain.js?v=48'
import {gate,guard} from './portal.js?v=48'
import {createQuiz} from './quiz.js?v=48'

const {smoothstep,lerp}=T.MathUtils
export function firstBend(camera,navigation,{point,open},ground,tiger){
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
 function show(next){
  if(panel.contains(document.activeElement))document.activeElement.blur()
  state=next
  panel.hidden=!['invitation','quiz'].includes(state)
  prompt.hidden=state!=='invitation'
  quiz.show(state==='quiz')
 }
 function enter(){age=0;show('entering')}
 // The corner of the house conceals the rear clearing during the quiz.
 // Bagh is already there when the far door opens, including on a scene jump.
 const waiting=point(3.14,0,-7.92),outside=point(1.8,1.55,-4.64)
 waiting.restYaw=Math.atan2(outside.x-waiting.x,outside.z-waiting.z)-.52
 waiting.hold=true
 const view=gate.clone()
 const guide={
  get heading(){return Math.PI+input.yaw},
  lead(goal){
   // Keep the guide near the trail when walking downstream. The front
   // bend and rear path curve in different directions.
   const dx=trail(input.z)-input.x
   const onPath=(1-smoothstep(Math.abs(dx),1.9,4.3))*smoothstep(Math.cos(input.yaw),.56,.87)
   if(state==='trail'||state==='roam'||state==='downstream'){
    const ahead=trail(goal.z)
    const correction=T.MathUtils.clamp(ahead-goal.x,-1.37,1.37)
    goal.x+=correction*onPath*(state==='trail'?.66:.86)
   }
  }
 }
 const desk=point(-.13,1.88,1.21),stop=point(1.79,1.83,-.29)
 const aisle=new T.CatmullRomCurve3([desk,point(.83,1.86,.84),point(1.59,1.85,.42),stop])
 const passage=new T.CatmullRomCurve3([stop,point(1.8,1.91,-2.42),
  point(1.8,1.88,-2.93),point(1.8,1.57,-3.84),outside])
 const jamb=point(1.8,1.36,-2.49),rearStep=point(1.8,0,-3.38)
 const exitDuration=5.86
 let farGuide,returning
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
  resume('Follow Bagh along the trail')
 }
 function leave(){
  show('explore')
  resume()
 }
 panel.querySelector('#keep-walking').onclick=leave
 panel.querySelector('#enter-hut').onclick=enter
 window.addEventListener('keydown',e=>{
  if(panel.hidden||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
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
  open(0)
  if(next==='downstream'){
   // The garage shortcut may have bypassed the entire hut visit.
   layout()
   const z=gate.z-1.25
   camera.position.set(trail(z),ground(trail(z),z)+1.55,z)
   camera.rotation.set(-.145,-.47,0,'YXZ')
   show('downstream')
   resume()
   farGuide={x:trail(z-3.4)-1.28,z:z-3.4,restYaw:-.19,hold:true}
   return farGuide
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
  const route=[camera.position.clone()]
  for(const [x,z] of [[-.89,-26.62],[-1.64,-28.36],[-2.62,-29.91]]){
   if(z<input.z-.45&&z>finish.z+.36)route.push(new T.Vector3(x,ground(x,z)+1.55,z))
  }
  route.push(finish)
  path=new T.CatmullRomCurve3(route)
  duration=reduced?1.3:Math.max(2.1,path.getLength()/1.99+.57)
 }
 function tick(dt){
  if(state==='downstream'){
   move(dt,tiger.position)
   if(farGuide&&Math.hypot(input.x-trail(gate.z-1.25),input.z-gate.z+1.25)<.12)return farGuide
   farGuide=null
   if(Math.hypot(input.x-rearStep.x,input.z-rearStep.z)<.69){
    backInside()
    return waiting
   }
   return guide
  }
  if(state==='beyond'||state==='roam'){
   // Once Bagh steps off the path the player can walk past at full speed.
   const guarding=Math.hypot(input.x-gate.x,input.z-gate.z)<6.95
   move(dt,guarding?null:tiger.position)
   if(Math.hypot(input.x-rearStep.x,input.z-rearStep.z)<.69){
    backInside()
    return waiting
   }
   if(state==='beyond'&&(Math.hypot(input.x-outside.x,input.z-outside.z)<.09||Math.hypot(input.x-rearStep.x,input.z-rearStep.z)<1.25))return waiting
   state='roam'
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
    show('quiz')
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
   if(u===1)show('quiz')
   return mark
  }
  if(state==='trail'||state==='explore'){
   move(dt,tiger.position)
   if(state==='explore'){
    const dx=input.x-finish.x,dz=input.z-finish.z
    const nearby=Math.hypot(input.x-stairs.x,input.z-stairs.z)
    if(nearby>2.6)approaching=false
    if(!approaching&&nearby<2.1){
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
   if(input.z<=-24.7&&input.x> -4.15&&input.x<2.25)begin()
   else return guide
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
 return {tick,restore,get state(){return state}}
}
