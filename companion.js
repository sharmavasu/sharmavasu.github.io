import * as T from './three.module.js'

const {sin,cos,atan2,hypot,abs,PI}=Math
const {smoothstep,damp,clamp,lerp}=T.MathUtils
const angle=a=>atan2(sin(a),cos(a))
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)

// Feet stay fixed in world coordinates during stance. A turning step
// aims at the future location of its own shoulder or hip, not the centre.
function footPlanner(ground,sign,front){
 const x=sign*(front?.232:.155),z=front?.366:-.61
 const start=new T.Vector3(),end=new T.Vector3(),target=new T.Vector3()
 const step={point:new T.Vector3(),lift:0,curl:0,z:0,load:1}
 let f=1,ready=false,previous=0
 return (pos,yaw,speed,omega,phase,gait,stride,stance,dt)=>{
  const foot=step.point
  const side=sin(yaw),forward=cos(yaw)
  const x0=pos.x+x*forward+z*side,z0=pos.z+z*forward-x*side
  const swing=1-stance
  const u=phase+(sign>0?.5:0)+(front?0:.19)
  if(!ready){
   foot.set(x0,ground(x0,z0),z0)
   previous=u
   ready=true
  }
  const pace=abs(speed)+.48*abs(omega)
  const crossing=Math.floor(u-stance)>Math.floor(previous-stance)
  const reach=hypot(foot.x-x0,foot.z-z0)
  // Take a shorter recovery step when a sharp turn shifts a hip sideways.
  if(f===1&&gait>.09&&(crossing||reach>.39)){
   start.copy(foot)
   f=0
  }
  if(f<1){
   const hz=Math.max(pace/stride,1.18)
   const time=((1-f)*swing+.47*stance)/hz
   const turn=clamp(omega*time,-.7,.7)
   const d=time*speed
   target.set(pos.x+d*sin(yaw+turn*.5)+x*cos(yaw+turn)+z*sin(yaw+turn),0,
    pos.z+d*cos(yaw+turn*.5)+z*cos(yaw+turn)-x*sin(yaw+turn))
   // Settle the landing target before contact. Continuing to interpolate
   // after touchdown causes skating, particularly as the body brakes.
   if(!f)end.copy(target)
   else end.lerp(target,(1-Math.exp(-25*dt))*(1-smoothstep(f,.58,.9)))
   end.y=ground(end.x,end.z)
   f=Math.min(1,f+dt*hz/swing)
   const arc=sin(PI*f)**2
   foot.lerpVectors(start,end,smoothstep(f,0,1))
   step.lift=f===1?0:(front?.119:.093)*arc*lerp(.52,1,smoothstep(speed,0,1.7))
   step.curl=arc*(1-f)
   foot.y+=step.lift
  }
  step.z=clamp((foot.x-x0)*side+(foot.z-z0)*forward,-.36,.36)
  step.load=1-smoothstep(step.lift,.002,.065)
  previous=u
  return step
 }
}

export function companion(body,ground,obstacles){
 const pos=body.position
 const legs=[-1,1].map(sign=>[footPlanner(ground,sign,true),footPlanner(ground,sign,false)])
 let speed=0,phase=0,omega=0,gait=0,look=0,parked=false
 const aim=new T.Vector3(),previous=new T.Vector3()
 let direction=Math.PI,paceAhead=0,ready=false,wasWaiting=true
 // Aim into the player's direction of travel. Turning the camera while
 // standing still should not send Bagh orbiting the player.
 function plan(dt,player,mark){
  const travel=ready?dist(previous,player):0
  if(travel>.0003){
   const heading=atan2(player.x-previous.x,player.z-previous.z)
   direction+=angle(heading-direction)*(1-Math.exp(-16*dt))
  }
  ready=true
  previous.copy(player)
  paceAhead=damp(paceAhead,Math.min(4.45,travel/Math.max(dt,.001)),8,dt)
  if(mark&&!mark.lead){
   wasWaiting=true
   if(mark.hold||dist(pos,mark)<.47)parked=true
   aim.copy(mark)
   if(mark.via)aim.lerp(mark.via,smoothstep(dist(pos,mark),1,4))
   return
  }
  parked=false
  if(mark?.lead&&(travel>.0003||wasWaiting))direction=mark.heading
  wasWaiting=false
  const heading=direction
  const lead=4.28+.38*paceAhead
  aim.set(player.x+sin(heading)*lead,0,player.z+cos(heading)*lead)
  if(mark?.lead)mark.lead(aim)
  // Stop on the bank if the projected point would put Bagh in deep water.
  for(let i=0;i<9&&ground(aim.x,aim.z)<-.25;i++)aim.lerp(player,.2)
 }
 function advance(dt,player,mark){
  const scripted=mark&&!mark.lead
  const gap=parked?0:dist(pos,aim)
  // If the player doubles back, overtake at the side rather than
  // travelling straight through the camera.
  let ax=aim.x-pos.x,az=aim.z-pos.z
  if(!scripted&&gap>4){
   const toX=player.x-pos.x,toZ=player.z-pos.z
   const ahead=(toX*ax+toZ*az)/gap,side=(toX*az-toZ*ax)/gap
   if(ahead>0&&abs(side)<1.4){
    const pass=(side<0?1:-1)*(1.4-abs(side))/Math.max(1.5,ahead)
    ax+=az*pass
    az-=(aim.x-pos.x)*pass
   }
  }
  // When braking, a small overshoot should end the stride. Turning back
  // to chase the exact stopping point would start an endless tight circle.
  const forward=(aim.x-pos.x)*sin(body.rotation.y)+(aim.z-pos.z)*cos(body.rotation.y)
  const move=gap>(scripted?.18:.41)&&(forward>.09||gap>2.21||(!scripted&&dist(pos,player)<3.5))
  // Limit curvature in metres. A stationary tiger can look around but
  // cannot spin its hips. For a reversal he walks a half circle instead.
  const error=move?angle(atan2(ax,az)-body.rotation.y):0
  const oldX=pos.x,oldZ=pos.z
  const cruise=Math.min(scripted?2.66:7.9,Math.sqrt(11.6*gap),(scripted?1.65:2.65)*gap)
  const desired=mark?.retreat?-mark.retreat:move?lerp(cruise,1.11,smoothstep(abs(error),.21,1.22)):0
  speed+=clamp(desired-speed,-6.4*dt,(gap>6?7.2:4.65)*dt)
  // Retreat steps run backwards along the current heading. A negative turn
  // limit would invert the clamp and swivel the hips on every paw contact.
  const rate=clamp(speed*1.54,0,speed>2?1.62:1.93)
  omega=clamp(damp(omega,3.2*error,7.5,dt),-rate,rate)
  body.rotation.order='YXZ'
  const yaw=body.rotation.y+.5*dt*omega,fx=sin(yaw),fz=cos(yaw)
  pos.x+=fx*speed*dt
  pos.z+=fz*speed*dt
  for(const [x,z,r] of obstacles){
   const d=hypot(pos.x-x,pos.z-z)
   if(d>.001&&d<r){pos.x=x+(pos.x-x)*r/d;pos.z=z+(pos.z-z)*r/d}
  }
  const travel=hypot(oldX-pos.x,oldZ-pos.z)
  const arc=Math.min(1,travel/Math.max(.00001,dt*abs(speed)))
  body.rotation.y+=omega*arc*dt
  const velocity=travel/Math.max(.0001,dt)
  const pace=velocity+.48*abs(omega)
  gait=damp(gait,smoothstep(pace,.04,.61)*lerp(.65,1,smoothstep(velocity,0,1.25)),10,dt)
  const stride=clamp(.82+.31*pace,.82,1.89)
  const stance=lerp(.6,.345,smoothstep(pace,1,3.85))
  // Let the last lifted paw complete its swing on deceleration.
  phase+=Math.max((travel+.48*abs(omega)*dt)/stride,dt*gait*1.18)
  const beat=phase*2*PI
  const front=ground(pos.x+fx*.42,pos.z+fz*.42)
  const rear=ground(pos.x-fx*.5,pos.z-fz*.5)
  const floor=.5*(front+rear)
  pos.y=damp(pos.y,floor+.713-.023*gait+.021*gait*sin(beat*2-.45),18,dt)
  body.rotation.x=damp(body.rotation.x,clamp(atan2(rear-front,.92),-.23,.23),9,dt)
  body.rotation.z=.018*gait*sin(beat)-.016*omega
  const gaze=angle(atan2(player.x-pos.x,player.z-pos.z)-body.rotation.y)
  look=damp(look,clamp(gaze,-.96,.96)*(1-.68*gait)*(1-smoothstep(abs(gaze),2.24,3.12)),5,dt)
  const feet=legs.map(pair=>pair.map(solve=>solve(pos,yaw,speed<0?-velocity:velocity,omega,phase,gait,stride,stance,dt)))
  return {floor,gait,look,beat,turn:omega,feet}
 }
 // Small physics steps keep the paw contact timing independent of GPU load.
 return function lead(dt,player,mark){
  plan(dt,player,mark)
  const count=Math.max(1,Math.ceil(dt*75))
  let result
  for(let i=0;i<count;i++)result=advance(dt/count,player,mark)
  return result
 }
}
