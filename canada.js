import * as T from './three.module.js'
import {snowfield} from './snowfield.js'
import {origin,trailhead,track,height,corridor,entrance,ambush,den,crossingPose,stride} from './winter-trail.js'
import {yeti} from './yeti.js'
import {lesson,generator,loads} from './den.js'
import {audio,chime,winterMusic,meadowWind,winterAmbience} from './soundscape.js?v=69'

const {smoothstep}=T.MathUtils
const {PI,sin}=Math
const el=id=>document.getElementById(id)
const touch=matchMedia('(pointer:coarse)').matches
const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches
const growlAt=3.22,chargeAt=4.24
const still=new T.Vector3()
still.hold=true
const stop=new T.Vector3(-1.82,0,origin-31)
const follow={heading:Math.PI,lead(aim){
 const d=origin-aim.z
 aim.set(track(d)-.73,0,origin-d).lerp(stop,smoothstep(d,25,31))
}}

export function canada({renderer,cam,navigation,tiger,narrator,scene,jump,leaveTown,textures}){
 const hud=el('canada'),fade=el('whiteout'),dread=el('dread')
 const panels={cave:'den-door',guard:'offer-light',welcome:'follow-yeti',lesson:'machine',recall:'demonstration',finish:'den-finish'}
 let state='off',age=0,time=0,land,animal,shadow,machine,game,tracks,lit=false,first=false
 let heard,seen,called,cue,fear=0
 let travelled,rest,echoed,furthest,room
 const cower=new T.Vector3()
 cower.hold=true
 const q0=new T.Quaternion(),q1=new T.Quaternion(),p0=new T.Vector3()
 function show(mode){
  if(hud.contains(document.activeElement))document.activeElement.blur()
  state=mode;age=0
  el('turn-back').hidden=mode!=='alone'&&mode!=='enter'&&mode!=='rush'
  hud.hidden=!panels[mode]
  for(const [key,id] of Object.entries(panels))el(id).hidden=mode!==key
 }
 function warm(){
  if(land)return
  land=snowfield(textures)
  animal=yeti(land.world)
  shadow=land.shadow(3.5,2)
  machine=generator(land.world)
  animal.root.visible=shadow.visible=false
 }
 function clear(){
  if(state==='off')return
  tiger.moveTo(scene)
  land.world.add(land.lamp,land.flakes)
  navigation.setPath(null)
  winterMusic(null)
  dread.hidden=true
  meadowWind(0)
  winterAmbience(false)
  fade.hidden=true
  show('off')
 }
 function start(town){
  audio()
  navigation.pause()
  narrator.clear()
  warm()
  tracks=lit=heard=seen=called=false
  cue=null
  fear=0
  time=0
  furthest=travelled=rest=0
  echoed=false
  land.reveal(0)
  game=lesson()
  animal.root.visible=shadow.visible=false
  fade.hidden=false
  fade.style.opacity=town?0:1
  if(town){
   town.add(land.flakes,land.lamp)
   chime(329.63)
   show('leaving')
  }else arrive()
 }
 function arrive(){
  leaveTown()
  show('snow')
  land.world.add(land.flakes,land.lamp)
  tiger.moveTo(land.world)
  tiger.place(-.75,origin-trailhead-4,Math.PI)
  cam.position.set(0,height(0,origin-trailhead)+1.55,origin-trailhead)
  cam.rotation.set(.054,0,0,'YXZ')
  first=true
 }
 function trail(){
  fade.hidden=true
  show('trail')
  navigation.setPath(corridor)
  navigation.resume(touch?'Left thumb to follow Bagh':'Hold W or ↑ to follow Bagh')
  narrator.say('Canada. Vasu came here for his master’s thesis. I came because someone said I had a winter coat.')
 }
 function face(yaw,pitch){
  q0.copy(cam.quaternion)
  q1.setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'))
  p0.copy(cam.position)
 }
 function rewind(){
  narrator.clear()
  navigation.pause()
  show('cave')
  game=lesson()
  lit=false
  called=false
  echoed=false
  navigation.setPath(corridor)
  cam.position.set(0,1.55,origin-28)
  cam.rotation.set(-.046,0,0,'YXZ')
  animal.root.visible=shadow.visible=false
 }
 function proceed(){
  switch(state){
   case 'cave':
    show('alone')
    navigation.resume(touch?'Follow the prints into the cave':'Hold W or ↑ to follow the prints into the cave')
    break
   case 'guard':show('offer');break
   case 'welcome':
    room=den-3.4-Math.max(0,1-cam.aspect)*2.25
    navigation.setPath((x,z)=>({x:T.MathUtils.clamp(x,-.72,.72),z:T.MathUtils.clamp(z,origin-room,origin-ambush)}))
    show('enter')
    navigation.resume(touch?'Walk with the yeti':'Hold W or ↑ to follow the yeti')
    break
   case 'lesson':{
    const warning=game.teach()
    if(warning){el('advice').textContent=warning;return}
    chime(294+game.index*36)
    if(game.done){
     show('recall')
    }else readout('He remembers. Now show him the next load.')
    break
   }
   case 'finish':jump('canada');break
  }
 }
 function readout(info){
  el('appliance').textContent=game.load.name
  el('lesson-step').textContent='Teach the yeti  ·  '+(game.index+1)+' / 3'
  el('dial').value=game.level
  const style=el('safe-band').style
  style.left=(game.load.min-.35)*12.5+'%'
  style.width=(game.load.max-game.load.min+.7)*12.5+'%'
  el('advice').textContent=info
 }
 function adjust(delta){
  if(state!=='lesson')return
  game.change(delta)
  readout(game.level>game.load.max?'Too much pressure. Ease back.':game.level<game.load.min?'Try a little more hydrogen.':'Steady. Show him this setting.')
 }
 function back(){
  if(state==='cave'||state==='finish')jump('aachen')
  else rewind()
 }
 hud.querySelectorAll('[data-go]').forEach(b=>b.onclick=proceed)
 hud.querySelectorAll('[data-back]').forEach(b=>b.onclick=back)
 el('turn-back').onclick=rewind
 el('decrease').onclick=e=>{adjust(-1);e.currentTarget.blur()}
 el('increase').onclick=e=>{adjust(1);e.currentTarget.blur()}
 el('dial').oninput=e=>adjust(+e.target.value-game.level)
 window.addEventListener('keydown',e=>{
  if(!el('scene-menu').hidden||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
  if(!panels[state]&&(el('turn-back').hidden||e.key!=='Escape'))return
  if(e.key==='Enter'&&e.target.matches('button,a'))return
  if(e.key==='Enter'){if(!e.repeat)proceed()}
  else if(e.key==='Escape'){if(!e.repeat)back()}
  else if(state==='lesson'&&['ArrowLeft','ArrowRight'].includes(e.key))adjust(e.key==='ArrowLeft'?-1:1)
  else return
  e.preventDefault();e.stopImmediatePropagation()
 },true)
 function walk(dt){
  const p=cam.position,d=origin-p.z,solo=state==='alone'
  const ahead=solo?2.35:3.4
  const yaw=Math.atan2(p.x-track(d+ahead),ahead)
  const inspecting=smoothstep(d,-45,-41)*(1-smoothstep(d,-38,-34))
  const pitch=solo?-.24+.23*smoothstep(d,56,61):seen?-.21+.19*smoothstep(d,16,27):-.04-.22*inspecting
  const x=p.x,z=p.z
  navigation.move(dt,solo?null:tiger.position,{yaw,pitch,speed:solo?1.82:2.62-.44*fear})
  if(solo&&d>entrance){
   const distance=Math.hypot(p.x-x,p.z-z)
   travelled+=distance
   rest=distance<.001?rest+dt:0
   if(travelled>.92){cue='step';travelled%=.92}
   if(!echoed&&d>44&&(rest>.58||d>52)){
    cue='behind'
    echoed=true
   }
  }
  if(!tracks&&d>-41){
   tracks=true
   narrator.say('Those prints are fresh. Look how far apart they are.')
  }
  if(!heard&&d>-27){
   heard=true
   cue='crack'
   narrator.say('Stop. Something’s moving with us.')
  }
  if(!seen&&d>-17){
   seen=true
   cue='distant'
   show('stalk')
   face(Math.atan2(p.x-track(-10),-10-d),-.035)
   narrator.clear()
   return still
  }
  if(!solo&&d>27.4){
   navigation.pause()
   face(.051,-.046)
   cue='distant'
   show('halt')
  }
  if(solo&&d>=ambush-.02){
   navigation.pause()
   face(0,.105)
   show('rush')
   cue=null
  }
  return solo?cower:d>24?stop:follow
 }
 function animate(dt){
  const step=(duration)=>smoothstep(age,0,quiet?.16:duration)
  if(state==='leaving'){
   fade.style.opacity=smoothstep(age,.38,quiet?.6:1.98)
   if(age>=(quiet?.6:1.98))arrive()
   return still
  }else if(state==='snow'){
   fade.style.opacity=1-step(1.49)
   if(step(1.49)===1)trail()
   return follow
  }else if(state==='trail'||state==='alone')return walk(dt)
  else if(state==='stalk'){
   cam.quaternion.copy(q0).slerp(q1,step(.62))
   if(!quiet)cam.rotation.x-=.25*smoothstep(age,2.56,3.85)
   if(age>4.12){
    show('trail')
    navigation.resume(touch?'Follow Bagh':'Hold W or ↑ to follow Bagh')
    narrator.say('See where he turned? Follow those prints. Quietly.')
    return follow
   }
   return cower
  }else if(state==='halt'){
   cam.quaternion.copy(q0).slerp(q1,step(1.2))
   if(age>=2.31){
    show('warning')
    narrator.tell(['I smell danger.'],()=>show('cave'))
   }
   return age<.47?stop:cower
  }else if(state==='rush'){
   cam.quaternion.copy(q0).slerp(q1,step(.72))
   if(age>=growlAt&&!called){called=true;cue='charge'}
   if(!quiet){
    const impact=age-chargeAt
    const shock=smoothstep(impact,.5,.84)*(1-smoothstep(impact,.89,1.93))
    cam.position.z=p0.z+shock*.49
    cam.position.y=p0.y-shock*.2
    cam.rotation.z+=shock*(.066+.025*sin(age*37))
    cam.rotation.x+=shock*(.094+.024*sin(age*31))
   }
   cam.rotation.x+=.065*smoothstep(age,3,5)
   if(age>chargeAt+2.72)show('guard')
  }else if(state==='offer'){
   cam.rotation.x=.17-.29*smoothstep(age,0,1.32)+.12*smoothstep(age,1.52,2.86)
   if(age>3.2)show('welcome')
  }else if(state==='enter'){
   navigation.move(dt,null,{yaw:Math.atan2(cam.position.x,2),speed:2.18,pitch:-.04})
   if(origin-cam.position.z>=room-.02){
    navigation.pause()
    face(0,-.065)
    show('explain')
    narrator.tell(['His generator keeps cutting out. He wants to burn less diesel, but every time he adds hydrogen, he guesses.',
     'For his master’s thesis, Vasu studied how a controller could learn to run a hydrogen dual-fuel engine without crossing its safety limits. Let’s give our friend a lesson.'],()=>{
     show('lesson')
     readout('Move the slider into the gold band. Use ← and → or drag.')
    })
   }
  }else if(state==='explain'){
   cam.quaternion.copy(q0).slerp(q1,step(.76))
   cam.position.x=p0.x*(1-step(.76))
  }else if(state==='recall'){
   if(age>6.2){
    lit=true
    show('friend')
    chime(440)
    narrator.tell(['He got all three right. And look, he’s waving you over to the warmest spot in the cave.','If anyone asks, I was guarding the entrance.'],()=>show('finish'))
   }
  }
  return cower
 }
 function tick(dt,elapsed,draw,city){
  if(!el('scene-menu').hidden||document.hidden)dt=0
  time+=dt;age+=dt
  const mark=dt?animate(dt):still
  const t=quiet?0:time,d=origin-cam.position.z
  const departing=state==='leaving'
  const trust=['offer','welcome','enter','explain','lesson','recall','friend','finish'].includes(state)
  const place=state==='offer'?smoothstep(age,0,1.3):state==='welcome'?1:state==='enter'?1-smoothstep(age,0,.72):0
  const silent=state==='rush'&&age<growlAt
  const threat=trust?0:state==='rush'||state==='guard'?1:smoothstep(d,-37,28)*.86
  fear=T.MathUtils.damp(fear,threat,trust?1.1:3,dt)
  dread.hidden=departing
  dread.style.opacity=silent?1:fear*.87
  land.weather(cam,t,departing?smoothstep(age,0,1.7):0,place,tiger,fear,silent)
  if(departing){city.render(draw);return}
  land.dark.material.opacity=trust?(state==='offer'?1-smoothstep(age,1.2,3):0):1
  winterAmbience(true)
  winterMusic(fear,silent||!dt,trust,cue)
  cue=null
  meadowWind(d>entrance+5?0:(.92+.09*sin(time*1.2))*(1-smoothstep(d,entrance-4,entrance+5)))
  const startled=state==='stalk'||state==='halt'
  cower.flinch=startled?1-smoothstep(age,.21,.92):0
  cower.retreat=startled&&age>.48&&age<1.29?1.22:0
  cower.fear=startled?1:fear
  follow.fear=fear
  const passing=state==='stalk'&&age>.43&&age<3.82
  const distance=Math.max(0,age-.43)*8.4
  if(state==='stalk')land.reveal(distance)
  else if(seen){
   furthest=Math.max(furthest,d+20)
   land.reveal(furthest+16)
  }
  const emerging=state==='rush'&&age>1.18
  animal.root.visible=shadow.visible=passing||emerging||state==='guard'||trust
  if(animal.root.visible){
   const run=state==='rush'?smoothstep(age,chargeAt,chargeAt+.86):1
   const creep=state==='rush'?smoothstep(age,1.18,growlAt):1
   const calm=state==='offer'?smoothstep(age,.68,2.6):+trust
   const inside=state==='enter'?smoothstep(d,ambush,room):+(trust&&state!=='offer'&&state!=='welcome')
   const side=state==='offer'?smoothstep(age,1.69,3.16):+trust
   const pace=run*PI*5+side*PI*2+inside*PI*5
   const moving=4*(run*(1-run)+side*(1-side)+inside*(1-inside))
   const a=animal.root
   const impact=age-chargeAt
   const surge=state==='rush'?smoothstep(impact,.46,.86)*(1-smoothstep(impact,.93,1.84)):0
   a.position.set(-1.55*side+.58*inside,0,origin-ambush-8.8+2.6*creep+2.96*run-1.4*side-(den-ambush-4.5)*inside+surge*1.12)
   a.rotation.y=.46*side+sin(inside*PI)*2.58
   if(passing){
    const {x,z,yaw}=crossingPose(distance)
    a.position.set(x,height(x,z),z)
    a.rotation.y=yaw
   }
   shadow.position.set(a.position.x,a.position.y+.028,a.position.z)
   const shield=state==='rush'?smoothstep(impact,1.38,2.58):1-calm
   const snarl=state==='rush'?smoothstep(age,growlAt,growlAt+.21)*(1-smoothstep(impact,.8,1.85)):0
   animal.pose(t,passing?1:moving+.41*sin(PI*creep),passing?0:shield,calm,passing?distance/stride*PI:pace+2*PI*creep,lit,surge,snarl)
  }
  let power=+lit
  if(state==='recall'){
   const i=[2,0,1][Math.min(2,Math.floor(age/2.05))]
   const saved=game.recall(i)
   el('recalled').textContent=loads[i].name+'  ·  '+saved+' / 8'
   el('remembered').style.width=(saved*12.5)+'%'
   power=saved/8
  }
  machine(t,game.index,power,trust&&land.dark.material.opacity<.5)
  tiger.update(elapsed,1,1,dt,mark)
  renderer.shadowMap.needsUpdate=first
  first=false
  draw(0,false,null,land.world,land.moon,land.direction)
 }
 return {warm,start,tick,clear,height,get active(){return state!=='off'}}
}
