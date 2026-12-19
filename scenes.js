const chapters=new Map([['choice','Meet Bagh'],['quiz','Quiz time']])

export function createScenes(jump){
 const nav=document.querySelector('#scene-nav')
 const toggle=nav.querySelector('#scenes'),menu=nav.querySelector('#scene-menu')
 const back=nav.querySelector('#previous')
 const key='journey.scenes.2'
 let history=[],current,between=false
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(Array.isArray(saved))history=saved.filter(s=>chapters.has(s)).slice(-24)
 }catch{}
 const fullWalk=new URLSearchParams(location.search).get('start')==='forest'
 const initial=fullWalk?'forest':history.pop()||'choice'
 if(fullWalk)history=[]
 function close(){
  menu.hidden=true
  toggle.setAttribute('aria-expanded','false')
 }
 function track(stage){
  // The paths, dialogue and door animations belong to the scene that
  // led into them. Only the two playable chapters go on the back stack.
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
  try{localStorage.setItem(key,JSON.stringify([...history,current]))}catch{}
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
 toggle.onclick=()=>{
  if(!menu.hidden){close();toggle.blur();return}
  menu.hidden=false
  toggle.setAttribute('aria-expanded','true')
 }
 back.onclick=previous
 window.addEventListener('pointerdown',e=>{if(!nav.contains(e.target))close()},true)
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
  if(e.key==='Backspace'&&!e.target.matches('input,textarea')){
   e.preventDefault()
   e.stopImmediatePropagation()
   if(!e.repeat)previous()
  }else if(!menu.hidden){
   e.stopImmediatePropagation()
   if(e.key==='Escape'){close();toggle.focus()}
  }
 },true)
 nav.hidden=false
 return {track,initial}
}
