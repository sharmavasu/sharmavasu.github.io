import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../three.module.js'
import {cut,assess,spec,tubeGeometry} from '../notch.js'

test('machined surface lies on the sloping post at both wall radii',()=>{
 const a=spec.lean*Math.PI/180
 for(const radius of [18,20])for(let i=0;i<360;i++){
  const y=radius*Math.cos(i),z=radius*Math.sin(i)
  const x=cut(y,z,spec.diameter,spec.lean)
  assert.ok(Math.abs(Math.hypot(x*Math.cos(a)+y*Math.sin(a),z)-26)<1e-9)
 }
})
test('only a matching jig passes at whole degrees and even diameters',()=>{
 const fits=[]
 for(let d=42;d<=82;d+=2)for(let a=0;a<=45;a++)if(assess(d,a).fits)fits.push([d,a])
 assert.deepEqual(fits,[[52,24]])
 assert.ok(assess(44,24).excess>0)
 assert.ok(assess(64,24).gap>0)
})
test('reshaping the hollow brace preserves the other end and produces valid normals',()=>{
 const {geometry,shape}=tubeGeometry(T)
 const p=geometry.attributes.position
 const start=p.getX(0),edge=p.getX(1)
 shape(44,45)
 assert.equal(p.getX(0),start)
 assert.notEqual(p.getX(1),edge)
 assert.ok(geometry.attributes.normal.array.every(Number.isFinite))
 assert.ok(geometry.attributes.normal.getY(0)>.9)
})

test('garage and bench share a compatible side brace',async t=>{
 const {garage}=await import('../garage.js')
 const {fixture}=await import('../fixture.js')
 // The headless check only needs mesh data, so skip material artwork.
 const gradient={addColorStop(){}}
 const context=new Proxy({
  createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
  createImageData:()=>({data:[]}),getImageData:()=>({data:[]})
 },{get:(target,key)=>target[key]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>context})}
 t.after(()=>{delete globalThis.document})
 const room=garage({}),bench=fixture(room.env)
 bench.shape(52,24)
 room.shape(52,24)
 assert.equal(room.brace.geometry,room.guide.geometry)
 assert.ok(room.scene.children.length>10)
 room.scene.traverse(mesh=>{
  if(mesh.geometry){
   mesh.geometry.computeBoundingSphere()
   assert.ok(Number.isFinite(mesh.geometry.boundingSphere.radius))
  }
 })
})
