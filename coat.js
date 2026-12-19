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
  shader.fragmentShader='uniform sampler2D coat; uniform float blink,gaze,jaw; varying vec3 rest;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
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
   // Irregular vertical bands along the flank, visible as the spine twists.
   float flank=smoothstep(.145,.261,lateral)*(1.-smoothstep(.19,.334,rest.z))*smoothstep(-.294,-.121,y);
   float f=rest.z*8.7+1.03*sin(4.6*y+1.75*rest.z)+.16*sin(17.*y+8.*x+14.*rest.z)+offset*10.;
   float width=.065+.057*sin(33.*rest.z+11.*y)+.078*smoothstep(-.1,.18,y);
   float motif=abs(fract(f)-.5);
   float split=.117*smoothstep(.23,.89,sin(rest.z*19.+x*5.-y*6.));
   float broken=smoothstep(-.32,-.05,y+.11*sin(64.*rest.z));
   float stripe=1.-smoothstep(width*.51,width+.07,max(0.,abs(motif-split)-.02));
   base=mix(base,vec3(.008,.006,.004),flank*stripe*broken);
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
