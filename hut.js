import {furnishStudy} from './study.js?v=31'
import * as T from './three.module.js'
import {mergeGeometries} from './BufferGeometryUtils.js'

// The cabin is assembled in local metres, facing +Z. Batch the static
// timbers, slate courses and masonry by finish for the two camera passes.
export function buildHut({scene,site,atlas,branch,wood,woodN,rock,rockN,stone,stoneN,obstacles}){
 const root=new T.Group()
 root.position.set(site.x,site.y,site.z)
 root.rotation.y=site.yaw
 scene.add(root)
 root.updateMatrixWorld()
 const point=(x,y,z)=>root.localToWorld(new T.Vector3(x,y,z))
 let seed=943
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const shell=new Map(),entry=new Map(),rear=new Map(),room=new Map()
 let batches=shell
 const hinge=new T.Group()
 hinge.position.set(-.56,0,2.59)
 root.add(hinge)
 const backDoor=new T.Group()
 backDoor.position.set(2.36,0,-2.49)
 root.add(backDoor)
 const interior=new T.Group()
 root.add(interior)
 const material=(map,normalMap)=>new T.MeshStandardMaterial({map,normalMap,roughness:.92,vertexColors:true})
 const pine=material(wood,woodN),slate=material(rock,rockN),rubble=material(stone,stoneN)
 const plain=new T.MeshLambertMaterial({vertexColors:true})
 const glass=new T.MeshBasicMaterial({vertexColors:true})
 const pane=new T.MeshBasicMaterial({vertexColors:true})
 // Muted sky and moving forest reflections over warm, uneven window light.
 pane.onBeforeCompile=shader=>{
  shader.uniforms.fir={value:branch}
  shader.vertexShader='varying vec3 local,eyeRay;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   local=position;
   eyeRay=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
  `)
  shader.fragmentShader='uniform sampler2D fir;varying vec3 local,eyeRay;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 uv=local.xy+normalize(eyeRay).xy*.58;
   vec4 firs=texture2D(fir,uv*vec2(.95,.68));
   float light=exp(-4.*pow(abs(local.y-1.68),2.))*exp(-6.*pow(abs(abs(local.x)-1.6),2.));
   float curtains=.73+.21*sin(uv.x*33.)+.06*sin(uv.x*79.);
   outgoingLight=outgoingLight*(.13+light*curtains*.73)+mix(vec3(.056,.085,.114),firs.rgb*.49,firs.a);
   #include <opaque_fragment>
  `)
 }
 // Warm bounce from each porch lantern, confined to the cabin materials.
 for(const m of [pine,rubble,plain]){
  m.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 timber;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    timber=position;
   `)
   shader.fragmentShader='varying vec3 timber;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 offset=vec3(abs(timber.x),timber.yz)-vec3(.965,2.145,3.638);
    float light=1./(.11+dot(offset,offset));
    float bounce=.24+.7*smoothstep(2.3,3.64,timber.z);
    float inside=1.-smoothstep(2.08,2.32,abs(timber.z));
    vec3 bulb=timber-vec3(.814,1.78,-.752);
    vec3 sky=timber-vec3(0.,2.,-1.79);
    vec3 glow=vec3(1.72,.76,.28)/(.2+dot(bulb,bulb))+vec3(.54,.65,.77)/(.41+dot(sky,sky));
    outgoingLight+=diffuseColor.rgb*(inside*glow);
    outgoingLight+=diffuseColor.rgb*(vec3(.87,.81,.75)*bounce+vec3(1.09,.472,.112)*light);
    // Contact shadows under the journals, cups, lamp and page edges.
    if(abs(timber.y-1.1675)<.001 && abs(timber.z+.66)<.51){
     vec2 page=max(abs(timber.xz-vec2(0.,-.54))-vec2(.282,.19),vec2(0.));
     vec2 books=max(abs(timber.xz-vec2(-.81,-.49))-vec2(.203,.136),vec2(0.));
     float shadow=min(length(page),length(books));
     shadow=min(shadow,length(timber.xz-vec2(.814,-.752))-.157);
     shadow=min(shadow,length(timber.xz-vec2(-.89,-.966))-.11);
     shadow=min(shadow,length(timber.xz-vec2(-.61,-.966))-.077);
     outgoingLight*=1.-.83*exp(-max(shadow,0.)*24.);
    }
    #include <opaque_fragment>
   `)
  }
 }
 const brown=0xbc895a,beam=0x97613a,cedar=0xe4b278,iron=0x372c22
 const rotation=new T.Euler(),transform=new T.Matrix4()
 const color=new T.Color()
 function add(g,m,tint,x,y,z,rx=0,ry=0,rz=0){
  if(g.index)g=g.toNonIndexed()
  const p=g.attributes.position
  const colors=new Float32Array(p.count*3)
  if(typeof tint==='number')color.setHex(tint)
  else color.copy(tint)
  for(let i=0;i<p.count;i++)color.toArray(colors,3*i)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.applyMatrix4(transform.makeRotationFromEuler(rotation.set(rx,ry,rz,'YXZ')).setPosition(x,y,z))
  if(!batches.has(m))batches.set(m,[])
  batches.get(m).push(g)
 }
 function box(m,tint,x,y,z,w,h,d,rz=0,ry=0,irregular=false){
  const g=new T.BoxGeometry(w,h,d,irregular?3:1,irregular?2:1,irregular?2:1)
  const {position:p,normal:n,uv}=g.attributes
  const u=rand(),v=rand(),scale=m===pine?.56:1.04
  for(let i=0;i<p.count;i++){
   const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
   const across=Math.abs(n.getX(i))>.5?c:a,along=Math.abs(n.getY(i))>.5?c:b
   const vert=h>Math.max(w,d)&&m===pine
   uv.setXY(i,u+(vert?along:across)*scale,v+(vert?across:along)*scale)
   if(irregular){
    // Clip the eight corners and chip the exposed edges.
    const edge=+(Math.abs(a)>.48*w)+ +(Math.abs(b)>.48*h)+ +(Math.abs(c)>.48*d)
    const r=edge>1?Math.min(w,h,d)*(.045+.06*(edge-2)+.029*Math.sin(57*a+41*b+23*c+x*9)):0
    p.setXYZ(i,a-r*Math.sign(a),b-r*Math.sign(b),c-r*Math.sign(c))
   }
  }
  if(irregular)g.computeVertexNormals()
  add(g,m,tint,x,y,z,0,ry,rz)
 }
 function ball(m,tint,x,y,z,a,b=a,c=a){
  add(new T.IcosahedronGeometry(1,1).scale(a,b,c),m,tint,x,y,z)
 }
 const tint=(hex,low=.73,span=.5)=>new T.Color(hex).multiplyScalar(low+rand()*span)
 // Alternating stone and deodar courses, corner joints and raised sill.
 box(rubble,0x59534c,0,.015,0,5.62,.54,4.88)
 for(const side of [-1,1]){
  box(pine,0x503422,side*2.673,1.53,0,.12,2.62,4.58)
  box(pine,0x503422,side*1.65,1.53,2.214,2.18,2.62,.14)
 }
 // Rear wall has two openings, the study window and a separate doorway.
 box(pine,0x503422,-1.78,1.53,-2.22,1.87,2.62,.14)
 for(const x of [1.04,2.55])box(pine,0x503422,x,1.53,-2.22,.38,2.62,.14)
 box(pine,brown,1.8,2.56,-2.22,1.24,.45,.55)
 box(pine,0x503422,0,.67,-2.22,1.7,.89,.14)
 box(pine,0x503422,0,2.74,-2.22,1.7,.24,.14)
 box(pine,beam,0,2.59,2.33,1.3,.51,.44)
 for(const s of [-1,1])box(pine,brown,s*.579,1.38,2.33,.063,2.13,.51)
 for(let j=0;j<12;j++){
  const y=.24+j*.216
  for(const side of [-1,1]){
   if(j%4===0){
    if(side===1&&j>0){
     for(const s of [-1,1])box(pine,tint(cedar),s*1.79,y,2.35,2.39,.215,.23)
    }else if(side<0&&j>=4){
     box(pine,tint(cedar),-1.92,y,-2.35,2.15,.215,.23)
     box(pine,tint(cedar),1.04,y,-2.35,.38,.215,.23)
     box(pine,tint(cedar),2.68,y,-2.35,.64,.215,.23)
    }else box(pine,tint(cedar),0,y,side*2.35,5.99,.215,.23)
    box(pine,tint(brown),side*2.79,y,0,.24,.22,5.17)
   }else{
    for(const front of [true,false]){
     const backGap=front&&side<0&&j<=10
     if(backGap)box(rubble,tint(0xd4caba),2.56,y,-2.32,.387,.21,.2,0,0,true)
     const right=backGap?1.24:front?2.76:2.34
     for(let a=-right;a<right-.01;){
      const doorway=front&&side===1&&y<2.43
      if(doorway&&a>=-.581&&a<.58){a=.58;continue}
      const windowGap=front&&side<0&&j>=4
      if(windowGap&&a>=-.851&&a<.85){a=.85;continue}
      const limit=windowGap&&a<-.85?-.85:doorway&&a<-.58?-.58:right
      let width=Math.min(.32+rand()*.51,limit-a)
      if(limit-a-width<.23)width=limit-a
      const k=a+width/2,thick=.19+rand()*.042
      box(rubble,tint(0xd4caba,1.23,1.23),front?k:side*2.742,y,front?side*2.322:k,
          front?width-.008:thick,.202+rand()*.012,front?thick:width-.008,(rand()-.5)*.018,0,true)
      a+=width
     }
    }
   }
  }
 }
 // Planked gable, braces and deep overhanging shingle roof.
 const pitch=.61,angle=Math.atan(pitch),ridge=4.73
 for(let j=0;j<13;j++)for(const side of [-1,1]){
  const x=(j+.5)*.218
  const h=ridge-x*pitch-2.51
  for(const z of [-2.32,2.32])box(pine,tint(cedar),side*x,2.52+h/2,z,.216,h,.13)
 }
 for(const side of [-1,1]){
  box(pine,tint(brown),side*1.1,3.3,2.43,1.77,.135,.17,side*angle)
  box(pine,tint(beam),side*2.67,1.52,2.43,.19,2.64,.19)
  box(pine,beam,side*1.69,ridge-1.031, .29,4.12,.16,6.75,-side*angle)
  for(let course=0;course<15;course++){
   const d=3.42-course*.233
   for(let i=0;i<19;i++){
    const z=-2.94+i*.361+((course%2)*.13)
    const x=d+.024*(rand()-.5)
    box(slate,tint(0x89909a,1.31,1.9),side*x,ridge+.114+course*.004-x*pitch,z,
        .419,.052+rand()*.024,.363,-side*angle+(rand()-.5)*.033)
   }
  }
  for(const z of [-3.10,3.76]){
   box(pine,cedar,side*1.736,3.61,z,4.12,.216,.17,-side*angle)
   box(pine,brown,side*1.736,3.498,z,4.12,.095,.19,-side*angle)
   for(let j=1;j<23;j++){
    const x=.152*j
    box(pine,tint(cedar),side*x,4.49-pitch*x,z,.104,.105,.147,Math.PI/4-side*angle)
   }
  }
  for(let i=0;i<11;i++)box(pine,beam,side*3.15,2.61,-2.9+.625*i,.78,.16,.13,-side*angle)
 }
 for(let i=0;i<18;i++)box(slate,tint(0x9a9ca3,1.4,1.1),0,4.936,-2.94+i*.392,.33,.14,.415)
 box(pine,brown,0,2.74,2.47,5.91,.24,.18)
 box(pine,brown,0,3.69,2.456,.15,1.84,.16)
 // Porch planks, stair treads, balustrades and turned capitals.
 for(let i=0;i<9;i++)box(pine,tint(cedar),0,.316,2.43+i*.156,5.88,.14,.151)
 box(pine,brown,0,.16,3.65,5.86,.24,.18)
 for(let i=0;i<2;i++)box(rubble,tint(0xd9c8ae,1.3,.73),0,.19-.127*i,3.92+.361*i,1.97+i*.32,.156,.414,0,0,true)
 for(const side of [-1,1]){
  for(const u of [1.02,2.72]){
   box(pine,brown,side*u,1.59,3.47,.158,2.45,.158)
   for(const [y,r,h] of [[.48,.275,.17],[.63,.19,.15],[.75,.23,.065],[2.43,.23,.07],[2.58,.275,.19],[2.704,.35,.09]]){
    box(pine,cedar,side*u,y,3.47,r,h,r)
   }
   const direction=u===1.02?side:-side
   box(pine,brown,side*u+direction*.255,2.423,3.47,.816,.107,.114,direction*.82)
  }
  box(pine,cedar,side*1.86,1.054,3.47,1.7,.094,.15)
  for(let j=0;j<9;j++){
   const x=side*(1.179+j*.169)
   box(pine,beam,x,.71,3.47,.064,.675,.077)
   box(pine,cedar,x,.75,3.47,.106,.106,.088,.785)
  }
 }
 box(pine,brown,0,2.78,3.47,5.91,.226,.247)
 // Windows are recessed behind a dark reveal and divided into panes.
 function windowAt(x,y,w,h,z,rows){
  box(pine,0x36251e,x,y,z,w+.26,h+.22,.173)
  for(let j=0;j<rows;j++)for(let i=0;i<3;i++){
   box(pane,tint(0xffa645,.47+.16*j,.35),x+(i-1)*w/3,y+((j+.5)/rows-.5)*h,z+.097,w/3-.031,h/rows-.039,.028)
  }
  for(const sign of [-1,1]){
   box(pine,cedar,x+sign*(w+.081)/2,y,z+.102,.09,h+.14,.115)
   box(pine,cedar,x,y+sign*(h+.095)/2,z+.111,w+.32,.102,.212)
  }
 }
 windowAt(0,3.49,.72,.62,2.54,2)
 for(const s of [-1,1])windowAt(s*1.72,1.646,1.09,1.08,2.507,3)
 for(const x of [-.61,.61])box(pine,cedar,x,1.42,2.605,.144,2.07,.153)
 box(pine,cedar,0,2.397,2.61,1.45,.15,.17)
 batches=entry
 box(plain,0x201714,0,1.36,2.565,1.12,1.99,.049)
 for(let j=0;j<8;j++)box(pine,tint(0x569a92),-.492+j*.14,1.36,2.59,.136,1.953,.055)
 for(const y of [.599,1.405,2.126])box(pine,0x295654,0,y,2.636,1.12,.1,.072)
 for(const y of [.62,2.12])box(plain,iron,-.405,y,2.69,.36,.056,.036)
 for(const x of [-.51,.51])box(pine,0x325957,x,1.35,2.641,.092,1.82,.054)
 for(const x of [-.15,.15])for(const y of [-.15,.15]){
  box(pine,0xddac62,x,1.78+y,2.645,.449,.048,.045,x*y>0?-.785:.785)
 }
 box(plain,iron,.403,1.315,2.695,.109,.256,.042)
 ball(plain,0xe1ae56,.403,1.315,2.725,.056)
 for(const x of [-.54,.54])for(const y of [.61,1.41,2.114])ball(plain,0xd09f56,x,y,2.691,.026)
 batches=shell
 // Lanterns under the eaves and two boxes of flowering geraniums.
 for(const side of [-1,1]){
  const x=side*.965
  box(plain,iron,x,2.445,3.634,.017,.536,.018)
  box(glass,0xffdd84,x,2.145,3.638,.127,.186,.128)
  for(const y of [2.03,2.254])box(plain,iron,x,y,3.638,.174,.04,.174)
  for(const dx of [-.07,.07])box(plain,iron,x+dx,2.144,3.71,.012,.22,.012)
  box(pine,0x92502a,side*1.84,1.198,3.55,1.13,.218,.302)
  for(let i=0;i<120;i++){
   const a=side*1.84+rand()*1.08-.54,b=1.255+rand()*.136,c=3.54+rand()*.22
   const roll=(rand()-.5)*3.1
   add(new T.IcosahedronGeometry(1,0).scale(.026,.092,.018),plain,
     tint(0x376528,.46,1.07),a,b,c,.94*rand(),rand()*3,roll)
   if(i%5===0){
    const h=b+.062+rand()*.116
    const hue=i%4?0xb72113:0xffb247
    for(let j=0;j<9;j++){
     ball(plain,tint(hue),a+.036*Math.cos(j*2.4),h+.045*rand(),c+.036*Math.sin(j*2.4),.019,.024,.021)
    }
   }
  }
 }
 // Slate chimney and a rick of split logs beside the porch.
 for(let j=0;j<10;j++)box(rubble,tint(0xb1aba2,1.36,1.1),1.8,3.51+j*.19,-.78,.59,.188,.62,0,0,true)
 box(slate,0xaaa8a3,1.8,5.35,-.78,.779,.103,.785)
 for(let j=0;j<6;j++)for(let i=0;i<7-j;i++){
  const x=-2.98+(i+j*.5)*.167,y=.086+j*.151,z=4.05+rand()*.08
  add(new T.CylinderGeometry(.08,.083,.51,10),pine,tint(beam),x,y,z-.26,Math.PI/2)
  add(new T.CircleGeometry(.067,10),plain,tint(0xb48a56),x,y,z)
 }
 for(const x of [1.19,2.41])box(pine,brown,x,1.38,-2.25,.116,2.11,.6)
 box(pine,cedar,1.8,2.4,-2.25,1.41,.13,.63)
 box(pine,brown,1.8,.324,-2.34,1.22,.114,.7)
 for(let i=0;i<3;i++)box(rubble,0xa69d8f,1.8,.14-i*.052,-2.82-i*.31,1.56,.43-i*.11,.35,0,0,true)
 batches=rear
 for(let i=0;i<8;i++)box(pine,tint(0x775339),1.31+.14*i,1.369,-2.49,.139,2,.082)
 for(const x of [1.31,2.29])box(pine,0x855236,x,1.369,-2.429,.14,2,.061)
 for(const y of [.47,1.26,2.27])box(pine,0x76482e,1.8,y,-2.426,.875,.159,.064)
 for(const y of [.63,2.06])box(plain,iron,2.21,y,-2.39,.29,.04,.04)
 box(plain,iron,1.385,1.27,-2.379,.087,.26,.024)
 // Dark brass lever and mortise plate on both sides of the moving leaf.
 const handle=new T.MeshStandardMaterial({metalness:.46,roughness:.29,vertexColors:true})
 for(const s of [-1,1]){
  const z=-2.49+.183*s
  box(handle,0x5a3b22,1.385,1.27,-2.49+.125*s,.083,.226,.032)
  add(new T.CylinderGeometry(.027,.027,.096,24),handle,0xb2894b,1.385,1.31,z,Math.PI/2)
  add(new T.CylinderGeometry(.018,.015,.157,24),handle,0xd1a75d,1.456,1.31,z+.041*s,0,0,Math.PI/2)
  ball(handle,0x846132,1.534,1.31,z+.041*s,.021)
 }
 batches=room
 furnishStudy({box,add,ball,pine,plain,atlas,tint,rand})
 for(const [parent,partsByMaterial] of [[root,shell],[hinge,entry],[backDoor,rear],[interior,room]])for(const [mat,parts] of partsByMaterial){
  const mesh=new T.Mesh(mergeGeometries(parts),mat)
  mesh.castShadow=mesh.receiveShadow=mat!==glass&&mat!==pane
  if(parent===hinge)mesh.geometry.translate(.56,0,-2.59)
  if(parent===backDoor){mesh.geometry.translate(-2.36,0,2.49);mesh.castShadow=false}
  parent.add(mesh)
 }
 for(const z of [-2.52,3.72])for(let i=-5;i<=5;i++){
  const p=point(.57*i,0,z)
  obstacles.push([p.x,p.z,.5])
 }
 for(const x of [-2.91,2.91])for(let i=0;i<11;i++){
  const p=point(x,0,-2.45+i*.58)
  obstacles.push([p.x,p.z,.49])
 }
 function open(fraction,rearFraction=0,inside=false){
  hinge.rotation.y=1.62*fraction
  backDoor.rotation.y=-1.86*rearFraction
  interior.visible=inside||fraction>0||rearFraction>0
 }
 open(0)
 return {point,open}
}
