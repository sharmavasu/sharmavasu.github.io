import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync,readFileSync} from 'node:fs'
import {chooseQuality,openingPacks,groundCover,modes,modelPath,startupFiles,unpack,trees,grove} from '../forest-assets.js'
import {readPack,fetchPack} from '../opening.js'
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
test('the unpacked fallback assets fit the per-mode download budgets',t=>{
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
 const shared=startupFiles('compact')
 for(const mode of modes){
  const files=startupFiles(mode)
  assert.equal(openingPacks(mode)[0],'opening')
  assert.ok(shared.includes('forest/optimized/bengal.glb.gz'))
  assert.ok(!files.some(url=>/study|freiburg|canopy.mp3/.test(url)))
  for(const name of ['fern_02','shrub_03']){
   assert.ok(groundCover(mode).includes(name))
   assert.ok(files.includes(modelPath(name,mode)))
  }
 }
})

test('initial forest packs cover every required file and stay within budget',async t=>{
 const packs=new Map()
 for(const [name,limit] of [['opening',3300000],['nearby',1150000]]){
  const raw=bytes('forest/optimized/'+name+'.pack.gz')
  t.diagnostic(name+' = '+raw.length+' bytes')
  assert.ok(raw.length<limit)
  const data=new Uint8Array(gunzipSync(raw))
  packs.set(name,readPack(data.buffer))
  assert.throws(()=>readPack(data.buffer.slice(0,-4)))
 }
 for(const mode of modes){
  const pack=new Map(openingPacks(mode).flatMap(name=>[...packs.get(name)]))
  for(const url of startupFiles('compact'))assert.ok(pack.has(url),url)
  for(const name of mode==='compact'?[]:[...trees,...grove.slice(2)])assert.ok(pack.has(modelPath(name,'balanced')),name)
 }
 for(const name of ['bengal','welcome']){
  const getJson=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
  const reduced=getJson(Buffer.from(await packs.get('opening').get(modelPath(name,'balanced')).arrayBuffer()))
  const full=getJson(bytes(modelPath(name,'full')))
  for(const key of ['nodes','animations'])assert.deepEqual(reduced[key]?.map(v=>v.name),full[key]?.map(v=>v.name))
  const counts=g=>g.meshes.flatMap(m=>m.primitives.map(p=>g.accessors[p.indices].count))
  assert.deepEqual(counts(reduced),counts(full))
 }
})

test('a dropped opening transfer retries once before falling back',async t=>{
 const original=globalThis.fetch
 t.after(()=>{globalThis.fetch=original})
 let requests=0
 globalThis.fetch=async()=>{
  if(!requests++)throw new Error('Connection reset')
  return new Response(bytes('forest/optimized/opening.pack.gz'))
 }
 const assets=await fetchPack('opening')
 assert.equal(requests,2)
 assert.ok(assets.has('forest/optimized/bengal.glb.gz'))
})
