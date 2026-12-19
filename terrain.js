import * as T from './three.module.js'

const {sin,cos,abs,max}=Math
const {smoothstep,lerp}=T.MathUtils

// The two banks, stream bed, ford, vegetation and reflection strip all
// follow the same channel. Both ends pass behind overlapping spurs.
function bend(z){
 return 15*smoothstep(z,24,51)-31*smoothstep(z,54,87)
       -13*smoothstep(-z,38,62)+25*smoothstep(-z,67,94)
}
export const shore=z=>bend(z)+1.77+.42*sin(.41*z)+.12*sin(1.53*z)
export const farBank=z=>bend(z)+14+2.1*cos(.29*z)+2.8*smoothstep(z,18,29)*sin(.22*z)
export const site={x:-12.65,y:.79,z:-36.8,yaw:.56}
const c=cos(site.yaw),s=sin(site.yaw)
export function clearing(x,z,margin=0){
 if(z> -23)return false
 const u=(x-site.x)*c-(z-site.z)*s
 const v=(x-site.x)*s+(z-site.z)*c
 if(v< -3&&v> -10-margin&&abs(u-2.35)<1.74+margin)return true
 return v> -3.6-margin&&v<4.5+margin&&abs(u)<3.6+margin
}
// Beyond the hut the trail stays on the wooded shelf before curving
// back down to the river. The exit puts the player on the descending bend.
export const pass={x:-19.24,z:-64.78}
export function trail(z){
 const path=.56*sin(.35*z)-.24-8*smoothstep(-z,24,41)+.82*bend(max(0,z))
 const front=lerp(path,site.x+(max(z,site.z)-site.z)*s/c,smoothstep(-z,29.4,34))
 const behind=site.x+1.8/c+(z-site.z)*s/c
 const along=max(0,z-pass.z)
 const shelf=pass.x+.245*along+.52*sin(.46*along)
 const approach=lerp(behind,shelf,smoothstep(-z,41.6,44.8))
 return lerp(front,approach,smoothstep(-z,37,40)*(1-smoothstep(-z,-pass.z,77)))
}
export function ground(x,z){
 const edge=max(shore(z)-x,x-farBank(z))
 const shallows=smoothstep(abs(z-12.6-.55*sin(x*.44)),1.9,3.8)
 const path=trail(z),offTrail=abs(x-path)
 const wild=smoothstep(offTrail,.65,2.7)
 const bluff=smoothstep(abs(z),26,58)*smoothstep(edge,1.3,11)
 // Past the clearing, let the trail climb a gently graded shelf.
 // Blending the bluff down to zero under the path dug a vertical trench.
 const climbing=smoothstep(-z,23,36)*smoothstep(shore(z)-x,.35,3.8)
 const hill=max(0,edge-6)*(.27+.085*cos(z*.31))+
   bluff*(3.7+1.43*cos(z*.25+x*.22)+.87*sin(x*.47))
 const shelf=.86*smoothstep(-z,25,42)+.24*max(0,path-x-1.1)
 const rise=lerp(wild*hill,shelf,climbing*(1-smoothstep(offTrail,2,14)))
 const height=rise+.034*sin(z*1.5+x)+.024*sin(x*5-z*2)+wild*(.12*sin(x*2.2+z)*cos(z*1.3)+
   .38*sin(x*.8)*sin(z*.63)*smoothstep(edge,4,9)*(1-.7*climbing))
   -(.31+.64*shallows)*smoothstep(-edge,-.32,1.25)
 if(z< -26){
  const dx=x-site.x,dz=z-site.z
  const border=max(abs(dx*c-dz*s)-3.25,abs(dx*s+dz*c)-3.45)
  if(border<5.2)return lerp(site.y,height,smoothstep(border,0,5.2))
 }
 return lerp(height,-.342+.02*sin(x*5+z*3),smoothstep(-edge,.05,.8)*(1-shallows))
}

export function waterGeometry(){
 const strip=new T.PlaneGeometry(1,192,1,768)
 const pos=strip.attributes.position,edges=[]
 for(let i=0;i<pos.count;i++){
  const z=-pos.getY(i),left=shore(z),right=farBank(z)
  pos.setX(i,i%2?right+.65:left-.65)
  edges.push(left,right)
 }
 strip.setAttribute('banks',new T.Float32BufferAttribute(edges,2))
 return strip
}
