import {CatmullRomCurve3,Vector3,MathUtils} from './three.module.js'

const {sin,cos,abs,PI}=Math
const {clamp,smoothstep}=MathUtils
export const origin=-400,trailhead=-54,entrance=39,ambush=62,den=78
// One centreline drives the tracks, the narrow bends and the walking bounds.
export function track(d){
 if(d<0)return 4.4*sin((d-trailhead)*.147)*smoothstep(d,trailhead,trailhead+10)*(1-smoothstep(d,-12,0))
 if(d<entrance)return 2.7*sin(d*.19)*smoothstep(d,0,8)*(1-smoothstep(d,19,30))
 return 4.2*smoothstep(d,39,47)-6.4*smoothstep(d,47,56)+2.2*smoothstep(d,56,61)
}
export function height(x,z){
 const d=origin-z,b=abs(x-track(d))
 return (1-smoothstep(d,30,38))*(.084*sin(d*.56)+.038*cos(d*1.3+x)+smoothstep(b,1.2,6)*(.97+.49*sin(x*1.21+d*.37)+.24*sin(x*.64-d*.82))+.014*sin(6*x+d*4))
}
export function corridor(x,z){
 const d=clamp(origin-z,trailhead-2,ambush),c=track(d)
 const r=2.15-1.22*smoothstep(d,28,38)-.81*smoothstep(d,57,ambush)
 return {x:clamp(x,c-r,c+r),z:origin-d}
}

export const stride=1.38
// The first few strides come out of the trees on the left. The animal
// turns up the trail, so the visitor can join the tracks at the bend.
const run=new CatmullRomCurve3([
 [-7,-10.5],[-3,-10.6],[track(-10),-10],
 ...Array.from({length:38},(_,i)=>{const d=-8+2*i;return [track(d),d]})
].map(([x,d])=>new Vector3(x,0,origin-d)))
run.arcLengthDivisions=600
const length=run.getLength()
export function crossingPose(distance){
 const u=clamp(distance/length,0,1),p=run.getPointAt(u),dir=run.getTangentAt(u)
 return {x:p.x,z:p.z,yaw:Math.atan2(dir.x,dir.z)}
}
export function footprints(){
 const marks=[]
 function print(x,z,yaw,side,at){
  x+=side*.27*cos(yaw)
  z-=side*.27*sin(yaw)
  marks.push({x,z,yaw:yaw+side*.085,at})
 }
 for(let i=0;i<10;i++){
  const d=-42+i*stride
  print(track(d),origin-d,PI-Math.atan2(track(d+1)-track(d-1),2),i%2?1:-1,0)
 }
 for(let i=0;i*stride<length;i++){
  const at=i*stride,{x,z,yaw}=crossingPose(at)
  if(origin-z>ambush+.8)break
  print(x,z,yaw,i%2?1:-1,at)
 }
 return marks
}
