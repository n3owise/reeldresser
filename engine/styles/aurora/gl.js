// WebGL2 half of the aurora style. Everything is drawn in frame pixels, y pointing down, into offscreen targets; only the last pass flips.
// Written for a software rasteriser too: light is computed at half size, blurs at quarter or eighth size, glass only inside its own bounds.
import{W,H}from'../../core/core.js';
export const F=2400; // eye distance in px; z grows away from the viewer, the speaker stands at z=0
const FS=`#version 300 es
precision highp float;precision highp sampler2D;
`;
const VS=`#version 300 es
void main(){gl_Position=vec4(gl_VertexID%2*4-1,gl_VertexID/2*4-1,0,1);}`;
const LIB=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 enc(vec3 c){return sqrt(1.-exp(-max(c,0.)*1.15));}
`;
// ---- the ribbon: a real folded surface. Each layer of cloth adds light; where the cloth turns edge-on the light piles up into a bright fold.
const RIB_VS=`#version 300 es
precision highp float;
layout(location=0)in vec2 uv;uniform vec4 P[8];uniform float tw[8];uniform float t,seed,pleat,flow;uniform vec3 cam;
out vec3 vN;out vec3 vA;
vec4 bs(float f){float g=1.-f;return vec4(g*g*g,3.*f*f*f-6.*f*f+4.,-3.*f*f*f+3.*f*f+3.*f+1.,f*f*f)/6.;}
vec4 bd(float f){float g=1.-f;return vec4(-.5*g*g,1.5*f*f-2.*f,-1.5*f*f+f+.5,.5*f*f);}
vec3 surf(float u,float v){float s=clamp(u,0.,.99999)*5.;int i=int(s);float f=s-float(i);vec4 b=bs(f),d=bd(f);
 vec4 c=P[i]*b.x+P[i+1]*b.y+P[i+2]*b.z+P[i+3]*b.w,e=P[i]*d.x+P[i+1]*d.y+P[i+2]*d.z+P[i+3]*d.w;
 float th=tw[i]*b.x+tw[i+1]*b.y+tw[i+2]*b.z+tw[i+3]*b.w+.22*sin(u*7.+t*.7+seed);
 vec3 T=normalize(e.xyz),S0=normalize(vec3(-T.y,T.x,1e-4)),N0=cross(T,S0),sd=cos(th)*S0+sin(th)*N0,n=cross(T,sd);
 float ph=v*3.3+u*6.5+seed-t*flow,q=v*7.1-u*9.+seed*2.+t*flow*.6;
 c.xyz+=n*c.w*pleat*(.30*sin(ph)+.09*sin(q))+sd*c.w*(v+pleat*(.34*cos(ph*1.35+1.)+.07*sin(q*1.3)));
 c.xyz+=S0*22.*sin(u*11.-t*1.1+seed);return c.xyz;}
void main(){float u=uv.x,v=uv.y;vec3 p=surf(u,v),a=surf(u+.004,v)-p,b=surf(u,v+.02)-p;vec3 cr=cross(a,b);vN=cr/max(length(cr),1e-5);vA=vec3(u,v,p.z);
 float k=${F}./max(${F}.+p.z,300.)*cam.z;vec2 s=(p.xy-vec2(540,960)-cam.xy)*k;gl_Position=vec4(s/vec2(540,960),0,1);}`;
const RIB_FS=FS+LIB+`in vec3 vN;in vec3 vA;uniform float gain,hue,span,t,seed,soft;layout(location=0)out vec4 oB;layout(location=1)out vec4 oF;
vec3 pal(float k){k=clamp(k,0.,1.);vec3 g0=vec3(.006,.20,.17),g=vec3(.02,.66,.42),y=vec3(1.,.70,.32),c=vec3(1.,.19,.11);
 return k<.34?mix(g0,g,k/.34):k<.62?mix(g,y,smoothstep(0.,1.,(k-.34)/.28)):mix(y,c,smoothstep(0.,1.,(k-.62)/.3));}
void main(){float u=vA.x,v=vA.y,nv=abs(vN.z)/max(length(vN),1e-4);nv=clamp(nv,0.,1.);float d=.19/(nv+.085);
 float th=vn(vec2(v*46.+seed*7.,u*5.))*.6+vn(vec2(v*120.,u*9.+seed))*.4;d*=.45+1.1*th*th*1.6;
 float hem=exp(-(1.-v)*26.);float body=smoothstep(-1.,-.35,v)*(.35+.65*smoothstep(1.2,-.2,v));
 float e=(d*body+hem*.55*(.5+.5*nv))*smoothstep(0.,.10,u)*smoothstep(1.,.90,u)*smoothstep(-1.,-.9,v)*smoothstep(1.,.965,v);
 float k=hue+span*(u-.5)+.16*v+.10*sin(u*8.+v*2.+seed-t*.5);vec3 c=pal(k)*e*gain;c+=vec3(1.,.86,.62)*hem*.10*gain*e;c=min(c,vec3(2.6));if(!(c.r>=0.&&c.g>=0.&&c.b>=0.))c=vec3(0);
 float f=smoothstep(30.,-30.,vA.z);float a=clamp(e*.8,0.,1.)*soft;oB=vec4(c,a)*(1.-f);oF=vec4(c,a)*f;}`;
const BLUR=FS+`uniform sampler2D src;uniform vec2 px,dir;uniform float lod;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy*px;vec2 d=dir*px;o=textureLod(src,u,lod)*.196;o+=(textureLod(src,u+d*1.41,lod)+textureLod(src,u-d*1.41,lod))*.297*.98;o+=(textureLod(src,u+d*3.29,lod)+textureLod(src,u-d*3.29,lod))*.105;o/=.196+.297*.98*2.+.105*2.;}`;
// Space: ink green into midnight, haze that takes the ribbon's own light.
const BACK=FS+LIB+`uniform sampler2D rib,b1,b2;uniform vec3 cam;uniform float t,seed,gain;uniform vec2 pool;out vec4 o;
void main(){vec2 p=gl_FragCoord.xy,u=p/vec2(${W},${H}),q=(p-vec2(540,960))/cam.z+cam.xy*.4;
 vec3 c=mix(vec3(.0016,.0105,.0115),vec3(.0018,.0038,.0115),smoothstep(-900.,900.,q.y+q.x*.5));
 vec2 a=(p-pool)/vec2(620.,760.);c+=vec3(.002,.015,.014)*exp(-dot(a,a));
 vec3 w=texture(b2,u).rgb,m=texture(b1,u).rgb;float hz=vn(q*.0021+vec2(seed,t*.05))*.65+vn(q*.0052-vec2(t*.04,seed))*.35;
 c+=w*(.10+.50*hz)+m*.26;c+=texture(rib,u).rgb*gain;
 c*=1.-.42*pow(length((u-.5)*vec2(.9,1.1))*1.35,3.);o=vec4(enc(c)+(h21(p+fract(t)*91.)-.5)/200.,1);}`;
const FRONT=FS+LIB+`uniform sampler2D rib,b1;out vec4 o;uniform float gain;
void main(){vec2 u=gl_FragCoord.xy/vec2(${W},${H});vec4 r=texture(rib,u);vec3 c=r.rgb*gain+texture(b1,u).rgb*.20;if(max(c.r,max(c.g,c.b))<.0008)discard;o=vec4(enc(c),clamp(r.a,0.,1.));}`;
// Speaker: graded into the dark, then lit by the ribbon: rim from the blurred light behind, spill from the light in front.
const SPK=FS+LIB+`uniform sampler2D tex,bB,bF,wB,wF;uniform vec4 rect;uniform vec2 fade,ts;uniform float key,low;out vec4 o;
void main(){vec2 p=gl_FragCoord.xy,u=(p-rect.xy)/rect.zw,f=p/vec2(${W},${H});if(u.x<=0.||u.x>=1.||u.y<=0.||u.y>=1.)discard;
 vec4 s=texture(tex,u);float a=s.a;if(a<.004)discard;vec3 c=s.rgb/max(a,.004);
 vec2 e=min(u,1.-u)*ts;a*=smoothstep(0.,46.,e.x)*smoothstep(0.,8.,u.y*ts.y);a*=1.-smoothstep(fade.x,fade.y,p.y);
 float k=26./ts.x,ky=26./ts.y,L=4.2;vec2 g=vec2(textureLod(tex,u+vec2(k,0),L).a-textureLod(tex,u-vec2(k,0),L).a,textureLod(tex,u+vec2(0,ky),L).a-textureLod(tex,u-vec2(0,ky),L).a);
 float m=textureLod(tex,u,3.4).a,gl=length(g);vec2 n=-g/(gl+.02);
 c*=c;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.90);c=c*key*mix(vec3(.62,.84,.86),vec3(1.02,.99,.95),smoothstep(.0,.35,l));c*=mix(1.,low,smoothstep(low>.5?1050.:930.,1330.,p.y))*mix(1.,.5,smoothstep(1300.,1850.,p.y));
 vec3 rl=texture(bB,f+n*vec2(120.,120.)/vec2(${W},${H})).rgb*1.2+texture(wB,f+n*.16).rgb*1.5;vec3 sp=texture(bF,f).rgb*.7+texture(wF,f+n*.05).rgb*1.1;
 float rim=smoothstep(1.02,.52,m);rim*=rim;c+=rl*rim*(.34+1.7*l)*2.3;c+=rl*smoothstep(1.,.8,m)*l*.4;c+=sp*(l*1.15+.012)*(.55+.45*clamp(dot(n,vec2(.3,.8))+.5,0.,1.));
 o=vec4(enc(c*1.12),1.)*a;}`;
// Words with their own reveal: each word is wiped on by a thin edge of light while it rises a little.
const WORDS=`uniform sampler2D lab;uniform vec2 ls;uniform vec4 wr[8];uniform float wa[8];uniform int wn;
vec4 words(vec2 q,vec2 qr,vec2 qb,out float glow){glow=0.;vec4 r=vec4(0);for(int i=0;i<wn;i++){vec4 b=wr[i];if(q.x<b.x-14.||q.x>b.z+14.||q.y<b.y||q.y>b.w)continue;float e=wa[i];if(e<=0.)return r;
  float s=1.-pow(1.-e,3.);vec2 of=vec2(0.,-(1.-s)*(b.w-b.y)*.16);float x=(q.x-b.x+14.)/(b.z-b.x+28.),w=e>=1.?1.:smoothstep(0.,.22,s*1.22-x);float lod=(1.-s)*2.2;
  r=vec4(textureLod(lab,(qr+of)/ls,lod).a,textureLod(lab,(q+of)/ls,lod).a,textureLod(lab,(qb+of)/ls,lod).a,0)*w;r.w=textureLod(lab,(q+of-vec2(0,7))/ls,3.1).a*w;glow=r.y*(1.-smoothstep(0.,.5,abs(s*1.22-x-.1)))*(1.-e)*2.;return r;}return r;}
`;
const RAY=`uniform vec3 cam,C;uniform mat3 R;
void ray(vec2 px,out vec3 lo,out vec3 ld){vec3 d=vec3((px-vec2(540,960))/cam.z,${F}.);lo=(vec3(vec2(540,960)+cam.xy,-${F}.)-C)*R;ld=d*R;}
`;
const TEXT=FS+LIB+RAY+WORDS+`uniform sampler2D b1;uniform vec3 ink;uniform float shade,alpha;out vec4 o;
void main(){vec2 px=gl_FragCoord.xy;vec3 lo,ld;ray(px,lo,ld);vec2 q=lo.xy-ld.xy*lo.z/ld.z+ls*.5;float g;vec4 w=words(q,q,q,g);if(w.y+w.w<.003)discard;
 vec3 l=texture(b1,px/vec2(${W},${H})).rgb;vec3 c=ink*mix(1.,.90,smoothstep(.25,1.,q.y/ls.y))+sqrt(l)*.10;c=mix(c,vec3(1.,.90,.70),clamp(g,0.,1.));float sh=clamp(w.w*shade,0.,1.);o=vec4(clamp(c,0.,1.)*w.y,w.y+(1.-w.y)*sh)*alpha;}`;
// Glass: rounded slab, disc or letter shapes with real thickness. Two faces are traced, the edge bends what is behind it, the ribbon is its light source.
const GLASS=FS+LIB+RAY+WORDS+`uniform sampler2D sharp,soft,b1,wide,sdf;uniform int kind;uniform vec2 hs,ss;uniform float rad,bw,T,frost,refr,rib,mag,sweep,alpha,shadow,lit,textz;uniform vec3 tint,add;out vec4 o;
float S(vec2 p){if(kind==1){vec2 u=p/ss+.5,c=clamp(u,.004,.996);return texture(sdf,c).r+length((u-c)*ss);}vec2 d=abs(p)-hs+rad;return length(max(d,0.))+min(max(d.x,d.y),0.)-rad;}
vec2 G(vec2 p){float e=kind==1?2.5:1.;vec2 g=vec2(S(p+vec2(e,0))-S(p-vec2(e,0)),S(p+vec2(0,e))-S(p-vec2(0,e)));return g/(length(g)+1e-4)*min(1.,length(g)/e);}
void main(){vec2 px=gl_FragCoord.xy,r=vec2(${W},${H});vec3 lo,ld;ray(px,lo,ld);float t0=-lo.z/ld.z;vec2 v=ld.xy/ld.z,p=lo.xy+ld.xy*t0,pb=p+v*T;float fw=max(t0/cam.z,.6),a=S(p),b=S(pb);
 float ca=clamp(.5-a/fw,0.,1.),cb=clamp(.5-b/fw,0.,1.),cov=max(ca,cb);float sd=S(p-vec2(-14.,34.)),sh=shadow*exp(-max(sd,0.)*max(sd,0.)/2600.);
 if(cov<.003){if(sh<.01)discard;o=vec4(0,0,0,sh*alpha);return;}
 vec2 g=G(p),gb=G(pb);float di=max(-a,0.),k=pow(clamp(1.-di/bw,0.,1.),2.),kb=pow(clamp(1.+b/(bw*.7),0.,1.),2.);
 vec2 of=-g*k*refr-gb*kb*refr*.35;float ribl=0.,ribd=1.;
 if(rib>0.){float f=fract(p.x/rib)*2.-1.,af=abs(f);of.x+=f*rib*1.55*(1.-.25*f*f);ribl=exp(-pow((f+.52)*5.5,2.))*.8+exp(-pow((f-.70)*9.,2.))*.35;ribd=1.-.42*smoothstep(.72,1.,af);g=normalize(g*k+vec2(f*.8,0.)+1e-5);k=max(k,.35*af);}
 vec2 cp=px-p*cam.z;if(mag!=1.){float q=clamp(length(p)/hs.x,0.,1.);of+=(cp-px)*(1.-mix(mag,1.25,q*q*q*q));}
 float gr=h21(floor(px*.8))-.5;of+=frost*vec2(gr,h21(floor(px*.8)+7.)-.5)*7.;
 vec2 u=clamp((px+of)/r,.001,.999),ca2=(of*.055+g*k*2.5)/r;
 vec3 sr=vec3(texture(sharp,u-ca2).r,texture(sharp,u).g,texture(sharp,u+ca2).b),so=texture(soft,u).rgb,c=mix(sr,so,frost);c*=c;
 c=c*tint+add;c*=1.+frost*gr*.10;
 vec3 e1=texture(b1,clamp(u+g*.07,0.,1.)).rgb,ew=texture(wide,clamp(px/r+g*.22,0.,1.)).rgb;
 float sy=clamp(p.y/hs.y*.5+.5,0.,1.);c*=1.-.30*exp(-di/(bw*1.6))*(.5+.5*dot(g,vec2(-.4,-.9)));
 if(kind==1){vec3 rb=texture(sharp,clamp((px-p*.55+g*k*60.+vec2(0,-520.+p.y*.3))/r,.002,.998)).rgb;c+=e1*.8+ew*.7+rb*rb*.35+vec3(.30,.40,.37)*(.62+.6*(1.-sy))*lit;}else c+=(e1*.10+ew*.22)*lit;
 if(rib>0.){c*=ribd;c+=ribl*(ew*.55+e1*.35+vec3(.010,.022,.022));}
 if(wn>0){vec2 q=p+v*textz+ls*.5,d=-g*k*refr*.5;if(mag!=1.){float m=clamp(length(p)/hs.x,0.,1.);d+=-p*.10*(1.-m*m)+p*.0;}float gw;vec2 cd=g*k*3.5+(mag!=1.?p*.010*dot(p,p)/(hs.x*hs.x):vec2(0));vec4 w=words(q+d,q+d-cd,q+d+cd,gw);
  c*=1.-.5*w.w;c=mix(c,vec3(.96,1.,.98)*mix(1.,.86,sy)+ew*.1,w.xyz);c+=vec3(1.,.72,.40)*gw*.6;}
 vec2 Ld=normalize(vec2(-.5+sweep*.5,-.86));float li=max(dot(g,Ld),0.),lo2=max(-dot(g,Ld),0.);
 float st=(p.x*.80+p.y*.55)/length(hs)-sweep*1.6;c+=vec3(.75,.95,.90)*lit*(.050*exp(-st*st*22.)+.026*exp(-pow((st-.30)*11.,2.)));
 float r1=exp(-pow((a+1.7*fw)/(1.4*fw),2.)),r2=exp(-pow((di-bw)/(bw*.22+fw),2.)),r3=exp(-pow(b/(1.6*fw),2.));
 c+=(ew*2.6+e1*1.2+vec3(.05,.085,.08))*k*(.30+.7*li)*(kind==1?.55:.65);
 c+=(vec3(.62,.80,.76)+ew*2.)*(r1*(.16+1.15*li*li+.35*lo2*lo2)+r2*.05*li)+(ew*2.4+vec3(.10,.16,.15))*r3*.45;
 if(ca<1.){vec3 w=ew*1.2+texture(soft,clamp((px-gb*46.)/r,0.,1.)).rgb*(kind==1?.10:.35)+vec3(.012,.036,.034);w+=r3*(ew*2.+.12)*(kind==1?.6:1.);c=mix(w,c,ca);}
 vec3 z=sqrt(clamp(c,0.,1.));o=vec4(z*cov,cov+(1.-cov)*sh)*alpha;}`;
const DUST_VS=`#version 300 es
precision highp float;uniform vec3 cam;uniform float t,seed;out float a;out float sz;
float h(float n){return fract(sin(n*91.7+seed*13.1)*4375.85);}
void main(){float i=float(gl_VertexID);vec3 p=vec3(h(i)*1700.-310.,mod(h(i+50.)*2300.-t*(14.+20.*h(i+9.)),2300.)-190.,mix(-900.,900.,h(i+90.)));p.x+=26.*sin(t*.5+i);
 float k=${F}./(${F}.+p.z)*cam.z;vec2 s=(p.xy-vec2(540,960)-cam.xy)*k;gl_Position=vec4(s/vec2(540,960),0,1);sz=2.2+abs(p.z)*.013*h(i+3.);gl_PointSize=sz*2.;a=(.35+.65*sin(t*.9+i*2.))*min(1.,9./(sz*sz)+.05);}`;
const DUST_FS=FS+`in float a;in float sz;uniform sampler2D wide;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;vec3 l=textureLod(wide,gl_FragCoord.xy/vec2(${W},${H}),0.).rgb;o=vec4((l*2.2+vec3(.03,.07,.06))*max(a,0.)*smoothstep(1.,.55,d),0);}`;
// Last pass: scene A and B joined by a designed move, then fine grain.
const POST=FS+LIB+`uniform sampler2D A,B,sA,sB,rib,b1;uniform int mode;uniform float p,dir,t;uniform vec2 fo;out vec4 o;const vec2 r=vec2(${W},${H});
vec3 ta(vec2 q){return texture(A,clamp(q/r,.0005,.9995)).rgb;}vec3 tb(vec2 q){return texture(B,clamp(q/r,.0005,.9995)).rgb;}
void main(){vec2 x=vec2(gl_FragCoord.x,${H}.-gl_FragCoord.y);vec3 c;
 if(mode==0)c=ta(x);
 else if(mode==1){vec2 n=normalize(vec2(dir,.42));float s=dot(x-vec2(540,960),n),y=dot(x-vec2(540,960),vec2(-n.y,n.x)),P0=mix(-1250.,1250.,p)+70.*sin(y*.004+p*4.),d=s-P0;vec4 k=texture(rib,x/r);vec2 bend=n*90.*exp(-d*d/90000.)*sign(d);
  c=mix(tb(x+bend),ta(x+bend),smoothstep(-26.,26.,d));float v=exp(-d*d/26000.);vec3 l=k.rgb*1.5+texture(b1,x/r).rgb*.9;c*=1.-.85*clamp(k.a*.7+v,0.,1.);c=c*c+l+vec3(.10,.16,.11)*v;c=sqrt(clamp(c,0.,1.));}
 else if(mode==2){float w=620.,e=mix(-w-60.,${W}.+60.,p),X=dir>0.?x.x:${W}.-x.x,q=(X-e)/w;if(q<0.)c=tb(x);else if(q>1.)c=ta(x);else{float rw=62.,f=fract((X-e)/rw)*2.-1.;vec2 y=x+vec2(f*rw*1.9*dir,0);float m=smoothstep(-.35,.35,q-.5+f*.22);vec2 cd=vec2(f*7.*dir,0);
   vec3 a=vec3(ta(y-cd).r,ta(y).g,ta(y+cd).b),b=vec3(tb(y-cd).r,tb(y).g,tb(y+cd).b);c=mix(b,a,m);c*=c;vec3 l=texture(b1,x/r).rgb;c*=1.-.45*smoothstep(.7,1.,abs(f));c+=(exp(-pow((f+.5)*6.,2.))*.9+exp(-pow((f-.7)*9.,2.))*.4)*(l*.5+vec3(.035,.06,.055));c+=vec3(.7,.9,.85)*(exp(-pow(q*w/3.,2.))+exp(-pow((1.-q)*w/3.,2.)));c=sqrt(clamp(c,0.,1.));}
   float sd=q<0.?-q*w:(q-1.)*w;if(sd>0.)c*=1.-.45*exp(-sd/50.);}
 else if(mode==3){vec2 d=x-fo;float R=1650.*p*p*(3.-2.*p)*(.25+.75*p)+1.,L=length(d),q=L/R;vec2 n=d/(L+1.);if(q>1.){float s=(L-R);c=ta(fo+d/(1.+.55*p)-n*50.*exp(-s/90.));c*=1.-.5*exp(-s/60.);}
  else{float ed=pow(q,7.)*(1.-smoothstep(.75,1.,p));float m=mix(.52,1.,smoothstep(0.,1.,p));vec2 y=fo+d*m-n*ed*R*.55;vec2 cd=n*(ed*8.+q*3.*(1.-p));c=vec3(tb(y-cd).r,tb(y).g,tb(y+cd).b);c+=vec3(.75,.9,.8)*(exp(-pow((R-L)/4.,2.))+.25*ed)*(1.-p*.8);}}
 else if(mode==4){float a=1.-abs(p*2.-1.);float n=vn(x*.0045)*.55+vn(x*.017)*.3+vn(x*.06)*.15;vec2 q=(x/r-.5);float ed=length(q*vec2(1.,.8))*1.5;float f=smoothstep(0.,.42,a*1.75-(1.-ed)*.55-n*.55+.05);f=max(f,smoothstep(.72,.95,a));
  vec2 j=vec2(h21(floor(x*.5))-.5,h21(floor(x*.5)+3.)-.5)*f*20.;vec2 z=(vec2(vn(x*.03),vn(x*.03+9.))-.5)*f*46.;vec2 y=x+j+z;float s=smoothstep(.42,.58,p);vec3 h=mix(ta(y),tb(y),s),l=mix(texture(sA,y/r).rgb,texture(sB,y/r).rgb,s);c=mix(h,l,clamp(f*1.3,0.,1.));
  float cr=pow(1.-abs(vn(x*.022+n*3.)*2.-1.),7.);c+=vec3(.42,.60,.56)*f*(.13+.26*cr*(1.-f*.4)+.10*(h21(floor(x*.5))-.4));}
 else if(mode==5){float N=6.,hh=r.y/N,i=floor(x.y/hh),g=mod(i*5.+2.,N)/N,z=clamp((p*1.75-g*.75),0.,1.);z=z*z*(3.-2.*z);float sg=mod(i,2.)*2.-1.;float X=x.x+sg*dir*z*(r.x+90.);float w=r.x+90.;float fy=fract(x.y/hh)*hh;float bv=min(fy,hh-fy);float act=4.*z*(1.-z);
  float sq=1.+.05*act;vec2 of=vec2(0,(fy-hh*.5)*(1./sq-1.)+(fy<hh*.5?1.:-1.)*22.*act*exp(-bv/16.));
  if(X>=0.&&X<=r.x)c=ta(vec2(X,x.y)+of);else{float Y=X<0.?X+w:X-w;c=(Y>=0.&&Y<=r.x)?tb(vec2(Y,x.y)+of):vec3(.03,.07,.07);float ex=min(abs(Y),abs(Y-r.x));c+=vec3(.6,.8,.75)*exp(-ex/3.)*act;}
  c*=1.-.35*act*exp(-(hh-fy)/22.);c+=(vec3(.5,.7,.65)*exp(-pow((fy-2.)/2.2,2.))+vec3(.9,.45,.3)*.4*exp(-pow((hh-fy-2.)/2.,2.)))*min(1.,act*1.6);}
 else{float N=5.,w=r.x/N,i=floor(x.x/w),j=dir>0.?i:N-1.-i,z=clamp(p*1.7-j/(N-1.)*.7,0.,1.);z=z*z*(3.-2.*z);float f=z*3.14159265,cs=cos(f),sn=sin(f),cx=(i+.5)*w,X=x.x-cx;
  float k=X/(cs+X*sn*.0011*dir+1e-4*(cs<0.?-1.:1.));float dz=1.+k*sn*.0011*dir;float Y=960.+(x.y-960.)*(1.+(1.-abs(cs))*.10)/dz;vec3 l=texture(b1,x/r).rgb;
  if(abs(k)>w*.5||cs*dz==0.){c=sqrt(l*.6+vec3(.003,.014,.014)*(1.+1.5*sn));}
  else{float e=w*.5-abs(k);vec2 q=vec2(cx+(cs>0.?k:-k),Y);q.x+=sign(k)*-30.*sn*exp(-e/18.);vec2 cd=vec2(5.*sn,0);c=cs>0.?vec3(ta(q-cd).r,ta(q).g,ta(q+cd).b):vec3(tb(q-cd).r,tb(q).g,tb(q+cd).b);c*=c;c*=mix(1.,.40+.60*abs(cs),sn);
   c+=sn*(vec3(.10,.17,.15)*exp(-pow((k/w-.9+z*1.8)*3.4,2.))*2.+l*.4);c+=vec3(.75,.95,.88)*exp(-e/2.5)*sn;c=sqrt(clamp(c,0.,1.));}}
 float g=h21(x+fract(t*7.13)*vec2(311.,173.))-.5;c+=g*(.020+.012*(1.-dot(c,vec3(.33))));o=vec4(c,1);}`;

export function makeGL(){
 const cv=new OffscreenCanvas(W,H),g=cv.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});g.getExtension('EXT_color_buffer_float');g.getExtension('OES_texture_float_linear');
 const sh=(k,s)=>{const x=g.createShader(k);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x};
 const prog=(f,v=VS)=>{const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,v));g.attachShader(p,sh(g.FRAGMENT_SHADER,f));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
  const U={};for(let i=0,n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i<n;i++){const a=g.getActiveUniform(p,i);U[a.name.replace('[0]','')]=[g.getUniformLocation(p,a.name),a.type,a.size]}
  return u=>{g.useProgram(p);let unit=0;for(const k in U){const[l,y,n]=U[k],v=u[k];if(y===g.SAMPLER_2D){g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,v||blank);g.uniform1i(l,unit++);continue}if(v===undefined)continue;
   if(y===g.FLOAT)n>1?g.uniform1fv(l,v):g.uniform1f(l,v);else if(y===g.FLOAT_VEC2)g.uniform2fv(l,v);else if(y===g.FLOAT_VEC3)g.uniform3fv(l,v);else if(y===g.FLOAT_VEC4)g.uniform4fv(l,v);else if(y===g.FLOAT_MAT3)g.uniformMatrix3fv(l,false,v);else g.uniform1i(l,v)}}};
 const tex=(w,h,f=g.RGBA8,min=g.LINEAR,lv=1)=>{const x=g.createTexture();g.bindTexture(g.TEXTURE_2D,x);for(const[a,b]of[[g.TEXTURE_MIN_FILTER,min],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);if(w)g.texStorage2D(g.TEXTURE_2D,lv,f,w,h);return x};
 const blank=tex(1,1);
 const fbo=(...ts)=>{const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);ts.forEach((x,i)=>g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0+i,g.TEXTURE_2D,x,0));g.drawBuffers(ts.map((_,i)=>g.COLOR_ATTACHMENT0+i));return f};
 const target=(w,h,f,min,lv)=>{const t=tex(w,h,f,min,lv);return{t,w,h,f:fbo(t)}};
 const ribP=prog(RIB_FS,RIB_VS),blurP=prog(BLUR),backP=prog(BACK),frontP=prog(FRONT),spkP=prog(SPK),textP=prog(TEXT),glassP=prog(GLASS),dustP=prog(DUST_FS,DUST_VS),postP=prog(POST);
 // ribbon mesh and its multisampled light buffers
 const NU=170,NV=34,vb=new Float32Array((NU+1)*(NV+1)*2),ib=new Uint16Array(NU*NV*6);for(let i=0,k=0;i<=NU;i++)for(let j=0;j<=NV;j++){vb[k++]=i/NU;vb[k++]=j/NV*2-1}for(let i=0,k=0;i<NU;i++)for(let j=0;j<NV;j++){const a=i*(NV+1)+j;ib.set([a,a+1,a+NV+1,a+1,a+NV+2,a+NV+1],k);k+=6}
 const mesh=g.createVertexArray(),plain=g.createVertexArray();g.bindVertexArray(mesh);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,vb,g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,ib,g.STATIC_DRAW);g.bindVertexArray(plain);
 const w2=W/2,h2=H/2,HF=g.RGBA16F,ms=g.createFramebuffer(),rbs=[0,1].map(i=>{const r=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,r);g.renderbufferStorageMultisample(g.RENDERBUFFER,4,HF,w2,h2);g.bindFramebuffer(g.FRAMEBUFFER,ms);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0+i,g.RENDERBUFFER,r);return r});
 const mip=g.LINEAR_MIPMAP_NEAREST,RB=target(w2,h2,HF,mip,3),RF=target(w2,h2,HF,mip,3);
 const E=[0,1].map(()=>({a:target(135,240,HF),b:target(135,240,HF),c:target(34,60,HF),d:target(34,60,HF)}));
 const half=target(w2,h2),q1=target(270,480),q2=target(270,480),q3=target(270,480),copy=target(W,H);
 const scenes=[0,1].map(()=>target(W,H));
 const to=(f,w,h)=>{g.bindFramebuffer(g.FRAMEBUFFER,f);g.viewport(0,0,w,h)},tri=()=>g.drawArrays(g.TRIANGLES,0,3);
 const scis=b=>{if(!b){g.disable(g.SCISSOR_TEST);return true}const x0=Math.max(0,Math.floor(b[0])),y0=Math.max(0,Math.floor(b[1])),x1=Math.min(W,Math.ceil(b[2])),y1=Math.min(H,Math.ceil(b[3]));if(x1<=x0||y1<=y0)return false;g.enable(g.SCISSOR_TEST);g.scissor(x0,y0,x1-x0,y1-y0);return true};
 const blur=(src,lod,A,B,d)=>{g.disable(g.BLEND);scis();for(const[s,o,v,l]of[[src,B,[d,0],lod],[B.t,A,[0,d],0]]){to(o.f,o.w,o.h);blurP({src:s,px:[1/o.w,1/o.h],dir:v,lod:l});tri()}};
 const blit=(a,b,box=[0,0,a.w,a.h],to2=[0,0,b.w,b.h])=>{g.disable(g.SCISSOR_TEST);g.bindFramebuffer(g.READ_FRAMEBUFFER,a.f);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,b.f);g.blitFramebuffer(...box,...to2,g.COLOR_BUFFER_BIT,g.LINEAR)};
 const soften=(src,A,B,d)=>{blit(src,half);blit(half,B);blur(B.t,0,A,q3,d)};
 const spk=tex(0,0,0,g.LINEAR_MIPMAP_LINEAR);let spkKey=null;
 const api={cv,
  upload(c,mips=true){const x=tex(0,0,0,mips?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c);if(mips)g.generateMipmap(g.TEXTURE_2D);return x},
  field(d,w,h){const x=tex();g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.texImage2D(g.TEXTURE_2D,0,g.R16F,w,h,0,g.RED,g.FLOAT,d);return x},
  free(...x){x.forEach(t=>t&&g.deleteTexture(t))},
  speaker(bm){g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,spk);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);if(spkKey!==bm){g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,bm);g.generateMipmap(g.TEXTURE_2D);spkKey=bm}},
  // one or more ribbons into the back and front light buffers, plus their blurs
  ribbons(list,cam,t){g.bindFramebuffer(g.FRAMEBUFFER,ms);g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1]);g.viewport(0,0,w2,h2);scis();g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.bindVertexArray(mesh);
   for(const r of list){ribP({P:r.pts.flatMap(p=>p.slice(0,4)),tw:r.pts.map(p=>p[4]),t,seed:r.seed||0,pleat:r.pleat??1,flow:r.flow??.5,cam,gain:r.gain??1,hue:r.hue??.4,span:r.span??.7,soft:r.soft??.6});g.drawElements(g.TRIANGLES,ib.length,g.UNSIGNED_SHORT,0)}
   g.bindVertexArray(plain);[RB,RF].forEach((o,i)=>{g.bindFramebuffer(g.READ_FRAMEBUFFER,ms);g.readBuffer(g.COLOR_ATTACHMENT0+i);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,o.f);g.blitFramebuffer(0,0,w2,h2,0,0,w2,h2,g.COLOR_BUFFER_BIT,g.NEAREST);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,o.t);g.generateMipmap(g.TEXTURE_2D);
    const e=E[i];blur(o.t,2,e.a,e.b,1.6);blur(e.a.t,0,e.c,e.d,1.3);blur(e.c.t,0,e.c,e.d,1.8)})},
  back(k,u){to(scenes[k].f,W,H);scis();g.disable(g.BLEND);backP({...u,rib:RB.t,b1:E[0].a.t,b2:E[0].c.t});tri()},
  person(k,u){to(scenes[k].f,W,H);if(!scis([u.rect[0],u.rect[1],u.rect[0]+u.rect[2],u.rect[1]+u.rect[3]]))return;g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);spkP({...u,tex:spk,bB:E[0].a.t,wB:E[0].c.t,bF:E[1].a.t,wF:E[1].c.t});tri()},
  front(k,gain=1){to(scenes[k].f,W,H);scis();g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_COLOR);frontP({rib:RF.t,b1:E[1].a.t,gain});tri()},
  dust(k,u){to(scenes[k].f,W,H);scis();g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);dustP({...u,wide:E[0].c.t});g.drawArrays(g.POINTS,0,46)},
  text(k,u,b){to(scenes[k].f,W,H);if(!scis(b))return;g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);textP({...u,b1:E[1].a.t});tri()},
  glass(k,u,b,frontLight,again=true){const m=130,x0=Math.max(0,Math.floor(b[0]-m)),y0=Math.max(0,Math.floor(b[1]-m)),x1=Math.min(W,Math.ceil(b[2]+m)),y1=Math.min(H,Math.ceil(b[3]+m));if(x1<=x0||y1<=y0)return;const z=[x0,y0,x1,y1];blit(scenes[k],copy,z,z);if(again)soften(scenes[k],q1,q2,u.blur||1.5);
   to(scenes[k].f,W,H);if(!scis(b))return;g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);const e=E[frontLight?1:0];glassP({...u,sharp:copy.t,soft:q1.t,b1:e.a.t,wide:E[0].c.t});tri()},
  post(a,b,u){if(u.mode===4){soften(scenes[a],q1,q2,2);soften(scenes[b],q2,half.q||(half.q=target(270,480)),2)}g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,W,H);scis();g.disable(g.BLEND);postP({...u,A:scenes[a].t,B:scenes[b].t,sA:q1.t,sB:q2.t,rib:RF.t,b1:E[1].a.t});tri()},
  finish(){g.finish()}};
 return api}
// Signed distance to a drawn shape (negative inside), at the canvas's own size.
const edt1=(f,d,v,z,n)=>{v[0]=0;z[0]=-1e20;z[1]=1e20;for(let q=1,k=0,s;q<n;q++){do{const r=v[k];s=(f[q]-f[r]+q*q-r*r)/(q-r)/2}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=1e20}for(let q=0,k=0;q<n;q++){while(z[k+1]<q)k++;const r=v[k];d[q]=f[r]+(q-r)*(q-r)}};
export function distance(c,unit=1){const w=c.width,h=c.height,px=c.getContext('2d').getImageData(0,0,w,h).data,N=w*h,run=a=>{const n=Math.max(w,h),f=new Float64Array(n),d=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1);for(let x=0;x<w;x++){for(let y=0;y<h;y++)f[y]=a[y*w+x];edt1(f,d,v,z,h);for(let y=0;y<h;y++)a[y*w+x]=d[y]}for(let y=0;y<h;y++){for(let x=0;x<w;x++)f[x]=a[y*w+x];edt1(f,d,v,z,w);for(let x=0;x<w;x++)a[y*w+x]=d[x]}};
 const A=new Float64Array(N),B=new Float64Array(N);for(let i=0;i<N;i++){const a=px[i*4+3]/255;if(a>=1)B[i]=1e20;else if(a<=0)A[i]=1e20;else{const d=.5-a;A[i]=d>0?d*d:0;B[i]=d<0?d*d:0}}run(A);run(B);
 const S=new Float32Array(N);for(let i=0;i<N;i++)S[i]=(Math.sqrt(A[i])-Math.sqrt(B[i]))*unit;const o=new Float32Array(N);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0,n=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const X=x+i,Y=y+j;if(X>=0&&Y>=0&&X<w&&Y<h){s+=S[Y*w+X];n++}}o[y*w+x]=s/n}return o}
