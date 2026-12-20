import * as T from './three.module.js'
import {GLTFLoader} from './GLTFLoader.js'
import {MeshoptDecoder} from './meshopt_decoder.mjs'
import {trees,maskPath,loadPlant,loadPacked} from './forest-assets.js?v=66'
import {loadAsset} from './assets.js'

const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function treeModel(name,quality,fir){
 const [{scene},alpha]=await Promise.all([loadPlant(gltf,name,quality),
  name==='fir_tree_01'?fir.then(a=>a.alphaMap.clone()):loadAsset(new T.TextureLoader(),maskPath(name,quality))])
 alpha.flipY=false
 scene.traverse(m=>{
  if(!m.isMesh)return
  const mat=m.material
  if(mat.map)mat.map.anisotropy=8
  if(/twig|leaves/.test(mat.name)){
   alpha.wrapS=alpha.wrapT=T.RepeatWrapping
   alpha.offset.copy(mat.map.offset)
   alpha.repeat.copy(mat.map.repeat)
   mat.alphaMap=alpha
   mat.alphaTest=.37
   mat.side=T.DoubleSide
   mat.transparent=false
   mat.depthWrite=true
   mat.color.setRGB(1.27,1.32,1.04)
   m.customDepthMaterial=new T.MeshDepthMaterial({alphaMap:alpha,alphaTest:.45,depthPacking:T.RGBADepthPacking})
  }else{
   mat.color.setScalar(1.32)
   if(mat.normalMap)mat.normalMap.anisotropy=8
  }
  mat.metalness=0
  m.receiveShadow=m.castShadow=true
 })
 return scene
}

export async function firAtlas(quality){
 const loader=new T.TextureLoader()
 const [map,alphaMap]=await Promise.all(['forest/mips/fir.webp',maskPath('fir_tree_01',quality)].map(path=>loadAsset(loader,path)))
 map.colorSpace=T.SRGBColorSpace
 for(const texture of [map,alphaMap]){
  texture.flipY=false
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.anisotropy=8
 }
 return {map,alphaMap}
}

// The fir's main trunk ships without UVs. Project bark onto it in local
// metres, blending the three projections across bends and exposed roots.
function firBark(mesh,bark,barkN){
 const g=mesh.geometry
 const p=g.attributes.position
 const coords=new Float32Array(p.count*3)
 mesh.updateWorldMatrix(true,false)
 const q=new T.Vector3()
 for(let i=0;i<p.count;i++){
  q.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
  q.toArray(coords,3*i)
 }
 g.setAttribute('metres',new T.BufferAttribute(coords,3))
 const mat=new T.MeshStandardMaterial({roughness:.92,color:0xece5d9})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.bark={value:bark}
  shader.uniforms.relief={value:barkN}
  const varying='varying vec3 woodPoint,woodAxis;\n'
  shader.vertexShader=varying+'attribute vec3 metres;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   woodPoint=metres*.84;
   woodAxis=normal;
  `)
  shader.fragmentShader=varying+`
   uniform sampler2D bark,relief;
   vec3 projectBark(sampler2D tex){
    vec3 weights=pow(abs(woodAxis),vec3(4.));
    weights/=max(dot(weights,vec3(1.)),.0001);
    return weights.x*texture2D(tex,woodPoint.zy).rgb+
           weights.y*texture2D(tex,woodPoint.xz).rgb+
           weights.z*texture2D(tex,woodPoint.xy).rgb;
   }
  `+shader.fragmentShader.replace('#include <map_fragment>',`
   diffuseColor.rgb*=projectBark(bark);
  `).replace('#include <normal_fragment_maps>',`
   vec2 n=projectBark(relief).rg*2.-1.;
   vec3 tangent=normalize(cross(normal,viewMatrix[1].xyz));
   normal=normalize(normal+.52*(n.x*tangent+n.y*cross(tangent,normal)));
  `)
 }
 mesh.material=mat
}

// Keep individual bounds on detailed meshes. A turn toward the river
// should cull geometry in the grove behind the player.
export function loadWoodland(quality,loaded,fir){
 return Promise.all(trees.map(name=>treeModel(name,quality,fir).catch(error=>{
  console.warn('Skipping '+name,error)
  return null
 }).finally(loaded)))
}
export function woodland(scene,ground,obstacles,bark,barkN,atlas,sources){
 const maps=[bark,barkN].map(texture=>{
  const t=texture.clone()
  t.repeat.set(1,1)
  return t
 })
 function prepare(source){source?.traverse(m=>{
  if(m.isMesh&&m.material.name==='fir_tree_01_trunk_c')firBark(m,...maps)
  if(m.material?.name==='fir_tree_01_twig'){
   atlas.map.dispose()
   atlas.map.image=m.material.map.image
   atlas.map.needsUpdate=true
  }
 })}
 prepare(sources[0])
 const sites=[
  [[-3.25,.64,1.24],[-5.5,-10,.85],[-2.8,-15.5,1.07],[-9,6,1.18],
   [1.22,8.2,.95],[16.7,1.9,1.14],[18,-10,.93],[-4.5,15.2,1.05]],
  [[-5,4,1.23],[-9,-7.5,1.18],[-2.74,-5,.86],[-8,11.2,1.35],
   [15.9,-5,1.26],[16.2,14.8,.94],[22,2,1.37],[-3.8,-19.9,1.15]],
  [[-5.84,-3.8,1.42],[-12,5,1.32],[16,6.6,1.6],[20,-6,1.74],[-2.6,10.6,1.07],[-7,-16,1.7]],
  [[-2.48,2.3,.83],[-2.67,-9,1.1],[-3.2,-21.4,1.24],[-7,7.2,1.54],
   [1.53,-8.6,.79],[17,-2.4,1.18],[16,11,.72],[-1.67,15,1.14]]
 ]
 const planted=sites.map(()=>[])
 for(const [i,species] of sites.entries())for(const [j,[x,z,s]] of species.entries()){
  if(!sources[i])continue
  const tree=sources[i].clone()
  tree.position.set(x,ground(x,z)-(i===0?.21*s:.07),z)
  tree.scale.set(s*(.86+.12*(j%3)),s,s)
  tree.rotation.y=x*8.7-z*1.17
  scene.add(tree)
  planted[i].push(tree)
  if(i!==3)obstacles.push([x,z,(i===1?.45:.27)*s+.22])
 }
 // Clone the refined meshes at the very same sites. Never add a new
 // obstacle to a running game, even if a fallback was used on load.
 return async (i,quality)=>{
  if(!planted[i].length)return
  const source=await treeModel(trees[i],quality,Promise.resolve(atlas))
  if(i===0)prepare(source)
  for(const old of planted[i]){
   const fine=source.clone()
   fine.position.copy(old.position)
   fine.rotation.copy(old.rotation)
   fine.scale.copy(old.scale)
   scene.add(fine)
   scene.remove(old)
  }
  planted[i]=[]
  sources[i].traverse(m=>{
   if(m.isMesh){m.geometry.dispose();m.material.dispose()}
  })
  sources[i]=null
 }
}

export async function sign(scene,wood,grain,obstacles,ground){
 const {scene:marker}=await loadPacked(gltf,'welcome','forest/welcome.glb?v=40')
 const timber=new T.MeshStandardMaterial({map:wood,normalMap:grain,roughness:.88,color:0xcb9059,side:T.DoubleSide})
 const inlay=new T.MeshStandardMaterial({color:0xffe5af,roughness:.93,emissive:0x82683b,side:T.DoubleSide})
 const iron=new T.MeshStandardMaterial({color:0x574539,metalness:.38,roughness:.67})
 marker.traverse(m=>{
  if(!m.isMesh)return
  m.castShadow=m.receiveShadow=true
  if(!m.geometry.attributes.normal)m.geometry.computeVertexNormals()
  if(m.name==='Ivory'){m.material=inlay;return}
  if(m.name.startsWith('Pin')){m.material=iron;return}
  // Separate vertices at the sawn edges. Run grain along each timber.
  const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry
  g.computeVertexNormals()
  const p=g.attributes.position,normal=g.attributes.normal,uv=[]
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const side=Math.abs(normal.getX(i))>.65
   const end=Math.abs(normal.getY(i))>.65
   if(m.name.startsWith('Post'))uv.push((side?z:x)*1.16,y*.63)
   else uv.push(.56+(end?z:y)*.93,.49+(side?z:x)*.51)
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  m.geometry=g;m.material=timber
 })
 const x=-2.95,z=-2.84
 marker.position.set(x,ground(x,z)+1.34,z)
 marker.rotation.y=.52
 marker.rotation.z=-.014
 scene.add(marker)
 // Collide with the actual rotated timbers instead of the old path location.
 for(let i=-6;i<=6;i++){
  const p=marker.localToWorld(new T.Vector3(i*.16,0,-.085))
  obstacles.push([p.x,p.z,.245])
 }
}
