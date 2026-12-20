import test from 'node:test'
import assert from 'node:assert/strict'
import {narration} from '../narration.js'

function setup(t){
 const elements=new Map()
 function el(id){
  if(!elements.has(id))elements.set(id,{hidden:true,dataset:{},contains:()=>false,querySelector:el})
  return elements.get(id)
 }
 globalThis.document={getElementById:el,hidden:false}
 globalThis.matchMedia=()=>({matches:true})
 const handlers={}
 globalThis.window={addEventListener(name,fn){handlers[name]=fn}}
 const press=key=>handlers.keydown({key,target:{matches:()=>false},stopImmediatePropagation(){},preventDefault(){}})
 t.after(()=>{delete globalThis.window;delete globalThis.document;delete globalThis.matchMedia})
 return {n:narration(),el,press,line:()=>el('bagh-line').textContent}
}
test('sentences on the walk leave quiet gaps and do not replay on backtracking',t=>{
 const {n,el,line}=setup(t)
 n.walk(.1)
 n.tick(.1)
 assert.match(line(),/mountains/)
 n.walk(.09)
 n.walk(.3)
 n.tick(6)
 assert.equal(el('bagh-lines').hidden,true)
 n.tick(1.2)
 n.tick(.1)
 assert.match(line(),/curious child/)
 n.reset()
 assert.equal(el('bagh-lines').hidden,true)
})
test('a fast walker can read the whole childhood story before taking a seat',t=>{
 const {n,el,line}=setup(t)
 n.walk(.34);n.tick(.1);n.porch()
 const sequence=[]
 for(let i=0;i<12&&n.talking;i++){
  assert.ok(el('invitation').hidden)
  sequence.push(line())
  n.tick(60)
  assert.equal(line(),sequence.at(-1))
  assert.ok(el('bagh-lines').hidden)
  n.tick(.7);n.tick(.1)
 }
 assert.equal(sequence.length,3)
 assert.match(sequence[0],/mountains.*curious child/)
 assert.match(sequence[1],/river.*How do you know[?]”/)
 assert.match(sequence.at(-1),/proud/)
 assert.equal(el('invitation').hidden,false)
})
test('jumping to a scene cancels pending lines and callbacks',t=>{
 const {n,press}=setup(t)
 let count=0
 n.tell(['First','Second'],()=>count++)
 n.reset()
 press('Enter')
 assert.equal(count,0)
 n.tell(['First','Second'],()=>count++)
 press('Escape')
 press('c')
 assert.equal(count,0)
 press('Enter')
 assert.ok(n.talking)
 press('Enter')
 assert.equal(count,1)
 assert.equal(n.talking,false)
})

test('menu pauses a conversation, then the choice appears automatically',t=>{
 const {n,el,line}=setup(t)
 let done=false
 n.tell(['First','Second'],()=>done=true)
 el('scene-menu').hidden=false
 for(let i=0;i<100;i++)n.tick(.1)
 assert.equal(line(),'“First”')
 assert.equal(done,false)
 el('scene-menu').hidden=true
 for(let i=0;i<30;i++)n.tick(.1)
 assert.equal(line(),'“Second”')
 for(let i=0;i<30;i++)n.tick(.1)
 assert.ok(done)
})

test('at every walking pace the porch needs at most three Enter presses',t=>{
 const {n,press,el,line}=setup(t)
 for(const progress of [.1,.35,.5,.78,.92]){
  n.reset()
  n.walk(progress)
  n.tick(.1)
  n.porch()
  let passages=[]
  while(n.talking&&passages.length<4){
   assert.ok(el('invitation').hidden)
   passages.push(line())
   press('Enter')
  }
  assert.ok(passages.length<=3)
  assert.match(passages.join(' '),/How do you know.*quiz club/)
  assert.equal(el('invitation').hidden,false)
 }
})
