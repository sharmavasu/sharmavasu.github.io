import * as T from './three.module.js'
import {grain,canvasMap} from './fabrication.js?v=48'

const {sin,cos,PI}=Math
const tau=PI*2
// Leaf sprays share a cutout atlas. Randomise the lightness of whole
// branches to keep the undersides of the crowns in deep shade.
function spray(){
 const rand=grain(158)
 return canvasMap(384,384,c=>{
  c.translate(192,365)
  function branch(x,y,a,length,depth){
   const dx=length*sin(a),dy=-length*cos(a)
   c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy)
   c.lineWidth=depth*1.8;c.strokeStyle='#765e39';c.stroke()
   for(let i=0;i<7;i++){
    const t=.29+i*.113,u=x+t*dx,v=y+t*dy
    const b=a+(i%2?1:-1)*(.54+rand()*.61)
    if(depth>1){branch(u,v,b,length*(.27+rand()*.23),depth-1);continue}
    c.save();c.translate(u,v);c.rotate(b)
    c.scale(.64+rand()*.8,.77+rand()*.77)
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-15,-15,1,-28);c.quadraticCurveTo(16,-13,0,0)
    c.fillStyle='hsl('+(64+rand()*29)+' 46% '+(23+rand()*32)+'%)';c.fill()
    c.strokeStyle='#eee97888';c.lineWidth=.8;c.beginPath();c.moveTo(0,0);c.lineTo(1,-22);c.stroke()
    c.restore()
   }
  }
  branch(0,0,.08,218,3);branch(-2,-4,-.4,215,3)
 })
}
export function crowns(capacity){
 const map=spray()
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),
  new T.MeshLambertMaterial({map,alphaTest:.41,side:T.DoubleSide}),capacity)
 mesh.count=0
 mesh.castShadow=mesh.receiveShadow=true
 const obj=new T.Object3D(),rand=grain(946)
 function cluster(x,y,z,r,n){
  for(let j=0;j<n;j++){
   const a=rand()*tau,k=rand()**.38,b=rand()*2-1,t=Math.sqrt(1-b*b)
   obj.position.set(x+r*k*t*sin(a),y+b*r*k*.83,z+r*k*t*cos(a))
   obj.rotation.set(-.65+rand()*1.3,a+rand()-.5,rand()*tau,'YXZ')
   obj.scale.setScalar(r*(.46+rand()*.65))
   obj.updateMatrix()
   const f=(.61+rand()*.61)*(.84+.28*b)
   mesh.setColorAt(mesh.count,new T.Color(f,f*.95,f*.74))
   mesh.setMatrixAt(mesh.count++,obj.matrix)
  }
 }
 return {mesh,cluster}
}
