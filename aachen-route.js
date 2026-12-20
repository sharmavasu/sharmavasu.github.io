import {CatmullRomCurve3,Vector3,MathUtils} from './three.module.js'
import {route} from './riverbend.js?v=66'

const {clamp,smoothstep}=MathUtils
// Looking south at the Dom, west is on the right. Keep the square
// outside the height field used by the forest and beach.
export const squareZ=-140,pavement=1.65
export const local=(x,z)=>({side:x,d:squareZ-z})
export const street=(side,d)=>new Vector3(side,0,squareZ-d)
// The last few metres face due west, perpendicular to the portal.
export const shoreWalk=route(new CatmullRomCurve3([
 [-4.25,-97.6],[-7,-99.3],[-12,-100.6],[-16,-100.1],[-21,-98.45],
 [-24,-99],[-29,-100.32],[-33,-100.4],[-36,-100.4]
].map(([x,z])=>new Vector3(x,0,z))))
export const threshold=shoreWalk.atDistance(shoreWalk.length)
export function keepOnShore(x,z){
 const reading={}
 const distance=shoreWalk.project(x,z,reading)
 // Funnel the last steps into the opening even when approaching obliquely.
 const width=2.15-1.82*smoothstep(reading.along,shoreWalk.length-5,shoreWalk.length)
 if(distance<=width)return {x,z}
 const p=shoreWalk.atDistance(reading.along)
 return {x:p.x+(x-p.x)*width/distance,z:p.z+(z-p.z)*width/distance}
}
// Enter facing the Dom. A broad turn brings the Rathaus into view
// before Bagh heads to the workshop on the west side.
export const steps=route(new CatmullRomCurve3([
 [-4.7,42],[-4.2,51],[-3.9,59],[-2.25,64.2],[2.1,66.2],
 [6.35,64.2],[8,59],[7.3,49],[7.5,41],[9.2,37.7],[14.1,36]
].map(([x,d])=>street(x,d))),135)
export const station=steps.atDistance(steps.length)

// Side, distance, collision radius, then fixture type or planted height.
export const fixtures=[
 [-10.1,71.9,2.48,'water'],[-13.65,66,1.54,'cafe'],[-13.65,74.2,1.54,'cafe'],
 [-12.45,27,1,7.7],[12.5,24,1,8.3],[-12.3,51,1,6.7],[12.8,57,1,7.1],
 [-12.32,80,1,7.56],[12.17,80.2,1,5.91],
 [-14.2,42,.68,1],[14.2,48.8,.68,1],[-14.2,55.9,.68,1],
 [14.94,33.94,.68,1],[14.94,38.06,.68,1]
]
export function keepOnPath(x,z){
 const {side,d}=local(x,z)
 let u=clamp(side,-15.1,15.1),v=clamp(d,16,87.5)
 for(const [a,b,r] of fixtures){
  const len=Math.hypot(u-a,v-b)
  if(len<r){
   u=a+(len?(u-a)*r/len:r)
   v=b+(len?(v-b)*r/len:0)
  }
 }
 return street(clamp(u,-15.1,15.1),clamp(v,16,87.5))
}
