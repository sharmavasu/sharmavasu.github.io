// Store the correct choice first and shuffle the display order once per round.
export const questions=[
 {
  category:'F1',
  text:'Keke Rosberg took his only win of the 1982 season at Dijon-Prenois in France. Under which Grand Prix title did the race appear on the calendar?',
  options:['Swiss Grand Prix','French Grand Prix','European Grand Prix','Luxembourg Grand Prix'],
  why:'The Swiss Grand Prix took place on French soil. Rosberg’s Williams beat Alain Prost’s Renault by 4.44 seconds.',
  source:'https://www.formula1.com/en/results/1982/races/450/switzerland/race-result'
 },
 {
  category:'Geography',
  text:'Known as Bathurst until 1973, which West African capital occupies an island at the mouth of a river that gives the country its name?',
  options:['Banjul','Conakry','Bissau','Freetown'],
  why:'Banjul sits on St Mary’s Island at the mouth of the Gambia River. The city was renamed in April 1973.',
  source:'https://gambia.actionaid.org/sites/gambia/files/publications/Historical%20Dictionary%20of%20the%20Gambia.pdf#page=76'
 },
 {
  category:'History',
  text:'Which treaty settled Spanish and Portuguese claims to the Spice Islands in 1529 by drawing a line on the opposite side of the world from the one agreed at Tordesillas?',
  options:['Treaty of Zaragoza','Treaty of Alcáçovas','Treaty of Madrid','Treaty of Utrecht'],
  why:'Portugal paid Spain 350,000 ducats for the Moluccas. The new boundary ran roughly 17 degrees east of the islands.',
  source:'https://static-prod.lib.princeton.edu/visual_materials/maps/websites/pacific/spice-islands/demarcation-lines.html'
 },
 {
  category:'Natural sciences',
  text:'Cassini traced material in Saturn’s E ring to jets erupting from fractures nicknamed “tiger stripes”. Near the south pole of which moon are they found?',
  options:['Enceladus','Tethys','Mimas','Dione'],
  why:'The jets carry ice and water vapour from a saltwater ocean beneath the moon’s frozen crust. Some of that ice escapes into the ring.',
  source:'https://science.nasa.gov/mission/cassini/science/enceladus/'
 },
 {
  category:'Art and culture',
  text:'Jean Cocteau devised the scenario for the 1917 ballet Parade, Erik Satie wrote the music and Léonide Massine choreographed it. Who designed the sets and costumes?',
  options:['Pablo Picasso','Henri Matisse','Marc Chagall','Léon Bakst'],
  why:'Picasso designed the stage curtain as well as the scenery and costumes for the Paris production.',
  source:'https://cep.museepicassoparis.fr/en/node/174337'
 }
]
const total=questions.length
function newRound(){
 const order=questions.map(q=>{
  const ids=q.options.map((_,i)=>i)
  for(let i=ids.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   const swap=ids[i]
   ids[i]=ids[j]
   ids[j]=swap
  }
  return ids
 })
 return {index:0,picks:[],order}
}
function loadRound(key){
 try{
  const r=JSON.parse(localStorage.getItem(key))
  if(r&&Number.isInteger(r.index)&&r.index>=0&&r.index<=total&&
    Array.isArray(r.order)&&r.order.length===total&&
    r.order.every(row=>Array.isArray(row)&&[...row].sort().every((n,i)=>n===i)&&row.length===4)&&
    Array.isArray(r.picks)&&r.picks.length>=r.index&&r.picks.length<=Math.min(r.index+1,total)&&
    r.picks.every(id=>Number.isInteger(id)&&id>=0&&id<4))return r
 }catch{}
 return newRound()
}

export function createQuiz(exit){
 const el=id=>document.getElementById(id)
 const panel=el('quiz'),answers=el('answers'),note=el('feedback'),next=el('quiz-next')
 const source=el('reference'),key='journey.world-quiz.1'
 let run=loadRound(key)
 function save(){
  try{localStorage.setItem(key,JSON.stringify(run))}catch{}
 }
 function choose(slot){
  if(run.index===total||run.picks.length!==run.index)return
  run.picks.push(run.order[run.index][slot])
  save()
  draw()
 }
 function draw(){
  const {index,picks}=run
  const picked=picks[index],answered=picked!==undefined,done=index===total
  const score=picks.filter(id=>id===0).length
  answers.replaceChildren()
  panel.scrollTop=0
  answers.hidden=done
  source.hidden=!answered
  next.hidden=!done&&!answered
  if(done){
   el('round').textContent='Final score'
   el('question').textContent=score+' out of '+total
   const missed=questions.filter((_,i)=>picks[i]!==0).map(q=>q.category)
   note.textContent=missed.length?'Missed categories · '+missed.join(' · '):'A clean sweep. All five categories, first try.'
   next.textContent='Play again'
   return
  }
  const q=questions[index]
  el('round').textContent=(index+1)+' / '+total+'   ·   '+q.category+'   ·   '+score+' correct'
  el('question').textContent=q.text
  run.order[index].forEach((id,i)=>{
   const button=document.createElement('button'),number=document.createElement('kbd')
   number.textContent=i+1
   button.append(number,' '+q.options[id])
   button.onclick=()=>choose(i)
   if(answered){
    button.disabled=true
    if(id===0)button.className='correct'
    else if(id===picked)button.className='incorrect'
   }
   answers.append(button)
  })
  note.textContent=answered?(picked===0?'Correct. ':'The answer was '+q.options[0]+'. ')+q.why:''
  if(answered)source.href=q.source
  next.textContent=index+1===total?'See score →':'Next question →'
 }
 function advance(){
  if(run.index===total)run=newRound()
  else if(run.picks.length>run.index)run.index++
  else return
  save()
  draw()
 }
 next.onclick=advance
 el('quiz-exit').onclick=exit
 return {
  show(visible){panel.hidden=!visible;if(visible)draw()},
  key(value){
   if(value==='Enter')advance()
   if(/^[1234]$/.test(value))choose(Number(value)-1)
  }
 }
}
