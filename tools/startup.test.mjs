import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync,readFileSync} from 'node:fs'
import {chooseQuality,sharedFiles,groundCover,modes,modelPath,startupFiles,unpack,trees,grove} from '../forest-assets.js'
import {gunzipSync} from 'node:zlib'

const size=file=>statSync(new URL('../'+file,import.meta.url)).size
const bytes=file=>readFileSync(new URL('../'+file,import.meta.url))

test('the requested detail takes precedence over automatic selection',()=>{
 assert.equal(chooseQuality('',{},false),'balanced')
 assert.equal(chooseQuality('',{connection:{saveData:true}},false),'compact')
 assert.equal(chooseQuality('',{connection:{effectiveType:'3g'}},false),'compact')
 assert.equal(chooseQuality('',{},true),'compact')
 assert.equal(chooseQuality('?quality=full',{},true),'full')
 assert.equal(chooseQuality('?quality=balanced',{deviceMemory:2},true),'balanced')
})

function payload(quality){
 return startupFiles(quality).reduce((sum,file)=>sum+size(file),0)
}
test('the public script bundle matches the sources',async()=>{
 const {execFileSync}=await import('node:child_process')
 execFileSync(process.execPath,['tools/build-site.mjs','--check'],{cwd:new URL('../',import.meta.url)})
})
test('the installed startup assets fit the per-mode download budgets',t=>{
 for(const [quality,limit] of [['compact',7000000],['balanced',21500000],['full',120000000]]){
  const actual=payload(quality)
  t.diagnostic(quality+' assets = '+actual+' bytes')
  assert.ok(actual<limit,quality+' assets exceed '+limit+' bytes')
 }
})
test('the sign and tiger are lossless under either gzip delivery method',async()=>{
 for(const name of ['bengal','welcome']){
  const raw=bytes(modelPath(name,'full')),compressed=bytes(modelPath(name,'balanced'))
  for(const data of [raw,compressed])assert.deepEqual(Buffer.from(await unpack(new Response(data))),raw)
 }
})
test('compressed foliage includes the correct model and its textures',()=>{
 for(const name of [...trees,...grove]){
  const glb=gunzipSync(bytes(modelPath(name,'balanced')))
  assert.equal(glb.readUInt32LE(8),glb.length)
  const json=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
  assert.ok(json.images.every(image=>image.mimeType==='image/webp'))
  const original=bytes(modelPath(name,'full'))
  const source=JSON.parse(original.subarray(20,20+original.readUInt32LE(12)))
  const triangles=doc=>doc.meshes.flatMap(m=>m.primitives.map(p=>doc.accessors[p.indices].count/3))
  assert.deepEqual(triangles(json),triangles(source))
 }
})

test('the picker warms only shared resources and defers later chapters',()=>{
 const shared=sharedFiles()
 assert.ok(shared.includes('forest/optimized/bengal.glb.gz'))
 for(const mode of modes){
  const files=startupFiles(mode)
  assert.ok(shared.every(file=>files.includes(file)))
  assert.ok(!files.some(url=>/study|freiburg|canopy.mp3/.test(url)))
  for(const name of ['fern_02','shrub_03']){
   assert.ok(groundCover(mode).includes(name))
   assert.ok(files.includes(modelPath(name,mode)))
  }
 }
})
