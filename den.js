import * as T from './three.module.js'
import {kit,steel,unlit} from './fabrication.js?v=48'
import {origin,den} from './winter-trail.js'

// Illustrative game units only. Each load has a different stable region.
// Training stores an action per load, which the yeti reuses on his own.
export const loads=[
 {name:'The reading lamp',min:2,max:4},
 {name:'The heater',min:5,max:7},
 {name:'The water pump',min:3,max:5}
]
export function lesson(){
 const learned=[]
 let level=0,index=0
 return {
  get level(){return level},get index(){return index},
  get load(){return loads[index]},
  get done(){return index===loads.length},
  recall(i){return learned[i]},
  change(by){level=Math.max(0,Math.min(8,level+by))},
  teach(){
   if(this.done)return
   if(level>this.load.max)return 'Pressure limit reached. The safety cutout blocked that setting. Try less hydrogen.'
   if(level<this.load.min)return 'Still burning too much diesel. Try a little more hydrogen.'
   learned[index++]=level
   return ''
  }
 }
}

export function generator(world){
 const engine=new T.Group()
 world.add(engine)
 engine.position.set(.68,0,origin-den)
 engine.rotation.y=-.27
 const k=kit(engine),black=steel(0x222933,.3),metal=steel(0xacb8c6,.46)
 const red=steel(0xa03d24,.28),teal=steel(0x0e5964,.38)
 const bulb=unlit(0xffad55),indicators=loads.map(()=>unlit(0x61463c))
 k.box(black,0,.16,0,2.12,.16,1.02)
 k.box(red,.26,.68,0,1.31,.92,.81)
 k.box(teal,-.67,.55,0,.5,.56,.78)
 for(const s of [-1,1]){
  k.line(metal,[[s*1.01,.1,.46],[s*1.01,1.24,.46],[s*1.01,1.24,-.46],[s*1.01,.1,-.46]],.037)
  k.pipe(metal,[-1,1.27,s*.46],[1,1.27,s*.46],.037)
  k.pipe(black,[s*.96,.06,.48],[s*.96,.06,-.48],.085)
 }
 for(let i=0;i<12;i++)k.box(black,.58,.35+i*.061,.413,.44,.028,.035)
 k.pipe(black,[0,.7,.4],[0,.7,.53],.32,36)
 for(let i=1;i<=7;i++)k.ring(metal,0,.7,.54,i*.042,.006)
 for(let i=0;i<3;i++)k.pipe(indicators[i],[-.81+.14*i,.67,.4],[-.81+.14*i,.67,.43],.043)
 k.line(black,[[-.62,.71,-.25],[-.62,1.14,-.25],[-1.24,1.13,-.25],[-1.37,.06,-.42]],.029)
 k.pipe(metal,[.63,.84,-.22],[.63,1.75,-.22],.096)
 k.pipe(black,[.64,1.33,-.22],[.64,1.65,-.22],.143)
 k.finish()
 const stringVisible=new T.Group()
 world.add(stringVisible)
 const string=kit(stringVisible)
 for(let i=-5;i<=5;i++){
  const x=.45*i,y=3.24+.029*i*i,z=origin-den-.5
  if(i<5)string.pipe(black,[x,y,z],[x+.45,3.24+.029*(i+1)**2,z],.012)
  string.pipe(black,[x,y,z],[x,y-.13,z],.034)
  string.add(new T.SphereGeometry(.063,14,9),bulb,x,y-.16,z)
 }
 string.finish()
 const light=new T.PointLight(0xffac5e,0,9)
 light.position.set(.26,3.36,origin-den+2.35)
 world.add(light)
 return (t,learned,power,awake)=>{
  engine.visible=stringVisible.visible=awake
  if(!awake){light.intensity=0;return}
  const pulse=.59+.19*Math.sin(t*6)+.14*Math.cos(t*12)
  light.intensity=power?5+power*6:5*pulse
  bulb.color.setHex(0xffac57).multiplyScalar(power?1+power:pulse)
  indicators.forEach((m,i)=>m.color.setHex(i<learned?0x90ffbf:0x7f3820))
  engine.rotation.z=(power?.002:.007)*Math.sin(t*35)
 }
}
