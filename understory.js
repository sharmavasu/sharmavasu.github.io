import * as T from './three.module.js'

const {sin,cos,PI}=Math
const V=T.Vector3
// Each frond has a bent central stem with pairs of folded leaflets.
// Store local blade coordinates so the ribs can catch light up close.
function fern(rand,age){
 const positions=[],colors=[],uv=[],indices=[]
 function vertex(point,u,v,light){
  positions.push(...point)
  colors.push(light,light,light)
  uv.push(u,v)
 }
 function connect(k,stride){
  indices.push(k-stride-1,k-stride,k,k-stride-1,k,k-1)
 }
 for(let i=0;i<9+age;i++){
  const a=i*2.39996+rand()*.52
  const axis=new V(cos(a),0,sin(a)),side=new V(-sin(a),0,cos(a))
  const young=i<3
  const h=(young?.61:.45)*(.75+.39*rand()),length=(young?.21:.47)*(.86+.46*rand())
  const droop=young?.13:.41+rand()*.49
  const curve=.17*(rand()-.5)
  const light=.52+rand()*.35+(young?.31:0)
  function point(t){
   const p=axis.clone().multiplyScalar(length*(.09+t)*t)
   p.y=h*(sin(1.59*t)-droop*t**3)
   return p.addScaledVector(side,curve*t*t)
  }
  for(let j=0;j<=24;j++){
   const t=j/24,p=point(t),r=.0035*(1-.86*t)
   vertex(p.clone().addScaledVector(side,-r),.5,t,light*.9)
   vertex(p.clone().addScaledVector(side,r),.5,t,light*1.4)
   if(j)connect(positions.length/3-1,2)
  }
  const count=18+Math.floor(rand()*6)
  for(let j=0;j<count;j++)for(const sign of [-1,1]){
   const t=.17+.82*(j+(sign===1?.47:0))/count
   const p=point(t),spine=point(t+.005).sub(p).normalize()
   const spread=side.clone().multiplyScalar(sign)
   const stem=spread.addScaledVector(spine,.21+.71*t*t).normalize()
   const span=(.082+.022*rand())*Math.pow(sin(PI*(t-.125)/.89),.68)
   const roll=.02+.38*rand(),twist=rand()*.45-.19
   for(let k=0;k<=5;k++){
    const f=k/5
    const width=.010*Math.pow(sin(PI*f),.68)*(.74+.51*rand())*(.42+span*6.7)
    const mid=p.clone().addScaledVector(stem,f*span)
    mid.y+=span*(roll*f-.38*f*f+.12*sin(f*PI))
    for(let b=-1;b<=1;b++){
     const q=mid.clone().addScaledVector(spine,b*width)
     q.y+=width*(b*twist-.43*Math.abs(b))
     vertex(q,(b+1)/2,f,light*(.31+.56*t+.19*f)*(b===0?1.12:.79))
     if(k&&b>-1)connect(positions.length/3-1,3)
    }
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}

export function understory({clearing,ground,trail,shore,batch,add,breeze}){
 let seed=9742
 const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.74})
 mat.onBeforeCompile=s=>{
  s.uniforms.seconds=breeze
  s.vertexShader='uniform float seconds;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float wind=seconds*1.77+dot(instanceMatrix[3].xz,vec2(.9,.33));
   transformed.x+=position.y*position.y*.072*sin(wind+position.z*4.);
   transformed.y+=position.y*.018*sin(wind*1.7+position.x*5.);
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float mid=abs(vUv.x-.5);
   float vein=abs(fract(vUv.y*9.-mid*2.)-.5);
   float ribs=(1.-smoothstep(.01,.065,mid))+.28*(1.-smoothstep(.01,.085,vein));
   float fleck=fract(sin(dot(floor(vUv*vec2(25.,89.)),vec2(38.3,49.7)))*871.24);
   diffuseColor.rgb*=.84+.22*fleck+.48*ribs;
  `).replace('#include <opaque_fragment>',`
   float through=max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction));
   outgoingLight+=diffuseColor.rgb*vec3(.38,.49,.13)*(.18+.63*through);
   #include <opaque_fragment>
  `)
 }
 mat.defines={USE_UV:''}
 const clumps=Array.from({length:4},(_,i)=>batch(fern(rand,i),mat,124))
 for(const m of clumps){m.layers.set(1);m.userData.range=24}
 function plant(x,z,size){
  const y=ground(x,z)
  if(clearing(x,z)||y<-.09||Math.abs(x-trail(z))<.97)return
  const m=clumps[Math.floor(rand()*clumps.length)]
  const tone=new T.Color().setHSL(.208+rand()*.069,.51+rand()*.25,.097+.126*rand())
  add(m,x,y-.028,z,size,size*(.77+rand()*.45),size,rand()*2*PI,tone)
 }
 for(const p of [[1.01,2.18,.97],[-1.31,1.12,.88],[1.17,1.78,.68],[-1.99,2.15,1.18],
                  [-1.28,-8,1.2],[1.14,-9,.88],[-1.58,-17,1.07],[1.15,-16,.89]])plant(...p)
 for(let i=0;i<59;i++){
  const z=i<41?15-rand()*37:23+rand()*21
  const x=i%3===0?shore(z)-.39:trail(z)-1.19-rand()*4.9
  for(let j=0;j<3;j++)plant(x+rand()-.5,z+rand()*1.4-.7,.47+rand()*.86)
 }
 for(let i=0;i<36;i++){
  const z=-24-rand()*18,x=trail(z)+(i%2?1:-1)*(1.36+rand()*2.8)
  for(let j=0;j<3;j++)plant(x+rand()-.5,z+rand()-.5,.49+rand()*.91)
 }
}
