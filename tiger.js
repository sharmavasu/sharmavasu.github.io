import {companion} from './companion.js?v=35'
import {roarAtLaunch} from './soundscape.js?v=69'
import {muzzle} from './muzzle.js?v=35'
import {loadPacked} from './forest-assets.js?v=66'
import {skin} from './skin.js?v=35'
import {groom} from './coat.js?v=48'
import * as T from './three.module.js'
import {MeshoptDecoder} from './meshopt_decoder.mjs'
import {GLTFLoader} from './GLTFLoader.js'

const {smoothstep,lerp,clamp}=T.MathUtils
const {sin,atan2,hypot}=Math
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const veil=document.querySelector('#veil'),words=document.querySelector('#words')
const asset=loadPacked(new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),'bengal','./forest/bengal.glb?v=8')

export async function createTiger(scene,cam,ground,obstacles){
 const {scene:body,animations}=await asset
 const model=body.getObjectByName('Bengal')
 model.frustumCulled=false
 model.receiveShadow=true
 model.material.roughness=.91
 model.material.metalness=0
 model.material.normalScale.setScalar(.58)
 // Evaluate both actions from absolute time. The procedural breathing,
 // tracking and foot corrections below must never feed back into the clips.
 const tracks=new Map()
 for(const clip of animations)for(const track of clip.tracks){
  const joint=body.getObjectByName(track.name.split('.')[0])
  if(!tracks.has(joint))tracks.set(joint,{})
  tracks.get(joint)[clip.name]=track.createInterpolant()
 }
 const q=new T.Quaternion()
 function pose(t,lower=0){
  const blend=smoothstep(t,3.07,3.42)
  for(const [joint,{Pounce,Offer}] of tracks){
   if(Pounce)joint.quaternion.fromArray(Pounce.evaluate(t))
   else joint.quaternion.identity()
   if(Offer)joint.quaternion.slerp(q.fromArray(Offer.evaluate(lower>0?1.85*(1-lower):t-3.25)),blend)
  }
 }
 const bone=name=>body.getObjectByName(name)
 const chest=bone('Chest'),head=bone('Head'),neck=bone('Neck')
 const jaw=muzzle(head)
 let called=false
 const joints=skin(model)
 const face=await groom(model,head,joints.apply)
 const origin=new T.Vector3(-3.75,0,-22.8)
 const view=new T.Vector3(),direction=new T.Vector3()
 const target=new T.Quaternion(),initial=new T.Quaternion()
 const start=()=>{view.copy(cam.position);initial.copy(cam.quaternion)}
 function wait(x,z){
  body.visible=true
  body.position.set(origin.x,ground(origin.x,origin.z)+.375,origin.z)
  body.rotation.y=atan2(x-origin.x,z-origin.z)
  pose(0)
  neck.position.y=.046;neck.position.z=.298
  joints.update()
 }
 body.position.copy(origin)
 body.scale.set(.891,.96,1.04)
 scene.add(body)
 body.visible=false
 // Keep the face readable under deep shade from the trees.
 const bounce=new T.PointLight(0xffecd4,0,3,1.4)
 scene.add(bounce)
 const contacts=['WristR','WristL','FootR','FootL'].map(name=>bone(name))
 // Project onto the height field, including slopes where a flat contact
 // plane could clip into the trail or hover above it.
 const shade=Array.from({length:5},()=>new T.Vector3(0,0,0))
 const limbs=['R','L'].map(side=>({
  shoulder:bone('Shoulder'+side),elbow:bone('Elbow'+side),wrist:bone('Wrist'+side),
  hip:bone('Thigh'+side),knee:bone('Knee'+side),hock:bone('Hock'+side),foot:bone('Foot'+side),
  blade:bone('Scapula'+side),sign:side==='R'?-1:1
 }))
 const pt=new T.Vector3(),local=new T.Vector3(),end=new T.Vector3()
 // Solve each loaded foreleg from its moving shoulder to a planted wrist.
 // Offsetting the target in world space lets the body continue over the paw.
 function support(limb,t,brake,floor,lower,step){
  const {shoulder,elbow,wrist,sign}=limb
  const right=sign<0
  const contact=right?1.206:1.273
  const w=smoothstep(t,contact-.085,contact+.018)*(right?1:1-smoothstep(t,3.25,3.63)+smoothstep(lower,.79,1))
  if(!w)return
  const z=.34+(right?.043:-.046)+brake+(step?.z||0)
  pt.set(sign*.267,0,z)
  body.localToWorld(pt)
  pt.y=lerp(floor,ground(pt.x,pt.z),.88)+.125+(step?.lift||0)
  if(step){pt.copy(step.point);pt.y+=.125}
  local.copy(pt)
  shoulder.parent.worldToLocal(local).sub(shoulder.position)
  if(step){
   shoulder.rotation.order='ZXY'
   shoulder.rotation.z=clamp(atan2(local.x,-local.y),-.255,.255)
   local.y=-hypot(local.x,local.y)
  }
  const l1=Math.hypot(elbow.position.y,elbow.position.z)
  const l2=Math.hypot(wrist.position.y,wrist.position.z)
  const d=clamp(Math.hypot(local.y,local.z),.27,l1+l2-.0001)
  const phi=Math.acos(clamp((d*d-l1*l1-l2*l2)/(2*l1*l2),-1,1))
  const a=atan2(-local.z,-local.y)+atan2(l2*sin(phi),l1+l2*Math.cos(phi))
  const offset1=atan2(-elbow.position.z,-elbow.position.y)
  const offset2=atan2(-wrist.position.z,-wrist.position.y)
  shoulder.rotation.x=lerp(shoulder.rotation.x,a-offset1,w)
  elbow.rotation.x=lerp(elbow.rotation.x,-phi+offset1-offset2,w)
  elbow.getWorldQuaternion(q)
  end.set(0,0,1).applyQuaternion(q).applyAxisAngle(T.Object3D.DEFAULT_UP,-body.rotation.y)
  wrist.rotation.x=lerp(wrist.rotation.x,atan2(end.y,end.z),w)+(step?.curl||0)*.78
 }
 // Keep each hind foot at a fixed patch of soil through compression and
 // recovery. Resolve the knee forward and leave the short metatarsal upright.
 function hindSupport({sign,hip,knee,hock,foot},t,step){
  const contact=sign<0?1.319:1.372
  const w=smoothstep(t,contact-.079,contact+.028)
  if(!w)return
  pt.set(sign*.155,0,-.59+.044*sign+(step?.z||0))
  body.localToWorld(pt)
  pt.y=ground(pt.x,pt.z)+.089+(step?.lift||0)
  if(step){pt.copy(step.point);pt.y+=.089}
  local.copy(pt)
  hip.parent.worldToLocal(local).sub(hip.position).sub(foot.position)
  if(step){
   hip.rotation.order='ZXY'
   hip.rotation.z=clamp(atan2(local.x,-local.y),-.29,.29)
   local.y=-hypot(local.x,local.y)
  }
  const a=Math.hypot(knee.position.y,knee.position.z)
  const b=Math.hypot(hock.position.y,hock.position.z)
  const d=clamp(Math.hypot(local.y,local.z),.24,a+b-.001)
  const angle=Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1))
  const tilt=atan2(-local.z,-local.y)-atan2(b*sin(angle),a+b*Math.cos(angle))
  const upper=atan2(-knee.position.z,-knee.position.y)
  const lower=atan2(-hock.position.z,-hock.position.y)
  hip.rotation.x=lerp(hip.rotation.x,tilt-upper,w)
  knee.rotation.x=lerp(knee.rotation.x,angle+upper-lower,w)
  hock.rotation.x=lerp(hock.rotation.x,lower-tilt-angle,w)
  foot.rotation.x*=1-w
 }
 const pulse=(t,start,peak,stop)=>smoothstep(t,start,peak)*(1-smoothstep(t,peak,stop))
 const walkFrom=new T.Vector3(),walkAim=new T.Quaternion()
 let onTrail=false,transition=null
 function settleIntoWalk(t){
  // Carry the last pose of the greeting across the animation handoff.
  // Blend local joints only so the follower still responds to movement.
  const joints=[]
  body.traverse(b=>{
   if(b.isBone)joints.push({b,position:b.position.clone(),rotation:b.quaternion.clone()})
  })
  transition={t,joints}
 }
 let leadTrail=companion(body,ground,obstacles)
 function walk(t,dt,mark){
  const {floor,beat,gait,turn,feet,look}=leadTrail(dt,cam.position,mark)
  pose(t,1)
  const breath=sin(t*2.63)
  const sway=sin(beat)*gait
  const load=(feet[0][0].load-feet[1][0].load)*gait
  bone('Pelvis').rotation.y=-.043*sway
  bone('Spine').rotation.y=.061*sway+.058*turn
  chest.position.set(-.016*load,.045+.008*breath+.012*gait*sin(2*beat),.34+.012*sway)
  chest.rotation.z=.026*sway-.022*load
  neck.position.set(0,.046-.057*gait-.015*gait*sin(beat*2-.45),.298+.02*gait)
  neck.rotation.x=.043+.079*gait
  neck.rotation.y=.34*look+.052*turn
  head.rotation.x=-.063+.02*breath+.038*gait+.012*gait*sin(2*beat)
  head.rotation.y=.52*look+.069*turn+.018*sin(t*1.8)
  bone('Tail').rotation.z=.28*sin(2.1*t)+.17*sway-.13*turn
  bone('TailMid').rotation.z=.31*sin(2.1*t-.6)
  bone('TailEnd').rotation.z=.44*sin(2.1*t-1.1)
  bone('Tail').rotation.x=.19*gait
  bone('Tail').rotation.y=-.26*turn
  bone('TailMid').rotation.y=.11*sin(1.8*t)-.14*turn
  if(mark?.fear){
   const fear=mark.fear,flinch=mark.flinch||0
   chest.position.y-=.069*fear+.048*flinch
   neck.position.y-=.095*fear
   neck.position.z-=.09*flinch
   head.rotation.x-=.22*fear+.12*flinch
   head.rotation.y+=fear*(.26*sin(t*3.3)+.022*sin(t*21))
   bone('EarR').rotation.z+=.85*fear
   bone('EarL').rotation.z-=.85*fear
   bone('Tail').rotation.x+=.36*fear
   bone('TailEnd').rotation.z+=.41*fear*sin(t*8)
  }
  for(const limb of limbs){
   const {blade,sign}=limb
   const [fore,rear]=feet[sign<0?0:1]
   blade.position.set(sign*.207,.135+.21*fore.lift-.013*sign*sway,-.01+.36*fore.z)
   support(limb,t,0,floor,1,fore)
   hindSupport(limb,t,rear)
  }
  if(transition){
   const weight=1-smoothstep(t-transition.t,0,.42)
   for(const {b,position,rotation} of transition.joints){
    b.position.lerp(position,weight)
    b.quaternion.slerp(rotation,weight)
   }
   if(weight===0)transition=null
  }
  face(t,breath)
  joints.update(.26*gait+.16*sway,.26*gait-.16*sway,0,breath,0)
  shade[0].set(body.position.x,body.position.z,.76)
  for(const [i,joint] of contacts.entries()){
   joint.getWorldPosition(pt)
   shade[i+1].set(pt.x,pt.z,.87*(1-smoothstep(pt.y-ground(pt.x,pt.z),.15,.29)))
  }
 }
 function update(t,intro,leaving,dt,mark){
  if(onTrail){walk(t,dt,mark);return}
  const lower=smoothstep(intro,0,.94)
  const portrait=smoothstep(intro,0,reduced?.18:1.08)
  const standing=smoothstep(leaving,0,reduced?.18:1.21)
  const launch=.43,land=1.22,stop=1.355
  if(!called&&t>=launch-.061){
   called=true
   // A scene shortcut can start after landing. Only a real leap should roar.
   if(t<land)roarAtLaunch()
  }
  const snarl=smoothstep(t,.335,.543)*(1-smoothstep(t,.92,1.46))
  const opening=snarl*(.94+.06*sin(31*t))
  jaw(opening)
  const u=clamp((t-launch)/(land-launch),0,1)
  const fall=smoothstep(t,1.095,1.68),settle=smoothstep(t,2.03,4.63)
  const reach=smoothstep(t,3.25,5.1)*(1-lower)
  const shock=pulse(t,1.09,1.25,3.27)
  const distance=hypot(view.x-origin.x,view.z-origin.z)
  direction.set(view.x-origin.x,0,view.z-origin.z).normalize()
  const yaw=atan2(direction.x,direction.z)
  // Constant horizontal velocity in flight, continuous with the push-off
  // and the short braking stride. The vertical arc follows gravity.
  const push=launch-.14,slow=stop-land
  const speed=(distance-.895)/(push*.5+land-launch+slow*.5)
  const extra=speed*slow*.5*(1-clamp((t-land)/slow,0,1))**2
  const travel=t<launch?speed*.5*Math.max(0,t-.14)**2/push:
    speed*(push*.5+(land-launch)*u+slow*.5)-extra
  const lift=.5*9.81*(land-launch)**2*u*(1-u)
  const load=pulse(t,1.174,1.322,1.727)
  const rebound=pulse(t,1.338,1.58,1.98)
  const impactAge=Math.max(0,t-land)
  const settleMass=sin(impactAge*19)*Math.exp(-impactAge*6)
  const pushOff=pulse(t,.02,.24,.54)
  const compress=.365*(1-smoothstep(t,.246,.465))+.062*pulse(t,0,.2,.39)+.129*load-.034*rebound+.026*settleMass
  const floor=ground(view.x-.895*direction.x,view.z-.895*direction.z)
  body.visible=true
  const bank=sin(Math.PI*u),breath=sin(t*2.63)+.21*sin(t*5.26)
  const turn=.146*bank+.127*smoothstep(t,1.14,1.48)
  body.rotation.y=yaw+turn
  body.rotation.z=-.065*bank+.041*pulse(t,1.14,1.25,1.64)
  body.position.copy(origin).addScaledVector(direction,travel)
  body.position.y=.733+lerp(ground(origin.x,origin.z),floor,u)+lift-compress
  shade[0].set(body.position.x,body.position.z,.74-lift*.77)
  pose(t,lower)
  const swing=pulse(t,.22,.75,1.39)
  const curiosity=pulse(t,3.22,3.93,5.36)
  const balance=pulse(t,3.21,3.81,5.19)+.61*reach
  const left=pulse(t,1.235,1.361,1.79)+.48*pushOff+.47*curiosity+.26*reach
  const right=pulse(t,1.172,1.302,1.721)+.74*pushOff+.56*balance
  chest.position.y=.045+.009*breath-.014*load-.012*settleMass
  chest.rotation.z+=.058*(right-left)-.041*balance
  chest.position.z=.34+.035*load-.015*rebound
  chest.position.x=-.043*balance
  neck.position.y=.046-.053*swing-.025*load+.039*settle-.023*curiosity
  neck.position.z=.298+.035*bank+.024*curiosity
  neck.rotation.x+=-.08*snarl+.062*settleMass+.127*fall-.074*settle+.012*breath
  neck.rotation.y=-.42*turn
  head.rotation.x+=.328*fall-.17*settle+.017*breath+.062*curiosity
  head.rotation.y+=.014*sin(t*1.81)-.64*turn+.062*pulse(t,2.11,2.43,2.98)
  head.rotation.z+=.036*bank-.035*curiosity
  const glance=atan2(cam.position.x-body.position.x,cam.position.z-body.position.z)-yaw
  const follow=clamp(atan2(sin(glance),Math.cos(glance)),-.85,.85)
  neck.rotation.y+=standing*.33*follow
  head.rotation.y+=standing*.49*follow
  head.rotation.x+=portrait*(-.126+.037*sin(1.88*intro))-.104*standing
  head.rotation.z+=portrait*.035*sin(intro*1.56)
  const twitch=(t-2.26)%4.79
  if(twitch>0)bone('EarR').rotation.z+=.27*sin(22*twitch)*Math.exp(-6*twitch)
  bone('Tail').rotation.z+=.31*sin(3.7*t)*(.53+bank)
  bone('TailEnd').rotation.z+=.5*sin(3.7*t-.83)
  for(const limb of limbs){
   const {blade,sign}=limb
   const force=sign>0?left:right
   const offer=sign>0?reach:0
   blade.position.z=-.01+.055*swing-.044*force+.019*sign*bank+.068*offer
   blade.position.y=.135+.041*force+.01*bank-.036*offer
   blade.position.x=sign*(.207+.015*force-.022*offer)
   limb.shoulder.rotation.x+=.052*offer
   limb.elbow.rotation.x-=.042*offer
   limb.wrist.rotation.x+=(.32-.07*sign)*bank
   limb.wrist.rotation.z+=sign*.093*bank+.11*offer
   limb.wrist.rotation.x+=offer*(.039+.014*breath)
   limb.shoulder.rotation.x+=(sign*.094+.08)*bank
   if(sign>0)limb.shoulder.quaternion.premultiply(q.setFromAxisAngle(T.Object3D.DEFAULT_UP,-.194*reach))
   support(limb,t,extra/1.04,floor,lower)
   hindSupport(limb,t)
  }
  face(t,breath)
  joints.update(left,right,bank,breath,opening)
  for(const [i,joint] of contacts.entries()){
   joint.getWorldPosition(pt).addScaledVector(direction,.05)
   const y=ground(pt.x,pt.z)
   shade[i+1].set(pt.x,pt.z,.92*(1-smoothstep(pt.y-y,.16,.39)))
  }
  const recoil=(1.23+.36*(cam.aspect<.75))*fall-.24*settle+.98*portrait
  const jolt=reduced?0:pulse(t,1.095,1.21,1.58)
  cam.position.copy(view).addScaledVector(direction,recoil)
  cam.position.y=lerp(view.y,floor+.425,fall)+.419*settle+.27*portrait-.048*jolt-(reduced?0:.074*settleMass)
  const aim=atan2(body.position.y+.285-.128*reach-cam.position.y,Math.max(.28,distance-travel+recoil-.58))
  const roll=reduced?0:shock*(.235+.056*sin(17*t))+.095*jolt
  target.setFromEuler(new T.Euler(clamp(aim-portrait*(cam.aspect<.8?.267:.216),-.52,.66),yaw,roll,'YXZ'))
  cam.quaternion.copy(initial).slerp(target,smoothstep(t,0,.54))
  // Step to the open side of the trail while standing up. End at the
  // same eye height and orientation that the navigation controller adopts.
  if(standing>0){
   const side=body.position.x<0?1:-1
   walkFrom.set(clamp(body.position.x+side*1.16,-1.13,.91),0,view.z+1.65)
   walkFrom.y=ground(walkFrom.x,walkFrom.z)+1.55
   walkAim.setFromEuler(new T.Euler(-.06,0,0,'YXZ'))
   cam.position.lerp(walkFrom,standing)
   cam.quaternion.slerp(walkAim,standing)
   if(standing===1){
    settleIntoWalk(t)
    onTrail=true
   }
  }
  bounce.position.copy(cam.position);bounce.position.y+=.7
  bounce.intensity=(.84+.78*portrait)*fall*(1-standing)
  veil.style.opacity=.68*shock
  if(!reduced)document.querySelector('canvas').style.filter=shock>.01?'blur('+shock*2.6+'px) saturate('+(1-.58*shock)+')':''
  if(t>4.73&&!words.style.opacity){words.style.opacity=1}
 }
 function reset(){
  onTrail=false
  transition=null
  called=false
  leadTrail=companion(body,ground,obstacles)
  body.rotation.set(0,0,0,'YXZ')
  body.position.copy(origin)
  bounce.intensity=0
  jaw(0)
  shade.forEach(v=>v.setScalar(0))
  words.style.opacity=''
  veil.style.opacity=0
  document.querySelector('canvas').style.filter=''
  chest.position.set(0,.045,.34)
  limbs.forEach(({blade,sign,shoulder,hip})=>{
   blade.position.set(sign*.207,.135,-.01)
   shoulder.rotation.order=hip.rotation.order='XYZ'
  })
 }
 function place(x,z,yaw){
  transition=null
  body.position.set(x,ground(x,z)+.713,z)
  body.rotation.set(0,yaw,0,'YXZ')
  leadTrail=companion(body,ground,obstacles)
 }
 // The face overlay is always full resolution. Full detail can
 // restore the original surface maps without replacing the animated rig.
 async function refineCoat(){
  const original=await loadPacked(new GLTFLoader(),'bengal','./forest/bengal.glb?v=8')
  const fine=original.scene.getObjectByName('Bengal').material
  for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap']){
   const old=model.material[key]
   if(!old||!fine[key])continue
   old.dispose()
   old.image=fine[key].image
   old.needsUpdate=true
  }
 }
 return {start,update,wait,shade,reset,place,refineCoat,moveTo(world){world.add(body)},
  prepareFor(renderer,camera,world){return renderer.compileAsync(body,camera,world)},
  get position(){return body.position},get heading(){return body.rotation.y},get onTrail(){return onTrail}}
}
