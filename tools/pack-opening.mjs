// Same dependencies as pack-forest.mjs. The large meshes stay intact on
// disk. Save a low-detail first pass using the same nodes and transforms.
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {trees,grove,maskPath,modelPath,startupFiles} from '../forest-assets.js'
import {strict as assert} from 'node:assert'
const require=createRequire(import.meta.url)
const {NodeIO}=require('@gltf-transform/core')
const {ALL_EXTENSIONS,EXTMeshoptCompression,EXTTextureWebP}=require('@gltf-transform/extensions')
const {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier}=require('meshoptimizer')
const {simplify,reorder}=require('@gltf-transform/functions')
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
 'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder
})
function webp(input,width,quality){
 return execFileSync('cwebp',['-quiet','-resize',String(width),'0','-q',String(quality),'-o','-','--','-'],{input})
}
async function model(name){
 const doc=await io.read('forest/'+name+'.glb')
 const root=doc.getRoot()
 const signature=()=>root.listNodes().map(node=>[node.getName(),node.getMatrix(),node.getMesh()?.listPrimitives().length])
 const original=signature()
 for(const t of root.listTextures()){
  const n=t.getName()
  const width=name==='bengal'?(n==='diffuse'?1536:n==='normal'?1024:512):n.includes('diff')?320:96
  t.setImage(webp(t.getImage(),width,name==='bengal'?85:68)).setMimeType('image/webp')
 }
 if(root.listTextures().length)doc.createExtension(EXTTextureWebP).setRequired(true)
 if(name==='bengal'||name==='welcome')await doc.transform(reorder({encoder:MeshoptEncoder}))
 else await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:.055,error:.018}))
 assert.deepEqual(signature(),original)
 doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER})
 return Buffer.from(await io.writeBinary(doc))
}
function write(name,entries){
 const header=Buffer.from(JSON.stringify(entries.map(([file,bytes])=>[file,bytes.length])))
 const length=Buffer.alloc(4)
 length.writeUInt32LE(header.length)
 const packed=gzipSync(Buffer.concat([length,header,...entries.map(([,bytes])=>bytes)]),{level:9})
 writeFileSync('forest/optimized/'+name+'.pack.gz',packed)
 console.log(name,packed.length)
}
const base=[]
for(const file of startupFiles('compact')){
 let bytes=readFileSync(file.split('?')[0])
 if(file.endsWith('.gz'))bytes=gunzipSync(bytes)
 if(file.endsWith('/bengal.glb.gz'))bytes=await model('bengal')
 if(file.endsWith('/welcome.glb.gz'))bytes=await model('welcome')
 if(file.includes('/mips/')&&file.endsWith('.webp')&&!/fir|branch/.test(file)){
  const src=file.split('/').pop().replace('.webp','.jpg')
  bytes=webp(readFileSync('forest/'+src),512,67)
 }
 base.push([file,bytes])
}
write('opening',base)
const extra=[]
for(const name of [...trees,...grove.slice(2)]){
 extra.push([modelPath(name,'balanced'),await model(name)])
 if(trees.slice(1).includes(name)||name===grove[2]){
  extra.push([maskPath(name,'balanced'),webp(readFileSync('forest/'+name+'-alpha.jpg'),512,74)])
 }
}
write('nearby',extra)
