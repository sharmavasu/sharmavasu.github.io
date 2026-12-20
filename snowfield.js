import * as T from './three.module.js'
import {kit,grain,steel,unlit,canvasMap,V,shadeTexture} from './fabrication.js?v=48'
import {buildTree} from './canopy.js?v=69'
import {lantern} from './bench.js'
const {sin,cos,PI}=Math
import {origin,track,height,trailhead,entrance,ambush,den,footprints} from "./winter-trail.js"
const {smoothstep}=T.MathUtils
function polarSky(world,t){
 const sky=new T.Mesh(new T.SphereGeometry(260,48,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{t},
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
  fragmentShader:`varying vec3 ray;uniform float t;
  float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
  void main(){
   vec3 d=normalize(ray);
   float a=atan(d.x,-d.z),y=d.y;
   vec3 c=mix(vec3(.196,.35,.5),vec3(.004,.012,.055),smoothstep(-.14,.51,y));
   for(int i=0;i<3;i++){
    float f=float(i),u=sin(a+f*.32)*3.+t*.021;
    float h=.27+.08*f+.074*sin(u*1.83)+.041*sin(u*3.4+f)+.018*sin(u*7.);
    float s=y-h;
    float ribbon=smoothstep(-.038,.032,s)*exp(-max(0.,s)*10.);
    float folds=.62+.16*sin(17.*u)+.12*sin(41.*u)+.09*sin(138.*u)+.05*sin(237.*u);
    c+=mix(vec3(.014,.52,.34),vec3(.19,.12,.42),smoothstep(.0,.22,s))*folds*ribbon*(.62+.38*cos(u*3.));
   }
   float r=distance(d,normalize(vec3(-.39,.26,-1.)));
   c+=vec3(.6,.84,1.)*(.31*exp(-r*9.)+1.2*(1.-smoothstep(.031,.033,r)));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }))
 sky.frustumCulled=false
 world.add(sky)
 const random=grain(924),stars=[]
 for(let i=0;i<4200;i++){
  const a=random()*2*PI,b=random()*1.55
  stars.push(150*sin(a)*cos(b),150*sin(b),150*cos(a)*cos(b))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(stars,3))
 const dust=new T.Points(g,new T.PointsMaterial({color:0xc3e8ff,size:.55,transparent:true,opacity:.65,depthWrite:false,fog:false}))
 dust.position.z=origin-20
 world.add(dust)
}
function pines(world,{bark,barkN,branch,atlas},random){
 const trunk=new T.MeshLambertMaterial({map:bark,normalMap:barkN,vertexColors:true})
 const leaf=new T.MeshLambertMaterial({map:branch,vertexColors:true,alphaTest:.38,side:T.DoubleSide})
 const tip=new T.MeshLambertMaterial({map:atlas.map,alphaMap:atlas.alphaMap,alphaTest:.3,side:T.DoubleSide,vertexColors:true})
 // Powder accumulates in streaks along the top of each drooping branch.
 for(const m of [leaf,tip])m.onBeforeCompile=s=>{
  const v='varying vec3 twig;\n'
  s.vertexShader=v+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntwig=position;')
  s.fragmentShader=v+s.fragmentShader.replace('#include <color_fragment>',`
   float load=sin(13.*twig.y+twig.x*2.)+.29*sin(24.*twig.z+twig.x*9.)+.24*sin(56.*twig.y+twig.z*12.);
   float powder=smoothstep(-.76,.54,load);
   diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.48,.65,.79),vec3(.58,.73,.91),powder);
   #include <color_fragment>
  `)
 }
 for(let j=0;j<5;j++){
  const near=j<2,trees=buildTree(9+j,near),poses=[]
  for(let i=0;i<(near?28:125);i++){
   const d=near?i*3.4-58+random()*2:random()*118-68
   const x=track(d)+(j%2===0&&near?1:near?-1:i%2?1:-1)*(near?3.9+random()*2.8:7+random()*27)
   const h=(near?.49:.52)+random()*.75
   poses.push(new T.Matrix4().makeRotationY(random()*6.28).scale(V(h,h,h)).setPosition(x,height(x,origin-d)-random()*1.8-.25,origin-d))
  }
  for(const k of (near?[0,1,3]:[0,1])){
   const mesh=new T.InstancedMesh(trees[k],[trunk,leaf,null,tip][k],poses.length)
   poses.forEach((m,i)=>mesh.setMatrixAt(i,m))
   mesh.castShadow=near
   mesh.receiveShadow=true
   world.add(mesh)
  }
 }
}
function snowPack(world,{rock,rockN,stoneN},rand){
 const snow=steel(0xe8f4ff,0,.94,{normalMap:stoneN,normalScale:new T.Vector2(.12,.12)})
 const stone=steel(0xffffff,0,.94,{map:rock,normalMap:rockN})
 stone.color.setRGB(2.5,2.8,3.1)
 snow.vertexColors=true
 const field=new T.PlaneGeometry(76,162,204,640).rotateX(-PI/2).translate(0,0,origin-9)
 const p=field.attributes.position
 const colors=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i)
  p.setY(i,height(x,z))
  field.attributes.uv.setXY(i,x*.35,z*.35)
  const light=1-.66*smoothstep(origin-z,37,43)
  colors.push(light,light,light)
 }
 field.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 field.computeVertexNormals()
 const terrain=new T.Mesh(field,snow)
 terrain.receiveShadow=true
 world.add(terrain)
 const rocks=kit(world)
 function boulder(x,d,y,w,h,r,cap=true){
  const g=new T.IcosahedronGeometry(1,w>2?6:2)
  const a=g.attributes.position
  for(let i=0;i<a.count;i++){
   const u=a.getX(i),v=a.getY(i),q=a.getZ(i)
   const scale=1+.117*sin(8*u+4*q+d)*cos(7*v+d)+.064*sin(19*q+11*v)+.036*cos(39*v+3*u)
   a.setXYZ(i,u*w*scale,v*h*scale,q*r*scale)
   g.attributes.uv.setXY(i,(u*w+q*r*.41)*.49,(v*h+q*r*.3)*.48)
  }
  g.computeVertexNormals()
  if(cap){
   const top=g.clone().scale(1.015,.72,1.014)
   const points=top.attributes.position
   const c=[]
   for(let i=0;i<points.count;i++){
    const t=.72+.21*cos(points.getX(i)*4+points.getZ(i)*3)
    c.push(t,t,t)
   }
   top.setAttribute('color',new T.Float32BufferAttribute(c,3))
   rocks.add(top,snow,x,y+h*.39,origin-d)
  }
  rocks.add(g,stone,x,y,origin-d)
 }
 for(let i=0;i<166;i++){
  const d=trailhead-5+rand()*94,x=track(d)+(i%2?1:-1)*(2.83+rand()*5)
  const r=.11+rand()**3*1.12
  boulder(x,d,height(x,origin-d)-.06,r,r*.62,r*.89)
 }
 // A low glacial arch, open all the way into the generator chamber.
 for(const side of [-1,1]){
  for(let i=0;i<7;i++)boulder(side*(5.3+i*3.45),42+rand()*4,1,3.65,4.6+rand()*5,4)

  for(let i=0;i<32;i++){
   const w=.28+rand()*.96
   boulder(side*(2.85+rand()*3),37.5+rand()*3,.38*w,w,.88*w,.83*w)
  }
  for(let i=0;i<8;i++){
   const x=side*(3.1+rand()*2.1)
   boulder(x,40+rand()*2,1+i*.6,1+rand()*.67,.62+rand()*.53,1.4)
  }
  for(let i=0;i<24;i++){
   const x=side*(2.07+rand()*2.55)
   rocks.pipe(steelIce,[x,4.15,origin-39.9],[x,3.6-rand()*1.55,origin-39.9],.04+rand()*.067,6,.002)
  }
 }
 // The tunnel follows the same turns as the footprints. Uneven rings
 // run below the floor on both sides so gaps cannot expose the sky.
 const wall=[],uv=[],indices=[],shades=[],sides=46
 const width=d=>2.66+.23*sin(d*1.4)+.22*cos(d*2.6)+.92*smoothstep(d,59,64)
 for(let i=0;i<=200;i++){
  const d=entrance+.22*i
  for(let j=0;j<=sides;j++){
   const a=-.33+(PI+.66)*j/sides
   const split=sin(23*a+1.7*d)*.095+.127*cos(15*a+d*.83)+rand()*.126
   const r=1+split*.51
   wall.push(track(d)+width(d)*cos(a)*r,.7+(3.82+.33*sin(d*.73))*sin(a)*r,origin-d)
   uv.push(j*.123,d*.48)
   const ice=.55+.25*sin(18*a+d)+.24*rand()
   shades.push(ice*.78,ice,ice*1.27)
   const n=i*(sides+1)+j
   if(i&&j)indices.push(n-sides-2,n-sides-1,n,n-sides-2,n,n-1)
  }
 }
 const tunnel=new T.BufferGeometry()
 for(const [key,data,stride] of [['position',wall,3],['uv',uv,2],['color',shades,3]])tunnel.setAttribute(key,new T.Float32BufferAttribute(data,stride))
 tunnel.setIndex(indices)
 tunnel.computeVertexNormals()
 const lining=stone.clone()
 lining.side=T.DoubleSide
 lining.vertexColors=true
 lining.roughness=.43
 const cave=new T.Mesh(tunnel,lining)
 world.add(cave)
 for(let i=0;i<135;i++){
  const d=40+rand()*39,s=i%2?1:-1,w=width(d),x=track(d)+s*(w-.18)
  const r=.14+rand()*.46
  boulder(x,d,.09,r,r*(1+rand()),r*1.41,i%4===0)
  if(i%3)continue
  for(let j=0;j<6;j++){
   const u=track(d)+s*(w*.65-.2+rand()*.49),z=origin-d+rand()*.73
   rocks.pipe(steelIce,[u,4.6,z],[u+.025,2.08+rand()*1.56,z],.036+rand()*.145,7,.003)
  }
 }
 boulder(0,den+6,1.67,7,6,3,false)
 rocks.finish()
 // Keep the room beyond the encounter unlit until the lantern is lowered.
 const dark=new T.Mesh(new T.PlaneGeometry(9,6),unlit(0x010205,{transparent:true,depthWrite:false,fog:false}))
 dark.position.set(0,2.55,origin-ambush-9)
 world.add(dark)
 return dark
}
const steelIce=steel(0xa7dcf2,.09,.13)

function prints(world){
 // Each step is a recessed sole with a raised rim and five separate toes.
 // Draw just the completed steps, including when the player turns around.
 const marks=footprints(),points=[],colors=[],indices=[]
 for(const {x,z,yaw} of marks){
  function pad(dx,dz,w,l){
   const n=points.length/3
   const depth=origin-z>entrance?.34:1
   for(const [r,h,c] of [[0,.018,.034],[.77,.021,.089],[.96,.03,.24],[1.04,.036,.55],[1.26,-.012,.63]]){
    for(let j=0;j<16;j++){
     const v=dz+l*r*cos(j*PI/8)
     const taper=dz===0?.83+.24*sin(10*v)+.044*cos(j*3+x):1
     const u=dx+w*r*taper*sin(j*PI/8)
     const a=x+u*cos(yaw)+v*sin(yaw),b=z+v*cos(yaw)-u*sin(yaw)
     const k=points.length/3,next=k+(j===15?-15:1)
     points.push(a,height(a,b)+h*depth,b)
     const shade=c*(.54+.46*depth)
     colors.push(shade*.78,shade*.87,shade)
     if(k-n>=16)indices.push(k-16,k,next,next,next-16,k-16)
    }
   }
  }
  pad(0,0,.164,.282)
  for(let j=-2;j<=2;j++)pad(j*.067,.305-j*j*.014,.037,.053)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 const steps=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 world.add(steps)
 const size=indices.length/marks.length
 return distance=>{
  let count=0
  while(count<marks.length&&marks[count].at<=distance)count++
  g.setDrawRange(0,count*size)
 }
}
function snowfall(rand,t){
 const points=[]
 for(let i=0;i<2300;i++)points.push(rand()*18-9,rand()*10,rand()*18-9)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const snow=new T.Points(g,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{t},
  vertexShader:`uniform float t;varying float a;
   void main(){
    vec3 p=position;
    p.x+=sin(t*.81+p.z*2.)*.53;
    p.y=mod(p.y-t*(.53+.24*cos(p.x)),10.)-4.;
    vec4 v=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(13./-v.z,1.,7.);
    a=.76*smoothstep(.3,2.,-v.z);
   }`,
  fragmentShader:`varying float a;void main(){
   float f=1.-smoothstep(.1,.5,length(gl_PointCoord-.5));
   gl_FragColor=vec4(.8,.92,1.,a*f);
  }`
 }))
 snow.frustumCulled=false
 return snow
}
export function snowfield(textures){
 const world=new T.Scene(),rand=grain(513),clock={value:0}
 world.fog=new T.FogExp2(0x516c91,.028)
 const moon=new T.DirectionalLight(0xbadfff,2.24)
 const direction=V(-.63,.69,-.72).normalize()
 moon.target.position.set(0,0,origin)
 moon.position.copy(moon.target.position).addScaledVector(direction,54)
 moon.castShadow=true
 moon.shadow.mapSize.setScalar(2048)
 Object.assign(moon.shadow.camera,{left:-54,right:54,top:52,bottom:-52,near:1,far:115})
 moon.shadow.camera.updateProjectionMatrix()
 moon.shadow.bias=-.00015;moon.shadow.normalBias=.024
 const skyLight=new T.HemisphereLight(0x9ebcff,0x596783,1.22)
 world.add(moon,moon.target,skyLight)
 polarSky(world,clock)
 const dark=snowPack(world,textures,rand)
 pines(world,textures,rand)
 const reveal=prints(world)
 const flakes=snowfall(rand,clock),lamp=new T.Group()
 const {filament}=lantern(lamp)
 filament.color.setRGB(7,3,.62)
 lamp.scale.setScalar(.39)
 const glow=new T.PointLight(0xffa447,6,6)
 const halo=new T.Sprite(new T.SpriteMaterial({map:canvasMap(96,96,c=>{
  const gradient=c.createRadialGradient(48,48,0,48,48,48)
  gradient.addColorStop(0,'#fff4bb');gradient.addColorStop(.23,'#ffb647aa');gradient.addColorStop(1,'#ff792000')
  c.fillStyle=gradient;c.fillRect(0,0,96,96)
 }),depthWrite:false,blending:T.AdditiveBlending}))
 halo.position.set(0,.31,.11);halo.scale.setScalar(.72)
 lamp.add(halo)
 world.add(lamp,flakes,glow)
 const shade=shadeTexture()
 function shadow(w,h){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),unlit(0x12152d,{map:shade,transparent:true,opacity:.72,depthWrite:false}))
  m.rotation.x=-PI/2
  world.add(m)
  return m
 }
 const paws=shadow(1.35,2.55)
 function weather(cam,time,amount,place,tiger,fear,silent){
  clock.value=time
  moon.intensity=2.24-1.8*fear
  skyLight.intensity=1.22-.93*fear
  world.fog.color.setHex(0x516c91).multiplyScalar(1-.88*fear)
  world.fog.density=.028+.018*fear
  flakes.position.copy(cam.position)
  flakes.visible=cam.position.z>origin-40
  const depth=smoothstep(origin-cam.position.z,entrance-2,entrance+5)
  const span=Math.min(1,cam.aspect)
  moon.intensity*=1-.98*depth
  skyLight.intensity*=1-depth*(silent?.986:.78)
  world.fog.color.multiplyScalar(1-.919*depth)
  lamp.scale.setScalar(.39-.13*(1-span))
  lamp.position.set(.38*span,-.39-.12*(1-span)+.18*amount+.014*sin(time*2)+fear*.007*sin(23*time),-.79).applyQuaternion(cam.quaternion).add(cam.position)
  lamp.position.lerp(V(.28,.06,origin-ambush-1.58),place)
  lamp.rotation.set(0,cam.rotation.y,.067*sin(time*1.76)*(1-place))
  glow.position.copy(lamp.position)
  glow.position.y+=.14
  const light=silent?.012:1-fear*(.26+.17*sin(time*17)*sin(time*7))
  glow.intensity=(6+sin(time*6)*.21)*(1-.48*place)*light
  glow.distance=6+depth*2
  filament.color.setRGB(7*light,3*light,.62*light)
  halo.material.opacity=light
  paws.position.set(tiger.position.x,height(tiger.position.x,tiger.position.z)+.037,tiger.position.z)
  paws.rotation.z=tiger.heading
 }
 return {world,moon,direction,flakes,lamp,weather,shadow,dark,reveal}
}
