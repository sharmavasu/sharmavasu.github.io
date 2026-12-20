// Schedule short phrases on the audio clock. Distance along the trail chooses
// the harmony. The listener can linger without queuing up the next scare.
export function winterScore(ctx,master,recording){
 const bus=ctx.createGain()
 bus.connect(master)
 const score=ctx.createGain()
 score.connect(bus)
 const strings=ctx.createGain(),bells=ctx.createGain()
 strings.gain.value=0
 strings.connect(score);bells.connect(score)
 const filter=ctx.createBiquadFilter()
 filter.type='lowpass';filter.frequency.value=290
 filter.connect(strings)
 const voices=[]
 for(const f of [73.42,73.95,110,146.83,155.56]){
  const osc=ctx.createOscillator(),vibrato=ctx.createOscillator(),width=ctx.createGain()
  osc.type='sawtooth'
  osc.frequency.value=f
  vibrato.frequency.value=f*.021
  width.gain.value=f*.004
  vibrato.connect(width).connect(osc.frequency)
  osc.connect(filter)
  osc.start();vibrato.start()
  voices.push(osc,vibrato)
 }
 function note(out,hz,level,attack,tail,end=hz,offset=0,type='sine'){
  const now=ctx.currentTime+offset,osc=ctx.createOscillator(),env=ctx.createGain()
  osc.type=type
  osc.frequency.setValueAtTime(hz,now)
  osc.frequency.exponentialRampToValueAtTime(end,now+tail)
  env.gain.setValueAtTime(0,now)
  env.gain.linearRampToValueAtTime(level,now+attack)
  env.gain.exponentialRampToValueAtTime(.00001,now+tail)
  osc.connect(env).connect(out)
  osc.start(now);osc.stop(now+tail+.01)
 }
 // Pitch-shift a short section of the big cat recording under a much
 // deeper voice. Reflections arrive late from the sides of the gorge.
 function growl(near){
  const t=ctx.currentTime,roar=recording()
  for(const delay of [0,.29,.59]){
   const v=(near?.24:.087)*Math.exp(-delay*4.2)
   const low=ctx.createBiquadFilter(),pan=ctx.createStereoPanner()
   pan.pan.value=delay===0?0:delay<.5?-.7:.73
   low.frequency.value=near?1100:480
   low.connect(pan).connect(bus)
   const lag=near?1.01:0
   for(const hz of [83,106,116])note(low,hz,v*.25,.12,1.69,hz*.41,lag+delay,'sawtooth')
   if(!roar)continue
   const src=ctx.createBufferSource(),env=ctx.createGain()
   src.buffer=roar
   src.playbackRate.value=near?.67:.52
   env.gain.setValueAtTime(0,t+lag+delay)
   env.gain.linearRampToValueAtTime(v,t+lag+delay+.09)
   env.gain.exponentialRampToValueAtTime(.0001,t+lag+delay+2.55)
   src.connect(env).connect(low)
   src.start(t+lag+delay,.17);src.stop(t+lag+delay+2.6)
  }
  if(near){
   // First a close, uneven throat vibration. The roar follows the intake.
   const voice=ctx.createBufferSource(),buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*1.5),ctx.sampleRate)
   const samples=buf.getChannelData(0)
   let phase=0
   for(let i=0;i<samples.length;i++){
    const s=i/ctx.sampleRate
    phase+=2*Math.PI*(67+11*s+4*Math.sin(21*s)+1.4*Math.sin(66*s))/ctx.sampleRate
    const breath=Math.min(1,s*7)*(1-s/1.5)*(.79+.19*Math.sin(phase*.29))
    samples[i]=breath*(.113*Math.sin(phase)+.075*Math.sin(2*phase)+.042*Math.sin(5*phase)+.013*(Math.random()-.5))
   }
   voice.buffer=buf
   voice.connect(bus);voice.start(t)
   for(const offset of [1.12,1.49,1.81])note(bus,146,.082,.011,.39,36,offset)
   for(const hz of [311,329,659])note(bus,hz,.014,.065,1.57,hz*1.06,1.01,'triangle')
  }
 }
 const tune=[587.33,880,1174.66,987.77,739.99,659.25,493.88,440,293.66,440,659.25,587.33]
 let next=0,pulse=0,beat=0,muted=false,soloUntil=0
 return {
  update(fear,hush,calm,cue){
   const t=ctx.currentTime
   if(muted!==hush){
    muted=hush
    bus.gain.cancelScheduledValues(t)
    bus.gain.linearRampToValueAtTime(hush?0:1,t+.04)
   }
   if(cue==='charge')soloUntil=t+1
   score.gain.setTargetAtTime(hush||t<soloUntil?0:1,t,.07)
   bells.gain.setTargetAtTime(hush?0:1-fear,t,.35)
   strings.gain.setTargetAtTime(hush?0:.016* fear,t,hush?.052:.29)
   filter.frequency.setTargetAtTime(155+fear*266,t,.29)
   if(!hush&&fear<.65&&t>=next){
    const f=tune[beat%tune.length]*(calm?.75:1)
    note(bells,f,.025,.024,3.9)
    note(bells,2.01*f,.009,.009,1.57)
    note(bells,f/2,.016,.43,4.7)
    if(beat%4===0)note(bells,146.83,.017,.88,6.2,146.24,0,'triangle')
    next=t+[1.32,.69,1.63,2.21][beat++%4]
   }
   if(!hush&&fear>.42&&t>=pulse){
    note(score,104,.048*fear,.022,.28,48)
    note(score,90,.034*fear,.021,.21,53,.17)
    pulse=t+1.27-.63*fear
   }
   if(cue==='distant'||cue==='charge')growl(cue==='charge')
   if(cue==='step'||cue==='behind'){
    const heavy=cue==='behind'
    const pan=ctx.createStereoPanner()
    pan.pan.value=heavy?-.81:.18
    pan.connect(score)
    for(const delay of [0,.17,.38]){
     const level=(heavy?.081:.025)*Math.exp(-delay*7)
     note(pan,heavy?111:181,level,.008,.28,heavy?37:76,delay,'triangle')
     note(pan,752,level*.16,.002,.09,240,delay+.008,'triangle')
    }
   }
   if(cue==='crack'){
    note(bus,347,.028,.001,.18,61,0,'triangle')
    note(bus,170,.045,.004,.42,47,.05)
   }
  },
  close(){
   const t=ctx.currentTime
   bus.gain.setTargetAtTime(0,t,.06)
   for(const voice of voices)voice.stop(t+.42)
   voices[0].onended=()=>bus.disconnect()
  }
 }
}
