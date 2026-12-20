import {aachen} from './aachen.js?v=69'
import {canada} from './canada.js'
import {lakeChapter} from './lake.js?v=69'
import {lakeside} from './lakeside.js?v=69'
import {preloadAudio,nearbyBagh} from './soundscape.js?v=69'
import {narration} from './narration.js?v=66'
import {meadow} from './meadow.js?v=69'
import {freiburg} from './freiburg.js?v=69'
import {karters} from './karters.js?v=69'
import {createScenes} from './scenes.js?v=69'
import {buildHut} from './hut.js?v=35'
import {firstBend} from './bend.js?v=69'
import {conversation} from './bagh.js?v=66'
import {visibility} from './visibility.js?v=37'
import {clearing,site,trail,trailDistance,shore,farBank,ground,waterGeometry} from './terrain.js?v=69'
import {plantForest} from './canopy.js?v=69'
import {understory} from './understory.js?v=35'
import {details} from './floor.js?v=35'
import {atmosphere} from './atmosphere.js?v=48'
import {controls} from './navigation.js?v=69'
import {valley,skyDome,surveys,sunlight} from './valley.js?v=66'
import {loadWoodland,woodland,sign,firAtlas} from './woodland.js?v=66'
import {materialPath,textures,trees,groundCover,grove} from './forest-assets.js?v=66'
import {loadAsset} from './assets.js?v=2'
import {loadGrove,populate,plant} from './grove.js?v=69'
import {createTiger} from './tiger.js?v=69'
import * as T from './three.module.js'
import {Reflector} from './Reflector.js'

const loading=document.querySelector('#loading')
const quality=loading.dataset.quality
const compact=quality==='compact'
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.045,1500)
const renderer=new T.WebGLRenderer({powerPreference:"high-performance"})
document.body.prepend(renderer.domElement)
function resize(){
 cam.aspect=innerWidth/innerHeight
 cam.fov=cam.aspect<.8?78:61
 cam.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,compact?1.2:1.6))
 renderer.setSize(innerWidth,innerHeight)
}
onresize=resize;resize()
const {sin,cos,abs,max,min,PI}=Math
const {smoothstep}=T.MathUtils
let seed=47
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const loader=new T.TextureLoader()
// Construct every collision site and the entire encounter before play.
const obstacles=[]
let city,north
const walkHeight=(x,z)=>north?.active?north.height(x,z):city?.active?city.height(x,z):ground(x,z)
async function texture(file){
 const level=file==='study.png'?quality:'compact'
 const t=await loadAsset(loader,materialPath(file,level))
 if(!file.includes("nor_gl"))t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.anisotropy=8
 return t
}
const firstDetail=compact?'compact':'balanced'
const atlasTask=firAtlas(firstDetail)
// Start model transfers now. Keep placement after procedural generation
// so the seed and all collision bounds are independent of network order.
const plants=Promise.all([loadGrove(firstDetail,loaded),compact?null:loadWoodland(firstDetail,loaded,atlasTask)])
const materials=textures.map(texture)
const tasks=[...materials,atlasTask,surveys(true),
 createTiger(scene,cam,walkHeight,obstacles),preloadAudio(),
 Promise.all([materials[5],materials[11]]).then(([wood,grain])=>sign(scene,wood,grain,obstacles,ground))]
const progress=loading.querySelector('progress')
const extras=groundCover(quality).length+(compact?0:trees.length)
progress.max=tasks.length+5+extras
function loaded(){
 progress.value++
 loading.querySelector('p').textContent='Loading the forest · '+Math.round(100*progress.value/progress.max)+'%'
}
progress.value=0
const [rock,dirt,grass,stone,wood,bark,branch,stoneN,soilN,rockN,barkN,woodN,leaf,leafN,grassN,pebbles,
 atlas,terrain,tiger]=await Promise.all(tasks.map(async task=>{
 const result=await task
 loaded()
 return result
}))
async function prepare(message){
 loading.querySelector('p').textContent=message
 progress.value++
 await new Promise(resolve=>requestAnimationFrame(resolve))
}
await prepare('Shaping the mountains…')
function place(geometry,material,x,y,z){
 const m=new T.Mesh(geometry,material)
 m.position.set(x,y,z);scene.add(m)
 return m
}
const lit=options=>new T.MeshLambertMaterial(options)
scene.background=new T.Color(0x5494d6)
scene.fog=new T.FogExp2(0x91acc1,.0071)

skyDome(scene)
const firstRange=new T.Group()
scene.add(firstRange)
const releaseRange=await valley(firstRange,rock,rockN,shore,farBank,terrain)
scene.add(new T.HemisphereLight(0xe5f4ff,0xc2af8f,2.34))
const sun=new T.DirectionalLight(0xffebc7,5.87)
sun.target.position.set(2,0,-3)
sun.position.copy(sun.target.position).addScaledVector(sunlight,57)
scene.add(sun,sun.target)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
Object.assign(sun.shadow.camera,{left:-37,right:37,bottom:-34,top:34,near:1,far:106})
sun.shadow.mapSize.setScalar(compact?2048:4096)
sun.shadow.normalBias=.023
sun.shadow.bias=-.00012
sun.castShadow=true

// A single height field ties the path, shoreline, stones and vegetation together.
const field=new T.PlaneGeometry(110,120,440,480).rotateX(-PI/2).translate(3,0,0)
const pos=field.attributes.position,weights=[]
for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),row=pos.getZ(i)
 const z=row+Math.sign(row)*.088*max(0,abs(row)-37)**2
 pos.setZ(i,z)
 const distance=trailDistance(x,z)
 pos.setY(i,ground(x,z,distance))
 field.attributes.uv.setXY(i,x*.37,z*.37)
 const edge=distance+.09*sin(z*3.3)+.22*rand()
 weights.push(smoothstep(edge,.68,1.36)*(1-smoothstep(-z,99,103)))
}
field.computeVertexNormals()
field.setAttribute('blend',new T.Float32BufferAttribute(weights,1))
// Extend soft canopy and root shadows past the directional shadow map.
const cover=new Float32Array(pos.count).fill(1)
field.setAttribute('cover',new T.BufferAttribute(cover,1))
function shadeRoots(x,z,w){
 const col=Math.round((x+52)*4)
 const row=Math.round(240+Math.sign(z)*4*(abs(z)<=37?abs(z):37+(Math.sqrt(1+.352*(abs(z)-37))-1)/.176))
 const span=Math.ceil(16*w)
 for(let r=max(0,row-span);r<=min(480,row+span);r++){
  for(let c=max(0,col-span);c<=min(440,col+span);c++){
   const i=r*441+c
   const d=((pos.getX(i)-x)**2+(pos.getZ(i)-z)**2)/(w*w)
   cover[i]*=1-.53*Math.exp(-d*2.8)-.44*smoothstep(abs(z),23,42)*Math.exp(-d*.21)
  }
 }
}
const earth=new T.MeshStandardMaterial({map:dirt,normalMap:soilN,roughness:.96})
earth.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{shade:{value:tiger.shade},meadow:{value:grass},litter:{value:leaf},litterN:{value:leafN},meadowN:{value:grassN}})
 s.vertexShader='attribute float blend,cover; varying float weight,shadowFactor;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nweight=blend;shadowFactor=cover;')
 s.fragmentShader='uniform vec3 shade[5]; uniform sampler2D meadow,litter,litterN,meadowN; varying float weight,shadowFactor;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  vec3 soil=texture2D(map,vMapUv).rgb;
  vec3 leaves=texture2D(meadow,vMapUv*.83).rgb;
  float amount=smoothstep(.15,.9,weight+(leaves.g-.18)*1.55);
  vec2 v=vMapUv;
  float patchiness=sin(v.x*1.24+v.y*.85)+sin(v.y*2.1-v.x*.86)+sin(v.x*3.5+v.y*1.94)*.58;
  float duff=smoothstep(-.9,1.44,patchiness+.93*weight+leaves.g*1.62);
  duff*=1.-.92*smoothstep(68.,76.,-vMapUv.y/.37);
  vec3 mulch=texture2D(litter,v*.68).rgb;
  diffuseColor.rgb *= mix(soil*1.92,mix(leaves*vec3(.65,1.,.46),mulch*1.15,duff),amount);
 `).replace('#include <normal_fragment_maps>',`
  vec3 nm=texture2D(normalMap,vMapUv).xyz;
  nm=mix(nm,mix(texture2D(meadowN,vMapUv*.83).xyz,texture2D(litterN,vMapUv*.68).xyz,duff),amount);
  normal=normalize(tbn*(nm*2.-1.));
 `).replace('#include <opaque_fragment>',`
  outgoingLight*=max(.13,shadowFactor);
  if(shade[0].z>0.){
   vec2 groundPoint=vMapUv/.37;
   vec2 delta=groundPoint-shade[0].xy;
   outgoingLight*=1.-shade[0].z*exp(-dot(delta,delta)*2.35);
   for(int i=1;i<5;i++){
    delta=groundPoint-shade[i].xy;
    outgoingLight*=1.-shade[i].z*exp(-dot(delta,delta)*43.);
   }
  }
  #include <opaque_fragment>
 `)
}
place(field,earth,0,0,0).receiveShadow=true

// Planar reflection distorted by several overlapping travelling ripples.
const river=new Reflector(waterGeometry(),{textureWidth:1024,textureHeight:1024,multisample:0})
const mirror=river.getRenderTarget().texture
mirror.generateMipmaps=true
mirror.minFilter=T.LinearMipmapLinearFilter
mirror.magFilter=T.LinearFilter
mirror.anisotropy=4
river.rotation.x=-PI/2;river.position.y=-.22;scene.add(river)
const surface=river.material
surface.uniforms.seconds={value:0}
surface.uniforms.bed={value:pebbles}
surface.vertexShader='attribute vec2 banks;varying vec2 limits; varying vec3 world;\n'+surface.vertexShader.replace('vUv =','limits=banks;world=(modelMatrix*vec4(position,1.)).xyz; vUv =')
surface.uniforms.sunDirection={value:sunlight}
surface.fragmentShader=`
// Fade frequencies whose wavelength falls below the pixel footprint.
float ripple(float phase){
 return sin(phase)*(1.-smoothstep(.58,2.74,fwidth(phase)));
}
uniform vec3 sunDirection;varying vec2 limits;varying vec3 world; uniform float seconds; uniform sampler2D bed;\n`+surface.fragmentShader.replace(/vec4 base =[^;]+;\s*gl_FragColor =[^;]+;/,`
 vec2 p=world.xz;
 float t=seconds;
 float crossWave=ripple(dot(p,vec2(-4.7,2.3))+.95*sin(p.y*2.1-t)-.89*t);
 float swell=ripple(dot(p,vec2(2.8,5.4))+.83*sin(p.x*2.7+t)-1.26*t);
 float wave=.22*swell+.18*crossWave+.28*ripple(p.y*13.+sin(p.x*5.+t)*1.6-t*2.)+
   .22*ripple(dot(p,vec2(7.,28.))+sin(p.y*8.)*3.-t*2.3)+
   .12*ripple(dot(p,vec2(-15.,56.))+sin(p.x*17.)-t*4.);
 vec2 offset=vec2(.0012*ripple(p.y*15.+p.x*4.-t)+.0012*crossWave,wave*.006);
 float radius=length(p-cameraPosition.xz);
 float wake=smoothstep(103.,106.,-cameraPosition.z)*ripple(radius*16.-t*5.)*exp(-radius*.56);
 offset.y+=.017*wake;
 vec2 uv=clamp(vUv.xy/vUv.w+offset,vec2(.002),vec2(.998));
 vec3 reflection=texture2D(tDiffuse,uv,.38).rgb;
 float fresnel=pow(1.-abs(normalize(cameraPosition-world).y),3.);
 vec3 pool=mix(vec3(.012,.112,.112),reflection*vec3(.84,.985,1.),.31+.66*fresnel);
 float lake=smoothstep(95.,106.,-p.y);
 float deep=smoothstep(103.,124.,-p.y);
 // Grazing reflections of the hazy foothills get a cooler, softer
 // highlight roll-off. Preserve the sun flecks and the river upstream.
 float low=1.-smoothstep(.09,.34,abs(normalize(cameraPosition-world).y));
 vec3 glacial=mix(vec3(.009,.19,.19),vec3(.007,.068,.108),deep);
 vec3 mirror=reflection*mix(vec3(.79,.92,.97),vec3(.42,.65,.76),low);
 mirror/=1.+low*.54*max(mirror.r,max(mirror.g,mirror.b));
 pool=mix(pool,mix(glacial,mirror,.29+.61*fresnel),lake);
 float ford=1.-smoothstep(1.85,3.2,abs(p.y-12.6-.55*sin(p.x*.44)));
 float nearEdge=1.-smoothstep(.04,1.52,min(p.x-limits.x,limits.y-p.x));
 float shoreZ=-103.8+.66*sin(.53*p.x)+1.18*sin(.22*p.x)+.22*sin(1.5*p.x);
 nearEdge=max(nearEdge,lake*(1.-smoothstep(.1,3.8,shoreZ-p.y)));
 vec2 drift=vec2(wave,ripple(p.y*14.-t+wave))*.012;
 vec3 floorColor=texture2D(bed,p*.59+drift).rgb*vec3(.57,.92,.8);
 float glass=max(ford,nearEdge)*(1.-fresnel);
 pool=mix(pool,floorColor+.18*pool,glass*.77);
 float sparkle=dot(reflect(normalize(world-cameraPosition),normalize(vec3(.07*wave,1.,.042*ripple(p.x*30.-t)))),sunDirection);
 float glint=mix(1.,.18+.55*smoothstep(.05,.56,wave),lake);
 pool+=vec3(2.6,2.02,1.32)*glint*pow(max(0.,sparkle),190.+lake*110.);
 gl_FragColor=vec4(pool+vec3(.07,.09,.11)*pow(max(0.,wave),14.),1.);
`)

function batch(geo,mat,count,shadow=true){
 const m=new T.InstancedMesh(geo,mat,count)
 m.count=0;m.castShadow=shadow;m.receiveShadow=true
 scene.add(m);return m
}
const dummy=new T.Object3D()
function add(m,x,y,z,w,h,d,angle=0,color){
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,angle,0);dummy.updateMatrix()
 if(color)m.setColorAt(m.count,color)
 m.setMatrixAt(m.count++,dummy.matrix)
}
const animateTrees=plantForest({clearing,shadeRoots,trail,atlas,scene,bark,barkN,branch,ground,shore,farBank,obstacles})
const rocks=batch(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({map:stone,normalMap:stoneN}),3500)
for(let i=0;i<3200;i++){
 const z=28-rand()*78,bank=i%2?shore(z):farBank(z)
 const x=bank+rand()*1.6-.8,r=.028+rand()**4*.27
 const h=r*(.45+rand()*.5),d=r*(.6+rand()),angle=rand()*6,shade=.7+rand()*2
 if(z< -22&&z> -40&&trailDistance(x,z)<1.14+max(r,d))continue
 add(rocks,x,ground(x,z)-.025,z,r,h,d,angle,new T.Color().setScalar(shade))
}
// Tapered grass clumps with darker roots and wind-bent tips.
const blades=[],shades=[],grassFaces=[]
for(let i=0;i<13;i++){
 const a=rand()*PI*2,x=rand()-.5,z=rand()-.5,h=.26+rand()*.8
 const dx=.019*cos(a),dz=.019*sin(a)
 const bend=8+19*h
 for(let j=0;j<=3;j++){
  const t=j/3,f=1-.99*t*t
  const cx=x+dz*bend*t*t,cz=z-dx*bend*t*t
  const y=h*(t-.32*t*t*t)
  const k=blades.length/3,l=.084+.96*t
  blades.push(cx-dx*f,y,cz-dz*f,cx+dx*f,y,cz+dz*f)
  shades.push(l,l,.51*l,.8*l,.91*l,.43*l)
  if(j)grassFaces.push(k-2,k-1,k,k,k-1,k+1)
 }
}
const tuft=new T.BufferGeometry()
tuft.setAttribute('position',new T.Float32BufferAttribute(blades,3))
tuft.setAttribute('color',new T.Float32BufferAttribute(shades,3))
tuft.setIndex(grassFaces)
tuft.computeVertexNormals()
const grassMat=lit({vertexColors:true,side:T.DoubleSide})
const breeze={value:0}
grassMat.onBeforeCompile=s=>{
 s.uniforms.seconds=breeze
 s.vertexShader='uniform float seconds;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 vec3 transformed=position;
 transformed.x+=position.y*position.y*.19*sin(seconds*1.8+instanceMatrix[3].x*2.+instanceMatrix[3].z);
 `)
}
const clumps=batch(tuft,grassMat,54000,false)
clumps.layers.set(1)
clumps.userData.range=22
for(let i=0;i<35500;i++){
 const z=25-rand()*61,x=i%3===0?farBank(z)+rand()*14:i%3===1?-18+rand()*20:-5+rand()*7
 const size=rand()*.32+.095,dist=trailDistance(x,z)
 if(dist<.74+rand()*.44||ground(x,z)<-.13)continue
 const c=new T.Color().setHSL(.18+rand()*.09,.44+rand()*.32,.24+rand()*.26)
 const turn=rand()*6
 if(clearing(x,z))continue
 add(clumps,x,ground(x,z)-.045,z,size,size*min(1,(dist-.67)*1.8),size,turn,c)
}

const grassSeed=seed
for(let i=0;i<5400;i++){
 const z=24+rand()*24,x=i%3?shore(z)-rand()*6:farBank(z)+rand()*6
 if(trailDistance(x,z)<.97||ground(x,z)<-.13)continue
 const size=.12+rand()*.29
 if(clearing(x,z))continue
 add(clumps,x,ground(x,z)-.041,z,size,size,size,rand()*6,new T.Color().setHSL(.205+rand()*.05,.63,.31))
}
for(let i=0;i<4800;i++){
 const z=-24-rand()*22,x=trail(z)+(rand()-.5)*11
 if(trailDistance(x,z)<.93+rand()*.38||ground(x,z)<-.1)continue
 const size=.098+rand()*.3
 if(clearing(x,z))continue
 add(clumps,x,ground(x,z)-.036,z,size,size,size,rand()*6,new T.Color().setHSL(.18+rand()*.09,.52,.21+rand()*.18))
}
// Keep grass along the longer walk and around the portal landing.
for(let i=0;i<7700;i++){
 const z=-46-rand()*39,x=trail(z)+(i%2?1:-1)*(1.19+rand()*3.9)
 const size=.1+rand()*.26
 add(clumps,x,ground(x,z)-.036,z,size,size,size,rand()*6,new T.Color().setHSL(.18+rand()*.09,.52,.21+rand()*.18))
}
seed=grassSeed
understory({clearing,ground,trail,shore,batch,add,breeze})
details({clearing,ground,trail,rand,batch,add,stone,stoneN})
// Follow the bends with cobbles and larger exposed boulders.
const gravel=batch(new T.IcosahedronGeometry(1,1),rocks.material,1600)
for(let i=0;i<1600;i++){
 const z=i%5?25+rand()*51:-46-rand()*25
 const x=(i%2?shore(z):farBank(z))+rand()*2-1
 const r=.034+rand()**4*.43
 add(gravel,x,ground(x,z)-.038,z,r,r*(.52+rand()*.33),r*1.17,rand()*6,new T.Color().setScalar(.81+rand()*2))
}
lakeside({scene,ground,rock,rockN,stone,stoneN,batch,add,clumps})
// The study atlas is only visible inside the hut. Start it after the
// first frame. Fetch the meadow on approach or on a direct chapter jump.
const study=new T.Texture(),backdrop=new T.Texture()
let meadowRequest
function warmMeadow(){
 city.warm()
 meadowRequest??=loadAsset(loader,'forest/freiburg.webp').then(map=>{
  backdrop.image=map.image
  backdrop.colorSpace=T.SRGBColorSpace
  backdrop.needsUpdate=true
 }).catch(error=>{meadowRequest=null;console.warn('Meadow unavailable',error)})
}
const cabin=buildHut({scene,site,atlas:study,branch,wood,woodN,rock,rockN,stone,stoneN,obstacles})
await prepare('Growing the forest…')
const [groups,woodlandTrees]=await plants
const upgrades=[]
const animateGrove=populate({scene,sun,sunlight,ground,upgrades,shore,farBank,trail,rand,add,batch},groups)
const improveTree=woodlandTrees&&woodland(scene,ground,obstacles,bark,barkN,atlas,woodlandTrees)
await prepare('Preparing the trail…')
const scenes=createScenes(jump)
const narrator=narration()
const story=conversation(renderer.domElement,narrator)
const navigation=controls(renderer.domElement,cam,walkHeight,obstacles)
const {input,move,resume}=navigation
const bend=firstBend(cam,navigation,cabin,ground,tiger,narrator)
const workshop=karters({renderer,scene,cam,navigation,jump,previewTrail,narrator,leadOut:bend.leadOut,passBy:bend.passBy})
const wind=freiburg({renderer,backdrop,cam,navigation,tiger,narrator,leadOut:bend.leadOut})
north=canada({renderer,cam,navigation,tiger,narrator,scene,jump,leaveTown:()=>city.clear(),textures:{bark,barkN,branch,atlas,rock,rockN,stoneN}})
city=aachen({renderer,scene,cam,navigation,tiger,narrator,ground,north,quality,rock,rockN,stone,stoneN,wood,woodN,tree:woodlandTrees?.[2],shrubs:groups[1]})
const lake=lakeChapter({renderer,cam,navigation,tiger,narrator,onWalk:city.start})
const updateMeadow=meadow(scene)
const cull=visibility(scene,cam,river)
const draw=atmosphere(renderer,scene,cam,sun,sunlight)
const clock=new T.Clock()
let encounter=false,elapsed=0,focus=0,average=.03,movingUntil=0
function jump(stage){
 north.clear()
 city.clear()
 lake.clear()
 narrator.reset()
 wind.clear()
 workshop.clear()
 navigation.reset()
 bend.restore('trail')
 tiger.reset()
 encounter=stage!=='forest'
 elapsed=0
 focus=0
 story.restore('approach',0)
 if(!encounter)return
 navigation.pause()
 cam.position.set(0,ground(0,-17.04)+1.55,-17.04)
 cam.rotation.set(-.006,0,0,'YXZ')
 tiger.start()
 elapsed=stage==='leap'?0:stage==='rise'?6.5:10
 story.restore(stage==='leap'?'approach':['rise','choice','contact'].includes(stage)?stage:'leaving',elapsed)
 const {intro,leaving}=story.tick(elapsed)
 tiger.update(elapsed,intro,leaving,0,null)
 if(!tiger.onTrail)return
 if(stage==='canada'){north.start();return}
 if(stage==='garage'){workshop.enter(true);return}
 if(['lake','motor','aachen'].includes(stage)){
  city.warm()
  bend.restore('downstream')
  if(stage==='aachen'){lake.arrive(true);lake.clear();city.start()}
  else if(stage==='lake')lake.arrive(true)
  else lake.launch(true)
  return
 }
 if(stage==='freiburg'){
  warmMeadow()
  bend.restore('downstream')
  wind.meet(true)
  return
 }
 if(stage==='river')resume(matchMedia('(pointer:coarse)').matches?'Left thumb to walk · Right to look':'W A S D to follow Bagh · Drag to look · Shift to run')
 else{
  const mark=bend.restore(stage)
  if(stage==='portal')workshop.returnToPortal()
  tiger.place(mark.x,mark.z,mark.restYaw)
 }
}
// The far side of the exit is the actual trail with Bagh waiting.
let exitMark
function previewTrail(target,time,dt,first){
 if(first){
  const mark=exitMark=bend.restore('downstream')
  navigation.pause()
  tiger.place(mark.x,mark.z,mark.restYaw)
 }
 elapsed+=dt
 tiger.update(elapsed,1,1,dt,exitMark)
 animateTrees(time)
 animateGrove(time,elapsed)
 surface.uniforms.seconds.value=breeze.value=time
 cull(time,renderer.shadowMap.needsUpdate)
 draw(0,true,target)
}
function checkpoint(){
 if(north.active)return 'canada'
 if(city.active)return 'aachen'
 if(lake.active)return lake.inSpace?'motor':'lake'
 if(wind.active())return 'freiburg'
 if(workshop.inside)return 'garage'
 if(!encounter)return 'forest'
 if(story.stage==='approach')return 'leap'
 if(story.stage!=='leaving')return story.stage
 if(!tiger.onTrail)return null
 if(bend.state==='roam')return 'beyond'
 if(bend.state==='trail'||bend.state==='explore')return 'river'
 return ['invitation','quiz','beyond'].includes(bend.state)?bend.state:null
}
jump(scenes.initial)
scenes.track(scenes.initial)
function frame(){
 const dt=min(.115,clock.getDelta()),time=clock.elapsedTime
 narrator.tick(dt)
 if(north.active){
  elapsed+=dt
  north.tick(dt,elapsed,draw,city)
  scenes.track('canada')
  return
 }
 updateMeadow(time,cam.position,!city.active&&!lake.active&&!workshop.inside&&!wind.airborne()&&bend.state==='downstream')
 if(city.inside){
  city.draw(dt,time)
  return
 }
 if(lake.inSpace){
  lake.draw(dt,time)
  scenes.track('motor')
  return
 }
 if(wind.airborne()){
  wind.drawFlight(dt,time)
  return
 }
 if(workshop.inside){
  workshop.tick(dt,time,false)
  scenes.track('garage')
  return
 }
 if(encounter){
  elapsed+=tiger.onTrail?dt:min(dt,.05)
  const {intro,leaving}=story.tick(elapsed)
  const walking=tiger.onTrail
  if(walking&&!workshop.crossing&&!narrator.talking&&document.querySelector('#scene-menu').hidden&&
     ['trail','explore','downstream','beyond','roam'].includes(bend.state)){
   const p=tiger.position,d=p.distanceTo(cam.position)
   const right=cam.matrixWorld.elements
   nearbyBagh(dt,d,((p.x-cam.position.x)*right[0]+(p.z-cam.position.z)*right[2])/Math.max(d,.1))
  }
  let mark=null
  if(walking&&!workshop.crossing){
   if(city.active)mark=city.tick(dt)
   else if(lake.active)mark=lake.tick(dt,time)
   else{
    if(!wind.active())mark=bend.tick(dt)
    if(bend.state==='downstream'){
     if(!meadowRequest)warmMeadow()
     mark=wind.guide(dt,mark)
     if(wind.past&&input.z<=-97.6)lake.arrive()
    }
   }
  }
  if(!workshop.crossing)tiger.update(elapsed,intro,leaving,dt,mark)
  if(!walking&&tiger.onTrail)resume(matchMedia('(pointer:coarse)').matches?'Left thumb to walk · Right to look':'W A S D to follow Bagh · Drag to look · Shift to run')
  focus=smoothstep(elapsed,.82,1.31)*(1-.56*smoothstep(intro,0,1))*(1-smoothstep(leaving,0,.88))
 }else{
  encounter=move(dt)
  tiger.wait(input.x,input.z)
  if(encounter)tiger.start()
 }
 if(city.active)city.animate(time)
 const inGarage=workshop.tick(dt,time,bend.state==='beyond'||bend.state==='roam')
 scenes.track(checkpoint())
 if(inGarage)return
 if(city.across){city.render(draw);return}
 animateTrees(time)
 animateGrove(time,elapsed)
 surface.uniforms.seconds.value=breeze.value=time
 const moved=cull(time,renderer.shadowMap.needsUpdate)
 average+=.095*(dt-average)
 if(moved&&(average>.029||time<movingUntil))movingUntil=time+.32
 draw(focus,time<movingUntil&&(elapsed<1.05||tiger.onTrail))
 renderer.shadowMap.autoUpdate=false
}
// Initialise shadows, upload textures and draw a culled frame before
// removing the loading screen. The importing page waits for this module.
await prepare('Lighting the trail…')
frame()
await prepare('Ready to explore')
frame()
renderer.setAnimationLoop(frame)
texture('study.png').then(map=>study.copy(map)).catch(error=>console.warn('Study unavailable',error))

// Limit large file decodes and uploads to two concurrent tasks. The
// opening version remains usable if any individual upgrade fails.
async function refine(){
 const queue=[]
 function improveMap(texture,path){
  queue.push(async()=>{
   const next=await loadAsset(loader,path)
   texture.dispose()
   texture.image=next.image
   texture.needsUpdate=true
  })
 }
 const surfaces=await Promise.all(materials)
 const priority=[1,8,5,11,6]
 for(const index of priority)improveMap(surfaces[index],materialPath(textures[index],quality))
 queue.push(async()=>{
  const range=new T.Group()
  const high=await surveys(false,quality==='full')
  await valley(range,rock,rockN,shore,farBank,high)
  scene.add(range)
  releaseRange()
 })
 if(quality==='full'){
  queue.push(tiger.refineCoat)
  improveMap(atlas.alphaMap,'forest/fir_tree_01-alpha.jpg')
 }
 for(const i of [0,3,1,2])queue.push(()=>improveTree(i,quality))
 for(const [index,file] of textures.entries()){
  if(!priority.includes(index))improveMap(surfaces[index],materialPath(file,quality))
 }
 for(const [i,name] of grove.entries()){
  if(i<2&&quality==='balanced')continue
  queue.push(async()=>{
   const fine=await plant(name,i,quality)
   for(const update of upgrades[i]||[])update(fine)
  })
 }
 async function worker(){
  while(queue.length){
   const task=queue.shift()
   await new Promise(resolve=>requestAnimationFrame(resolve))
   try{await task()}catch(error){console.warn('Keeping the opening detail',error)}
  }
 }
 await Promise.all([worker(),worker()])
 renderer.shadowMap.needsUpdate=true
}
if(!compact)requestAnimationFrame(()=>refine())
