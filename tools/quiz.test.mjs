import test from 'node:test'
import assert from 'node:assert/strict'
import {createQuiz,questions,quizProgress} from '../quiz.js'

// A minimal document for the actual shuffled buttons and desk transitions.
function setup(t){
 const elements=new Map(),storage=new Map()
 function element(){
  return {
   children:[],contains:()=>false,
   set textContent(text){this.children=text?[text]:[]},
   get textContent(){return this.children.map(child=>child.textContent??child).join('')},
   append(...parts){this.children.push(...parts)},
   replaceChildren(){this.children=[]}
  }
 }
 function el(id){
  if(!elements.has(id))elements.set(id,element())
  return elements.get(id)
 }
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)
 }})
 globalThis.document={getElementById:el,createElement:element}
 t.after(()=>{
  delete globalThis.document
  delete globalThis.localStorage
 })
 return el
}

test('arrival gives time to look around, scene jumps resume the last answer',t=>{
 const el=setup(t)
 let exits=0
 const quiz=createQuiz(()=>exits++)
 quiz.show(true,true)
 assert.ok(quiz.atDesk&&el('answers').hidden)
 quiz.key('1')
 assert.equal(quizProgress(),null)
 quiz.key('Enter')
 assert.equal(quiz.atDesk,false)
 assert.equal(el('answers').children.length,4)
 quiz.key('Enter')
 assert.equal(el('question').textContent,questions[0].text)
 quiz.key('2')
 const answer=el('feedback').textContent
 assert.ok(answer.endsWith(questions[0].why))
 el('quiz-exit').onclick()
 assert.equal(exits,1)
 quiz.show(false)
 const resume=createQuiz(()=>exits++)
 resume.show(true,true)
 assert.match(el('quiz-next').innerHTML,/Resume/)
 el('quiz-next').onclick()
 assert.equal(el('feedback').textContent,answer)
 resume.show(false)
 resume.show(true)
 assert.equal(resume.atDesk,false)
 assert.equal(el('feedback').textContent,answer)
 assert.equal(quizProgress().answered,1)
})

for(const score of [0,1,2,3,4,5]){
 test('Bagh remembers the visitor’s '+score+' out of five',t=>{
  const el=setup(t)
  let exits=0
  const quiz=createQuiz(()=>exits++)
  quiz.show(true)
  for(const [i,q] of questions.entries()){
   const buttons=el('answers').children
   assert.equal(buttons.length,4)
   assert.equal(el('feedback').textContent,'')
   buttons.find(button=>button.textContent.endsWith(q.options[i<score?0:1])).onclick()
   const feedback=el('feedback').textContent
   assert.equal(feedback.includes('Tiger stripes on a moon? Apparently, my influence extends considerably further than I thought.'),q.category==='Natural sciences')
   assert.ok(feedback.includes(q.why))
   assert.equal(el('answers').children.length,4)
   assert.ok(el('answers').children.every(button=>button.disabled))
   quiz.key('Enter')
  }
  assert.deepEqual(quizProgress(),{score,answered:5,total:5,completed:true})
  assert.equal(el('question').textContent,score+' out of 5')
  assert.match(el('feedback').textContent,score===5?/met sooner/:score>=3?/quiz club/:/both learnt/)
  quiz.key('Enter')
  assert.equal(exits,1)
  quiz.show(false)
  assert.equal(quizProgress().score,score)
  quiz.show(true,true)
  assert.match(el('quiz-next').innerHTML,/Start the quiz/)
  quiz.key('Enter')
  assert.equal(el('answers').children.length,4)
  assert.equal(quizProgress(),null)
  assert.equal(el('question').textContent,questions[0].text)
 })
}

for(const summary of [true,false]){
 test('scene shortcut starts on question one after a saved '+(summary?'score':'last answer'),t=>{
  const el=setup(t)
  const quiz=createQuiz(()=>{})
  quiz.show(true)
  for(let i=0;i<5;i++){
   quiz.key('1')
   if(i<4||summary)quiz.key('Enter')
  }
  const revisit=createQuiz(()=>{})
  assert.equal(quizProgress().completed,true)
  revisit.show(true)
  assert.equal(quizProgress(),null)
  assert.equal(el('question').textContent,questions[0].text)
  assert.equal(el('answers').children.length,4)
  assert.ok(el('quiz-next').hidden)
 })
}
