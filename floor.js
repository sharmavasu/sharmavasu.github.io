import * as T from './three.module.js'

export function details({clearing,ground,trail,rand,batch,add,stone,stoneN}){
 const stones=[]
 for(let k=0;k<5;k++){
  const geo=new T.IcosahedronGeometry(1,4)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   const r=1+.1*Math.sin(x*4+y*3+k)*Math.sin(z*5+k)+.034*Math.sin(y*9+z*7)
   pos.setXYZ(i,x*r,Math.min(y*r,.62+.058*Math.sin(x*4+k+z)),z*r)
  }
  geo.computeVertexNormals()
  stones.push(batch(geo,new T.MeshStandardMaterial({map:stone,normalMap:stoneN,color:0x999a96,roughness:.46}),40))
 }
 for(let i=0;i<23;i++){
  const x=.94+i*.68,z=12.6+.55*Math.sin(x*.44)+rand()*.39-.2
  const size=.34+rand()*.26
  add(stones[i%5],x,Math.max(-.27,ground(x,z)-.07),z,size,.19+rand()*.1,size*.84,rand()*6)
 }
 // Bent leaves and small pieces of shale interrupt the soil between plants.
 const leaf=new T.BufferGeometry()
 const pos=[],uv=[],faces=[]
 for(let i=0;i<=14;i++){
  const t=i/14,w=Math.sin(Math.PI*t)**.73*(.173+.095*t)*(i%2?.86:1)
  for(let j=-1;j<=1;j++){
   const k=pos.length/3
   pos.push(t-.5,.04*Math.sin(t*9)+.11*t*t+Math.abs(j)*w*(.4+.19*j),w*j+.026*Math.sin(4*t))
   uv.push(t,j*.5+.5)
   if(i&&j>-1)faces.push(k-4,k-3,k,k,k-1,k-4)
  }
 }
 leaf.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 leaf.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 leaf.setIndex(faces)
 leaf.computeVertexNormals()
 const dry=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.95,defines:{USE_UV:''}})
 dry.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float edge=abs(vUv.y-.5);
   float rib=1.-smoothstep(.004,.034,edge);
   float vein=abs(fract(vUv.x*10.-edge*2.6)-.5);
   float freckle=fract(sin(dot(floor(vUv*vec2(48.,18.)),vec2(127.1,311.7)))*831.37);
   diffuseColor.rgb*=.54+.36*freckle+.43*rib+.29*(1.-smoothstep(.003,.09,vein))-.5*edge;
  `)
 }
 const leaves=batch(leaf,dry,5200)
 const gritMaterial=new T.MeshStandardMaterial({map:stone,normalMap:stoneN,color:0xffeed8})
 const grit=batch(new T.IcosahedronGeometry(1,1),gritMaterial,2800)
 for(const m of [grit,leaves]){m.layers.set(1);m.userData.range=16}
 for(let i=0;i<7120;i++){
  const z=i<5100?24-rand()*48:-24-rand()*18
  const x=i%4?trail(z)+(rand()-.5)*5.3:rand()*39-13
  const y=ground(x,z)
  if(clearing(x,z)||y<-.12)continue
  const a=rand()*6.28
  if(i%3===0){
   const r=.009+rand()**3*.042
   add(grit,x,y-.002,z,r,r*.62,r*1.34,a,new T.Color().setScalar(1.2+rand()*2.4))
  }else{
   if(Math.abs(x-trail(z))<.66&&rand()<.86)continue
   const r=.045+rand()*.097
   add(leaves,x,y+.004,z,r,r*.74,r,a,new T.Color().setHSL(.047+.085*rand(),.4+.26*rand(),.071+.165*rand()))
  }
 }
}
