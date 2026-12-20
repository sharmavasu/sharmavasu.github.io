import * as T from './three.module.js'

// Reconstruct camera rays from the rendered depth buffer. Integrate sunlight
// through the actual canopy shadow map, stopping on the first visible surface.
export function atmosphere(renderer,scene,cam,sun,sunlight){
 const size=new T.Vector2()
 const target=new T.WebGLRenderTarget(1,1,{
  type:T.HalfFloatType,samples:2,depthTexture:new T.DepthTexture(1,1)
 })
 // Keep both buffers resident. During motion on slower GPUs, trade
 // supersampling for lower input latency without rebuilding the scene.
 const motion=new T.WebGLRenderTarget(1,1,{
  type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)
 })
 const pass=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const material=new T.ShaderMaterial({
  uniforms:{
   colorBuffer:{value:target.texture},depthBuffer:{value:target.depthTexture},
   inverseProjection:{value:cam.projectionMatrixInverse},world:{value:cam.matrixWorld},
   toShadow:{value:sun.shadow.matrix},shadows:{value:null},sun:{value:sunlight},
   pixel:{value:new T.Vector2()},focus:{value:0}
  },
  vertexShader:`
   varying vec2 tex;
   void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}
  `,
  fragmentShader:`
   #include <packing>
   varying vec2 tex;
   uniform mat4 inverseProjection,world,toShadow;
   uniform sampler2D colorBuffer,depthBuffer,shadows;
   uniform vec3 sun;
   uniform vec2 pixel;
   uniform float focus;
   float depth(vec2 uv){
    return -perspectiveDepthToViewZ(texture2D(depthBuffer,uv).x,.045,1500.);
   }
   void main(){
    vec3 base=texture2D(colorBuffer,tex).rgb;
    vec4 ray=inverseProjection*vec4(tex*2.-1.,1.,1.);
    vec3 dir=mat3(world)*ray.xyz;
    float z=depth(tex);
    // A foreground silhouette must stay crisp against the defocused trees.
    float radius=focus*smoothstep(2.2,7.5,z);
    if(radius>.15){
     // Reject invalid HDR samples before the blur can spread them
     // across the fine edges of the out-of-focus foliage.
     vec3 sum=vec3(0.);
     float weight=0.;
     if(all(lessThan(abs(base),vec3(64.)))){sum=base;weight=1.;}
     for(int i=0;i<16;i++){
      float a=float(i)*2.39996;
      vec2 uv=tex+vec2(cos(a),sin(a))*pixel*radius*sqrt((float(i)+.5)/16.);
      float f=smoothstep(2.2,4.,depth(uv));
      vec3 sampleColor=texture2D(colorBuffer,uv).rgb;
      if(!all(lessThan(abs(sampleColor),vec3(64.))))continue;
      sum+=sampleColor*f;
      weight+=f;
     }
     if(weight>0.)base=sum/weight;
    }
    float lengthToSurface=z*length(dir);
    dir=normalize(dir);
    float random=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float ao=0.;
    // Sample symmetric pairs on the depth grid. Fractional offsets on
    // the upscaled view produced horizontal stripes on flat water.
    vec2 center=(floor(tex/pixel)+.5)*pixel;
    float waterDistance=abs(world[3].y+dir.y*lengthToSurface+.22);
    if(z<24.&&waterDistance>.035){
     for(int j=0;j<10;j++){
      float a=2.4*float(j)+random;
      vec2 offset=vec2(cos(a),sin(a))*pixel*clamp(55./z,3.,26.)*(.12+.085*float(j));
      float d=z-depth(center+offset);
      float e=z-depth(center-offset);
      ao+=smoothstep(.015,.11,d+e)*(1.-smoothstep(.15,.65,max(abs(d),abs(e))));
     }
     base*=1.-ao*.036*smoothstep(.035,.105,waterDistance);
    }
    float reach=min(26.,lengthToSurface);
    vec3 start=(toShadow*world[3]).xyz;
    vec3 stepRay=(toShadow*vec4(dir*reach/24.,0.)).xyz;
    float light=0.;
    for(int j=0;j<24;j++){
     vec3 s=start+stepRay*(random+float(j));
     float isLit=step(s.z,unpackRGBAToDepth(texture2D(shadows,s.xy)));
     light+=isLit*exp(-.043*reach*(float(j)+random)/24.);
    }
    float phase=pow(max(0.,dot(sun,dir)),7.);
    float shafts=reach*light/24.*(.00084+.011*phase);
    shafts*=1.-.76*smoothstep(40.,140.,z);
    vec3 col=base+vec3(1.,.79,.48)*shafts;
    // Soft shoulder on sunlit needles, cooler shadows, warm highlights.
    col*=vec3(1.14,1.126,1.085);
    col=pow(max(col,vec3(0.)),vec3(1.013,1.007,1.0));
    vec3 excess=max(col-.68,vec3(0.));
    col=min(col,vec3(.68))+.32*(1.-exp(-excess/.32));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 })
 pass.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
 return (focus=0,fast=false,output=null,world=scene,key=sun,direction=sunlight)=>{
  material.uniforms.sun.value=direction
  material.uniforms.toShadow.value=key.shadow.matrix
  const buffer=fast?motion:target
  renderer.getDrawingBufferSize(size)
  if(fast)size.multiplyScalar(Math.min(1,1.12/renderer.getPixelRatio())).floor()
  material.uniforms.colorBuffer.value=buffer.texture
  material.uniforms.depthBuffer.value=buffer.depthTexture
  material.uniforms.pixel.value.set(1/size.x,1/size.y)
  material.uniforms.focus.value=focus*size.y*.0046
  if(size.x!==buffer.width||size.y!==buffer.height)buffer.setSize(size.x,size.y)
  renderer.setRenderTarget(buffer)
  renderer.render(world,cam)
  material.uniforms.shadows.value=key.shadow.map.texture
  renderer.setRenderTarget(output)
  renderer.render(pass,ortho)
 }
}
