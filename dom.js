// An interpretation of the Dom, scaled to the pedestrian square.
// The octagon, slate lantern, Gothic choir and west tower share a masonry scan.
import * as T from './three.module.js'
import {kit,canvasMap,grain,steel} from './fabrication.js?v=48'
const {sin,cos,PI}=Math
const tau=2*PI
function glass(){
 const rand=grain(164)
 const map=canvasMap(384,768,(c,w,h)=>{
  const palette=['#535f72','#353b4f','#657686','#484556','#305575','#867060','#495363']
  c.fillStyle='#14191d';c.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=16)for(let x=0;x<w;x+=16){
   const u=x+(y%32?8:0)
   c.fillStyle=palette[Math.floor(rand()*palette.length)]
   c.beginPath();c.moveTo(u,y-7);c.lineTo(u+7,y);c.lineTo(u,y+7);c.lineTo(u-7,y);c.fill()
   c.fillStyle=rand()>.5?'#535557':'#494651'
   c.fillRect(u+5,y+5,7,7)
  }
  for(let i=0;i<w;i+=48){
   c.fillStyle='#191d22';c.fillRect(i,0,3,h)
   for(let y=24;y<h;y+=96){
    c.fillStyle=rand()>.5?'#91533c':'#34548a'
    c.beginPath();c.arc(i+24,y,11,0,tau);c.fill()
   }
  }
  for(let j=0;j<h;j+=96){c.fillStyle='#19191b';c.fillRect(0,j,w,4)}
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 return steel(0xbac8d9,.2,.22,{map,emissive:0x111823,emissiveMap:map,side:T.DoubleSide})
}
export async function cathedral({root,stone,stoneN,wood}){
 const loader=new T.TextureLoader()
 const [ashlar,rough,slate]=await Promise.all(['town/old_stone_wall_02_diff','town/old_stone_wall_02_nor_gl','town/slate'].map(async(name,i)=>{
  try{
   const m=await loader.loadAsync('aachen/'+name+'.webp')
   m.wrapS=m.wrapT=T.RepeatWrapping
   m.anisotropy=4
   if(i!==1)m.colorSpace=T.SRGBColorSpace
   return m
  }catch{return [stone,stoneN,stone][i]}
 }))
 const church=new T.Group()
 root.add(church)
 church.position.set(-.36,1.65,-102)
 const {add,box,pipe,line,plate,finish}=kit(church)
 const wall=steel(0xc1c7c8,.01,.92,{map:ashlar,normalMap:rough})
 const trim=steel(0xe9e4dc,.02,.85,{map:ashlar,normalMap:rough})
 const lead=steel(0x809fc7,.12,.48,{map:slate,emissive:0x020712})
 const copper=steel(0x729397,.28,.54)
 const gold=steel(0xffcf60,.24,.28,{emissive:0x73400b})
 const black=steel(0x29282a,.14,.64)
 const oak=steel(0x54443b,.02,.72,{map:wood})
 const panes=glass()
 function drum(mat,x,z,y,h,r,top=r,n=8){
  const g=new T.CylinderGeometry(top,r,h,n,1,false,-PI/n)
  g.computeVertexNormals()
  add(g,mat,x,y+h/2,z)
 }
 function cross(x,z,y,k){
  pipe(gold,[x,y,z],[x,y+2*k,z],.057*k,7)
  pipe(gold,[x-.51*k,y+1.38*k,z],[x+.51*k,y+1.38*k,z],.056*k,7)
  add(new T.SphereGeometry(.21*k,10,8),gold,x,y+.36*k,z)
 }
 function pinnacle(x,z,y,k){
  drum(trim,x,z,y,.96*k,.25*k,.25*k,4)
  drum(trim,x,z,y+.93*k,.13*k,.31*k,.31*k,4)
  drum(lead,x,z,y+1.06*k,1.95*k,.28*k,.02,8)
  drum(gold,x,z,y+3*k,.22*k,.04*k,.02,6)
 }
 function lancet(x,z,y,w,h,yaw=0,door=false){
  const X=(a,b)=>[x+a*cos(yaw)+b*sin(yaw),z-a*sin(yaw)+b*cos(yaw)]
  const at=(u,v,b)=>{const [xx,zz]=X(u,b);return [xx,y+v,zz]}
  const block=(m,u,v,b,W,H,D)=>box(m,...at(u,v,b),W,H,D,0,yaw)
  const t=w*.073,r=w*.5,base=h-.72*w
  const arch=u=>base+.72*w*Math.sqrt(1-Math.abs(u/r))*(1-.29*Math.abs(u/r))
  const material=door?oak:panes
  const outline=[]
  for(let j=0;j<=16;j++){
   const u=-r+w*j/16,b=arch(u)
   outline.push(at(u,b,.138))
   if(j===0)continue
   const a=u-w/16
   plate(material,[at(a,0,.064),at(u,0,.064),at(u,b,.064),at(a,arch(a),.064)],
    [(j-1)/16,0,j/16,0,j/16,b/w*.5,(j-1)/16,arch(a)/w*.5])
  }
  const a=outline.slice(0,9),b=outline.slice(8)
  for(const curve of [a,b])line(trim,curve,t*.82,9,6)
  for(const sign of [-1,1]){
   block(trim,sign*r,base/2,.14,t*1.66,base,.24)
   block(black,sign*(r-t),base/2,.096,t*.5,base,.072)
   block(trim,sign*r,base,.146,t*2.1,t,.31)
  }
  if(door){
   for(let j=-4;j<=4;j++)block(black,j*w/10,base*.49,.1,.024,base*.97,.04)
   for(const side of [-1,1])for(let i=1;i<4;i++)block(black,side*w*.3,base*i/4,.125,w*.31,.095,.045)
   block(trim,0,base,.15,w,t,.23)
   for(const sign of [-1,1])add(new T.TorusGeometry(.072,.016,5,12),gold,...at(sign*.125,1.04,.17),0,yaw)
  }else{
   for(let j=-1;j<2;j++){
    const u=j*w*.224
    block(trim,u,base/2,.125,t*.45,base,.092)
    for(const sign of [-1,1])line(trim,[at(u,base,.12),at(u+sign*r*.05,base+w*.12,.12),at(u+sign*r*.225,base+w*.225,.12)],.016*w,6,6)
   }
   add(new T.TorusGeometry(w*.109,w*.017,6,16),trim,...at(0,base+w*.374,.13),0,yaw)
   if(w>2.15){
    for(const side of [-1,1]){
     add(new T.TorusGeometry(w*.067,w*.014,6,16),trim,...at(side*w*.212,base+w*.136,.14),0,yaw)
     line(trim,[at(side*w*.316,base,.112),at(side*w*.24,base+w*.275,.117),at(0,base+w*.575,.119)],.015*w,9,5)
    }
   }
   for(let j=1;j<base/1.29;j++)block(black,0,j*1.29,.097,w,.044,.049)
  }
  block(trim,0,0,.135,w*1.28,t,.42)
 }
 // Stepped westwork and two buttressed levels of paired belfry openings.
 const tower=10.36
 for(const [y,h,w] of [[0,11.7,6.92],[11.7,6.6,6.26],[18.3,6.25,5.66]]){
  box(wall,tower,y+h/2,1.47,w,h,w)
  for(const [dy,depth] of [[0,.54],[.24,.21],[h-.32,.44],[h-.13,.71]]){
   box(trim,tower,y+dy,1.47,w+depth,.17,w+depth)
  }
  for(const s of [-1,1]){
   for(const q of [-1,1]){
    const x=tower+s*(w/2-.15),z=1.47+q*(w/2-.15)
    box(wall,x,y+h/2,z,.81,h,.83)
    for(let j=1;j<h/2.12;j++)box(trim,x,y+j*2.12,z,.94,.158,.96)
    if(y>17)pinnacle(x,z,y+h,1.67)
   }
   if(y>0){
    lancet(tower+s*w*.204,1.47+w/2,y+.76,w*.254,h-1.55)
    lancet(tower+s*w/2,1.47,y+.76,w*.31,h-1.55,s*PI/2)
   }
  }
 }
 lancet(tower,4.93,.54,3.48,6.25,0,true)
 for(let j=0;j<4;j++)box(trim,tower,.066+j*.138,5.32-j*.125,5.4-j*.12,.139,1.58-j*.235)
 // Gilded astronomical dial with relief hands and hour markers.
 const dial=canvasMap(512,512,c=>{
  c.translate(256,256)
  c.fillStyle='#1d292c';c.fillRect(-256,-256,512,512)
  c.strokeStyle=c.fillStyle='#e9c387';c.lineWidth=6
  for(const r of [168,232,249]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
  c.font='bold 39px Georgia';c.textAlign='center'
  for(const label of 'XII I II III IV V VI VII VIII IX X XI'.split(' ')){
   c.fillText(label,0,-188);c.rotate(PI/6)
  }
  for(const [a,b] of [[-.87,120],[1.07,175]]){
   c.save();c.rotate(a);c.fillRect(-7,-b,14,b+34);c.restore()
  }
  c.beginPath();c.arc(0,0,20,0,tau);c.fill()
 })
 add(new T.CircleGeometry(1.72,48),steel(0xffffff,.02,.63,{map:dial}),tower,9,5)
 add(new T.TorusGeometry(1.77,.106,7,48),trim,tower,9,5)
 drum(lead,tower,1.47,24.45,2.55,3.92,2.42)
 drum(lead,tower,1.47,27,14.42,2.42,.059)
 for(let i=0;i<8;i++){
  const a=(i+.5)*PI/4
  pipe(copper,[tower+sin(a)*2.42,27,1.47+cos(a)*2.42],[tower,41.44,1.47],.069,5,.017)
 }
 cross(tower,1.47,41.36,1.14)
 // Octagonal drum under a curved slate cap and copper lantern.
 // The elevated gallery reads against the sky between tower and octagon.
 for(const height of [16.93,18.54,20.75]){
  box(trim,6.65,height,1.2,4.1,.21,1.88)
  for(let j=0;j<5;j++)box(wall,5.47+j*.62,height+.35,2,.13,.71,.15)
 }
 box(lead,6.69,21.14,1.2,4.1,.64,1.73)
 const x=0,z=-.45
 drum(wall,x,z,0,12.5,7.42,7.42,16)
 drum(lead,x,z,12.5,3.3,7.69,5.6,16)
 drum(wall,x,z,14.8,6.52,5.89)
 for(const y of [15.8,16.01,20.81,21.26])drum(trim,x,z,y,.21,6.12)
 for(let i=0;i<8;i++){
  const a=i*PI/4
  lancet(x+5.45*sin(a),z+5.45*cos(a),16.24,2.15,4.16,a)
 }
 const cap=[[21.38,6.34],[22,6.1],[23,5.95],[24,5.76],[25,5.34],[26,4.65],[26.9,3.36],[27.5,1.46]]
 for(let j=1;j<cap.length;j++){
  const [y,r]=cap[j-1],[top,v]=cap[j]
  drum(lead,x,z,y,top-y,r,v)
  for(let i=0;i<8;i++){
   const a=(i+.5)*PI/4
   pipe(copper,[x+r*sin(a),y,z+r*cos(a)],[x+v*sin(a),top,z+v*cos(a)],.068,6)
  }
 }
 // Open lantern and triangular gables at the foot of the cupola.
 for(let i=0;i<8;i++){
  const a=i*PI/4,s=sin(a),c=cos(a)
  const at=(u,y,r)=>[x+r*s+u*c,y,z+r*c-u*s]
  pipe(copper,at(0,27.5,1.04),at(0,29.35,1.04),.093,6)
  const left=at(-1.81,21.45,5.91),right=at(1.81,21.45,5.91),tip=at(0,24.32,5.91)
  plate(trim,[left,right,tip,tip])
  for(const p of [left,right])pipe(lead,p,tip,.125)
  for(const offset of [-.51,.51])add(new T.PlaneGeometry(.49,.86),panes,...at(offset,22.14,5.94),0,a)
  add(new T.CircleGeometry(.31,16),black,...at(0,23.02,5.95),0,a)
  for(let j=-2;j<=2;j++)box(trim,...at(j*.79,20.64,5.52),.087,.72,.22,0,a)
 }
 drum(copper,x,z,27.5,.19,1.38)
 drum(lead,x,z,29.3,.36,1.42,1.33)
 drum(copper,x,z,29.66,1.21,1.33,.16)
 cross(x,z,30.84,.87)
 // The long choir lies east of the octagon (left when seen from the Katschhof).
 // A faceted apse closes the row of tall glass bays beneath a hipped roof.
 const choir=22.4
 box(wall,-10.2,choir/2,0,13,choir,9.5)
 drum(wall,-16.7,0,0,choir,5.14)
 drum(lead,-16.7,0,choir,6.23,5.37,.06)
 for(const side of [-1,1]){
  plate(lead,[[-16.7,choir,side*4.96],[-3.4,choir,side*4.96],[-4.6,28.63,0],[-16.7,28.63,0]])
  for(let i=0;i<14;i++){
   const cx=-16.7+i*.91
   pipe(copper,[cx,choir,side*4.96],[cx,28.65,0],.035,5)
   pinnacle(cx,0,28.63,.12)
  }
 }
 cross(-16.7,0,28.58,.76)
 function buttress(cx,cz,a){
  const s=sin(a),c=cos(a)
  for(let i=0;i<4;i++){
   const w=.91-i*.12,d=2.13-i*.31
   box(wall,cx+s*.28,2.8+i*5.6,cz+c*.28,w,5.6,d,0,a)
   box(trim,cx+s*.28,5.5+i*5.6,cz+c*.28,w+.18,.2,d+.19,0,a)
  }
  pinnacle(cx+s*.27,cz+c*.27,choir,.88)
 }
 for(let i=0;i<3;i++){
  const cx=-17.97+i*4.19
  lancet(cx+2.095,4.755,3.5,3.48,18.31)
  buttress(cx,4.76,0)
  for(let j=0;j<8;j++)box(trim,cx+j*.52,22.81,4.93,.09,.82,.14)
 }
 box(trim,-11.67,23.23,4.93,12.98,.115,.18)
 for(let i=1;i<=3;i++){
  const a=-i*PI/4,b=a-PI/8
  lancet(-16.7+4.76*sin(a),4.76*cos(a),3.5,3.19,18.42,a)
  buttress(-16.7+5.14*sin(b),5.14*cos(b),b)
 }
 // North chapels step forward into the square, leaving the dome visible.
 for(const [cx,cz,r,h] of [[-4.7,7.01,3.63,11.52],[10.5,6.86,3.34,12.61]]){
  drum(wall,cx,cz,0,h,r)
  drum(trim,cx,cz,h-.3,.29,r+.23)
  for(const y of [.32,4.74,4.94,h-.68])drum(trim,cx,cz,y,.148,r+.22)
  drum(lead,cx,cz,h,h*.37,r+.26,.08)
  cross(cx,cz,h*1.37,.51)
  for(let i=-2;i<=2;i++){
   const a=i*PI/4,b=a+PI/8
   const u=cx+.924*r*sin(a),v=cz+.924*r*cos(a)
   lancet(u,v,.63,r*.49,3.73,a,i===0&&cx<0)
   lancet(u,v,5.27,r*.49,h-6.25,a)
   const bx=cx+r*sin(b),bz=cz+r*cos(b)
   box(wall,bx,h*.5,bz,.48,h,1,0,b)
   for(let j=1;j<h/3.25;j++)box(trim,bx,j*3.25,bz,.59,.148,1.1,0,b)
   pinnacle(bx,bz,h,.73)
  }
 }
 // Two-storey chapel front, with an inset portal and paired lancets.
 box(wall,4.33,5.49,7.35,10.4,10.98,6.28)
 for(const cx of [-.78,1.31,3.39,7.45,9.44]){
  box(wall,cx,5.46,10.82,.51,10.9,.92)
  for(const y of [.8,4.94,8.87,10.45])box(trim,cx,y,10.91,.61,.2,1.07)
  pinnacle(cx,10.92,10.71,.54)
 }
 for(const cx of [.25,5.42]){
  box(wall,cx,12.11,9.3,.82,1.02,.89)
  lancet(cx,9.76,11.82,.47,.72)
  drum(lead,cx,9.31,12.6,.87,.75,0,4)
 }
 for(const side of [-1,1]){
  box(lead,4.33,12.24,7.35+side*1.7,10.94,.22,4.4,side*.65)
  box(trim,4.33,side>0?10.92:.33,10.52,10.84,.32,.62)
 }
 for(const cx of [.24,2.34,8.44]){
  for(const y of [1.02,5.93])lancet(cx,10.51,y,1.28,4.15)
  box(trim,cx-1,5.29,10.63,.32,10.56,.53)
 }
 lancet(5.43,10.51,1.01,3.3,9.47)
 for(let j=0;j<4;j++)box(trim,1.8,.063+j*.126,11.66-j*.29,20.5-j*.86,.146,1.2)
 finish()
 const materials={wall,trim,lead,copper,gold,black,oak,panes}
 projectStone(church,materials)
 return materials
}
export function projectStone(church,{wall,trim,lead,copper}){
 // Project stone at a constant metre scale on towers, buttresses and cornices.
 for(const mesh of church.children){
  const {material:m,geometry:g}=mesh
  if(![wall,trim,lead,copper].includes(m))continue
  const {position:p,normal:n,uv}=g.attributes
  const size=m===wall?2.68:m===lead?3:1.76
  for(let j=0;j<p.count;j++){
   const side=Math.abs(n.getX(j))>Math.abs(n.getZ(j))
   uv.setXY(j,(side?p.getZ(j):p.getX(j))/size,(Math.abs(n.getY(j))>.77?(side?p.getX(j):p.getZ(j)):p.getY(j))/size)
  }
 }
}
