import {quasar} from './quasar.js?v=66'
import * as T from './three.module.js'
import {canvasMap,grain} from './fabrication.js?v=48'
import {target,aligned} from './motor.js?v=66'
import {spacecraft,coil} from './spacecraft.js'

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
  play:{value:0}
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
 const {body,exhaust}=spacecraft()
 scene.add(body)
 const coils=Array.from({length:5},()=>{
  const c=coil()
  scene.add(c.group)
  return c
 })
 // Tracer streams show the pull from the ship to the energized coil.
 const paths=[]
 for(let i=0;i<36;i++){
  const a=i*PI/18
  for(let j=0;j<=40;j++)for(const k of [j,j+1]){
   const t=k/41,r=.84+2.85*Math.sin(t*PI*.5)
   paths.push(r*cos(a),r*sin(a),t)
  }
 }
 const fluxGeometry=new T.BufferGeometry()
 fluxGeometry.setAttribute('position',new T.Float32BufferAttribute(paths,3))
 const flux=new T.LineSegments(fluxGeometry,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{pulse:u.burst},
  vertexShader:`
   varying float along;
   void main(){
    along=position.z;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying float along;
   uniform float pulse;
   void main(){
    float delta=along-pulse;
    float flash=.22+1.6*exp(-delta*delta*65.);
    gl_FragColor=vec4(mix(vec3(.07,.7,1.),vec3(1.,.67,.19),along),flash*pulse*smoothstep(.08,.34,along));
   }`
 }))
 flux.frustumCulled=false
 scene.add(flux)
 const count=460,lines=new Float32Array(count*6)
 const dust=Array.from({length:count},()=>{
  const a=rand()*PI*2,r=3.1+rand()*12
  return {x:cos(a)*r,y:sin(a)*r,z:rand()*42}
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(lines,3))
 const sparks=new T.LineSegments(g,new T.LineBasicMaterial({color:0x76cbff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 sparks.frustumCulled=false
 scene.add(sparks)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let reveal=0,speed=0
 return (m,dt,arrival,playing)=>{
  const w=innerWidth,h=innerHeight,ratio=w/h
  if(arrival<=dt)reveal=speed=0
  reveal=T.MathUtils.damp(reveal,playing?1:0,reduced?100:3.25,dt)
  const depart=smoothstep(m.finishTime,0,reduced?.3:1.85)
  speed=T.MathUtils.damp(speed,m.speed/target,6,dt)
  const burst=reduced?0:m.burst
  const t=reduced?0:arrival
  u.t.value=t
  u.screenSize.value.set(w,h)
  u.origin.value.set(w*(.5-reveal*.23),h*(.415-.133*reveal))
  u.radius.value=Math.min(h*.65,w*.54)*(1-.46*reveal)
  u.axis.value=.53+.034*sin(t*.23)
  u.power.value=speed
  u.burst.value=burst
  u.play.value=reveal
  cam.fov=49+Math.max(0,1-ratio)*21+burst*6+speed*3
  cam.setViewOffset(w,h,0,h*(.09+.038*reveal),w,h)
  cam.updateProjectionMatrix()
  const zoom=cam.position.z*Math.tan(cam.fov*PI/360)
  const scale=Math.min(1,ratio*1.09)
  const y=-zoom*.41
  body.visible=reveal>.01
  body.scale.setScalar(scale*(.79+.05*depart))
  body.position.set(.058*sin(t*1.12),y+.047*sin(t*1.73)-6*(1-reveal)**2,-burst*.31-4.8*depart)
  body.rotation.set(.12+.052*burst,.042*sin(t*.66)+.5*depart,.044*sin(t*1.19)-.23*depart)
  exhaust.scale.z=.12+.48*speed+burst*.93
  key.intensity=3.4+burst*2.2
  back.intensity=3.1+speed*2
  // Each opening is one electrical period apart. The leading coil
  // brightens ahead of the bow, then passes behind the chase camera.
  for(const [i,{group,line}] of coils.entries()){
   const phase=m.phase-i
   const z=(phase-.63)*21+depart*122
   group.visible=reveal>.02&&z<7.2&&z> -98
   group.position.set(0,y,z)
   group.scale.setScalar((.84+.16*scale)*(1+3*(1-reveal)**2))
   group.rotation.z=.03*t+i*PI/24
   if(i===0){
    line.color.setHex(m.fault?0xff4732:m.fired?(m.burst>0?0xcfffff:0xff522c):aligned(m)?0xffbf52:0x54dfff)
   }else line.color.setHex(0x3185b9)
  }
  flux.visible=burst>.04
  flux.position.y=y
  flux.scale.set(.84+.16*scale,.84+.16*scale,-2.8-6*(1-burst))
  flux.rotation.z=burst*.084
  field.rotation.z=.023*sin(.14*t)
  field.position.z=4*(smoothstep(t,0,2.2)-1)
  sparks.visible=!reduced&&reveal>.05
  if(sparks.visible){
   const length=.016+speed*.72+burst*1.63
   for(let i=0;i<dust.length;i++){
    const d=dust[i],j=i*6
    d.z=(d.z+dt*(.32+speed*14+burst*25))%42
    lines[j]=lines[j+3]=d.x
    lines[j+1]=lines[j+4]=d.y
    lines[j+2]=d.z-36
    lines[j+5]=d.z-36-length
   }
   sparks.material.opacity=reveal*(.21+burst*.5)
   g.attributes.position.needsUpdate=true
  }
  renderer.render(scene,cam)
 }
}
