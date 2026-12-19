import * as T from './three.module.js'
import {V,kit,steel,unlit,canvasMap} from './fabrication.js?v=48'

const {PI,sin,cos,abs}=Math
const cells=24
function canopy(){
 // Wrap both skins around an arched span. Rounded intakes, airfoil thickness,
 // stitched ribs and narrowing wing tips give the foil its inflated shape.
 const points=[],uv=[],faces=[]
 const n=cells*8,m=40
 for(let i=0;i<=n;i++){
  const u=i/n,s=2*u-1,a=1.29*s,puff=abs(sin(PI*cells*u))**.55
  const chord=.74-.29*s*s
  for(let j=0;j<=m;j++){
   const b=2*PI*j/m,v=.5-.5*cos(b)
   const height=chord*(.072*sin(b)*(1.3-v)+.061*sin(v*PI)+puff*(.016+.011*sin(b)))
   const r=1.05+height
   points.push(r*sin(a),r*cos(a)-.7+(.43-v)*chord*.57,(.46-v)*chord*.85-.24*s*s)
   uv.push(u,v)
   if(i&&j){
    const k=i*(m+1)+j
    faces.push(k-m-2,k-1,k,k-m-2,k,k-m-1)
   }
  }
 }
 for(let i of [0,n*(m+1)])for(let j=1;j<m-1;j++)faces.push(i,i+j,i+j+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(faces);g.computeVertexNormals()
 const map=canvasMap(1536,384,(ctx,w,h)=>{
  for(let i=0;i<cells;i++){
   const x=i*64,k=Math.min(i,cells-1-i)
   const base=k<3?'#122535':k===3?'#fff6d9':k<6?'#ffad20':'#fc3d11'
   ctx.fillStyle=base;ctx.fillRect(x,0,64,h)
   const fold=ctx.createLinearGradient(x,0,x+64,0)
   for(const [u,c] of [[0,'#240d0d99'],[.12,'#14040026'],[.54,'#ffffff32'],[.9,'#ffffff07'],[1,'#4d120d66']])fold.addColorStop(u,c)
   ctx.fillStyle=fold;ctx.fillRect(x,0,64,h)
   ctx.fillStyle='#f8f2d999';ctx.fillRect(x,0,2,h)
  }
  ctx.fillStyle='#111f32';ctx.fillRect(0,0,w,22)
  ctx.fillStyle='#fff7e6';ctx.fillRect(0,24,w,10)
  ctx.fillRect(0,h-8,w,8)
 })
 return new T.Mesh(g,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.78,emissiveMap:map,emissive:0x666666}))
}
function powerStation(scene){
 const stand=new T.Group(),drum=new T.Group()
 scene.add(stand);stand.add(drum)
 const {pipe,box,finish}=kit(stand)
 const dark=steel(0x263440,.48),steelGrey=steel(0xabb7bf,.54),paint=steel(0xe06a17,.34)
 const axle=kit(drum)
 const lamp=unlit(0xffc132)
 for(let i=0;i<6;i++)box(lamp,(i-2.5)*.12,-.36,.74,.09,.088,.015)
 axle.pipe(dark,[-.7,0,0],[.7,0,0],.41,54)
 for(let i=-17;i<=17;i++)axle.ring(steelGrey,i*.034,0,0,.41,.016,0,PI/2)
 for(const side of [-1,1]){
  const x=side*.68
  axle.pipe(paint,[x,0,0],[x+.078*side,0,0],.56,60)
  for(let i=0;i<8;i++){
   const a=i*PI/4
   axle.box(dark,x+.038*side,.56*cos(a),.56*sin(a),.078,.012,.084,a)
  }
  box(dark,side*.89,-.24,0,.23,1.26,1.14)
  box(steelGrey,side*.89,.4,0,.25,.052,1.17)
  pipe(dark,[x,-.5,.53],[side*.18,.65,.52],.063)
  pipe(steelGrey,[side*.16,.65,.52],[side*.16,.94,.52],.04)
  for(let z of [-.4,.4])pipe(dark,[side*.89,.42,z],[side*.89,.46,z],.052,6)
 }
 pipe(steelGrey,[-.21,.8,.48],[.21,.8,.48],.09,28)
 box(dark,0,-.44,.63,2.1,.7,.19)
 finish();axle.finish()
 return {stand,drum,lamp}
}

export function flightView(renderer){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,1000)
 cam.position.z=500
 const backdrop=new T.TextureLoader().load('./forest/freiburg.webp',texture=>{scene.background=texture})
 backdrop.colorSpace=T.SRGBColorSpace
 scene.background=new T.Color(0x357fce)
 const sun=new T.DirectionalLight(0xffe6bb,3.3)
 sun.position.set(-5,3,2);scene.add(sun,new T.HemisphereLight(0xf8fbff,0xd0c4af,2.05))
 const wing=new T.Group()
 wing.add(canopy());scene.add(wing)
 const {stand,drum,lamp}=powerStation(scene)
 const lines=new T.BufferGeometry()
 const anchors=[]
 for(const side of [-1,1]){
  for(let i=1;i<=11;i+=2){
   const a=1.29*i/12*side
   anchors.push(V(1.01*sin(a),1.01*cos(a)-.71,-.1))
  }
 }
 const positions=new T.BufferAttribute(new Float32Array(anchors.length*6),3)
 lines.setAttribute('position',positions)
 const rig=new T.LineSegments(lines,new T.LineBasicMaterial({color:0x202c43,transparent:true,opacity:.76}))
 rig.frustumCulled=false;scene.add(rig)
 const tether=new T.Mesh(new T.CylinderGeometry(1,1,1,8),unlit(0x283747))
 scene.add(tether)
 const p=V(),bridle=V(),anchor=V(),direction=V(),vertical=V(0,1,0)
 return (f,time,{width:w,height:h,cx,cy,scale},reduced)=>{
  const aspect=w/h
  backdrop.repeat.set(Math.min(1,aspect*941/1672),Math.min(1,1672/941/aspect))
  backdrop.offset.set((1-backdrop.repeat.x)*.21,(1-backdrop.repeat.y)*.36)
  Object.assign(cam,{left:0,right:w,bottom:0,top:h})
  cam.updateProjectionMatrix()
  const size=Math.min(w*.088,Math.max(32,scale*.17))
  const bob=reduced?0:sin(time*2.1)*size*.022
  wing.position.set(cx+scale*f.x,h-cy+scale*f.y+bob,0)
  wing.scale.setScalar(size)
  wing.rotation.set(-.12+.28*f.vy,.31*f.vx,f.bank+(reduced?0:.027*cos(time*1.6)),'ZXY')
  wing.updateMatrixWorld()
  const base=Math.min(h*.104,w*.091)
  stand.position.set(cx,base*.5,0)
  stand.scale.setScalar(base)
  drum.rotation.x=-f.wh*4
  lamp.color.setHex(f.kw>.09||f.done?0x6cffa2:0xffc132)
  anchor.set(cx,stand.position.y+base*.8,base*.48)
  bridle.copy(wing.position).lerp(anchor,Math.min(.54,1.74*size/anchor.distanceTo(wing.position)))
  anchors.forEach((v,i)=>{
   p.copy(v).applyMatrix4(wing.matrixWorld)
   positions.setXYZ(i*2,p.x,p.y,p.z)
   positions.setXYZ(i*2+1,bridle.x,bridle.y,bridle.z)
  })
  positions.needsUpdate=true
  direction.subVectors(bridle,anchor)
  tether.scale.set(.88,direction.length(),.88)
  tether.quaternion.setFromUnitVectors(vertical,direction.normalize())
  tether.position.lerpVectors(anchor,bridle,.5)
  renderer.render(scene,cam)
 }
}
