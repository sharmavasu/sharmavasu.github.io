import * as T from './three.module.js'

// Three culls an InstancedMesh as one large object. Group its instances into
// small spatial cells so a single visible grass blade won't draw the valley.
function indexBatch(mesh){
 const matrix=new T.Matrix4(),bounds=new T.Box3(),byCell=new Map()
 const {geometry,instanceMatrix,instanceColor}=mesh
 geometry.computeBoundingBox()
 const matrices=instanceMatrix.array.slice(),colors=instanceColor?.array.slice()
 const cellSize=geometry.boundingBox.max.y>3?9:4
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,matrix)
  const key=Math.floor(matrix.elements[12]/cellSize)*1000+Math.floor(matrix.elements[14]/cellSize)
  if(!byCell.has(key))byCell.set(key,{box:new T.Box3(),items:[]})
  const cell=byCell.get(key)
  cell.items.push(i)
  cell.box.union(bounds.copy(geometry.boundingBox).applyMatrix4(matrix))
 }
 const cells=[...byCell.values()]
 const pos=new Float32Array(matrices.length),tints=colors&&new Float32Array(colors.length)
 let index=0
 for(const cell of cells){
  cell.box.expandByScalar(.29)
  cell.mirror=cell.box.clone()
  cell.mirror.min.y=-.44-cell.box.max.y
  cell.mirror.max.y=-.44-cell.box.min.y
  cell.start=index
  for(const i of cell.items){
   pos.set(matrices.subarray(16*i,16*i+16),16*index)
   if(colors)tints.set(colors.subarray(3*i,3*i+3),3*index)
   index++
  }
  cell.end=index
  cell.visible=true
  delete cell.items
 }
 mesh.frustumCulled=false
 instanceMatrix.setUsage(T.DynamicDrawUsage)
 if(colors)instanceColor.setUsage(T.DynamicDrawUsage)
 return (frustum,camera,reflect)=>{
  let changed=false
  for(const cell of cells){
   const near=!mesh.userData.range||cell.box.distanceToPoint(camera.position)<mesh.userData.range
   const visible=!frustum||near&&(frustum.intersectsBox(cell.box)||
     (reflect&&mesh.layers.isEnabled(0)&&frustum.intersectsBox(cell.mirror)))
   if(visible!==cell.visible)changed=true
   cell.visible=visible
  }
  if(!changed)return
  let n=0
  for(const {visible,start,end} of cells){
   if(!visible)continue
   instanceMatrix.array.set(pos.subarray(start*16,end*16),n*16)
   if(colors)instanceColor.array.set(tints.subarray(start*3,end*3),n*3)
   n+=end-start
  }
  mesh.count=n
  instanceMatrix.needsUpdate=true
  if(colors)instanceColor.needsUpdate=true
 }
}

export function visibility(scene,camera,river){
 const batches=[]
 camera.layers.enable(1)
 function register(object){
  if(object.isInstancedMesh&&object.count>1)batches.push(indexBatch(object))
 }
 scene.traverse(register)
 // Later batches join the same culling pass without reindexing clipped meshes.
 scene.addEventListener('childadded',event=>{
  const mesh=event.child
  if(mesh.isInstancedMesh)queueMicrotask(()=>{register(mesh);previous.elements.fill(0)})
 })
 const frustum=new T.Frustum(),vp=new T.Matrix4(),previous=new T.Matrix4()
 const segments=[]
 river.updateMatrixWorld()
 const p=river.geometry.attributes.position
 for(let i=0;i<p.count;i+=32){
  const bounds=new T.Box3(),v=new T.Vector3()
  for(let j=i;j<Math.min(i+34,p.count);j++)bounds.expandByPoint(v.fromBufferAttribute(p,j))
  segments.push(bounds.applyMatrix4(river.matrixWorld))
 }
 const renderReflection=river.onBeforeRender
 let last=-1,time=0,moved=false,first=true
 river.onBeforeRender=function(...args){
  if(!moved&&time-last<.065)return
  renderReflection.apply(this,args)
  last=time
 }
 return (seconds,bakeShadows)=>{
  time=seconds
  camera.updateMatrixWorld()
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  moved=!vp.equals(previous)
  // A shadow refresh also needs trees behind the player. Restore the full
  // instance lists for one frame, then cull again even if the camera is still.
  if(first){first=false;return}
  if(bakeShadows){
   for(const update of batches)update(null,camera,false)
   previous.elements.fill(0)
   return false
  }
  if(!moved)return false
  previous.copy(vp)
  frustum.setFromProjectionMatrix(vp)
  river.visible=segments.some(b=>frustum.intersectsBox(b))
  for(const update of batches)update(frustum,camera,river.visible)
  return true
 }
}
