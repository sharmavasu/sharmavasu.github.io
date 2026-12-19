// Wind-window coordinates. The two passes through the centre must stay
// distinct, so advance along an ordered course, never to the nearest gate.
const {sin,cos,PI,hypot,min,max,exp}=Math
const clamp=(v,a,b)=>min(b,max(a,v))
export const point=t=>({x:sin(t),y:.43*sin(2*t)})
export const gates=Array.from({length:25},(_,i)=>point(i*PI/12))
export const radius=.124
export function newFlight(){
 return {x:0,y:0,vx:0,vy:0,bank:0,next:1,kw:0,wh:0,peak:0,seconds:0,wind:8,done:false}
}

// A short generating stroke. The game models useful pull during crosswind
// motion only. These are illustrative values, not measured thesis data.
export function fly(f,dt,input){
 if(f.done)return
 const n=Math.ceil(dt*90)
 for(let i=0;i<n&&!f.done;i++){
  const h=dt/n
  const target=gates[f.next]
  const dx=target.x-f.x,dy=target.y-f.y
  const d=hypot(dx,dy)||1
  const manual=input?.keys
  let x=manual?input.x:input?input.x-f.x:0
  let y=manual?input.y:input?input.y-f.y:0
  const control=hypot(x,y)
  // Stabilise turns with the keyboard so diagonals can be flown one-handed.
  // Steering away from the next gate always gives full manual control.
  if(manual&&control&&(x*dx+y*dy)/control>.45*d){
   x=dx/d;y=dy/d
  }
  const speed=manual?.54:min(.69,control*8)
  const gain=control?speed/hypot(x,y):0
  const ease=1-exp(-13*h)
  f.vx+=(x*gain-f.vx)*ease
  f.vy+=(y*gain-f.vy)*ease
  f.x=clamp(f.x+h*f.vx,-1.13,1.13)
  f.y=clamp(f.y+h*f.vy,-.54,.54)
  if(Math.abs(f.x)===1.13)f.vx=0
  if(Math.abs(f.y)===.54)f.vy=0
  f.bank+=(-f.vx*1.06-f.bank)*(1-exp(-7*h))
  if(control||f.seconds)f.seconds+=h
  f.wind=8+.74*sin(.87*f.seconds)+.26*sin(1.8*f.seconds)
  const progress=clamp((dx*f.vx+dy*f.vy)/d/.65,0,1)
  const pull=1.75*(f.wind/8)**2*(.3+.7*progress**2) // kN
  const payout=2.5*progress // m/s
  f.kw+=(.86*pull*payout-f.kw)*(1-exp(-5*h))
  f.peak=max(f.peak,f.kw)
  f.wh+=f.kw*h/3.6
  if(hypot(target.x-f.x,target.y-f.y)<radius){
   f.next++
   f.done=f.next===gates.length
  }
 }
}
