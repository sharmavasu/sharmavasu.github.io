import {formulaCar} from './formula.js?v=48'
import * as T from './three.module.js'
import {kit,canvasMap,steel,unlit,grain,shadeTexture} from './fabrication.js?v=48'
import {makeBuggy,joint} from './buggy.js?v=48'
import {tubeGeometry} from './notch.js?v=48'

function studio(){
 // Reflection map of the glazed walls, overhead strips and floor.
 const map=canvasMap(1024,512,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  for(const [stop,color] of [[0,'#464d51'],[.34,'#252937'],[.52,'#14181c'],[.66,'#695f53'],[1,'#403a33']])grad.addColorStop(stop,color)
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  for(let i=0;i<12;i++){
   c.fillStyle=i%3?'#fff9e8':'#bccbd5';c.fillRect(i*86,86,65,7)
   c.fillRect(i*86,130,65,5)
   if(i%4!==0)for(let j=0;j<4;j++)c.fillRect(i*86+j*19,186,16,51)
   if(i%2)c.fillRect(i*86,256,7,37)
  }
 })
 map.mapping=T.EquirectangularReflectionMapping
 return map
}

function concrete(){
 const random=grain()
 const map=canvasMap(1024,1024,(c,w,h)=>{
  c.fillStyle='#85827b';c.fillRect(0,0,w,h)
  for(let i=0;i<3400;i++){
   const x=random()*w,y=random()*h,r=2+random()**5*86
   const g=c.createRadialGradient(x,y,0,x,y,r)
   const color=random()>.5?'39,36,32':'194,198,198'
   g.addColorStop(0,'rgba('+color+',.24)');g.addColorStop(1,'rgba('+color+',0)')
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
  const img=c.getImageData(0,0,w,h)
  for(let i=0;i<img.data.length;i+=4){
   const n=(random()-.5)*26
   for(let k=0;k<3;k++)img.data[i+k]+=n
  }
  c.putImageData(img,0,0)
  c.fillStyle='#212122a8';c.fillRect(0,0,w,3);c.fillRect(0,0,3,h)
  for(let i=0;i<2800;i++){
   c.fillStyle=random()<.8?'#1b1b1b55':'#d1ccc379'
   c.fillRect(random()*w,random()*h,random()*3,.7+random())
  }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(6,6)
 return map
}
function dynoStand(){
 const stand=new T.Group()
 const {pipe,box,finish}=kit(stand)
 const base=steel(0x18212a),drum=steel(0x919493,.79,.31),orange=steel(0xd94f22)
 for(const side of [-1,1]){
  const z=side*.636
  box(base,-.85,.018,z,.84,.036,.49)
  box(base,.864,.063,z,.74,.126,.42)
  for(const d of [-1,1]){
   pipe(drum,[-.845+d*.185,.086,z-.2],[-.845+d*.185,.086,z+.2],.094,32)
   box(base,-.845,.094,z+d*.213,.813,.156,.054)
   box(orange,-.845,.128,z+d*.241,.794,.042,.008)
   box(orange,.865+.235*d,.15,z,.077,.082,.351,0,0,d*.39)
  }
 }
 return finish()
}
function shop(scene){
 const rand=grain(71),{box,pipe,line,plate,ring,finish}=kit(scene)
 const steelBlue=steel(0x31424a),beam=steel(0x272e34),silver=steel(0xa1a2a0),red=steel(0xa72919,.37)
 const black=steel(0x17191c,.18),wood=steel(0x976238,.04,.8),paint=steel(0xe59b21,.2)
 const pale=steel(0xa69e8a,.11,.76),glass=unlit(0xd9eff6),light=unlit(0xfffae6)
 // Give the high windows a diffused, slightly dirty finish.
 glass.map=canvasMap(512,512,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#a2bdcf');grad.addColorStop(.6,'#fff9e8');grad.addColorStop(1,'#84948e')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  for(let j=0;j<4800;j++){
   c.fillStyle='rgba(51,50,43,'+rand()**3*.19+')'
   c.fillRect(w*rand(),h*rand(),rand()*3,rand()**3*45)
  }
 })
 const floor=concrete()
 const slab=new T.Mesh(new T.PlaneGeometry(24,24),steel(0xffffff,.19,.68,{map:floor,bumpMap:floor,bumpScale:.018,roughnessMap:floor}))
 slab.rotation.x=-Math.PI/2;slab.receiveShadow=true;scene.add(slab)
 box(beam,0,6.2,0,18,.12,16)
 for(const s of [-1,1]){
  box(pale,0,3,s*6.8,17,6,.2)
  box(steelBlue,0,1.12,s*6.67,17,2.24,.09)
  box(paint,0,2.29,s*6.61,17,.073,.07)
  box(steelBlue,s*7.9,.97,0,.15,1.94,14)
  box(steelBlue,s*7.9,5.7,0,.15,.72,14)
  box(paint,s*1.74,.003,0,.048,.004,5.95)
  box(paint,0,.003,s*2.96,3.52,.004,.049)
  for(let j=-3;j<=3;j++){
   box(beam,j*2.48,3,s*6.52,.16,6,.22)
   for(let i=-3;i<=3;i++)box(silver,j*2.48+i*.31,4.1,s*6.644,.03,3.4,.02)
   if(Math.abs(j)!==1){
    box(glass,j*2.48,4.24,s*6.37,2.18,1.99,.039)
    for(let i=-2;i<=2;i++){
     box(beam,j*2.48+i*.54,4.24,s*6.32,.039,2,.09)
     box(beam,j*2.48,4.24+i*.49,s*6.32,2.22,.048,.09)
    }
   }
   box(glass,s*7.79,3.64,j*1.86,.04,3.38,1.76)
   for(let i=-2;i<=2;i++){
    box(beam,s*7.7,3.64,j*1.86+i*.445,.095,3.42,.033)
    box(beam,s*7.7,3.64+i*.84,j*1.86,.095,.043,1.8)
   }
  }
 }
 for(let i=-2;i<=2;i++){
  const z=i*2.7
  for(const y of [4.96,5.8])box(beam,0,y,z,16,.105,.14)
  for(let x=-8;x<8;x++)pipe(beam,[x,5+(x%2?.78:0),z],[x+1,5+(x%2?0:.78),z],.048,6)
  for(const x of [-5,0,5]){
   box(black,x,4.75,z,2.6,.09,.29)
   for(const k of [-1,1]){
    pipe(beam,[x+k,4.78,z],[x+k,5.77,z],.012)
    box(light,x,4.691,z+k*.081,2.55,.037,.049)
   }
  }
 }
 const banner=canvasMap(1536,400,(c,w,h)=>{
  c.fillStyle='#13191e';c.fillRect(0,0,w,h)
  c.transform(1,0,-.19,1,83,0)
  c.fillStyle='#ee531e';for(let i=0;i<3;i++)c.fillRect(32+i*71,84,54,221)
  c.font='900 178px Arial';c.fillStyle='#f8f1dd';c.fillText('INSPIRED',289,214,788)
  c.font='bold 84px Arial';c.fillStyle='#f08737';c.fillText('K  A  R  T  E  R  S',306,308)
  c.font='900 241px Arial';c.fillStyle='#f6f5e6';c.fillText('07',1166,286)
 })
 plate(unlit(0xffffff,{map:banner}),[[-4.89,2.66,-6.22],[.02,2.66,-6.22],[.02,3.94,-6.22],[-4.89,3.94,-6.22]])
 // Tool chests and hanging spanners.
 for(const x of [-5.45,-2.75,.05,2.86,5.58]){
  box(black,x,.51,-5.89,2.53,1,.78)
  box(wood,x,1.03,-5.89,2.67,.083,.91)
  box(beam,x,1.84,-6.28,2.56,1.31,.11)
  box(light,x,2.57,-6.07,2.42,.039,.083)
  for(const side of [-1,1])for(let k=0;k<6;k++){
   const y=.16+k*.143
   box(red,x+.623*side,y,-5.477,1.2,.133,.057)
   box(silver,x+.623*side,y+.034,-5.439,1.12,.023,.031)
  }
  if(x===.05||x===-5.45){
   for(let i=-1;i<2;i++){
    for(const r of [.26,.286,.31])ring(i?black:red,x+i*.769,1.827,-6.16,r,.016)
    line(black,[[x+i*.769,2.13,-6.14],[x+i*.769+.32,1.76,-6.15],[x+i*.769+.254,1.36,-6.07]],.016)
   }
  }else for(let i=0;i<12;i++){
   const u=x-1.12+i*.19,l=.32+.038*i
   if(i===7||rand()<.08)continue
   pipe(silver,[u,2.31,-6.17],[u,2.31-l,-6.17],.018,7)
   ring(silver,u,2.31,-6.17,.038,.012)
   if(i<5)box(i%3?red:paint,u,2.33-l,-6.17,.055,.197,.05)
   else for(const k of [-1,1])box(silver,u+k*.036,2.31-l,-6.17,.026,.101,.03,0,0,.45*k)
  }
  for(let j=0;j<8;j++){
   const u=x+rand()*2-1,h=.081+rand()*.21
   pipe([paint,red,silver,steelBlue][j%4],[u,1.07,-5.94],[u,1.07+h,-5.94],.051)
   pipe(black,[u,1.07+h,-5.94],[u,1.1+h,-5.94],.031)
  }
 }
 for(let i=0;i<11;i++)pipe(silver,[4.92+i*.08,.03,-3.94],[5.11+i*.08,1.62+rand()*1.6,-4.27],.032)
 for(const side of [-1,1]){
  const x=side*5.85
  for(let k=0;k<4;k++){
   const y=.098+k*.194
   pipe(black,[x,y-.097,-1.87],[x,y+.097,-1.87],.301,40)
   for(let i=-2;i<=2;i++)ring(beam,x,y+i*.034,-1.87,.301,.009,Math.PI/2)
   ring(black,x,y+.081,-1.87,.231,.035,Math.PI/2)
  }
  box(red,x,.498,.37,1.01,.86,.583)
  box(beam,x,.954,.37,1.05,.065,.61)
  for(let i=0;i<6;i++)box(silver,x,.244+i*.122,.68,.94,.022,.025)
  for(const j of [-1,1])pipe(black,[x+j*.404,.079,.098],[x+j*.404,.079,.61],.079)
  line(black,[[x,.92,.52],[x-.62,.62,.6],[x-.64,.018,1],[x-.88,.018,1.9],[x-.45,.02,2.2],[x+.16,.02,1.57],[x-.52,.018,1.84]],.015,62)
 }
 for(const x of [-5.78,-3.3]){
  box(red,x,1.68,-3.41,.317,3.36,.354)
  box(silver,x,.035,-3.41,.64,.068,.72)
  box(silver,x,.61,-3.41,.52,.3,.5)
  box(silver,x+(x< -4?.45:-.45),.736,-3.41,.98,.142,.28)
 }
 finish()
}

// The same composition is used on both sides of the threshold. The round
// aperture needs extra space at the corners, especially around the roll hoop.
export function frameCars(camera,aspect,turn=0,lift=0,aperture=0){
 const {lerp,clamp}=T.MathUtils
 const narrow=clamp((1.4-aspect)/.75,0,1)
 const angle=1.19-.11*narrow+turn
 const tilt=.22+narrow*.15+lift
 const span=lerp(Math.max(3.94,5.95/aspect),6.42,aperture)
 const distance=5.61
 const y=lerp(.36-.29*narrow,.81,aperture)
 const middle=new T.Vector3(.07,y,-1.36)
 camera.position.set(Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt))
 camera.position.multiplyScalar(distance).add(middle)
 if(camera.view?.enabled)camera.clearViewOffset()
 camera.aspect=aspect
 camera.fov=2*Math.atan(.5*span/distance)*180/Math.PI
 camera.lookAt(middle)
 camera.updateProjectionMatrix()
}

export function garage(renderer){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.025,42)
 const env=studio()
 scene.environment=env;scene.environmentIntensity=2.2
 scene.background=new T.Color(0xb7c7d1)
 scene.fog=new T.FogExp2(0x727e8a,.028)
 shop(scene)
 const formula=formulaCar()
 formula.position.set(0,0,-3.03)
 formula.rotation.y=-.17
 scene.add(formula)
 const stand=dynoStand()
 stand.position.copy(formula.position);stand.rotation.copy(formula.rotation)
 stand.visible=false
 scene.add(stand)
 const drive=formula.children.filter(mesh=>mesh.name==='drive-wheel')
 const {group,wheels}=makeBuggy()
 scene.add(group)
 const chassis=group.clone()
 chassis.children[group.children.indexOf(wheels)].visible=false
 chassis.position.set(-4.56,.48,-3.42);chassis.rotation.y=.91
 scene.add(chassis)
 const shadow=shadeTexture()
 for(const wheel of formula.children.filter(m=>m.name.endsWith('-wheel'))){
  const contact=new T.Mesh(new T.PlaneGeometry(.81,.52),unlit(0x060608,{map:shadow,transparent:true,depthWrite:false}))
  contact.rotation.x=-Math.PI/2
  contact.position.copy(wheel.position).applyQuaternion(formula.quaternion).add(formula.position)
  contact.position.y=.009
  scene.add(contact)
 }
 for(const [x,z,w,d,opacity] of [[0,-3.03,4,2.9,.96],[-5.85,-1.87,1.12,1.1,.97],[5.85,-1.87,1.12,1.1,.97],[0,0,3.99,2.85,.98],[-4.56,-3.42,4,3,.8],...[1,-1].flatMap(s=>[1,-1].map(t=>[s*.823,t*.72,.868,.55,.99]))]){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,d),unlit(0x0a0909,{map:shadow,transparent:true,opacity,depthWrite:false}))
  mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.008,z);scene.add(mesh)
 }
 scene.add(new T.HemisphereLight(0xfff8ec,0x9196a6,1.23))
 const key=new T.DirectionalLight(0xffe0b1,4.22)
 key.position.set(-10,4.97,-2.1)
 key.castShadow=true;key.shadow.mapSize.set(2048,2048)
 Object.assign(key.shadow.camera,{left:-4.4,right:4.4,bottom:-4.4,top:4.4,near:.1,far:19})
 key.shadow.normalBias=.003;key.shadow.bias=-.00017
 scene.add(key)
 const rim=new T.DirectionalLight(0xaddaff,1.72)
 rim.position.set(1.9,3.1,-4);scene.add(rim)
 const fill=new T.PointLight(0xfff1d6,21,6)
 fill.position.set(1.8,2.46,1.5);scene.add(fill)
 const {geometry,shape}=tubeGeometry(T)
 const brace=new T.Mesh(geometry,steel(0xe8e6df,.85,.25))
 brace.position.set(...joint);group.add(brace)
 const guide=new T.Mesh(geometry,unlit(0xffba49,{transparent:true,opacity:.45,depthWrite:false}))
 guide.position.set(...joint);group.add(guide)
 let needsShadow=true,lastStand=false
 function draw(target=null){
  const refresh=renderer.shadowMap.needsUpdate,old=renderer.getRenderTarget()
  renderer.shadowMap.needsUpdate=needsShadow||lastStand!==stand.visible
  lastStand=stand.visible
  renderer.setRenderTarget(target)
  renderer.render(scene,camera)
  renderer.setRenderTarget(old)
  renderer.shadowMap.needsUpdate=refresh
  needsShadow=false
 }
 return {camera,scene,env,brace,guide,shape,draw,formula,stand,drive,frameCars}
}
