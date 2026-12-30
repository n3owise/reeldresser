// The theatre: every pixel looks through real depth planes (steps, speaker, letters, curtains, wall) and marble tops mirror them.
import{W,H}from'../../core/core.js';import{noises,AW,AH,M}from'./art.js';
const VS=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}`;
const COMMON=`#version 300 es
precision highp float;precision highp int;uniform sampler2D uN,uB;uniform float uT,uSweep;out vec4 O;const float D=2000.;
float sat(float x){return clamp(x,0.,1.);}
// beaten gold: n = surface tilt, p = pixels
vec3 gold(vec2 n,vec2 p){vec4 k=texture(uN,p/560.);vec2 m=n+(k.ba-.5)*.62;
 float e=.47-m.y*.62-m.x*.36+.15*sin(p.y*.0046+p.x*.0023+uT*.4)+(k.r-.5)*.55;float g=(p.x*.86+p.y*.5-uSweep)/110.;e+=.42*exp(-g*g);
 vec3 c=mix(vec3(.11,.04,.012),vec3(.56,.31,.085),smoothstep(.04,.42,e));c=mix(c,vec3(.95,.68,.27),smoothstep(.40,.70,e));c=mix(c,vec3(1.,.93,.70),smoothstep(.76,1.05,e));
 vec2 q=abs(fract(p/vec2(118.,104.)+.5)-.5)*vec2(118.,104.);return c*(.84+.3*k.g)*(.86+.14*smoothstep(0.,2.5,min(q.x,q.y)));}
// velvet hanging in folds: u counts folds, k = how tightly gathered (0..1)
vec3 cloth(float u,float k,vec2 p,vec3 base,vec3 hi){float w=u+.16*sin(u*1.7+1.)+.05*sin(p.y*.004+u*2.1),a=w*6.2832;
 float h=.5+.36*sin(a)+.14*sin(a*2.+1.1+.5*sin(u*.9)),d=.36*cos(a)+.28*cos(a*2.+1.1+.5*sin(u*.9));vec3 n=normalize(vec3(-d*(1.5+k*1.6),0.,1.));
 float l=max(dot(n,normalize(vec3(-.55,0.,.8))),0.),ao=mix(.16,1.,smoothstep(.02,.75,h)),nap=texture(uN,p/vec2(240.,520.)).r-.5;
 return base*l*ao*(1.+nap*.7)+hi*pow(1.-n.z,1.35)*l*ao*.95*(1.+nap);}
`;
const FS=COMMON+`uniform sampler2D uWall,uPlate,uSpk,uA,uC;
uniform vec2 uCam,uCam0;uniform float uZoom,uWallZ,uDraw,uFloor,uFoot,uFootY,uFootZ,uDrape,uLeg,uShade,uSpkDim;uniform vec3 uVel,uVelHi,uCur,uCurHi,uLac;
uniform int uItem[9];uniform int uCount;uniform vec4 uTier[3];uniform float uTierB[3];uniform vec4 uS;uniform float uSz,uSon;uniform vec4 uR[2];uniform vec4 uP[2];uniform float uClip[2];
uniform vec3 uPlateP;uniform vec4 uPool,uPool2;uniform float uHard;uniform vec4 uBeam[2];uniform vec2 uOrn;uniform int uBake;
vec2 q;float gM,rem;vec3 C;float beamV;
vec2 at(float z){vec2 p=uCam+(q-uCam)*(1.+z/D);if(gM>0.)p.y=2.*gM-p.y;return p;}
vec2 scr(vec2 p,float z){return uCam0+(p-uCam0)/(1.+z/D);}
void put(vec3 c,float a){C+=rem*a*c;rem*=1.-a;}
vec4 wtex(int i,vec2 u,float l){return i==0?textureLod(uA,u,l):textureLod(uC,u,l);}
vec2 wuv(int i,vec2 p){vec4 r=uR[i];float c=(r.x+r.z)*.5;return vec2((c+(p.x-c)/max(uP[i].z,.02)-r.x)/(r.z-r.x),(p.y-r.y)/(r.w-r.y));}
bool inb(vec2 u,float e){return u.x>-e&&u.x<1.+e&&u.y>-e&&u.y<1.+e;}
void letters(int i,float lod){if(uP[i].y<=0.)return;float z=uP[i].w;vec2 p=at(z),u=wuv(i,p);if(!inb(u,.12))return;float cl=sat(uClip[i]-p.y+.5);if(cl<=0.)return;
 vec4 t=inb(u,0.)?wtex(i,u,lod):vec4(0);float a=t.a*uP[i].y*cl;
 if(a>0.){vec2 l=wuv(i,p-vec2(5.));float v=(p.y-uR[i].y)/(uR[i].w-uR[i].y);vec3 cr=mix(vec3(1.,.965,.875),vec3(.93,.83,.66),smoothstep(.1,1.,v));cr*=.965+.07*texture(uN,p/300.).r;cr*=.86+.14*wtex(i,l,1.5).r;
  float ink=smoothstep(0.,.04,uP[i].x*1.1-u.x)*t.g;vec3 g=gold(vec2(0.,-.1),p);cr=mix(cr,g*vec3(.86,.74,.62),ink);vec3 c=mix(gold(vec2(0.,(v-.5)*.5),p)*.95,cr,smoothstep(.3,.7,t.r/max(t.a,.001)));put(c,a);}
 if(lod>1.||rem<.01)return;
 for(int k=1;k<6;k++){vec2 e=at(z+float(k)*9.);vec2 w=wuv(i,e);if(inb(w,0.)&&e.y<uClip[i]+1.){float b=wtex(i,w,0.).a*uP[i].y;if(b>0.){float s=1.-float(k)*.13;put(mix(vec3(.10,.035,.015),vec3(.60,.35,.11),s*s*(.55+.45*sin(e.x*.03+e.y*.02))),b);}}if(rem<.01)return;}}
void speaker(float lod){if(uSon<=0.)return;vec2 p=at(uSz),u=(p-uS.xy)/uS.zw;if(!inb(u,0.))return;vec4 t=textureLod(uSpk,u,lod);if(t.a<.004)return;vec3 c=t.rgb/t.a;
 float y=dot(c,vec3(.3,.6,.1));c=mix(c,c*c*(3.-2.*c),.25)*vec3(1.05,.995,.90);
 if(lod<1.){float r=1.-textureLod(uSpk,u+vec2(-.012,-.016),3.6).a,r2=1.-textureLod(uSpk,u+vec2(.014,-.012),3.6).a;c+=(vec3(1.,.74,.36)*r*.62+vec3(1.,.62,.25)*r2*.42)*(.25+y);
  float dn=smoothstep(uFootY-430.,uFootY,q.y);c*=1.-uSpkDim*dn;c+=vec3(1.,.55,.18)*.10*dn*uFoot*y;
  for(int i=0;i<2;i++)if(uP[i].y>0.&&uP[i].w<uSz){vec2 w=wuv(i,at(uP[i].w)+vec2(14.,-20.));if(inb(w,.2))c*=1.-.62*uP[i].y*wtex(i,w,4.6).a;}
  c+=vec3(1.,.8,.5)*beamV*.12;}
 put(c,t.a*uSon);}
float pool(vec4 p,vec2 s,float h){vec2 d=(s-p.xy)/p.zw;float l=length(d);return mix(exp(-l*l*1.3),1.-smoothstep(.95,1.03,l),h);}
void legs(float lod){if(uLeg<=0.)return;float z=640.;vec2 p=at(z),s=scr(p,z);float side=sign(s.x-540.),x=540.-abs(s.x-540.)+60.;float y=s.y/1100.;
 float tie=.78,e=uLeg*(y<tie?mix(1.32,.62,smoothstep(0.,1.,pow(y/tie,1.6))):mix(.62,.86,smoothstep(0.,.5,y-tie)));e+=5.*sin(uT*.8+y*3.+side);float a=sat((e-x)*.8+.5);if(a<=0.)return;
 float u=x/e*5.5+side*.3;vec3 c=cloth(u*side,.6,s,uCur,uCurHi)*(.55+.75*pool(uPool,s,0.));float ed=e-x;if(ed<16.)c=gold(vec2(0.,sin(s.y*.5)*.8),s)*.75;float ty=abs(s.y-tie*1100.);if(ty<15.)c=gold(vec2(cos(u*6.28)*.3,(s.y-tie*1100.)/17.),s)*.9;
 put(c*mix(.8,1.,smoothstep(1500.,900.,s.y)),a);}
void wall(float lod){vec2 p=at(uWallZ),s=scr(p,uWallZ);float P=pool(uPool,s,uHard),P2=pool(uPool2,s,0.);vec3 L=vec3(.20)+vec3(1.12,.98,.80)*P+vec3(.62,.46,.26)*P2;vec3 c;
 if(uDrape>.5){c=cloth(s.x/86.,.45,s,uCur,uCurHi)*1.1;float hem=s.y-1290.;c*=L;}
 else{float h=abs(sin(s.x*3.14159/72.)),n=cos(s.x*3.14159/72.)*sign(sin(s.x*3.14159/72.));vec4 k=texture(uN,s/vec2(300.,620.));
  c=uVel*(.22+.78*pow(h,.55))*(1.-.42*n)*(.72+.6*k.r)+uVelHi*pow(abs(n),2.5)*(.5-.5*n)*.8;
  vec4 g=textureLod(uWall,(s+60.)/vec2(1200.,2040.),0.);vec3 lac=uLac*(.75+.5*texture(uB,s/700.).g);c=mix(c,lac,g.a*.88*step(.5,uDraw));
  vec2 d=s-uOrn;float an=atan(d.y,d.x),ord=length(d)/1500.+.07*sin(an*24.)+.05*sin(an*7.+1.),dr=smoothstep(0.,.03,uDraw*1.25-ord);
  c*=1.-.38*textureLod(uWall,(s+vec2(54.,50.))/vec2(1200.,2040.),0.).b*dr;c*=L;
  if(g.b>.003&&dr>0.){vec2 nn=(g.rg-.5)*2.;float edge=exp(-pow((uDraw*1.25-ord-.03)/.03,2.))*step(uDraw,.99);c=mix(c,gold(nn,s)*(.34+.92*L)+vec3(1.,.8,.4)*edge,g.b*dr);}}
 if(uSon>0.){vec2 ss=scr(uS.xy,uSz),se=scr(uS.xy+uS.zw,uSz);vec2 u=(s-vec2(46.,30.)-ss)/(se-ss);u=(u-vec2(.5,1.))/1.08+vec2(.5,1.);if(inb(u,.1))c*=1.-.55*uSon*textureLod(uSpk,clamp(u,0.,1.),5.).a;}
 for(int i=0;i<2;i++)if(uP[i].y>0.){vec2 w=wuv(i,uCam0+(s-vec2(20.,26.)-uCam0)*(1.+uP[i].w/D));if(inb(w,.35))c*=1.-uShade*uP[i].y*(.55*wtex(i,w,4.).a+.5*wtex(i,(w-.5)/1.12+.5,6.).a);}
 put(c,1.);}
vec3 bounce(float y,float zh,int ti){vec3 sc=C;float sr=rem;C=vec3(0);rem=1.;gM=y;
 for(int k=0;k<uCount&&rem>.02;k++){int t=uItem[k];if(t<2){if(uP[t].w>zh-30.)letters(t,1.+min(2.5,abs(uP[t].w-zh)/160.));}else if(t==2){if(uSz>zh)speaker(1.4);}
  else if(t>=4&&t<7){int i=t-4;if(i!=ti&&uTier[i].x>zh-1.){vec2 p=at(uTier[i].x);float a=step(uTier[i].y,p.y)*step(abs(p.x-540.),uTier[i].z);if(a>0.){float v=p.y-uTier[i].y;put(v<18.?vec3(.62,.40,.14):uLac*.5,1.);}}}}
 if(rem>.02){legs(2.);if(rem>.02)wall(2.);}
 vec3 r=C;C=sc;rem=sr;gM=0.;return r;}
vec3 marble(vec2 m,float y,float zh,int ti){vec4 b=texture(uB,m/520.),b2=texture(uB,m.yx/210.);float v=max(b.r,b2.r*.45);vec3 c=mix(uLac*.32+vec3(.006),uLac*.95+vec3(.02),b.g*b.g*1.6);c=mix(c,vec3(.80,.66,.42),v*.42);
 vec3 r=bounce(y,zh,ti);return c*.75+r*(.50-.14*b.r)*vec3(1.,.95,.86);}
void tier(int i){vec4 t=uTier[i];vec2 p=at(t.x);float a=(uFloor>0.?step(p.y,uFloor):1.)*sat((p.y-t.y)*1.+.5)*sat(t.z-abs(p.x-540.)+.5);
 if(a>0.){float v=p.y-t.y;vec3 c;float n=1.-v/9.;if(v<20.)c=gold(vec2(0.,-n*.75),p)*1.05;else{float f=sin(p.x*3.14159/15.);float fall=exp(-(v-20.)/190.);c=uLac*(.40+.75*fall)*(.90+.14*f)*(.8+.4*texture(uB,p/600.).g);c+=vec3(.85,.42,.13)*uFoot*fall*.10;float g=min(abs(v-33.),abs(v-41.));c=mix(c,gold(vec2(0.),p)*.8,1.-smoothstep(1.2,2.2,g));c*=.35+.65*smoothstep(20.,30.,v)*1.;}
  put(c,a);}
 if(rem<.01||q.y<=uCam.y+1.)return;float s=(t.y-uCam.y)/(q.y-uCam.y),z=D*(s-1.),dz=D*s/(q.y-uCam.y);float X=uCam.x+(q.x-uCam.x)*s;a=sat((uTierB[i]-z)/dz+.5)*step(t.x,z)*sat(t.z-abs(X-540.)+.5);
 if(a>0.){vec3 c=marble(vec2(X,z*1.2+float(i)*170.),t.y,z,i);float ln=abs(z-t.x-34.);c=mix(c,gold(vec2(0.),vec2(X,z))*.9,1.-smoothstep(3.,3.+dz,ln));c+=vec3(1.,.62,.24)*uFoot*.16*exp(-(z-t.x)/90.)*step(t.y,uFootY+2.)*step(uFootY-2.,t.y);
  float cs=1.;if(uSon>0.&&uSz>z)cs*=1.-.6*exp(-(uSz-z)/38.)*uSon*step(uS.x+uS.z*.2,X)*step(X,uS.x+uS.z*.8);put(c*cs,a);}}
void foot(){if(uFoot<=0.)return;vec2 p=at(uFootZ);float P=120.,cx=(floor(p.x/P)+.5)*P;vec2 d=vec2(p.x-cx,p.y-uFootY-3.);float on=sat(uFoot*3.-abs(cx-540.)/420.);
 float r=length(d),R=43.;if(d.y<4.&&r<R+1.){float a=atan(-d.y,d.x),f=a*11.;float sc=R-3.*abs(cos(f*.5));vec3 c=gold(vec2(cos(f)*.55-d.x/R*.2,-.35+.7*r/R),p)*(.62+.45*r/R);c+=vec3(1.,.72,.3)*on*smoothstep(R*.70,R,r)*.75;put(c,sat(sc-r+.5)*sat(3.-d.y));}
 vec2 g=vec2(d.x*.8,d.y+R);float l=exp(-dot(g,g)/900.)*.62+exp(-length(g)/62.)*.30;C+=vec3(1.,.66,.28)*l*on*(d.y<4.?1.:.25);}
void plate(){if(uPlateP.z<=0.)return;vec2 p=at(-60.),s=scr(p,-60.)-uPlateP.xy;vec2 u=(s+60.)/vec2(1200.,2040.);if(!inb(u,0.))return;vec4 g=textureLod(uPlate,u,0.);
 float a=max(g.a,g.b);if(a>0.){float l=.55+.6*exp(-pow((s.y-300.)/700.,2.));vec4 k=texture(uB,s/640.);vec3 c=uLac*(.62+.65*k.g)*l*(.94+.08*sin(s.x*3.14159/9.));c*=1.-.45*textureLod(uPlate,u-vec2(.003,.0025),0.).b;c=mix(c,gold((g.rg-.5)*2.,s)*(.55+.5*l),g.b/max(a,.001));
  for(int i=0;i<2;i++)if(uP[i].y>0.&&uP[i].w<-60.){vec2 w=wuv(i,p-vec2(12.,15.));if(inb(w,.2))c*=1.-.6*uP[i].y*wtex(i,w,3.4).a;}put(c,a);}
 else{float sh=textureLod(uPlate,u-vec2(.018,.016),0.).a;if(sh>0.)put(vec3(.01,.004,.004),.42*sh);}}
float beam(vec4 b,vec2 s){vec2 o=vec2(b.x,-260.),t=b.yz-o;float L=length(t);t/=L;vec2 d=s-o;float y=dot(d,t),x=abs(dot(d,vec2(-t.y,t.x)));float w=18.+y*.17;float e=1.-smoothstep(.45,1.,x/w);return e*b.w*exp(-y/1500.)*step(0.,y)*(1.-smoothstep(L*.92,L*1.25,y));}
void main(){q=gl_FragCoord.xy-60.;gM=0.;rem=1.;C=vec3(0);beamV=0.;
 if(uBake==1){legs(0.);float r=rem;wall(0.);vec2 s=q;float m=uDrape>.5?0.:textureLod(uWall,(s+60.)/vec2(1200.,2040.),0.).b*r*step(.5,uDraw);O=vec4(C*.7,m);return;}
 for(int k=0;k<uCount&&rem>.01;k++){int t=uItem[k];if(t==3)plate();else if(t>3&&t<7)tier(t-4);}
 if(rem>.01){float s=(uFloor-uCam.y)/(q.y-uCam.y),z=D*(s-1.);vec2 X=vec2(uCam.x+(q.x-uCam.x)*s,z);
  if(uFloor>0.&&q.y>uCam.y+2.&&z<uWallZ){float dz=D*s/(q.y-uCam.y);vec2 T=vec2((X.x-540.)/230.+.5,z/330.),c=floor(T),e=abs(fract(T+.5)-.5)*vec2(230.,330.);vec3 m=marble(X+c*170.,uFloor,z,-1);m=mod(c.x+c.y,2.)<.5?m*1.25+uLac*.16:m*.80;
   float ln=max(1.-smoothstep(1.6,1.6+s*1.2,e.x),1.-smoothstep(2.,2.+dz,e.y));m=mix(m,gold(vec2(0.),X)*.8,ln*.9);m*=.7+.6*exp(-pow((X.x-540.)/620.,2.));put(m,1.);}}
 O=vec4(C*.7,1.-rem);}`;
// per-frame composite: baked wall and front layers, live speaker, letters, mirror images, footlights, haze
const FL=COMMON+`uniform sampler2D uW0,uW1,uF,uSpk,uA,uC;uniform vec2 uCam,uCam0,uOrn;uniform float uZoom,uDraw,uFloor,uFoot,uFootY,uShade,uSpkDim,uFrame,uHas0,uSz,uSon;uniform vec4 uS;uniform vec4 uTier[3];uniform float uTierB[3];uniform vec4 uR[2],uP[2],uBeam[2];uniform float uClip[2],uFrontW[2];
vec2 q;vec3 C;float rem,beamV;
vec2 at(float z){return uCam+(q-uCam)*(1.+z/D);}
void put(vec3 c,float a){C+=rem*a*c;rem*=1.-a;}
vec4 wtex(int i,vec2 u,float l){return i==0?textureLod(uA,u,l):textureLod(uC,u,l);}
vec2 wuv(int i,vec2 p){vec4 r=uR[i];float c=(r.x+r.z)*.5;return vec2((c+(p.x-c)/max(uP[i].z,.02)-r.x)/(r.z-r.x),(p.y-r.y)/(r.w-r.y));}
bool inb(vec2 u,float e){return u.x>-e&&u.x<1.+e&&u.y>-e&&u.y<1.+e;}
float ef(vec2 u){vec2 d=max(max(-u,u-1.),0.);return max(0.,1.-max(d.x/.10,d.y/.16));}
vec3 cream(float v){return mix(vec3(1.,.97,.885),vec3(.95,.86,.70),smoothstep(.1,1.,v));}
void letters(int i){if(uP[i].y<=0.)return;float z=uP[i].w;vec2 p=at(z),u=wuv(i,p);if(!inb(u,.05)||p.y>uClip[i]+1.)return;float cl=sat(uClip[i]-p.y+.5);
 if(inb(u,0.)){vec4 t=wtex(i,u,0.);float a=t.a*uP[i].y*cl;if(a>.003){float fc=smoothstep(.3,.7,t.r/t.a),ink=smoothstep(0.,.04,uP[i].x*1.1-u.x)*t.g;vec3 c=cream(u.y);if(fc<1.||ink>0.){vec3 g=gold(vec2(0.,-.1),p);c=mix(g,mix(c,g*vec3(.86,.74,.62),ink),fc);}put(c,a);}}
 for(int k=1;k<5&&rem>.01;k++){vec2 e=at(z+float(k)*11.),w=wuv(i,e);if(inb(w,0.)&&e.y<uClip[i]+1.){float b=wtex(i,w,0.).a*uP[i].y;if(b>0.){float s=1.-float(k)*.15;put(mix(vec3(.10,.035,.015),vec3(.60,.35,.11),s*s*(.55+.45*sin(e.x*.03+e.y*.02))),b);}}}}
vec3 grade(vec3 c){return mix(c,c*c*(3.-2.*c),.25)*vec3(1.05,.995,.90);}
void speaker(){if(uSon<=0.)return;vec2 u=(at(uSz)-uS.xy)/uS.zw;if(!inb(u,0.))return;vec4 t=textureLod(uSpk,u,0.);if(t.a<.004)return;vec3 c=t.rgb/t.a;float y=dot(c,vec3(.3,.6,.1));c=grade(c);
 float r=1.-(textureLod(uSpk,u+vec2(-.007,-.009),2.6).a+textureLod(uSpk,u+vec2(-.015,-.019),2.6).a+textureLod(uSpk,u+vec2(-.019,-.008),2.6).a)/3.,r2=1.-(textureLod(uSpk,u+vec2(.008,-.007),2.6).a+textureLod(uSpk,u+vec2(.018,-.015),2.6).a)/2.;c+=(vec3(1.,.74,.36)*r*.62+vec3(1.,.62,.25)*r2*.42)*(.25+y);
 float dn=smoothstep(uFootY-430.,uFootY,q.y);c*=1.-uSpkDim*dn;c+=vec3(1.,.55,.18)*.10*dn*uFoot*y;
 for(int i=0;i<2;i++)if(uP[i].y>0.&&uP[i].w<uSz){vec2 w=wuv(i,at(uP[i].w)+vec2(14.,-20.));if(inb(w,.2))c*=1.-.62*uP[i].y*ef(w)*wtex(i,w,5.).a;}
 put(c+vec3(1.,.8,.5)*beamV*.12,t.a);}
void foot(){if(uFoot<=0.||q.y<uFootY-170.||q.y>uFootY+120.)return;vec2 p=q;float P=120.,cx=(floor(p.x/P)+.5)*P;vec2 d=vec2(p.x-cx,p.y-uFootY-3.);float on=sat(uFoot*3.-abs(cx-540.)/420.);
 float r=length(d),R=43.;if(d.y<4.&&r<R+1.){float a=atan(-d.y,d.x),f=a*11.;float sc=R-3.*abs(cos(f*.5));vec3 c=gold(vec2(cos(f)*.55-d.x/R*.2,-.35+.7*r/R),p)*(.62+.45*r/R);c+=vec3(1.,.72,.3)*on*smoothstep(R*.70,R,r)*.75;put(c,sat(sc-r+.5)*sat(3.-d.y));}
 vec2 g=vec2(d.x*.8,d.y+R);float fd=smoothstep(170.,110.,-d.y)*smoothstep(120.,70.,d.y);float l=exp(-dot(g,g)/900.)*.62+exp(-length(g)/62.)*.30;C+=vec3(1.,.66,.28)*l*on*fd*(d.y<4.?1.:.25);}
// mirror images of the live things in a polished top at height y
bool hid(float y,float zh,float zo){for(int j=0;j<3;j++){vec4 t=uTier[j];if(t.z>0.&&t.x>zh+1.&&t.x<zo){vec2 p=at(t.x);if(2.*y-p.y>t.y&&abs(p.x-540.)<t.z)return true;}}return false;}
vec3 mirror(vec3 c,float y,float zh){for(int i=0;i<2;i++)if(uP[i].y>0.&&uP[i].w>zh-20.&&uP[i].w<600.){vec2 p=at(uP[i].w);p.y=2.*y-p.y;vec2 w=wuv(i,p);if(inb(w,0.)&&p.y<uClip[i]&&!hid(y,zh,uP[i].w)){vec4 t=wtex(i,w,1.+clamp(abs(uP[i].w-zh)/110.,0.,3.));float a=t.a*uP[i].y;c=mix(c,(cream(w.y)*t.r*.92+vec3(.45,.26,.08)*(t.a-t.r))*.52+c*.35*t.a,a*(.12+.88*w.y*w.y));return c;}}
 if(uSon>0.&&uSz>zh&&!hid(y,zh,uSz)){vec2 p=at(uSz);p.y=2.*y-p.y;vec2 u=(p-uS.xy)/uS.zw;if(inb(u,0.)){vec4 t=textureLod(uSpk,u,1.5);c=mix(c,c*.4+grade(t.rgb/max(t.a,.01))*.46*exp(-(uSz-zh)/700.),t.a*smoothstep(.35,.95,u.y));c*=1.-.5*t.a*exp(-(uSz-zh)/30.);}}return c;}
void front(){vec4 F=texture(uF,(q+60.)/vec2(1200.,2040.));if(F.a<.004)return;vec3 c=F.rgb/F.a/.7;
 if(q.y>uCam.y+40.){float best=1e9,by=0.;bool top=false;for(int i=0;i<3;i++){vec4 t=uTier[i];if(t.z<=0.)continue;float sf=1.+t.x/D;vec2 p=uCam0+(q-uCam0)*sf;if(abs(p.x-540.)<t.z&&p.y>t.y&&(uFloor<=0.||p.y<uFloor)&&t.x<best){best=t.x;top=false;}float s=(t.y-uCam0.y)/(q.y-uCam0.y),z=D*(s-1.);if(z>t.x&&z<uTierB[i]&&abs(uCam0.x+(q.x-uCam0.x)*s-540.)<t.z&&z<best){best=z;by=t.y;top=true;}}
  if(uFloor>0.){float z=D*((uFloor-uCam0.y)/(q.y-uCam0.y)-1.);if(z<best){best=z;by=uFloor;top=true;}}if(top&&best<1e8)c=mirror(c,by,best);}
 for(int i=0;i<2;i++)if(uP[i].y>0.&&uP[i].w<-60.){vec2 w=wuv(i,at(-60.)-vec2(12.,15.));if(inb(w,.1))c*=1.-.6*uP[i].y*ef(w)*wtex(i,w,4.).a;}
 put(c,F.a);}
float beam(vec4 b,vec2 s){if(b.w<=0.)return 0.;vec2 o=vec2(b.x,-260.),t=b.yz-o;float L=length(t);t/=L;vec2 d=s-o;float y=dot(d,t),x=abs(dot(d,vec2(-t.y,t.x)));float w=18.+y*.17;if(x>w)return 0.;float e=1.-smoothstep(.45,1.,x/w);return e*b.w*exp(-y/1500.)*(1.-smoothstep(L*.92,L*1.25,y));}
void main(){vec2 f=vec2(gl_FragCoord.x,1920.-gl_FragCoord.y);q=(f-vec2(540.,900.))/uZoom+vec2(540.,900.);rem=1.;C=vec3(0);
 beamV=beam(uBeam[0],q)+beam(uBeam[1],q);if(beamV>0.)beamV*=.55+.9*texture(uN,q/vec2(900.,1300.)+vec2(uT*.012,-uT*.008)).r;
 foot();for(int i=0;i<2;i++)if(uFrontW[i]>.5)letters(i);
 if(rem>.01)front();if(rem>.01)speaker();if(rem>.01)for(int i=1;i>=0;i--)if(uFrontW[i]<.5)letters(i);
 if(rem>.01){float s1=2.55-1.;vec2 p=at(1100.),s=uCam0+(p-uCam0)/1.55;vec2 u=(s+60.)/vec2(1200.,2040.);vec4 w=textureLod(uW1,u,0.);
  if(uHas0>.5&&uDraw<1.){vec2 d=s-uOrn;float an=atan(d.y,d.x),ord=length(d)/1500.+.07*sin(an*24.)+.05*sin(an*7.+1.);float dr=smoothstep(0.,.03,uDraw*1.25-ord);vec4 w0=textureLod(uW0,u,0.);float k=(uDraw*1.25-ord-.03)/.03;w=mix(w0,w,dr);w.rgb+=vec3(1.,.8,.4)*exp(-k*k)*w.a*.8;}
  vec3 c=w.rgb/.7;if(w.a>.01){float g=(s.x*.86+s.y*.5-uSweep)/120.;c*=1.+w.a*1.5*exp(-g*g);}
  if(uSon>0.){vec2 v=(s-vec2(46.,30.)-(uCam0+(uS.xy-uCam0)/(1.+uSz/D)))*(1.+uSz/D)/uS.zw;v=(v-vec2(.5,1.))/1.08+vec2(.5,1.);if(inb(v,.1))c*=1.-.55*textureLod(uSpk,clamp(v,0.,1.),5.).a;}
  for(int i=0;i<2;i++)if(uP[i].y>0.){vec2 v=wuv(i,uCam0+(s-vec2(20.,26.)-uCam0)*(1.+uP[i].w/D));if(inb(v,.2))c*=1.-uShade*uP[i].y*.85*ef(v)*wtex(i,(v-.5)/1.05+.5,5.).a;}
  C+=rem*(c+vec3(1.,.80,.50)*beamV);}
 vec2 v=(f-vec2(540.,900.))/vec2(900.,1330.);C*=1.-.55*smoothstep(.35,1.25,dot(v,v)*1.15);C=max(C,0.);C=C*(1.+C*.10)/(1.+C*.22);
 int fr=int(uFrame);C+=(texelFetch(uN,(ivec2(f)+ivec2(fr*173,fr*311))&511,0).g-.5)*.022;O=vec4(C,1.);}`;
// curtain and door covers for transitions, drawn over captions
const FC=COMMON+`uniform sampler2D uDoor;uniform float uAmt,uVelo;uniform int uMode;uniform vec3 uCur,uCurHi,uLac;
void main(){vec2 f=vec2(gl_FragCoord.x,1920.-gl_FragCoord.y);float side=f.x<540.?-1.:1.;
 if(uMode==0){float x=540.-abs(f.x-540.)+70.,y=f.y/1920.;float e=uAmt*626.+uVelo*(y*y)*95.+ (1.-uAmt)*14.*sin(y*7.+side);e=max(e,-60.);if(uAmt>.985)e=700.;float a=sat((e-x)*.6+.5);if(a<=0.){float sh=.55*exp(-(x-e)/60.);O=vec4(0.,0.,0.,sh*step(.02,uAmt));return;}
  float N=9.;vec3 c=cloth(x/max(e,60.)*N*side+.25*side,1.-uAmt*.7,f,uCur,uCurHi)*(1.25-.55*y);c+=vec3(.25,.09,.03)*exp(-pow((y-.35)/.3,2.))*c*3.;float ed=e-x;if(ed<30.&&uAmt<.985){c=gold(vec2((ed-15.)/20.*side,sin(f.y*.42)*.5),f);}
  if(f.y>1790.){float r=f.y-1790.;c=r<26.?gold(vec2(0.,(r-13.)/16.),f):gold(vec2(cos(f.x*1.1)*.8,-.1),f)*(.55+.4*fract(sin(floor(f.x/5.7)*12.9)*43.));}O=vec4(c*a,a);}
 else{float sh=(1.-uAmt)*600.;vec2 s=vec2(f.x-side*sh,f.y);bool ok=side<0.?s.x<540.:s.x>=540.;float ds=abs(f.x-540.)-sh;if(ds<0.){O=vec4(0.,0.,0.,.5*exp(ds/50.));return;}
  vec4 g=textureLod(uDoor,(s+60.)/vec2(1200.,2040.),0.);vec3 c=uLac*(.9+.6*texture(uB,s/640.).g)*(1.2-.6*f.y/1920.);vec3 br=gold(vec2(0.,(texture(uB,vec2(s.x/40.,s.y/2400.)).g-.5)*1.2),s)*.42;c=mix(c,br,.16);c*=1.-.5*textureLod(uDoor,(s+54.)/vec2(1200.,2040.),0.).b;c=mix(c,gold((g.rg-.5)*2.,s)*1.18,g.b);O=vec4(c,1.);}}`;
export function engine(){const cv=new OffscreenCanvas(W,H),g=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});if(!g)throw Error('gala needs WebGL2');
 const prog=fs=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,fs]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error('gala shader: '+g.getShaderInfoLog(h));g.attachShader(p,h)}g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
  const u={},n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=g.getActiveUniform(p,i);u[a.name.replace('[0]','')]={l:g.getUniformLocation(p,a.name),t:a.type,n:a.size}}return{p,u}};
 const full=prog(FS),live=prog(FL),cov=prog(FC),FW=AW,FH=AH,fb=g.createFramebuffer();
 const tex=(w,h,px,{mip=false,rep=false,src=null}={})=>{const t=g.createTexture();g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_2D,t);if(src){g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,src);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)}else g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,w,h,0,g.RGBA,g.UNSIGNED_BYTE,px);if(mip)g.generateMipmap(g.TEXTURE_2D);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mip?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);const r=rep?g.REPEAT:g.CLAMP_TO_EDGE;g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,r);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,r);return t};
 const[NA,NB]=noises(),uN=tex(512,512,NA,{rep:true}),uB=tex(512,512,NB,{rep:true,mip:true}),blank=tex(1,1,new Uint8Array(4));
 const run=({p,u},v,w=W,h=H)=>{g.useProgram(p);g.viewport(0,0,w,h);let k=0;for(const[n,a]of Object.entries(u)){let x=v[n];if(a.t===g.SAMPLER_2D){g.activeTexture(g.TEXTURE0+k);g.bindTexture(g.TEXTURE_2D,x||blank);g.uniform1i(a.l,k++);continue}if(x===undefined)throw Error('gala: uniform '+n);
   if(a.t===g.FLOAT)a.n>1?g.uniform1fv(a.l,x):g.uniform1f(a.l,x);else if(a.t===g.INT)a.n>1?g.uniform1iv(a.l,x):g.uniform1i(a.l,x);else g[{[g.FLOAT_VEC2]:'uniform2fv',[g.FLOAT_VEC3]:'uniform3fv',[g.FLOAT_VEC4]:'uniform4fv'}[a.t]](a.l,x)}g.drawArrays(g.TRIANGLES,0,3);return cv};
 let spk;
 return{cv,noise:NA,scene:v=>run(live,{...v,uN,uB}),bake(v){const t=tex(FW,FH,null);g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);run(full,{...v,uN,uB},FW,FH);g.bindFramebuffer(g.FRAMEBUFFER,null);return t},cover:v=>run(cov,{...v,uN,uB}),tex,free:t=>t&&g.deleteTexture(t),speaker(bmp){if(spk)g.deleteTexture(spk);const c=new OffscreenCanvas(bmp.width,bmp.height),x=c.getContext('2d');x.drawImage(bmp,0,0);return spk=tex(0,0,null,{mip:true,src:c})}}}
