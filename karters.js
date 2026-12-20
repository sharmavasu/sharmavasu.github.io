import {quizProgress} from './quiz.js?v=63'
import {dyno} from './dyno.js?v=48'
import * as T from './three.module.js'
import {portal,gate,yaw,revealRadius,enterRadius} from './portal.js?v=63'
import {garage} from './garage.js?v=48'
import {fixture} from './fixture.js?v=48'
import {assess,spec} from './notch.js?v=48'
import {joint} from './buggy.js?v=48'
import {insideGarage,audio,testJoint,rev} from './soundscape.js?v=63'

const {clamp,lerp,smoothstep}=T.MathUtils
const {sin,cos,hypot}=Math
const V=T.Vector3
export function karters({renderer,scene,cam,navigation,jump,previewTrail,narrator,leadOut,passBy}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const el=id=>document.getElementById(id)
 const panel=el('workshop'),entry=el('portal-choices'),bay=el('bay-copy'),bench=el('inspection')
 const diameter=el('cutter'),lean=el('lean'),status=el('verdict')
 const test=el('trial'),reset=el('reset-cut'),start=el('fabricate')
 const canvas=renderer.domElement
 const from=new V(),heading=new T.Quaternion(),toward=new T.Quaternion().setFromAxisAngle(new V(0,1,0),yaw)
 const center=new V(),desired=new V(),part=new V(...joint)
 let room,jig,ring,stage='off',age=0,opened=0,azimuth=0,elevation=0,drag
 const swap=el('swap-car'),leave=el('leave-bay')
 const exitCenter=new V(2.43,1.35,-.42)
 let milestone=0
 let tuned=false,lastTime=0,exitDelay=0
 const engine=dyno({el,rev,reduced,record:()=>{tuned=true},complete(){
  formula=false
  azimuth=.72;elevation=.145
  complete()
 }})
 function complete(){
  firstView=true
  exitRing??=portal(room.scene,reduced,exitCenter,0)
  show('done')
 }
 let exitRing,formula=false,firstView=true,exitFov
 let trial=null,tilt=.42,offset=.019,installed=false
 function prepare(){
  if(!room){
   room=garage(renderer)
   ring=portal(scene,reduced)
  }
 }
 function show(next){
  if(panel.contains(document.activeElement))document.activeElement.blur()
  if(stage==='dyno')engine.finish()
  el('dyno').hidden=next!=='dyno'
  if(room){
   room.stand.visible=next==='dyno'
   room.formula.position.y=next==='dyno'?.126:0
  }
  stage=next;age=0;drag=null
  panel.dataset.screen=stage
  panel.hidden=stage==='off'||stage==='cross'||stage==='attach'
  entry.hidden=stage!=='path'
  bay.hidden=!['pair','intro','done'].includes(stage)
  bench.hidden=stage!=='bench'
  if(!bay.hidden)describe()
 }
 function describe(){
  const overview=stage==='pair',done=stage==='done'
  el('challenges').hidden=!overview
  leave.innerHTML=overview?'<kbd>Esc</kbd> Back to the portal':'<kbd>Esc</kbd> View both cars'
  start.innerHTML='<kbd>Enter</kbd> Continue the journey'
  swap.textContent=overview?'Inspect buggy':formula?'View buggy':'View Formula Student'
  const title=el('bay-title'),text=el('bay-text')
  if(overview){
   title.textContent='Inspired Karters'
   text.textContent='“Vasu and his teammates would work from dusk till dawn, checking every last part until it worked just as it should. And they call me nocturnal.”'
   return
  }
  if(done){
   title.textContent=installed&&tuned?'Both cars are ready':installed?'A perfect fit':'Engine tuned'
   text.textContent=(installed&&tuned?'The brace fits and the engine is tuned.':installed?'The brace sits flush against the roll cage.':'The engine passed its dyno run.')+' Bagh is waiting for you beyond the portal.'
   return
  }
  title.textContent=formula?'Formula Student':'All-terrain buggy'
  text.textContent=formula?'Dial in the fuel, ignition and intake on the dyno. Can you hit the power target without overheating?':
   installed?'The side brace is in place. Want another go?':'One steel brace is missing. Can you shape it to fit the roll cage?'
  start.innerHTML='<kbd>Enter</kbd> '+(formula?'Tune engine':'Profile the tube')
 }
 function overview(){
  formula=false
  azimuth=0;elevation=0
  show('pair')
 }
 function inspectCar(next){
  formula=next
  azimuth=formula?.825:.72
  elevation=formula?.206:.145
  show('intro')
  age=2.5
 }
 swap.onclick=()=>inspectCar(stage==='pair'?false:!formula)
 el('choose-brace').onclick=profile
 el('choose-dyno').onclick=tune
 el('back-car').onclick=back
 function clear(){
  ring?.hide()
  exitRing?.hide()
  insideGarage(false)
  opened=0
  milestone=0
  show('off')
 }
 function enter(direct=false){
  narrator.clear()
  prepare()
  navigation.pause()
  ring.hide()
  if(direct)audio()
  insideGarage(true)
  tuned=false
  formula=false
  exitRing?.hide()
  installed=false
  room.brace.visible=false;room.guide.visible=true
  room.shape(spec.diameter,spec.lean)
  overview()
 }
 function approach(){
  if(stage!=='path')return
  audio()
  navigation.pause()
  from.copy(cam.position);heading.copy(cam.quaternion)
  show('cross')
 }
 el('step-through').onclick=approach
 function bypass(){
  if(stage!=='path')return
  clear()
  passBy()
 }
 el('pass-by').onclick=bypass
 function refresh(){
  trial=null
  jig.shape(+diameter.value,+lean.value)
  el('size-readout').textContent=diameter.value+' mm'
  el('tilt-readout').textContent=lean.value+'°'
  status.textContent='Match the edge to the gold line within 0.5 mm. Drag to inspect.'
  test.textContent='Test fit'
  test.disabled=false
 }
 function restart(){
  diameter.value='68';lean.value='6';tilt=.42;offset=.019
  refresh()
 }
 function profile(){
  audio()
  formula=false
  exitRing?.hide()
  jig??=fixture(room.env)
  installed=false
  room.brace.visible=false;room.guide.visible=true
  show('bench')
  restart()
 }
 function fit(){
  if(test.disabled)return
  trial={...assess(+diameter.value,+lean.value),time:0}
  test.disabled=true
  status.textContent='Checking the joint…'
 }
 function inspect(dt){
  if(trial){
   const check=trial
   check.time+=dt
   const f=smoothstep(check.time,0,reduced?.02:.7)
   offset=lerp(.019,check.excess/1000,f)
   if(f===1&&!check.reported){
    check.reported=true
    testJoint(check.fits)
    if(check.fits){
     status.textContent='Flush fit. Installing the brace…'
    }else{
     const direction=+lean.value<spec.lean?'Increase':'Reduce'
     const cutter=+diameter.value<spec.diameter?'larger':'smaller'
     const hint=+lean.value!==spec.lean?direction+' the angle.':'Try a '+cutter+' cutter.'
     const issue=check.excess>check.gap?'overlap':'gap'
     status.textContent=check.error.toFixed(1)+' mm '+issue+' at the joint. '+hint
     test.disabled=false
     test.textContent='Retest'
    }
   }
   if(check.fits&&check.time>(reduced?.28:1.48)){
    room.shape(+diameter.value,+lean.value)
    room.guide.visible=false
    room.brace.visible=true
    azimuth=.32;elevation=.065
    show('attach')
   }
  }else offset=T.MathUtils.damp(offset,.019,12,dt)
  jig.render(renderer,cam.aspect,offset,tilt,innerHeight<=580?.366:.421)
 }
 diameter.oninput=lean.oninput=refresh
 reset.onclick=restart
 function tune(){
  audio()
  exitRing?.hide()
  formula=true
  azimuth=.84;elevation=.213
  show('dyno')
  engine.reset()
 }
 function primary(){
  if(stage==='done'||stage==='pair')depart()
  else if(formula)tune()
  else profile()
 }
 function depart(){
  exitDelay=0
  if(stage==='pair'){
   // Continue past both optional challenges using the same exit portal.
   exitRing??=portal(room.scene,reduced,exitCenter,0)
   firstView=true
   exitDelay=reduced?0:1.12
  }
  view(0,lastTime)
  from.copy(room.camera.position)
  heading.copy(room.camera.quaternion)
  exitFov=room.camera.fov
  show('depart')
 }
 start.onclick=primary
 test.onclick=fit
 function back(){
  if(stage==='pair')jump('portal')
  else if(stage==='bench'||stage==='dyno'||stage==='intro'||stage==='done'){
   exitRing?.hide()
   overview()
  }
 }
 el('back-bay').onclick=back
 leave.onclick=back
 const inBay=()=>['pair','intro','done','dyno','bench','attach','depart'].includes(stage)
 window.addEventListener('keydown',e=>{
  if(!inBay()&&stage!=='path'||!el('scene-menu').hidden)return
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
  if(stage==='pair'&&['1','2'].includes(e.key)){
   e.preventDefault()
   if(!e.repeat)e.key==='1'?profile():tune()
   return
  }
  if(e.key==='Escape'){
   e.preventDefault()
   if(!e.repeat)stage==='path'?bypass():back()
  }else if(e.key==='Enter'&&!e.target.matches('button,a')){
   e.preventDefault()
   if(e.repeat)return
   if(stage==='path')approach()
   else if(stage==='bench')fit()
   else if(stage==='dyno')engine.start()
   else if(!bay.hidden)primary()
  }
 },true)
 canvas.addEventListener('pointerdown',e=>{
  if(!inBay()||stage==='depart'||stage==='attach')return
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,id:e.pointerId}
 })
 canvas.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(stage==='pair'){
   azimuth=clamp(azimuth-dx*.004,-.36,.45)
   elevation=clamp(elevation+dy*.003,-.11,.27)
  }else if(stage==='bench')tilt=clamp(tilt-dx*.007,-.45,1.09)
  else{
   azimuth-=dx*.006
   if(formula)azimuth=clamp(azimuth,-1.59,1.59)
   else if(stage==='done')azimuth=clamp(azimuth,.24,1.18)
   elevation=clamp(elevation+dy*.005,-.08,.67)
  }
  drag.x=e.clientX;drag.y=e.clientY
 })
 canvas.addEventListener('lostpointercapture',()=>{drag=null})
 function view(dt,time){
  const camera=room.camera
  if(stage==='pair'){
   room.frameCars(camera,cam.aspect,azimuth,elevation)
   room.guide.material.opacity=.43+.21*sin(5*age)
   canvas.style.cursor=drag?'grabbing':'grab'
   room.draw()
   return
  }
  const attaching=stage==='attach',done=stage==='done'&&!formula
  const u=attaching?smoothstep(age,1,2.4):1
  // Keep the camera inside the building. Widen the lens on tall phones.
  const aspect=cam.aspect
  const tuning=stage==='dyno'
  const span=formula?5.08:done?6.84:3.87
  const full=Math.max(done?5.47:formula?(tuning?6.94:3.94):4.34,span/aspect)
  const angle=done?(azimuth-.72)*.48:azimuth+(attaching?.4*u:0)
  const nearCar=formula?Math.min(3.43,2.04/Math.max(.1,cos(angle))):cos(angle)<-.44?1.96/-cos(angle):5.79
  const pullBack=done?smoothstep(age,0,reduced?.01:1.16):1
  const scale=lerp(1.56/Math.min(1,aspect),lerp(Math.max(4.34,3.87/aspect),full,pullBack),u)
  const distance=Math.min(nearCar,scale)
  const vertical=formula?(tuning?.607:.104):aspect<.6?.22:.44
  center.set(0,vertical,0)
  if(formula)center.add(room.formula.position)
  if(done)center.lerp(new V(1.12,.679,0),pullBack)
  if(attaching)center.lerp(new V(.04,.91,.39),1-u)
  const orbit=done?lerp(.72,angle,pullBack):angle
  desired.set(distance*sin(orbit)*cos(elevation),distance*sin(elevation),distance*cos(orbit)*cos(elevation)).add(center)
  desired.y=Math.max(.23,desired.y)
  camera.position.copy(desired)
  camera.aspect=aspect
  camera.fov=2*Math.atan(Math.tan(Math.PI/8)*scale/distance)*180/Math.PI
  if(tuning){
   const top=innerHeight<581?.227:innerWidth<721?.313:.294
   camera.setViewOffset(innerWidth,innerHeight,0,(.5-top)*innerHeight,innerWidth,innerHeight)
  }else if(camera.view?.enabled)camera.clearViewOffset()
  camera.lookAt(center)
  room.guide.material.opacity=.49+.23*sin(5*age)
  if(attaching){
   const f=1-smoothstep(age,.1,1.06)
   room.brace.position.copy(part)
   room.brace.position.z+=.53*f
   room.brace.position.y+=.16*f
   if(u===1){
    installed=true;azimuth=angle
    complete()
   }
  }
  if(done||stage==='depart'){
   let opening=reduced?1:smoothstep(age,.24,1.63)
   if(stage==='depart'){
    if(exitDelay){
     const align=smoothstep(age,0,exitDelay)
     camera.position.copy(from).lerp(new V(1.12,1.6,5.2),align)
     camera.lookAt(1.12,.72,0)
     camera.quaternion.slerp(heading,1-align)
     camera.fov=lerp(exitFov,Math.max(46,2*Math.atan(.56/aspect)*180/Math.PI),align)
     opening=align
     if(align===1){
      from.copy(camera.position)
      heading.copy(camera.quaternion)
      exitFov=camera.fov
      exitDelay=0;age=0
     }
    }else{
     const f=smoothstep(age,0,reduced?.22:2.08)
     opening=1
     // Align laterally before reaching the plane. Cross while it still fills
     // the frame, before the near clipping plane can expose the back wall.
     camera.position.copy(from).lerp(exitCenter,smoothstep(f,0,.86))
     camera.position.z=lerp(from.z,exitCenter.z,f)
     camera.quaternion.copy(heading).slerp(new T.Quaternion(),smoothstep(f,0,.63))
     camera.fov=lerp(exitFov,cam.fov,smoothstep(f,0,.86))
     if(camera.position.z-exitCenter.z<.14){
      clear()
      leadOut('Follow me. Can you feel the wind picking up?')
      if(installed||tuned)narrator.say(installed&&tuned?'A brace that fits and an engine that sings. You’ve earned a walk in the sunshine.':
       tuned?'I heard that engine all the way out here. Quite a tune you found.':
       'That brace of yours fits beautifully. Vasu would have checked it once more, of course.')
      else narrator.say('His next adventure would take him a long way from home.')
      return
     }
    }
   }
   previewTrail(exitRing.target,time,dt,firstView)
   firstView=false
   exitRing.animate(time,opening)
  }else exitRing?.hide()
  camera.updateProjectionMatrix()
  if(done||stage==='depart')exitRing.frameExit(camera)
  canvas.style.cursor=drag?'grabbing':'grab'
  room.draw()
 }
 function tick(dt,time,behind){
  lastTime=time
  age+=dt
  if(inBay()){
   if(stage==='bench')inspect(dt)
   else{
    if(stage==='dyno')engine.tick(dt,room.drive)
    view(dt,time)
   }
   return true
  }
  canvas.style.cursor=''
  if(!behind){
   if(opened||stage!=='off')clear()
   return false
  }
  // Hide the destination until the player has followed Bagh past the bend.
  const distance=hypot(cam.position.x-gate.x,cam.position.z-gate.z)
  if(!milestone&&distance<21){
   const round=quizProgress()
   milestone=1
   if(round?.completed)narrator.say(round.score===5?'Five out of five, and you’re still curious. I like that.':
    'You remember the Grand Prix question? Vasu had a few more questions about cars.')
   else narrator.say('For a while, Vasu was quite happy figuring out how things worked.')
  }
  if(milestone===1&&distance<14){
   milestone=2
   narrator.say('Eventually, he wanted to build a car of his own.')
  }
  if(!opened&&distance>revealRadius)return false
  prepare()
  opened+=dt
  if(stage==='cross'){
   const t=smoothstep(age,0,reduced?.14:Math.min(2.65,.76+from.distanceTo(gate)/2.8))
   cam.position.copy(from).lerp(gate,t)
   cam.position.y=lerp(from.y,gate.y+.21,t)
   cam.quaternion.copy(heading).slerp(toward,smoothstep(t,0,.68))
   if(hypot(cam.position.x-gate.x,cam.position.z-gate.z)<.12){enter();view(dt,time);return true}
  }else{
   if(distance<enterRadius&&milestone===2){
    milestone=3
    navigation.pause()
    narrator.tell([
     'While studying mechanical engineering, Vasu joined the Inspired Karters. They built their own racing cars from the ground up.',
     'Four wheels, a roll cage and an engine. Seems a lot of trouble to go a little faster than a tiger.'
    ],()=>navigation.resume())
   }
   if(!narrator.talking&&distance<enterRadius&&stage!=='path')show('path')
   if(stage==='path'&&distance>=enterRadius)show('off')
   if(distance<1.65)approach()
  }
  ring.render(cam,room,time,reduced?1:smoothstep(opened,.12,1.32))
  return false
 }
 function returnToPortal(){
  prepare()
  milestone=3
  opened=1.32
  show('path')
 }
 return {tick,clear,enter,returnToPortal,
  prepare(){
   prepare()
   jig=fixture(room.env)
   room.frameCars(room.camera,cam.aspect)
   room.draw()
  },
  get inside(){return inBay()},get crossing(){return stage==='cross'}}
}
