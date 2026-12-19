import {loadAsset} from './assets.js'

const button=document.querySelector('#sound')
let context,master,roar,enabled=false
const audioLoader={async loadAsync(url){
 const response=await fetch(url)
 if(!response.ok)throw new Error('Audio request failed')
 return response.arrayBuffer()
}}
async function sample(file){
 return context.decodeAudioData(await loadAsset(audioLoader,'./forest/'+file))
}
function start(){
 context=new AudioContext()
 master=context.createGain()
 master.gain.value=0
 master.connect(context.destination)
 sample('roar.wav').then(buffer=>{roar=buffer}).catch(e=>console.warn('Roar unavailable',e))
 sample('canopy.mp3').then(buffer=>{
  const birds=context.createBufferSource(),level=context.createGain()
  birds.buffer=buffer
  birds.loop=true
  level.gain.value=.064
  birds.connect(level).connect(master)
  birds.start()
 }).catch(e=>console.warn('Birdsong unavailable',e))
}
function toggle(){
 if(!context)start()
 enabled=!enabled
 if(enabled)context.resume()
 master.gain.setTargetAtTime(enabled?1:0,context.currentTime,enabled?.62:.025)
 button.setAttribute('aria-label',enabled?'Sound on':'Sound off')
 button.setAttribute('aria-pressed',String(enabled))
}
button.onclick=e=>{
 if(e.detail)button.blur()
 toggle()
}
export function audio(){if(!context)toggle()}

// The takeoff event is one-shot. A muted jump must never queue a late call.
export function roarAtLaunch(){
 if(!enabled||!roar||context.state!=='running')return
 const source=context.createBufferSource(),level=context.createGain()
 const pan=context.createStereoPanner(),now=context.currentTime
 source.buffer=roar
 level.gain.setValueAtTime(.103,now)
 level.gain.linearRampToValueAtTime(.255,now+.64)
 pan.pan.setValueAtTime(-.29,now)
 pan.pan.linearRampToValueAtTime(0,now+.48)
 source.connect(level).connect(pan).connect(master)
 source.start()
}
