import {shoreWalk} from './aachen-route.js'
import {project,route} from './riverbend.js?v=66'
import * as T from './three.module.js'

const {sin,cos,abs,max}=Math
const {smoothstep,lerp}=T.MathUtils

// The two banks, stream bed, ford, vegetation and reflection strip all
// follow the same channel. Both ends pass behind overlapping spurs.
function bend(z){
 return 15*smoothstep(z,24,51)-31*smoothstep(z,54,87)
       +13.35*smoothstep(-z,18.8,26.4)*(1-smoothstep(-z,30.1,38))
       -13*smoothstep(-z,38,62)+25*smoothstep(-z,67,94)
}
export const shore=z=>bend(z)+1.77+.42*sin(.41*z)+.12*sin(1.53*z)
export const farBank=z=>bend(z)+14+2.1*cos(.29*z)+2.8*smoothstep(z,18,29)*sin(.22*z)
export const site={x:-12.65,y:.79,z:-36.8,yaw:.56}
const c=cos(site.yaw),s=sin(site.yaw)
// A second branch leads around the hut to the same trail as the back door.
export const aroundHut=route(new T.CatmullRomCurve3([
 [4.44,12.9],[4.5,9.8],[4.85,6.6],[4.9,2.3],[4.9,-2.7],
 [4.4,-4.45],[2.75,-6.4],[3.1,-8.1],[4.84,-11.2]
].map(([u,v])=>new T.Vector3(site.x+u*c+v*s,0,site.z-u*s+v*c))),32)
export function clearing(x,z,margin=0){
 if(z> -23)return false
 const u=(x-site.x)*c-(z-site.z)*s
 const v=(x-site.x)*s+(z-site.z)*c
 // Leave room to go around the right wall, including the corners
 // where the path joins the front steps and the back door.
 if(u>-.9-margin&&u<5.96+margin&&abs(v)<6.18+margin)return true
 // The headland overlooks the porch. Keep trunks and large rocks
 // clear of that view while allowing grass and litter underneath.
 if(margin>0&&x>-11.5&&x<11&&abs(z+33.1-.12*x)<margin+1.18)return true
 if(v< -3&&v> -10-margin&&abs(u-2.35)<1.74+margin)return true
 return v> -3.6-margin&&v<4.5+margin&&abs(u)<3.6+margin
}
// Beyond the hut the trail stays on the wooded shelf before curving
// back down to the river. The exit puts the player on the descending bend.
export const pass={x:-19.24,z:-64.78}
export function trail(z){
 // The last stretch turns through a stand of spruce, then levels at the lake.
 if(z< -86)return site.x+8.4*smoothstep(-z,86,96)
 const path=.56*sin(.35*z)-.24-8*smoothstep(-z,24,41)+.82*bend(max(0,z))
 if(z< -18&&z> -32.5){
  // Approximate centre for distributing the understory along the banks.
  const river=-.22+2.58*smoothstep(-z,18,22.8)+9.68*smoothstep(-z,22,26.5)
  return lerp(river,site.x+(z-site.z)*s/c,smoothstep(-z,29.7,32.5))
 }
 const front=lerp(path,site.x+(max(z,site.z)-site.z)*s/c,smoothstep(-z,29.4,34))
 const behind=site.x+1.8/c+(z-site.z)*s/c
 const along=max(0,z-pass.z)
 const shelf=pass.x+.245*along+.52*sin(.46*along)
 const approach=lerp(behind,shelf,smoothstep(-z,41.6,44.8))
 return lerp(front,approach,smoothstep(-z,37,40)*(1-smoothstep(-z,-pass.z,77)))
}
export function trailDistance(x,z){
 const main=mainDistance(x,z)
 if(z< -95&&z> -105&&x> -40&&x< -4)return Math.min(main,shoreWalk.project(x,z))
 return z< -24&&z> -52&&x<4&&x> -21?Math.min(main,aroundHut.project(x,z)):main
}
function mainDistance(x,z){
 const direct=abs(x-trail(z))
 if(z>=-15.35||z<=-39||x< -22||x>23)return direct
 const transition=smoothstep(-z,15.35,17)*(1-smoothstep(-z,36.8,39))*
  smoothstep(x,-22,-17)*(1-smoothstep(x,19,23))
 return transition===1?project(x,z):lerp(direct,project(x,z),transition)
}

// The beach and the shallows share one contour, in world metres.
export const beach=x=>-103.8+.66*sin(.53*x)+1.18*sin(.22*x)+.22*sin(1.5*x)
export function ground(x,z,offTrail=trailDistance(x,z)){
 if(z<=-106.5)return -3
 const edge=max(shore(z)-x,x-farBank(z))
 const shallows=smoothstep(abs(z-12.6-.55*sin(x*.44)),1.9,3.8)
 const path=trail(z)
 const wild=smoothstep(offTrail,.65,2.7)
 const bluff=smoothstep(abs(z),26,58)*smoothstep(edge,1.3,11)
 // Past the clearing, let the trail climb a gently graded shelf.
 // Blending the bluff down to zero under the path dug a vertical trench.
 const climbing=smoothstep(-z,23,36)*smoothstep(shore(z)-x,.35,3.8)
 const hill=max(0,edge-6)*(.27+.085*cos(z*.31))+
   bluff*(3.7+1.43*cos(z*.25+x*.22)+.87*sin(x*.47))
 const shelf=.86*smoothstep(-z,25,42)+.24*max(0,path-x-1.1)
 let rise=lerp(wild*hill,shelf,climbing*(1-smoothstep(offTrail,2,14)))
 if(z< -80&&x<shore(z)){
  // Roll the hillside down towards the stream. Keep the path level until
  // Bagh is clear of the player, then let it climb to the skyline.
  const crest=.73*smoothstep(-z,86,92)
  const folds=.32*cos(.62*x+.3*z)+.25*sin(.84*x-.28*z)
  const bank=(1.69+folds)*smoothstep(offTrail,1.2,6.4)+.13*max(0,path-x-4)
  const riseAtBend=.86+crest+bank
  const west=smoothstep(-x,14,26)*smoothstep(-z,80,92)
  rise=lerp(rise,riseAtBend,smoothstep(-z,80,91)*smoothstep(edge,.6,5)*(1-smoothstep(offTrail,11,22)))
  rise=lerp(rise,4.7+folds+.8*cos(x*.42-z*.65)+.21*max(0,z+91),west)
 }
 if(z< -18&&z> -39&&x> -19){
  // Preserve the height of the ambush clearing. Beyond it, a wooded
  // shoulder of the hill conceals the cottage until the river turns.
  const apron=smoothstep(-z,18,22)*(1-smoothstep(-z,34,39))*smoothstep(x,-19,-12)
  // Overlapping rounded shoulders keep the higher ground well uphill
  // from the trail. Low folds carry through to the ferns at its edges.
  const terrace=.84*smoothstep(-z,22,33)*smoothstep(edge,.3,2.4)
  const knoll=(cx,cz,w,d)=>Math.exp(-1*((x-cx)/w)**2-((z-cz)/d)**2)
  const ridge=3.84*knoll(-7.55,-25.4,5.55,4.42)+2.2*knoll(-.68,-26.9,5.85,3.4)
  const spur=.46*knoll(.02,-33.55,4.5,4.15)+1.07*knoll(5.72,-27.7,3.7,4.2)
  const apronHeight=smoothstep(offTrail,.36,3.78)
  const hollow=1-.99*knoll(-3.65,-22.57,3.3,2.18)
  const hillside=terrace+(ridge*hollow+spur)*apronHeight
  rise=lerp(rise,hillside,apron*(1-smoothstep(offTrail,4,12))*smoothstep(edge,.06,.82))
 }
 if(z< -90){
  const d=z-beach(x)
  const bank=.15*d+.52*smoothstep(d,3,10)+smoothstep(offTrail,2,9)*smoothstep(d,0,8)*(1.5+.57*cos(x*.7))
  const gravel=.034*sin(x*3+z)+.026*cos(x*6-z*2)
  const sand=bank-.22+gravel-1.92*smoothstep(-d,0,2.6)
  const blend=smoothstep(-z,90,98)
  // Join the river through a narrow inlet on the eastern shore.
  rise=lerp(rise,sand,blend)
  if(blend===1)return sand-.87*smoothstep(-edge,0,1.2)
 }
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
 const strip=new T.PlaneGeometry(1,244,1,976).translate(0,26,0)
 const pos=strip.attributes.position,edges=[]
 for(let i=0;i<pos.count;i++){
  const row=pos.getY(i),z=-row-.13*max(0,row-100)**2
  const width=smoothstep(row,90,98)*64+smoothstep(row,98,149)*415
  const left=shore(z)-width,right=farBank(z)+width
  pos.setY(i,-z)
  pos.setX(i,i%2?right+.65:left-.65)
  edges.push(left,right)
 }
 strip.setAttribute('banks',new T.Float32BufferAttribute(edges,2))
 return strip
}
