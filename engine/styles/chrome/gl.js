// WebGL2 part of the chrome style: studio environment map, solid bevelled metal glyphs (ray-marched distance fields),
// refracting glass plates and the studio set. One offscreen GL canvas, every pass is a pure function of its uniforms.
import{W,H,once}from'../../core/core.js';
const VS=`#version 300 es
void main(){gl_Position=vec4(gl_VertexID%2*4-1,gl_VertexID/2*4-1,0,1);}`;
const HEAD=`#version 300 es
precision highp float;precision highp sampler2D;out vec4 o;
#define PI 3.14159265
vec3 tone(vec3 c){c=max(c,0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
// Studio seen by the metal: overhead bank, two strip boxes, black horizon, petrol floor, amber kicker.
const ENV=HEAD+`float box(vec2 p,vec2 c,vec2 b,float s){vec2 d=abs(p-c)-b;return 1.-smoothstep(-s,s,length(max(d,0.))+min(max(d.x,d.y),0.));}
void main(){vec2 u=gl_FragCoord.xy/vec2(1024,512);float a=(u.x-.5)*2.*PI,e=(u.y-.5)*PI;vec3 c;
 if(e>0.){float k=e/(PI*.5);c=mix(vec3(.50,.62,.70),vec3(.10,.16,.21),smoothstep(0.,.55,k));c+=vec3(.9,.97,1.)*.55*exp(-k*9.);}
 else{float k=-e/(PI*.5);c=mix(vec3(.012,.018,.024),vec3(.17,.25,.30),smoothstep(.03,.42,k));c+=vec3(.5,.62,.7)*.35*smoothstep(.35,.9,k);}
 c+=vec3(1.,1.04,1.08)*2.3*box(vec2(a,e),vec2(.1,.80),vec2(1.15,.26),.06);
 c+=vec3(.92,1.,1.1)*2.6*box(vec2(a,e),vec2(-1.25,.35),vec2(.13,.62),.05);
 c+=vec3(.92,1.,1.1)*1.7*box(vec2(a,e),vec2(-.86,.32),vec2(.045,.5),.03);
 c+=vec3(1.,1.02,1.05)*1.9*box(vec2(a,e),vec2(1.0,.40),vec2(.09,.55),.05);
 c+=vec3(1.,.50,.14)*3.0*box(vec2(a,e),vec2(1.75,-.05),vec2(.26,.34),.12);
 c+=vec3(1.,.46,.12)*.9*box(vec2(a,e),vec2(.5,-.62),vec2(.7,.10),.10);
 o=vec4(c,1);}`;
const RAY=`uniform vec2 VP;uniform vec3 cam;uniform mat3 R;uniform vec3 C;uniform float s,D,F;uniform sampler2D env;
vec2 jit=vec2(0);void ray(out vec3 lo,out vec3 ld,out vec3 d){vec2 px=vec2(gl_FragCoord.x,${H}.-gl_FragCoord.y)+jit;d=vec3(px-VP,F);vec3 ro=vec3(VP+cam.xy,cam.z-F);lo=(ro-C)*R/s;ld=d*R/s;}
vec3 studio(vec3 r,float yaw,float pit,float lod){return textureLod(env,vec2(atan(r.x,-r.z)/(2.*PI)+.5+yaw,asin(clamp(-r.y,-1.,1.))/PI+.5+pit),lod).rgb;}
`;
const METAL=HEAD+RAY+`uniform sampler2D tex;uniform vec2 ts,wo,ws;uniform float bev,tilt,yaw,pit,rough,expo,sweep,alpha,curve,matte,warm,clean;uniform vec3 tint;uniform int aa;
vec4 S(vec2 p){vec2 u=p/ts+.5,q=clamp(u,vec2(.002),vec2(.998));vec4 v=texture(tex,q);v.x+=length((u-q)*ts);return v;}
vec4 shade(){vec3 lo,ld,d;ray(lo,ld,d);if(ld.z<=1e-5)return vec4(0);float t0=-lo.z/ld.z;if(lo.z>=D)return vec4(matte>.5?alpha:0.);vec2 p=lo.xy+ld.xy*t0;float fw=max(max(t0,0.)/s/(aa>1?1.5:1.),.35),z0=max(lo.z,0.);
 vec4 v=S(p);float face=t0>0.?clamp(.5-v.x/fw,0.,1.):0.;vec2 q=ld.xy/ld.z;float m=max(length(q),1e-4),z=z0,mn=1e5;bool hit=false;vec4 w=v;if(matte<.5&&v.x-m*(z0)>m*D+2.*fw)return vec4(0);
 if(face<.999){for(int i=0;i<34;i++){w=S(p+q*z);mn=min(mn,w.x/fw);if(w.x<.35){hit=true;break;}z+=max(w.x,.6)/m;if(z>D){w=S(p+q*D);mn=min(mn,w.x/fw);break;}}}
 if(matte>.5){float clear=hit?0.:clamp(mn-.2,0.,1.);return vec4(clear*(1.-face)*smoothstep(.4,.6,v.a))*alpha;}
 float side=hit?1.:clamp(.5-mn,0.,1.),a=max(face,side);if(a<=.002)return vec4(0);vec3 vd=normalize(d),col=vec3(0);
 if(side>0.&&face<1.){vec3 n=normalize(vec3(w.yz+1e-4,0.));vec3 nw=R*n,r=reflect(vd,nw);float k=clamp(z/D,0.,1.);
  vec3 e=studio(r,yaw,pit,3.2)*.62+studio(r,yaw,pit,1.)*.22;e=mix(e,vec3(dot(e,vec3(.3,.6,.1))),warm);float br=.86+.28*vn(vec2(dot(p+q*z,vec2(-w.z,w.y))*.9,z*.05));
  col=e*tint*br*mix(.46,.05,smoothstep(0.,.9,k))+tint*vec3(.9,1.,1.1)*.30*exp(-z*.35/fw);
  col+=vec3(1.,.48,.14)*.10*max(nw.y,0.);}
 if(face>0.){vec4 g=v;float di=max(-g.x,0.),bw=bev,k=1.-smoothstep(0.,1.,di/bw),lw=bw*.13,lf=lw/sqrt(lw*lw+fw*fw*.5),lip=exp(-pow((di-bw*1.12)/(lw/lf),2.))*lf;
  vec2 wp=(p+wo)/ws;float an=tilt*sqrt(k)-lip*.30;vec3 n=vec3(g.yz*sin(an),-max(cos(an),.08));
  n.xy+=wp*vec2(.42,1.)*curve;n.xy+=(vec2(vn((p+wo)*.008+3.),vn((p+wo)*.008+17.))-.5)*.085;n=normalize(n);
  vec3 nw=R*n,r=reflect(vd,nw);vec3 e=studio(r,yaw,pit,rough);e=mix(e,vec3(dot(e,vec3(.3,.6,.1))),warm);
  float az=atan(r.x,-r.z)-sweep+r.y*.35;e+=vec3(1.,1.02,1.06)*(3.2*exp(-az*az*70.)+.7*exp(-az*az*9.));
  float fr=pow(1.-clamp(-dot(vd,nw),0.,1.),4.);vec3 fc=e*mix(tint,vec3(1),fr*.7);
  fc+=vec3(.95,1.,1.08)*.40*exp(-di*di/(1.5+fw*fw*1.6))*(.35+.65*clamp(-nw.y+.35,0.,1.));
  fc*=1.-.35*lf*exp(-pow((di-bw*.98)/(bw*.08/lf),2.));
  fc*=.965+.07*vn(vec2((p.x+wo.x)*.02,(p.y+wo.y)*1.3));
  float gy=clamp(.5-wp.y*.5,0.,1.);vec3 cl=mix(vec3(.26,.31,.35),vec3(1.15,1.2,1.24),smoothstep(.02,.85,gy))*mix(tint,vec3(1),.12);fc=mix(fc,cl,clean*(1.-k*.8));
  col=mix(col,fc,side>0.?face:1.);}
 return vec4(tone(col*expo),1.)*a*alpha;}
void main(){vec4 c=vec4(0);for(int y=0;y<aa;y++){jit=aa>1?vec2(float(y)*.5-.25,.25-float(y)*.5)*vec2(.8,1.1):vec2(0);c+=shade();}o=c/float(aa);}`;
const GLASS=HEAD+RAY+`uniform sampler2D sharp,soft;uniform vec2 hs;uniform float rad,bw,clear,alpha,yaw,refr,glow,smoke;uniform vec3 tint;
float rb(vec2 p){vec2 d=abs(p)-hs+rad;return length(max(d,0.))+min(max(d.x,d.y),0.)-rad;}
vec2 gr(vec2 p){vec2 e=vec2(.7,0);return normalize(vec2(rb(p+e)-rb(p-e),rb(p+e.yx)-rb(p-e.yx))+1e-5);}
void main(){vec3 lo,ld,d;ray(lo,ld,d);if(ld.z<=1e-5)discard;float t0=-lo.z/ld.z;if(t0<=0.)discard;vec2 p=lo.xy+ld.xy*t0,q=ld.xy/ld.z,pb=p+q*D;
 float a=rb(p),b=rb(pb),fw=max(t0/s,.5),ca=clamp(.5-a/fw,0.,1.),cb=clamp(.5-b/fw,0.,1.),cov=max(ca,cb);if(cov<=.002)discard;
 vec2 px=vec2(gl_FragCoord.x,${H}.-gl_FragCoord.y),g=gr(p),gb=gr(pb);float k=pow(clamp(1.+a/bw,0.,1.),2.2);
 vec2 of=-g*k*refr-gb*pow(clamp(1.+b/(bw*.6),0.,1.),2.)*refr*.4;vec2 r=vec2(${W},${H});
 vec2 u=(px+of)/r;u=clamp(u,.001,.999);vec2 ds=of/r*.07;
 vec3 sh=vec3(texture(sharp,u-ds).r,texture(sharp,u).g,texture(sharp,u+ds).b),so=texture(soft,u).rgb;vec3 c=mix(so,sh,clear);c=pow(c,vec3(2.2));
 c=c*mix(vec3(1),tint,smoke);vec3 vd=normalize(d),n=normalize(vec3(g*k*1.25,-1.)),nw=R*n,rr=reflect(vd,nw);
 float fr=.045+.9*pow(1.-clamp(-dot(vd,nw),0.,1.),2.4);c+=studio(rr,yaw,0.,2.5)*fr*.55;
 float st=(p.x*.86+p.y*.5)/hs.x-yaw*9.;c+=vec3(.75,.9,1.)*(.045*exp(-pow(st*3.2,2.))+.03*exp(-pow((st-.42)*9.,2.)));
 vec2 L=normalize(vec2(-.55,-.83));float li=max(dot(g,L),0.),lo2=max(dot(g,-L),0.);
 float e1=exp(-pow((a+1.6*fw)/(1.35*fw),2.)),e2=exp(-pow((a+bw)/(1.6*fw),2.)),e3=exp(-pow(b/(1.5*fw),2.));
 c+=vec3(.86,.95,1.)*(e1*(.22+1.9*li*li)+e2*(.05+.18*li)+e3*.30)+vec3(1.,.55,.2)*(e1*1.1*lo2*lo2+k*glow*.5*lo2);
 c*=1.-.35*exp(-pow((a+5.*fw)/(2.5*fw),2.))*(1.-li);if(ca<1.)c=mix(c*.75+vec3(.10,.14,.17),c,ca);
 o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.)*cov*alpha;}`;
// The set: ribbed petrol cyclorama, light bars, glossy floor that mirrors both.
const SET=HEAD+`uniform vec2 off;uniform float zoom,hz,amb,pool,time,ex;uniform vec2 pc;uniform vec4 bar[6],bc[6],ray;uniform float br[6];
vec3 room(vec2 p,float soft){float v=clamp(p.y/hz,-.4,1.2);vec3 c=mix(vec3(.0022,.0040,.0056),vec3(.0042,.0095,.0125),v);
 vec2 q=(p-pc)/vec2(620.,560.);float pl=exp(-dot(q,q));float rib=abs(fract(p.x/90.)-.5)*2.;float ribs=mix(.72,1.12,smoothstep(.05,.9,rib))*(1.-.5*smoothstep(.93,1.,rib));ribs=mix(ribs,.92,clamp(soft/60.,0.,1.));
 c+=vec3(.0055,.0235,.034)*pl*pool*ribs;vec2 qa=(p-vec2(1150.,hz-60.))/vec2(430.,480.);c+=vec3(.105,.036,.007)*amb*exp(-dot(qa,qa))*ribs;
 if(ray.z>0.){vec2 q=p-ray.xy;float a=atan(q.y,q.x),l=length(q),b=pow(.5+.5*sin(a*9.+time*.16),3.)*.6+pow(.5+.5*sin(a*14.-time*.11+1.7),4.)*.5;c+=(vec3(.20,.085,.022)*b*smoothstep(60.,420.,l)*exp(-l/620.)+vec3(.10,.040,.010)*exp(-l*l/250000.))*ray.z*mix(1.,.6,clamp(soft/40.,0.,1.));}
 for(int i=0;i<6;i++){if(bc[i].a<=0.)continue;vec2 q=p-bar[i].xy,hs=bar[i].zw;bool land=hs.x>hs.y*1.6;
  if(!land&&p.y>bar[i].y+hs.y&&p.y<hz)c=mix(c,vec3(.0012,.0018,.0022),.85*(1.-smoothstep(3.,5.5,abs(q.x))));
  if(land)q.x/=1.+br[i]*clamp(q.y/hs.y,-1.5,1.5);else q.y/=1.+br[i]*clamp(q.x/hs.x,-1.5,1.5);
  vec2 dd=abs(q)-hs+14.;float d=length(max(dd,0.))+min(max(dd.x,dd.y),0.)-14.,in1=1.-smoothstep(-soft-5.,soft+5.,d),cs=1.-smoothstep(-soft-7.,soft+7.,d-7.);
  c+=bc[i].rgb*bc[i].a*(.026*exp(-max(d,0.)/80.)+.011*exp(-max(d,0.)/300.));c=mix(c,vec3(.0016,.0022,.0028)+bc[i].rgb*.012*smoothstep(8.,13.,d),.8*cs*(1.-in1));
  vec2 e=q/hs;float lum=(.20+.80*exp(-dot(e,e)*1.5))*mix(.5,1.,smoothstep(0.,-34.,d))*(1.-.07*(1.-smoothstep(.0,.02,abs(e.x)))-.07*(1.-smoothstep(0.,.015,abs(e.y))));c=mix(c,bc[i].rgb*bc[i].a*lum*.66,in1);}
 return c;}
void main(){vec2 px=vec2(gl_FragCoord.x,960.-gl_FragCoord.y)*2.;vec2 p=(px-vec2(540,800))/zoom+vec2(540,800)+off;vec3 c;
 if(p.y<hz){c=room(p,0.);c*=1.-.45*smoothstep(-70.,0.,p.y-hz);}
 else{float y=p.y-hz,k=y/(1920.-hz);float n=vn(vec2(p.x*.05,y*.012))-.5;vec2 m=vec2(p.x+n*y*.05,hz-y*1.35);c=room(m,8.+y*.16)*mix(.62,.20,clamp(k,0.,1.));
  c+=vec3(.003,.009,.012)*exp(-y/90.);c+=vec3(.004,.012,.016)*pool*exp(-pow((p.x-pc.x)/520.,2.))*exp(-pow(k-.35,2.)*8.);}
 float hzl=exp(-abs(p.y-hz)/60.);c+=vec3(.003,.010,.013)*hzl*pool;
 float hm=vn(p*.0022+vec2(time*.05,0.))*vn(p*.005-vec2(time*.03,0.));c+=vec3(.008,.022,.028)*hm*pool*.7;
 c*=ex;c=tone(c*1.55);c+=(h21(gl_FragCoord.xy+fract(time)*61.)-.5)/160.;o=vec4(c,1);}`;

// ---- glyph distance fields ----
const edt1=(f,d,v,z,n)=>{v[0]=0;z[0]=-1e20;z[1]=1e20;for(let q=1,k=0,s=0;q<n;q++){do{const r=v[k];s=(f[q]-f[r]+q*q-r*r)/(q-r)/2}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=1e20}for(let q=0,k=0;q<n;q++){while(z[k+1]<q)k++;const r=v[k];d[q]=f[r]+(q-r)*(q-r)}};
const edt=(a,w,h)=>{const n=Math.max(w,h),f=new Float64Array(n),d=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1);for(let x=0;x<w;x++){for(let y=0;y<h;y++)f[y]=a[y*w+x];edt1(f,d,v,z,h);for(let y=0;y<h;y++)a[y*w+x]=d[y]}for(let y=0;y<h;y++){for(let x=0;x<w;x++)f[x]=a[y*w+x];edt1(f,d,v,z,w);for(let x=0;x<w;x++)a[y*w+x]=d[x]}};
const box=(a,w,h,r)=>{const b=new Float32Array(a.length);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0;for(let i=-r;i<=r;i++)s+=a[y*w+Math.min(w-1,Math.max(0,x+i))];b[y*w+x]=s/(2*r+1)}for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0;for(let i=-r;i<=r;i++)s+=b[Math.min(h-1,Math.max(0,y+i))*w+x];a[y*w+x]=s/(2*r+1)}};
export function field(canvas){const w=canvas.width,h=canvas.height,px=canvas.getContext('2d').getImageData(0,0,w,h).data,n=w*h,A=new Float64Array(n),B=new Float64Array(n);
 for(let i=0;i<n;i++){const a=px[i*4+3]/255;if(a>=1){A[i]=0;B[i]=1e20}else if(a<=0){A[i]=1e20;B[i]=0}else{const d=.5-a;A[i]=d>0?d*d:0;B[i]=d<0?d*d:0}}
 edt(A,w,h);edt(B,w,h);const S=new Float32Array(n);for(let i=0;i<n;i++)S[i]=Math.sqrt(A[i])-Math.sqrt(B[i]);
 const G=S.slice();box(G,w,h,2);box(G,w,h,2);const out=new Uint8Array(n),st=[0];out[0]=1;while(st.length){const i=st.pop(),x=i%w,y=i/w|0;for(const[j,ok]of[[i-1,x>0],[i+1,x<w-1],[i-w,y>0],[i+w,y<h-1]])if(ok&&!out[j]&&S[j]>0){out[j]=1;st.push(j)}}
 const T=new Float32Array(n*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,x0=Math.max(0,x-1),x1=Math.min(w-1,x+1),y0=Math.max(0,y-1),y1=Math.min(h-1,y+1);T[i*4]=S[i];T[i*4+1]=(G[y*w+x1]-G[y*w+x0])/(x1-x0);T[i*4+2]=(G[y1*w+x]-G[y0*w+x])/(y1-y0);T[i*4+3]=out[i]?0:1}
 return{T,w,h}}

export function makeGL(){
 const cv=new OffscreenCanvas(W,H),g=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});g.getExtension('EXT_color_buffer_float');
 const sh=(k,s)=>{const x=g.createShader(k);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x};
 const prog=f=>{const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,VS));g.attachShader(p,sh(g.FRAGMENT_SHADER,f));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));const U={},n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=g.getActiveUniform(p,i);U[a.name.replace('[0]','')]=[g.getUniformLocation(p,a.name),a.type]}
  return u=>{g.useProgram(p);for(const k in u){const l=U[k];if(!l)continue;const v=u[k];switch(l[1]){case g.FLOAT:Array.isArray(v)?g.uniform1fv(l[0],v):g.uniform1f(l[0],v);break;case g.FLOAT_VEC2:g.uniform2fv(l[0],v);break;case g.FLOAT_VEC3:g.uniform3fv(l[0],v);break;case g.FLOAT_VEC4:g.uniform4fv(l[0],v);break;case g.FLOAT_MAT3:g.uniformMatrix3fv(l[0],false,v);break;default:g.uniform1i(l[0],v)}}}};
 const metalP=prog(METAL),glassP=prog(GLASS),setP=prog(SET),envP=prog(ENV),tri=()=>g.drawArrays(g.TRIANGLES,0,3);
 const tex=(min=g.LINEAR)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,min);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t};
 g.activeTexture(g.TEXTURE1);const envT=tex(g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,1024,512,0,g.RGBA,g.HALF_FLOAT,null);
 const fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,envT,0);g.viewport(0,0,1024,512);envP({});tri();g.bindFramebuffer(g.FRAMEBUFFER,null);g.generateMipmap(g.TEXTURE_2D);
 g.activeTexture(g.TEXTURE2);const sharpT=tex();g.activeTexture(g.TEXTURE3);const softT=tex();g.activeTexture(g.TEXTURE0);
 g.viewport(0,0,W,H);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
 const scis=b=>{const x0=Math.max(0,Math.floor(b[0])-3),y0=Math.max(0,Math.floor(b[1])-3),x1=Math.min(W,Math.ceil(b[2])+3),y1=Math.min(H,Math.ceil(b[3])+3);if(x1<=x0||y1<=y0)return false;g.enable(g.SCISSOR_TEST);g.scissor(x0,H-y1,x1-x0,y1-y0);return true};
 return{cv,glyphTex(f){g.activeTexture(g.TEXTURE0);const t=tex();g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,f.w,f.h,0,g.RGBA,g.FLOAT,f.T);return t},
  clear(){g.disable(g.SCISSOR_TEST);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT)},
  metal(t,u,b){if(!scis(b))return;g.enable(g.BLEND);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t);metalP({...u,tex:0,env:1});tri()},
  behind(a,b){for(const[u,t,c]of[[g.TEXTURE2,sharpT,a],[g.TEXTURE3,softT,b]]){g.activeTexture(u);g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c)}},
  glass(u,b){if(!scis(b))return;g.enable(g.BLEND);glassP({...u,env:1,sharp:2,soft:3});tri()},
  set(u){g.disable(g.BLEND);g.enable(g.SCISSOR_TEST);g.viewport(0,0,540,960);g.scissor(0,0,540,960);setP(u);tri();g.viewport(0,0,W,H)}}}
