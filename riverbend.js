import {CatmullRomCurve3,Vector3,MathUtils} from './three.module.js'

const {clamp}=MathUtils
// The river doubles back here, so two parts of the path can share a z
// coordinate. Use the same centreline for the trail, Bagh and walk guidance.
const centre=new CatmullRomCurve3([
 [.18,-15.35],[-.19,-18.72],[.53,-21.22],[3.76,-23.03],
 [8.85,-23.86],[12.06,-26.43],[11.45,-30.68],[7.81,-32.35],
 [3.8,-31.32],[-.6,-30.1],[-2.84,-29.5],[-5.76,-30.78],
 [-8.32,-32.97],[-12.65,-36.8]
].map(([x,z])=>new Vector3(x,0,z)))

// Project onto short segments rather than searching a spline per terrain
// vertex. Distances are in metres, including the walk around the headland.
export function route(centre,count=52){
 const points=centre.getSpacedPoints(count)
 const interval=centre.getLength()/(points.length-1)
 const segments=points.slice(1).map((p,i)=>{
  const {x,z}=points[i],dx=p.x-x,dz=p.z-z
  return {x,z,dx,dz,inv:1/(dx*dx+dz*dz)}
 })
 function project(x,z,reading){
  let best=Infinity,along=0
  for(let i=0;i<segments.length;i++){
   const s=segments[i],a=x-s.x,b=z-s.z
   const t=clamp((a*s.dx+b*s.dz)*s.inv,0,1)
   const dist=(a-s.dx*t)**2+(b-s.dz*t)**2
   if(dist<best){best=dist;along=i+t}
  }
  if(reading)reading.along=along*interval
  return Math.sqrt(best)
 }
 function atDistance(metres,out){
  return centre.getPointAt(clamp(metres/centre.getLength(),0,1),out)
 }
 return {project,atDistance,length:centre.getLength()}
}
export const {project,atDistance}=route(centre)
const corner={}
project(-.6,-30.1,corner)
export const bendDistance=corner.along
