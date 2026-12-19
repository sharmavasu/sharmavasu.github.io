import * as T from './three.module.js'

// Everything here sits inside the same four walls as the porch. Dimensions
// use the cabin's local space, with the finished floor at y=.38.
export function furnishStudy({box,add,ball,pine,plain,atlas,tint,rand}){
 const oak=0xb58052,walnut=0x7c492d,brass=0xc49549,linen=0xe2c490
 const covers=[0x2f554e,0x7b2c20,0x395061,0x994d26,0x5a2825,0x94733f]
 const disk=(mat,c,x,y,z,r,h,top=r)=>add(new T.CylinderGeometry(top,r,h,28),mat,c,x,y,z)
 // Pixel rectangles on the study atlas. Keep a gutter at the edges so
 // the book illustrations and grain stay separate under minification.
 const printed=new T.MeshStandardMaterial({map:atlas,roughness:.81,vertexColors:true})
 printed.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 item;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nitem=position;')
  shader.fragmentShader='varying vec3 item;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 l=item-vec3(.775,1.775,-.76);
   vec3 reflected=vec3(.17,.145,.114)+vec3(.64,.325,.105)/(.19+dot(l,l));
   vec3 win=item-vec3(0.,2.,-1.98);
   reflected+=vec3(.51,.58,.67)/(.4+dot(win,win));
   float occ=1.;
   if(item.z< -1.5){
    float bay=mod(item.y-.45,.442);
    occ*=.53+.47*smoothstep(.037,.14,bay)*(1.-smoothstep(.28,.44,bay));
   }
   if(item.y<.41)occ*=.46+.54*smoothstep(-.15,.9,item.z);
   if(abs(item.y-1.168)<.001){
    vec2 book=max(abs(item.xz-vec2(0.,-.54))-vec2(.326,.225),vec2(0.));
    vec2 pile=max(abs(item.xz-vec2(-.805,-.49))-vec2(.197,.12),vec2(0.));
    float d=min(length(book),length(pile));
    d=min(d,length(item.xz-vec2(.775,-.76))-.151);
    d=min(d,length(item.xz-vec2(-.87,-.966))-.12);
    d=min(d,length(item.xz-vec2(-.567,-.966))-.085);
    occ*=1.-.94*exp(-max(d,0.)*22.);
    vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    reflected+=vec3(.62,.64,.65)*pow(max(0.,dot(r,normalize(vec3(-.53,.37,-.85)))),16.);
   }
   // Oblique light cast across the page and wood by the mullions.
   if(item.y>1.16 && item.y<1.31 && item.z> -1.3){
    vec2 light=item.xz+vec2(.42*item.z,.18*item.x);
    float edge=1.-smoothstep(.62,.91,abs(light.x+.19));
    float bars=abs(fract(light.x/.42+.5)-.5);
    float spill=smoothstep(.015,.18,bars)*smoothstep(.02,.12,abs(light.y+.64));
    reflected+=edge*spill*vec3(.68,.58,.46);
   }
   outgoingLight=(.17*outgoingLight+reflected*diffuseColor.rgb)*occ;
   #include <opaque_fragment>
  `)
 }
 function print(g,rect,color,x,y,z,rx=0,ry=0){
  const uv=g.attributes.uv,[left,top,right,bottom]=rect
  for(let i=0;i<uv.count;i++)uv.setXY(i,(left+(right-left)*uv.getX(i))/1536,
    1-(bottom-(bottom-top)*uv.getY(i))/1024)
  add(g,printed,color,x,y,z,rx,ry)
 }
 const plane=(w,h)=>new T.PlaneGeometry(w,h)
 // Floorboards, a wool runner and exposed roof joists.
 for(let i=0;i<26;i++)box(pine,tint(oak),-2.5+i*.2,.33,0,.197,.102,4.65)
 box(plain,0x441c12,0,.387,.37,1.93,.01,3.07)
 print(plane(3.07,1.93),[773,3,1532,474],0xe4d9c9,0,.394,.37,-Math.PI/2,Math.PI/2)
 for(let i=0;i<12;i++)box(pine,tint(oak),0,2.982,-2.1+.39*i,5.34,.12,.387)
 for(const z of [-1.91,-.65,.65,1.91])box(pine,walnut,0,2.84,z,5.26,.19,.18)
 for(let j=0;j<12;j++){
  const y=.46+j*.213
  box(pine,tint(oak),-1.76,y,-2.14,1.84,.207,.11)
  if(j<3||j===11)box(pine,tint(oak),0,y,-2.14,1.69,.207,.11)
  box(pine,tint(oak),1.035,y,-2.14,.378,.207,.11)
  if(j>=10)box(pine,tint(oak),1.8,y,-2.14,1.25,.207,.11)
  for(const side of [-1,1])box(pine,tint(oak),side*2.58,y,0,.14,.207,4.36)
 }
 // A bright, deep-set mullioned window above the writing desk.
 const glazing=new T.MeshBasicMaterial({color:0xe3efff,transparent:true,opacity:.036,depthWrite:false})
 box(glazing,0xffffff,0,1.88,-2.11,1.72,1.57,.009)
 for(const s of [-1,1]){
  box(pine,walnut,.9*s,1.88,-2.21,.12,1.66,.54)
  box(pine,walnut,0,1.88+.8*s,-2.21,1.92,.115,.54)
  box(pine,oak,.89*s,1.86,-1.94,.11,1.67,.14)
  box(pine,oak,0,1.88+.802*s,-1.94,1.99,.12,.24)
  box(pine,walnut,0,1.88+.25*s,-2.057,1.71,.026,.066)
 }
 for(let k=-1;k<=1;k++)box(pine,walnut,.421*k,1.88,-2.055,.026,1.52,.067)
 box(pine,oak,0,1.076,-1.86,2.05,.065,.36)
 // Each spine has its own camber and a slightly different setback.
 const cuts=[2,96,165,240,312,383,449,517,597,672,767]
 function spine(id,w,h,x,y,z,rotate=0){
  const g=new T.PlaneGeometry(w,h,10,1),pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
   const u=pos.getX(i)/w
   pos.setZ(i,.008*(1-4*u*u))
  }
  g.computeVertexNormals()
  if(rotate)g.rotateZ(rotate)
  print(g,[cuts[id]+2,4,cuts[id+1]-2,474],tint(0xffffff,.63,.6),x,y,z)
 }
 const xcase=-1.776
 box(pine,0x35251b,xcase,1.52,-1.998,1.44,2.31,.099)
 for(const k of [-1,1])box(pine,oak,xcase+.699*k,1.52,-1.818,.072,2.27,.39)
 for(let j=0;j<=5;j++){
  const y=.45+j*.442
  box(pine,oak,xcase,y,-1.81,1.52,.072,.448)
  box(pine,walnut,xcase,y-.032,-1.582,1.547,.026,.032)
  if(j===5)continue
  for(let w=-.64,i=0;w<.57;i++){
   const id=(7*i+3*j)%10,width=.047+rand()*.036,h=.237+rand()*.136,z=-1.808+.059*rand()
   const cx=xcase+w+.5*width
   box(plain,0x271712,cx,y+.04+h/2,z,width*.978,h,.239)
   spine(id,width,h,cx,y+.04+h/2,z+.121)
   w+=width+.002
  }
 }
 // Trestle desk, stacked journals and a pair of quiz trophies.
 for(const x of [-1.11,1.11])for(const z of [-.29,-1.02])box(pine,walnut,x,.72,z,.093,.69,.1)
 box(pine,walnut,0,.993,-.664,2.38,.16,.82)
 box(pine,oak,0,1.119,-.66,2.54,.097,.996)
 print(plane(2.538,.995),[775,490,1528,1017],0xe5d2be,0,1.168,-.66,-Math.PI/2)
 for(let i=0;i<4;i++){
  const x=-.84+rand()*.08,y=1.198+i*.067
  box(plain,0x98744f,x,y,-.49,.398,.045,.253)
  spine([8,3,0,2][i],.064,.406,x,y,-.359,Math.PI/2)
  for(const s of [-1,1])box(pine,covers[i],x,y+s*.027,-.49,.407,.01,.271)
 }
 // Curved signatures with several thin leaves below the illustrated spread.
 box(pine,0x552819,0,1.178,-.54,.687,.016,.493)
 for(const side of [-1,1]){
  for(let i=0;i<6;i++)box(plain,tint(0xbf9f69),side*(.168-.0008*i),1.186+.004*i,-.54,.331,.0038,.478,-side*.028)
  const sheet=new T.PlaneGeometry(.337,.478,36,10),pos=sheet.attributes.position
  for(let i=0;i<pos.count;i++){
   const f=T.MathUtils.clamp(.5+side*pos.getX(i)/.337,0,1)
   pos.setZ(i,.037*Math.sin(Math.pow(f,.61)*Math.PI)+.005*Math.cos(pos.getY(i)*9)*f*f)
  }
  sheet.computeVertexNormals()
  print(sheet,side===1?[378,483,763,1020]:[5,483,378,1020],0xffffff,side*.1685,1.215,-.54,-Math.PI/2)
 }
 // Polished brass picks up the vertical window and the warm reading lamp.
 const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.68,roughness:.29})
 metal.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float dir=r.x*.847-r.z*.531;
   float streak=pow(1.-abs(dir),14.)+.47*pow(max(0.,1.-abs(dir-.41)),41.);
   streak*=.57+.43*smoothstep(-.04,.13,r.y);
   float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(41.73,57.39)))*1234.56);
   float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
   float highlight=pow(max(0.,dot(r,normalize(vec3(.84,.28,-.43)))),21.);
   float reflectRoom=.045+.07*grain+.26*max(r.y,0.)+2.65*streak+.6*rim+2.45*highlight;
   float bands=1.-smoothstep(.025,.07,abs(r.y+.24));
   outgoingLight=outgoingLight*.48+diffuseColor.rgb*reflectRoom*(1.-.72*bands);
   #include <opaque_fragment>
  `)
 }
 for(const [x,s] of [[-.87,1.34],[-.567,.83]]){
  const z=-.966
  disk(pine,walnut,x,1.17+.046*s,z,.117*s,.092*s)
  disk(metal,brass,x,1.17+.098*s,z,.119*s,.014*s)
  disk(metal,brass,x,1.17+.165*s,z,.08*s,.125*s,.023*s)
  const profile=[[.021,.215],[.029,.24],[.073,.259],[.093,.292],[.108,.34],[.116,.398],[.128,.419],[.13,.43],[.122,.433],[.112,.418],[.075,.298],[.002,.27]]
  add(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*s,y*s)),48),metal,brass,x,1.17,z)
  for(const k of [-1,1])add(new T.TorusGeometry(.065*s,.008*s,9,32),metal,brass,x+k*.115*s,1.17+.337*s,z)
  box(metal,brass,x,1.17+.049*s,z+.115*s,.118*s,.039*s,.005)
 }
 // Turned brass lamp, pleated silk and a small pull chain.
 const x=.775,z=-.76
 const profile=[[.16,1.169],[.16,1.18],[.152,1.194],[.143,1.197],[.14,1.21],[.11,1.225],[.063,1.236],[.052,1.26],[.042,1.27],[.05,1.284],[.05,1.295],[.031,1.31],[.019,1.35],[.016,1.54],[.035,1.57],[.033,1.605],[.045,1.616],[.046,1.686],[.024,1.71]]
 add(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),64),metal,brass,x,0,z)
 const silk=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 silk.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 textile;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntextile=uv;')
  shader.fragmentShader='varying vec2 textile;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float v=textile.y;
   float glow=exp(-8.*(v-.42)*(v-.42));
   float thread=sin(textile.x*1870.)*.042+cos(v*630.)*.03;
   float fold=.78+.22*sin(textile.x*301.593);
   outgoingLight=vec3(1.23,.64,.28)*fold*(.58+glow+thread)+vec3(.43,.29,.15)*glow;
   #include <opaque_fragment>
  `)
 }
 const shade=new T.CylinderGeometry(.149,.259,.344,288,4,true)
 const pos=shade.attributes.position
 for(let i=0;i<pos.count;i++){
  const scallop=1+.025*Math.cos(shade.attributes.uv.getX(i)*96*Math.PI)
  pos.setX(i,pos.getX(i)*scallop)
  pos.setZ(i,pos.getZ(i)*scallop)
 }
 add(shade,silk,0xffffff,x,1.849,z)
 for(const [y,r] of [[1.677,.264],[2.021,.154]])disk(metal,brass,x,y,z,r,.011)
 ball(metal,brass,x,2.052,z,.017,.033,.017)
 for(let i=0;i<19;i++)ball(metal,brass,x-.103,1.705-.011*i,z+.018,.005)
 ball(metal,brass,x-.103,1.478,z+.018,.014,.026,.014)
}
