import {quasar,fieldLines} from './quasar.js?v=66'
import * as T from './three.module.js'
import {kit,canvasMap,steel,unlit,grain} from './fabrication.js?v=48'
import {layout,goal,torque} from './motor.js?v=66'

const {sin,cos,PI}=Math
const {smoothstep}=T.MathUtils
const noise=`
float hash(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);
}
float noise(vec3 p){
 vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 vec2 k=vec2(1,0);
 return mix(mix(mix(hash(i),hash(i+k.xyy),f.x),mix(hash(i+k.yxy),hash(i+k.xxy),f.x),f.y),
 mix(mix(hash(i+k.yyx),hash(i+k.xyx),f.x),mix(hash(i+k.yxx),hash(i+1.),f.x),f.y),f.z);
}
float fbm(vec3 p){
 float f=0.;float a=.52;
 for(int i=0;i<6;i++){f+=a*noise(p);p=p.yzx*2.09+13.54;a*=.49;}
 return f;
}`

function engine(){
 const frame=new T.Group(),rotor=new T.Group()
 frame.add(rotor)
 const housing=steel(0x465363,.87,.31),silver=steel(0xb4c4d4,.79,.21)
 const copper=steel(0xe08943,.68,.24),carbon=steel(0x111924,.6,.37)
 const pole=unlit(0x86ecff),gold=unlit(0xffc475)
 const shell=kit(frame),hub=kit(rotor)
 for(const [r,d,z,m] of [[1.71,.081,-.14,housing],[1.77,.02,-.11,silver],[1.65,.046,.03,silver],[1.58,.08,-.17,carbon],[1.16,.036,.04,housing],[1.12,.022,.09,silver]]){
  shell.ring(m,0,0,z,r,d)
 }
 for(let j=0;j<24;j++){
  const a=j*PI/12,x=cos(a),y=sin(a)
  shell.box(housing,1.42*x,1.42*y,-.09,.47,.292,.28,0,0,a)
  shell.box(silver,1.19*x,1.19*y,.014,.071,.255,.194,0,0,a)
  // Rounded individual turns of enamelled copper around each stator tooth.
  for(let k=0;k<10;k++){
   const r=1.264+k*.033
   const wire=new T.TorusGeometry(.147,.016,6,28)
   wire.rotateY(PI/2)
   wire.scale(1,1,.99)
   shell.add(wire,copper,x*r,y*r,.035,0,0,a)
  }
  if(j%2===0){
   shell.add(new T.CylinderGeometry(.058,.058,.077,6),silver,1.71*x,1.71*y,-.041,PI/2)
   shell.add(new T.CylinderGeometry(.025,.025,.081,6),carbon,1.71*x,1.71*y,-.04,PI/2)
  }
 }
 shell.finish()
 for(const [r,t,z,m] of [[1.023,.066,-.01,housing],[1.076,.015,.042,silver],[.79,.082,-.008,housing],[.72,.021,.05,silver]]){
  hub.ring(m,0,0,z,r,t)
 }
 for(let j=0;j<12;j++){
  const a=j*PI/6
  hub.box(j%2?carbon:silver,.904*cos(a),.904*sin(a),-.025,.201,.39,.11,0,0,a)
  hub.add(new T.TorusGeometry(1.016,.023,8,18,.426),j<6?pole:gold,0,0,.064,0,0,a+.049)
  hub.add(new T.CylinderGeometry(.032,.032,.052,8),silver,.787*cos(a),.787*sin(a),.075,PI/2)
 }
 hub.finish()
 return {frame,rotor,pole}
}

export function orbit(renderer){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(43,1,.1,120)
 cam.position.z=7
 const env=canvasMap(512,256,(c,w,h)=>{
  c.fillStyle='#142538';c.fillRect(0,0,w,h)
  for(let i=0;i<8;i++){
   c.fillStyle=i%2?'#95c4f6':'#fff1cb'
   c.fillRect(64*i,28,37,17);c.fillRect(64*i,134,7,74)
  }
 })
 env.mapping=T.EquirectangularReflectionMapping
 scene.environment=env
 const key=new T.DirectionalLight(0xffebcc,3.6)
 key.position.set(-3,4,4)
 const back=new T.DirectionalLight(0x78cfff,4.2)
 back.position.set(4,-2,1)
 scene.add(key,back,new T.HemisphereLight(0xb6dfff,0x45658e,1.25))
 const u={
  screenSize:{value:new T.Vector2()},origin:{value:new T.Vector2()},radius:{value:1},
  t:{value:0},axis:{value:0},burst:{value:0},power:{value:0},
  charge:{value:0},drive:{value:0},heatLevel:{value:0},pole:{value:0},play:{value:0}
 }
 const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
  uniforms:u,fragmentShader:noise+quasar
 }))
 bg.frustumCulled=false;bg.renderOrder=-99
 scene.add(bg)
 const rand=grain(872),field=new T.Group()
 scene.add(field)
 for(let i=0;i<3;i++){
  const stars=[]
  for(let j=0;j<[4200,850,175][i];j++)stars.push((rand()-.5)*54,(rand()-.5)*29,-2-rand()*25)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(stars,3))
  field.add(new T.Points(g,new T.PointsMaterial({color:[0x94b4e8,0xffffef,0xffd5a7][i],size:[.017,.045,.08][i],opacity:[.46,.74,.97][i],transparent:true,depthWrite:false})))
 }
 const {frame,rotor,pole}=engine()
 scene.add(frame)
 // The rotor pole and the field are separate. The player controls the
 // field, while the rotor follows under the torque it actually receives.
 const dial=new T.Group()
 const gauge=kit(dial),tick=unlit(0x8999ad)
 for(let i=0;i<96;i++){
  const a=i*PI/48
  gauge.box(tick,1.947*sin(a),1.947*cos(a),0,.01,i%4?.026:.069,.02,0,0,-a)
 }
 gauge.finish()
 scene.add(dial)
 const overlay=new T.Mesh(bg.geometry,new T.ShaderMaterial({
  uniforms:u,vertexShader:bg.material.vertexShader,fragmentShader:noise+fieldLines,
  blending:T.AdditiveBlending,transparent:true,depthTest:false,depthWrite:false
 }))
 overlay.frustumCulled=false
 overlay.renderOrder=99
 scene.add(overlay)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let reveal=0,power=0
 return (m,dt,arrival,playing)=>{
  const w=innerWidth,h=innerHeight
  const {x,y,radius}=layout(w,h)
  if(arrival<=dt)reveal=power=0
  reveal=T.MathUtils.damp(reveal,playing&&!m.done?1:0,reduced?100:4,dt)
  const thrust=m.done?1:m.fault?0:Math.max(0,torque(m))
  power=T.MathUtils.damp(power,thrust,7,dt)
  u.t.value=reduced?0:arrival
  u.screenSize.value.set(w,h)
  u.origin.value.set(x,y)
  u.radius.value=radius
  u.axis.value=.63+.024*sin(m.angle)
  u.charge.value=m.energy/goal
  u.power.value=power
  u.drive.value=m.field
  u.pole.value=m.angle
  u.heatLevel.value=m.heat
  u.burst.value=reduced?0:m.burst
  u.play.value=reveal
  cam.setViewOffset(w,h,w*.5-x,h*.5-y,w,h)
  cam.updateProjectionMatrix()
  const span=radius/h*cam.position.z*Math.tan(cam.fov*PI/360)
  frame.visible=dial.visible=reveal>.015
  frame.scale.setScalar(span*(1+3*(1-reveal)**2))
  dial.scale.copy(frame.scale)
  rotor.rotation.z=-m.angle
  pole.color.setHex(m.fault?0xff6740:0x90eaff)
  key.intensity=2.2+power*3.7
  back.intensity=2.3+u.charge.value*4
  field.rotation.z=reduced?0:.025*sin(.14*arrival)
  field.position.z=reduced?0:5*(smoothstep(arrival,0,2.2)-1)+.55*u.burst.value
  renderer.render(scene,cam)
 }
}
