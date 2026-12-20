import * as T from './three.module.js'
import {loadAsset} from './assets.js'
import {unpack} from './forest-assets.js?v=66'

export const sunlight=new T.Vector3(-.165,.88,-1.12).normalize()
const elevation=url=>loadAsset({async loadAsync(url){
 const response=await fetch(url)
 if(url.endsWith('.gz'))return unpack(response)
 if(!response.ok)throw Error('Missing elevation survey')
 return response.arrayBuffer()
}},url)

async function optimizedSurvey(name,cols,rows,width,height){
 const path='forest/optimized/'+name
 const [bytes,map]=await Promise.all([
  elevation(path+'.heights.gz'),loadAsset(new T.ImageLoader(),path+'.webp')
 ])
 if(bytes.byteLength!==cols*rows*2||map.width!==2*width||map.height!==2*height)throw Error('Invalid '+name+' survey')
 const heights=restoreHeights(new Uint8Array(bytes),cols)
 // Recover the grayscale quadrants as RGBA. The fourth channel is
 // solar exposure, so it must not premultiply the normal channels.
 const canvas=document.createElement('canvas')
 canvas.width=width
 canvas.height=height
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 const pixels=new Uint8Array(width*height*4)
 for(let i=0;i<4;i++){
  ctx.drawImage(map,-(i%2)*width,-(i>>1)*height)
  const source=ctx.getImageData(0,0,width,height).data
  for(let j=0;j<source.length;j+=4)pixels[j+i]=source[j]
 }
 return {heights,pixels,cols,rows,width,height}
}

// Undo the two-dimensional difference predictor from tools/web-terrain.py.
export function restoreHeights(bytes,cols){
 const count=bytes.length/2
 const heights=new Int16Array(count)
 for(let row=0;row<count;row+=cols){
  let slope=0
  for(let i=row;i<row+cols;i++){
   slope+=bytes[i]|(bytes[count+i]<<8)
   heights[i]=slope+(row?heights[i-cols]:0)
  }
 }
 return heights
}

async function rawSurvey(url,cols,rows,width,height){
 const data=await elevation(url)
 const heights=new Int16Array(data,0,cols*rows)
 const pixels=new Uint8Array(data,heights.byteLength,width*height*4)
 return {heights,pixels,cols,rows,width,height}
}

export function surveys(preview,full=false){
 if(!preview&&!full)return Promise.all([
  optimizedSurvey('manali',256,256,511,511),
  optimizedSurvey('trisul',2561,385,1281,769)
 ])
 const folder=preview?'forest/mips/':'forest/'
 const size=preview?85:510,cols=preview?321:2561,rows=preview?97:769
 return Promise.all([
  rawSurvey(folder+'manali.relief',size+1,size+1,size*3+1,size*3+1),
  rawSurvey(folder+'trisul.bin?v=2',cols,rows,cols,rows*2-1)
 ])
}

const noise=`
float hash(vec2 p){
 vec3 q=fract(p.xyx*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p){
 vec2 f=fract(p),i=floor(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 float n=0.,a=.53;
 for(int i=0;i<5;i++){
  n+=a*noise2(p);
  p=mat2(1.73,1.12,-1.12,1.73)*p+12.;
  a*=.49;
 }
 return n;
}`

export function skyDome(scene,direction=sunlight){
 const sky=new T.Mesh(new T.SphereGeometry(1200,64,40),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{sun:{value:direction}},
  vertexShader:`varying vec3 direction;
   void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 direction;uniform vec3 sun;
   ${noise}
   void main(){
    vec3 d=normalize(direction);
    float h=max(0.,d.y);
    float r=length(sun-d);
    vec3 sky=mix(vec3(.71,.83,.93),vec3(.035,.185,.48),smoothstep(-.19,.78,pow(h,.74)));
    vec2 wind=d.xz/(h+.065)*vec2(1.72,3.15);
    float cloud=fbm(wind+fbm(wind*3.1)*.49+21.);
    float cirrus=fbm(wind*vec2(1.68,5.4)+cloud*1.2);
    sky=mix(sky,vec3(.88,.93,.985),.43*smoothstep(.46,.73,cirrus)*smoothstep(.13,.35,h)*(1.-smoothstep(.52,.8,h)));
    sky=mix(sky,vec3(1.,.982,.932),smoothstep(.56,.82,cloud)*.84*smoothstep(.03,.25,h));
    sky+=vec3(1.,.76,.43)*(.116*exp(-r*2.7)+.76*exp(-r*13.)+2.7*exp(-r*55.)+6.*(1.-smoothstep(.009,.013,r)));
    gl_FragColor=vec4(sky,1.);
    #include <colorspace_fragment>
   }`
 }))
 sky.renderOrder=100
 scene.add(sky)
}

export async function valley(scene,rock,normal,shore,farBank,[data,summits]){

 // Cut a basin around the entire walk, including the meadow. A radial
 // falloff from spawn let the survey grow through the end of the trail.
 const rotation=-1.29
 const {heights,pixels,cols,rows,width,height}=data
 const relief=new T.DataTexture(pixels,width,height)
 relief.generateMipmaps=true
 relief.minFilter=T.LinearMipmapLinearFilter
 relief.magFilter=T.LinearFilter
 relief.anisotropy=4
 relief.needsUpdate=true
 const terrain=new T.PlaneGeometry(1020,1020,cols-1,rows-1).rotateX(-Math.PI/2)
 const p=terrain.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i)
  const y=heights[i]*.01
  const wx=x*Math.cos(rotation)+z*Math.sin(rotation)
  const wz=z*Math.cos(rotation)-x*Math.sin(rotation)
  const angle=Math.abs(Math.atan2(wx,-wz)-.125)
  const shoulder=T.MathUtils.smoothstep(angle,.65,1.65)
  const bank=Math.max(shore(wz)-wx,wx-farBank(wz),Math.abs(wz)-92)
  const gorge=T.MathUtils.smoothstep(bank,2,26)
  const margin=Math.hypot(Math.max(0,Math.abs(wx-3)-25),Math.max(0,-84-wz,wz-31))
  const slope=T.MathUtils.smoothstep(margin,19,135)
  // Carve a glacial basin under the existing survey, keeping irregular
  // headlands and the original high peaks in both the eye and mirror.
  const rim=Math.hypot((wx+16*Math.sin(wz*.028))/163,(wz+148)/170)
  const lake=T.MathUtils.smoothstep(-wz,75,123)*(1-T.MathUtils.smoothstep(rim,.69,1.13))
  p.setY(i,T.MathUtils.lerp(-8,Math.max(-4,y*(.405+.38*shoulder)),gorge*slope*(1-lake)))
 }
 terrain.computeVertexNormals()
 const ridge=new T.Mesh(terrain,new T.ShaderMaterial({
  uniforms:{sun:{value:sunlight},relief:{value:relief},stone:{value:rock},rockNormal:{value:normal}},
  vertexShader:`
   varying vec3 P; varying vec3 N;
   varying vec2 atlas;
   void main(){
    atlas=((position.xz/1020.+.5)*${width-1}.+.5)/${width}.;
    P=(modelMatrix*vec4(position,1.)).xyz;
    N=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,
  fragmentShader:`
   uniform vec3 sun;
   uniform sampler2D stone,rockNormal,relief;
   varying vec2 atlas;
   varying vec3 P; varying vec3 N;
   ${noise}
   void main(){
    vec4 rockFace=texture2D(relief,atlas);
    vec2 tilt=rockFace.rg*2.-1.;
    float up=sqrt(max(.001,1.-dot(tilt,tilt)));
    vec2 horizontal=mat2(${Math.cos(rotation)},${-Math.sin(rotation)},${Math.sin(rotation)},${Math.cos(rotation)})*tilt;
    vec3 n=normalize(mix(normalize(N),vec3(horizontal.x,up,horizontal.y),smoothstep(15.,66.,P.y)*.83));
    float basin=rockFace.b;
    vec2 uv=vec2(P.x+.57*P.z,P.y+.21*P.z-.16*P.x);
    float strata=fbm(uv*vec2(.19,.056));
    float chips=fbm(uv*vec2(.97,1.8)+strata);
    vec3 albedo=texture2D(stone,uv*.084).rgb;
    vec3 grain=texture2D(rockNormal,uv*.084).rgb-.5;
    float altitude=P.y+17.*(strata-.5)+14.*(chips-.5);
    // Deep snow collects in chutes, wind-scoured faces retain bare rock.
    float deposit=altitude+48.*(basin-.48)+47.*(n.y-.67);
    float snow=smoothstep(88.,101.,deposit)*smoothstep(.28,.63,n.y+.21*basin+.27*(chips-.48));
    n=normalize(n+mix(.68,.14,snow)*grain);
    vec3 scree=vec3(.082,.083,.088)*(.24+chips+strata)+albedo*1.15;
    // Low ridges read as overlapping stands of trees, with warmer crowns
    // on sunlit slopes. Fade fine variation before it aliases in the distance.
    float distanceToEye=length(cameraPosition-P);
    float stand=noise2(P.xz*.33+strata*2.);
    float crown=noise2(uv*vec2(2.7,1.4));
    float detail=1.-smoothstep(110.,305.,distanceToEye);
    vec3 woods=mix(vec3(.028,.069,.052),vec3(.081,.125,.054),stand*stand);
    woods*=(.26+chips+strata)*mix(1.,.39+1.22*crown,detail);
    vec3 land=mix(woods,scree,smoothstep(30.,61.,altitude+19.*(1.-n.y)));
    land=mix(land,vec3(.84,.91,.99),snow);
    float direct=max(0.,dot(sun,n))*rockFace.a;
    float skylight=(.56+.44*n.y-.27*n.x+.17*rockFace.a)*(1.24-.61*basin);
    vec3 lit=land*(vec3(.32,.456,.669)*skylight+vec3(1.59,1.41,1.21)*direct);
    lit+=land*vec3(.41,.356,.292)*max(0.,.36*n.y-.81*n.x+.14*rockFace.a);
    float mist=1.-smoothstep(8.,54.,P.y);
    float haze=1.-exp(-distanceToEye*(.00235+.00135*mist)*exp(-max(P.y,0.)*.008));
    vec3 air=mix(vec3(.161,.268,.406),vec3(.47,.61,.78),smoothstep(145.,545.,distanceToEye));
    gl_FragColor=vec4(mix(lit,air,haze),1.);
    #include <colorspace_fragment>
   }`
 }))
 ridge.rotation.y=rotation
 scene.add(ridge)
 const facets=await highRange(scene,summits,rock,normal)
 return ()=>{
  relief.dispose()
  facets.dispose()
  for(const mesh of scene.children){
   mesh.geometry.dispose()
   mesh.material.dispose()
  }
  scene.removeFromParent()
 }
}

// A polar height field, with the summits separated in depth. Each sector
// can be frustum culled independently in both the eye and reflection views.
async function highRange(scene,{rows,cols,heights,pixels,width,height},rock,normal){
 const step=(cols-1)/20
 const facets=new T.DataTexture(pixels,width,height)
 facets.magFilter=T.LinearFilter
 facets.minFilter=T.LinearMipmapLinearFilter
 facets.generateMipmaps=true
 facets.anisotropy=4
 facets.needsUpdate=true
 const material=new T.ShaderMaterial({
  uniforms:{facets:{value:facets},stone:{value:rock},grain:{value:normal}},
  vertexShader:`
   varying vec2 mapUV;
   varying vec3 P;
   varying float elevation;
   attribute float metres;
   void main(){
    mapUV=uv;
    P=position;
    elevation=metres;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform sampler2D facets,stone,grain;
   varying vec2 mapUV;
   varying vec3 P;
   varying float elevation;
   ${noise}
   void main(){
    vec4 field=texture2D(facets,mapUV,-.38);
    vec2 tilt=field.rg*2.-1.;
    vec3 n=vec3(tilt.x,sqrt(max(.001,1.-dot(tilt,tilt))),tilt.y);
    float valley=field.b;
    // Resolve rock bedding along the fall line. Use the surveyed
    // normal and real gully curvature to break the edge of the snow.
    vec2 plane=vec2(P.x+.48*P.z,P.y+.17*P.x-.18*P.z);
    vec2 seam=vec2(plane.x+.21*plane.y,plane.y*.16);
    float drift=fbm(plane*.12);
    float chute=fbm(seam*.49+drift*1.3);
    float grainMask=fbm(plane*vec2(1.1,.73)+chute*.36);
    vec2 rockUV=plane*.048+vec2(.025*chute,.056*drift);
    vec3 ridges=texture2D(grain,rockUV).rgb-.5;
    float bedding=abs(fbm(vec2(plane.x*.16,plane.y*1.42)+drift)-.49);
    float deposit=(elevation-5180.)*.000177+.32*(valley-.46)
      +.4*(drift-.5)+.47*(chute-.49)+.38*(grainMask-.47)-.39*bedding;
    float snow=smoothstep(.578,.688,n.y+deposit);
    snow*=smoothstep(.165,.51,n.y+.21*valley+.31*(chute-.49));
    vec3 ice=mix(vec3(.62,.73,.92),vec3(.99,.98,.96),.53*drift+.47*grainMask);
    vec3 cliff=vec3(.098,.105,.132)*(.17+grainMask+chute)+texture2D(stone,rockUV).rgb*1.06;
    vec3 land=mix(cliff,ice,snow);
    n=normalize(n+mix(.82,.25,snow)*ridges+vec3(.65*(chute-.5),.27*(grainMask-.5),.0));
    float sunlit=max(0.,dot(n,normalize(vec3(-.965,.83,-.257))))*field.a;
    // Blue bounced light in the ice, a warmer edge on exposed spurs.
    float flank=max(0.,-n.x*.8+n.y*.16);
    land+=ice*snow*.11*flank;
    float sky=(.39+.36*n.y+.10*field.a-.18*n.x)*(1.19-.51*valley);
    vec3 col=land*(sky*vec3(.284,.399,.71)+sunlit*vec3(1.42,1.21,.93));
    float haze=.124+.315*(1.-smoothstep(3950.,6380.,elevation))+.17*smoothstep(670.,1190.,length(P-cameraPosition));
    col=mix(col,vec3(.314,.423,.71),haze);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 })
 for(let start=0;start<cols-1;start+=step){
  if(cols>1000)await new Promise(resolve=>requestAnimationFrame(resolve))
  const geo=new T.PlaneGeometry(1,1,step,rows-1)
  const {position,uv}=geo.attributes,metres=new Float32Array(position.count)
  for(let i=0;i<position.count;i++){
   const col=start+i%(step+1),row=rows-1-Math.floor(i/(step+1))
   const fraction=col/(cols-1),theta=(fraction-.5)*3.68+.125
   const d=285+1300*row/(rows-1),r=205+d*.603
   const h=heights[row*cols+col]
   const taper=T.MathUtils.smoothstep(Math.min(fraction,1-fraction),0,.1)
   const y=r*3.29*(h-3500)/(33*d)
   position.setXYZ(i,r*Math.sin(theta),T.MathUtils.lerp(-45,y,taper),-r*Math.cos(theta))
   metres[i]=h
   uv.setXY(i,(fraction*(width-1)+.5)/width,(row*(height-1)/(rows-1)+.5)/height)
  }
  // Remove buried triangles below the valley floor. Keep the outline and
  // every visible rock face at full resolution, including in the water.
  const indices=geo.index.array
  let count=0
  for(let t=0;t<indices.length;t+=3){
   const a=indices[t],b=indices[t+1],c=indices[t+2]
   if(Math.max(position.getY(a),position.getY(b),position.getY(c))<0)continue
   indices[count++]=a;indices[count++]=b;indices[count++]=c
  }
  geo.setIndex(new T.BufferAttribute(indices.slice(0,count),1))
  geo.setAttribute('metres',new T.BufferAttribute(metres,1))
  scene.add(new T.Mesh(geo,material))
 }
 return facets
}
