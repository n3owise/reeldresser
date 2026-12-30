// WebGL2 half of the backdrop style: a small real 3D photo studio. Units are centimetres, y up, z towards the camera.
// Two coloured keys each render a coverage + depth map, so every shadow (speaker, props, foam letters) is cast for real
// and is filled by the colour of the other lamp.
import{W,H}from'../../core/core.js';
const SM=1024;
const VS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 uv;
uniform mat4 M,LV;uniform vec4 cam;uniform vec2 scr;uniform float pass;out vec3 P;out vec3 N;out vec2 T;
void main(){vec4 w=M*vec4(p,1);P=w.xyz;N=mat3(M)*n;T=uv;
 if(pass>.5){gl_Position=LV*w;return;}
 float d=cam.z-w.z;gl_Position=vec4(d*(scr.x/540.-1.)+cam.w*(w.x-cam.x)/540.,d*(1.-scr.y/960.)+cam.w*(w.y-cam.y)/960.,d*1.012-12.,d);}`;
const SFS=`#version 300 es
precision highp float;in vec3 P;in vec2 T;uniform sampler2D tex;uniform vec3 lp;uniform float useA;out vec4 o;
void main(){float a=useA>.5?texture(tex,T).a:1.;if(a<.35)discard;o=vec4(1,0,0,1);o.g=distance(P,lp)*.001;}`;
const FS=solid=>`#version 300 es
${solid?'#define SOLID':''}
precision highp float;precision highp sampler2D;
in vec3 P;in vec3 N;in vec2 T;out vec4 o;
uniform int mode;uniform sampler2D tex,S0,S1,gob;uniform mat4 L0,L1;uniform vec3 lp0,lp1,c0,c1,amb,col,eye;uniform vec4 b0,b1;
uniform float expo,unlit,alpha,rev,seed,gSh,gLod,spec;uniform vec4 gR;uniform vec2 gW,gOff;uniform float gI;uniform sampler2D half0;uniform float res;uniform vec3 gC;uniform vec2 px;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float tap(sampler2D s,vec2 u,float l,float d){vec2 r=textureLod(s,u,l).rg;return r.x<.004?0.:r.x*smoothstep(.012,.035,d-r.y/r.x);}
float shade(sampler2D s,vec2 u,float d){vec2 r=textureLod(s,u,4.).rg;if(r.x<.002)return 0.;float gap=max(d-r.y/r.x,0.)*1000.;
 float l=clamp(log2(1.+gap*.042),.4,4.2),e=.55*exp2(l)/${SM}.;return .25*(tap(s,u+vec2(e,e),l,d)+tap(s,u+vec2(-e,e),l,d)+tap(s,u+vec2(e,-e),l,d)+tap(s,u-e,l,d));}
float barn(vec2 q,vec4 b){float c=cos(b.w),s=sin(b.w);q=mat2(c,s,-s,c)*q;vec2 m=1.-smoothstep(b.xy-b.z,b.xy+b.z,abs(q));return mix(.2,1.,m.x*m.y);}
vec3 lamp(sampler2D s,mat4 L,vec3 lp,vec4 b,vec3 c,vec3 n,vec3 v,float g){vec4 q=L*vec4(P,1);vec2 u=q.xy/q.w;vec3 l=lp-P;float d=length(l);l/=d;
 float nl=dot(n,l);nl=max(0.,nl*.88+.12);if(nl<=0.)return vec3(0);
 float sh=shade(s,u*.5+.5,d*.001);float k=nl*barn(u,b)*(1.-.94*sh)*g*(420.*420.)/(d*d);
 return c*(k+k*spec*pow(max(dot(n,normalize(l+v)),0.),38.));}
vec3 tone(vec3 c){return pow(1.-exp(-c*expo),vec3(1./2.2));}
void main(){
 float gr=(h(gl_FragCoord.xy*.731+seed)-.5)*.022;vec2 fc=gl_FragCoord.xy*res/vec2(${W}.,${H}.)-.5;float vig=1.-.32*dot(fc,fc);
 if(mode==7){vec4 s=texture(half0,fc+.5);o=vec4(s.rgb/max(s.a,.01)+gr*1.4,1.);return;}
#ifndef SOLID
 if(mode==4){ // speaker: own colours, plus a coloured rim that follows the side each lamp stands on
  vec4 s=texture(tex,T);if(s.a<.004)discard;float e=smoothstep(0.,.03,T.x)*smoothstep(0.,.03,1.-T.x);vec3 c=s.rgb/max(s.a,.01);
  float al=textureLod(tex,T-vec2(px.x*15.,0),3.3).a,ar=textureLod(tex,T+vec2(px.x*15.,0),3.3).a,lo=textureLod(tex,T-vec2(0,px.y*8.),3.).a;
  float up=textureLod(tex,T-vec2(0,px.y*20.),3.5).a;float y=dot(c,vec3(.3,.6,.1));
  float l=smoothstep(.12,1.,1.-al)*(.5+.5*lo),r=smoothstep(.12,1.,1.-ar)*(.5+.5*lo);
  c=mix(c,smoothstep(0.,1.,c),.18)*1.05;c*=mix(vec3(1),.72+.5*(c0*(1.-T.x)+c1*T.x)/(max(max(c0.r,c0.g),c0.b)+.01),.13);
  vec3 h0=pow(c0/max(max(c0.r,c0.g),max(c0.b,.01)),vec3(.6)),h1=pow(c1/max(max(c1.r,c1.g),max(c1.b,.01)),vec3(.6));
  float g0=min(1.,max(max(c0.r,c0.g),c0.b)),g1=min(1.,max(max(c1.r,c1.g),c1.b));
  c+=(h0*l*g0+h1*r*g1)*(.26+.62*y);c+=(h0+h1)*.5*(1.-up)*.10;
  c*=.55+.45*smoothstep(.0,.13,rev-T.y);
  c*=min(1.,.25+.75*(g0+g1)*.62)*pow(min(expo,2.2)/1.0,.5);
  o=vec4(c*vig+gr,1.)*s.a*e;return;}
#endif
 vec3 n=normalize(N),v=normalize(eye-P);if(!gl_FrontFacing&&mode!=2)n=-n;vec3 a=col;float A=1.,g=1.;vec2 vis=vec2(1);vec3 add=vec3(0);
 if(mode==1){ // seamless paper: long soft buckles, fibre, scuffs
  float w=.030*sin(P.x*.075+.6*sin(P.y*.02))+.018*sin(P.x*.19+P.y*.013);n=normalize(n+vec3(w,0,.0)+vec3(0,.012*sin(P.y*.05+P.x*.03),0));
  a*=.975+.05*vn(P.xy*vec2(1.7,2.3)+P.z);
  if(gI>.0){vec2 u=vec2((P.x-gR.x+gSh*(P.y-gR.y))/gR.z+.5,.5-(P.y-gR.y)/gR.w);
   if(gI<1.5){float m=dot(textureLod(gob,u,gLod).rg*.7+textureLod(gob,u,gLod+2.5).rg*.3,gW);add=gC*m;}
   else{vis=vec2(1.-.94*dot(textureLod(gob,u+gOff,gLod).rg,gW),1.-.94*dot(textureLod(gob,u-gOff,gLod).rg,gW));}}
 }
#ifndef SOLID
 else if(mode==2||mode==5){vec4 s=texture(tex,T);A=s.a*alpha;
  if(rev<1.5&&mode==2){float ed=T.x+.05*(vn(vec2(T.y*26.,seed))-.5)+.02*(vn(vec2(T.y*90.,3.))-.5);A*=1.-smoothstep(rev-.012,rev+.004,ed);a*=.94+.12*vn(vec2(T.x*7.,T.y*60.));}
  if(A<.004)discard;
  if(mode==5){float e=.018;add+=(c0*.16*(1.-textureLod(tex,T-vec2(e,e*.6),1.5).a)+c1*.16*(1.-textureLod(tex,T+vec2(e,-e*.6),1.5).a))*col;}
 }
#endif
 else if(mode==3){vec2 q=abs(T-.5)*2.;float k=1.-.30*dot(q,q)*.5;float ed=(1.-smoothstep(.93,1.,max(q.x,q.y)));o=vec4(pow(1.-exp(-col*k*alpha*(.55+.45*ed)*expo),vec3(1./2.2))+gr,1);return;}
 else if(mode==6){a*=.93+.1*vn(P.xy*vec2(6.,.8));}
 else a*=.95+.09*vn(P.xy*.8+P.z*.7)+.02*vn(P.xz*5.);
 vec3 L=amb;L+=lamp(S0,L0,lp0,b0,c0,n,v,vis.x);L+=lamp(S1,L1,lp1,b1,c1,n,v,vis.y);
 if(mode==1){float y=dot(L,vec3(.3,.55,.15));L=max(vec3(0),mix(vec3(y),L,1.22))*.94;}
 vec3 c=a*(L+add);c=mix(tone(c),pow(col,vec3(1./2.2))*min(1.,expo),unlit);if(res>1.)gr=0.;
 o=vec4((c*vig+gr)*A,A);}`;
export const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
export const xf=({x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1,sx=s,sy=s,sz=s}={})=>{const a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(ry),d=Math.sin(ry),e=Math.cos(rz),f=Math.sin(rz);
 // rotation order: z, then x, then y
 const R=[[c*e+d*b*f,a*f,-d*e+c*b*f],[-c*f+d*b*e,a*e,d*f+c*b*e],[d*a,-b,c*a]];return new Float32Array([...R[0].map(v=>v*sx),0,...R[1].map(v=>v*sy),0,...R[2].map(v=>v*sz),0,x,y,z,1])};
const look=(e,t,fov)=>{const n=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],D=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const z=n(e.map((v,i)=>v-t[i])),x=n(X([0,1,0],z)),y=X(z,x),V=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-D(x,e),-D(y,e),-D(z,e),1],k=1/fov,N=40,F=1600;
 return mul([k,0,0,0,0,k,0,0,0,0,-(F+N)/(F-N),-1,0,0,-2*F*N/(F-N),0],V)};
export function engine(){
  const cv=new OffscreenCanvas(W,H),gl=cv.getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:true,premultipliedAlpha:true});if(!gl)throw Error('backdrop needs WebGL2');
  gl.getExtension('EXT_color_buffer_float');gl.getExtension('EXT_color_buffer_half_float');
  const prog=(v,f)=>{const p=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));gl.attachShader(p,x)}
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p,u}};
  const progs=[prog(VS,FS(true)),prog(VS,FS(false))],B=prog(VS,SFS);
  const smap=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,8,gl.RG16F,SM,SM);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    const f=gl.createFramebuffer(),d=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,SM,SM);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);return{t,f}};
  const maps=[smap(),smap()];
  const hf=[0,1].map(()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,W/2,H/2);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f}});
  const texture=(src,old)=>{const t=old||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);
    if(!old){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)}return t};
  const blank=(()=>{const c=new OffscreenCanvas(2,2);c.getContext('2d');return texture(c)})();
  const mesh=(v,idx)=>{const a=gl.createVertexArray();gl.bindVertexArray(a);const b=gl.createBuffer(),e=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(idx),gl.STATIC_DRAW);
    [[3,0],[3,12],[2,24]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,o)});gl.bindVertexArray(null);return{a,b,e,n:idx.length}};
  const free=o=>{for(const m of o.mesh||[]){gl.deleteVertexArray(m.a);gl.deleteBuffer(m.b);gl.deleteBuffer(m.e)}for(const t of o.tex||[])gl.deleteTexture(t)};
  const spk=gl.createTexture();let spkNew=true;
  const speaker=bmp=>{texture(bmp,spk);if(spkNew){spkNew=false;gl.bindTexture(gl.TEXTURE_2D,spk);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)}return spk};
  // R: {cam:{x,y,z,f,X,Y}, lights:[{p,c,barn}x2], amb, expo, gobo, seed, items:[{mesh,m,mode,col,tex,cast,hide,blend,unlit,alpha,rev,spec}]}
  const render=R=>{const LV=R.lights.map(l=>look(l.p,l.at||[0,85,-60],l.fov||.52));
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(B.p);gl.uniform1f(B.u.pass,1);gl.uniform1i(B.u.tex,0);gl.activeTexture(gl.TEXTURE0);gl.viewport(0,0,SM,SM);
    R.lights.forEach((l,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,maps[i].f);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(B.u.LV,false,LV[i]);gl.uniform3fv(B.u.lp,l.p);
      for(const it of R.items){if(!it.cast)continue;gl.uniformMatrix4fv(B.u.M,false,it.m);gl.uniform1f(B.u.useA,it.tex?1:0);gl.bindTexture(gl.TEXTURE_2D,it.tex||blank);gl.bindVertexArray(it.mesh.a);gl.drawElements(gl.TRIANGLES,it.mesh.n,gl.UNSIGNED_INT,0)}
      gl.bindTexture(gl.TEXTURE_2D,maps[i].t);gl.generateMipmap(gl.TEXTURE_2D)});
    const c=R.cam,G=R.gobo;let u;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,maps[0].t);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,maps[1].t);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,G?G.tex:blank);
    for(const A of[progs[1],progs[0]]){u=A.u;gl.useProgram(A.p);gl.uniform1f(u.pass,0);gl.uniform4f(u.cam,c.x,c.y,c.z,c.f);gl.uniform2f(u.scr,c.X,c.Y);gl.uniform3f(u.eye,c.x,c.y,c.z);
    ['tex','S0','S1','gob','half0'].forEach((k,i)=>gl.uniform1i(u[k],i));
    gl.uniform1f(u.gI,G?G.kind:0);if(G){gl.uniform4fv(u.gR,G.rect);gl.uniform1f(u.gSh,G.shear);gl.uniform1f(u.gLod,G.lod);gl.uniform2fv(u.gW,G.w);gl.uniform2fv(u.gOff,G.off);gl.uniform3fv(u.gC,G.c)}
    R.lights.forEach((l,i)=>{gl.uniformMatrix4fv(u['L'+i],false,LV[i]);gl.uniform3fv(u['lp'+i],l.p);gl.uniform3fv(u['c'+i],l.c);gl.uniform4fv(u['b'+i],l.barn)});
    gl.uniform3fv(u.amb,R.amb);gl.uniform1f(u.expo,R.expo);gl.uniform1f(u.seed,R.seed);gl.uniform2fv(u.px,R.px);gl.uniform1f(u.res,1)}gl.activeTexture(gl.TEXTURE0);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const one=(it,mode)=>{gl.uniform1i(u.mode,mode);gl.uniformMatrix4fv(u.M,false,it.m);gl.uniform3fv(u.col,it.col||[1,1,1]);gl.uniform1f(u.unlit,it.unlit||0);gl.uniform1f(u.alpha,it.alpha??1);gl.uniform1f(u.rev,it.rev??2);gl.uniform1f(u.spec,it.spec||0);
      gl.bindTexture(gl.TEXTURE_2D,it.tex||blank);gl.bindVertexArray(it.mesh.a);gl.drawElements(gl.TRIANGLES,it.mesh.n,gl.UNSIGNED_INT,0)};
    // paper (0) and counter (1) carry only soft light: shaded at half size, each in its own target so nothing bleeds over an edge
    gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,blank);gl.activeTexture(gl.TEXTURE0);gl.viewport(0,0,W/2,H/2);gl.clearColor(0,0,0,0);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);gl.uniform1f(u.res,2);
    hf.forEach((q,k)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,q.f);gl.clear(gl.COLOR_BUFFER_BIT);for(const it of R.items)if(it.soft===k)one(it,it.mode||0)});gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.clearColor(.03,.03,.035,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.uniform1f(u.res,1);
    // solid things from front to back, so hidden surfaces cost nothing
    const solid=R.items.filter(i=>!i.hide&&!i.blend).sort((a,b)=>(b.far?-1e4*b.far:b.m[14])-(a.far?-1e4*a.far:a.m[14]));for(const it of solid){if(it.soft!=null){gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,hf[it.soft].t);gl.activeTexture(gl.TEXTURE0)}one(it,it.soft!=null?7:it.mode||0)}
    u=progs[1].u;gl.useProgram(progs[1].p);gl.enable(gl.BLEND);gl.depthMask(false);for(const pass of[1,2])for(const it of R.items)if(!it.hide&&it.blend===pass)one(it,it.mode||0);
    gl.depthMask(true);return cv};
  return{render,mesh,texture,free,speaker,cv};
}
