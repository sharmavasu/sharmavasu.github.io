import * as T from './three.module.js'
import {audio} from './soundscape.js?v=69'

const {sin,cos,hypot,PI}=Math
const {clamp,damp}=T.MathUtils
const limit=PI/2-.001
export function controls(view,cam,ground,obstacles){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const keys=new Set()
 const startZ=Math.max(4.9,4.05/(cam.aspect*Math.tan(cam.fov*PI/360))-2.15)
 const input={x:0,z:Math.min(startZ,10),yaw:0,pitch:-.006}
 let drag,stick,walk=0,eye=1.54,locked=false,sway=0
 let crossing='off',path=null
 let pastBagh=false,lookDelay=0
 let yaw=0,pitch=input.pitch,turnSpeed=0,tiltSpeed=0,vx=0,vz=0
 const held=(...codes)=>+codes.some(c=>keys.has(c))
 const hint=document.querySelector('footer')
 const touch=matchMedia('(pointer:coarse)').matches
 hint.textContent=touch?'Left thumb to walk · Right to look':'W A S D to walk　 ·　 Drag to look　 ·　 Shift to run'
 const initialHint=hint.textContent
 onkeydown=e=>{
  if(locked||e.repeat||!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','ShiftLeft','ShiftRight'].includes(e.code))return
  e.preventDefault();keys.add(e.code);audio()
 }
 onkeyup=e=>keys.delete(e.code)
 onblur=()=>{keys.clear();drag=stick=null;vx=vz=turnSpeed=tiltSpeed=0}
 function look(dx,dy){
  if(Math.abs(dx)+Math.abs(dy)>.0001)lookDelay=1.15
  yaw-=dx
  pitch=clamp(pitch-dy,-limit,limit)
 }
 view.onpointerdown=e=>{
  if(locked)return
  audio()
  view.setPointerCapture(e.pointerId)
  const p={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,touch:e.pointerType==='touch'}
  if(p.touch&&p.x<innerWidth*.47)stick=p
  else drag=p
 }
 view.onpointermove=e=>{
  if(locked)return
  if(stick?.id===e.pointerId){
   stick.dx=e.clientX-stick.x;stick.dy=e.clientY-stick.y
  }else if(drag?.id===e.pointerId){
   const gain=drag.touch?.0052:.00385
   look((e.clientX-drag.x)*gain,(e.clientY-drag.y)*gain)
   drag.x=e.clientX;drag.y=e.clientY
  }
 }
 view.onlostpointercapture=e=>{
  if(e.pointerId===stick?.id)stick=null
  if(e.pointerId===drag?.id)drag=null
 }
 view.addEventListener('wheel',e=>{
  if(locked||e.ctrlKey)return
  e.preventDefault()
  const gain=e.deltaMode===1?.031:.0029
  look(e.deltaX*gain,e.deltaY*gain)
 },{passive:false})
 function step(dx,dz){
  const {x,z}=input
  let nx=x+dx,nz=z+dz
  if(path){
   const next=path(nx,nz,input)
   input.x=next.x;input.z=next.z
   return hypot(input.x-x,input.z-z)
  }
  const depth=ground(nx,nz)
  if(depth<-.46&&crossing!=='swim'){
   // Project the blocked component onto the local shoreline tangent.
   const a=ground(nx+.06,nz)-ground(nx-.06,nz)
   const b=ground(nx,nz+.06)-ground(nx,nz-.06)
   const d=Math.min(0,a*dx+b*dz)/Math.max(.00001,a*a+b*b)
   nx-=a*d;nz-=b*d
   if(ground(nx,nz)<-.46){nx=x;nz=z}
  }
  for(const [ox,oz,r] of obstacles){
   const a=nx-ox,b=nz-oz
   if(Math.abs(a)>r||Math.abs(b)>r)continue
   const d=hypot(a,b)
   if(d<r&&d>0){nx=ox+a*r/d;nz=oz+b*r/d}
  }
  input.x=clamp(nx,pastBagh?-22:-16,28)
  const limit=crossing==='swim'?-115:crossing==='approach'?-98.5:pastBagh?-83.6:-18.8
  input.z=clamp(nz,limit,crossing==='swim'?-97:31)
  return hypot(input.x-x,input.z-z)
 }
 function move(dt,guide,follow){
  lookDelay=Math.max(0,lookDelay-dt)
  turnSpeed=damp(turnSpeed,1.96*(held('ArrowLeft')-held('ArrowRight')),24,dt)
  tiltSpeed=damp(tiltSpeed,1.43*(held('PageUp')-held('PageDown')),24,dt)
  look(-turnSpeed*dt,-tiltSpeed*dt)
  input.yaw=damp(input.yaw,yaw,36,dt)
  input.pitch=damp(input.pitch,pitch,36,dt)
  let f=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')
  let r=held('KeyD')-held('KeyA')
  if(stick){
   const len=hypot(stick.dx,stick.dy)
   const gain=clamp((len-5)/45,0,1)/Math.max(1,len)
   f-=stick.dy*gain;r+=stick.dx*gain
  }
  // Ease into bends when following Bagh. Looking or strafing gives the
  // visitor the camera immediately, even on touchscreens.
  const following=follow&&f>0&&Math.abs(r)<.18&&!drag&&!lookDelay
  if(following){
   if(follow.pitch!=null&&!reduced)pitch=damp(pitch,follow.pitch,2.8,dt)
   const d=follow.yaw-yaw
   yaw+=Math.atan2(sin(d),cos(d))*(1-Math.exp(-3*dt))
  }
  const pace=follow&&f>0?follow.speed:2.55
  let speed=(held('ShiftLeft','ShiftRight')?4.45:pace)/Math.max(1,hypot(f,r))
  // Ease into the walk while the guide steps out of the greeting pose.
  if(guide&&f>0){
   const forward=(input.x-guide.x)*sin(input.yaw)+(input.z-guide.z)*cos(input.yaw)
   const side=Math.abs((input.x-guide.x)*cos(input.yaw)-(input.z-guide.z)*sin(input.yaw))
   if(side<2.25&&forward>0)speed*=.1+.9*T.MathUtils.smoothstep(forward,1.75,3.46)
  }
  const tx=speed*(r*cos(input.yaw)-f*sin(input.yaw))
  const tz=-speed*(f*cos(input.yaw)+r*sin(input.yaw))
  const rate=f||r?13:21
  // Integrate exponential acceleration so walking distance stays consistent
  // across frame rates. Substeps prevent tunnelling through a narrow post.
  const ex=(1-Math.exp(-rate*dt))/rate
  const dx=tx*dt+(vx-tx)*ex,dz=tz*dt+(vz-tz)*ex
  vx=damp(vx,tx,rate,dt);vz=damp(vz,tz,rate,dt)
  const steps=Math.max(1,Math.ceil(hypot(dx,dz)/.075))
  let distance=0
  for(let i=0;i<steps;i++)distance+=step(dx/steps,dz/steps)
  if(distance>.0001){walk+=distance*3.35;hint.style.opacity=0}
  sway=damp(sway,reduced?0:Math.min(1,distance/Math.max(dt,.001)/2.4),11,dt)
  const {x,z}=input
  const floor=.5*ground(x,z)+.125*(ground(x+.22,z)+ground(x-.22,z)+ground(x,z+.22)+ground(x,z-.22))
  eye=damp(eye,Math.max(.135,1.55+floor),10,dt)
  cam.position.set(x,eye+.011*sway*sin(walk),z)
  cam.rotation.set(input.pitch,input.yaw,0,'YXZ')
  if(!pastBagh&&z< -17&&x> -1.6&&x<1.35){
   locked=true;hint.hidden=true;drag=stick=null;keys.clear()
  }
  return locked
 }
 function pause(){
  locked=true
  hint.hidden=true
  drag=stick=null
  keys.clear()
 }
 function resume(message=''){
  pastBagh=true
  locked=false
  vx=vz=sway=walk=turnSpeed=tiltSpeed=lookDelay=0
  yaw=input.yaw=cam.rotation.y
  pitch=input.pitch=cam.rotation.x
  input.x=cam.position.x
  input.z=cam.position.z
  eye=cam.position.y
  hint.textContent=message
  hint.hidden=!message
  hint.style.opacity=1
 }
 function reset(){
  crossing='off'
  path=null
  pause()
  cam.position.set(0,1.55,Math.min(startZ,10))
  cam.rotation.set(-.006,0,0,'YXZ')
  resume(initialHint)
  pastBagh=false
 }
 return {input,move,resume,pause,reset,setPath(fn){path=fn},setCrossing(mode){crossing=mode}}
}
