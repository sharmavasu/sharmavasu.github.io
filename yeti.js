import * as T from './three.module.js'
import {V,kit,steel,grain,unlit,canvasMap} from './fabrication.js?v=48'
const {sin,cos,PI,sqrt}=Math
const {lerp}=T.MathUtils
function joint(parent,x,y,z){
 const part=new T.Group()
 part.position.set(x,y,z)
 parent.add(part)
 return part
}

// A single seeded coat follows the moving shoulders, wrists and brow.
// Curved locks lie down under gravity and fan out across the cheeks.
export function yeti(world){
 const root=joint(world,0,0,0),rand=grain(3419)
 const fibers=canvasMap(128,128,c=>{
  const noise=grain(72)
  c.fillStyle='#323232';c.fillRect(0,0,128,128)
  for(let i=0;i<108;i++){
   const x=noise()*128
   c.strokeStyle='hsl(0 0% '+(42+noise()*58)+'%)'
   c.lineWidth=.6+noise()*2
   c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x+noise()*16,73,x,128);c.stroke()
  }
 })
 const hair=new T.MeshLambertMaterial({vertexColors:true,map:fibers,side:T.DoubleSide})
 // Both sides of a lock share the outward normal of the underlying coat.
 hair.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
   '#include <normal_fragment_begin>\nnormal *= faceDirection;')
 }
 fibers.colorSpace=T.NoColorSpace
 const wool=steel(0x8e9bad,0,.98),skin=steel(0x32343d,0,.78),nose=steel(0x161621,0,.45)
 const lip=steel(0x4b3035,0,.85),dark=steel(0x0e0b10,0,.66),bone=steel(0xf2dfb4,0,.53)
 const iris=steel(0xe59332,.06,.22,{emissive:0x9b3804}),glint=unlit(0xfff9cd)
 function coat(parent){
  const k=kit(parent),p=[],colors=[],uv=[],normals=[]
  function oval(m,x,y,z,w,h,d,rz=0){
   k.add(new T.SphereGeometry(1,24,16).scale(w,h,d),m,x,y,z,0,0,rz)
  }
  function tuft(x,y,z,w,h,d,len,n,shade=1){
   oval(wool,x,y,z,w,h,d)
   for(let i=0;i<n;i++){
    const a=2*PI*rand(),uy=rand()*2-1,r=sqrt(1-uy*uy),ux=r*sin(a),uz=r*cos(a)
    const b=V(x+ux*w*.973,y+uy*h*.975,z+uz*d*.973)
    const outward=V(ux/w,uy/h,uz/d).normalize()
    const l=len*(.56+.62*rand()),s=(.018+.017*rand())*Math.min(1,len*5)
    const tangent=V(cos(a),.48*rand()-.24,-sin(a)).multiplyScalar(s)
    const drift=l*(.16*sin(14*uy+7*uz)+.14*rand()-.07)
    const bend=b.clone().addScaledVector(outward,l*.36).add(V(drift,-l*.27,0))
    const end=b.clone().addScaledVector(outward,l*.47).add(V(drift*1.7,-l*.9,0))
    const c=shade*(.56+.55*rand())*(.89+.11*uy)
    function v(q,side,light){
     p.push(q.x+side*tangent.x,q.y+side*tangent.y,q.z+side*tangent.z)
     uv.push(.5+.5*side,light*.87)
     normals.push(outward.x+side*.13,outward.y,outward.z+side*.13)
     colors.push(light*c*.95,light*c*.97,light*c)
    }
    v(b,-1,.38);v(b,1,.38);v(bend,-.56,.81)
    v(bend,-.56,.81);v(b,1,.38);v(bend,.56,.81)
    v(bend,-.56,.81);v(bend,.56,.81);v(end,0,1.14)
   }
  }
  function finish(){
   k.finish()
   if(!p.length)return
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   const mesh=new T.Mesh(g,hair)
   mesh.receiveShadow=true
   parent.add(mesh)
  }
  return {oval,tuft,finish,pipe:k.pipe,line:k.line}
 }
 const torso=joint(root,0,1.23,0),body=coat(torso)
 body.tuft(0,.34,0,.59,.86,.45,.2,3200,.66)
 body.tuft(0,.83,0,.91,.59,.49,.26,4900)
 body.tuft(0,1.08,-.16,.67,.59,.49,.22,2600)
 body.finish()
 const head=joint(torso,0,1.22,.35),face=coat(head)
 face.tuft(0,.04,0,.423,.465,.38,.15,3200)
 face.oval(skin,0,-.014,.278,.324,.329,.206)
 face.oval(nose,0,-.064,.482,.15,.081,.064)
 const throat=joint(head,0,-.15,.442)
 const mouth=coat(throat)
 mouth.oval(dark,0,-.054,0,.164,.075,.044)
 mouth.finish()
 const jaw=joint(head,0,-.201,.357),chin=coat(jaw)
 chin.tuft(0,-.099,0,.235,.125,.117,.14,720)
 chin.oval(skin,0,-.081,.072,.199,.082,.089)
 chin.oval(lip,0,-.049,.101,.143,.045,.061)
 for(const s of [-1,1]){
  chin.pipe(bone,[.123*s,-.043,.141],[.118*s,.011,.154],.019,10,.005)
  for(let i=0;i<3;i++)chin.pipe(bone,[s*(.017+i*.033),-.039,.151],[s*(.017+i*.033),-.008,.156],.014,8,.011)
 }
 chin.finish()
 const arms=[],legs=[],brows=[]
 for(const s of [-1,1]){
  face.tuft(.306*s,-.074,.213,.123,.244,.16,.209,890)
  face.oval(dark,.073*s,-.082,.533,.041,.022,.014,-s*.26)
  face.oval(skin,.102*s,-.13,.434,.109,.064,.073)
  face.pipe(bone,[.127*s,-.147,.485],[.109*s,-.263,.504],.026,10,.003)
  for(let i=0;i<3;i++)face.pipe(bone,[s*(.018+i*.034),-.15,.488],[s*(.018+i*.034),-.198,.501],.016,8,.011)
  face.oval(nose,.14*s,.055,.434,.114,.081,.054)
  face.oval(iris,.134*s,.053,.475,.048,.043,.022)
  face.oval(dark,.129*s,.054,.495,.021,.029,.009)
  face.oval(glint,.129*s-.013,.069,.505,.009,.009,.005)
  const brow=joint(head,.14*s,.116,.468),ridge=coat(brow)
  ridge.tuft(0,.038,0,.167,.063,.066,.056,550,.64)
  ridge.finish()
  brows.push({s,brow})
  const shoulder=joint(torso,s*.782,.87,0),arm=coat(shoulder)
  arm.tuft(0,-.135,0,.337,.463,.364,.218,1970)
  arm.tuft(0,-.49,.012,.266,.354,.278,.171,1200,.78)
  arm.finish()
  const elbow=joint(shoulder,0,-.705,0),fore=coat(elbow)
  fore.tuft(0,-.281,0,.254,.459,.246,.176,1500,.81)
  fore.oval(skin,0,-.734,.012,.207,.23,.137)
  for(let i=0;i<4;i++){
   const x=(i-1.5)*.088,y=-1.074+.048*Math.abs(i-1.5)
   fore.line(skin,[[x,-.81,.009],[x,y+.035,.031],[x-s*.045,y,.117]],.044,9)
   fore.pipe(nose,[x-s*.045,y,.117],[x-s*.083,y+.034,.173],.032,8,.002)
  }
  fore.oval(skin,-s*.19,-.728,.085,.073,.155,.08,-s*.54)
  fore.finish()
  arms.push({s,shoulder,elbow})
  const hip=joint(root,s*.32,1.25,0),leg=coat(hip)
  leg.tuft(0,-.31,0,.294,.499,.312,.165,1450,.89)
  leg.tuft(0,-.799,.04,.218,.369,.236,.14,1100,.74)
  leg.oval(skin,0,-1.116,.172,.215,.146,.341)
  for(let i=-2;i<=2;i++)leg.oval(nose,.079*i,-1.16,.422-i*i*.018,.057,.077,.117)
  leg.finish()
  legs.push({s,hip})
 }
 face.finish()
 return {root,pose(t,run,guard,trust,step,friendly,surge,snarl){
  iris.emissiveIntensity=1+3.1*(1-trust)
  const breathe=sin(t*2.7),sway=sin(step)
  torso.position.y=1.23+.031*breathe-.15*run-.18*trust-.065*sway*sway*run
  torso.rotation.x=.17+.19*run+.11*trust+.016*breathe+.31*surge
  torso.rotation.y=.16*sway*run
  head.rotation.set(-torso.rotation.x+.06+.12*guard+.22*trust+.033*sin(t*1.9),-.09*guard,.15*trust)
  // The hinge sits behind the lower teeth. Open down and back as
  // he draws breath, then stretch the dark lining behind the fangs.
  const gape=Math.min(1,.16*run+.04*(1-trust)*(1+breathe)+snarl*.45+surge)
  jaw.rotation.x=.55*gape
  jaw.position.y=-.187-.058*gape
  jaw.position.z=.357+.032*gape
  throat.scale.y=.75+1.03*gape
  head.rotation.x+=.21*surge+.046*snarl
  head.rotation.z-=.085*snarl
  for(const {s,brow} of brows)brow.rotation.z=s*lerp(.41,-.125,trust)
  for(const {s,hip} of legs)hip.rotation.x=s*.72*sway*run
  for(const {s,shoulder,elbow} of arms){
   const block=s===1?guard:0
   const wave=friendly&&s<0?1:0
   shoulder.rotation.set(-.31+run*(s*sway*.73-.57)-block*.9-trust*.19,block*-.96,s*(.19+.15*run+.19*block),'YXZ')
   shoulder.rotation.z+=s*.29*surge-wave*.75
   shoulder.rotation.x-=surge*.98
   elbow.rotation.x=-.33-.29*run-.11*sin(t*2.4+s)-1.14*block-wave*(1.94+.31*sin(t*5.1))
  }
 }}
}
