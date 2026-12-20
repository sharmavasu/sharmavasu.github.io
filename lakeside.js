import * as T from './three.module.js'
import {grain} from './fabrication.js?v=48'
import {beach,trailDistance} from './terrain.js?v=69'

const {sin,cos,abs,hypot}=Math
const {smoothstep}=T.MathUtils

// A succession of low, forested promontories provides scale in front of
// the survey peaks. Everything here is also visible in the planar mirror.
export function lakeside({scene,ground,rock,rockN,stone,stoneN,batch,add,clumps}){
 const rand=grain(714),tint=new T.Color()
 const stones=[stone,rock].map((map,i)=>{
  const g=new T.IcosahedronGeometry(1,2)
  const p=g.attributes.position
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
   const r=1+.1*sin(3*x+5*z+i)*cos(6*y-z)+.06*sin(7*y+x)
   p.setXYZ(j,x*r,Math.min(y*r,.69+.17*x-.14*z),z*r)
  }
  g.computeVertexNormals()
  return batch(g,new T.MeshStandardMaterial({map,normalMap:i?rockN:stoneN}),1850,false)
 })
 for(let i=0;i<3500;i++){
  const x=-15+(rand()-.5)*57,z=beach(x)+rand()*6.4-1.7
  const off=trailDistance(x,z)
  const size=.015+rand()**4*(off>3?.37:.067)
  add(stones[i%2],x,ground(x,z),z,size,size*(.4+.37*rand()),size*.75,rand()*6,tint.setScalar(.62+rand()))
 }
 for(let i=0;i<5100&&clumps.count<clumps.instanceMatrix.count;i++){
  const x=-16+(rand()-.5)*51,z=-96-rand()*7.1
  if(trailDistance(x,z)<1.45||z<beach(x)+1.25+sin(x*.71))continue
  const h=.12+rand()*.38
  add(clumps,x,ground(x,z)-.05,z,h,h*(1+rand()),h,rand()*6,tint.setHSL(.16+rand()*.06,.48,.31+rand()*.15))
 }
 // Whorls of irregular swept boughs break up the canopy silhouette.
 // The distant treeline sits in the same air as the surveyed ridges.
 const foliage=new T.BufferGeometry(),tips=[],colors=[]
 for(let i=0;i<39;i++){
  const h=.13+.856*i/39,a=i*2.39996,r=(1.1-h)**.77*(.57+.55*rand())
  const tip=(angle,y,length,shade)=>{
   tips.push(cos(angle)*length,y,sin(angle)*length)
   colors.push(shade,shade,shade)
  }
  const light=.61+.5*rand()
  for(const side of [-1,1]){
   tip(a,Math.min(1,h+.27),0,light)
   tip(a+.93*side,h-.06,.75*r,light*.38)
   tip(a,h+.04,r,light*1.32)
   tip(a,h+.04,r,light*1.32)
   tip(a+.93*side,h-.06,.75*r,light*.38)
   tip(a,h-.105,0,light*.23)
  }
 }
 foliage.setAttribute('position',new T.Float32BufferAttribute(tips,3))
 foliage.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 foliage.computeVertexNormals()
 const mist=material=>{
  material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
    float veil=1.-exp(-vFogDepth*.00275);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.169,.277,.403),veil);
   `)
  }
  return material
 }
 const trees=batch(foliage,mist(new T.MeshLambertMaterial({color:0x42633b,vertexColors:true,side:T.DoubleSide})),5100,false)
 for(const [cx,cz,w,d,h] of [[-106,-134,44,31,14],[91,-155,62,49,19],[-146,-211,59,49,27],[94,-238,92,53,26],[-9,-269,84,32,9]]){
  const height=(x,z)=>{
   const a=x-cx,b=z-cz,r=hypot(a/w,b/d)
   const contour=r+.065*cos(.19*x+.11*z)+.045*sin(.25*z-.06*x)
   return h*(.66+.22*sin(.09*x+.06*z)+.15*cos(.22*z))*(1-smoothstep(contour,.12,1))+.3*sin(x*.74+z)*cos(z*.54)-.67
  }
  const g=new T.PlaneGeometry(w*2.4,d*2.4,95,53).rotateX(-Math.PI/2)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)+cx,z=p.getZ(i)+cz
   p.setXYZ(i,x,height(x,z),z)
   g.attributes.uv.setXY(i,x*.1,z*.1)
  }
  g.computeVertexNormals()
  scene.add(new T.Mesh(g,mist(new T.MeshStandardMaterial({color:0x879164,map:rock,normalMap:rockN}))))
  for(let i=0;i<1000;i++){
   const x=cx+(rand()-.5)*w*2,z=cz+(rand()-.5)*d*2,y=height(x,z)
   if(y<.06)continue
   const size=1+rand()**1.6*3.57
   add(trees,x,y-.51,z,size*.21,size,size*.21,rand()*6,tint.setScalar(.51+rand()*.88))
  }
 }
}
