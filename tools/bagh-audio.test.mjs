import test from 'node:test'
import assert from 'node:assert/strict'

test('Bagh chuffs only occasionally, within earshot and with audio enabled',async t=>{
 const calls=[],button={setAttribute(){}}
 const param=()=>({setValueAtTime(){},setTargetAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
 function node(){
  return {gain:param(),pan:param(),frequency:param(),playbackRate:param(),connect(next){return next},
   start(when,offset){if(offset>0)calls.push({when,offset})},stop(){},disconnect(){}}
 }
 class Context {
  currentTime=1
  state='running'
  createGain=node
  createBufferSource=node
  createStereoPanner=node
  createBiquadFilter=node
  decodeAudioData(){return {}}
  resume(){}
 }
 const original=globalThis.fetch
 globalThis.document={hidden:false,querySelector:()=>button,addEventListener(){}}
 globalThis.AudioContext=Context
 globalThis.fetch=async()=>({ok:true,arrayBuffer:()=>new ArrayBuffer(2)})
 t.after(()=>{globalThis.fetch=original;delete globalThis.document;delete globalThis.AudioContext})
 const {audio,preloadAudio,nearbyBagh}=await import('../soundscape.js')
 await preloadAudio()
 audio()
 await new Promise(resolve=>setImmediate(resolve))
 nearbyBagh(45,10,0)
 nearbyBagh(7,4,0)
 assert.equal(calls.length,0)
 nearbyBagh(1,4,.3)
 assert.ok(calls.length===1||calls.length===2)
 const first=calls.length
 nearbyBagh(19,4,.3)
 assert.equal(calls.length,first)
 button.onclick({})
 nearbyBagh(50,4,.3)
 assert.equal(calls.length,first)
 button.onclick({})
 document.hidden=true
 nearbyBagh(50,4,.3)
 assert.equal(calls.length,first)
 document.hidden=false
 nearbyBagh(20,4,.3)
 assert.ok(calls.length>first)
})
