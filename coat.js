import {loadAsset} from './assets.js'
import * as T from './three.module.js'

// Rest-space fur coordinates follow skinning, including the ears and neck.
const detail=loadAsset(new T.TextureLoader(),'./forest/rise.webp')
export async function groom(model,head,applySkin){
 const coat=await detail
 coat.colorSpace=T.SRGBColorSpace
 coat.anisotropy=8
 const material=model.material
 const blink={value:0},gaze={value:0}
 material.onBeforeCompile=shader=>{
  applySkin(shader)
  shader.uniforms.coat={value:coat}
  shader.uniforms.blink=blink
  shader.uniforms.gaze=gaze
  shader.vertexShader='varying vec3 rest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrest=position;')
  shader.fragmentShader=`
   uniform sampler2D coat;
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
   // Continue the coat across the bare UV patch on both forelegs.
   // Stripe widths taper along the forearm and break up into fine hairs.
   float lateral=abs(x);
   float leg=smoothstep(.145,.235,lateral)*smoothstep(.082,.20,rest.z)
      *smoothstep(.014,.125,-y)*(1.-smoothstep(.49,.633,-y));
   float offset=.0039*sin(91.*rest.z+23.*y)+.006*(streaks-.5);
   float wave=rest.z-.319+.077*(lateral-.33);
   float reach=wave+.013*sin(24.*y+15.*x);
   float band=-y-.48*wave+1.53*wave*wave+offset;
   float irregular=.006*cos(57.*wave+11.*x);
   float a=abs(band-.14-.24*reach);
   float b=abs(band-.248+.13*reach+irregular);
   float c=abs(band-.336+.34*reach-.006*sin(40.*wave));
   float tips=1.-smoothstep(.032,.102,reach);
   float stripes=1.-smoothstep(.005,.024,a-.011*tips);
   stripes=max(stripes,(1.-smoothstep(.003,.019,b-.006*tips))*(1.-smoothstep(.066,.124,reach)));
   stripes=max(stripes,(1.-smoothstep(.002,.013,c))*tips);
   float guard=leg*smoothstep(.224,.311,lateral+.024*sin(y*23.));
   vec3 ochre=mix(vec3(.304,.103,.023),vec3(.54,.236,.072),.55+.31*sin(13.*y+19.*x)+.12*streaks);
   ochre*=.91+.09*sin(24.*rest.z+13.*lateral)+.094*streaks;
   base=mix(base,ochre,guard);
   base=mix(base,vec3(.009,.006,.005),stripes*guard);
   // Every stripe is sampled before skinning. Carry the markings over the
   // curved spine, then fan them out over the shoulder blades and hips.
   float z=rest.z;
   float grain=.0034*(streaks-.5)+.0021*sin(113.*z+73.*x-47.*y);
   float side=smoothstep(-.13,.13,x)-.5;
   float drop=.32-y+.38*lateral;
   float arc=z+.052*sin(6.7*drop+z*3.)+.011*sin(23.*drop+z*9.+side)
      +.005*sin(53.*y+25.*x+32.*z)+grain;
   arc+=side*(.041*sin(z*12.+drop*5.)+.018*cos(19.*z-8.*drop));
   float coatEdge=smoothstep(-.26,-.04,y+.14*lateral)*(1.-smoothstep(.39,.54,z-.36*y));
   float ink=0.;
   // Root, sweep, half-width, start and tip. Short secondary strokes
   // branch from a few of the long primaries, differently on either side.
   ink=max(ink,mark(arc,drop,.331,.235,.025,-.32,.54));
   ink=max(ink,mark(arc,drop,.289,.124,.014,-.22,.36+side*.15));
   ink=max(ink,mark(arc,drop,.194,.095,.024,-.08,.66));
   ink=max(ink,mark(arc,drop,.197,.22,.010,.14,.56));
   ink=max(ink,mark(arc,drop,.081,.19,.020,-.16,.64-side*.12));
   ink=max(ink,mark(arc,drop,-.017,.169,.032,-.12,.684));
   ink=max(ink,mark(arc,drop,-.027,.29,.012,.08,.50));
   ink=max(ink,mark(arc,drop,-.132,.15,.020,-.08,.58+side*.22));
   ink=max(ink,mark(arc,drop,-.221,.145,.025,.04,.63));
   ink=max(ink,mark(arc,drop,-.252,.062,.012,.19,.59-side*.16));
   ink=max(ink,mark(arc,drop,-.335,.064,.028,-.10,.64));
   ink=max(ink,mark(arc,drop,-.425,.055,.017,.054,.54));
   ink=max(ink,mark(arc,drop,-.504,-.028,.032,-.05,.58+side*.13));
   ink=max(ink,mark(arc,drop,-.595,-.048,.024,-.04,.46));
   float spine=lateral+.008*sin(z*39.)+.005*sin(z*65.+x*8.)+grain;
   float seam=(1.-smoothstep(.006,.021,spine))*(.76+.21*sin(26.*z+1.4));
   ink=max(ink,seam*smoothstep(.21,.30,y)*smoothstep(-.66,-.49,z)*(1.-smoothstep(.33,.49,z)));
   ink*=coatEdge*smoothstep(-.15,.03,y+lateral*.44);
   // Broken collars follow the nape up behind the ears.
   float nape=z-.41*y+.021*sin(18.*x+side)+.007*cos(41.*x)+grain;
   float collar=mark(nape,lateral,.162,-.28,.020,-.1,.29);
   collar=max(collar,mark(nape,lateral,.27,-.21,.027,-.05,.34));
   collar=max(collar,mark(nape,lateral,.369,-.11,.018,-.1,.22));
   ink=max(ink,collar*smoothstep(.22,.42,y)*(1.-smoothstep(.58,.69,z)));
   // Hindquarters wrap horizontally from the rump to the outside of the thigh.
   float haunch=smoothstep(.35,.49,-z)*(1.-smoothstep(.05,.21,y))
      *smoothstep(.03,.12,lateral);
   float wrap=z+.69+.26*lateral;
   float bend=y-.12*sin(6.*wrap)+.012*sin(25.*z+18.*x)+.035*side+grain;
   float bars=mark(bend,wrap,.012,.28,.030,-.10,.34);
   bars=max(bars,mark(bend,wrap,-.102,.28,.025,-.07,.43));
   bars=max(bars,mark(bend,wrap,-.204,.31,.030,-.06,.37));
   bars=max(bars,mark(bend,wrap,-.225,.46,.014,.09,.32));
   bars=max(bars,mark(bend,wrap,-.307,.29,.021,-.05,.305));
   bars=max(bars,mark(bend,wrap,-.405,.23,.014,-.02,.26));
   ink=max(ink,bars*haunch);
   // Rings follow the curve of the tail all the way to its dark tip.
   float tail=smoothstep(.673,.737,-z)*(1.-smoothstep(.052,.094,lateral))
      *(1.-smoothstep(.09,.23,y));
   float lengthAlong=.19-y-.23*(z+.76)-.8*min(z+.81,0.)*smoothstep(.41,.57,-y);
   float ringPhase=lengthAlong*9.9+.074*sin(lengthAlong*33.)+.4*x+grain*7.;
   float ring=1.-smoothstep(.13,.214,abs(fract(ringPhase)-.5)+.032*sin(51.*lengthAlong));
   float tip=smoothstep(.849,.87,lengthAlong);
   base=mix(base,vec3(.82,.69,.48),tail*smoothstep(.47,.88,lengthAlong)*.48);
   ink=mix(ink,max(ring,tip),tail);
   vec3 pigment=vec3(.009,.006,.004)*(.84+.43*streaks);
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
