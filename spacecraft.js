import * as T from './three.module.js'
import {kit,steel,unlit} from './fabrication.js?v=48'

const {PI,cos,sin}=Math
// Tapered, chamfered cross sections along the keel. Negative Z faces
// forward. Each flank is hard edged so panel creases catch the rim light.
function skin(parts,material,sections){
 const loops=sections.map(([z,x,y,w,h])=>[
  [-.68,1],[.68,1],[1,.29],[.91,-.54],[.57,-1],[-.57,-1],[-.91,-.54],[-1,.29]
 ].map(([i,j])=>[x+i*w,y+j*h,z]))
 for(let i=1;i<loops.length;i++)for(let j=0;j<8;j++){
  const k=(j+1)%8
  parts.plate(material,[loops[i-1][j],loops[i][j],loops[i][k],loops[i-1][k]])
 }
}
export function spacecraft(){
 const body=new T.Group(),k=kit(body)
 const white=steel(0xdfe8ef,.36,.29),dark=steel(0x202838,.68,.32)
 const trim=steel(0x8f9eae,.8,.22),amber=steel(0xff631e,.37,.31)
 const glass=steel(0x09203a,.79,.12,{envMapIntensity:2.2})
 const ion=unlit(0x64dfff),hot=unlit(0xf1ffff),red=unlit(0xff472a)
 skin(k,white,[[-2.34,0,0,.015,.02],[-1.28,0,.04,.27,.18],[-.18,0,0,.51,.33],[.69,0,-.02,.44,.27],[1.14,0,0,.27,.2]])
 skin(k,glass,[[-1.58,0,.165,.03,.01],[-.81,0,.248,.21,.185],[-.19,0,.28,.27,.23],[.03,0,.27,.26,.09]])
 skin(k,dark,[[.02,0,.266,.27,.1],[.2,0,.27,.26,.14],[.82,0,.185,.2,.085],[1.22,0,.14,.16,.045]])
 for(let j=0;j<8;j++)k.box(trim,0,.407-.019*j,.21+.073*j,.31-.009*j,.023,.03,.22)
 for(const s of [-1,1]){
  const at=(x,y,z)=>[s*x,y,z]
  // Cranked wing, exposed spars and split trailing edge.
  const root=at(.32,.035,-.94),tip=at(2.24,.12,1.13)
  const outer=at(2.17,.104,1.42),inner=at(.31,.018,.86)
  k.plate(white,[root,tip,outer,inner])
  k.plate(dark,[inner,outer,at(2.13,.033,1.44),at(.29,-.115,.91)])
  k.plate(amber,[at(.49,.057,-.57),at(2.205,.132,1.19),at(2.18,.132,1.3),at(.44,.06,-.21)])
  k.pipe(trim,root,tip,.024)
  for(let i=0;i<4;i++)k.pipe(dark,at(1.1+i*.24,.1,.55+i*.15),at(1.13+i*.24,.1,1.11+i*.074),.012)
  k.box(s<0?red:ion,...at(2.19,.12,1.29),.054,.05,.29)
  const x=s*.89
  skin(k,dark,[[-1.04,x,0,.032,.05],[-.43,x,0,.23,.21],[.96,x,0,.325,.312],[1.34,x,0,.27,.27]])
  skin(k,white,[[-.89,x,.06,.09,.026],[-.34,x,.142,.242,.101],[.61,x,.182,.315,.13],[.959,x,.12,.324,.151]])
  k.box(amber,x,.31,.65,.396,.023,.17)
  // Twin swept stabilizers with high visibility rudder caps.
  const top=at(1.34,.89,1.49),edge=at(1.255,.734,1.57)
  k.plate(white,[at(.95,.22,.12),top,edge,at(.96,.23,1.09)])
  k.plate(amber,[top,edge,at(1.19,.6,1.452),at(1.245,.701,1.1)])
  k.pipe(dark,edge,at(.96,.2,1.09),.022)
  k.pipe(ion,at(.6,.153,.34),at(.6,.155,.89),.019)
  for(let j=0;j<6;j++)k.box(dark,s*(1.05+j*.016),.053,.29+j*.085,.41,.038,.052)
  k.pipe(dark,at(.39,.04,-.28),at(.88,.04,.4),.105)
  k.pipe(trim,at(.34,.1,.1),at(.76,.1,.68),.04)
  for(const [z,r,m] of [[.98,.327,dark],[1.05,.317,trim],[1.1,.31,amber],[1.23,.303,dark],[1.29,.283,trim],[1.35,.24,ion]]){
   k.ring(m,x,0,z,r,.027)
  }
  for(let j=0;j<18;j++){
   const a=j*PI/9
   k.box(j%3?trim:dark,x+.278*cos(a),.278*sin(a),1.23,.037,.084,.21,0,.1,a)
  }
  k.pipe(ion,[x,0,1.28],[x,0,1.34],.216,36)
  k.pipe(hot,[x,0,1.34],[x,0,1.36],.156,32)
 }
 k.pipe(dark,[0,0,.8],[0,0,1.21],.207,24)
 k.ring(trim,0,0,1.21,.197,.024)
 k.ring(ion,0,0,1.24,.159,.014)
 k.pipe(hot,[0,0,1.21],[0,0,1.23],.085,20)
 k.finish()
 const exhaust=new T.Group()
 body.add(exhaust)
 exhaust.position.z=1.36
 for(const x of [-.89,.89]){
  const glow=new T.Mesh(new T.PlaneGeometry(1.8,1.8),new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;void main(){vec2 q=v-.5;float s=exp(-dot(q,q)*35.)+.25*exp(-abs(q.y)*100.-abs(q.x)*5.);gl_FragColor=vec4(.14,.74,1.,s);}'
  }))
  glow.position.set(x,0,.03)
  body.add(glow)
  for(const [r,l,c,o] of [[.2,1.45,0x318aff,.32],[.12,1,0x9cffff,.52],[.055,.7,0xffffff,.95]]){
   const jet=new T.Mesh(new T.ConeGeometry(r,l,16,1,true),unlit(c,{transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending}))
   jet.rotation.x=PI/2
   jet.position.set(x,0,l/2)
   exhaust.add(jet)
  }
 }
 return {body,exhaust}
}

// Segmented copper windings and a continuous inner guide light.
export function coil(){
 const group=new T.Group(),k=kit(group)
 const alloy=steel(0x718094,.79,.32),black=steel(0x182332),copper=steel(0xbd6533)
 const line=unlit(0x58c9ed),mark=unlit(0xdefbff)
 k.ring(black,0,0,0,3.88,.21)
 k.ring(alloy,0,0,.18,3.95,.056)
 k.ring(line,0,0,.12,3.64,.037)
 for(let i=0;i<24;i++){
  const a=i*PI/12
  k.box(alloy,3.86*cos(a),3.86*sin(a),0,.45,.14,.56,0,0,a)
  k.box(mark,3.75*cos(a),3.75*sin(a),.294,.138,.039,.021,0,0,a)
  for(const [r,width,z,mat] of [[3.816,.065,.18,copper],[3.856,.05,.24,copper],[3.712,.032,0,line]]){
   k.add(new T.TorusGeometry(r,width,6,8,.19),mat,0,0,z,0,0,a+.036)
  }
 }
 k.finish()
 return {group,line}
}
