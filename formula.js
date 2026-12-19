import {livery} from './buggy.js?v=48'
import * as T from './three.module.js'
import {kit,bodyShell,steel,sidewall,rubberMap} from './fabrication.js?v=48'

const {PI,cos,sin}=Math

// Open-wheel single seater. X points towards the nose, Y is vertical.
export function formulaCar(){
 const root=new T.Group()
 const {add,plate,box,line,pipe,ring,finish}=kit(root)
 const carbon=steel(0x10151b,.37,.32),black=steel(0x080a0c,.12,.54)
 const paint=steel(0xe8480b,.31,.23),alloy=steel(0xafb4b2,.84,.26),rim=steel(0xb7babc,.79,.33)
 const white=steel(0xfaf5eb,.2,.35),red=steel(0xbc2612,.28,.38)
 const decal=steel(0xffffff,.24,.36,{map:livery('21')})
 const tyre=steel(0x242429,.01,.77,{map:rubberMap()})
 const [letters,ink]=sidewall('FORMULA',.253,'#eee3ca')
 box(carbon,-.13,.069,0,1.76,.035,1.044)
 add(bodyShell([[-1.02,.245,0,.078,.175],[-.69,.247,0,.174,.248],[-.4,.239,0,.182,.306],[.27,.228,0,.155,.295],[.74,.222,0,.089,.153]]),carbon)
 add(bodyShell([[.18,.321,0,.166,.263],[.29,.33,0,.176,.27],[.53,.332,0,.15,.191],[.93,.314,0,.105,.123],[1.276,.239,0,.062,.105],[1.389,.213,0,.048,.094],[1.415,.208,0,.031,.074]]),carbon)
 add(bodyShell([[-1.07,.429,0,.105,.097],[-.92,.449,0,.166,.145],[-.67,.491,0,.259,.199],[-.52,.526,0,.302,.224],[-.388,.506,0,.298,.235]]),paint)
 add(bodyShell([[-.38,.53,0,.187,.2],[-.32,.538,0,.192,.204],[-.24,.358,0,.085,.194],[.13,.315,0,.076,.197]]),black)
 line(carbon,[[-.44,.37,-.262],[-.48,.928,-.148],[-.48,1.011,-.089],[-.48,1.016,.089],[-.48,.928,.148],[-.44,.37,.262]],.023,48)
 box(black,-.408,.705,0,.098,.19,.197,0,0,.12)
 ring(black,.092,.484,0,.112,.016,0,PI/2,-.26)
 pipe(alloy,[.36,.316,0],[.092,.484,0],.018)
 for(const s of [-1,1]){
  const mirror=s<0?[1,0,0,0,0,1,1,1]:undefined
  add(bodyShell([[-.765,.224,s*.314,.083,.093],[-.506,.239,s*.37,.143,.141],[-.38,.242,s*.387,.156,.158],[.216,.249,s*.395,.162,.16],[.26,.251,s*.389,.144,.138]]),paint)
  plate(decal,[[-.52,.118,.563*s],[.241,.118,.563*s],[.217,.381,.563*s],[-.425,.374,.563*s]],mirror)
  box(black,.264,.245,.405*s,.016,.232,.205)
  for(let j=0;j<11;j++)box(carbon,.276,.155+.018*j,.409*s,.023,.006,.193)
  pipe(carbon,[-.477,.928,s*.145],[-.967,.397,.188*s],.018)
  line(paint,[[-.45,.62,.207*s],[-.24,.471,.258*s],[.238,.48,.254*s],[.612,.395,.159*s]],.023)
  line(red,[[-.36,.612,.102*s],[-.243,.441,.092*s],[-.103,.369,.064*s]],.017)
  pipe(carbon,[.223,.432,.236*s],[.153,.584,.443*s],.012)
  add(bodyShell([[.119,.596,.441*s,.033,.065],[.17,.596,.441*s,.044,.087],[.205,.596,.441*s,.013,.051]]),paint)
  box(alloy,.117,.596,.441*s,.005,.051,.12)
  pipe(carbon,[1.25,.237,.077*s],[1.276,.084,.131*s],.022)
  line(white,[[.35,.464,.199*s],[.577,.435,.143*s],[.928,.387,.104*s],[1.242,.299,.079*s]],.006)
  box(carbon,1.303,.148,s*.71,.389,.222,.019,0,0,-.069)
  box(paint,1.307,.243,s*.721,.354,.021,.004,0,0,-.069)
  box(carbon,-1.204,.775,s*.531,.418,.407,.019,0,0,-.09)
  box(paint,-1.201,.948,s*.543,.401,.034,.01,0,0,-.09)
  pipe(carbon,[-.868,.361,s*.118],[-1.189,.676,s*.147],.023)
  for(const x of [-.845,.864]){
   const z=.637*s
   for(const y of [.156,.342])for(const b of [-1,1])
    pipe(carbon,[x+b*.213,y+.021,.052*s],[x,y,.613*s],.014)
   pipe(alloy,[x,.13,.58*s],[x,.366,.58*s],.023)
   pipe(alloy,[x,.152,.534*s],[x*.756,.381,.075*s],.011)
   // Separate rotating wheels from the fixed uprights for dyno runs.
   {
    const wheel=new T.Group()
    const {add,pipe,ring,finish}=kit(wheel)
    const section=[[.156,-.09],[.204,-.105],[.231,-.102],[.243,-.094],[.25,-.072],[.25,.072],[.243,.094],[.231,.102],[.204,.105],[.156,.09]]
    add(new T.LatheGeometry(section.map(p=>new T.Vector2(...p)),56),tyre,x,.25,z,PI/2)
    add(letters.clone(),ink,x,.25,z+s*.106,0,s<0?PI:0)
    const axle=(m,a,b,r)=>pipe(m,[x,.25,z+s*a],[x,.25,z+s*b],r,40)
    axle(black,-.094,.032,.164);axle(alloy,.032,.044,.116)
    axle(rim,.05,.103,.044);axle(carbon,.103,.114,.028)
    ring(rim,x,.25,z+s*.092,.151,.009)
    for(let i=0;i<10;i++){
     const t=i*.2*PI
     pipe(rim,[x+.031*sin(t),.25+.031*cos(t),z+s*.072],[x+.151*sin(t+.2),.25+.151*cos(t+.2),z+s*.081],.011,7)
    }
    finish()
    for(const mesh of wheel.children)mesh.geometry.translate(-x,-.25,-z)
    wheel.position.set(x,.25,z)
    wheel.name=x<0?'drive-wheel':'front-wheel'
    root.add(wheel)
   }
   box(red,x-.091,.25,z+s*.049,.033,.104,.037)
  }
 }
 for(let j=0;j<3;j++){
  box(carbon,1.428-.131*j,.083+.052*j,0,.184,.018,1.43,0,0,-.173-j*.085)
  box(carbon,-1.095-.135*j,.677+.095*j,0,.215,.024,1.07,0,0,-.42-j*.133)
 }
 for(let i=-3;i<=3;i++)box(carbon,-.83,.132,.13*i,.467,.114,.011,0,0,-.224)
 line(paint,[[.32,.51,0],[.58,.478,0],[.95,.416,0],[1.363,.266,0]],.034)
 return finish()
}
