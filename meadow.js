import * as T from './three.module.js'
import {trail,shore,ground} from './terrain.js?v=69'
import {meadowWind} from './soundscape.js?v=69'

const {sin,cos,abs,PI}=Math
const {smoothstep}=T.MathUtils

// Each blade has its own arch. A few stalks rise above the sward, and
// separate flowers carry a ring of cupped petals around a pollen disk.
function plant(random,petals,colour){
 const points=[],tints=[],faces=[]
 function vertex(x,y,z,c,light){
  points.push(x,y,z)
  tints.push(c.r*light,c.g*light,c.b*light)
  return points.length/3-1
 }
 const blade=new T.Color(0x92a439),straw=new T.Color(0xe8c175)
 const height=petals?.52:.57
 for(let i=0;i<(petals?4:8);i++){
  const stem=i===0
  const a=stem?0:i*2.4+random()*.45
  const x=cos(a),z=sin(a)
  const h=stem?height:(petals?.16:.27)*(.7+random()*.82)
  const arc=stem?.044:.08+random()*.18
  const width=stem?.0036:.006+random()*.008
  for(let j=0;j<=4;j++){
   const f=j/4
   const w=stem?width:width*(1-.98*f*f)
   const spread=arc*f*f+(stem?0:.052)
   const y=h*f-(stem?0:.084*f*f*f)
   for(const sign of [-1,1]){
    const k=vertex(x*spread+sign*w*z,y,z*spread-sign*w*x,blade,(.08+.94*f)*(.87+.13*sign))
    if(j&&sign>0)faces.push(k-3,k-2,k,k-3,k,k-1)
   }
  }
 }
 if(!petals){
  // Narrow golden seed head, visible edge-on as well as from the path.
  for(const a of [0,PI/2]){
   for(let j=0;j<=4;j++){
    const w=[.003,.009,.008,.006,.0006][j]
    for(const sign of [-1,1]){
     const k=vertex(.044+j*.008+sign*w*cos(a),height+j*.025,sign*w*sin(a),straw,.65+.12*j)
     if(j&&sign>0)faces.push(k-3,k-2,k,k-3,k,k-1)
    }
   }
  }
 }else{
  const petal=new T.Color(colour)
  const core=vertex(.044,height+.009,0,straw,1.2)
  for(let i=0;i<petals;i++){
   const a=2*PI*i/petals,tilt=.35*sin(3*a)+.65
   const tip=.034+.012*random(),w=1.85*tip/petals
   const p=(d,b,y,c,l)=>vertex(.044+cos(a)*d-sin(a)*b,height+y+d*.36*sin(a),sin(a)*d+cos(a)*b,c,l)
   const root=p(.007,0,0,petal,.6)
   const left=p(.74*tip,-w,.009*tilt,petal,.84)
   const end=p(tip,0,.006*tilt,petal,1)
   const right=p(.74*tip,w,.009*tilt,petal,.94)
   faces.push(root,left,end,root,end,right)
   const r=.011,half=PI/petals
   const l=p(r*cos(half),-r*sin(half),.003,straw,.64)
   const b=p(r*cos(half),r*sin(half),.003,straw,.64)
   faces.push(core,l,b)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 geo.setIndex(faces)
 geo.computeVertexNormals()
 return geo
}

export function meadow(scene){
 const clock={value:0},gust={value:0}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 material.onBeforeCompile=s=>{
  s.uniforms.meadowTime=clock
  s.uniforms.gust=gust
  s.vertexShader='uniform float meadowTime,gust;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 root=instanceMatrix[3].xz;
   float wave=sin(dot(root,vec2(1.49,.66))-meadowTime*2.56);
   float ripple=sin(dot(root,vec2(-3.1,1.2))+meadowTime*4.1);
   float lean=position.y*position.y*(.19+gust*(.39+.26*wave+.08*ripple));
   // Rotate a common world-space breeze into each plant's local frame.
   vec2 dir=vec2(1.,-.25);
   transformed.x+=lean*dot(normalize(instanceMatrix[0].xz),dir);
   transformed.z+=lean*dot(normalize(instanceMatrix[2].xz),dir);
   transformed.y-=.46*lean*lean;
   vColor.rgb*=.93+.12*gust*wave;
  `)
 }
 let seed=1162
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const varieties=[[0],[12,0xfff8e2],[6,0xffb80e],[8,0xaaa2ff]]
 const patches=varieties.map(()=>[])
 const dummy=new T.Object3D()
 // Add a thinner fringe beyond the flight clearing, on the winding path
 // and around the last trees. Keep the original meadow's seed sequence.
 for(let i=0;i<9400;i++){
  const fringe=i>=6900
  const z=fringe?-84-random()*15:-67-random()*21
  const offset=(random()-.5)*(fringe?21:16),x=trail(z)+offset
  const coverage=fringe?smoothstep(-z,84,88)*(1-smoothstep(abs(offset),7,10.5)):
   smoothstep(-z,67,74)*(1-smoothstep(-z,84,88))*(1-smoothstep(abs(offset),5.1,8))
  if(random()>coverage||abs(offset)<1.17+random()*.37||x>shore(z)-.77)continue
  const field=sin(x*2.14+sin(z*1.7))+cos(z*2.31-.5*x)+.65*sin(z*3.3+x*3.8)
  // Wildflowers colonise little islands amid the pale seed heads.
  const species=field>.77&&random()<.52 ? (sin(x-z)>0?1:cos(x*2+z)>0?2:3):0
  const size=(.68+random()*.43+.068*field)*(species?1:.85)
  dummy.position.set(x,ground(x,z)-.057,z)
  dummy.rotation.y=random()*2*PI
  dummy.scale.setScalar(size)
  dummy.updateMatrix()
  patches[species].push(dummy.matrix.clone())
 }
 patches.forEach((matrices,i)=>{
  const mesh=new T.InstancedMesh(plant(random,...varieties[i]),material,matrices.length)
  const tint=new T.Color()
  matrices.forEach((matrix,j)=>{
   mesh.setMatrixAt(j,matrix)
   if(i)tint.setScalar(.76+random()*.28)
   else tint.setRGB(.48+random()*.51,.67+random()*.37,.49+random()*.35)
   mesh.setColorAt(j,tint)
  })
  mesh.userData.range=24
  mesh.layers.set(1)
  mesh.receiveShadow=true
  scene.add(mesh)
 })
 return (time,position,onWalk)=>{
  const swell=.71+.18*sin(time*.84)+.11*sin(time*1.31)
  clock.value=reduced?0:time
  gust.value=reduced?0:swell
  const open=onWalk?smoothstep(-position.z,66,77):0
  meadowWind(open*swell)
 }
}
