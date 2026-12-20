import * as T from './three.module.js'
import {fly,gates,newFlight,point} from './flight.js?v=49'
import {flightView} from './parafoil.js?v=66'
import {audio} from './soundscape.js?v=66'
import {ground,trail} from './terrain.js?v=66'

const {sin,cos,atan2,hypot,PI,min,max}=Math
const el=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const touch=matchMedia('(pointer:coarse)').matches
const turnZ=-78.5

// Approach the bend on foot or use the scene menu to meet Bagh here.
export function freiburg({renderer,backdrop,cam,navigation,tiger,narrator,leadOut}){
 const panel=el('freiburg'),flight=el('flight'),input=navigation.input
 const initial=new T.Quaternion(),aim=new T.Vector3(),mark=new T.Vector3()
 const held=new Set()
 const turn=new T.Vector3()
 let render
 let stage='off',age=0,run,box,drag,parked=false
 const airborne=()=>stage==='briefing'||stage==='fly'||stage==='result'
 const active=()=>stage!=='off'&&stage!=='past'
 function release(){held.clear();drag=null}
 function show(next){
  if(panel.contains(document.activeElement))document.activeElement.blur()
  stage=next
  release()
  panel.hidden=!active()
  el('wind-story').hidden=next!=='story'
  el('course').toggleAttribute('hidden',!airborne()||next==='briefing')
  el('wind-gate').style.display=next==='result'?'none':''
  flight.hidden=next!=='fly'
  el('wind-result').hidden=next!=='result'
 }
 function meet(shortcut=false){
  navigation.pause()
  if(shortcut){
   cam.position.set(trail(turnZ),ground(trail(turnZ),turnZ)+1.55,turnZ)
   tiger.place(trail(turnZ-3.7)-.5,turnZ-3.7,-.4)
  }
  initial.copy(cam.quaternion)
  age=shortcut?3:0
  parked=shortcut
  mark.copy(tiger.position)
  mark.hold=true
  show('turn')
 }
 function story(){
  show('remember')
  narrator.tell([
   'Listen. Hear the wind in the grass?',
   'A question about that wind took Vasu to Freiburg for his bachelor’s thesis. It was his very first trip to Germany.',
   'He chose airborne wind energy because it felt like a glimpse of the future. A sustainable way to make electricity, and a wonderfully difficult problem to solve. How could he resist?'
  ],()=>show('story'))
 }
 function teach(){
  audio()
  run=newFlight()
  show('briefing')
  layout()
  narrator.tell([
   'See the line running down from the kite? Fly across the wind and the kite pulls hard on that line. As the line unwinds, it spins the drum down here. The drum drives a generator.',
   'Try tracing a figure eight. Keep an eye on the power as you turn.'
  ],()=>show('fly'))
 }
 function begin(){
  audio()
  run=newFlight()
  show('fly')
  layout()
 }
 function leave(){
  const completed=stage==='result'
  show('past')
  navigation.setCrossing('approach')
  cam.rotation.set(-.09,0,0,'YXZ')
  leadOut('Follow me. It’s quieter under the trees.')
  if(completed)narrator.say('That was Vasu’s first visit to Germany. It wouldn’t be his last.')
 }
 function back(){stage==='story'||stage==='turn'?leave():show('story')}
 el('land').onclick=el('wind-back').onclick=el('skip-flight').onclick=back
 el('launch').onclick=teach
 el('fly-again').onclick=begin
 el('rejoin').onclick=leave
 el('controls-hint').textContent=touch?'Tap or drag to steer':'Drag or use the arrow keys'
 const steerKeys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD']
 window.addEventListener('keydown',e=>{
  if(narrator.talking||!active()||!el('scene-menu').hidden||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
  if(stage==='fly'&&steerKeys.includes(e.code)){
   e.preventDefault()
   held.add(e.code)
   drag=null
   return
  }
  if(e.key==='Enter'&&e.target.matches('button,a'))return
  if(!['Escape','Enter','r','R'].includes(e.key))return
  e.preventDefault()
  if(e.repeat)return
  if(e.key==='Escape')back()
  else if(stage==='result')e.key==='Enter'?leave():begin()
  else if(stage==='story'&&e.key==='Enter')teach()
 },true)
 window.addEventListener('keyup',e=>held.delete(e.code))
 window.addEventListener('blur',release)
 function steer(e){
  if(drag?.id!==e.pointerId)return
  drag.x=(e.clientX-box.cx)/box.scale
  drag.y=(box.cy-e.clientY)/box.scale
 }
 flight.onpointerdown=e=>{
  if(e.target.closest('button')||!e.isPrimary)return
  flight.setPointerCapture(e.pointerId)
  held.clear()
  drag={id:e.pointerId}
  steer(e)
 }
 flight.onpointermove=steer
 // A tap sets a destination too. Stop tracking once the pointer lifts.
 flight.onpointerup=e=>{if(drag?.id===e.pointerId)drag.id=null}
 flight.onpointercancel=release
 function controls(){
  if(!held.size)return drag
  const key=(a,b)=>Number(held.has(a)||held.has(b))
  return {keys:true,x:key('ArrowRight','KeyD')-key('ArrowLeft','KeyA'),
   y:key('ArrowUp','KeyW')-key('ArrowDown','KeyS')}
 }

 // Keep input, 3D rig and the SVG course in the same CSS pixel space.
 function layout(){
  const width=innerWidth,height=innerHeight,cx=width/2
  const top=height<=540?56:width<=760?148:height*.142
  const bottom=height*(width<540?.71:.696)
  const scale=min(width*.385,max(75,(bottom-top)/1.29))
  const cy=(top+bottom)/2
  const lengths=[0]
  let path='',prev
  for(let i=0;i<=288;i++){
   const p=point(i*PI/144)
   const x=cx+p.x*scale,y=cy-p.y*scale
   path+=(i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)
   if(i)lengths.push(lengths[i-1]+hypot(p.x-prev.x,p.y-prev.y))
   prev=p
  }
  el('guide').setAttribute('d',path)
  el('flown').setAttribute('d',path)
  box={width,height,cx,cy,scale,fractions:gates.map((_,i)=>lengths[i*12]/lengths[288])}
 }
 function drawFlight(dt,time){
  if(box.width!==innerWidth||box.height!==innerHeight)layout()
  if(stage==='fly'){
   fly(run,dt,controls())
   const {cx,cy,scale}=box
   const {x,y,next,kw,wh,done}=run
   if(done){
    el('harvest').textContent=wh.toFixed(2)+' Wh generated'
    const minutes=Math.round(wh*60/5)
    el('high-point').textContent='“You reached '+run.peak.toFixed(1)+' kW. That flight could light a 5-watt lamp for about '+minutes+' minutes.”'
    show('result')
   }else{
    const g=gates[next],angle=atan2(y-g.y,g.x-x)*180/PI
    el('wind-gate').setAttribute('transform','translate('+(cx+g.x*scale)+' '+(cy-g.y*scale)+') rotate('+angle+')')
    el('gate-count').textContent=(next-1)+' / 24 rings'
    el('steer').textContent=next===1?'Fly through the gold rings':next===12?'Cross the centre':next===13?'Now the left loop':next===24?'Close the figure eight':'Follow the gold ring'
    el('kite-kw').textContent=kw.toFixed(1)
    el('energy').textContent=wh.toFixed(2)+' Wh generated'
    el('wind-meter').style.transform='scaleX('+min(1,kw/5)+')'
   }
  }
  const {cx,cy,scale}=box
  if(stage==='result'){
   const settle=reduced?0:Math.exp(-dt*5)
   run.x*=settle;run.y*=settle;run.bank*=settle;run.vx*=settle;run.vy*=settle
  }
  const gap=el('wing-shadow')
  gap.setAttribute('transform','translate('+(cx+run.x*scale)+' '+(cy-run.y*scale)+')')
  gap.setAttribute('rx',max(23,scale*.17))
  gap.setAttribute('ry',max(13,scale*.091))
  el('flown').style.strokeDashoffset=1-box.fractions[run.next-1]
  render??=flightView(renderer,backdrop)
  render(run,time,box,reduced)
 }

 function stop(dt){
  age+=dt
  const pos=tiger.position
  // Give Bagh a short walking arc, then let his neck finish the look back.
  if(!parked){
   const yaw=tiger.heading
   const angle=atan2(cam.position.x-pos.x,cam.position.z-pos.z)-yaw
   const delta=atan2(sin(angle),cos(angle))
   if(Math.abs(delta)<.94||age>2.35)parked=true
   else turn.set(pos.x+1.88*sin(yaw+Math.sign(delta)*1.15),0,pos.z+1.88*cos(yaw+Math.sign(delta)*1.15))
  }
  aim.set(pos.x,pos.y-.52,pos.z)
  cam.lookAt(aim)
  if(!reduced)cam.quaternion.slerp(initial,1-T.MathUtils.smoothstep(age,0,1.35))
  if(stage==='turn'&&parked&&age>1.26)story()
  return parked?mark:turn
 }
 return {
  meet,drawFlight,active,airborne,get past(){return stage==='past'},
  clear(){show('off')},
  guide(dt,guide){
   if(stage==='off'&&input.z<=turnZ&&Math.abs(input.x-trail(input.z))<5.5)meet()
   return active()?stop(dt):guide
  }
 }
}
