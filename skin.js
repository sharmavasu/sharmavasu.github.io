import * as T from './three.module.js'

// Blend rotations and translations as dual quaternions. This preserves the
// foreleg's volume when the upper arm and shoulder rotate in opposite directions.
// Remove the animal's world transform (including its nonuniform scale) first.
export function skin(model){
 const {bones,boneInverses}=model.skeleton
 const matrix=new T.Matrix4(),inverse=new T.Matrix4()
 const rotation=new T.Quaternion(),dual=new T.Quaternion()
 const real=new Float32Array(bones.length*4),offset=new Float32Array(real.length)
 const effort=new T.Vector4()
 const jaw={value:0}
 function update(left=0,right=0,stretch=0,breath=0,opening=0){
  effort.set(left,right,stretch,breath)
  jaw.value=opening
  model.parent.updateWorldMatrix(true,true)
  inverse.copy(model.matrixWorld).invert()
  for(let i=0;i<bones.length;i++){
   matrix.multiplyMatrices(inverse,bones[i].matrixWorld).multiply(boneInverses[i])
   rotation.setFromRotationMatrix(matrix).normalize().toArray(real,i*4)
   const e=matrix.elements
   dual.set(e[12]*.5,e[13]*.5,e[14]*.5,0).multiply(rotation).toArray(offset,i*4)
  }
 }
 function apply(shader){
  shader.uniforms.effort={value:effort}
  shader.uniforms.jaw=jaw
  shader.uniforms.rotations={value:real}
  shader.uniforms.offsets={value:offset}
  shader.vertexShader=shader.vertexShader.replace('#include <skinning_pars_vertex>',`
   uniform float jaw;
   uniform vec4 effort;
   float volume(vec3 v){return exp(-dot(v,v));}
   uniform vec4 rotations[${bones.length}],offsets[${bones.length}];
   vec3 rotateJoint(vec4 q,vec3 p){
    return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);
   }
  `).replace('#include <skinbase_vertex>',`
   vec3 point=position;
   float side=sign(point.x);
   float contraction=point.x>0.?effort.x:effort.y;
   vec3 localPoint=vec3(abs(point.x),point.yz);
   // Sliding blade, deltoid and triceps. The biceps shortens as the
   // elbow folds, while the outer ribcage expands with each breath.
   float blade=volume((localPoint-vec3(.269,.185,.237))/vec3(.106,.193,.176));
   float deltoid=volume((localPoint-vec3(.329,.012,.353))/vec3(.112,.169,.126));
   float triceps=volume((localPoint-vec3(.31,-.162,.231))/vec3(.124,.163,.128));
   float ribs=volume((localPoint-vec3(.30,.031,-.041))/vec3(.128,.21,.255));
   point.x+=side*((.012+.035*contraction)*deltoid+.029*contraction*triceps+.011*effort.w*ribs);
   point.y+=blade*(.013+.047*contraction)-.013*effort.z*triceps;
   point.z+=.025*deltoid*contraction+blade*(.034*effort.z-.026*contraction);
   float chin=jaw*smoothstep(.687,.814,point.z)*(1.-smoothstep(.289,.319,point.y));
   vec2 pivot=vec2(.312,.711);
   float a=chin*.62;
   point.yz=pivot+mat2(cos(a),sin(a),-sin(a),cos(a))*(point.yz-pivot);
   ivec4 joints=ivec4(skinIndex);
   vec4 refQ=rotations[joints.x];
   vec4 r=vec4(0.),d=vec4(0.);
   vec3 linear=vec3(0.);
   for(int j=0;j<4;j++){
    vec4 rot=rotations[joints[j]];
    vec4 off=offsets[joints[j]];
    linear+=skinWeight[j]*(rotateJoint(rot,point)+2.*(rot.w*off.xyz-off.w*rot.xyz+cross(rot.xyz,off.xyz)));
    float w=dot(refQ,rot)<0.?-skinWeight[j]:skinWeight[j];
    r+=w*rot;
    d+=w*off;
   }
   float invLen=inversesqrt(max(.00001,dot(r,r)));
   r*=invLen;
   d*=invLen;
  `).replace('#include <skinnormal_vertex>',`
   objectNormal.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*objectNormal.yz;
   objectNormal+=contraction*(vec3(side*.12,.21,.06)*blade+vec3(side*.09,-.07,.14)*deltoid);
   objectNormal=rotateJoint(r,objectNormal);
   #ifdef USE_TANGENT
    objectTangent=rotateJoint(r,objectTangent);
   #endif
  `).replace('#include <skinning_vertex>',`
   transformed=rotateJoint(r,point)+2.*(r.w*d.xyz-d.w*r.xyz+cross(r.xyz,d.xyz));
   // Give the skin beneath the chest room to fold between the shoulders.
   float muscle=smoothstep(.10,.27,abs(position.x))*(1.-smoothstep(.39,.56,position.z));
   transformed=mix(linear,transformed,.76*muscle);
  `)
 }
 return {apply,update}
}
