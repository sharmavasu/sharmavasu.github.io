// Screen-space view down a slightly inclined accretion disk. Draw the
// projected disk and the arched image of its far edge in polar coordinates.
const common=`
varying vec2 v;
uniform vec2 screenSize,origin;
uniform float radius,t,axis,charge,burst,power,play,drive,pole,heatLevel;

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
 float jetEnergy=mix(1.+2.*charge,.05+power*(1.+charge*2.)+burst*1.8,play);
 float thrust=smoothstep(.203,.314,z)*exp(-1.15*z)*jetEnergy;
 // Helical strands flare away from the poles, then pinch into the jet.
 float flare=.061+.114*exp(-6.*abs(z-.41));
 float fiber=abs(q.x)-flare*(.84+.16*sin(phase*.5));
 c+=vec3(.032,.32,.87)*glow(fiber,.0045)*thrust*stream*.39;
 c+=mix(vec3(.054,.38,1.),vec3(.47,1.2,1.7),glow(x,.5))*jet*thrust*2.2;
 c+=vec3(.12,.56,1.)*glow(q.x,.052)*glow(z-.31,.059)*1.42;
 return c;
}
void main(){
 vec2 p=coords(),dir=polar(axis);
 vec3 c=sky((v-.5)*screenSize/min(screenSize.x,screenSize.y)*1.6);
 float scale=mix(1.+charge*.27,.67+.084*power,play);
 vec2 q=vec2(dot(dir.yx*vec2(1.,-1.),p),dot(dir,p))/scale;
 c*=smoothstep(.21,.45,length(q));
 c+=plasma(q)*mix(1.,.46+.44*power,play);
 gl_FragColor=vec4(1.-exp(-c),1.);
 #include <colorspace_fragment>
}`

// Project a bundle of magnetic dipole lines into the rotor plane.
// For each line r = L sin²(theta). Charged knots move along the bundle.
export const fieldLines=common+`
void main(){
 vec2 p=coords();
 float r=length(p),a=atan(p.x,p.y);
 float s=sin(a-drive);
 float L=r/max(.001,s*s);
 float band=sin(21.*L+sin(4.*L));
 float pulse=.35+.65*pow(.5+.5*sin(8.*cos(a-drive)+L*3.-t*(2.+power*5.)),4.);
 float lines=glow(band,.085)*pulse*(1.-smoothstep(.9,1.88,L))*smoothstep(.23,.57,r);
 vec3 blue=vec3(.12,.82,1.);
 vec3 gold=vec3(1.,.48,.055);
 vec3 c=blue*sqrt(lines)*(.12+.75*power);
 // Show where the stator is energized and which pole is being pulled.
 float sector=abs(cos(a-drive));
 c+=blue*pow(sector,23.)*glow(r-.74,.107)*(.1+.3*power);
 c+=vec3(1.,.082,.012)*smoothstep(.39,.97,heatLevel)*glow(r-.725,.087);
 float rotor=length(p-.499*polar(pole));
 c+=gold*(glow(rotor,.065)+glow(rotor-.046,.012)*3.);
 float target=dot(p/max(r,.001),polar(pole+1.570796));
 float hot=smoothstep(.85,.868,target);
 c+=gold*(.28*glow(r-1.,.052)+2.1*glow(r-1.,.015))*hot;
 c+=gold*.055*glow(r-1.,.009);
 float bead=length(p-polar(drive));
 c+=blue*(glow(bead,.076)+2.*glow(bead-.065,.012));
 c+=vec3(1.)*glow(bead,.031);
 // A glowing bridge between the pole and the stator, then an
 // outward travelling shock front for each unit of shaft work.
 float dist=length(p-.74*polar(drive));
 c+=blue*.4*glow(dist,.17)*power;
 float wave=1.-burst;
 c+=mix(blue,gold,.48)*glow(r-.56-2.3*wave,.039)*burst*.84;
 float z=abs(dot(p,polar(axis))),x=dot(p,polar(axis+1.570796));
 float plume=glow(x,.025+z*.034)*smoothstep(.18,.42,z)*exp(-.64*z);
 c+=vec3(.12,.63,1.)*plume*(.16+noise(vec3(x*54.,z*26.-t*19.,3.)))*power*(.52+charge+burst);
 gl_FragColor=vec4(c,play);
}`
