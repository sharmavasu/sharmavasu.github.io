import {assembly,operate,tolerance} from './lantern.js'
import {bench} from './bench.js'
import {ringTone} from './soundscape.js?v=69'

const labels=['Seat the glass','Fit the brass cap','Release both pins','Your lantern is ready']
const bindings=['KeyA','KeyD','ArrowLeft','ArrowRight']

export function robotics({renderer,onExit}){
 const panel=document.createElement('section')
 panel.id='robot-lab'
 panel.setAttribute('aria-label','Aachen robotics lab')
 panel.hidden=true
 panel.innerHTML=`
  <header><small></small><h2 aria-live="polite"></h2></header>
  <div class="bench-controls">
   <div class="bench-scale" aria-hidden="true"><i></i><b></b></div>
   <div class="bench-pins" aria-hidden="true"><i></i><i></i></div>
   <p></p>
   <div class="bench-actions">
    <button data-key="ArrowLeft">←</button>
    <button data-key="ArrowRight">→</button>
    <button class="bench-next"><kbd>Enter</kbd> Continue the journey</button>
    <button class="bench-exit"><kbd>Esc</kbd> Leave lab</button>
   </div>
  </div>`
 document.body.append(panel)
 const menu=document.querySelector('#scene-menu')
 const el=selector=>panel.querySelector(selector)
 const keys=new Set(),held=new Map()
 const pads=Array.from(panel.querySelectorAll('[data-key]'))
 const pins=el('.bench-pins'),scale=el('.bench-scale'),needle=el('.bench-scale b')
 const next=el('.bench-next'),exit=el('.bench-exit')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const paused=()=>panel.hidden||document.hidden||!menu.hidden
 let state,render
 function stop(){keys.clear();held.clear()}
 function close(){
  panel.hidden=true
  stop()
 }
 function open(){
  stop()
  render??=bench(renderer,reduced)
  state=assembly()
  panel.hidden=false
  changeStep()
  readouts()
 }
 function leave(){
  if(!paused())onExit(state.step===3)
 }
 exit.onclick=next.onclick=leave
 function changeStep(){
  stop()
  const i=state.step
  panel.dataset.step=i
  el('small').textContent='RWTH Aachen  ·  '+(i===3?'Assembly complete':'Robotics  /  0'+(i+1))
  el('h2').textContent=labels[i]
  scale.hidden=i>=2
  pins.hidden=i!==2
  next.hidden=i!==3
  exit.hidden=i===3
  pads.forEach((button,j)=>{
   button.hidden=i===3
   button.setAttribute('aria-label',i===2?(j?'Pull right pin':'Pull left pin'):
    'Move '+(i?'cap':'glass')+(j%2?' right':' left'))
  })
 }
 function readouts(){
  const i=state.step
  let message
  if(i<2){
   const offset=state.offset[i]*(i===0?-1:1)
   needle.style.left=(50+offset*76)+'%'
   const aligned=Math.abs(offset)<=tolerance
   scale.classList.toggle('aligned',aligned)
   message=state.stable===1?'Aligned. Lowering into place…':aligned?'Release to lock it in place.':
    'Hold '+(offset<0?'→':'←')+' to move the '+(i?'right':'left')+' arm. Release in the gold band.'
  }else if(i===2){
   pins.children[0].style.transform='scaleX('+state.release[0]+')'
   pins.children[1].style.transform='scaleX('+state.release[1]+')'
   message=Math.abs(state.release[0]-state.release[1])>.25?
    'One pin is waiting. Pull the '+(state.release[0]<state.release[1]?'left':'right')+' pin.':
    'Hold both arrows to pull the pins apart, or alternate sides.'
  }else message='Two arms, one steady light. Take it with you.'
  if(el('p').textContent!==message)el('p').textContent=message
 }
 // Allow both thumbs at once, as well as single-switch and keyboard input.
 for(const pad of pads){
  pad.onpointerdown=e=>{
   if(paused()||e.button!==0)return
   e.preventDefault()
   pad.setPointerCapture(e.pointerId)
   held.set(e.pointerId,pad.dataset.key)
  }
  pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>held.delete(e.pointerId)
  pad.oncontextmenu=e=>e.preventDefault()
 }
 window.addEventListener('blur',stop)
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('keydown',e=>{
  if(paused()||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
  const pad=panel.contains(e.target)&&e.target.closest('[data-key]')
  if(!bindings.includes(e.code)&&!['Escape','Enter'].includes(e.key)&&!(pad&&e.code==='Space'))return
  if(e.key==='Enter'&&e.target.matches('button,a')&&!pad)return
  e.preventDefault()
  e.stopImmediatePropagation()
  if(e.repeat)return
  if(e.key==='Escape'||(e.key==='Enter'&&state.step===3)){leave();return}
  keys.add(e.code)
 },true)
 function draw(dt){
  if(panel.hidden)return
  if(paused())stop()
  else{
   const active=new Set([...keys,...held.values()])
   if(active.has('Enter')||active.has('Space'))active.add(document.activeElement?.dataset.key)
   if(active.has('KeyA'))active.add('ArrowLeft')
   if(active.has('KeyD'))active.add('ArrowRight')
   const [l,r]=pads.map(pad=>{
    const down=active.has(pad.dataset.key)
    pad.classList.toggle('pressed',down)
    return +down
   })
   const previous=state.step
   if(state.step===2)operate(state,dt,-l,-r)
   else operate(state,dt,r-l,l-r)
   if(state.step!==previous){
    ringTone(state.step)
    changeStep()
   }
   readouts()
  }
  render(state)
 }
 return {open,draw,close}
}
