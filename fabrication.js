import * as T from './three.module.js'
import {mergeGeometries} from './BufferGeometryUtils.js'

export const V=(...a)=>new T.Vector3(...a)
export const steel=(color,metalness=.58,roughness=.36,extra={})=>
 new T.MeshStandardMaterial({color,metalness,roughness,...extra})
export const unlit=(color,extra={})=>new T.MeshBasicMaterial({color,...extra})
export function canvasMap(w,h,paint){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 paint(canvas.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}
export function grain(seed=19){
 return ()=> (seed=seed*16807%2147483647)/2147483647
}
// Build static parts in metres and batch by finish, keeping moving parts separate.
export function kit(parent){
 const pieces=new Map()
 function add(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  if(rx||ry||rz)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')))
  g.translate(x,y,z)
  if(!pieces.has(m))pieces.set(m,[])
  pieces.get(m).push(g.index?g.toNonIndexed():g)
 }
 function box(m,x,y,z,w,h,d,...rot){add(new T.BoxGeometry(w,h,d),m,x,y,z,...rot)}
 function pipe(m,a,b,r=.015,segments=12,r2=r){
  const p=V(...a),q=V(...b),d=q.clone().sub(p)
  const g=new T.CylinderGeometry(r2,r,d.length(),segments)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()))
  add(g,m,...p.lerp(q,.5).toArray())
 }
 function line(m,points,r=.015,n=18,segments=9){
  add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),n,r,segments,false),m)
 }
 function ring(m,x,y,z,r,t,...rot){add(new T.TorusGeometry(r,t,10,52),m,x,y,z,...rot)}
 function plate(m,points,uv){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv||[0,0,1,0,1,1,0,1],2))
  g.setIndex([0,1,2,0,2,3])
  g.computeVertexNormals();m.side=T.DoubleSide;add(g,m)
 }
 function finish(){
  for(const [material,parts] of pieces){
   const mesh=new T.Mesh(mergeGeometries(parts),material)
   mesh.castShadow=!material.isMeshBasicMaterial&&!material.transparent
   mesh.receiveShadow=true
   parent.add(mesh)
  }
  pieces.clear()
  return parent
 }
 return {add,box,pipe,line,ring,plate,finish}
}

export function shadeTexture(){
 return canvasMap(128,128,c=>{
  const grad=c.createRadialGradient(64,64,1,64,64,64)
  grad.addColorStop(0,'#000e');grad.addColorStop(.46,'#0008');grad.addColorStop(1,'#0000')
  c.fillStyle=grad;c.fillRect(0,0,128,128)
 })
}
export function rubberMap(){
 const rand=grain()
 const map=canvasMap(256,256,(c,w,h)=>{
  const image=c.createImageData(w,h)
  for(let i=0;i<image.data.length;i+=4){
   const grey=170+Math.floor(rand()*84)
   image.data.set([grey,grey,grey,255],i)
  }
  c.putImageData(image,0,0)
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(2,2)
 return map
}

// Elliptical body sections along X, with flatter tops for formed panels.
export function bodyShell(frames,exponent=.64){
 const pts=[],uv=[],faces=[],n=36
 const signed=x=>Math.sign(x)*Math.abs(x)**exponent
 frames.forEach(([x,y,z,ry,rz],i)=>{
  for(let j=0;j<n;j++){
   const a=j*Math.PI*2/n
   pts.push(x,y+ry*signed(Math.cos(a)),z+rz*signed(Math.sin(a)))
   uv.push(i/(frames.length-1),j/n)
   const k=i*n+j,l=i*n+(j+1)%n
   if(i)faces.push(k-n,l-n,k,l-n,l,k)
  }
 })
 for(let j=1;j<n-1;j++){
  const end=n*(frames.length-1)
  faces.push(0,j+1,j,end,end+j,end+j+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(faces);g.computeVertexNormals()
 return g
}
export function sidewall(text,radius,color){
 const map=canvasMap(512,512,c=>{
  c.translate(256,256)
  c.font='900 30px Arial';c.textAlign='center';c.fillStyle=color
  for(const flip of [0,Math.PI]){
   c.save();c.rotate(flip-.08*(text.length-1))
   for(const letter of text){
    c.fillText(letter,0,-181)
    c.rotate(.16)
   }
   c.restore()
  }
 })
 return [new T.PlaneGeometry(radius*2,radius*2),unlit(0xffffff,{map,alphaTest:.45})]
}
