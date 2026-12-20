// Screen-space view down a slightly inclined accretion disk. Draw the
// projected disk and the arched image of its far edge in polar coordinates.
const common=`
varying vec2 v;
uniform vec2 screenSize,origin;
uniform float radius,t,axis,burst,power,play;

float glow(float d,float width){
 float r=d/width;
 return 1./(1.+r*r);
}
vec2 polar(float a){return vec2(sin(a),cos(a));}
vec2 coords(){
 return (vec2(v.x,1.-v.y)*screenSize-origin)*vec2(1.,-1.)/radius;
}
`
export const quasar=common+`
vec3 sky(vec2 q){
 vec3 p=vec3(q*1.7,4.34);
 float a=fbm(p);
 float b=fbm(p*2.27+1.7*a);
 float dust=exp(-3.3*abs(q.y-.48*q.x+.88*(a-.47)+.37*(b-.46)));
 vec3 vapor=mix(vec3(.28,.038,.23),vec3(.026,.23,.53),smoothstep(-.65,.28,q.x+b-.46));
 vec3 c=vec3(.0016,.002,.012)+vec3(.028,.015,.105)*a*a;
 c+=vapor*dust*pow(b,3.)*2.1;
 c+=vec3(.21,.16,.36)*smoothstep(.52,.78,a)*b*dust;
 return c;
}
vec3 plasma(vec2 q){
 float r=length(q);
 float z=abs(q.y);
 float side=q.x/max(r,.001);
 vec2 disk=vec2(q.x,(q.y+.038)*4.75);
 float d=length(disk);
 float phi=atan(disk.y,disk.x);
 float orbit=phi-2.*t/(.54+d);
 // Stretched turbulence and shear in the orbiting gas.
 float bands=noise(vec3(d*91.,1.9*cos(orbit),1.9*sin(orbit)));
 float wisps=noise(vec3(32.*d,3.*sin(orbit),3.*cos(orbit)));
 float heat=(.22+wisps*wisps*1.6)*(.22+bands*bands*2.7);
 float plane=smoothstep(.184,.31,d)*(1.-smoothstep(.46,1.22,d))*heat;
 float bend=length(vec2(q.x,q.y*(q.y>0.?1.08:1.39)));
 float lens=glow(bend-.259,.024)*(.3+noise(vec3(bend*147.,side*3.,t*.52)));
 float edge=glow(r-.211,.004)+.18*glow(r-.215,.023);
 float doppler=1.-.61*side;
 float light=(plane*1.32+lens*1.75+edge*3.)*doppler;
 vec3 fire=mix(vec3(1.,.15,.023),vec3(1.,.76,.37),smoothstep(.13,1.8,light));
 vec3 c=fire*light+vec3(1.,.187,.048)*glow(z,.18)*glow(q.x,.45)*.36;
 c*=smoothstep(.197,.212,r);
 // A near-side ribbon of gas sweeps across the shadow.
 float rim=q.y+.097-.021*side*side;
 c+=vec3(1.,.51,.16)*glow(rim,.016)*glow(q.x,.34)*heat*doppler*1.06*smoothstep(.012,.18,r);
 float outbound=z-t*.79;
 float phase=outbound*27.+sin(11.*z-t*3.);
 float w=.019+.052*z;
 float x=q.x/w;
 float stream=noise(vec3(x*2.4,outbound*23.,t))+.36;
 float jet=glow(x,.34)*2.6*stream+.39*glow(abs(x)-.81,.3);
 jet+=.78*glow(x-.78*sin(phase),.17)+.54*glow(x+.74*sin(phase),.18);
 jet+=glow(x,2.7)*.26;
 float jetEnergy=1.34;
 float thrust=smoothstep(.203,.314,z)*exp(-.87*z)*jetEnergy;
 float flare=.061+.114*exp(-6.*abs(z-.41));
 float fiber=abs(q.x)-flare*(.84+.16*sin(phase*.5));
 c+=vec3(.032,.32,.87)*glow(fiber,.0045)*thrust*stream*.39;
 c+=mix(vec3(.054,.38,1.),vec3(.47,1.2,1.7),glow(x,.5))*jet*thrust*2.2;
 return c;
}
void main(){
 vec2 p=coords(),dir=polar(axis);
 vec3 c=sky((v-.5)*screenSize/min(screenSize.x,screenSize.y)*1.6);
 vec2 q=vec2(dot(dir.yx*vec2(1.,-1.),p),dot(dir,p));
 c*=smoothstep(.21,.45,length(q));
 c+=plasma(q)*mix(1.,.67,play);
 // A blue limb lights the edge of the launch corridor.
 vec2 uv=(v-vec2(.99,-.45))*screenSize/screenSize.y;
 float h=length(uv)-1.12;
 float day=smoothstep(-1.3,.05,-uv.x);
 vec3 air=vec3(.04,.32,.83)*day;
 float clouds=fbm(vec3(uv*9.,t*.022));
 vec3 planet=vec3(.002,.006,.016)+day*exp(min(0.,h)*8.)*
  (vec3(.02,.072,.144)+vec3(.45,.58,.66)*smoothstep(.38,.7,clouds));
 c=mix(c,planet,play*(1.-smoothstep(-.004,.001,h)));
 c+=play*air*(2.4*glow(h,.006)+.74*glow(h,.03)+.28*glow(h,.086));
 c+=vec3(.035,.28,.5)*burst*pow(length(v-.5),2.)*2.;
 gl_FragColor=vec4(1.-exp(-c),1.);
 #include <colorspace_fragment>
}`
