import * as T from './three.module.js'
import {kit,steel} from './fabrication.js?v=48'
import {projectStone} from './dom.js'
import {pavement} from './aachen-route.js'

const {PI,sin,cos}=Math
// The south elevation seen from the Katschhof. Local +Z faces the Dom.
export function rathaus(root,materials){
 const hall=new T.Group()
 root.add(hall)
 hall.rotation.y=PI
 hall.position.set(0,pavement,-7)
 const {box,pipe,add,plate,line,finish}=kit(hall)
 const {wall,trim,lead,gold,black,panes,copper}=materials
 const red=steel(0x973928,.09,.67)
 function drum(m,x,y,z,r,h,top=r,n=8){
  add(new T.CylinderGeometry(top,r,h,n,1,false,-PI/n),m,x,y+h/2,z)
 }
 function battlement(x,y,z,w){
  box(trim,x,y,z,w,.25,.48)
  const count=Math.round(w/1.19)
  for(let j=0;j<count;j++){
   const u=x+((j+.5)/count-.5)*w
   box(wall,u,y+.52,z,.64,.86,.43)
   box(trim,u,y+.99,z,.74,.14,.55)
   box(trim,u,y+.52,z+.21,.36,.45,.13)
  }
 }
 function turret(x,y,z,k){
  drum(wall,x,y,z,k,2.63*k)
  for(const d of [.1,1.03,2.48])drum(trim,x,y+d*k,z,1.12*k,.14*k)
  drum(lead,x,y+2.62*k,z,1.24*k,2.9*k,.04)
  drum(gold,x,y+5.52*k,z,.039,.7*k)
  add(new T.SphereGeometry(.107*k,8,6),gold,x,y+5.62*k,z)
  for(const s of [-1,1])box(black,x+s*.29*k,y+1.76*k,z+.93*k,.16*k,.65*k,.045)
 }
 function windowBay(x,y,z,w,h,n=2){
  box(black,x,y+h/2,z,w+.14,h+.13,.14)
  box(panes,x,y+h/2,z+.085,w,h,.08)
  for(let i=0;i<=n;i++)box(trim,x+(i/n-.5)*w,y+h/2,z+.18,i===0||i===n?.14:.087,h,.21)
  for(const v of [0,.57,.83,1])box(trim,x,y+h*v,z+.19,w+.27,v===0||v===1?.16:.084,.25)
 }
 function gallery(cx){
  // Deep arch with clustered piers and a row of traceried lights above.
  const r=3.13
  windowBay(cx,1.75,.04,2.65,5.12,4)
  for(const s of [-1,1]){
   windowBay(cx+s*2.17,1.75,.03,1.31,3.9)
   box(trim,cx+s*r,2.81,.43,.52,5.62,.82)
   box(wall,cx+s*r,10.11,.61,.41,9.85,.56)
   turret(cx+s*r,14.41,.6,.41)
  }
  for(const depth of [.55,.85]){
   const arch=[]
   for(let i=0;i<=24;i++){
    const a=PI*i/24
    arch.push([cx+r*cos(a),5.49+2.25*sin(a),depth])
   }
   line(trim,arch,.138,24,7)
  }
  for(let j=-1;j<=1;j++){
   const x=cx+j*1.96
   windowBay(x,8.54,.82,1.76,3.47,3)
   for(const s of [-1,1]){
    line(trim,[[x+s*.81,10.77,1.08],[x+s*.66,11.34,1.08],[x,11.91,1.08]],.062,8,6)
   }
   add(new T.TorusGeometry(.22,.056,6,14),trim,x,11.5,1.08)
  }
  box(trim,cx,8.22,.55,6.47,.37,1.25)
  box(trim,cx,12.22,.53,6.55,.23,1.26)
  box(copper,cx,12.64,.66,6.51,.19,1.54,.52)
 }
 // Eight slender columns support each belfry, leaving sky between them.
 function belfry(x,z,base){
  drum(lead,x,base,z,3.31,3,1.69)
  drum(wall,x,base+3,z,1.69,.94)
  drum(black,x,base+4.64,z,.71,.99,.43)
  for(const h of [3,3.88,7.41,7.71])drum(trim,x,base+h,z,1.91,.19)
  for(let i=0;i<8;i++){
   const a=PI*(i+.5)/4,u=x+1.61*sin(a),v=z+1.61*cos(a)
   drum(trim,u,base+4,v,.165,3.42)
   drum(trim,u,base+6.95,v,.16,.46,.39)
   box(trim,u,base+7.99,v,.39,.66,.4,0,a)
  }
  drum(lead,x,base+7.75,z,1.72,5.12,.055)
  pipe(copper,[x,base+12.8,z],[x,base+14.65,z],.046,6)
  for(const h of [13.12,13.82])add(new T.SphereGeometry(.16,8,6),gold,x,base+h,z)
  pipe(copper,[x-.37,base+14.12,z],[x+.37,base+14.12,z],.048)
 }
 box(wall,0,7.6,-5,35,15.2,10)
 battlement(0,15.13,.06,34.96)
 for(const s of [-1,1]){
  plate(lead,[[-17.8,15.23,-5+s*5.27],[17.8,15.23,-5+s*5.27],[12,21.91,-5],[-12,21.91,-5]])
  plate(lead,[[s*17.8,15.23,-10.27],[s*17.8,15.23,.27],[s*12,21.91,-5],[s*12,21.91,-5]])
  for(const [x,y,z] of [[4,16.15,-.27],[8.2,16.15,-.27],[12.1,16.15,-.27],[5.3,20.1,-3.43],[9.8,20.1,-3.43]]){
   box(red,x*s,y,z,.77,1.06,.94)
   drum(lead,x*s,y+.53,z,.87,.7,.01,4)
  }
  gallery(s*7.24)
  windowBay(s*12.35,2.39,.05,1.57,4.09)
  windowBay(s*12.35,11.08,.05,1.13,1.69)
  const x=s*16.31,h=s===1?19.2:18.1
  box(wall,x,h/2,-2.62,5.26,h,6.49)
  battlement(x,h,.53,5.45)
  for(const k of [-1,1])turret(x+k*2.43,h-1,.46,.72)
  for(let j=0;j<4;j++)windowBay(x,2.51+4.16*j,.67,1.12,1.84)
  belfry(x,-2.31,h)
 }
 // Ark's stair tower projects forward from the centre of the south wall.
 box(wall,0,8.93,.78,8.67,17.86,2.15)
 battlement(0,17.88,1.85,8.61)
 for(const s of [-1,1])turret(s*4.18,16.66,1.89,.78)
 for(const h of [.92,5.38,8.2,17.52])box(trim,0,h,1.93,8.59,.21,.33)
 for(const h of [1.44,5.68])windowBay(0,h,1.92,1.23,1.93)
 drum(trim,0,7.95,1.84,1.1,.86,1.98)
 drum(wall,0,8.81,1.84,1.82,5.43)
 for(let i=-1;i<=1;i++){
  const a=i*PI/4
  box(panes,1.71*sin(a),11.52,1.84+1.71*cos(a),1.33,5.36,.09,0,a)
  for(const u of [-.69,0,.69])box(trim,1.81*sin(a)+u*cos(a),11.52,1.84+1.81*cos(a)-u*sin(a),.122,5.38,.17,0,a)
 }
 for(const h of [8.79,10.48,12.24,14.18])drum(trim,0,h,1.84,1.99,.19)
 drum(lead,0,14.37,1.84,2.16,1.81,.99)
 // Broad terrace and steps below the elevated entrance.
 for(let j=0;j<7;j++)box(trim,0,.085+j*.17,4.55-j*.25,32.3-j*.22,.18,8.22-j*.5)
 for(const side of [-1,1])for(let i=0;i<31;i++){
  box(black,side*(4.52+.34*i),1.72,5.56,.044,1.1,.044)
  if(i===0)box(black,side*9.62,2.23,5.56,10.28,.075,.08)
 }
 finish()
 projectStone(hall,materials)
}
