import {winterScore} from './canada-score.js'
import {loadAsset} from './assets.js'

const button=document.querySelector('#sound')
let context,master,roar,forest,enabled=false,indoors=false,wintering=false
const audioLoader={async loadAsync(url){
 const response=await fetch(url)
 if(!response.ok)throw new Error('Audio request failed')
 return response.arrayBuffer()
}}
const clips=new Map()
function clip(file){
 if(!clips.has(file))clips.set(file,loadAsset(audioLoader,'./forest/'+file))
 return clips.get(file)
}
// Fetch now, create the AudioContext only on a user gesture.
export function preloadAudio(){
 return Promise.allSettled([clip('roar.wav')])
}
async function sample(file){
 return context.decodeAudioData(await clip(file))
}
function start(){
 context=new AudioContext()
 master=context.createGain()
 master.gain.value=0
 master.connect(context.destination)
 if(indoors)startBay()
 sample('roar.wav').then(buffer=>{roar=buffer}).catch(e=>console.warn('Roar unavailable',e))
 sample('canopy.mp3').then(buffer=>{
  const birds=context.createBufferSource(),level=context.createGain()
  birds.buffer=buffer
  birds.loop=true
  forest=level
  level.gain.value=indoors||wintering?0:.064*(1-underwater)
  birds.connect(level).connect(master)
  birds.start()
 }).catch(e=>console.warn('Birdsong unavailable',e))
}
function fade(){
 if(!master)return
 const audible=enabled&&!document.hidden
 master.gain.setTargetAtTime(audible?1:0,context.currentTime,audible?.38:.025)
}
document.addEventListener('visibilitychange',fade)
function toggle(){
 if(!context)start()
 enabled=!enabled
 if(enabled)context.resume()
 fade()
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

// Keep the fan and the distant tool sounds on one bus, upstream of mute.
let bay,timer
function startBay(){
 const bus=bay=context.createGain()
 bus.gain.value=0
 bus.connect(master)
 bus.gain.setTargetAtTime(1,context.currentTime,.43)
 const sampleRate=context.sampleRate
 const noise=context.createBuffer(1,sampleRate*3,sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1
 const fan=context.createBufferSource(),filter=context.createBiquadFilter()
 fan.buffer=noise;fan.loop=true
 filter.type='lowpass';filter.frequency.value=430
 const breeze=context.createGain()
 breeze.gain.value=.099
 fan.connect(filter).connect(breeze).connect(bus)
 fan.start()
 const motors=[73,147.2,219].map((hz,i)=>{
  const motor=context.createOscillator(),gain=context.createGain()
  motor.frequency.value=hz;gain.gain.value=.005/(i+1)
  motor.connect(gain).connect(bus);motor.start()
  return motor
 })
 bus.stop=()=>{
  clearTimeout(timer)
  bus.gain.setTargetAtTime(0,context.currentTime,.13)
  for(const source of [fan,...motors])source.stop(context.currentTime+.92)
  fan.onended=()=>bus.disconnect()
 }
 let pattern=0
 function tools(){
  if(bus!==bay)return
  if(enabled){
   const t=context.currentTime+.02
   if(pattern%3===1){
    const hiss=context.createBufferSource(),band=context.createBiquadFilter()
    const volume=context.createGain(),pan=context.createStereoPanner()
    pan.pan.value=.45
    hiss.buffer=noise;band.type='bandpass';band.frequency.value=1920
    band.frequency.exponentialRampToValueAtTime(720,t+1.3)
    volume.gain.setValueAtTime(0,t)
    volume.gain.linearRampToValueAtTime(.038,t+.1)
    volume.gain.exponentialRampToValueAtTime(.0001,t+1.52)
    hiss.connect(band).connect(volume).connect(pan).connect(bus)
    hiss.start(t);hiss.stop(t+1.56)
   }else if(pattern%3===0){
    for(const dt of [0,.43,.94])for(let i=0;i<6;i++)
     tap(t+dt+i*.033,760+Math.random()*125,.004,.024,-.41)
   }else{
    tap(t,479,.009,.28,.28)
    tap(t+.36,475,.007,.43,.28)
   }
   pattern++
  }
  timer=setTimeout(tools,3800+Math.random()*3000)
 }
 timer=setTimeout(tools,1140)
}
// Inharmonic partials give each tool a short metallic ring.
function tap(time,hz,level,decay,side){
 const pan=context.createStereoPanner()
 pan.pan.value=side;pan.connect(bay)
 for(const ratio of [1,1.62,2.75,4.19]){
  const tone=context.createOscillator(),amp=context.createGain()
  tone.frequency.value=hz*ratio
  amp.gain.setValueAtTime(0,time)
  amp.gain.linearRampToValueAtTime(level/ratio,time+.003)
  amp.gain.exponentialRampToValueAtTime(.00001,time+decay)
  tone.connect(amp).connect(pan)
  tone.start(time);tone.stop(time+decay+.01)
 }
}
export function testJoint(fits){
 if(!bay||!enabled)return
 tap(context.currentTime,331,.019,.28,0)
 if(fits)tap(context.currentTime+.18,651,.009,.4,.12)
}
export function insideGarage(value){
 if(indoors===value)return
 indoors=value
 if(forest)forest.gain.setTargetAtTime(value?0:.064,context.currentTime,.24)
 if(indoors&&context)startBay()
 else if(bay){bay.stop();bay=null}
}

// A subdued exhaust note rises with the dyno sweep and drops on lift-off.
export function rev(seconds){
 if(!bay||!enabled)return
 const now=context.currentTime
 const volume=context.createGain()
 const filter=context.createBiquadFilter()
 filter.type='lowpass';filter.frequency.value=670
 filter.connect(volume).connect(bay)
 volume.gain.setValueAtTime(0,now)
 volume.gain.linearRampToValueAtTime(.026,now+.14)
 volume.gain.linearRampToValueAtTime(.037,now+seconds)
 volume.gain.exponentialRampToValueAtTime(.0001,now+seconds+.52)
 for(const harmonic of [1,2.005,3,4.02,6,8.03]){
  const tone=context.createOscillator(),level=context.createGain()
  const base=4000/60*harmonic
  tone.type=harmonic===1?'triangle':'sine'
  tone.frequency.setValueAtTime(base,now)
  tone.frequency.linearRampToValueAtTime(base*3,now+seconds)
  tone.frequency.exponentialRampToValueAtTime(base*.7,now+seconds+.45)
  level.gain.value=.84/Math.sqrt(harmonic)
  tone.connect(level).connect(filter)
  tone.start(now);tone.stop(now+seconds+.6)
 }
 return ()=>{
  if(context.currentTime>=now+seconds-.05)return
  volume.gain.cancelScheduledValues(context.currentTime)
  volume.gain.setTargetAtTime(0,context.currentTime,.038)
 }
}

// The same passing gust that bends the meadow lifts the sound of the grass.
// Filter out sub-bass rumble and bright hiss, and keep this under master mute.
let meadowBus
export function meadowWind(amount){
 if(!context)return
 if(!amount||indoors||!enabled){
  if(!meadowBus)return
  const {noise,level}=meadowBus
  level.gain.setTargetAtTime(0,context.currentTime,.12)
  noise.stop(context.currentTime+.9)
  noise.onended=()=>level.disconnect()
  meadowBus=null
  return
 }
 if(!meadowBus){
  const buffer=context.createBuffer(2,context.sampleRate*3,context.sampleRate)
  for(let channel=0;channel<2;channel++){
   const data=buffer.getChannelData(channel)
   for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1
  }
  const noise=context.createBufferSource(),level=context.createGain()
  noise.buffer=buffer;noise.loop=true
  const low=context.createBiquadFilter(),high=context.createBiquadFilter()
  low.type='lowpass';low.frequency.value=720;low.Q.value=-4
  high.type='highpass';high.frequency.value=120
  level.gain.value=0
  noise.connect(low).connect(high).connect(level).connect(master)
  noise.start()
  meadowBus={noise,level}
 }
 meadowBus.level.gain.setTargetAtTime(.066*amount,context.currentTime,.35)
}

// Let the birds fall away on the dive. Use the existing master bus so
// the sound button and the tab visibility rule also cover the crossing.
let underwater=0,driveTone
export function crossingSound(depth,rpm=0){
 if(!context)return
 const t=context.currentTime
 if(underwater!==depth&&forest)forest.gain.setTargetAtTime(indoors?0:.064*(1-depth),t,.23)
 underwater=depth
 if(depth>0&&!driveTone){
  const tone=context.createOscillator(),level=context.createGain()
  level.gain.value=0
  tone.connect(level).connect(master)
  tone.start()
  driveTone={tone,level}
 }
 if(!driveTone)return
 const {tone,level}=driveTone
 tone.frequency.setTargetAtTime(84+rpm*.079,t,.13)
 level.gain.setTargetAtTime(depth*(.008+rpm*.000006),t,.27)
 if(!depth){
  tone.stop(t+1.4)
  tone.onended=()=>level.disconnect()
  driveTone=null
 }
}

// The three energy surges resolve into an octave.
export function ringTone(hit){
 if(!enabled||!context||document.hidden)return
 const now=context.currentTime
 const freq=294*2**([0,7,12][hit-1]/12)
 for(const ratio of [1,2.005]){
  const tone=context.createOscillator(),env=context.createGain()
  tone.frequency.value=freq*ratio
  env.gain.setValueAtTime(0,now)
  env.gain.linearRampToValueAtTime(.036/(ratio*ratio),now+.024)
  env.gain.exponentialRampToValueAtTime(.0001,now+1.24)
  tone.connect(env).connect(master)
  tone.start(now);tone.stop(now+1.25)
  tone.onended=()=>env.disconnect()
 }
}

// Short, low chuffs cut from the existing tiger recording. Count only
// time spent near Bagh outdoors, never play a call on a menu or a dive.
let untilCall=8
export function nearbyBagh(dt,distance,pan){
 if(!enabled||!roar||indoors||underwater||context.state!=='running'||document.hidden||distance>7)return
 untilCall-=dt
 if(untilCall>0)return
 untilCall=20+Math.random()*18
 const now=context.currentTime
 const low=context.createBiquadFilter(),panner=context.createStereoPanner()
 low.type='lowpass'
 low.frequency.value=620+Math.random()*450
 panner.pan.value=Math.max(-.8,Math.min(.8,pan))
 low.connect(panner).connect(master)
 const pair=Math.random()<.56
 const strength=.085/(1+.048*distance*distance)
 for(let i=0;i<=(pair?1:0);i++){
  const sound=context.createBufferSource(),level=context.createGain()
  sound.buffer=roar
  const t=now+i*.31,d=pair?.25:.54
  sound.playbackRate.setValueAtTime(.8+Math.random()*.22,t)
  sound.playbackRate.exponentialRampToValueAtTime(.7,t+d)
  level.gain.setValueAtTime(0,t)
  level.gain.linearRampToValueAtTime(strength,t+.07)
  level.gain.exponentialRampToValueAtTime(.0001,t+d)
  sound.connect(level).connect(low)
  sound.start(t,.31+.46*Math.random())
  sound.stop(t+d+.02)
  sound.onended=()=>level.disconnect()
 }
}

// Inharmonic partials with separate tails give the town bells a bronze ring.
export function chime(frequency){
 if(!enabled||!context||document.hidden)return
 const t=context.currentTime
 for(const [ratio,volume,tail] of [[.5,.009,4],[1,.02,4.6],[1.194,.008,3],[1.5,.006,2.6],[2.01,.009,2],[2.73,.003,1.2]]){
  const voice=context.createOscillator(),level=context.createGain()
  voice.frequency.value=frequency*ratio
  level.gain.setValueAtTime(0,t)
  level.gain.linearRampToValueAtTime(volume,t+.016)
  level.gain.exponentialRampToValueAtTime(.00005,t+tail)
  voice.connect(level).connect(master)
  voice.start(t);voice.stop(t+tail)
  voice.onended=()=>level.disconnect()
 }
}

let winter
// Canada silences the birds without starting the lake's underwater tone.
export function winterAmbience(active){
 if(wintering===active)return
 wintering=active
 if(forest)forest.gain.setTargetAtTime(active||indoors?0:.064*(1-underwater),context.currentTime,.16)
}
export function winterMusic(fear,hush,calm,cue){
 if(!enabled||!context||document.hidden||fear==null){
  winter?.close()
  winter=null
  return
 }
 winter??=winterScore(context,master,()=>roar)
 winter.update(fear,hush,calm,cue)
}
