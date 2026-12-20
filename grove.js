import {grove,maskPath,loadPlant} from './forest-assets.js?v=66'
import {MeshoptDecoder} from './meshopt_decoder.mjs'
import {loadAsset} from './assets.js'
import * as T from './three.module.js'
import {GLTFLoader} from './GLTFLoader.js'
import {clearing,trailDistance} from './terrain.js?v=66'

const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function plant(name,index,quality){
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
 return Promise.all(grove.map((name,i)=>plant(name,i,quality).catch(error=>{
  console.warn('Skipping '+name,error)
  return []
 }).finally(loaded)))
}
export function populate({scene,ground,shore,farBank,trail,rand,add,batch},groups){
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
 // Tall cover at the launch site, then lower plants along the landing corridor.
 for(let i=0;i<40;i++){
  grow(i%3?shrub:fern,-4.14+rand()*2.36,-22.18+rand()*.88,3.48+rand()*1.88,-.04)
 }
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

 // Small airborne particles catch the sun, drifting above the water and grass.
 const positions=[]
 for(let i=0;i<240;i++)positions.push(rand()*17-6,rand()*6+.15,rand()*40-30)
 const motes=new T.BufferGeometry()
 motes.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const dust=new T.Points(motes,new T.PointsMaterial({size:.013,color:0xffefb0,transparent:true,opacity:.53,depthWrite:false,blending:T.AdditiveBlending}))
 dust.material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace(
    '#include <logdepthbuf_vertex>', 'gl_PointSize = min(gl_PointSize, 7.);\n#include <logdepthbuf_vertex>')
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\n diffuseColor.a *= 1.-smoothstep(0.,.5,length(gl_PointCoord-.5));')
 }
 scene.add(dust)
 return (time,t)=>{
  wind.value=time
  const hit=Math.max(0,t-.29)
  disturbance.value=hit>0?1.32*Math.sin(hit*9)*Math.exp(-hit*3.4):0
  dust.position.set(Math.sin(time*.25)*.58,Math.cos(time*.43)*.26,8*Math.sin(time*.009))

 }
}
