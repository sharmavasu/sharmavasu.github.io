import * as T from "./three.module.js"
import {kit,canvasMap,steel,unlit,grain,V} from "./fabrication.js?v=48"
import {tubeGeometry,spec,cut} from "./notch.js?v=48"
const {PI,sin,cos}=Math

// Close-up on a steel fixture. World units are still metres. The inspection
// camera can tip sideways to reveal the hollow bore and the depth of the cut.
export function fixture(env){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.001,3)
 scene.background=new T.Color(0x16242b);scene.environment=env;scene.environmentIntensity=2.37
 const {box,pipe,finish}=kit(scene)
 const layout=canvasMap(1536,1536,(c,w,h)=>{
  c.fillStyle='#1c343f';c.fillRect(0,0,w,h)
  const rand=grain()
  for(let i=0;i<6000;i++){
   c.fillStyle='rgba(165,220,239,'+rand()*.12+')'
   c.fillRect(rand()*w,rand()*h,rand()**4*102+1,.8)
  }
  for(let i=0;i<=64;i++){
   c.fillStyle=i%5?'#a5c7c71a':'#acdfed3b'
   c.fillRect(i*24,0,1.6,h);c.fillRect(0,i*24,w,1.6)
  }
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   const x=i*192+96,y=j*192+96
   c.fillStyle='#819aa1';c.beginPath();c.arc(x,y+2,15,0,PI*2);c.fill()
   c.fillStyle='#101c24';c.beginPath();c.arc(x,y,15,0,PI*2);c.fill()
  }
 })
 box(steel(0xffffff,.24,.68,{map:layout}),0,0,-.043,.64,.64,.02)
 const orange=steel(0xfc6221,.41,.31),chrome=steel(0xbfc3bf,.9,.27),black=steel(0x232425)
 const a=spec.lean*PI/180
 const dx=sin(a),dy=cos(a)
 const p=(t,z=0)=>[-dx*t,dy*t,z]
 pipe(steel(0x56626e,.73,.29),p(-.42),p(.42),spec.diameter/2000,80)
 for(const s of [-1,1]){
  const [x,y]=p(s*.095)
  box(orange,x,y,-.021,.108,.024,.019,0,0,a)
  for(const hand of [-1,1]){
   const u=x+.041*hand*dy,v=y+.041*hand*dx
   pipe(chrome,[u,v,-.012],[u,v,.031],.005,12)
   pipe(black,[u,v,.03],[u,v,.036],.008,6)
  }
  box(orange,x,y,.03,.1,.014,.006,0,0,a)
 }
 box(black,-.157,0,-.017,.052,.096,.03)
 for(const s of [-1,1]){
  box(orange,-.157,.031*s,.002,.055,.022,.048)
  pipe(chrome,[-.154,.032*s,.026],[-.154,.032*s,.031],.008,6)
 }
 finish()
 const {geometry,shape}=tubeGeometry(T)
 const part=new T.Mesh(geometry,steel(0xdbdcda,.83,.31,{side:T.DoubleSide,vertexColors:true}))
 scene.add(part)
 const points=[]
 for(let i=0;i<=90;i++){
  const theta=Math.PI*i/90,y=spec.radius*cos(theta),z=spec.radius*sin(theta)
  points.push(V(cut(y,z,spec.diameter,spec.lean)/1000,y/1000,z/1000+.0004))
 }
 // A pair of concentric strokes keeps the gauge legible against bright steel.
 const curve=new T.CatmullRomCurve3(points)
 for(const [color,width,order] of [[0x522800,.00081,4],[0xffc53e,.00049,5]]){
  const ink=unlit(color,{depthTest:false,transparent:true,depthWrite:false})
  const seam=new T.Mesh(new T.TubeGeometry(curve,96,width,8),ink)
  seam.renderOrder=order;scene.add(seam)
 }
 const key=new T.DirectionalLight(0xffedca,2.92)
 key.position.set(1,3,2)
 const rim=new T.DirectionalLight(0x93caff,2.4)
 rim.position.set(1,-3,.7)
 scene.add(key,rim,new T.HemisphereLight(0xf6faff,0x697388,1.1))
 const aim=V(-.038,0,0)
 function render(renderer,aspect,offset,tilt,center){
  const width=Math.max(.216,.286*aspect)
  camera.left=-width/2;camera.right=width/2
  camera.top=width*center/aspect;camera.bottom=camera.top-width/aspect
  camera.updateProjectionMatrix()
  camera.position.copy(aim).add(V(.5*sin(tilt),.028,.5*cos(tilt)))
  camera.lookAt(aim)
  part.position.x=-offset
  renderer.render(scene,camera)
 }
 return {shape,render}
}
