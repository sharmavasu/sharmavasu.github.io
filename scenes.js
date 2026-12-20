const chapters=new Map([['forest','Opening scene'],['choice','Meet Bagh'],['quiz','Quiz time'],['garage','Inspired Karters'],['freiburg','Freiburg · Power kite'],['lake','The lake'],['motor','First Job'],['aachen','Aachen · Robotics'],['canada','Canada · Enter the cave']])

export function createScenes(jump){
 const nav=document.querySelector('#scene-nav')
 const toggle=nav.querySelector('#scenes'),menu=nav.querySelector('#scene-menu')
 const back=nav.querySelector('#previous')
 const initial='forest'
 let history=[],current,between=false
 function close(){
  menu.hidden=true
  toggle.setAttribute('aria-expanded','false')
 }
 function track(stage){
  // Keep transitions and door animations out of the back stack.
  between=!chapters.has(stage)
  back.hidden=!history.length&&!(between&&current)
  if(between||stage===current)return
  if(current)history.push(current)
  history=history.slice(-23)
  current=stage
  back.hidden=!history.length
  for(const item of menu.children){
   if(item.value===current)item.setAttribute('aria-current','step')
   else item.removeAttribute('aria-current')
  }
 }
 function go(stage){
  close()
  document.activeElement?.blur()
  jump(stage)
  track(stage)
 }
 function previous(){
  if(between&&current)return go(current)
  if(!history.length)return
  current=null
  go(history.pop())
 }
 for(const [value,label] of chapters){
  const item=document.createElement('button')
  item.value=value
  item.textContent=label
  item.onclick=()=>go(value)
  menu.append(item)
 }
 function open(){
  menu.hidden=false
  toggle.setAttribute('aria-expanded','true')
 }
 toggle.onclick=()=>{
  if(!menu.hidden){close();toggle.blur();return}
  open()
 }
 nav.addEventListener('focusout',e=>{
  if(e.relatedTarget&&!nav.contains(e.relatedTarget))close()
 })
 back.onclick=previous
 window.addEventListener('pointerdown',e=>{if(!nav.contains(e.target))close()},true)
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
  if(e.key==='Backspace'&&!e.target.matches('input,textarea')){
   e.preventDefault()
   e.stopImmediatePropagation()
   if(!e.repeat)previous()
  }else if((e.target===toggle||!menu.hidden)&&['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault()
   e.stopImmediatePropagation()
   open()
   const down=e.key==='ArrowDown'
   const active=menu.contains(e.target)?e.target:null
   if(down)(active?.nextElementSibling||menu.firstElementChild).focus()
   else (active?.previousElementSibling||menu.lastElementChild).focus()
  }else if(!menu.hidden){
   e.stopImmediatePropagation()
   if(e.key==='Escape'){close();toggle.focus()}
  }
 },true)
 nav.hidden=false
 return {track,initial}
}
