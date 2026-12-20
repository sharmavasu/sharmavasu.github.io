import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../three.module.js'
import {trail,shore,ground} from '../terrain.js?v=63'

test('the windy meadow leaves a clear path and fades out on mute or leaving the walk',async t=>{
 const button={setAttribute(){}}
 const sources=[]
 const param=()=>({value:0,setTargetAtTime(value){this.value=value}})
 class Node {
  connect(next){this.next=next;return next}
  start(){}
  stop(){this.stopped=true}
 }
 class Context {
  sampleRate=2000
  currentTime=0
  resume(){}
  createGain(){return Object.assign(new Node(),{gain:param()})}
  createBiquadFilter(){return Object.assign(new Node(),{frequency:param(),Q:param()})}
  createBufferSource(){const s=new Node();sources.push(s);return s}
  createBuffer(){return {getChannelData:()=>new Float32Array(2)}}
  decodeAudioData(){return {}}
 }
 const fetch=globalThis.fetch
 globalThis.fetch=async()=>new Response(new Uint8Array(1))
 globalThis.AudioContext=Context
 globalThis.document={querySelector:()=>button,addEventListener(){}}
 globalThis.matchMedia=()=>({matches:false})
 t.after(()=>{
  delete globalThis.document
  delete globalThis.AudioContext
  delete globalThis.matchMedia
  globalThis.fetch=fetch
 })
 const {meadow}=await import('../meadow.js')
 const scene=new T.Scene(),update=meadow(scene)
 const matrix=new T.Matrix4(),p=new T.Vector3()
 for(const mesh of scene.children){
  assert.ok(mesh.count>0)
  assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite))
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix)
   p.setFromMatrixPosition(matrix)
   assert.ok(Math.abs(p.x-trail(p.z))>1.16)
   assert.ok(p.x<shore(p.z)-.7)
   assert.ok(Math.abs(p.y-ground(p.x,p.z))<.08)
  }
 }
 update(0,{z:-76},true)
 assert.equal(sources.length,0,'walking should never enable audio')
 button.onclick({})
 await new Promise(resolve=>setImmediate(resolve))
 const count=sources.length
 update(0,{z:-66},true)
 assert.equal(sources.length,count)
 update(0,{z:-71},true)
 const source=sources.at(-1),gain=source.next.next.next.gain
 assert.ok(gain.value>0)
 const edge=gain.value
 update(0,{z:-78},true)
 assert.ok(gain.value>edge&&gain.value<.1)
 button.onclick({})
 update(0,{z:-78},true)
 assert.equal(gain.value,0)
 assert.ok(source.stopped)
 button.onclick({})
 update(0,{z:-78},true)
 update(0,{z:-78},false)
 assert.ok(sources.at(-1).stopped)
})
