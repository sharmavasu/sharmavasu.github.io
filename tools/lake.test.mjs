import test from 'node:test'
import assert from 'node:assert/strict'
import {ground,trail,waterGeometry} from '../terrain.js'
import {conversation} from '../bagh.js'

test('Enter advances Rise, movement and other keys leave the visitor on the ground',t=>{
 const elements=new Map()
 function querySelector(id){
  if(!elements.has(id))elements.set(id,{querySelector,contains:()=>false,dataset:{}})
  return elements.get(id)
 }
 globalThis.document={querySelector}
 let press
 globalThis.window={addEventListener(name,cb){if(name==='keydown')press=cb}}
 t.after(()=>{delete globalThis.window;delete globalThis.document})
 const story=conversation({}, {tell(){}})
 story.tick(7)
 const key=k=>press({key:k,target:{matches:()=>false},preventDefault(){},stopImmediatePropagation(){}})
 for(const k of ['W','ArrowUp',' ','c','Escape']){
  key(k)
  assert.equal(story.stage,'rise')
 }
 key('Enter')
 assert.equal(story.stage,'choice')
})
test('the path climbs to dry land, then drops into a continuous lake',()=>{
 let h=ground(trail(-78),-78)
 for(let i=781;i<=1019;i++){
  const z=-i/10,y=ground(trail(z),z)
  assert.ok(y>-.2)
  assert.ok(Math.abs(h-y)<.1)
  h=y
 }
 assert.ok(ground(trail(-100)-1.34,-101.65)>.1)
 assert.ok(ground(trail(-112),-112)<-2)
 const water=waterGeometry().attributes.position
 let found=false
 for(let i=0;i<water.count;i+=2){
  const depth=water.getY(i)
  if(depth>110&&depth<240){
   assert.ok(water.getX(i)<-52&&water.getX(i+1)>52)
   found=true
  }
 }
 assert.ok(found)
})

test('scene meters and buttons have unique IDs across chapters',async()=>{
 const {readFile}=await import('node:fs/promises')
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8')
 const names=[...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1])
 assert.equal(new Set(names).size,names.length)
})
