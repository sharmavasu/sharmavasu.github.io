import {groundCover,maskPath,loadPlant} from './forest-assets.js?v=66'
import {MeshoptDecoder} from './meshopt_decoder.mjs'
import {loadAsset} from './assets.js'
import * as T from './three.module.js'
import {GLTFLoader} from './GLTFLoader.js'
import {clearing,trailDistance} from './terrain.js?v=66'

const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export async function plant(name,index,quality){
 const [{scene},alpha]=await Promise.all([loadPlant(gltf,name,quality),
  index<3?loadAsset(new T.TextureLoader(),maskPath(name,quality)):null])
 if(alpha)alpha.flipY=false
 return scene.children.map(mesh=>{
  const material=mesh.material
  if(alpha){
   material.alphaMap=alpha
   material.alphaTest=.36
   material.side=T.DoubleSide
  }
  material.map.anisotropy=8
  if(alpha)alpha.anisotropy=8
  material.metalness=0
  return mesh
 })
}

export function loadGrove(quality,loaded){
 return Promise.all(groundCover(quality).map((name,i)=>plant(name,i,quality).catch(error=>{
  console.warn('Skipping '+name,error)
  return []
 }).finally(loaded)))
}
export function populate({scene,sun,sunlight,ground,upgrades,shore,farBank,trail,rand,add,batch},groups){
 const disturbance={value:0},wind={value:0}
 const [fern,shrub,nettle,moss,roots,log]=groups.map((group,index)=>group.map(mesh=>{
  const m=batch(mesh.geometry,mesh.material,320)
  // Keep shrubs and boulders in the river, skip tiny fern fronds,
  // nettles and roots in its secondary view.
  if(index===0||index===2||index===4)m.layers.set(1)
  if(index===0||index===2)m.userData.range=24
  if(mesh.material.alphaMap){
   mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.disturbance=disturbance
    shader.uniforms.wind=wind
    shader.vertexShader='uniform float disturbance,wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 delta=instanceMatrix[3].xz-vec2(-3.12,-21.86);
      float bend=disturbance*(1.-smoothstep(.2,1.75,length(delta)));
      transformed.x+=position.y*bend*(delta.x+.2);
      transformed.z+=position.y*bend*.65;
      transformed.y-=position.y*abs(bend)*.43;
      transformed.z+=position.y*.023*sin(wind*1.58+delta.x+delta.y*.73+position.x*6.);
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float through=max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction));
      outgoingLight+=diffuseColor.rgb*vec3(.45,.51,.16)*(.27+.9*through);
      #include <opaque_fragment>
    `)
   }
  }
  // The object retains its transform, instance buffers and wind shader.
  const item=groups[index].indexOf(mesh)
  upgrades[index]??=[]
  upgrades[index].push(fine=>{
   const next=fine[item]
   if(!next)return
   m.geometry.dispose()
   m.geometry=next.geometry
   const material=m.material
   for(const channel of ['map','normalMap','roughnessMap','alphaMap']){
    if(next.material[channel])material[channel]=next.material[channel]
   }
   if(m.customDepthMaterial)m.customDepthMaterial.alphaMap=material.alphaMap
   material.needsUpdate=true
  })
  if(mesh.material.alphaMap){
   m.customDepthMaterial=new T.MeshDepthMaterial({alphaMap:mesh.material.alphaMap,alphaTest:.43,depthPacking:T.RGBADepthPacking})
  }
  return m
 }))
 function grow(species,x,z,size,dy=0,angle=rand()*6.28){
  if(!species.length){rand();rand();rand();return}
  const choice=species[Math.floor(rand()*species.length)]
  const color=new T.Color().setScalar(.75+rand()*.62)
  const height=size*(.84+.27*rand())
  if(z< -22.5){
   // Use the actual footprint of each streamed mesh. A large moss
   // rock can extend two metres from its centre after rotation.
   const geo=choice.geometry
   if(!geo.boundingSphere)geo.computeBoundingSphere()
   const {center,radius}=geo.boundingSphere
   const reach=size*(radius+Math.hypot(center.x,center.z))
   if(clearing(x,z,reach)||trailDistance(x,z)<1.14+reach)return
  }
  add(choice,x,ground(x,z)+dy,z,size,height,size,angle,color)
 }
 if(groups.length>2){
  // Rhizomes spread in uneven patches, with a margin of bare soil on the path.
  for(let i=0;i<116;i++){
   const z=24-rand()*54
   const x=i%5===0?farBank(z)+rand()*3:i%4===0?shore(z)-.35:-1.56-rand()*5
   const species=[fern,shrub,nettle,fern][i%4]
   for(let k=0;k<5;k++){
    const a=x+rand()*2.2-1.1,b=z+rand()*2.6-1.3
    if(Math.abs(a-trail(b))<1.13||ground(a,b)<-.12)continue
    grow(species,a,b,(species===nettle?2.5:1)*(.7+rand()*1.45),-.038)
   }
  }
 }
 // Tall cover at the launch site, then lower plants along the landing corridor.
 for(let i=0;i<40;i++){
  grow(i%3?shrub:fern,-4.14+rand()*2.36,-22.18+rand()*.88,3.48+rand()*1.88,-.04)
 }
 if(groups.length>2){
  for(let i=0;i<42;i++){
   const z=8-rand()*40
   const x=i%3===0?-2.3-rand()*2.4:i%2?shore(z):farBank(z)
   grow(moss,x,z,.12+rand()**2*(x<0?.86:.57),-.09)
  }
  grow(roots,-1.9,-6.45,1.12,.01,-.44)
  grow(roots,-1.96,-14.3,.94,.018,1.1)
  grow(roots,-2.08,1.45,1.32,.016,-.2)
  grow(log,-2.17,-10.4,1.01,-.035,1.22)
  grow(log,1.67,-15.4,.71,-.02,1.3)
 }
 // Keep the grains in world space. The same canopy shadows used for
 // the shafts of sunlight decide which grains glint as they drift.
 const positions=[],seeds=[]
 for(let i=0;i<1240;i++){
  const z=26-rand()*126,x=trail(z)+rand()*15-6.7
  if(clearing(x,z,1.35))continue
  positions.push(x,Math.max(0,ground(x,z))+.38+rand()*4.6,z)
  seeds.push(rand()*6.283,rand())
 }
 const motes=new T.BufferGeometry()
 motes.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 motes.setAttribute('seed',new T.Float32BufferAttribute(seeds,2))
 const clock={value:0},shadows={value:null},pixelScale={value:1}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const dust=new T.Points(motes,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{clock,shadows,pixelScale,toShadow:{value:sun.shadow.matrix},lightDir:{value:sunlight}},
  vertexShader:`
   #include <packing>
   uniform float clock,pixelScale;
   uniform vec3 lightDir;
   uniform mat4 toShadow;
   uniform sampler2D shadows;
   attribute vec2 seed;
   varying float shine;
   void main(){
    float a=seed.x+clock*(.31+.21*seed.y);
    vec3 p=position+vec3(.66*sin(a)+.21*sin(clock*.36+position.z),
      .17*cos(1.26*a)+.064*sin(2.3*a),.37*sin(a*.72+seed.x));
    vec3 delta=p-cameraPosition;
    float d=max(.01,length(delta));
    float backlight=pow(max(0.,dot(delta/d,lightDir)),3.);
    vec3 uv=(toShadow*vec4(p,1.)).xyz;
    float lit=1.;
    if(all(lessThan(abs(uv-.5),vec3(.499)))){
     float depth=unpackRGBAToDepth(texture2D(shadows,uv.xy));
     lit=smoothstep(-.002,.002,depth-uv.z);
    }
    float glint=pow(.5+.5*sin(a*2.7+position.y),5.);
    float fade=smoothstep(.6,1.7,d)*(1.-smoothstep(7.,18.,d));
    shine=fade*(.12+lit*(.46+1.3*backlight))*(.36+glint*1.4);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    gl_PointSize=pixelScale*clamp((11.+14.*seed.y)/d,2.,8.);
   }`,
  fragmentShader:`
   varying float shine;
   void main(){
    vec2 q=gl_PointCoord-.5;
    float r=dot(q,q);
    float mote=exp(-r*44.)+.15*exp(-r*13.);
    gl_FragColor=vec4(1.,.84,.47,shine*mote);
   }`
 }))
 dust.layers.set(1)
 dust.onBeforeRender=renderer=>{
  shadows.value=sun.shadow.map?.texture||null
  pixelScale.value=renderer.getPixelRatio()
 }
 scene.add(dust)
 return (time,t)=>{
  wind.value=time
  if(!reduced)clock.value=time
  const hit=Math.max(0,t-.29)
  disturbance.value=hit>0?1.32*Math.sin(hit*9)*Math.exp(-hit*3.4):0
 }
}
