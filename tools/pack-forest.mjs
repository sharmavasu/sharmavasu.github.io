// Run at repository root with cwebp and Node 22.13 or later.
// deps=$(mktemp -d)
// npm install --prefix "$deps" @gltf-transform/{core,extensions,functions}@4.5.1 meshoptimizer@1.3.0
// NODE_PATH="$deps/node_modules" node tools/pack-forest.mjs
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {gzipSync,gunzipSync} from 'node:zlib'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {MeshoptDecoder} from '../meshopt_decoder.mjs'

const require=createRequire(import.meta.url)
const {NodeIO}=require('@gltf-transform/core')
const {reorder}=require('@gltf-transform/functions')
const {ALL_EXTENSIONS,EXTMeshoptCompression,EXTTextureWebP,KHRMeshQuantization}=require('@gltf-transform/extensions')
const {MeshoptEncoder}=require('meshoptimizer')
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
 'meshopt.encoder':MeshoptEncoder,
 'meshopt.decoder':MeshoptDecoder
})
const models=['fir_tree_01','fir_sapling_medium','pine_sapling_small','tree_small_02',
 'fern_02','shrub_03','nettle_plant','pine_roots','dead_tree_trunk','rock_moss_set_01']

function encodeTexture(texture){
 // The diffuse maps carry needle detail. Roughness needs far less spatial
 // resolution. Cutouts are independent, externally supplied alpha masks.
 const name=texture.getName()
 const [width,quality]=name.includes('rough')?[256,65]:name.includes('nor_gl')?[512,73]:[1024,76]
 const bytes=execFileSync('cwebp',['-quiet','-resize',String(width),'0','-q',String(quality),'-o','-','--','-'],{
  input:texture.getImage(),maxBuffer:4*1024*1024
 })
 texture.setImage(bytes).setMimeType('image/webp')
}
function describe(doc){
 return doc.getRoot().listNodes().map(node=>({
  name:node.getName(),matrix:node.getMatrix(),
  primitives:node.getMesh().listPrimitives().map(p=>({
   material:p.getMaterial().getName(),indices:p.getIndices().getCount(),vertices:p.getAttribute('POSITION').getCount()
  }))
 }))
}
async function pack(name){
 const src='forest/'+name+'.glb'
 const doc=await io.read(src)
 const original=describe(doc)
 const root=doc.getRoot()
 // The trees already have optimized index buffers.
 if(!doc.hasExtension('EXT_meshopt_compression')){
  await doc.transform(reorder({encoder:MeshoptEncoder}))
 }
 // Keep geometry in local coordinates because the understory instancer
 // reads the mesh directly, without the source node's scale or position.
 for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives()){
  const pos=p.getAttribute('POSITION').getArray()
  if(!(pos instanceof Float32Array))continue
  for(let i=0;i<pos.length;i++)pos[i]=Math.round(pos[i]*16384)/16384
  // Use normalized UVs only where wrapping or texture transforms aren't needed.
  // At 1024 pixels the largest possible sample shift is under 0.008 texel.
  const uv=p.getAttribute('TEXCOORD_0')
  if(uv.getArray().every(v=>v>=0&&v<=1)){
   uv.setArray(Uint16Array.from(uv.getArray(),v=>Math.round(v*65535))).setNormalized(true)
  }
 }
 doc.createExtension(KHRMeshQuantization).setRequired(true)
 doc.createExtension(EXTMeshoptCompression).setRequired(true)
  .setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER})
 doc.createExtension(EXTTextureWebP).setRequired(true)
 for(const texture of root.listTextures())encodeTexture(texture)
 const bytes=gzipSync(await io.writeBinary(doc),{level:9})
 const decoded=await io.readBinary(gunzipSync(bytes))
 assert.deepEqual(describe(decoded),original)
 assert.equal(decoded.getRoot().listTextures().length,root.listTextures().length)
 for(const texture of decoded.getRoot().listTextures()){
  assert.equal(texture.getMimeType(),'image/webp')
  assert.ok(texture.getSize()[0]>0)
 }
 writeFileSync('forest/optimized/'+name+'.glb.gz',bytes)
 const textureBytes=root.listTextures().reduce((sum,t)=>sum+t.getImage().length,0)
 console.log(name,statSync(src).size,'->',bytes.length,'bytes, including',textureBytes,'bytes of textures')
 return bytes.length
}
mkdirSync('forest/optimized',{recursive:true})
let sum=0
for(const model of models)sum+=await pack(model)
console.log('Total',sum,'bytes')
