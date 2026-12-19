import {loadAsset} from './assets.js'
import * as T from './three.module.js'

// Rest-space fur coordinates follow skinning, including the ears and neck.
const detail=loadAsset(new T.TextureLoader(),'./forest/rise.webp')
export async function groom(model,head,applySkin){
 const coat=await detail,flank=flankPattern()
 coat.colorSpace=T.SRGBColorSpace
 coat.anisotropy=8
 const material=model.material
 const blink={value:0},gaze={value:0}
 material.onBeforeCompile=shader=>{
  applySkin(shader)
  shader.uniforms.coat={value:coat}
  shader.uniforms.flank={value:flank}
  shader.uniforms.blink=blink
  shader.uniforms.gaze=gaze
  shader.vertexShader='varying vec3 rest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrest=position;')
  shader.fragmentShader=`
   uniform sampler2D coat,flank;
   uniform float blink,gaze,jaw;
   varying vec3 rest;
   float mark(float u,float v,float root,float sweep,float width,float start,float end){
    float t=clamp((v-start)/(end-start),0.,1.);
    float envelope=smoothstep(0.,.19,t)*(1.-smoothstep(.44,1.,t));
    float radius=width*envelope*(1.+.19*sin(32.*v+52.*root));
    float distanceToLine=abs(u-root+sweep*v);
    return (1.-smoothstep(radius*.63,radius+.005,distanceToLine))*smoothstep(.0,.004,radius);
   }
  `+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float y=rest.y;
   float row=201.+(0.51-y)*(y>.51?824.:1110.);
   row+=smoothstep(.51,.7,y)*28.;
   float x=rest.x;
   float col=550.+x*(862.+150.*(1.-smoothstep(.38,.51,y)));
   // Close the lids over the iris, keeping the brow and nose stationary.
   vec2 eye=vec2(col-(x>0.?637.:462.),row-200.);
   eye.y+=sign(x)*eye.x*.28;
   float socket=(1.-smoothstep(11.,26.,abs(eye.x)))*(1.-smoothstep(8.,30.,abs(eye.y)));
   float lid=eye.y-7.*blink;
   row+=blink*socket*(lid<0.?-20.:10.);
   col+=socket*gaze;
   vec3 fur=texture2D(coat, vec2(col/1080.,1.-row/720.)).rgb;
   fur*=1.-.72*blink*socket*(1.-smoothstep(.3,2.8,abs(lid)));
   float gleam=1.-smoothstep(.25,2.,length(eye-vec2(-4.-gaze,-4.)));
   fur+=vec3(.88,.94,1.)*gleam*(1.-blink);
   float face=smoothstep(.558,.703,rest.z)*(1.-smoothstep(.242,.291,abs(x)));
   face*=smoothstep(.227,.28,y)*(1.-smoothstep(.69,.74,y));
   vec3 base=diffuseColor.rgb;
   // Fine directional variation breaks up the broad smooth areas of the flank.
   vec2 uv=vec2(rest.x+rest.z*.48,rest.y-rest.z*.26);
   float streaks=fract(sin(dot(floor(uv*vec2(880.,215.)),vec2(12.9898,78.233)))*43758.55);
   // Coordinates move with the skin. Both sides meet at the spine but
   // the stripes drift apart as they wrap across the flanks.
   float lateral=abs(x);
   float z=rest.z;
   float side=smoothstep(-.13,.13,x)-.5;
   float grain=.006*(streaks-.5)+.0021*sin(113.*z+73.*x-47.*y);
   float shoulder=smoothstep(.14,.32,lateral)*smoothstep(.075,.20,z);
   float guard=shoulder*smoothstep(.014,.125,-y)*(1.-smoothstep(.49,.633,-y));
   vec3 ochre=mix(vec3(.304,.103,.023),vec3(.54,.236,.072),.55+.31*sin(13.*y+19.*x)+.12*streaks);
   ochre*=.91+.09*sin(24.*z+13.*lateral)+.094*streaks;
   base=mix(base,ochre,guard);
   float belly=(1.-smoothstep(-.26,-.08,y+grain))*(1.-smoothstep(.16,.31,abs(z+.13)));
   base=mix(base,vec3(.79,.61,.407),belly*.68);
   // Flatten the curved back into the upper part of the pattern, avoiding
   // the stretched tips produced by projecting from a single side view.
   float over=smoothstep(.13,.32,y)*(1.-smoothstep(.0,.25,lateral));
   float u=z+.014*over+side*(.033*sin(12.*z+7.*y)+.016*cos(15.*z-14.*y));
   float v=y+.087*over+.047*side*sin(9.*z-5.*y);
   u+=.005*sin(51.*y+28.*z+13.*x)+.002*cos(91.*y-27.*z)+grain;
   v+=.007*cos(31.*z+18.*x)+.004*sin(62.*z-21.*y)+grain;
   vec2 coord=vec2(.59375+.78125*u,.49375+.9375*v);
   float ink=texture2D(flank,coord).r;
   ink*=smoothstep(.044,.158,lateral+.88*smoothstep(.0,.22,y));
   ink*=1.-smoothstep(.42,.52,z);
   // A softly broken dorsal stripe joins the markings across the back.
   float spine=lateral+.008*sin(z*39.)+.005*sin(z*65.+x*8.)+grain;
   float seam=(1.-smoothstep(.006,.021,spine))*(.76+.21*sin(26.*z+1.4));
   ink=max(ink,seam*smoothstep(.21,.30,y)*smoothstep(-.66,-.49,z)*(1.-smoothstep(.33,.49,z)));
   // Broken collars follow the nape up behind the ears.
   float nape=z-.41*y+.021*sin(18.*x+side)+.007*cos(41.*x)+grain;
   float collar=mark(nape,lateral,.162,-.28,.020,-.1,.29);
   collar=max(collar,mark(nape,lateral,.27,-.21,.027,-.05,.34));
   collar=max(collar,mark(nape,lateral,.369,-.11,.018,-.1,.22));
   ink=max(ink,collar*smoothstep(.22,.42,y)*(1.-smoothstep(.58,.69,z)));
   // Rings follow the curve of the tail all the way to its dark tip.
   float tail=smoothstep(.673,.737,-z)*(1.-smoothstep(.052,.094,lateral))
      *(1.-smoothstep(.09,.23,y));
   float lengthAlong=.19-y-.23*(z+.76)-.8*min(z+.81,0.)*smoothstep(.41,.57,-y);
   float ringPhase=lengthAlong*9.9+.074*sin(lengthAlong*33.)+.4*x+grain*7.;
   float ring=1.-smoothstep(.13,.214,abs(fract(ringPhase)-.5)+.032*sin(51.*lengthAlong));
   float tip=smoothstep(.849,.87,lengthAlong);
   base=mix(base,vec3(.82,.69,.48),tail*smoothstep(.47,.88,lengthAlong)*.48);
   ink=mix(ink,max(ring,tip),tail);
   vec3 pigment=vec3(.013,.008,.005)*(.70+.69*streaks);
   base=mix(base,pigment,ink);
   // Short cream hairs separate the four toe pads from the central pad.
   if(y<-.736&&rest.z>.16){
    vec2 foot=vec2(abs(x)-.27,rest.z-.33);
    float d=length((foot+vec2(0.,.013))/vec2(.061,.053));
    for(int toe=0;toe<4;toe++){
     float j=float(toe)-1.5;
     vec2 center=vec2(j*.046,.093-.014*j*j);
     d=min(d,length((foot-center)/vec2(.020,.028)));
    }
    vec3 pad=mix(vec3(.065,.042,.033),vec3(.38,.30,.22),smoothstep(.86,1.1,d));
    base=mix(base,pad,smoothstep(.739,.763,-y));
   }
   float inside=smoothstep(.273,.304,y)*(1.-smoothstep(.307,.33,y))*smoothstep(.73,.831,rest.z);
   fur=mix(fur,vec3(.018,.005,.008),inside*smoothstep(.0,.26,jaw));
   float bib=smoothstep(.18,.44,rest.z)*(1.-smoothstep(.13,.31,abs(x)));
   base*=1.-.31*bib*(1.-smoothstep(.05,.26,y));
   diffuseColor.rgb=mix(base*(.76+.43*streaks),fur*1.08,face);
  `).replace('#include <normal_fragment_maps>',`
   vec3 beforeMap=normal;
   #include <normal_fragment_maps>
   normal=normalize(mix(normal,beforeMap,guard*.9));
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float nose=1.-smoothstep(.72,1.,length(vec2(x/.066,(y-.39)/.038)));
   roughnessFactor=mix(roughnessFactor,.32,face*max(nose,socket*(1.-blink)));
  `)
 }

 let seed=4
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 guardHairs(model,rand)
 // Fine tapered whiskers, parented to the skull in its local coordinates.
 const points=[],colors=[]
 for(const sign of [-1,1])for(let j=0;j<19;j++){
  const start=new T.Vector3(sign*(.053+.038*rand()),-.086-.039*rand(),.298+.018*rand())
  const length=.106+rand()*.143,fall=-.089+rand()*.151
  for(let k=0;k<9;k++){
   for(const t of [k/9,(k+1)/9]){
    points.push(start.x+sign*length*t,start.y+fall*t-.051*t*t+.029*t,start.z+.067*t-.082*t*t)
    colors.push(.88,.81,.68,.035+.52*(1-t))
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 const whiskers=new T.LineSegments(geometry,new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
 head.add(whiskers)
 return (t,breath)=>{
  const close=dt=>T.MathUtils.smoothstep(dt,0,.08)*(1-T.MathUtils.smoothstep(dt,.1,.235))
  blink.value=Math.max(.87*close(t-1.185),close(t-2.745),close((t-5.95)%5.21))
  gaze.value=.47*breath+2.4*(T.MathUtils.smoothstep(t,3.17,3.26)-T.MathUtils.smoothstep(t,3.89,3.97))
  whiskers.rotation.x=.017*breath+.11*Math.sin(21*t)*Math.exp(-5*Math.abs(t-1.28))
 }
}

// Generate tapered guard hairs on the actual mesh. Interpolate each root's UV,
// normal and skeleton weights so that the coat follows joint deformation.
function guardHairs(model,rand){
 const g=model.geometry
 const {position,normal,uv,skinIndex,skinWeight}=g.attributes
 const count=112000,tri=g.index.array
 const pos=new Float32Array(count*9),norm=new Float32Array(count*9)
 const coords=new Float32Array(count*6),indices=new Uint16Array(count*12)
 const weights=new Float32Array(count*12),color=new Float32Array(count*9)
 const p=new T.Vector3(),n=new T.Vector3(),tangent=new T.Vector3()
 const layer=new T.BufferGeometry()
 const influence=new Float32Array(model.skeleton.bones.length)
 const blend=[0,0,0]
 const area=new Float32Array(tri.length/3)
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 let sum=0
 for(let i=0;i<tri.length;i+=3){
  a.fromBufferAttribute(position,tri[i])
  b.fromBufferAttribute(position,tri[i+1]).sub(a)
  c.fromBufferAttribute(position,tri[i+2]).sub(a)
  sum+=b.cross(c).length()*(a.z>.12?3:.44)
  area[i/3]=sum
 }
 let used=0,face=0
 for(let i=0;i<count;i++){
  while(area[face]<sum*i/count)face++
  const r=Math.sqrt(rand())
  blend[0]=1-r;blend[1]=rand()*r;blend[2]=r-blend[1]
  p.setScalar(0);n.setScalar(0)
  influence.fill(0)
  let u=0,v=0
  for(let j=0;j<3;j++){
   const id=tri[face*3+j],w=blend[j]
   p.addScaledVector(a.fromBufferAttribute(position,id),w)
   n.addScaledVector(b.fromBufferAttribute(normal,id),w)
   u+=w*uv.getX(id);v+=w*uv.getY(id)
   for(let k=id*4;k<id*4+4;k++)influence[skinIndex.array[k]]+=w*skinWeight.array[k]
  }
  if(p.z>.7&&Math.abs(p.x)<.17&&p.y>.31&&p.y<.604)continue
  n.normalize()
  const width=.00028+rand()*.00099
  const ruff=p.y>.23&&p.y<.52&&p.z>.44&&Math.abs(p.x)>.155
  const len=(.008+rand()*.019)*(ruff?1.54:p.y<-.32?.34:p.y>.57?.55:1)
  tangent.set(rand()*.32-.16,-1,-.22-rand()*.4)
  if(p.y>.26&&p.z>.54)tangent.set(Math.sign(p.x)*.82,-.23,-.6)
  tangent.addScaledVector(n,.48-tangent.dot(n)).normalize().multiplyScalar(len)
  a.crossVectors(n,tangent).normalize().multiplyScalar(width)
  const bright=.79+rand()*.36
  let total=0
  for(let k=0;k<4;k++){
   let joint=0
   for(let j=1;j<influence.length;j++)if(influence[j]>influence[joint])joint=j
   total+=influence[joint]
   for(let m=0;m<3;m++){
    indices[used*12+m*4+k]=joint
    weights[used*12+m*4+k]=influence[joint]
   }
   influence[joint]=0
  }
  for(let j=0;j<3;j++){
   const idx=used*3+j
   for(let k=0;k<4;k++)weights[idx*4+k]/=total
   b.copy(p).addScaledVector(n,.0008).addScaledVector(a,j===0?-1:j===1?1:0)
   if(j===2)b.add(tangent)
   b.toArray(pos,idx*3);n.toArray(norm,idx*3)
   coords[idx*2]=u;coords[idx*2+1]=v
   color.fill(bright*(j===2?1.1:.94),idx*3,idx*3+3)
  }
  used++
 }
 for(const [key,data,size] of [['position',pos,3],['normal',norm,3],['uv',coords,2],['skinIndex',indices,4],['skinWeight',weights,4],['color',color,3]]){
  layer.setAttribute(key,new T.BufferAttribute(data,size))
 }
 layer.setDrawRange(0,used*3)
 const mat=new T.MeshLambertMaterial({map:model.material.map,side:T.DoubleSide,vertexColors:true})
 mat.onBeforeCompile=shader=>{
  model.material.onBeforeCompile(shader)
  // Both faces of a strand use the interpolated skin normal.
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
   '#include <normal_fragment_begin>\n normal *= faceDirection;')
 }
 const hairs=new T.SkinnedMesh(layer,mat)
 hairs.bind(model.skeleton,model.bindMatrix)
 hairs.frustumCulled=false;hairs.receiveShadow=true
 model.add(hairs)
}

// Paint the body once in bind-pose coordinates. Each knot gives the distance
// along the body, height and brush radius in mm. Branches share their roots
// with the main stripe but narrow independently as they follow the muscles.
function flankPattern(){
 const canvas=document.createElement('canvas')
 canvas.width=1536;canvas.height=1280
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#000'
 ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.setTransform(1.2,0,0,-1.2,912,648)
 ctx.fillStyle='#fff'
 function stroke(...knots){
  const curve=new T.CatmullRomCurve3(knots.map(k=>new T.Vector3(...k)))
  const left=[],right=[]
  for(let j=0;j<=80;j++){
   const t=j/80,p=curve.getPoint(t),d=curve.getTangent(t)
   const r=Math.max(0,p.z)/Math.hypot(d.x,d.y)
   left.push([p.x-d.y*r,p.y+d.x*r])
   right.push([p.x+d.y*r,p.y-d.x*r])
  }
  ctx.beginPath()
  for(const point of left.concat(right.reverse()))ctx.lineTo(...point)
  ctx.closePath()
  ctx.fill()
 }
 // Taper the spine into sweeping hooks over the pelvis. The lower hooks
 // run back across the outside of the thigh rather than ending at a seam.
 stroke([-570,385,9],[-592,289,19],[-635,212,16],[-651,148,8],[-639,107,0])
 stroke([-494,381,14],[-532,307,21],[-555,239,12],[-599,168,18],[-610,106,12],[-582,62,0])
 stroke([-559,243,3],[-545,173,7],[-567,119,4],[-557,86,0])
 stroke([-379,406,8],[-400,330,17],[-462,243,24],[-478,183,14],[-511,109,12],[-489,58,7],[-426,12,0])
 stroke([-482,170,9],[-465,133,8],[-446,96,4],[-447,63,0])
 stroke([-720,26,6],[-643,49,23],[-572,24,17],[-496,7,11],[-457,-25,0])
 stroke([-709,-59,9],[-620,-42,16],[-556,-58,21],[-483,-66,10],[-416,-44,0])
 stroke([-613,-44,9],[-559,-103,9],[-485,-118,6],[-456,-136,0])
 stroke([-705,-133,0],[-634,-126,13],[-559,-156,21],[-491,-165,10],[-398,-148,0])
 stroke([-677,-239,9],[-609,-211,18],[-563,-218,13],[-518,-245,7],[-459,-235,0])
 stroke([-695,-310,0],[-628,-280,14],[-580,-301,10],[-540,-305,0])
 stroke([-704,-380,0],[-663,-350,9],[-616,-359,7],[-592,-375,0])

 // Vary negative space as well as stripe width across the rib cage.
 stroke([-324,369,8],[-335,303,15],[-388,223,11],[-404,170,8],[-389,113,0])
 stroke([-232,395,10],[-253,310,21],[-308,230,14],[-336,131,20],[-380,46,11],[-387,-18,7],[-367,-84,0])
 stroke([-336,136,7],[-327,78,10],[-342,23,4],[-330,-31,0])
 stroke([-238,272,0],[-242,218,7],[-272,150,10],[-282,111,0])
 stroke([-151,413,12],[-159,320,23],[-188,263,11],[-198,178,18],[-252,83,16],[-263,-3,11],[-302,-89,4],[-291,-119,0])
 stroke([-194,196,7],[-186,132,11],[-212,68,6],[-204,31,0])
 stroke([-99,357,0],[-116,302,12],[-108,232,15],[-130,163,10],[-166,112,11],[-169,67,0])
 stroke([-23,395,15],[-37,311,17],[-27,250,12],[-61,148,24],[-120,42,16],[-125,-29,10],[-163,-124,0])
 stroke([-60,140,13],[-52,64,11],[-76,-8,7],[-64,-51,0])
 stroke([-99,-78,0],[-126,-99,5],[-132,-142,0])

 // Follow the scapula, then turn around the triceps and forearm.
 stroke([67,421,15],[69,335,19],[43,267,11],[22,194,17],[28,152,0])
 stroke([129,349,0],[121,287,11],[86,223,18],[74,145,11],[21,55,18],[6,-13,6],[20,-74,0])
 stroke([77,143,7],[104,116,6],[93,62,10],[53,8,0])
 stroke([222,454,12],[207,340,18],[173,270,11],[169,195,17],[136,126,11],[135,37,0])
 stroke([293,424,6],[285,338,20],[244,269,12],[237,211,16],[265,136,10],[254,89,0])
 stroke([359,384,0],[349,333,15],[317,271,12],[342,183,8],[339,134,0])
 stroke([473,245,0],[439,181,15],[431,122,9],[380,61,6],[381,19,0])
 stroke([138,6,0],[178,-25,12],[214,-70,19],[280,-104,12],[362,-78,6],[395,-36,0])
 stroke([142,-100,0],[193,-137,13],[274,-178,16],[341,-167,8],[380,-143,0])
 stroke([163,-207,0],[211,-213,11],[252,-244,13],[299,-249,6],[326,-238,0])
 stroke([190,-294,0],[226,-299,9],[266,-325,6],[310,-318,0])

 const map=new T.CanvasTexture(canvas)
 map.anisotropy=4
 return map
}
