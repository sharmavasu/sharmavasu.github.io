import * as T from './three.module.js'
import {trail,ground} from './terrain.js?v=69'
import {audio,crossingSound,ringTone} from './soundscape.js?v=69'
import {orbit} from './orbit.js?v=66'
import {launchRun,advance,pulse,repair,aligned,target,tolerance} from './motor.js?v=66'

const {smoothstep,lerp}=T.MathUtils
const el=id=>document.getElementById(id)
const touch=matchMedia('(pointer:coarse)').matches
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const arrivalZ=-97.6
const x=trail(arrivalZ)
const beachView=new T.Vector3(x,ground(x,arrivalZ)+1.55,arrivalZ)
const perch=new T.Vector3(x-1.34,0,-101.65)
const shoreStory=[
 'Back in India, Vasu wanted to continue to program machines to move for a purpose. His first job was in advanced motor control. Very important to humans, but hey, I’m just a tiger.',
 'The job meant moving to another part of India, away from his family. You can be quite sure about the work and still wish home were a little nearer.'
]

export function lakeChapter({renderer,cam,navigation,tiger,narrator,onWalk}){
 let render
 const mask=el('immersion'),drive=el('drive'),shore=el('crossing')
 const title=el('drive-title'),tip=el('drive-tip')
 const start=new T.Vector3(),angle=new T.Quaternion(),aim=new T.Quaternion()
 const sections={choice:'water-choice',stay:'water-wait',swim:'paddle',home:'homecoming'}
 let state='off',age=0,flightTime=0,m,parked=false
 const resting=perch.clone()
 resting.hold=true
 function show(next){
  if(shore.contains(document.activeElement)||drive.contains(document.activeElement))document.activeElement.blur()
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
  m=launchRun(reduced)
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
  m=launchRun(reduced)
  engage()
 }
 function readouts(){
  const mode=m.done?'done':m.fault?'fault':'flight'
  if(drive.dataset.mode!==mode){
   drive.dataset.mode=mode
   el('instrument').hidden=el('pulse').hidden=m.done||m.fault
   el('restore-drive').hidden=!m.fault
   el('replay-drive').hidden=el('finish-drive').hidden=!m.done
   el('abort-drive').hidden=m.done
   el('drive-label').textContent=m.done?'Launch complete':m.fault?'Thermal cutoff':'Magnetic launch'
   el('flight-data').hidden=!m.done
   el('field-zone').style.width=tolerance*200+'%'
   title.textContent=m.done?'“Now bend that track into a circle.”':m.fault?'Coils overheated':''
  }
  const speed=m.speed.toFixed(2)
  if(m.done){
   el('flight-data').textContent=speed+' km/s   ·   '+m.elapsed.toFixed(1)+' s   ·   Best streak '+m.best
  }else if(!m.fault){
   const value=speed+' km/s'
   if(title.textContent!==value){
    title.textContent=value
    el('velocity').style.transform='scaleX('+Math.min(1,m.speed/target)+')'
   }
   el('field-position').style.left=m.phase*100+'%'
   drive.dataset.ready=String(aligned(m)&&!m.fired)
   drive.dataset.pulsed=String(m.fired)
   el('coil-health').textContent=m.heat>.65?'Hot':m.heat>.15?'Warm':'Cool'
   el('coil-health').classList.toggle('hot',m.heat>.65)
   el('chain').textContent=m.streak
  }
  let message
  if(m.done)message='“You kept the field ahead of your ship. In an electric motor, a rotating field pulls the rotor around instead. Vasu used that same principle to control how fast motors spin and accelerate. It’s how a robot can turn its wrist or take a step. More on that later.”'
  else if(m.fault)message='Three mistimed pulses overheated the coils. Cool them down and try again. You’re still travelling at '+speed+' km/s.'
  else if(m.remaining>0)message=m.feedback
  else if(!m.started)message='Pulse the first coil to launch. Reach '+target+' km/s.'
  else if(m.fired)message='Wait for the next coil.'
  else message='Pulse as the blue marker crosses the gold band.'
  if(tip.textContent!==message)tip.textContent=message
 }
 function fire(){
  if(state!=='game'||!el('scene-menu').hidden||!pulse(m))return
  if(m.burst>0)ringTone(Math.min(m.streak,3))
  readouts()
 }
 function fix(){repair(m);engage()}
 el('wade').onclick=el('again').onclick=swim
 el('reconsider').onclick=()=>returnToShore()
 el('stay').onclick=stay
 function cross(){clear();onWalk()}
 el('dry-route').onclick=el('to-aachen').onclick=cross
 el('retreat').onclick=el('abort-drive').onclick=()=>returnToShore()
 el('finish-drive').onclick=()=>returnToShore(true)
 el('restore-drive').onclick=fix
 el('replay-drive').onclick=reset
 const canvas=renderer.domElement
 el('pulse').onclick=fire
 canvas.addEventListener('pointerdown',e=>{
  if(e.isPrimary&&e.button===0)fire()
 })
 window.addEventListener('keydown',e=>{
  if(state==='off'||narrator.talking||!el('scene-menu').hidden||e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return
  if(e.key==='Enter'&&e.target.matches('button,a')&&e.target!==el('pulse'))return
  if(state==='game'&&e.code==='Space'&&(!e.target.matches('button,a')||e.target===el('pulse'))){
   e.preventDefault()
   if(!e.repeat)fire()
   return
  }
  if(e.repeat)return
  if(e.key==='Escape'){
   if(state==='choice')stay()
   else if(state==='home'||state==='stay')returnToShore()
   else if(['swim','game','dive','stars'].includes(state))returnToShore(m?.done&&state==='game')
  }else if(e.key==='Enter'){
   if(state==='choice')swim()
   else if(state==='home'||state==='stay')cross()
   else if(state==='game'&&m.done)returnToShore(true)
   else if(state==='game'&&m.fault)fix()
  }else if(e.key.toLowerCase()==='r'){
   if(state==='game'&&m.done)reset()
   else if(state==='home')swim()
  }
 },true)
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
  if(paused)dt=0
  flightTime+=dt
  if(state==='stars'){
   mask.style.opacity=1-smoothstep(flightTime,0,reduced?.18:1.45)
   if(flightTime>(reduced?.2:1.75)){
    show('lesson')
    narrator.tell([
     'See that blaze? It’s a quasar. Gas swirling into a supermassive black hole gets so hot that it can outshine a whole galaxy.',
     'Those blue jets stretch far beyond the black hole. Powerful magnetic fields help launch and steer them. Think we could give your ship a push of its own?',
     'I’ve lined up a few coils for you. Switch each one on just ahead of your ship and its magnetic field will pull you forward. Watch for gold.'
    ],engage)
   }
  }else if(state==='game'&&!paused){
   advance(m,dt)
   crossingSound(1,Math.min(m.speed/target,1)*1450+m.burst*440)
   if(!m.done&&!m.fault)readouts()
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
