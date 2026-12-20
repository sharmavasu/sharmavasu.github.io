// Only a fresh press advances the conversation. The key that brought
// the player into the clearing may still be down when the prompt appears.
export function conversation(view,narrator){
 const panel=document.querySelector('#story')
 const copy=panel.querySelector('#copy-email'),email=panel.querySelector('#email')
 const label=copy.querySelector('span')
 let timer
 copy.onclick=async e=>{
  if(e.detail)copy.blur()
  copy.blur()
  let copied=false
  try{
   await navigator.clipboard.writeText(email.textContent)
   copied=true
  }catch{
   const selection=window.getSelection()
   selection.selectAllChildren(email)
   try{copied=document.execCommand('copy')}catch{}
   if(copied)selection.removeAllRanges()
  }
  label.textContent=copied?'Copied':'Select & copy'
  copy.setAttribute('aria-label',copied?'Email copied':'Email selected for manual copying')
  clearTimeout(timer)
  timer=setTimeout(()=>{
   label.textContent='Copy'
   copy.setAttribute('aria-label','Copy email address')
  },2200)
 }
 const prompt=panel.querySelector('#prompt')
 const introduction=panel.querySelector('#introduction')
 const contact=panel.querySelector('#contact')
 let stage='approach',elapsed=0,metAt=Infinity,leftAt=Infinity
 function show(next,restoring=false){
  const returning=stage==='contact'&&next==='choice'
  if(panel.contains(document.activeElement))document.activeElement.blur()
  stage=next
  panel.dataset.stage=next
  prompt.hidden=next!=='rise'
  introduction.hidden=next!=='choice'
  contact.hidden=next!=='contact'
  if(next==='choice'&&!returning){
   metAt=elapsed
   introduction.hidden=true
   narrator.tell([
    'Forgive me. I do enjoy making an entrance.',
    'My name is Bagh. I’ve been expecting you.',
    'I imagine you’re here to learn a little about Vasu.',
    'If you’re in a hurry, I do know a shortcut.'
   ],()=>{introduction.hidden=false})
  }
  if(next==='leaving'){
   leftAt=elapsed
   if(!restoring)narrator.say('Follow me. We’ll take the path by the river.')
  }
 }
 function next(){
  if(stage==='rise')show('choice')
  else if(stage==='choice'||stage==='contact')show('leaving')
 }
 view.addEventListener('click',()=>{if(stage==='rise')next()})
 prompt.onclick=next
 panel.querySelector('#details').onclick=()=>show('contact')
 panel.querySelector('#explore').onclick=next
 panel.querySelector('#resume').onclick=next
 panel.querySelector('#close-contact').onclick=()=>show('choice')
 window.addEventListener('keydown',e=>{
  if(narrator.talking||stage==='approach'||stage==='leaving')return
  if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||['Tab','Control','Alt','Meta','Shift','CapsLock'].includes(e.key))return
  if(stage==='contact'&&!['Enter','Escape'].includes(e.key))return
  if(stage==='choice'&&!['Enter','c','C'].includes(e.key))return
  if(e.target.matches('button,a')&&['Enter',' '].includes(e.key)){
   if(e.repeat)e.preventDefault()
   return
  }
  e.preventDefault()
  e.stopImmediatePropagation()
  if(e.repeat)return
  if(stage==='choice'&&e.key.toLowerCase()==='c')show('contact')
  else if(stage==='contact'&&e.key==='Escape')show('choice')
  else next()
 },true)
 function tick(t){
  elapsed=t
  if(stage==='approach'&&t>=6.25){
   document.activeElement?.blur()
   show('rise')
  }
  return {intro:Math.max(0,t-metAt),leaving:Math.max(0,t-leftAt)}
 }
 function restore(next,t){
  elapsed=t
  metAt=leftAt=Infinity
  show(next,true)
  if(['choice','contact','leaving'].includes(next))metAt=t-3
  if(next==='leaving')leftAt=t-2
 }
 return {tick,restore,get stage(){return stage}}
}
