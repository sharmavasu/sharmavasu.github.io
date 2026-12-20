import * as T from './three.module.js'
import {kit,grain,steel,unlit,canvasMap,shadeTexture} from './fabrication.js?v=48'
const {PI,sin,cos,sqrt}=Math
const {smoothstep,lerp}=T.MathUtils

function subgroup(parent){
 const g=new T.Group()
 parent.add(g)
 return g
}
function turned(k,m,profile,x=0,y=0,z=0){
 k.add(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),48),m,x,y,z)
}
function stripe(k,m,y,r,t){
 k.ring(m,0,y,0,r,t,PI/2)
}
function finishes(){
 const grainMap=canvasMap(512,512,(c,w,h)=>{
  const noise=grain(4702)
  c.fillStyle='#ebebeb';c.fillRect(0,0,w,h)
  for(let i=0;i<2600;i++){
   c.fillStyle=noise()<.5?'#ffffff45':'#00000012'
   c.fillRect(w*noise(),h*noise(),w*noise(),.65)
  }
 })
 return {
  brass:steel(0xe39c4a,.84,.25,{map:grainMap}),
  copper:steel(0x9d471f,.74,.34,{map:grainMap}),
  white:steel(0xf6f3e9,.25,.24),black:steel(0x19232a,.32,.45),
  silver:steel(0xaeb8c0,.86,.24,{map:grainMap}),
  dark:steel(0x445461,.78,.31,{map:grainMap}),
  blue:steel(0x2387a8,.37,.32),orange:steel(0xd76522,.37,.34),
  led:unlit(0x93eeff),amber:unlit(0xffb567),warm:unlit(0xffefd1)
 }
}
function gripper(scene,side,F){
 const {black,white,silver,dark}=F
 const accent=side<0?F.blue:F.orange,light=side<0?F.led:F.amber
 const stand=kit(scene)
 const x=1.12*side,y=.285
 turned(stand,dark,[[0,.001],[.178,.001],[.178,.02],[.17,.024],[.134,.024],[.126,.052],[0,.052]],x)
 turned(stand,white,[[.124,.05],[.125,.062],[.1,.085],[.09,.162],[.082,.19],[.08,.28],[0,.285]],x)
 for(const h of [.094,.145])stand.ring(accent,x,h,0,.1-(h-.094)*.13,.006,PI/2)
 for(let i=0;i<8;i++)stand.pipe(silver,[x+.15*cos(i*PI/4),.02,.15*sin(i*PI/4)],[x+.15*cos(i*PI/4),.038,.15*sin(i*PI/4)],.01,6)
 stand.line(black,[[x,.09,-.09],[x+.14*side,.065,-.2],[x,.021,-.46],[x-.33*side,.018,-.54],[x-side*.41,.02,-.78]],.015)
 stand.pipe(dark,[x-side*.41,0,-.78],[x-side*.41,.037,-.78],.039,24)
 stand.pipe(silver,[x-side*.41,.037,-.78],[x-side*.41,.04,-.78],.026,24)
 stand.finish()
 function motor(k,r){
  k.pipe(dark,[0,0,-r],[0,0,r],r,40)
  for(const s of [-1,1]){
   k.pipe(white,[0,0,s*r*.7],[0,0,s*r*1.04],r*1.02,40,r*.955)
   k.pipe(accent,[0,0,s*r*1.04],[0,0,s*r*1.115],r*.82,40,r*.77)
   k.pipe(dark,[0,0,s*r*1.115],[0,0,s*r*1.155],r*.54,40)
  }
  k.ring(light,0,0,r*1.158,r*.44,.0026)
  k.pipe(silver,[0,0,r*1.15],[0,0,r*1.18],r*.22,16)
  for(let i=0;i<6;i++){
   const a=i*PI/3,u=r*.665*cos(a),v=r*.665*sin(a)
   k.pipe(black,[u,v,r*1.11],[u,v,r*1.14],r*.054,6)
  }
 }
 // The two links have a small Z offset at the elbow so they can fold
 // back along one another without the arm shells intersecting.
 function link(z,r){
  const k=kit(subgroup(scene))
  motor(k,r)
  turned(k,white,[[.057,.04],[.07,.08],[.066,.112],[.051,.14],[.047,.425],[.058,.46],[.058,.515],[.038,.58]],0,0,z)
  turned(k,silver,[[.066,.112],[.068,.12],[.054,.143],[.052,.166]],0,0,z)
  turned(k,dark,[[.052,.166],[.052,.385],[.05,.391]],0,0,z)
  for(const h of [.192,.373])k.ring(accent,0,h,z,.052,.004,PI/2)
  k.line(black,[[-.05,.045,z],[-.095,.165,z],[-.072,.36,z],[-.093,.55,z],[-.046,.597,z]],.011)
  for(const h of [.219,.339])k.pipe(silver,[-.093,h,z],[-.043,h,z],.014)
  return k.finish()
 }
 const shoulder=link(-.048,.091),elbow=link(.048,.088)
 shoulder.position.set(x,y,0)
 const k=kit(subgroup(scene))
 motor(k,.065)
 k.pipe(dark,[0,0,0],[-side*.088,0,0],.054,28)
 k.pipe(silver,[-side*.06,0,0],[-side*.083,0,0],.058,28)
 k.box(black,-side*.11,0,0,.061,.08,.14)
 k.box(light,-side*.109,0,.071,.026,.006,.002)
 for(const s of [-1,1]){
  k.box(silver,-side*.164,0,.045*s,.07,.03,.019)
  k.box(dark,-side*.195,0,.033*s,.03,.033,.031)
 }
 const hand=k.finish()
 const pin=kit(subgroup(scene))
 pin.pipe(F.brass,[0,0,0],[.08*side,0,0],.012,16)
 pin.box(accent,.074*side,0,0,.018,.04,.046)
 const latch=pin.finish()
 return (u,v,pull,away)=>{
  latch.position.set(u+side*(.104+pull*.1+away*.317),v+away*.17,0)
  // Inverse kinematics for two equal links in the work plane. Choose
  // the elbow above the line from shoulder to wrist on both arms.
  const dx=u+side*(.37+pull*.1+away*.317)-x,dy=v+away*.17-y
  const k=sqrt(.58**2/(dx*dx+dy*dy)-.25)
  const a=dx*.5+side*dy*k,b=dy*.5-side*dx*k
  elbow.position.set(x+a,y+b,0)
  shoulder.rotation.z=-Math.atan2(a,b)
  elbow.rotation.z=-Math.atan2(dx-a,dy-b)
  hand.position.set(x+dx,y+dy,0)
 }
}
export function lantern(scene,F=finishes()){
 const {copper,brass,black}=F
 const base=kit(scene),glass=kit(subgroup(scene)),cap=kit(subgroup(scene))
 turned(base,brass,[[0,.003],[.147,.003],[.148,.022],[.135,.026],[.13,.039],[.142,.047],[.14,.052],[.12,.092],[.094,.108],[.11,.122],[.115,.135],[0,.135]])
 for(const [h,r] of [[.03,.134],[.053,.139],[.114,.105]])stripe(base,copper,h,r,.004)
 for(let i=0;i<20;i++){
  const a=i*PI/10
  base.box(black,sin(a)*.132,.07,cos(a)*.132,.013,.019,.005,-.48,a)
 }
 // Crystal chimney. The silvered edge and twisted cage reflect the lab.
 const crystal=steel(0x84ddec,.08,.11,{transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide})
 turned(glass,crystal,[[.087,.157],[.111,.198],[.12,.231],[.112,.34],[.097,.445],[.091,.495]])
 for(const h of [.135,.479]){
  turned(glass,brass,[[0,h],[.119,h],[.12,h+.008],[.11,h+.016],[.111,h+.032],[.118,h+.038],[.118,h+.043],[0,h+.043]])
  stripe(glass,copper,h+.009,.117,.003)
 }
 for(const s of [-1,1]){
  glass.line(brass,[[s*.103,.162,0],[s*.147,.196,0],[s*.147,.419,0],[s*.106,.508,0]],.011)
  for(const z of [-1,1]){
   glass.line(copper,[[s*.102,.169,z*.041],[s*.1,.225,z*.077],[s*.03,.34,z*.11],[-s*.087,.48,z*.051]],.0032)
  }
 }
 turned(cap,brass,[[0,.522],[.117,.522],[.118,.554],[.143,.558],[.151,.566],[.123,.578],[.082,.623],[.076,.64],[.076,.677],[.085,.685],[.082,.693],[.029,.704],[0,.704]])
 for(const h of [.536,.548,.642,.675])stripe(cap,copper,h,h<.6?.118:.076,.003)
 for(let i=0;i<22;i++){
  const a=PI*i/11
  cap.box(black,sin(a)*.076,.659,cos(a)*.076,.01,.022,.003,0,a)
 }
 cap.line(brass,[[-.125,.56,0],[-.17,.73,0],[-.12,.825,0],[0,.864,0],[.12,.825,0],[.17,.73,0],[.125,.56,0]],.009,42)
 for(const s of [-1,1])cap.pipe(copper,[s*.118,.563,.015],[s*.118,.563,-.015],.02)
 const filament=unlit(0x814422)
 const points=[]
 for(let i=0;i<=96;i++){
  const a=PI*i/8
  points.push([.034*sin(a),.208+i*.002,.034*cos(a)])
 }
 glass.line(filament,points,.004,224)
 for(const [x,y] of [[-.03,.21],[.03,.402]])glass.pipe(copper,[x,.161,.032],[0,y,.032],.002)
 base.finish()
 return {glass:glass.finish(),cap:cap.finish(),filament}
}

function workshop(scene,F){
 const {box,pipe,ring,plate,finish}=kit(scene)
 const {silver,dark,black,led,amber,warm,brass}=F,rand=grain(91)
 const wall=steel(0x223341,.11,.92),bed=steel(0x404d58,.66,.46,{map:silver.map})
 // T-slot fixture bed, engraved scale and machine screws.
 box(dark,0,-.12,-.2,4,.185,2.4)
 for(let i=-6;i<=10;i++){
  const z=i*.15
  box(bed,0,-.017,z,4,.034,.145)
  for(const x of [-1.8,-1.49,-.824,.824,1.49,1.8]){
   pipe(black,[x,-.003,z],[x,.001,z],.013,12)
   pipe(silver,[x,.001,z],[x,.003,z],.009,6)
  }
 }
 for(let i=-70;i<=70;i++){
  const l=i%10===0?.05:i%5===0?.032:.018
  box(i===0?amber:silver,i*.01,.001,.183+l/2,.0018,.001,l)
 }
 ring(brass,0,.003,0,.168,.003,PI/2)
 for(const x of [-1.12,0,1.12]){
  const shadow=new T.Mesh(new T.PlaneGeometry(.7,.7),unlit(0x000000,{map:shadeTexture(),depthWrite:false,transparent:true}))
  shadow.position.set(x,.004,0);shadow.rotation.x=-PI/2;scene.add(shadow)
 }
 box(wall,0,1,-3.6,16,7,.4)
 // Aged steel cupboards, oscilloscopes, parts bins and loose cables.
 for(let i=-4;i<=4;i++){
  const x=i*1.16
  box(black,x,-.275,-2.61,1.14,.75,.78)
  box(bed,x,.146,-2.61,1.16,.04,.82)
  for(let j=0;j<5;j++){
   box(wall,x,.05-.14*j,-2.19,1.105,.13,.042)
   box(dark,x,.083-.14*j,-2.155,.98,.03,.036)
  }
  box(black,x,1.51,-2.93,1.15,.084,.61)
  box(warm,x,1.46,-2.75,.99,.02,.011)
  for(let j=0;j<8;j++){
   box(dark,x+j*.14-.485,1.67,-2.94,.132,.232,.375)
   box(silver,x+j*.14-.485,1.708,-2.74,.069,.035,.01)
  }
  if(i===0)continue
  if(i===-1||i===2){
   // A small tool rack and spools opposite the measurement equipment.
   for(let j=0;j<5;j++){
    const u=x-.31+j*.162,h=.73+rand()*.28
    pipe(silver,[u,h,-3.17],[u,h-.25,-3.17],.014)
    ring(silver,u,h,-3.17,.044,.012)
    pipe(j%3===0?F.orange:F.blue,[u,h-.25,-3.17],[u,h-.44,-3.17],.028)
   }
   for(let n=0;n<3;n++){
    const u=x-.41+n*.23
    pipe(black,[u,.17,-2.53],[u,.19,-2.53],.11)
    pipe(n===1?brass:F.copper,[u,.19,-2.53],[u,.37,-2.53],.091)
    pipe(dark,[u,.37,-2.53],[u,.392,-2.53],.11)
   }
   continue
  }
  for(let j=0;j<(i===1?2:3);j++){
   const y=.266+.179*j
   box(dark,x,y,-2.55,.592,.172,.48)
   box(black,x-.127,y,-2.295,.25,.108,.02)
   for(let n=0;n<5;n++){
    const u=x+.033+n*.046
    pipe(silver,[u,y,-2.317],[u,y,-2.258],.018)
    box(rand()>.4?led:amber,u,y+.046,-2.30,.016,.006,.02)
   }
   for(let n=0;n<45;n++){
    box(i%2?led:amber,x-.22+n*.004,y+.026*sin(.51*n+j),-2.28,.004,.01,.001)
   }
  }
  for(let j=0;j<12;j++){
   const u=x-.47+rand()*.75
   box([black,brass,wall][j%3],u,.18,-2.58,.25,.023,.035,0,rand()*1.6)
  }
  for(let j=0;j<6;j++){
   const h=.23+rand()*.73
   pipe(silver,[x+.4,.17,-2.53],[x+.34+rand()*.23,h,-2.6+rand()*.18],.018)
  }
  ring(black,x,1.14,-3,.18,.023)
 }
 // Tall divided windows, blue dusk overhead.
 const panes=unlit(0xffffff,{map:canvasMap(128,256,c=>{
  const grad=c.createLinearGradient(0,0,0,256)
  grad.addColorStop(0,'#121c38');grad.addColorStop(.72,'#6c99b4');grad.addColorStop(1,'#df9c64')
  c.fillStyle=grad;c.fillRect(0,0,128,256)
  for(let i=0;i<1800;i++){c.fillStyle='#15232c1c';c.fillRect(rand()*128,rand()*256,1,rand()*11)}
 })})
 for(let i=-7;i<8;i++){
  const x=i*.86
  box(black,x,2.82,-3.3,.87,2.45,.086)
  plate(panes,[[x-.4,1.73,-3.19],[x+.4,1.73,-3.19],[x+.4,3.96,-3.19],[x-.4,3.96,-3.19]])
  box(black,x,2.9,-3.17,.014,2.22,.024)
 }
 for(let i=0;i<7;i++)box(black,0,1.76+i*.37,-3.15,13,.021,.034)
 // Technical drafting sheet on the rear cabinet.
 const chart=unlit(0xffffff,{map:canvasMap(768,576,(c,w,h)=>{
  c.fillStyle='#163140';c.fillRect(0,0,w,h)
  c.fillStyle='#395664'
  for(let i=0;i<w;i+=24){c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)}
  c.fillStyle='#81b5ca';c.font='bold 22px monospace';c.fillText('RWTH AACHEN   /   MANIPULATOR 02',36,48)
  c.strokeStyle='#709ead';c.lineWidth=2
  for(const s of [-1,1]){
   c.beginPath();c.moveTo(384+s*300,468);c.lineTo(384+s*261,172);c.lineTo(384+s*132,294);c.lineTo(384+s*88,294);c.stroke()
   for(const [x,y] of [[300,468],[261,172],[132,294]]){
    c.beginPath();c.arc(384+s*x,y,19,0,2*PI);c.stroke()
   }
   c.beginPath();c.arc(384+s*280,468,330,PI,2*PI);c.stroke()
  }
  c.strokeRect(302,270,164,175);c.strokeRect(285,451,198,23)
  c.strokeStyle='#d89852';c.beginPath();c.moveTo(384,134);c.lineTo(384,508);c.stroke()
 })})
 box(black,0,.818,-3.10,1.38,1.067,.083)
 plate(chart,[[-.66,.32,-3.05],[.66,.32,-3.05],[.66,1.31,-3.05],[-.66,1.31,-3.05]])
 for(const side of [-1,1]){
  const x=side*1.62
  box(black,x,1.33,-.91,.053,2.92,.06)
  box(led,x-side*.032,1.31,-.91,.014,2.43,.024)
 }
 finish()
 const env=canvasMap(512,256,c=>{
  c.fillStyle='#314257';c.fillRect(0,0,512,256)
  c.fillStyle='#202025';c.fillRect(0,128,512,128)
  for(let i=0;i<8;i++){
   c.fillStyle=i%2?'#ffd39a':'#dae8ff'
   c.fillRect(i*64+9,62,48,7)
   c.fillRect(i*64+9,90,7,48)
   if(i%2)c.fillRect(i*64+21,90,19,48)
  }
 })
 env.mapping=T.EquirectangularReflectionMapping
 scene.environment=env;scene.environmentIntensity=2.3
 scene.fog=new T.Fog(0x0c1e2c,3.95,7.85)
 scene.background=new T.Color(0x102438)
 scene.add(new T.HemisphereLight(0xc5e2ff,0x684a3b,.92))
 const key=new T.DirectionalLight(0xffecd8,3.42)
 key.position.set(-2,4,2)
 key.castShadow=true
 key.shadow.mapSize.set(1024,1024)
 Object.assign(key.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:1,far:10})
 key.shadow.normalBias=.0018;key.shadow.bias=-.00022
 const rim=new T.DirectionalLight(0x9fdcff,3)
 rim.position.set(1,2,-4)
 scene.add(key,rim)
}
export function bench(renderer,reduced){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.05,30)
 const F=finishes()
 workshop(scene,F)
 const left=gripper(scene,-1,F),right=gripper(scene,1,F)
 const {glass,cap,filament}=lantern(scene,F)
 const glow=new T.PointLight(0xffa441,0,2.8)
 glow.position.set(0,.336,0)
 const halo=new T.Sprite(new T.SpriteMaterial({
  map:canvasMap(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,64)
   g.addColorStop(0,'#fffdea');g.addColorStop(.15,'#ffd466ab')
   g.addColorStop(.42,'#ff862534');g.addColorStop(1,'#ff421100')
   c.fillStyle=g;c.fillRect(0,0,128,128)
  }),depthWrite:false,blending:T.AdditiveBlending
 }))
 halo.position.set(0,.315,.135)
 halo.renderOrder=9
 scene.add(glow,halo)
 const guide=new T.Mesh(new T.CylinderGeometry(.123,.123,.37,40,1,true),
  unlit(0x6bd6ff,{opacity:.09,transparent:true,depthWrite:false}))
 const rim=new T.Mesh(new T.TorusGeometry(.121,.0035,6,48),unlit(0xadf8ff))
 rim.rotation.x=PI/2
 scene.add(guide,rim)
 return m=>{
  const finish=smoothstep(m.lit,0,reduced?.08:1.9)
  const lift=1-smoothstep(m.lower,0,1)
  const a=m.step===0?.182*lift:0,b=m.step===0?.226:m.step===1?.226*lift:0
  const x=-m.offset[0],u=m.offset[1]
  glass.position.set(x,a,0)
  cap.position.set(u,b,0)
  const retract=smoothstep(m.lit,0,.8)
  left(x,a+.157,m.release[0],retract)
  right(u,b+.538,m.release[1],retract)
  guide.visible=rim.visible=m.step<2
  guide.scale.y=m.step===0?1:.15
  guide.position.y=m.step===0?.326:.55
  rim.position.y=m.step===0?.522:.586
  rim.material.color.setHex(m.step===0?0x99edff:0xffb572)
  guide.material.color.copy(rim.material.color)
  const intensity=smoothstep(m.lit,0,.47)
  glow.intensity=intensity*(.64+(reduced?0:.04*sin(11*m.lit)))
  halo.material.opacity=intensity
  halo.scale.set(.62,.85,1)
  filament.color.setHex(intensity>.01?0xfff8c4:0x732e09)
  camera.aspect=innerWidth/innerHeight
  const span=lerp(Math.max(2.12,3.48/camera.aspect),Math.max(1.59,1.92/camera.aspect),finish)
  const turn=reduced?0:finish*.38
  camera.position.set(3.3*sin(turn),1.11,3.3*cos(turn))
  camera.lookAt(0,lerp(.36,.406,finish),0)
  camera.fov=2*Math.atan(span/6.6)*180/PI
  camera.updateProjectionMatrix()
  const old=renderer.shadowMap.needsUpdate
  renderer.shadowMap.needsUpdate=true
  renderer.render(scene,camera)
  renderer.shadowMap.needsUpdate=old
 }
}
