import * as T from './three.module.js'

// Model dimensions here are relative to the skull pivot. The lower teeth
// and tongue rotate around the same hinge used to deform the chin.
export function muzzle(head){
 const mouth=new T.Group(),lower=new T.Group(),upper=new T.Group()
 mouth.position.set(0,-.143,.116)
 mouth.add(lower,upper)
 head.add(mouth)
 const incisors=new T.MeshStandardMaterial({color:0x937c63,roughness:.58})
 const enamel=new T.MeshStandardMaterial({color:0xc4ac88,vertexColors:true,roughness:.51})
 const gums=new T.MeshStandardMaterial({color:0x522425,roughness:.44})
 const pink=new T.MeshStandardMaterial({color:0x88434c,roughness:.42})
 const deep=new T.MeshStandardMaterial({color:0x260e13,roughness:.91})
 function bulb(parent,material,x,y,z,w,h,d){
  const mesh=new T.Mesh(new T.SphereGeometry(1,24,16),material)
  mesh.position.set(x,y,z)
  mesh.scale.set(w,h,d)
  parent.add(mesh)
  return mesh
 }
 const throat=bulb(mouth,deep,0,0,.167,.086,.057,.03)
 bulb(lower,gums,0,-.001,.164,.07,.012,.033)
 bulb(lower,pink,0,.007,.168,.043,.014,.033)
 bulb(upper,gums,0,.002,.173,.071,.011,.023)
 for(const side of [-1,1]){
  for(const top of [true,false]){
   const sign=top?-1:1,h=top?.052:.027
   const points=[[-.001,.011],[.006,.0115],[.019,.009],[.032,.0065],[.047,.003],[.052,.0004]]
   const profile=points.map(([y,x])=>new T.Vector2(x,y))
   const g=new T.LatheGeometry(profile,16)
   const p=g.attributes.position
   const tones=[]
   for(let i=0;i<p.count;i++){
    const t=p.getY(i)/.052
    p.setZ(i,p.getZ(i)-.012*t*t)
    const light=(.27+.77*T.MathUtils.smoothstep(t,.08,.59))*(.81+15*p.getZ(i))
    tones.push(light,light,light*.96)
   }
   g.setAttribute('color',new T.Float32BufferAttribute(tones,3))
   g.computeVertexNormals()
   const tooth=new T.Mesh(g,enamel)
   tooth.position.set(side*(top?.054:.041),0,top?.187:.183)
   tooth.scale.setScalar(h/.052)
   tooth.rotation.set(0,0,(top?Math.PI:0)+side*.095)
   const parent=top?upper:lower
   parent.add(tooth)
   for(let i=0;i<3;i++)bulb(parent,incisors,side*(.005+i*.010),sign*.003,.191-i*.002,.0055,.0055+i*.0007,.004)
  }
 }
 mouth.visible=false
 return amount=>{
  mouth.visible=amount>.19
  const angle=amount*.62
  lower.rotation.x=angle
  upper.scale.y=Math.min(1,amount*1.34)
  lower.scale.y=Math.min(1,amount*1.34)
  throat.position.y=-.084*Math.sin(angle)
  throat.position.z=.17-.018*amount
  throat.scale.y=.098*Math.sin(angle)+.005
 }
}
