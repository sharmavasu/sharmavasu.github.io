// Two-pole rotor, viewed in slow motion. The sign of the cross product
// determines whether the stator field drives or brakes the rotor.
export const tau=Math.PI*2
export const quarter=tau/4
export const goal=3
export const windowAngle=.54
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const lead=m=>wrap(m.field-m.angle)
export const torque=m=>Math.sin(lead(m))
export const inPhase=m=>Math.abs(lead(m)-quarter)<windowAngle
export function motor(reduced=false){
 return {angle:-quarter,field:-quarter,speed:0,energy:0,heat:0,burst:0,elapsed:0,
  fault:false,done:false,started:false,peak:0,reduced}
}
export function steer(m,a){
 if(m.fault||m.done)return
 m.started=true
 m.field=wrap(a)
}
export function repair(m){
 if(!m.fault)return
 m.fault=false
 m.field=wrap(m.angle)
 m.heat=0
 m.speed=0
 m.started=false
}
export function turn(m,seconds,direction=0){
 m.burst=Math.max(0,m.burst-seconds)
 if(m.fault)return
 if(m.done){
  m.angle+=m.speed*seconds
  m.field=wrap(m.angle+quarter)
  return
 }
 if(!m.started&&!direction)return
 // Integrate in small steps so the angular impulse and losses don't
 // depend on frame rate. Energy is useful shaft work, normalized to
 // full-torque revolutions. A parked field cannot supply ongoing work.
 const steps=Math.ceil(seconds*120),dt=seconds/steps
 for(let i=0;i<steps;i++){
  if(direction)steer(m,m.field+direction*dt*(m.reduced?1.85:3.15))
  m.elapsed+=dt
  const drive=torque(m)
  const maxSpeed=(m.reduced?.7:1)*(1.38+.34*m.energy)
  m.speed+=(drive*maxSpeed-m.speed)*(1-Math.exp(-dt*3.25))
  m.angle+=m.speed*dt
  const work=Math.max(0,m.speed)*Math.max(0,drive)*dt/tau
  const was=Math.floor(m.energy)
  m.energy=Math.min(goal,m.energy+work)
  m.peak=Math.max(m.peak,m.speed)
  if(Math.floor(m.energy)>was)m.burst=1
  // Sustained reverse torque while moving or holding an ineffective
  // field wastes current. A trip preserves the stored energy.
  m.heat=Math.max(0,m.heat+dt*(drive>.55?-.55:drive<-.25?.32:.105))
  if(m.energy>=goal){m.done=true;break}
  if(m.heat>=1){m.fault=true;m.speed=0;break}
 }
}
export function layout(w,h){
 const side=h<550&&w>h
 const y=side?h*.51:h*.46
 const radius=Math.min(w*(side?.204:.395),h*(side?.36:.265))
 return {side,x:w*(side?.25:.5),y,radius}
}
