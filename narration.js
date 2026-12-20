// Bagh talks at landmarks. On the trail, leave a little silence between
// memories. Conversations play through to a single decision at the end.
const childhood=[
 [.07,'Beautiful, isn’t it? Vasu grew up in these mountains.'],
 [.26,'He was an extraordinarily curious child. Always asking questions.'],
 [.48,'Take this river. Where does it start? How far does it go?'],
 [.67,'And just when you thought you’d answered him…'],
 [.84,'How do you know?']
]
export function narration(){
 const el=id=>document.getElementById(id)
 const panel=el('bagh-lines'),text=el('bagh-line')
 let lines=[],remaining=0,gap=0,dialogue=null,milestone=0,invited=false
 function clear(){
  if(panel.contains(document.activeElement))document.activeElement.blur()
  panel.hidden=true
  lines=[]
  remaining=gap=0
  dialogue=null
 }
 function display(line){
  panel.hidden=false
  panel.dataset.mode=dialogue?'conversation':'trail'
  remaining=1.45+line.split(/\s+/).length*.31
  text.textContent='“'+line+'”'
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   text.getAnimations().forEach(a=>a.cancel())
   text.animate([{opacity:0},{opacity:1}],{duration:440})
  }
 }
 function say(line){
  if(!dialogue)lines.push(line)
 }
 function advance(){
  if(lines.length){
   gap=0
   display(lines.shift())
  }else{
   const finish=dialogue
   clear()
   finish?.()
  }
 }
 function tick(dt){
  if(document.hidden||!el('scene-menu').hidden)return
  if(remaining>0){
   remaining-=dt
   if(remaining<=0){
    panel.hidden=true
    gap=dialogue?.65:1.15
   }
  }else if(gap>0)gap-=dt
  else if(dialogue||lines.length)advance()
 }
 function tell(script,finish){
  clear()
  dialogue=finish
  lines=script.slice()
  advance()
 }
 // A reader can advance one passage, but only the actual decision
 // accepts shortcuts such as C for contact or Esc to go back.
 window.addEventListener('keydown',e=>{
  if(!dialogue||!el('scene-menu').hidden||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
  if(e.target.matches('button,a'))return
  e.stopImmediatePropagation()
  if(e.key!=='Enter')return
  e.preventDefault()
  if(!e.repeat)advance()
 },true)
 window.addEventListener('click',e=>{
  if(dialogue&&el('scene-menu').hidden&&e.target.matches('canvas,#freiburg'))advance()
 },true)
 function walk(progress){
  while(milestone<childhood.length&&progress>=childhood[milestone][0]){
   say(childhood[milestone++][1])
  }
 }
 function porch(){
  if(invited)return
  invited=true
  const prompt=el('invitation')
  prompt.hidden=true
  // A runner may reach the porch with part of the story still to tell.
  walk(1)
  const pending=remaining>.9?[text.textContent.slice(1,-1),...lines]:lines
  // Catch up on the walk in at most two passages. Keep the question
  // with its setup when the visitor reaches the hut at a run.
  const catchUp=[pending.slice(0,-3),pending.slice(-3)]
   .filter(group=>group.length).map(group=>group.join(' '))
  tell([...catchUp,
   'That curiosity found a home in competitive quizzing. Vasu won quite a few competitions. He even founded the quiz club at his school. He was rather proud of that.'
  ],()=>{prompt.hidden=false})
 }
 return {tick,tell,say,walk,porch,clear,
  reset(){clear();invited=false;milestone=0},
  get talking(){return !!dialogue}
 }
}
