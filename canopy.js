import * as T from './three.module.js'
const {sin,cos,PI}=Math
const V=T.Vector3
// Build shared meshes for different ages and growth habits, in a 12 m
// reference space. Branch attachments and the leaf surfaces share a spine.
class Surface{
 constructor(){this.pos=[];this.uv=[];this.colors=[];this.index=[]}
 vertex(p,u,v,c){
  this.pos.push(p.x,p.y,p.z)
  this.uv.push(u,v)
  this.colors.push(c,c,c)
 }
 quad(a,b,c,d){this.index.push(a,b,c,a,c,d)}
 finish(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
  geo.setIndex(this.index)
  geo.computeVertexNormals()
  return geo
 }
}
function buildTree(seed,close){
 let state=seed*1273+49
 const rand=()=>{state=state*16807%2147483647;return state/2147483647}
 const wood=new Surface(),needles=new Surface(),tips=new Surface(),sprigs=new Surface()
 const up=new V(0,1,0)
 const rings=close?18:7
 const lean=new V(rand()-.5,0,rand()-.5).multiplyScalar(1.48)
 const age=seed%3
 const start=[.23,.34,.48][age]+rand()*.08
 const girth=[.195,.252,.219][age]
 function stem(t){
  return new V(lean.x*t*t+.061*sin(t*7),12*t,lean.z*t*t+.045*sin(t*12))
 }
 function tube(path,r0,r1,sides,shade,trunk=false){
  let s=0
  for(let i=0;i<path.length;i++){
   const along=path[Math.min(path.length-1,i+1)].clone().sub(path[Math.max(i-1,0)]).normalize()
   const axis=Math.abs(along.y)>.92?new V(1,0,0):up
   const a=new V().crossVectors(along,axis).normalize()
   const b=new V().crossVectors(along,a)
   if(i)s+=path[i].distanceTo(path[i-1])
   const f=trunk?path[i].y/12:i/(path.length-1)
   for(let j=0;j<=sides;j++){
    const angle=j*2*PI/sides
    const flare=trunk?1+Math.exp(-path[i].y*4.1)*(.36+2.05*Math.pow(.5+.5*sin(angle*6+seed+f*12),3)):1
    const r=flare*T.MathUtils.lerp(r0,r1,f)*(1+.078*sin(5*angle+2*f)+.042*cos(8*angle-f))
    const p=path[i].clone().addScaledVector(a,r*cos(angle)).addScaledVector(b,r*sin(angle))
    const k=wood.pos.length/3
    wood.vertex(p,j/sides,s*.119,shade*(.88+.12*f))
    if(i&&j)wood.quad(k-sides-2,k-sides-1,k,k-1)
   }
  }
 }
 const shaft=Array.from({length:rings+1},(_,i)=>stem(i/rings))
 if(close)shaft.splice(1,0,stem(.012),stem(.022),stem(.033))
 tube(shaft,girth,.012,close?24:6,1.12,close)
 // Each spray has a central ridge and tips that sag independently. The
 // material only supplies the final needle detail, never a whole trunk.
 function spray(base,axis,width,roll,shade,segments){
  const across=new V().crossVectors(axis,up).normalize().applyAxisAngle(axis.clone().normalize(),roll)
  const rows=close?3:2
  const curve=(rand()-.16)*.31*axis.length()
  for(let j=0;j<=segments;j++){
   const t=j/segments
   const center=base.clone().addScaledVector(axis,t)
   center.y-=curve*sin(PI*t)
   for(let k=0;k<rows;k++){
    const side=k/(rows-1)-.5
    const p=center.clone().addScaledVector(across,side*width)
    p.y-=Math.abs(side)*width*(.12+.22*t)
    const idx=needles.pos.length/3
    needles.vertex(p,t,k/(rows-1),shade*(.67+.51*t))
    if(j&&k)needles.quad(idx-rows-1,idx-rows,idx,idx-1)
   }
  }
 }
 // Short new growth radiates around the ends of the lower boughs.
 // These needles have a silhouette even when viewed along the branch.
 function shoot(base,vec,shade){
  const dir=vec.clone().normalize()
  const side=new V().crossVectors(dir,up).normalize()
  const normal=new V().crossVectors(side,dir)
  const end=base.clone().addScaledVector(vec,.94)
  end.y+=.04
  const start=base.clone().addScaledVector(vec,.71)
  tube([start,end],.005,.002,3,.75)
  for(let i=0;i<46;i++){
   const angle=i*2.4,progress=i/46
   const root=start.clone().lerp(end,progress)
   const radial=side.clone().multiplyScalar(cos(angle)).addScaledVector(normal,sin(angle))
   const tangent=new V().crossVectors(dir,radial)
   const point=root.clone().addScaledVector(radial,(.027+rand()*.057)*(1-.72*progress))
   point.addScaledVector(dir,.036+.049*rand())
   const c=shade*(.68+.43*rand()),k=tips.pos.length/3
   tips.vertex(root,0,0,c*.55)
   tips.vertex(root.addScaledVector(tangent,.005),0,0,c*.67)
   tips.vertex(point,1,0,c*1.5)
   tips.index.push(k,k+1,k+2)
  }
 }
 // UV bounds of the individual sprays in fir_tree_01. The secondary
 // shoots droop from the outer half of each limb in alternating pairs.
 const clusters=[[.19,.047,.43,.311],[.651,.041,.938,.37],[.301,.40,.64,.776],[.635,.454,.956,.829]]
 function branchlet(base,axis,roll,shade){
  const [left,top,right,bottom]=clusters[Math.floor(rand()*clusters.length)]
  const cross=new V().crossVectors(axis,up).normalize().applyAxisAngle(axis.clone().normalize(),roll)
  const size=axis.length()
  const sag=rand()*.32
  for(let j=0;j<=3;j++){
   const t=j/3,p=base.clone().addScaledVector(axis,t)
   p.y-=size*(sag*sin(t*PI)+.115*t*t)
   for(let k=0;k<3;k++){
    const q=p.clone().addScaledVector(cross,(k-1)*size*.48)
    q.y-=Math.abs(k-1)*size*.092*t
    const idx=sprigs.pos.length/3
    sprigs.vertex(q,left+(right-left)*k*.5,bottom+(top-bottom)*t,shade*(.85+.75*t))
    if(j&&k)sprigs.quad(idx-4,idx-3,idx,idx-1)
   }
  }
 }
 const num=close?71:48
 const habit=seed%2,windward=rand()*PI*2
 const tiers=8+age+rand()*4
 const partial=rand()*PI*2

 for(let j=0;j<num;j++){
  const f=(j+rand()*.77)/num
  const progress=T.MathUtils.clamp(f+.009*sin(f*tiers*PI*2),0,1)

  const t=start+(1-start)*progress
  const theta=j*2.39996+rand()*.6
  const outward=new V(cos(theta),0,sin(theta))
  const side=new V(-sin(theta),0,cos(theta))
  const gap=.82+.18*cos(theta-windward+progress*3.7)
  const reach=gap*(.26+Math.pow(1-progress,age===2?.39:.75)*[2.25,2.9,3.16][age])*(.69+rand()*.5)
  const branchBase=stem(t)
  const lift=progress*.58-.25+rand()*.26-.102*habit
  const sparse=cos(theta-partial+progress*5.4)>.72&&progress<.66
  function limb(f){
   const q=branchBase.clone().addScaledVector(outward,f*reach)
   q.y+=reach*(lift*f-.127*sin(PI*f))
   q.addScaledVector(side,reach*.064*sin(PI*f+theta)*f)
   return q
  }
  const shade=(.68+rand()*.6)*(.65+.48*progress)
  if(close)tube([branchBase,limb(.28),limb(.56),limb(.87)],.043*(1.16-.7*progress),.006,5,.81)
  const axis=limb(1.14).sub(branchBase)
  if(!close||!sparse) spray(branchBase,axis,reach*(close?.365:.84),rand()*1.4-.7,shade,close?5:2)
  if(close){
   for(const sign of [-1,1])for(let k=0;k<3;k++){
    const f=.12+k*.235+.08*rand()
    const attach=limb(f)
    const vec=outward.clone().multiplyScalar(.43)
    vec.addScaledVector(side,sign*(.23+rand()*.21))
    vec.y=lift*.63+rand()*.29-.08
    vec.multiplyScalar(reach*(1-f*.46))
    if(k<2||t<.59)tube([attach,attach.clone().addScaledVector(vec,.71)],.016,.004,3,.82)
    const tilt=sign*(.12+rand()*1.25)
    const len=vec.length()
    if(!sparse||k===2) spray(attach,vec,len*(.29+.225*rand()),tilt,shade,3)
    const fringe=attach.clone().addScaledVector(vec,.71)
    const next=vec.clone().multiplyScalar(.34+.39*rand())
    next.y-=len*(.09+rand()*.28+.16*habit)
    branchlet(fringe,next,tilt*.57,shade)
    if(!sparse&&len>.54){
     for(const hand of [-1,1]){
      const root=attach.clone().addScaledVector(vec,.22+rand()*.33)
      const fork=vec.clone().multiplyScalar(.43+rand()*.28).applyAxisAngle(up,hand*(.43+rand()*.61))
      fork.y-=len*(rand()*.42+.105*habit)
      branchlet(root,fork,tilt+hand*.47,shade*.91)
     }
    }
    if(t<.59)shoot(attach,vec,shade)
   }
  }else spray(branchBase,axis,reach*.69,1.26+rand()*.55,shade,1)
 }
 if(close)for(let i=0;i<12;i++){
  const t=.085+rand()*start,base=stem(t)
  const end=base.clone().add(new V(cos(i*13),rand()*.6-.4,sin(i*13)).multiplyScalar(.16+rand()*.48))
  tube([base,end],.045,.009,5,.63)
 }
 return [wood.finish(),needles.finish(),close?tips.finish():null,close?sprigs.finish():null]
}

export function plantForest({clearing,shadeRoots,trail,atlas,scene,bark,barkN,branch,ground,shore,farBank,obstacles}){
 let seed=2397
 const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const groups=new Map()
 const trunk=new T.MeshStandardMaterial({map:bark,normalMap:barkN,vertexColors:true})
 bark.repeat.set(1,5);barkN.repeat.copy(bark.repeat)
 const canopy=new T.MeshLambertMaterial({map:branch,side:T.DoubleSide,alphaTest:.43,vertexColors:true})
 const newGrowth=new T.MeshLambertMaterial({color:0x798840,side:T.DoubleSide,vertexColors:true})
 const detail=new T.MeshLambertMaterial({map:atlas.map,alphaMap:atlas.alphaMap,alphaTest:.285,vertexColors:true,side:T.DoubleSide,color:new T.Color(1.56,1.72,1.15)})
 const wind={value:0}
 canopy.onBeforeCompile=s=>{
  s.uniforms.wind=wind
  s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float phase=dot(instanceMatrix[3].xz,vec2(.38,.17))+wind;
    transformed.x+=pow(position.y/12.,2.)*.052*sin(phase);
    transformed.y+=uv.x*uv.x*.027*sin(phase*1.6+position.y*1.7);
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float againstSun=max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction));
   outgoingLight+=diffuseColor.rgb*(vec3(.28,.38,.23)+vec3(.86,.91,.44)*pow(againstSun,3.));
   #include <opaque_fragment>
  `)
 }
 detail.onBeforeCompile=canopy.onBeforeCompile
 function plant(x,z,h,near){
  const index=(near?0:6)+Math.floor(rand()*(near?6:3))
  const a=rand()*PI*2,w=h/12*(.85+rand()*.25)
  const matrix=new T.Matrix4().makeRotationY(a).scale(new V(w,h/12,w))
  const color=new T.Color().setHSL(.18+rand()*.19,.055+rand()*.17,.53+rand()*.26)
  if(clearing(x,z,1.6)||(z< -29&&z> -36&&Math.abs(x-trail(z))<3.6))return
  if(z< -51&&z> -86&&Math.abs(x-trail(z))<3.3)return
  shadeRoots(x,z,w)
  const bury=near?.17:Math.max(.27,.48*w)+.78*T.MathUtils.smoothstep(Math.abs(z),36,63)
  const base=Math.min(ground(x,z),ground(x+.18*w,z),ground(x-.18*w,z),ground(x,z-.27*w),ground(x,z+.27*w))
  matrix.setPosition(x,base-bury,z)
  if(!groups.has(index))groups.set(index,[])
  groups.get(index).push([matrix,color])
  if(near||(z<32&&z> -37&&x> -17&&x<29))obstacles.push([x,z,w*.225+.205])
 }
 for(const tree of [[-3.85,-12,11],[-3.25,18,17],[-4.9,-25,15],[17,-17,15],[16.8,19,12],[-6.5,-1.6,12],[-6.1,8,18],[-5.3,-8,13],[-6.1,-17,18]])plant(...tree,true)
 for(let i=0;i<185;i++){
  const x=rand()*46-17,z=rand()*49-25
  if((x> -6.8&&x<19.6)||(z>10&&z<14&&x<0))continue
  if(obstacles.some(([a,b])=>Math.hypot(x-a,z-b)<2.42))continue
  plant(x,z,7+rand()*13,true)
 }
 for(let i=0;i<850;i++){
  const x=rand()*88-39,z=rand()*100-59
  if(x> -18&&x<30&&z> -25&&z<24)continue
  if(x>shore(z)-.45&&x<farBank(z)+.45)continue
  if(Math.abs(x-trail(z))<1.6)continue
  if(Math.abs(x)<4&&z> -33&&z<0)continue
  plant(x,z,5+rand()*(z< -32?9:15),false)
 }
 for(let i=0;i<302;i++){
  const z=i%4?27+rand()*60:-42-rand()*44
  const x=i%7<3?shore(z)-.64-rand()*17:farBank(z)+.75+rand()*19
  if(Math.abs(x-trail(z))<1.6||ground(x,z)<-.1)continue
  plant(x,z,7+rand()*13,false)
 }
 // Screen the cottage from the first stretch. The path slips past
 // the right-hand shoulder of these two firs at the turn.
 plant(-4.97,-25.8,12,true)
 plant(-6.17,-26.86,15,true)
 // The pass is now walkable. Frame it with small groups on the uphill
 // side and leave gaps between the riverside firs for the mountain view.
 for(const [z,offset,height] of [
  [-53,-4.7,11],[-54.6,-6.9,8],[-57,4.3,12],[-58,-5.7,14],
  [-60.5,-4.2,9],[-61.8,-8.3,13],[-64.5,5.6,10],[-65,-4.8,12],
  [-67,-6.4,15],[-68.7,-4,8],[-71,-6.2,13],[-74,-4.2,10]
 ])plant(trail(z)+offset,z,height,false)
 for(let i=0;i<38;i++){
  const z=-59-rand()*25
  plant(trail(z)-7.8-rand()*12,z,6+rand()*13,false)
 }
 // Shelter the path beyond the kite flight while keeping the river in view.
 for(const [z,offset,h] of [
  [-76.2,-5.1,12],[-77.8,5.2,13],[-80,-4.8,8],[-82,6.7,11],[-85,-4.2,12],
  [-86.7,-1.9,10],[-87.8,2.7,9],[-89,1,13],[-90,-5,16],[-91,4,15]
 ])plant(trail(z)+offset,z,h,false)
 for(const [index,trees] of groups){
  const [wood,sprays,tips,sprigs]=buildTree(index,index<6)
  for(const [geo,material] of [[wood,trunk],[sprays,canopy],[tips,newGrowth],[sprigs,detail]]){
   if(!geo)continue
   const m=new T.InstancedMesh(geo,material,trees.length)
   trees.forEach(([matrix,color],i)=>{
    m.setMatrixAt(i,matrix)
    if(material!==trunk)m.setColorAt(i,color)
   })
   m.castShadow=m.receiveShadow=true
   if(material===newGrowth||material===detail){
    m.layers.set(1)
    m.userData.range=material===newGrowth?14:32
   }
   if(material===detail)m.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,alphaMap:atlas.alphaMap,alphaTest:.45})
   if(material===canopy)m.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:branch,alphaTest:.5})
   scene.add(m)
  }
 }
 return time=>{wind.value=time*.93}
}
