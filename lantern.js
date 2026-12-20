// One degree of freedom per gripper. Inward motion is positive on both.
// The controller seats a part only after a stable alignment, never on a pass.
export function assembly(){
 return {step:0,offset:[.57,.57],release:[0,0],stable:0,lower:0,lit:0}
}
export const tolerance=.036
export function operate(m,dt,left,right){
 const inputs=[left,right]
 if(m.step<2){
  const i=m.step
  if(m.stable<1){
   const offset=m.offset[i]
   const rate=.12+.34*Math.min(1,Math.abs(offset)/.14)
   m.offset[i]=Math.max(-.22,Math.min(.61,offset-inputs[i]*rate*dt))
   m.stable=Math.abs(m.offset[i])<=tolerance&&!inputs[i]?Math.min(1,m.stable+dt/.34):0
  }else{
   m.offset[i]*=Math.exp(-22*dt)
   m.lower=Math.min(1,m.lower+dt/.58)
   if(m.lower===1){
    m.offset[i]=0
    m.step++
    m.lower=m.stable=0
   }
  }
 }else if(m.step===2){
  // A mechanical interlock holds the faster pin for its partner.
  // Alternating hands works too, with no penalty or time limit.
  const [a,b]=m.release
  m.release[0]=Math.min(1,b+.27,a+Math.max(0,-left)*dt*.68)
  m.release[1]=Math.min(1,a+.27,b+Math.max(0,-right)*dt*.68)
  if(Math.min(...m.release)===1)m.step=3
 }else m.lit+=dt
}
