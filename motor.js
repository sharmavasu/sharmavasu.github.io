// A linear synchronous motor, one pulse per passing coil. The wave
// leads the ship by 90 electrical degrees at the ideal firing instant.
// Display speed in km/s. Timing and distances are scaled for play.
export const target=6
export const center=.5, tolerance=.155
export function launchRun(reduced=false){
 return {speed:0,phase:center,period:2.35,started:false,fired:false,burst:0,
  elapsed:0,heat:0,fault:false,done:false,finishTime:0,hits:0,streak:0,
  best:0,feedback:'',remaining:0,reduced}
}
export const aligned=m=>Math.abs(m.phase-center)<=tolerance
export const pull=phase=>Math.sin(Math.PI/2+(center-phase)*Math.PI*2)
function feedback(m,line){
 m.feedback=line
 m.remaining=.84
}
export function pulse(m){
 if(m.done||m.fault||m.fired)return false
 m.started=m.fired=true
 if(aligned(m)){
  m.hits++
  m.streak++
  m.best=Math.max(m.best,m.streak)
  const boost=1.25*pull(m.phase)
  m.speed+=boost
  m.heat=Math.max(0,m.heat-.4)
  m.burst=1
  feedback(m,(boost>1.16?'Perfect pull':'Accelerating')+'  +'+boost.toFixed(2)+' km/s')
  m.done=m.speed>=target
 }else{
  m.streak=0
  m.heat=Math.min(1,m.heat+.35)
  m.fault=m.heat>=1
  feedback(m,m.phase<center?'Too early. Let the coil come closer.':'Too late. Pulse before the coil passes.')
 }
 return true
}
export function repair(m){
 if(!m.fault)return
 m.heat=0
 m.phase=0
 m.fired=m.fault=false
 m.remaining=0
}
export function advance(m,dt){
 if(!m.started||m.fault)return
 m.burst=Math.max(0,m.burst-dt*1.38)
 m.remaining=Math.max(0,m.remaining-dt)
 if(m.done){m.finishTime+=dt;return}
 m.elapsed+=dt
 const next=m.phase+dt/m.period
 if(next<1){m.phase=next;return}
 if(!m.fired)m.streak=0
 const over=(next-1)*m.period
 m.period=Math.max(1.32,2.35/(1+m.speed*.14))*(m.reduced?1.22:1)
 m.phase=over/m.period
 m.fired=false
}
