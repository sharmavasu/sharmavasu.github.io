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
 const {add,box,pipe,plate,line,finish}=kit(plaza)
 const bronze=steel(0x528775,.49,.52,{map:stone})
 const brass=steel(0xe1ac64,.48,.34)
 const rim=steel(0xbeb7a4,.03,.88,{map:stone,normalMap:stoneN})
 const frame=steel(0x27241f,.38,.46),oak=steel(0xb97b51,.05,.61,{map:wood})
 const pool=steel(0x487573,.16,.19,{normalMap:stoneN})
 const jets=steel(0xcfe5ed,.12,.16,{transparent:true,opacity:.63})
 const shade=shadeTexture(),ao=unlit(0x160e06,{map:shade,transparent:true,depthWrite:false,opacity:.76})
 const rand=grain(240)
 function base(x,d,w){add(new T.PlaneGeometry(w,w),ao,x,.023,-d,-PI/2)}
 const {mesh,cluster}=crowns()
 root.add(mesh)
 const foliage=[]
 function planted(x,d,h,blossom){
  const radius=blossom?.32:.62
  base(x,d,4*radius)
  for(const [y,k,w,r] of [[.04,.08,.86,.86],[.3,.46,.85,1],[.57,.094,1.06,1.06],[.63,.046,1,1]]){
   add(new T.CylinderGeometry(w*radius,r*radius,k,10),rim,x,y,-d)
  }
  add(new T.CylinderGeometry(radius*.88,radius*.88,.05,10),frame,x,.64,-d)
  if(!blossom&&tree){
   const t=tree.clone(),bounds=new T.Box3().setFromObject(t)
   const scale=h/(bounds.max.y-bounds.min.y)
   t.scale.multiplyScalar(scale)
   t.position.set(x,.58-bounds.min.y*scale,-d)
   t.rotation.y=rand()*tau
   plaza.add(t)
  }
  if(!blossom&&!tree)pipe(oak,[x,.58,-d],[x,h*.79,-d],.104,7,.04)
  if(!blossom){
   for(let j=0;j<8;j++){
    const a=j*2.4,r=h*(.15+.074*rand()),y=h*(.56+j*.044)
    const u=x+sin(a)*r,v=-d+cos(a)*r
    pipe(oak,[x,y-h*.17,-d],[u,y,v],.069,6,.014)
    cluster(u,y+1.65,v,h*(.13+.10*rand()),62)
   }
  }
  cluster(x,2.53,-d,radius*.93,44)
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
 // A bronze bowl, pierced column, and short free-falling streams.
 function fountain(x,d){
  const z=-d
  base(x,d,6.9)
  function turn(mat,points,n=24){
   add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n),mat,x,0,z)
  }
  turn(rim,[[2.08,0],[2.08,.14],[1.94,.16],[1.94,.29],[1.76,.31],[1.7,.46],[1.77,.73],[1.85,.77],[1.85,.9],[1.69,.94],[1.56,.9],[1.51,.72]],12)
  add(new T.CylinderGeometry(1.58,1.58,.03,24),pool,x,.758,z)
  turn(bronze,[[.54,.74],[.51,.96],[.34,1],[.23,1.26],[.23,1.46],[.38,1.65],[.79,1.79],[1.05,2],[1.05,2.12],[.97,2.12],[.9,2.04],[.22,2],[.24,2.22],[.156,2.32],[.108,3.1],[.24,3.14],[.25,3.29],[.05,3.45]])
  add(new T.SphereGeometry(.182,18,13),brass,x,3.54,z)
  for(const y of [1.32,1.42,2.32,3.1]){
   add(new T.TorusGeometry(y>2?.16:.23,.025,6,24),brass,x,y,z,PI/2)
  }
  for(let i=0;i<12;i++){
   const a=(i+.5)*tau/12,at=(r,y)=>[x+r*cos(a),y,z+r*sin(a)]
   pipe(bronze,at(.98,2.05),at(1.13,2.06),.046,8)
   line(jets,[at(1.12,2.06),at(1.24,1.95),at(1.35,1.58),at(1.46,.76)],.014,9,5)
   if(i%2===0)line(jets,[at(.16,2.88),at(.38,2.94),at(.62,2.65),at(.73,2.05)],.016,9,5)
  }
  const drops=[]
  for(let i=0;i<360;i++){
   const angle=(Math.floor(rand()*12)+.5)*tau/12
   drops.push(x+1.46*cos(angle),rand(),z+1.46*sin(angle))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(drops,3))
  const time={value:0}
  const spray=new T.Points(g,new T.ShaderMaterial({
   uniforms:{time},transparent:true,depthWrite:false,
   vertexShader:`uniform float time;
    void main(){
     float t=fract(time*(2.2+position.y)+position.y*77.);
     vec3 p=vec3(position.x,.76+.58*t*(1.-t),position.z);
     p.xz+=t*.18*vec2(cos(position.y*95.),sin(position.y*95.));
     vec4 eye=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*eye;
     gl_PointSize=clamp(24./(-eye.z),1.,4.);
    }`,
   fragmentShader:'void main(){gl_FragColor=vec4(.82,.94,1.,.46*(1.-smoothstep(.2,.5,length(gl_PointCoord-.5))));}'
  }))
  plaza.add(spray)
  return t=>time.value=t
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
 let animate
 for(const [x,d,r,type] of fixtures){
  if(type==='water')animate=fountain(x,d)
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
 return time=>{
  animate(time)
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
