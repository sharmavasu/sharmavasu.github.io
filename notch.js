// Dimensions in mm. The brace runs along X. The post leans towards -X
// as it rises in Y. Its actual surface, not a drawn outline, defines the cut.
export const spec={radius:20,wall:2,diameter:52,lean:24,length:860,tolerance:.5}
export function cut(y,z,diameter,lean){
 const angle=lean*Math.PI/180
 return -(Math.sqrt(Math.max(0,diameter**2/4-z*z))+y*Math.sin(angle))/Math.cos(angle)
}
export function assess(diameter,lean){
 let excess=0,gap=0
 for(const r of [spec.radius,spec.radius-spec.wall]){
  for(let i=0;i<180;i++){
   const a=i*Math.PI/90,y=r*Math.cos(a),z=r*Math.sin(a)
   const delta=cut(y,z,diameter,lean)-cut(y,z,spec.diameter,spec.lean)
   excess=Math.max(excess,delta)
   gap=Math.max(gap,-delta)
  }
 }
 const error=Math.max(excess,gap)
 return {excess,gap,error,fits:error<=spec.tolerance}
}

// Continuous outer wall, machined lip and inside bore. Reuse the same
// vertices as the player moves a control, including on the fitted chassis.
export function tubeGeometry(T){
 const g=new T.BufferGeometry(),segments=128
 const p=new T.Float32BufferAttribute(new Float32Array(segments*3*6),3)
 const index=[],shades=[]
 for(let i=0;i<segments;i++){
  for(const value of [.8,.8,1,1,.13,.13])shades.push(value,value,value)
  const a=i*6,b=(i+1)%segments*6
  for(const j of [0,2,4])index.push(a+j,b+j,b+j+1,a+j,b+j+1,a+j+1)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 g.setAttribute('position',p);g.setIndex(index)
 function shape(diameter,lean){
  for(let i=0;i<segments;i++){
   const a=i*2*Math.PI/segments,c=Math.cos(a),s=Math.sin(a)
   for(let j=0;j<6;j++){
    const r=j<3?spec.radius:spec.radius-spec.wall
    const y=c*r,z=s*r
    const x=j===0||j===5?-spec.length+Math.sqrt((spec.diameter/2)**2-z*z):cut(y,z,diameter,lean)
    p.setXYZ(i*6+j,x/1000,y/1000,z/1000)
   }
  }
  p.needsUpdate=true
  g.computeVertexNormals()
  g.computeBoundingSphere()
 }
 shape(spec.diameter,spec.lean)
 return {geometry:g,shape}
}
