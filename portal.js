import * as T from './three.module.js'
import {grain,V,unlit} from './fabrication.js?v=48'
import {ground,pass} from './terrain.js?v=69'

const {sin,cos,PI}=Math
export const gate=V(pass.x,ground(pass.x,pass.z)+1.34,pass.z)
export const revealRadius=9.45
export const enterRadius=4.15
export const yaw=.24
export const guard=V(-2.11,0,1.02).applyAxisAngle(V(0,1,0),yaw).add(gate)

// A second camera in the bay draws the view through the aperture. Project it
// in screen space so the edge grows past the viewer without a texture zoom.
export function portal(scene,reduced,origin=gate,rotation=yaw,illuminate=true){
 const group=new T.Group()
 group.position.copy(origin);group.rotation.y=rotation;scene.add(group)
 group.visible=false
 const target=new T.WebGLRenderTarget(768,768,{type:T.HalfFloatType})
 const offset=new T.Vector2()
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{aperture:{value:0},offset:{value:offset},windowView:{value:target.texture}},
  vertexShader:`varying vec2 localUV;varying vec4 clip;
   void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);clip=gl_Position;localUV=uv;}`,
  fragmentShader:`varying vec2 localUV;uniform float aperture;varying vec4 clip;uniform sampler2D windowView;uniform vec2 offset;
   void main(){gl_FragColor=texture2D(windowView,mix(clip.xy/clip.w*.5+.5-offset,localUV,aperture));
   #include <colorspace_fragment>
  }`
 })
 const view=new T.Mesh(new T.CircleGeometry(1.354,120),material)
 group.add(view)
 const hot=new T.Mesh(new T.TorusGeometry(1.35,.014,8,150),unlit(0xfff9bf))
 group.add(hot)
 const glow=new T.Mesh(new T.PlaneGeometry(4.8,4.8),new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,
  vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;void main(){
   float d=abs(length(p)-1.35);
   gl_FragColor=vec4(vec3(1.,.28,.025)*(2.2*exp(-d*37.)+.52*exp(-d*8.)),1.);}`
 }))
 glow.position.z=.028;group.add(glow)
 const count=1600,rand=grain(275)
 const positions=new T.Float32BufferAttribute(new Float32Array(count*6),3)
 const colors=new T.Float32BufferAttribute(new Float32Array(count*6),3)
 const g=new T.BufferGeometry()
 g.setAttribute('position',positions);g.setAttribute('color',colors)
 const sparks=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 sparks.frustumCulled=false;group.add(sparks)
 const embers=Array.from({length:count},()=>[rand()*6.283,rand(),.09+rand()**2*.49,1.21+rand()*3.4,rand()*1.4-.23,rand()-.5])
 const pool=new T.Mesh(new T.PlaneGeometry(4.3,3.52),new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;void main(){gl_FragColor=vec4(vec3(1.,.27,.025)*exp(-dot(p,p)*1.85),.79);}`
 }))
 pool.rotation.x=-PI/2;pool.position.y=-1.25;group.add(pool)
 const warmth=new T.PointLight(0xff8d2e,0,5)
 warmth.position.copy(origin)
 if(illuminate)scene.add(warmth)
 function hide(){group.visible=false;warmth.intensity=0}
 function render(cam,garage,time,opening){
  // Frame both cars in the opening. Ease into the real viewport as the
  // viewer crosses the rim, matching the first full-screen garage frame.
  const relative=cam.position.clone().sub(gate).applyAxisAngle(V(0,1,0),-yaw)
  const aperture=T.MathUtils.smoothstep(Math.abs(relative.z),.38,2.28)
  const aspect=T.MathUtils.lerp(cam.aspect,1,aperture)
  material.uniforms.aperture.value=aperture
  garage.frameCars(garage.camera,aspect,T.MathUtils.clamp(relative.x*.065,-.24,.24)*aperture,0,aperture)
  garage.draw(target)
  animate(time,opening)
 }
 function animate(time,opening){
  group.visible=true
  group.scale.setScalar(Math.max(.001,opening))
  warmth.intensity=opening*(4.7+.45*sin(17*time))
  const t=reduced?time*.17:time
  for(let i=0;i<count;i++){
   const [phase,start,life,velocity,radial,depth]=embers[i]
   const f=(start+t/life)%1,a=phase+t*2.94-f*life*2.94
   const x=sin(a),y=cos(a),brightness=(1-f)**2*2.7
   for(let j=0;j<2;j++){
    const dt=Math.max(0,life*f-j*(.009+.025*life))
    const r=1.35+dt*radial+.018*sin(23*a+3*t)
    const length=dt*velocity
    positions.setXYZ(2*i+j,r*x+length*y,Math.max(-1.315,r*y-length*x-4.905*dt*dt),.034+depth*dt)
    colors.setXYZ(2*i+j,brightness,brightness*(.24+.34*(1-f)),brightness*.056)
   }
  }
  positions.needsUpdate=colors.needsUpdate=true
 }
 function frameExit(camera,aperture){
  material.uniforms.aperture.value=aperture??0
  camera.updateMatrixWorld()
  const middle=origin.clone().project(camera)
  offset.set(.5*middle.x,.5*middle.y).multiplyScalar(aperture??1)
 }
 return {render,hide,target,animate,frameExit,prepare:(renderer,cam)=>renderer.compileAsync(group,cam,scene)}
}
