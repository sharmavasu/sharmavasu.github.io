import * as T from './three.module.js'
import {kit,canvasMap,steel,rubberMap,unlit,bodyShell,sidewall} from './fabrication.js?v=48'
import {spec} from './notch.js?v=48'

const {sin,cos,PI}=Math
export const joint=[.44,.91,.389]
const rear=joint[0]-spec.length/1000
const slope=Math.tan(spec.lean*PI/180)
const post=y=>joint[0]+(joint[1]-y)*slope
export function livery(number='07'){
 return canvasMap(1024,384,c=>{
  c.fillStyle='#11191f';c.fillRect(0,0,1024,384)
  c.fillStyle='#d74313'
  c.beginPath();c.moveTo(0,0);c.lineTo(340,0);c.lineTo(716,384);c.lineTo(0,384);c.fill()
  c.fillStyle='#fc7926'
  for(let i=0;i<3;i++){
   const x=i*46
   c.beginPath();c.moveTo(710+x,384);c.lineTo(733+x,384);c.lineTo(856+x,282);c.lineTo(834+x,282);c.fill()
  }
  c.fillStyle='#f1ebd7'
  c.beginPath();c.moveTo(367,0);c.lineTo(467,0);c.lineTo(599,136);c.fill()
  c.fillRect(518,24,505,7)
  c.strokeStyle='#fbab36';c.lineWidth=12
  c.beginPath();c.moveTo(20,36);c.lineTo(330,36);c.lineTo(660,380);c.stroke()
  c.fillStyle='#f8f3e5'
  c.transform(1,0,-.2,1,46,0)
  c.font='1000 262px Arial';c.fillText(number,35,281)
  c.font='bold 64px Arial';c.fillText('INSPIRED',553,159)
  c.font='1000 70px Arial';c.fillText('KARTERS',548,231)
  c.fillStyle='#f36a28';c.fillRect(556,254,315,11)
 })
}
function wheel(rubber,tread,rim,graphite,steelBolt,rotor){
 const group=new T.Group()
 const {add,pipe,ring,box,finish}=kit(group)
 // Revolve a rounded sidewall, then stagger three rows of chunky chevron lugs.
 const profile=[[.14,-.096],[.16,-.116],[.206,-.12],[.25,-.112],[.27,-.091],[.279,-.055],[.281,0],[.279,.055],[.27,.091],[.25,.112],[.206,.12],[.16,.116],[.14,.096]]
 add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),64),rubber,0,0,0,PI/2)
 for(let i=0;i<32;i++)for(const j of [-1,0,1]){
  const theta=(i+(j?.31:0))*PI/16
  const y=.285-(j?.008:0)
  const lug=new T.BoxGeometry(j?.031:.035,.026,j?.074:.065)
  lug.rotateY(j?j*.5:(i%2?-.27:.27)).rotateX(j*.18).translate(0,y,.078*j).rotateZ(theta)
  add(lug,tread)
  if(j) add(new T.BoxGeometry(.023,.048,.012).rotateY(j*.26).translate(0,.25,j*.111).rotateZ(theta+.056),rubber)
 }
 for(const r of [.162,.171,.218,.234])ring(tread,0,0,.118,r,.0022)
 const [lettering,ink]=sidewall('ALL TERRAIN',.255,'#b7ae99')
 add(lettering,ink,0,0,.121)
 for(let i=0;i<24;i++){
  const a=i*PI/12
  const x=.099*cos(a),y=.099*sin(a)
  pipe(graphite,[x,y,.044],[x,y,.046],.005,7)
  if(i%6===0)pipe(steelBolt,[.038*cos(a),.038*sin(a),.105],[.038*cos(a),.038*sin(a),.116],.008,6)
 }
 const axle=(m,a,b,r,n=32)=>pipe(m,[0,0,a],[0,0,b],r,n)
 axle(graphite,-.099,.035,.147,48)
 axle(rotor,.035,.044,.112,48)
 ring(rim,0,0,.097,.145,.009)
 ring(graphite,0,0,.072,.14,.017)
 ring(rim,0,0,.11,.133,.004)
 axle(rim,.043,.105,.053)
 axle(graphite,.105,.114,.039,12)
 axle(steelBolt,.114,.121,.017,8)
 for(let i=0;i<16;i++){
  const a=i*PI/8,s=sin(a),c=cos(a)
  pipe(steelBolt,[.137*c,.137*s,.103],[.137*c,.137*s,.115],.0055,6)
  if(i%2===0)pipe(rim,[.038*c,.038*s,.083],[.132*cos(a+.11),.132*sin(a+.11),.09],.014,6,.021)
  if(i%4===0)pipe(steelBolt,[.031*c,.031*s,.112],[.031*c,.031*s,.124],.006,6)
 }
 box(steel(0xbc2b13),-.088,0,.061,.034,.083,.021)
 return finish()
}
export function makeBuggy(){
 const group=new T.Group()
 const {add,box,pipe,line,ring,plate,finish}=kit(group)
 const black=steel(0x171b1e,.7,.29),frame=steel(0x222933,.67,.26)
 const aluminium=steel(0xc6c8c6,.87,.25),dull=steel(0x676865,.78,.47)
 const rubber=steel(0x242527,.02,.78,{map:rubberMap()}),tread=steel(0x161719,.04,.86)
 const plastic=steel(0x0c1118,.23,.51),orange=steel(0xe8480b,.43,.28)
 const red=steel(0xb22412),gold=steel(0xff8c12,.41,.33),blue=steel(0x1464a1,.53,.23)
 const decal=steel(0xffffff,.24,.36,{map:livery()})
 const tire=wheel(rubber,tread,aluminium,black,dull,steel(0x5e6268,.82,.38))
 const wheels=new T.Group()
 for(const s of [-1,1]){
  const z=joint[2]*s
  const rail=(a,b,r=.021,m=frame)=>pipe(m,[...a,z],[...b,z],r,16)
  rail([-.94,.46],[rear,.33]);rail([rear,.33],[.69,.33]);rail([.69,.33],[1.13,.48])
  rail([rear,.33],[rear,1.67],.026)
  rail([rear,1.38],[-.94,.46])
  rail([post(.35),.35],[post(1.65),1.65],.026)
  rail([rear,.36],[post(.88),.88],.016)
  rail([.62,.5],[.97,.63]);rail([.97,.63],[1.13,.48])
  rail([rear,.55],[post(.56),.56],.018)
  rail([rear,.91],[-.84,.62],.019)
  if(s===-1)rail([rear,.91],[.44,.91],.02,aluminium)
  line(frame,[[rear,1.61,z],[rear,1.685,z],[-.38,1.746,z],[-.25,1.76,z],[.001,1.76,z],[.073,1.733,z],[post(1.65),1.65,z]],.026,28,16)
  for(const [x,y] of [[rear,1.41],[rear,.91],[rear,.56],[.44,.91],[post(.45),.45]]){
   pipe(dull,[x,y-.005,z],[x,y+.005,z],.0275,14)
  }
  plate(decal,[[rear,.33,z*1.05],[.632,.36,z*1.05],[.48,.773,z*1.05],[rear,.789,z*1.05]],s<0?[1,0,0,0,0,1,1,1]:undefined)
  plate(black,[[-.845,.47,z],[rear,.33,z],[rear,1.42,z],[-.64,.94,z]])
  plate(orange,[[.64,.37,z],[1.035,.47,.238*s],[.943,.665,.246*s],[.49,.77,z]])
  for(let i=0;i<=7;i++){
   const x=-.385+i*.115
   pipe(aluminium,[x,.761,z*1.05],[x,.761,z*1.065],.005,6)
  }
  for(const side of [-1,1]){
   const x=side*.823
   const wheel=tire.clone()
   wheel.position.set(x,.298,.72*s);if(s<0)wheel.rotation.y=PI
   wheels.add(wheel)
   for(const y of [.245,.392]){
    for(const dx of [-.204,.204])pipe(black,[x+dx,y+.045,.219*s],[x,y,.661*s],.016,10)
    pipe(dull,[x,y,.608*s],[x,y,.672*s],.027,8)
   }
   pipe(dull,[x,.23,.632*s],[x,.439,.632*s],.027)
   pipe(aluminium,[x,.31,.191*s],[x,.308,.652*s],.015)
   for(const v of [.31,.56])for(let k=0;k<6;k++)
    pipe(rubber,[x,.31,s*(v+.011*k)],[x,.31,s*(v+.011*k+.009)],.034+.003*k,12)
   // Exposed long-travel spring and blue threaded shock body.
   const p=new T.Vector3(x,.26,s*.57),q=new T.Vector3(x-side*.105,side>0?.766:.91,s*.322)
   const along=q.clone().sub(p).normalize()
   const right=new T.Vector3(1,0,0).cross(along).normalize(),up=right.clone().cross(along)
   pipe(aluminium,p.toArray(),q.toArray(),.014)
   pipe(blue,p.clone().lerp(q,.38).toArray(),q.toArray(),.027,16)
   // Spring perches, lock rings, upper clevis and remote reservoir.
   const at=f=>p.clone().lerp(q,f).toArray()
   for(let j=0;j<7;j++)pipe(dull,at(.86+j*.014),at(.866+j*.014),.031,18)
   for(const f of [.117,.172,.825,.887])pipe(aluminium,at(f),at(f+.01),.048,24)
   for(const f of [0,1]){
    const [u,v,w]=at(f)
    pipe(aluminium,[u-.046,v,w],[u+.046,v,w],.012,6)
    for(const t of [-1,1])box(frame,u+.032*t,v,w,.009,.062,.048,0,0,-.12)
   }
   const bottle=q.clone().add(new T.Vector3(-.081*side,-.01,s*.02))
   pipe(blue,bottle.toArray(),bottle.clone().addScaledVector(along,-.166).toArray(),.022,20)
   pipe(dull,q.toArray(),bottle.toArray(),.01)
   pipe(black,[x-side*.161,.392,.253*s],[x,.328,.629*s],.009)
   line(rubber,[[x-.12,.446,.228*s],[x,.462,.474*s],[x-.08,.41,.56*s],[x-.09,.31,.624*s]],.005)
   const helix=[]
   for(let i=0;i<=180;i++){
    const a=2*PI*10*i/180
    helix.push(p.clone().lerp(q,.16+.69*i/180).addScaledVector(right,.041*cos(a)).addScaledVector(up,.041*sin(a)).toArray())
   }
   line(gold,helix,.0074,180,7)
   for(const f of [.14,.86])pipe(blue,p.clone().lerp(q,f-.024).toArray(),p.clone().lerp(q,f+.024).toArray(),.05,16)
   pipe(black,q.toArray(),[x*.72,.46,s*.28],.019)
  }
 }
 for(const [x,y] of [[rear,1.65],[rear,1.11],[rear,.33],[.043,1.752],[.44,.91],[.643,.38],[1.13,.48],[-.94,.46]])
  pipe(frame,[x,y,-.39],[x,y,.39],.022,16)
 for(const s of [-1,1]){
  pipe(frame,[rear,1.64,s*.38],[rear,.98,-s*.38],.016)
  pipe(frame,[.49,.789,s*.344],[.958,.668,s*.267],.018)
  line(black,[[.93,.429,s*.38],[1.14,.41,s*.39],[1.21,.48,s*.269],[1.22,.535,0]],.021)
  pipe(dull,[.89,.61,s*.28],[.77,.826,s*.303],.017)
 }
 // Aluminium skid plate, riveted roof and gussets at the roll hoop.
 plate(dull,[[.33,.287,-.366],[.33,.287,.366],[1.142,.418,.251],[1.142,.418,-.251]])
 plate(plastic,[[-.433,1.769,-.391],[-.433,1.769,.391],[.082,1.769,.391],[.082,1.769,-.391]])
 for(const s of [-1,1]){
  box(orange,-.174,1.766,.393*s,.481,.021,.01)
  plate(frame,[[rear,1.673,.39*s],[-.594,1.315,.39*s],[rear,1.448,.39*s],[-.33,1.662,.39*s]])
  pipe(frame,[-.901,.52,s*.33],[-.493,.868,s*.34],.015)
  pipe(dull,[-.41,1.663,s*.39],[-.295,1.744,s*.39],.012)
  for(const x of [-.39,-.26,-.13,.031]){
   pipe(aluminium,[x,1.769,.365*s],[x,1.777,.365*s],.008,6)
  }
  // Paired spot lamps with inset lenses and brush guards.
  const z=s*.185
  pipe(black,[.905,.661,z],[.961,.676,z],.069,32)
  pipe(aluminium,[.957,.676,z],[.966,.677,z],.061,32)
  pipe(steel(0xe3e8d9,.48,.14),[.966,.677,z],[.974,.678,z],.052,32)
  ring(black,.976,.678,z,.056,.006,0,PI/2)
  for(let i=-2;i<=2;i++)box(dull,.978,.678,z+i*.016,.004,.083,.003)
  line(frame,[[1.129,.442,.241*s],[1.116,.616,.29*s],[.994,.784,.227*s],[.871,.783,.25*s],[.714,.733,.315*s]],.012)
  for(let k=0;k<6;k++)pipe(aluminium,[.539+.067*k,.781-.016*k,(.353-k*.021)*s],[.539+.067*k,.792-.016*k,(.353-k*.021)*s],.0055,6)
 }
 box(black,0,.315,0,1.48,.043,.77)
 plate(plastic,[[.468,.785,-.39],[.468,.785,.39],[.953,.674,.251],[.953,.674,-.251]])
 plate(orange,[[.5,.796,-.11],[.5,.796,.11],[.94,.688,.045],[.94,.688,-.045]])
 plate(black,[[.96,.676,-.25],[.96,.676,.25],[1.108,.463,.225],[1.108,.463,-.225]])
 for(let i=-7;i<=7;i++)box(dull,1.039,.57,i*.027,.01,.154,.006,0,0,.595)
 // Seat shell, harness, pedals and wheel.
 add(bodyShell([[-.339,.944,0,.326,.171],[-.286,.938,0,.391,.21],[-.195,.863,0,.365,.216],[-.114,.66,0,.211,.181]]),plastic)
 for(let i=0;i<7;i++)box(rubber,-.134-.015*i,.668+.079*i,0,.065,.074,.367,0,0,.18)
 box(black,.016,.568,0,.06,.088,.107,0,0,.16)
 box(red,.046,.571,0,.02,.052,.065)
 for(let j=0;j<5;j++){
  pipe(black,[.267,.724,.212+.035*j],[.29,.741,.212+.035*j],.012)
  pipe(j===2?red:dull,[.267,.724,.212+.035*j],[.251,.736,.212+.035*j],.006)
 }
 box(rubber,-.079,.478,0,.445,.105,.421)
 box(plastic,-.305,1.325,0,.113,.225,.287,0,0,.15)
 for(const s of [-1,1]){
  add(bodyShell([[-.261,.874,s*.203,.362,.046],[-.167,.877,s*.209,.357,.047],[-.082,.953,s*.219,.233,.035],[.019,1.044,s*.226,.091,.027]]),plastic)
  line(dull,[[-.341,1.356,s*.118],[-.212,1.204,s*.18],[-.064,1.068,s*.195],[-.093,.798,s*.177]],.004)
  line(orange,[[-.178,.514,s*.226],[.003,.601,s*.169],[.028,.578,0]],.022)
  pipe(aluminium,[.148,.953,.061*s],[.172,.953,.061*s],.005,6)
  // Fore and aft brake lines and the retaining strap around the seat.
  line(rubber,[[.488,.433,s*.24],[.263,.35,s*.32],[-.43,.354,s*.313],[-.76,.441,s*.246]],.008)
  line(orange,[[-.42,1.19,.094*s],[-.24,1.232,.096*s],[-.16,1.07,.123*s],[-.068,.665,.067*s],[.034,.53,0]],.022)
  box(aluminium,.42,.49,.086*s,.05,.125,.078,0,0,.34)
  box(dull,-.17,1.064,s*.121,.043,.072,.055)
 }
 pipe(dull,[.485,.711,0],[.177,.941,0],.021)
 ring(rubber,.177,.941,0,.145,.019,0,PI/2,-.58)
 pipe(aluminium,[.177,.941,-.14],[.177,.941,.14],.013)
 // Finned power unit, pulleys, intake, manifold and muffler.
 box(black,-.72,.555,0,.42,.284,.55)
 for(let k=0;k<11;k++)box(dull,-.676,.687+k*.018,0,.226,.011,.353)
 for(const s of [-1,1]){
  pipe(dull,[-.793,.59,.25*s],[-.793,.59,.34*s],.152,28)
  pipe(black,[-.793,.59,.34*s],[-.793,.59,.355*s],.12,32)
  for(let i=0;i<8;i++)pipe(aluminium,[-.793+.087*sin(i*PI/4),.59+.087*cos(i*PI/4),.355*s],[-.793+.087*sin(i*PI/4),.59+.087*cos(i*PI/4),.365*s],.012,6)
 }
 line(dull,[[-.61,.867,.144],[-.785,.912,.219],[-.994,.77,.169],[-1.037,.71,.08]],.028)
 pipe(aluminium,[-.99,.76,-.288],[-.99,.76,.135],.079,24)
 pipe(black,[-.99,.76,.135],[-.99,.76,.22],.035,16)
 for(let i=0;i<8;i++)ring(dull,-.99,.76,-.21+i*.035,.08,.003)
 for(const s of [-1,1]){
  line(black,[[-.676,.85,.12*s],[-.781,.934,.14*s],[-.796,.97,.23*s],[-.549,1.03,.206*s],[-.488,.85,.207*s]],.014)
  pipe(orange,[-.87,.864,s*.245],[-.549,.864,s*.245],.047,24)
  for(let i=0;i<9;i++)pipe(black,[-.85+i*.027,.864,s*.245],[-.842+i*.027,.864,s*.245],.048,16)
 }
 pipe(black,[-.75,.6,-.32],[-.75,2.175,-.32],.005)
 plate(unlit(0xffbb16),[[-.75,2.016,-.32],[-.75,2.18,-.32],[-.998,2.135,-.28],[-.953,2.077,-.29]])
 group.add(wheels)
 finish()
 return {group,wheels}
}
