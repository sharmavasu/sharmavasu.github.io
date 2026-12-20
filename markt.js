import * as T from './three.module.js'
import {kit,shadeTexture,steel,unlit,grain} from './fabrication.js?v=48'
import {local,fixtures,pavement} from './aachen-route.js'
import {crowns} from './crowns.js'

const {cos,sin,PI}=Math
const tau=PI*2
export function market({root,stone,stoneN,wood,tree,shrubs,tiger}){
 const plaza=new T.Group()
 plaza.position.y=1.65
 root.add(plaza)
 const {add,box,pipe,plate,finish}=kit(plaza)
 const rim=steel(0xbeb7a4,.03,.88,{map:stone,normalMap:stoneN})
 const frame=steel(0x27241f,.38,.46),oak=steel(0xb97b51,.05,.61,{map:wood})
 const shade=shadeTexture(),ao=unlit(0x160e06,{map:shade,transparent:true,depthWrite:false,opacity:.76})
 const rand=grain(240)
 function base(x,d,w,length=w){add(new T.PlaneGeometry(w,length),ao,x,.049,-d,-PI/2)}
 const branches=8,sprays=58,flowers=44
 const leafCount=fixtures.reduce((n,[,,,h])=>{
  if(typeof h!=='number')return n
  return n+(h<2?flowers:branches*sprays)
 },0)
 const {mesh,cluster}=crowns(leafCount)
 root.add(mesh)
 const foliage=[]
 function planted(x,d,h,blossom){
  const radius=blossom?.32:.62
  base(x,d,4*radius)
  if(!blossom){
   // Mature street trees rooted in flush cast-iron grates.
   box(frame,x,.019,-d,1.47,.056,1.47)
   for(let j=-8;j<=8;j++)box(rim,x+j*.084,.051,-d,.044,.028,1.39)
   for(const k of [-1,1])box(frame,x,.056,-d+k*.59,1.42,.027,.067)
  }else{
   for(const [y,k,w,r] of [[.04,.08,.86,.86],[.3,.46,.85,1],[.57,.094,1.06,1.06],[.63,.046,1,1]]){
    add(new T.CylinderGeometry(w*radius,r*radius,k,10),rim,x,y,-d)
   }
   add(new T.CylinderGeometry(radius*.88,radius*.88,.05,10),frame,x,.64,-d)
  }
  if(!blossom&&tree){
   const t=tree.clone(),bounds=new T.Box3().setFromObject(t)
   const scale=h/(bounds.max.y-bounds.min.y)
   t.scale.multiplyScalar(scale)
   t.position.set(x,-.05-bounds.min.y*scale,-d)
   t.rotation.y=rand()*tau
   plaza.add(t)
  }
  if(!blossom&&!tree)pipe(oak,[x,0,-d],[x,h*.79,-d],.104,7,.04)
  if(!blossom){
   for(let j=0;j<branches;j++){
    const a=j*2.4,r=h*(.095+.064*rand()),y=h*(.56+j*.044)
    const u=x+sin(a)*r,v=-d+cos(a)*r
    pipe(oak,[x,y-h*.17,-d],[u,y,v],.069,6,.014)
    cluster(u,y+1.65,v,h*(.109+.077*rand()),sprays)
   }
  }
  if(!blossom)return
  cluster(x,2.53,-d,radius*.93,flowers)
  {
   const bush=shrubs[Math.floor(rand()*shrubs.length)]
   if(!bush)return
   const size=radius*1.85
   const bounds=bush.geometry.boundingBox??(bush.geometry.computeBoundingBox(),bush.geometry.boundingBox)
   const shape=bounds.getSize(new T.Vector3())
   const f=size/Math.max(shape.x,shape.z)
   const location=new T.Matrix4().makeRotationY(rand()*tau).scale(new T.Vector3(f,f,f))
   location.setPosition(x,.62-bounds.min.y*f,-d)
   foliage.push({location,bush})
  }
 }
 function bench(x,d){
  base(x,d,1.77,3.85)
  for(const sign of [-1,1])box(rim,x,.23,-d+sign*1.06,.59,.46,.31)
  for(let i=-2;i<=2;i++){
   box(oak,x+i*.131,.49,-d,.119,.084,2.76)
   for(const sign of [-1,1])drivenBolt(x+i*.131,-d+sign*1.06)
  }
  function drivenBolt(u,z){pipe(frame,[u,.53,z],[u,.537,z],.016,6)}
 }
 const cream=steel(0xffedc4,.01,.86),wine=steel(0x8a3429,.01,.9)
 function cafe(x,d){
  const z=-d
  base(x,d,3.55)
  pipe(frame,[x,0,z],[x,2.85,z],.028)
  pipe(oak,[x,.76,z],[x,.825,z],.51,28)
  for(let i=0;i<12;i++){
   const mat=i%2?wine:cream
   const e=(j,r,y)=>[x+r*cos(j*tau/12),y,z+r*sin(j*tau/12)]
   const facing=(r,h,s,y)=>plate(mat,[e(i,r,h),e(i+1,r,h),e(i+1,s,y),e(i,s,y)])
   facing(.02,2.83,.79,2.48)
   facing(.79,2.48,1.43,2.31)
   facing(1.43,2.31,1.43,2.17)
   pipe(frame,e(i,0,2.72),e(i,1.424,2.305),.012,6)
  }
  for(let j=0;j<3;j++){
   const a=j*tau/3+rand()*.55
   const at=(u,v,h)=>[x+sin(a)*v+cos(a)*u,h,z+cos(a)*v-sin(a)*u]
   for(const s of [-1,1]){
    pipe(frame,at(s*.2,.68,0),at(s*.2,1.04,.913),.017,6)
    pipe(frame,at(s*.2,1.064,0),at(s*.2,.68,.47),.017,6)
   }
   for(let k=0;k<5;k++)box(oak,...at(0,.71+k*.08,.48),.46,.028,.071,0,a)
   for(let k=0;k<3;k++)box(oak,...at(0,.979+k*.029,.75+k*.072),.445,.063,.033,.31,a)
   pipe(cream,[x+.28,.83,z],[x+.28,.94,z],.043,10,.055)
  }
 }
 for(const [x,d,r,type] of fixtures){
  if(type==='bench')bench(x,d)
  else if(type==='cafe')cafe(x,d)
  else planted(x,d,type,type<2)
 }
 for(const bush of shrubs){
  const items=foliage.filter(v=>v.bush===bush)
  if(!items.length)continue
  const m=new T.InstancedMesh(bush.geometry,bush.material,items.length)
  m.castShadow=m.receiveShadow=true
  items.forEach(({location},i)=>m.setMatrixAt(i,location))
  plaza.add(m)
 }
 finish()
 // The forest shadows are baked. Paint a moving, contact
 // shadow under the body and each planted paw over stone.
 const contacts=tiger.shade.map((_,i)=>{
  const m=new T.Mesh(new T.PlaneGeometry(i?.52:1.31,i?.52:2.9),ao.clone())
  root.add(m)
  return m
 })
 return ()=>{
  contacts.forEach((m,i)=>{
   const v=tiger.shade[i],{side,d}=local(v.x,v.y)
   m.visible=d>.25
   if(!m.visible)return
   m.position.set(side,pavement+.013,-d)
   m.rotation.set(-PI/2,0,tiger.heading,'XYZ')
   m.material.opacity=(i?.8:.64)*v.z
  })
 }
}
