import * as T from './three.module.js'
import {trail,ground} from './terrain.js?v=66'
import {audio,crossingSound,ringTone} from './soundscape.js?v=66'
import {orbit} from './orbit.js?v=66'
import {motor,turn,steer,repair,lead,goal,inPhase,torque,layout} from './motor.js?v=66'

const {smoothstep,lerp}=T.MathUtils
const el=id=>document.getElementById(id)
const touch=matchMedia('(pointer:coarse)').matches
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const arrivalZ=-97.6
const x=trail(arrivalZ)
const beachView=new T.Vector3(x,ground(x,arrivalZ)+1.55,arrivalZ)
const perch=new T.Vector3(x-1.34,0,-101.65)
const shoreStory=[
 'Back in India, Vasu wanted to make real machines obey a few lines of code. His first job was in advanced motor control. Very important to humans, but hey, I’m just a tiger.',
 'The job meant moving to another part of India, away from his family. You can be quite sure about the work and still wish home were a little nearer.'
]

export function lakeChapter({renderer,cam,navigation,tiger,narrator}){
 let render
 const held=new Set()
 const mask=el('immersion'),drive=el('drive'),shore=el('crossing')
 const title=el('drive-title'),tip=el('drive-tip')
 const start=new T.Vector3(),angle=new T.Quaternion(),aim=new T.Quaternion()
 const sections={choice:'water-choice',stay:'water-wait',swim:'paddle',home:'homecoming'}
 let state='off',age=0,flightTime=0,m,pointer,parked=false
 const resting=perch.clone()
 resting.hold=true
 function show(next){
  if(shore.contains(document.activeElement)||drive.contains(document.activeElement))document.activeElement.blur()
  held.clear()
  pointer=null
  state=next;age=0
  shore.hidden=!sections[next]
  for(const [stage,id] of Object.entries(sections))el(id).hidden=next!==stage
  drive.hidden=next!=='game'
  mask.hidden=next!=='dive'&&next!=='stars'
 }
 function lens(progress){
  cam.zoom=1-.18*progress
  cam.updateProjectionMatrix()
 }
 function clear(){
  if(state!=='off')lens(0)
  crossingSound(0)
  parked=false
  show('off')
 }
 function place(){
  lens(1)
  cam.position.copy(beachView)
  cam.rotation.set(-.048,0,0,'YXZ')
  tiger.place(perch.x,perch.z,.79)
  parked=true
 }
 function arrive(shortcut=false){
  navigation.pause()
  narrator.clear()
  if(shortcut)place()
  start.copy(cam.position);angle.copy(cam.quaternion)
  aim.setFromEuler(new T.Euler(-.048,0,0,'YXZ'))
  show('arrive')
 }
 function returnToShore(completed=false){
  navigation.pause()
  narrator.clear()
  place()
  crossingSound(0)
  show(completed?'home':'choice')
 }
 function stay(){
  show('stay')
 }
 function swim(){
  audio()
  show('swim')
  navigation.setCrossing('swim')
  navigation.resume()
  el('swim-hint').textContent=touch?'Push forward on the left to swim out':'Hold W or ↑ to swim out'
 }
 function launch(shortcut=false){
  narrator.clear()
  navigation.pause()
  if(shortcut)place()
  m=motor(reduced)
  flightTime=0
  mask.style.opacity=1
  show('stars')
  crossingSound(1)
 }
 function engage(){
  show('game')
  readouts()
 }
 function reset(){
  m=motor(reduced)
  engage()
 }
 function readouts(){
  const mode=m.done?'done':m.fault?'fault':'tuning'
  if(drive.dataset.mode!==mode){
   drive.dataset.mode=mode
   el('meters').hidden=el('lock').hidden=m.done
   el('restore-drive').hidden=!m.fault
   el('replay-drive').hidden=el('finish-drive').hidden=!m.done
   el('abort-drive').hidden=m.done
   title.textContent=m.done?'The jets are awake':m.fault?'Thermal cutoff':'Wake the quasar'
  }
  const pct=Math.floor(100*m.energy/goal)
  el('phase').textContent=Math.round(lead(m)*180/Math.PI)+'°'
  el('torque').textContent=Math.round(100*torque(m))+'%'
  el('jet-charge').textContent=pct+'%'
  el('lock').firstElementChild.style.transform='scaleX('+m.energy/goal+')'
  el('temperature').textContent=Math.min(100,Math.round(m.heat*100))+'%'
  el('temperature').classList.toggle('hot',m.heat>.7)
  let message
  if(m.done)message='“Full charge in '+m.elapsed.toFixed(1)+' seconds. You turned magnetic pull into motion, just as Vasu did. The quasar was my idea.”'
  else if(m.fault)message='The coils overheated. Your charge is safe. Cool them down, then follow the gold arc clockwise.'
  else if(!m.started)message=(touch?'Drag the blue light':'Drag the blue light or pulse →')+' clockwise. Follow the gold arc to charge the jets.'
  else if(m.heat>.65)message='The coils are getting hot. Bring blue back into gold to cool them.'
  else if(inPhase(m))message='Keep following gold. At 90° you get the strongest pull.'
  else if(lead(m)>Math.PI/2)message='Too far ahead. Ease off and let the rotor catch up.'
  else if(lead(m)<-Math.PI/2)message='You’ve passed the arc. Move back towards gold to restore the pull.'
  else message='The rotor is catching up. Move blue clockwise into gold.'
  if(tip.textContent!==message)tip.textContent=message
 }
 function fix(){repair(m);engage()}
 el('wade').onclick=el('reconsider').onclick=el('again').onclick=swim
 el('stay').onclick=el('linger').onclick=stay
 el('retreat').onclick=el('abort-drive').onclick=()=>returnToShore()
 el('finish-drive').onclick=()=>returnToShore(true)
 el('restore-drive').onclick=fix
 el('replay-drive').onclick=reset
 const canvas=renderer.domElement
 function point(e){
  if(pointer!==e.pointerId||state!=='game'||!el('scene-menu').hidden)return
  const {x,y,radius}=layout(innerWidth,innerHeight)
  const dx=e.clientX-x,dy=y-e.clientY
  if(Math.hypot(dx,dy)>radius*.24)steer(m,Math.atan2(dx,dy))
 }
 canvas.addEventListener('pointerdown',e=>{
  if(state!=='game'||m.fault||m.done||!e.isPrimary||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  pointer=e.pointerId
  point(e)
 })
 canvas.addEventListener('pointermove',point)
 canvas.addEventListener('lostpointercapture',e=>{if(pointer===e.pointerId)pointer=null})
 window.addEventListener('keydown',e=>{
  if(state==='off'||narrator.talking||!el('scene-menu').hidden||e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return
  if(e.key==='Enter'&&e.target.matches('button,a'))return
  if(state==='game'&&['ArrowRight','ArrowLeft','d','a'].includes(e.key)){
   e.preventDefault()
   const dir=e.key==='ArrowRight'||e.key==='d'?1:-1
   if(!e.repeat)steer(m,m.field+dir*.14)
   held.add(e.code)
   return
  }
  if(e.repeat)return
  if(e.key==='Escape'){
   if(state==='choice'||state==='home')stay()
   else if(['swim','game','dive','stars'].includes(state))returnToShore(m?.done&&state==='game')
  }else if(e.key==='Enter'){
   if(['stay','choice','home'].includes(state))swim()
   else if(state==='game'&&m.done)returnToShore(true)
   else if(state==='game'&&m.fault)fix()
  }else if(state==='game'&&m.done&&e.key.toLowerCase()==='r')reset()
 },true)
 window.addEventListener('keyup',e=>held.delete(e.code))
 window.addEventListener('blur',()=>held.clear())
 function tick(dt,time){
  age+=dt
  if(state==='arrive'){
   const f=reduced?1:smoothstep(age,0,1.65)
   if(start.distanceToSquared(beachView)>.001)lens(f)
   cam.position.lerpVectors(start,beachView,f)
   cam.quaternion.copy(angle).slerp(aim,f)
   if(f===1){
    lens(1)
    show('story')
    narrator.tell(shoreStory,()=>show('choice'))
   }
  }else if(state==='swim'){
   navigation.move(dt,null,{yaw:0,speed:1.94})
   const progress=smoothstep(-cam.position.z,103.6,112)
   if(!reduced)cam.position.y+=progress*.049*sinWave(time)
   crossingSound(progress*.64)
   if(cam.position.z<=-112){
    start.copy(cam.position);angle.copy(cam.quaternion)
    aim.setFromEuler(new T.Euler(-.96,cam.rotation.y,0,'YXZ'))
    navigation.pause()
    show('dive')
    mask.style.opacity=0
   }
  }else if(state==='dive'){
   const f=smoothstep(age,0,reduced?.25:1.85)
   if(!reduced){
    cam.quaternion.copy(angle).slerp(aim,f)
    cam.position.y=lerp(start.y,-.14,f)
   }
   mask.style.opacity=smoothstep(f,.11,.96)
   crossingSound(.64+.36*f)
   if(f===1)launch()
  }
  // At the shoreline the guide peels away from the trail. No part of
  // the swim moves his target or asks him to follow the camera.
  if(!parked&&Math.hypot(tiger.position.x-perch.x,tiger.position.z-perch.z)<.53)parked=true
  return parked?resting:perch
 }
 function draw(dt,time){
  const paused=document.hidden||!el('scene-menu').hidden
  if(paused){held.clear();dt=0}
  flightTime+=dt
  if(state==='stars'){
   mask.style.opacity=1-smoothstep(flightTime,0,reduced?.18:1.45)
   if(flightTime>(reduced?.2:1.75)){
    show('lesson')
    narrator.tell([
     'I said take a dip. You’ve found a quasar. Remind me to be more specific next time.',
     'Magnetic fields keep those jets of particles together. In his first job, Vasu used magnetic fields to turn a motor. Let’s borrow this quasar to see how well you do.',
     'The copper coils create a field. Keep its blue light a quarter turn ahead of the rotor’s orange pole. That gives the strongest twist. We call it torque.'
    ],engage)
   }
  }else if(state==='game'&&!paused){
   const inc=Number(held.has('ArrowRight')||held.has('KeyD'))-Number(held.has('ArrowLeft')||held.has('KeyA'))
   const before=Math.floor(m.energy)
   turn(m,dt,inc)
   if(Math.floor(m.energy)>before)ringTone(before+1)
   crossingSound(1,Math.max(0,m.speed)*730)
   readouts()
  }
  render??=orbit(renderer)
  render(m,dt,flightTime,state==='game')
 }
 return {
  clear,arrive,launch,tick,draw,
  get active(){return state!=='off'},
  get inSpace(){return ['stars','lesson','game'].includes(state)}
 }
}
function sinWave(time){return Math.sin(time*2.3)+.44*Math.sin(time*3.8)}
