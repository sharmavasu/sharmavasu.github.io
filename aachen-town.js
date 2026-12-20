import * as T from './three.module.js'
import {canvasMap,grain} from './fabrication.js?v=48'

const {cos,sin,PI,atan2,hypot}=Math
const shops=[
 ['Buch am Hof','BUCHHANDLUNG'],['Printenstube','AACHENER SPEZIALITÄTEN'],['Zum Granusturm','GASTHAUS'],
 ['Feingold','GOLDSCHMIEDE'],['Café Pfalz','KAFFEE & KUCHEN'],['Mühlenbrot','BACKSTUBE'],
 ['Dom-Apotheke','APOTHEKE'],['RWTH Aachen','Robotics Lab'],['Karls Keller','WEINHAUS'],
 ['Blütezeit','FLORISTIK'],['Zeigerwerk','UHREN & SCHMUCK'],['Korn & Kruste','HANDWERKSBROT']
]
// One sign painter’s atlas for the whole market.
function shopSigns(){
 return canvasMap(2048,1536,c=>{
  const rand=grain(973)
  shops.forEach(([name,subtitle],i)=>{
   c.save()
   c.translate(i%2*1024,Math.floor(i/2)*256)
   c.fillStyle=['#293832','#692f25','#242a35','#344544','#5a3729','#6e3c36','#2f4230','#103f69'][i%8]
   c.fillRect(0,0,1024,256)
   for(let j=0;j<750;j++){
    c.fillStyle=rand()<.5?'#0001':'#fff1'
    c.fillRect(rand()*1024,rand()*256,rand()*120,1)
   }
   c.lineWidth=4;c.strokeStyle='#c29655';c.strokeRect(15,14,994,228)
   c.lineWidth=1.5;c.strokeRect(24,23,976,210)
   c.fillStyle=i===7?'#f4f6fa':'#ffe9b6';c.textAlign='center'
   c.shadowColor='#000';c.shadowBlur=5;c.shadowOffsetY=3
   c.font=i===7?'bold 89px Arial':i%3===0?'600 93px Georgia,serif':i%3===1?'italic bold 114px Georgia,serif':'bold 92px Arial'
   c.fillText(name,512,i===7?107:139,878)
   c.fillStyle=i===7?'#ffdc95':'#e9bd76';c.font=i===7?'bold 72px Arial':'bold 33px Arial'
   c.fillText(subtitle,512,203)
   for(const side of [-1,1]){
    c.translate(512+side*355,190)
    c.rotate(PI/4);c.fillRect(-7,-7,14,14)
    c.rotate(-PI/4);c.translate(-512-side*355,-190)
   }
   c.restore()
  })
 })
}

// High, projecting guild signs can be read along the street.
function guildSigns(){
 return canvasMap(2048,512,c=>{
  const line=(...p)=>{
   c.beginPath()
   p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
   c.stroke()
  }
  const disc=(x,y,r)=>{
   c.beginPath();c.arc(x,y,r,0,PI*2);c.fill();c.stroke()
  }
  for(let i=0;i<4;i++){
   c.save()
   c.translate(i*512+256,256)
   c.lineJoin=c.lineCap='round'
   c.lineWidth=10
   c.strokeStyle='#edc785'
   c.fillStyle=['#2a3b32','#7a3630','#193f34','#123e69'][i]
   disc(0,0,239)
   c.lineWidth=3
   disc(0,0,219)
   c.lineWidth=8
   if(i===0){
    for(const side of [-1,1]){
     line([0,100],[side*84,70],[side*139,75],[side*139,-96],[side*83,-100],[0,-76],[0,100])
     line([0,120],[side*72,94],[side*158,94],[side*158,-63])
     c.lineWidth=4
     for(let k=-52;k<=62;k+=25)line([side*19,k],[side*84,k-21],[side*116,k-20])
     c.lineWidth=8
    }
   }else if(i===1){
    line([0,-133],[0,143])
    c.fillStyle=c.strokeStyle
    for(const side of [-1,1])for(let j=0;j<5;j++){
     c.beginPath();c.ellipse(side*37,-93+j*42,47,10,side*-.713,0,2*PI);c.fill()
    }
   }else if(i===2){
    c.fillStyle=c.strokeStyle
    c.fillRect(-48,-142,96,284);c.fillRect(-142,-48,284,96)
   }else{
    c.lineWidth=27
    line([-130,118],[32,118])
    line([-62,118],[-62,42],[-113,-72],[55,-106],[93,-40])
    c.lineWidth=9
    disc(-62,42,35);disc(-113,-72,34);disc(55,-106,24)
    line([73,39],[50,19],[50,-16],[130,-16],[130,19],[107,39])
    line([68,75],[112,75],[112,118],[68,118],[68,75])
   }
   c.restore()
  }
 })
}

// Each shop has a lit shelf behind the glass. The reflection moves on
// the outer surface and the display shifts in parallax as the player walks.
function displayAtlas(){
 return canvasMap(1536,1536,c=>{
  const random=grain(87213)
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  function stroke(points,color,width){
   c.beginPath()
   points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
   c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  function lamp(x,y,r){
   const glow=c.createRadialGradient(x,y,.5,x,y,r)
   glow.addColorStop(0,'#fff4c9');glow.addColorStop(.048,'#ffd994ca')
   glow.addColorStop(.27,'#eda25461');glow.addColorStop(1,'#cf792700')
   rect(x-r,y-r,r*2,r*2,glow)
   rect(x-3,0,6,y-12,'#181514')
   rect(x-24,y-15,48,12,'#141c1e');rect(x-17,y-3,34,6,'#fff4bd')
  }
  function brass(x,y,r){
   const grad=c.createRadialGradient(x-r*.29,y-r*.65,0,x,y,r)
   grad.addColorStop(0,'#ede6d6');grad.addColorStop(.61,'#716358');grad.addColorStop(1,'#2b2927')
   c.fillStyle=grad;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()
  }
  for(let tile=0;tile<4;tile++){
   c.save()
   c.translate(tile%2*768,Math.floor(tile/2)*768)
   c.beginPath();c.rect(0,0,768,768);c.clip()
   rect(0,0,768,768,tile<2?'#291915':'#242628')
   const lab=tile>=2
   for(let i=0;i<5;i++){
    const y=166+i*122
    rect(0,y-14,768,27,'#120f0c')
    rect(0,y-9,768,9,lab?'#757371':'#905938')
    rect(0,y-9,768,2,'#b78758')
    for(let x=2;x<768;){
     const w=7+random()*12,h=61+random()*38
     if(tile===0){
      const color=['#482f26','#8f4337','#a28852','#334641','#777269','#542d22','#323232'][Math.floor(random()*7)]
      rect(x,y-9-h,w,h,color)
      rect(x,y-9-h,w,1,'#c89063')
      rect(x+1,y-9-h,2,h,'#ffd18660')
      rect(x+w-2,y-9-h,2,h,'#110a0790')
      for(const k of [5,9,27,h-12])rect(x+1,y-9-h+k,w-2,1.4,'#d9b373')
      rect(x+3,y-h+12,w-6,8,'#211915')
      x+=w+.256
     }else if(lab){
      const tone=['#191c1e','#465354','#534a42','#654137'][Math.floor(random()*4)]
      rect(x,y-h*.56-9,w*4,.56*h,tone)
      rect(x,y-h*.56-9,w*4,3,'#afa493')
      rect(x+8,y-h*.56+3,19,7,'#948f83')
      x+=w*4+6
     }else{
      const r=28+random()*18
      const g=c.createRadialGradient(x,y-r,0,x,y,r)
      g.addColorStop(0,'#ffd591');g.addColorStop(.75,'#9b4a18');g.addColorStop(1,'#37190d')
      c.beginPath();c.ellipse(x,y-23,r,r*.89,0,0,PI*2);c.fillStyle=g;c.fill()
      for(let j=-2;j<3;j++)stroke([[x+j*9,y-41],[x+j*9+7,y-31]],'#653918',2.84)
      x+=r*2
     }
    }
   }
   for(const x of [24,265,505,735]){
    rect(x,0,14,768,'#281913')
    rect(x,0,2,768,'#93704f')
   }
   rect(0,0,768,768,lab?'#08151c83':'#140e0e3c')
   lamp(168,178,317);lamp(577,125,284)
   if(lab){
    // Backlit CAD display above a drawer bank.
    rect(235,204,285,183,'#151414')
    rect(243,211,269,164,'#26404b')
    for(let j=0;j<13;j++)rect(244,225+j*12,266,1,'#477079')
    for(let j=0;j<21;j++)rect(252+j*12,213,1,158,'#477079')
    for(let i=0;i<3;i++)stroke(Array.from({length:107},(_,j)=>[247+2.4*j,293+34*sin(j*.166+i)+17*cos(j*.31+i)]),['#8bcfdc','#ffdd9d','#eeeada'][i],2)
    rect(0,536,768,232,'#201c1b');rect(0,530,768,10,'#ad9a7a')
    for(let j=0;j<4;j++)for(let k=0;k<3;k++){
     rect(j*192+4,544+k*53,184,49,'#3d4040')
     rect(j*192+63,551+k*53,75,4,'#ada493')
    }
    if(tile===2){
     const arm=[[201,507],[203,422],[124,293],[368,255],[405,344]]
     stroke(arm,'#181716',61);stroke(arm,'#b3602c',51)
     stroke(arm.map(([x,y])=>[x-5,y-9]),'#ffad57',9)
     for(const [x,y] of arm){brass(x,y,38);brass(x,y,22)}
     rect(123,503,157,26,'#252628');rect(137,488,135,19,'#c87a45')
     stroke([[389,412],[381,395],[381,372],[432,372],[432,395],[422,412]],'#969894',13)
     for(let i=0;i<6;i++){brass(467+i*34,505,21);brass(467+i*34,505,9)}
    }else{
     for(let j=0;j<12;j++){
      rect(68+j*54,445+random()*28,45,73,'#343e44')
      rect(74+j*54,472,9,5,j%4?'#87ded8':'#db864f')
     }
     rect(0,530,768,7,'#baaa89')
    }
   }
   const vignette=c.createRadialGradient(378,426,104,384,384,487)
   vignette.addColorStop(0,'#0f0b0600');vignette.addColorStop(1,'#110b08e2')
   rect(0,0,768,768,vignette)
   c.restore()
  }
 })
}

function windowGlass(){
 const mat=new T.MeshBasicMaterial({vertexColors:true})
 const atlas=displayAtlas()
 mat.onBeforeCompile=s=>{
  s.uniforms.displays={value:atlas}
  const varying='varying vec3 worldRay; varying vec3 incidence; varying vec2 coord;\n'
  s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 ray=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
   vec3 n=normalize(mat3(modelMatrix)*normal);
   worldRay=reflect(ray,n);
   incidence=vec3(dot(ray,vec3(n.z,0.,-n.x)),ray.y,-dot(ray,n));
   coord=uv;
  `)
  s.fragmentShader='uniform sampler2D displays;\n'+varying+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float shop=floor(.5*coord.x);
   vec2 local=coord-vec2(2.*shop,0.);
   vec2 panes=local*(shop>.5?vec2(3.,2.):vec2(4.,5.));
   vec2 edge=min(fract(panes),1.-fract(panes));
   vec3 ray=normalize(worldRay);
   float wave=.0027*sin(dot(local,vec2(63.,29.)))+.0034*cos(local.x*172.);
   float h=ray.y+.012*sin(dot(floor(panes),vec2(37.,83.)))+.005*sin(local.y*33.)+wave;
   float x=atan(ray.x,ray.z)*2.86+wave;
   float roof=.28+.093*sin(11.3*floor(x))-.26*abs(fract(x)-.5);
   float sky=smoothstep(roof-.004,roof+.004,h);
   float gleam=pow(1.-max(0.,normalize(incidence).z),3.);
   vec3 masonry=mix(vec3(.166,.132,.097),vec3(.065,.053,.044),.5+.5*sin(floor(x)*27.));
   vec2 frames=fract(vec2(x*4.,h*8.));
   masonry*=1.-.78*step(.46,frames.x)*step(.33,frames.y);
   masonry*=1.-.48*smoothstep(roof-.072,roof-.071,h);
   vec3 reflected=mix(masonry,vec3(.41,.55,.69),sky);
   reflected=mix(reflected,vec3(.098,.093,.08),1.-smoothstep(-.1,-.087,h));
   float curtain=smoothstep(.33,.5,abs(local.x-.5)+.05*sin(local.y*4.));
   float light=1.-.68*distance(local,vec2(.52,.43));
   vec3 room=light*diffuseColor.rgb*(1.-curtain*(.48+.3*sin(local.x*83.)));
   if(shop>.5){
    float tile=shop-1.;
    vec2 center=vec2(mod(tile,2.),1.-floor(tile*.5));
    vec2 parallax=incidence.xy/max(.035,incidence.z);
    vec2 uvRoom=.5+(local-.5)*.739+clamp(parallax*.124,-.124,.124);
    room=texture2D(displays,(center+uvRoom)*.5).rgb;
    vec2 seal=min(local,1.-local);
    room*=.54+.46*smoothstep(.0,.113,min(seal.x,seal.y));
   }
   float fresnel=.14+gleam*.72;
   diffuseColor.rgb=mix(room,reflected,fresnel);
   vec2 aa=max(fwidth(panes),vec2(.003));
   vec2 muntin=1.-smoothstep(vec2(.0),aa+vec2(.018),edge);
   diffuseColor.rgb*=1.-.57*max(muntin.x*min(1.,.07/aa.x),muntin.y*min(1.,.07/aa.y));
  `)
 }
 return mat
}

// Append local facade parts straight to a buffer per finish. Project UVs
// in metres on all faces, including sloping roofs and angled braces.
function masonry(root){
 const buffers=new Map(),tint=new T.Color(),vec=new T.Vector3()
 let ox=0,oz=0,c=1,s=0
 const cube=new T.BoxGeometry(1,1,1),panel=new T.PlaneGeometry(1,1)
 const gable=new T.BufferGeometry()
 gable.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,0,.5,0],3))
 gable.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2))
 gable.setIndex([0,1,2])
 gable.computeVertexNormals()
 const sprig=new T.BufferGeometry()
 sprig.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,0,-.58,.03,.5,0,0,0,.49,.05,0,.02,.18],3))
 sprig.setAttribute('uv',new T.Float32BufferAttribute([0,.5,.5,0,1,.5,.5,1,.5,.5],2))
 sprig.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);sprig.computeVertexNormals()
 function leaf(m,col,x,y,z,w,h,rz,rx){geom(sprig,m,col,x,y,z,w,h,w,rx,rz)}
 const rotation=new T.Matrix4(),angles=new T.Euler()
 function origin(x,z,yaw){
  ox=x;oz=z;c=cos(yaw);s=sin(yaw)
 }
 function geom(g,mat,color,x,y,z,w,h,d,rx,rz,rect){
  if(!buffers.has(mat))buffers.set(mat,{positions:[],uv:[],colors:[],index:[]})
  const {positions,uv,colors,index}=buffers.get(mat)
  const {position,uv:tex,normal}=g.attributes
  const start=positions.length/3
  const size=mat.userData.tile||1
  tint.set(color)
  rotation.makeRotationFromEuler(angles.set(rx,0,rz))
  for(let j=0;j<position.count;j++){
   vec.fromBufferAttribute(position,j)
   vec.set(vec.x*w,vec.y*h,vec.z*d).applyMatrix4(rotation)
   const u=x+vec.x,v=y+vec.y,k=z+vec.z
   positions.push(ox+u*c+k*s,1.65+v,oz+k*c-u*s)
   const shade=(normal.getY(j)<-.5?.56:1)*(.82+.18*Math.min(1,Math.max(0,v)))
   colors.push(tint.r*shade,tint.g*shade,tint.b*shade)
   const a=tex.getX(j),b=tex.getY(j)
   if(rect)uv.push(rect[0]+a*rect[2],rect[1]+b*rect[3])
   else if(!mat.map)uv.push(a,b)
   else if(normal.getX(j))uv.push((z+a*d)/size,(y+b*h)/size)
   else if(normal.getY(j)&&mat.userData.slope)uv.push((z+b*d)/size,(a*w+z)/size)
   else if(normal.getY(j))uv.push((x+a*w)/size,(z+b*d)/size)
   else uv.push((x+a*w)/size,(y+b*h)/size)
  }
  for(const i of g.index.array)index.push(start+i)
 }
 function box(m,col,x,y,z,w,h,d,rz=0,rx=0){geom(cube,m,col,x,y,z,w,h,d,rx,rz)}
 function sheet(m,col,x,y,z,w,h,rect,rx=0){geom(panel,m,col,x,y,z,w,h,1,rx,0,rect)}
 function beam(m,col,x1,y1,x2,y2,z,w,d){
  box(m,col,(x1+x2)/2,(y1+y2)/2,z,hypot(x2-x1,y2-y1),w,d,atan2(y2-y1,x2-x1))
 }
 function triangle(m,col,y,z,w,h,back=false){
  geom(gable,m,col,0,y+h/2,z,back?-w:w,h,1,0,0)
 }
 function finish(){
  for(const [material,data] of buffers){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(data.positions,3))
   g.setAttribute('color',new T.Float32BufferAttribute(data.colors,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
   g.setIndex(data.index)
   g.computeVertexNormals()
   const mesh=new T.Mesh(g,material)
   mesh.receiveShadow=true
   mesh.castShadow=!material.isMeshBasicMaterial
   root.add(mesh)
  }
  buffers.clear()
 }
 return {origin,box,sheet,beam,triangle,leaf,finish}
}

export async function buildTown({root,rock,rockN,stone,stoneN,wood,woodN,quality}){
 const rand=grain(8234),pick=a=>a[Math.floor(rand()*a.length)]
 const loader=new T.TextureLoader()
 function surface(map,normalMap,tile,roughness=.87){
  const mat=new T.MeshStandardMaterial({vertexColors:true,map,normalMap,roughness})
  mat.userData.tile=tile
  return mat
 }
 async function pair(name,size,fallback,fallbackNormal,roughness){
  const [map,normal]=await Promise.all(['','-normal'].map(async suffix=>{
   if(suffix&&quality==='compact'&&name==='lime')return null
   try{
    const t=await loader.loadAsync('aachen/town/'+name+suffix+'.webp')
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=8
    if(!suffix)t.colorSpace=T.SRGBColorSpace
    return t
   }catch{return suffix?fallbackNormal:fallback}
  }))
  return surface(map,normal,size,roughness)
 }
 const [brick,lime,roof,setts]=await Promise.all([
  pair('brick',2.25,stone,stoneN),pair('lime',3.8,stone,stoneN),
  pair('slate',3,rock,rockN),pair('setts',2.34,stone,stoneN,.59)
 ])
 roof.userData.slope=true
 // The joints hold moisture longer than the high points of the cobbles.
 // Low-frequency staining also breaks up the repeated paving scan.
 setts.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 diffuseUv;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n diffuseUv=uv;')
  shader.fragmentShader='varying vec2 diffuseUv;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 p=diffuseUv;
   float wet=.5+.25*sin(2.9*p.x+sin(4.38*p.y))+.25*cos(1.62*p.y+.47*p.x);
   diffuseColor.rgb*=mix(vec3(.62,.73,.73),vec3(1.24,1.18,1.13),wet);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=.44+.37*wet;
  `)
 }
 const timber=surface(wood,woodN,2),marl=surface(stone,stoneN,1.65)
 const paint=new T.MeshLambertMaterial({vertexColors:true})
 const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.49,roughness:.38})
 const gold=0xf2bb67,iron=0x3d3931,oak=0x654634,ivory=0xe9dac1
 const signs=new T.MeshStandardMaterial({vertexColors:true,map:shopSigns(),roughness:.6})
 const glass=windowGlass(),light=new T.MeshBasicMaterial({vertexColors:true})
 const {origin,box,beam,sheet,triangle,leaf,finish}=masonry(root)
 const shutters=[0x2e4f49,0x7e3629,0x414953,0x65704a,0x40576a]
 const plaster=[0xfffce8,0xffdaa1,0xe4d6bc,0xf2b999,0xfff5dc]
 const windowLight=()=>rand()<.17?pick([0xd5995e,0x926641,0xe5ab67]):pick([0x2b2017,0x39332e,0x0d1721,0x2a2d30])
 // Katschhof paving. Narrow light bands divide the dark stone into bays.
 origin(0,0,0)
 box(setts,0xc7d1e1,0,-.075,-54,72,.15,128)
 for(let i=-3;i<=3;i++)box(paint,0x747470,i*4,.005,-51,.105,.015,72)
 for(let i=0;i<=18;i++)box(paint,0x747470,0,.006,-15-i*4,24,.015,.105)
 for(const side of [-1,1]){
  box(marl,0xd4c9bc,side*13.54,.009,-51,.28,.03,74)
  box(setts,0xf7eee1,side*15,.015,-51,2.69,.06,74)
 }
 const foliage=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const plants=grain(7841)
 function flowers(x,y,z,w){
  box(timber,0xa45630,x,y,z,w,.195,.245)
  box(metal,iron,x,y+.086,z,w+.012,.036,.26)
  const tint=pick([0xd02d35,0xf3b0ae,0xe15171,0xf7e1c4])
  for(let j=0;j<19;j++){
   const u=x+(j/19-.48)*w,v=y+.16+rand()*.11
   for(const side of [-1,1]){
    leaf(foliage,pick([0x546326,0x778533,0x304924]),u+side*.046,v-.048,z+.111,.108,.16+rand()*.13,side*.932,plants()*.942)
   }
   if(j%2)for(let k=0;k<6;k++){
    const angle=k*PI/3
    leaf(foliage,tint,u+.033*cos(angle),v+.032+.033*sin(angle),z+.153,.061,.064,angle,plants()*.93)
   }
  }
 }
 function casement(x,y,w,h,trim,shutter,flower=false,glow=windowLight(),display=0){
  box(timber,0x3c3028,x,y,.048,w+.14,h+.175,.128)
  sheet(glass,glow,x,y,.118,w,h,[display*2,0,1,1])
  if(display){
   for(const side of [-1,1]){
    box(timber,0x855335,x+side*(w*.5+.11),y,.131,.124,h+.33,.206)
    box(metal,0xb38a4a,x+side*(w*.5+.109),y,.235,.023,h+.32,.019)
    box(marl,ivory,x,y+side*(h*.5+.13),.133,w+.482,.134,.316)
   }
  }
  box(paint,trim,x,y,.132,.054,h,.064)
  box(paint,trim,x,y+.19*h,.134,w,.056,.068)
  for(const sign of [-1,1]){
   box(paint,trim,x+sign*(w+.055)/2,y,.137,.061,h+.12,.07)
   box(paint,trim,x,y+sign*(h+.06)/2,.133,w+.124,.062,.082)
   if(shutter){
    const sx=x+sign*(w*.7+.13)
    box(timber,shutter,sx,y,.09,.38*w,h+.04,.082)
    for(const end of [-1,1])box(metal,iron,sx,y+end*h*.34,.146,.38*w,.039,.028)
   }
  }
  box(marl,0xf5e6cc,x,y-h*.5-.126,.13,w+.34,.123,.348)
  if(flower)flowers(x,y-h*.5+.01,.255,w+.05)
 }
 function lantern(x,y){
  box(metal,iron,x,y+.19,.23,.04,.04,.48)
  box(metal,iron,x,y+.1,.4,.03,.18,.03)
  box(light,0xffcf78,x,y-.13,.4,.195,.292,.195)
  for(const s of [-1,1]){
   box(metal,iron,x,y-.13+s*.158,.4,.26,.048,.26)
   for(const q of [-1,1])box(metal,iron,x+s*.096,y-.13,.4+q*.096,.019,.31,.019)
  }
 }
 function doorway(x,w,color,lab){
  box(marl,0xc8c4b6,x,1.353,.071,w+.38,2.7,.17)
  box(timber,0x3f3027,x,1.316,.16,w+.16,2.6,.112)
  box(timber,color,x,1.29,.223,w,2.49,.064)
  const n=lab?2:1
  for(let j=0;j<n;j++){
   const span=w/n,dx=x+(j-(n-1)/2)*span
   sheet(glass,0x644025,dx,1.786,.26,span-.19,1.255,lab?[8+j*.5,0,.5,1]:undefined)
   if(lab){
    box(metal,0xa78852,dx,.228,.337,span-.054,.166,.023)
    for(const side of [-1,1]){
     box(timber,0x47607b,dx+side*(span*.5-.052),1.286,.292,.094,2.437,.068)
     box(metal,0xb17f41,dx+side*(span*.5-.095),1.802,.316,.012,1.285,.015)
     box(metal,0xb17f41,dx+side*(span*.5-.154),.644,.341,.018,.583,.017)
     box(metal,0xb17f41,dx,.644+side*.291,.341,span-.293,.016,.017)
    }
    box(metal,0x835625,dx+(j?-.36:.36)*span,1.15,.342,.092,.384,.026)
   }
   for(let i=0;i<3;i++)box(paint,color,dx,1.176+i*.618,.273,span,.046,.046)
   box(paint,color,dx,1.79,.274,.045,1.25,.048)
   box(timber,oak,dx,.627,.273,span-.18,.796,.076)
   box(timber,color,dx,.627,.298,span-.28,.696,.073)
   box(metal,gold,dx+(j?-.36:.36)*span,1.149,.344,.042,.296,.068)
  }
  box(marl,0xe5d8c4,x,.07,.19,w+.26,.14,.66)
  if(lab){
   // A leaded fanlight fills the semicircle beneath the sandstone arch.
   for(let j=0;j<29;j++){
    const q=(j-14)/14.5,h=.672*Math.sqrt(1-q*q)
    box(timber,0x243d54,x+q*1.051,2.632+h*.5,.088,.073,h,.178)
    sheet(glass,0xa06b40,x+q*1.051,2.632+h*.5,.181,.073,h,[(q+1)*.5,0,1/29,h/.672])
   }
   for(let j=0;j<13;j++){
    const a=(j+.5)*PI/13
    box(marl,0xe2d8c6,x+cos(a)*1.135,2.65+sin(a)*.74,.135,.31,.24,.275,a)
    if(j%2===0)beam(metal,0xcb9d58,x,2.646,x+cos(a)*1.025,2.646+sin(a)*.66,.212,.029,.032)
   }
   box(timber,0x254960,x,2.604,.217,w+.217,.106,.132)
   box(metal,0xb78444,x,2.645,.29,w+.176,.025,.027)
   for(let j=0;j<5;j++)box(metal,gold,x,2.66,.256+.002*j,.124,.124,.036,PI*j/10)
  }
 }
 function sign(name,x,y,w){
  const h=w/4
  box(timber,oak,x,y,.117,w+.119,h+.105,.185)
  sheet(signs,0xffffff,x,y,.214,w,h,[name%2*.5,(5-Math.floor(name/2))/6,.5,1/6])
 }
 function canopy(x,y,w,cloth){
  const n=Math.max(9,Math.floor(w/.26)|1)
  for(let j=0;j<n;j++){
   const col=j%2?ivory:cloth,u=x-w*.5+(j+.5)*w/n
   box(paint,col,u,y,.753,w/n+.001,.038,1.45,0,.34)
   box(paint,col,u,y-.32,1.424,w/n,.18,.037)
   box(paint,col,u,y-.425,1.424,w/n*.74,.056,.037)
  }
  for(const end of [-1,1])box(metal,iron,x+end*(w/2-.086),y-.33,.727,.043,.043,1.38,0,-.101)
 }
 function shop(w,id,cloth,awning){
  const lab=id===7
  const door=lab?0:w*.5-1.26
  doorway(door,lab?1.95:1.23,lab?0x254960:cloth,lab)
  if(lab){
   sign(7,0,4.04,3.88)
   for(const side of [-1,1]){
    casement(side*w*.308,1.83,2.03,2.34,0x554337,false,false,0xde9951,side<0?3:4)
    lantern(side*1.592,2.44)
    box(marl,0xf8e1bf,side*(w*.5-.18),2.35,.073,.32,4.7,.241)
   }
   return
  }
  const span=w-3.07,shopX=-1.09
  casement(shopX,1.608,span,1.81,pick([ivory,cloth]),false,false,windowLight(),[1,2,4,5,11].includes(id)?2:1)
  box(timber,cloth,shopX,.37,.116,span+.26,.62,.191)
  for(const side of [-1,1])box(paint,cloth,shopX+span*.245*side,1.61,.152,.052,1.876,.062)
  sign(id,awning?0:shopX,awning?3.383:3.125,Math.min(3.36,span+.067))
  if(awning)canopy(shopX,2.717,span+.41,cloth)
  lantern(door-.992,2.335)
 }
 function upper(w,y,height,style,color,detail){
  const n=w<6.8&&style===0?2:w<7.95||style===3?3:4
  const gap=(w-.36)/n
  const trim=style===1?0xd2bea4:pick([0xbfb5a1,0x9d9483,0x66594b])
  const blinds=style!==1&&rand()<.58
  const flower=detail?rand()<.72:rand()<.23
  if(style===1){
   for(let j=0;j<=n;j++){
    const x=(j-n/2)*gap
    box(timber,oak,x,y+height/2,.027,.147,height,.163)
    if(j<n){
     beam(timber,oak,x,y+.12,x+gap,y+.677,.038,.104,.132)
     beam(timber,oak,x+gap,y+.12,x,y+.677,.04,.104,.132)
    }
   }
   box(timber,oak,0,y+.68,.029,w,.14,.15)
   box(timber,oak,0,y+height-.46,.029,w,.105,.15)
  }
  for(let j=0;j<n;j++){
   const x=(j-(n-1)/2)*gap
   casement(x,y+.525*height,Math.min(gap*.524,1.238),height*.524,trim,blinds&&color,flower)
   if(style===0||style===3){
    box(marl,0xefdabc,x,y+height*.525+height*.26+.145,.072,1.436,.182,.189)
    box(marl,0xd2cfba,x,y+height*.525+height*.26+.261,.111,1.537,.06,.25)
   }
  }
 }
 function roofline(w,h,d,rise,style,material,color){
  const half=w*.5,slope=atan2(rise,half)
  const finish=style===1?timber:marl,trim=style===1?oak:0xd4cab7
  const tile=pick([0x68737f,0x6e727a,0xa2a4aa,0xa7755b,0x9c8b83])
  // Ridge runs into the block. Both ends are closed for backward views.
  const stepped=style===2
  const overhang=stepped?-.006:.24
  const length=hypot(half,rise)+overhang*2
  for(const side of [-1,1]){
   box(roof,tile,side*half*.5,h+rise*.5,-d*.5,length,.171,d+overhang*2,-side*slope)
   if(!stepped)beam(finish,trim,0,h+rise,side*(half+.233),h-.233*rise/half,.214,.186,.194)
  }
  const stepCount=6
  if(stepped){
   for(let j=0;j<stepCount;j++){
    const thickness=rise/stepCount,span=w*(1-j/stepCount)
    box(material,color,0,h+(j+.5)*thickness,-d/2,span,thickness,d)
    for(const side of [-1,1]){
     const edge=w/(2*stepCount)
     box(marl,0xffedca,side*(span-edge)*.5,h+(j+1)*thickness,0,edge+.071,.116,.287)
    }
   }
  }else{
   triangle(material,color,h,0,w,rise)
   triangle(material,color,h,-d,w,rise,true)
   box(roof,tile,0,h+rise+.058,-d/2,.264,.27,d+.68)
   if(style===1){
    box(timber,oak,0,h+rise*.74,.064,.132,rise*.477,.11)
    box(timber,oak,0,h+rise*.536,.04,w*.467,.139,.111)
    for(const side of [-1,1])box(timber,oak,side*w*.19,h+rise*.294,.087,.121,rise*.59,.15)
   }
  }
  casement(0,h+rise*.31,.887,1.164,ivory,false)
  const flueX=w*.196,flueZ=-d*(.32+rand()*.49)
  box(brick,0xf2dbc9,flueX,h+rise*.878,flueZ,.733,rise*.69,.661)
  box(marl,ivory,flueX,h+rise*1.22,flueZ,.83,.146,.783)
  for(const s of [-1,1])box(brick,0xa28065,flueX+s*.174,h+rise*1.22+.245,flueZ,.241,.364,.265)
 }
 // Styles: dressed lime, oak framing, Dutch stepped brick and Rhenish brick.
 function house(x,z,yaw,w,d,floors,style,id,sideWall=0){
  origin(x,z,yaw)
  const lab=id===7
  const height=2.88+rand()*.419,ground=lab?4.765:3.83
  const h=ground+height*floors
  const material=style>=2?brick:lime
  const color=style>=2?pick([0xf1c9b7,0xffe2cd,0xd9cecc]):pick(plaster)
  const cloth=lab?0x1e4567:pick(shutters)
  const trim=style===1?timber:marl
  const molding=style===1?oak:0xefdbbc
  box(material,color,0,h/2,-d/2,w,h,d)
  box(marl,0x9e9887,0,.268,-d/2,w+.091,.533,d+.105)
  for(let j=0;j<=floors;j++){
   const y=ground+j*height
   box(trim,molding,0,y,-d/2,w+.156,.193,d+.298)
   if(j===floors||!style)box(trim,molding,0,y-.156,-d/2,w+.062,.117,d+.211)
  }
  function face(width,shopId){
   for(const s of [-1,1]){
    const edge=s*(width*.5-.132)
    if(style===1)box(timber,oak,edge,h/2,.034,.204,h,.226)
    else for(let j=0;j<h/.393;j++){
     box(marl,0xded7c6,edge,j*.392+.197,.026,j%2?.242:.386,.373,.11)
    }
   }
   const spout=width*.5-.274
   box(metal,iron,spout,h/2,.197,.083,h,.091)
   for(let j=0;j<h/2;j++)box(metal,iron,spout,.5+2*j,.2,.116,.078,.126)
   if(shopId>=0)shop(width,shopId,cloth,[0,2,4,6,8,11].includes(shopId))
   else upper(width,.24,3.194,style,cloth,false)
   for(let j=0;j<floors;j++)upper(width,ground+j*height,height,style,cloth,shopId>=0&&j===0)
  }
  face(w,id)
  if(style===1||style===2)roofline(w,h,d,w*(.456+rand()*.19),style,material,color)
  else{
   // Slate ridges along the street, with zinc gutters and recessed dormers.
   const rise=3.54+rand()*.53,pitch=atan2(rise,d/2)
   for(const side of [-1,1]){
    box(roof,0x778292,0,h+rise/2,-d/2+side*d/4,w+.035,.21,hypot(d/2,rise)+.42,0,side*pitch)
    origin(x+side*w/2*cos(yaw)-d/2*sin(yaw),z-side*w/2*sin(yaw)-d/2*cos(yaw),yaw+side*PI/2)
    triangle(material,color,h,0,d,rise)
    origin(x,z,yaw)
   }
   box(metal,0x565450,0,h-.09,.24,w,.16,.19)
   box(roof,0xa6a49e,0,h+rise,-d/2,w,.18,.28)
   for(const side of [-1,1]){
    const u=side*w*.213
    box(roof,0x8a929a,u,h+1.25,-1.36,1.17,1.59,1.46)
    box(marl,0xfaf3e2,u,h+1.25,-.603,.95,1.29,.14)
    sheet(glass,0x242427,u,h+1.25,-.514,.79,1.13,[0,0,1,1])
    box(paint,ivory,u,h+1.25,-.49,.051,1.17,.05)
    box(roof,0x7a7875,u,h+2.06,-1.51,1.31,.15,2.13,0,.12)
   }
   box(brick,0xd8c0ae,w*.32,h+rise,-4,.7,1.92,.82)
   box(marl,0xaea698,w*.32,h+rise+.97,-4,.82,.14,.93)
  }
  if(sideWall){
   origin(x+sideWall*cos(yaw)*w/2-sin(yaw)*d/2,z-sideWall*sin(yaw)*w/2-cos(yaw)*d/2,yaw+sideWall*PI/2)
   face(d,id<0?(sideWall>0?1:5):-1)
  }
 }
 // West side. A glazed museum, three copper-edged gables and the
 // arcaded masonry of the cathedral precinct break up the shop fronts.
 const windowBand=(x,y,w,h)=>{
  sheet(glass,0x1d434a,x,y,.12,w,h,[0,0,1,1])
  for(const sign of [-1,1]){
   box(metal,0x3a4748,x+sign*w/2,y,.19,.085,h,.14)
   box(metal,0x344547,x,y+sign*h/2,.19,w,.084,.16)
  }
 }
 origin(16.28,-24,-PI/2)
 box(lime,0xd8d7ca,0,4.77,-4,16,9.54,8)
 box(metal,0x64807c,0,9.58,-4,16.12,.25,8.14)
 for(let i=0;i<8;i++){
  const u=(i-3.5)*2
  windowBand(u,1.79,1.99,3.54)
  for(let j=0;j<2;j++)windowBand(u,5.19+j*2.72,1.64,2.21)
  box(metal,0x394541,u,2.91,.25,2,.065,.09)
 }
 const museum=new T.MeshStandardMaterial({vertexColors:true,map:canvasMap(1024,112,c=>{
  c.fillStyle='#253331';c.fillRect(0,0,1024,112)
  c.fillStyle='#ece9d5';c.font='bold 67px Arial';c.fillText('CENTRE CHARLEMAGNE',46,79)
 })})
 sheet(museum,0xffffff,0,3.43,.36,6.92,.757,[0,0,1,1])
 origin(16.25,-62,-PI/2)
 box(lime,0xf3f6f3,0,6,-4,12,12,8)
 for(let i=-1;i<=1;i++){
  const cx=i*4
  for(let j=0;j<4;j++){
   windowBand(cx,1.54+3*j,3.59,2.69)
   box(metal,0x384a4a,cx,2.1+3*j,.21,3.58,.067,.12)
  }
  origin(16.25,-62+cx,-PI/2)
  triangle(paint,0x40566a,12,.07,3.8,1.7)
  for(const s of [-1,1]){
   box(lime,0xffffff,s*1.92,6,.11,.145,12,.34)
   box(metal,0x82ac9f,s,12.84,-3.94,2.75,.18,8.57,-s*.7)
  }
  origin(16.25,-62,-PI/2)
 }
 origin(16.33,-80,-PI/2)
 box(marl,0xe5d6bd,0,3.44,-4,24,6.88,8)
 box(roof,0x737e8b,0,8.54,-2,24,.21,5.63,0,.72)
 box(roof,0x737e8b,0,8.54,-6,24,.21,5.63,0,-.72)
 for(let j=0;j<10;j++){
  const u=(j-4.5)*2.4
  box(marl,0xe3d5be,u-1.16,3.15,.07,.31,6.31,.29)
  for(const y of [1.05,4.05]){
   windowBand(u,y+.61,.96,1.23)
   for(let k=0;k<=12;k++){
    const a=k*PI/12
    box(marl,0xf6efdd,u+.62*cos(a),y+1.2+.62*sin(a),.21,.19,.27,.22,a-PI/2)
    if(k>0&&k<12)box(paint,0x272623,u+.45*cos(a),y+1.2+.25*sin(a),.11,.145,.52*sin(a),.065)
   }
  }
 }
 // Continuous street fronts enclose the east and west sides of the square.
 for(const side of [-1,1]){
  const west=side>0,yaw=-side*PI/2
  // Recessed returns close the gap between the side streets and town hall.
  house(side*19.46,-10,yaw,12,7.9,2,west?0:3,-1)
  house(side*17.98,-16,PI,3.88,6.2,2,west?0:3,-1)
  const fronts=west?
   [[3,3,-1],[2,0,2],[2,3,7],[2,1,6],[3,0,8],[2,2,-1],[2,0,9],[3,3,-1],[2,1,-1],[2,0,-1]]:
   [[2,0,-1],[3,3,-1],[2,0,0],[3,3,3],[2,0,4],[2,3,1],[3,0,10],[2,3,11],[2,0,-1],[3,3,-1]]
  fronts.forEach(([stories,style,shop],i)=>{
   if(west&&(i<2||i>=6))return
   house((shop===7?16:16.12+rand()*.19)*side,-20-i*8,yaw,8,8.25,stories,style,shop)
  })
  for(let j=0;j<7;j++){
   const h=10+rand()*8
   origin((28+rand()*4)*side,-14-j*11,0)
   box(brick,0xe0cec0,0,h/2,-4,8.47,h,8)
   for(const s of [-1,1])box(roof,0x8c8981,s*2.105,h+1.84,-4,5.97,.205,8.5,-s*.72)
   box(brick,0xdbc7a1,0,h+1.32,-4,3.63,2.64,8)
  }
 }
 for(let j=0;j<7;j++)house(-24+j*8,-110.5,0,8,7.62,2+j%2,j%4,-1)
 // Trailing ivy breaks the hard verticals of the house corners.
 // Leaves have a crease down their midrib to catch backlight.
 function ivy(x,z,yaw,spread,length){
  origin(x,z,yaw)
  for(let i=0;i<24;i++){
   const t=i/24-.5,l=length*(1-1.64*Math.abs(t))*(.46+.54*plants())
   const depth=.088+plants()*.13
   for(let j=0;j<l;j+=.066){
    const u=t*spread+.132*sin(j*2.04+t*13)+.08*sin(j*6)
    const k=(.072+plants()*.068)*(1-.56*j/l)
    const col=pick([0x36562b,0x476428,0x657527,0x314729,0x4e662e])
    const a=plants()*2.856-1.428
    leaf(foliage,col,u,4.234-j,depth,k,k*1.13,a,plants()*.91-.37)
   }
  }
 }
 ivy(-16.03,-46.87,PI/2,1.021,4.07)
 ivy(16.02,-42.41,-PI/2,.946,2.54)
 ivy(15.94,-39.26,-PI/2,.957,3.24)
 ivy(-16.02,-62.47,PI/2,.836,3.17)
 const emblems=new T.MeshStandardMaterial({map:guildSigns(),vertexColors:true,alphaTest:.45,roughness:.52})
 function guild(x,z,yaw,id){
  origin(x,z,yaw)
  const high=4.03
  box(metal,iron,0,high-.225,.158,.12,1.04,.118)
  box(metal,iron,0,high,.921,.066,.071,1.69)
  box(metal,iron,0,high-.226,.526,.046,.046,.873,0,-.658)
  box(metal,gold,0,high,1.766,.106,.106,.106,0,.74)
  for(const s of [-1,1]){
   box(metal,iron,0,high-.188,1.262+s*.19,.026,.376,.026)
   origin(x+sin(yaw)*1.262+s*cos(yaw)*.023,z+cos(yaw)*1.262-s*sin(yaw)*.023,yaw+s*PI/2)
   sheet(emblems,0xfff8e8,0,high-.675,0,1.049,1.049,[id/4,0,.25,1])
   origin(x,z,yaw)
  }
 }
 guild(-16.05,-33.25,PI/2,0)
 guild(-16.05,-71.22,PI/2,1)
 guild(16.06,-45.54,-PI/2,2)
 guild(16,-32.35,-PI/2,3)
 finish()
}
