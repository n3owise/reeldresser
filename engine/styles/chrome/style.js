// CHROME: polished metal lettering, thick glass and one luminous line in a dark car studio.
// Scenes come measured from layouts.js; this file draws metal, glass, light, speaker and transitions. draw() is a pure function of t.
import{W,H,clamp,lerp,prog,ease,rng,layer,once,setFont,LEAD}from'../../core/core.js';
import{makeGL,field}from'./gl.js';
import{layouts,builder,clean}from'./layouts.js';
export{layouts};
export const transitions=['lightSweep','glassPlate','shutter','counter','doors','whip'];
export const fonts={Metal:'archivo-800.ttf',Tall:'anton-400.ttf',Cap:'inter-tight-800.ttf'};
const VX=540,VY=800,F=1800,TINT={steel:[.94,1,1.06],gold:[1.42,.87,.40],smoke:[.50,.60,.68],ice:[.86,1.03,1.16]};
const mul=(a,b)=>{const r=[];for(let c=0;c<3;c++)for(let i=0;i<3;i++)r.push(a[i]*b[c*3]+a[3+i]*b[c*3+1]+a[6+i]*b[c*3+2]);return r}; // column major
const rot=(x,y,z)=>{const[a,b]=[Math.cos(x),Math.sin(x)],[c,d]=[Math.cos(y),Math.sin(y)],[e,f]=[Math.cos(z),Math.sin(z)];return mul(mul([c,0,-d,0,1,0,d,0,c],[1,0,0,0,a,b,0,-b,a]),[e,f,0,-f,e,0,0,0,1])};
const app=(m,v)=>[m[0]*v[0]+m[3]*v[1]+m[6]*v[2],m[1]*v[0]+m[4]*v[1]+m[7]*v[2],m[2]*v[0]+m[5]*v[1]+m[8]*v[2]];
const settle=(p,o=1.1)=>p<=0?0:p>=1?1:1-Math.exp(-6.2*p)*(Math.cos(9.2*p)+.35*Math.sin(9.2*p)*o)*(1-p*p*p);
const smooth=p=>p*p*(3-2*p);

export async function create({words,subject,plan}){
 const HR=subject.headW/248;
 const GL=makeGL(),cache=once(),P0=plan.scenes,B=P0.map(s=>s.t0);let SC=[];
 const at=i=>Math.max(0,words[i].s-LEAD);
 const [wl,wg]=layer(),[sl,sg]=layer(270,480),[sl2,sg2]=layer(270,480),[sp,pg]=layer(subject.w,subject.h),[rm,rg]=layer(subject.w>>1,subject.h>>1),[LA,ga]=layer(),[LB,gb]=layer(),[LM,gm]=layer(),[bl,bg]=layer(270,480),[mg]=layer(8,8);
 const mctx=mg.getContext('2d');

 // ---- metal ----
 const PX=560,PAD=26;
 const glyph=(font,ch,sx)=>cache('g'+font+ch+sx,()=>{let c,g,info;
  if(ch[0]==='@'){const[k,a,b,r,th]=ch.split(':');
   if(k==='@crown'){[c,g]=layer(760,520);g.lineJoin='round';g.lineWidth=16;const P=new Path2D('M70 440 L38 150 L232 292 L380 62 L528 292 L722 150 L690 440 Z');g.fill(P);g.stroke(P);for(const[x,y,q]of[[38,138,30],[380,52,38],[722,138,30]]){g.beginPath();g.arc(x+(x<100?6:x>700?-6:0),y,q,0,7);g.fill()}g.globalCompositeOperation='destination-out';g.beginPath();g.roundRect(104,372,552,14,7);g.fill();g.beginPath();g.moveTo(380,214);g.lineTo(424,282);g.lineTo(380,340);g.lineTo(336,282);g.fill();info={w:760,h:520,ix:0,iy:0}}
   else{const w=+a,h=+b;[c,g]=layer(w+2*PAD,h+2*PAD);g.beginPath();g.roundRect(PAD,PAD,w,h,+r);g.fill();g.globalCompositeOperation='destination-out';g.beginPath();g.roundRect(PAD+ +th,PAD+ +th,w-2*th,h-2*th,Math.max(1,r-th));g.fill()}}
  else{setFont(mctx,font,PX);const m=mctx.measureText(ch),l=m.actualBoundingBoxLeft,r=m.actualBoundingBoxRight,a=m.actualBoundingBoxAscent,d=m.actualBoundingBoxDescent;[c,g]=layer(Math.ceil((l+r)*sx)+2*PAD,Math.ceil(a+d)+2*PAD);setFont(g,font,PX);g.translate(PAD+l*sx,PAD+a);g.scale(sx,1);g.fillText(ch,0,0)}
  const f=field(c);let hole=null;if(/^[04689ABDOPQR]$/.test(ch)){let m=0;for(let i=0;i<f.w*f.h;i++)if(f.T[i*4+3]>.5&&f.T[i*4]>m){m=f.T[i*4];hole=[i%f.w-f.w/2,(i/f.w|0)-f.h/2,m]}}return{t:GL.glyphTex(f),w:f.w,h:f.h,hole}});
 const layout=(font,str,sx,track)=>cache('l'+font+str+sx+track,()=>{if(str[0]==='@'){const q=glyph(font,str,1);return{L:[{ch:str,x:0,y:0}],w:q.w-2*PAD,h:q.h-2*PAD}}
  setFont(mctx,font,PX);const L=[];let x0=1e9,x1=-1e9,ca=mctx.measureText('H').actualBoundingBoxAscent;const cs=[...str];
  cs.forEach((ch,i)=>{const pen=mctx.measureText(cs.slice(0,i+1).join('')).width-mctx.measureText(ch).width+i*track*PX;if(ch===' ')return;const m=mctx.measureText(ch),l=pen-m.actualBoundingBoxLeft,r=pen+m.actualBoundingBoxRight;x0=Math.min(x0,l);x1=Math.max(x1,r);L.push({ch,x:(l+r)/2*sx,y:(m.actualBoundingBoxDescent-m.actualBoundingBoxAscent)/2+ca/2})});
  const mid=(x0+x1)/2*sx;L.forEach(q=>q.x-=mid);return{L,w:(x1-x0)*sx,h:ca}});
 const project=(p,cam)=>{const k=F/(F+p[2]-cam[2]);return[VX+(p[0]-VX-cam[0])*k,VY+(p[1]-VY-cam[1])*k,k]};
 // returns transforms for every letter of a metal item at time t
 const letters=(it,t,T0)=>{const font=it.font||'Metal',sx=it.sx||1,str=it.icon||(it.words.map(i=>clean(words[i].w)).join(' ')).toUpperCase(),Lw=layout(font,str,sx,it.track||0),s=it.w?it.w/Lw.w:it.h/Lw.h,n=Lw.L.length,t0=it.at??at(it.words[0])-.02,out=[],life=t-T0;
  const wr=rot((it.rx||0)*Math.PI/180,((it.ry||0)+(it.dry||0)*life+Math.sin(t*1.1+(it.y||0))*(it.sway??1.6))*Math.PI/180,(it.rz||0)*Math.PI/180);
  const wordStart=it.byWord?it.words.flatMap(i=>[...clean(words[i].w)].map(()=>at(i)-.02)):null;
  Lw.L.forEach((q,i)=>{const o=it.from==='centre'?Math.abs(i-(n-1)/2):it.from==='right'?n-1-i:i,p=prog(t,(wordStart?wordStart[i]:t0)+o*(it.stag??.028),it.d||.62);if(p<=0)return;let x=0,y=0,z=0,ax=0,ay=0,az=0,al=clamp(p*9),v=0;const e=settle(p),e5=ease.out5(p);
   switch(it.enter){case'slam':z=-950*(1-ease.out3(clamp(p*2.1)))+70*Math.sin(clamp((p-.47)/.4)*Math.PI);ax=.5*(1-e);al=clamp(p*15);break;
    case'swing':ay=-1.75*(1-e);z=120*(1-e5);al=clamp((p-.04)*12);break;
    case'rise':y=(it.h||200)*1.15*(1-settle(p,.7));ax=1.25*(1-e);break;
    case'drop':{const f=clamp(p/.42),b=p<.42?0:Math.abs(Math.sin((p-.42)/.58*Math.PI*1.5))*(1-p)**1.6*.32;y=-900*(1-f*f)-900*b*.35;az=(i%2?1:-1)*.12*(1-e);al=clamp(p*14);break}
    case'spin':ay=-6.0*(1-e5);y=-520*(1-ease.out3(clamp(p*1.4)));ax=.25*(1-e);al=clamp(p*10);break;
    case'still':al=1;break}
   const off=[q.x*s+x,q.y*s+y,z],w0=app(wr,off),C=[it.x+w0[0],it.y+w0[1],(it.z||0)+w0[2]],R=mul(wr,rot(ax,ay,az)),G=glyph(font,q.ch,sx);
   out.push({G,C,R,s,D:(it.depth||90)/s,wo:[q.x,q.y],ws:[Math.max(Lw.w*.5,Lw.h),Lw.h*.5],al,p})});
  return{out,s,Lw}};
 const metal=(it,t,T0,cam,o={})=>{const{out,s:S0,Lw}=letters(it,t,T0);if(!out.length)return null;const tint=TINT[it.tint||'steel'],t0=it.at??at((it.words||[0])[0]),sw=lerp(-2.4,3.4,prog(t,t0+(it.sweepAt??.32),1.05)),idle=Math.sin(t*.55+1.3)*.028;
  out.sort((a,b)=>Math.hypot(b.C[0]-VX,b.C[1]-VY)-Math.hypot(a.C[0]-VX,a.C[1]-VY));let bb=[1e9,1e9,-1e9,-1e9];GL.clear();
  for(const q of out){const hx=q.G.w/2,hy=q.G.h/2,b=[1e9,1e9,-1e9,-1e9];let near=false;for(const x of[-hx,hx])for(const y of[-hy,hy])for(const z of[0,q.D]){const v=app(q.R,[x*q.s,y*q.s,z*q.s]),P=[q.C[0]+v[0],q.C[1]+v[1],q.C[2]+v[2]];if(F+P[2]-cam[2]<60)near=true;const r=project(P,cam);b[0]=Math.min(b[0],r[0]);b[1]=Math.min(b[1],r[1]);b[2]=Math.max(b[2],r[0]);b[3]=Math.max(b[3],r[1])}
   const bx=near?[0,0,W,H]:b;GL.metal(q.G.t,{VP:[VX,VY],cam,R:q.R,C:q.C,s:q.s,D:q.D,F,ts:[q.G.w,q.G.h],wo:q.wo,ws:q.ws,bev:it.bevel||clamp(q.s*34,13,26),tilt:it.tilt||.95,yaw:(it.yaw||0)+idle-(cam[0]/F)*.16+(it.dyaw||0)*(t-T0),pit:(it.pit??(q.s<.42?.05:.02))+Math.sin(t*.8)*.006,rough:it.rough??.8,expo:(it.expo||(q.s<.42?1.3:1.08))*(o.expo||1),sweep:sw,alpha:o.matte?1:q.al*(o.alpha??1),curve:it.curve??(q.s<.42?.2:.30),matte:o.matte?1:0,tint,warm:it.tint==='gold'?.85:0,clean:clamp((330-(it.px||330))/200)*.62,aa:q.s<.46&&!near?2:1},bx);
   bb=[Math.min(bb[0],bx[0]),Math.min(bb[1],bx[1]),Math.max(bb[2],bx[2]),Math.max(bb[3],bx[3])]}
  const X=clamp(Math.floor(bb[0])-4,0,W),Y=clamp(Math.floor(bb[1])-4,0,H);return{half:Lw.h*S0/2,r:[X,Y,clamp(Math.ceil(bb[2])+4,0,W)-X,clamp(Math.ceil(bb[3])+4,0,H)-Y]}};
 const shadow=(g,src,dx,dy,blur,al)=>{sg.globalCompositeOperation='copy';sg.filter='none';sg.drawImage(src,0,0,270,480);sg.globalCompositeOperation='source-in';sg.fillStyle='#01060a';sg.fillRect(0,0,270,480);sg2.globalCompositeOperation='copy';sg2.filter=`blur(${blur/4}px)`;sg2.drawImage(sl,0,0);g.save();g.globalAlpha=al;g.drawImage(sl2,dx,dy,W,H);g.restore()};
 const drawMetal=(g,it,t,T0,cam,k=1)=>{const v=clamp((t-((it.at??at((it.words||[0])[0]))-.02))/.3);const b=metal(it,t,T0,cam,{alpha:k});if(!b||b.r[2]<=0||b.r[3]<=0)return;wg.clearRect(0,0,W,H);wg.drawImage(GL.cv,...b.r,...b.r);
  if(it.floor){const fy=project([0,it.y+b.half+3,it.z||0],cam)[1];g.save();g.beginPath();g.rect(0,fy,W,H);g.clip();g.translate(0,2*fy);g.scale(1,-1);g.filter='blur(5px)';g.globalAlpha=.36;g.drawImage(wl,0,0);g.restore();g.save();const q=g.createLinearGradient(0,fy,0,fy+420);q.addColorStop(0,'rgba(3,9,13,0)');q.addColorStop(1,'rgba(3,9,13,.6)');g.fillStyle=q;g.fillRect(0,fy,W,H);g.restore();
   g.save();g.globalAlpha=.6*v;g.translate(VX+(it.x-VX-cam[0]),fy+3);g.scale(1,.028);const s=g.createRadialGradient(0,0,0,0,0,(it.w||600)*.56);s.addColorStop(0,'#000');s.addColorStop(.75,'rgba(0,0,0,.7)');s.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=s;g.fillRect(-700,-700,1400,1400);g.restore()}
  if(it.shadow!==0&&it.layer!=='back')shadow(g,wl,2,10,7,.8);if(it.shadow!==0&&F+(it.z||0)-cam[2]>500)shadow(g,wl,6,it.layer==='back'?34:26,it.layer==='back'?34:20,it.layer==='back'?.6:.72);
  g.drawImage(wl,...b.r,...b.r)};

 // ---- glass ----
 const drawPlate=(g,src,q,cam,o={})=>{const R=rot((q.rx||0)*Math.PI/180,(q.ry||0)*Math.PI/180,(q.rz||0)*Math.PI/180),C=[q.x,q.y,q.z||0],b=[1e9,1e9,-1e9,-1e9],D=q.depth||34,kk=F/(F+C[2]-cam[2]);if(kk<=0||kk>5)return;for(const x of[-1,1])for(const y of[-1,1])for(const z of[0,D]){const v=app(R,[x*q.w/2,y*q.h/2,z]),r=project([C[0]+v[0],C[1]+v[1],C[2]+v[2]],cam);b[0]=Math.min(b[0],r[0]);b[1]=Math.min(b[1],r[1]);b[2]=Math.max(b[2],r[0]);b[3]=Math.max(b[3],r[1])}
  if(b[2]<0||b[0]>W||b[3]<0||b[1]>H)return;
  if(q.shadow!==0){sg.globalCompositeOperation='source-over';sg.clearRect(0,0,270,480);sg.fillStyle='#01060a';sg.beginPath();sg.roundRect((b[0]+14)/4,(b[1]+38)/4,(b[2]-b[0]-28)/4,(b[3]-b[1]-20)/4,10);sg.fill();sg2.globalCompositeOperation='copy';sg2.filter='blur(6.5px)';sg2.drawImage(sl,0,0);g.save();g.globalAlpha=.55*(q.alpha??1);g.drawImage(sl2,0,0,W,H);g.restore()}
  bg.globalCompositeOperation='copy';bg.filter='blur(7px)';bg.drawImage(src,0,0,270,480);GL.behind(src,bl);GL.clear();
  GL.glass({VP:[VX,VY],cam,R,C,s:1,D,F,hs:[q.w/2,q.h/2],rad:q.r||44,bw:q.bw||30,clear:q.clear??.12,alpha:q.alpha??1,yaw:q.yaw||0,refr:q.refr||46,glow:q.glow??.5,smoke:q.smoke??1,tint:q.tint||[.13,.19,.23]},b);g.drawImage(GL.cv,0,0)};
 const place=(c,x,y,z,cam)=>{const[a,b,k]=project([x,y,z],cam);c.translate(a,b);c.scale(k,k)};
 const plateState=(it,t,T0)=>{const p=prog(t,it.at??T0,it.d||.75),e=settle(p,.8),q={...it,yaw:Math.sin(t*.5)*.03+(1-ease.out3(p))*.25};switch(it.enter){case'left':q.x=it.x-1150*(1-e);q.ry=(it.ry||0)-38*(1-e);break;case'right':q.x=it.x+1150*(1-e);q.ry=(it.ry||0)+38*(1-e);break;case'up':q.y=it.y+(1250)*(1-e);q.rx=(it.rx||0)+30*(1-e);break;case'grow':q.h=Math.max(90,it.h*settle(p,.6));q.y=it.y+it.h/2-q.h/2;break}q.ry=(q.ry||0)+Math.sin(t*.9+it.y)*.8;q.vis=p>0;return q};

 // ---- captions ----
 const caption=(g,it,t,cam,par)=>{const kk=F/(F+((par||it).z||0)-cam[2]);if(kk<=0||kk>5)return;g.save();if(par){place(g,par.x,par.y,par.z||0,cam);g.transform(Math.cos((par.ry||0)*Math.PI/180),Math.sin((par.rz||0)*Math.PI/180),-Math.sin((par.rz||0)*Math.PI/180),1,0,0);g.translate(it.x||0,it.y||0)}else place(g,it.x,it.y,it.z||0,cam);
  const sz=it.size||84,lh=sz*(it.lh||1.12),n=it.lines.length;setFont(g,'Cap',sz,-.018);g.textBaseline='alphabetic';const out=it.until?1-prog(t,it.until,.16):1;
  it.lines.forEach((ln,j)=>{const ws=ln.map(i=>words[i].w),sp=sz*.24,wd=ws.map(w=>g.measureText(w).width),tw=wd.reduce((a,b)=>a+b,0)+sp*(ws.length-1);let x=it.align==='left'?0:-tw/2;const y=(j-(n-1)/2)*lh+sz*.355;
   ln.forEach((i,m)=>{const p=prog(t,at(i),.34);if(p>0&&out>0){const e=ease.back(p,2.1),k=lerp(.82,1,e),a=clamp(p*4.5)*out;g.save();g.globalAlpha=a;g.translate(x+wd[m]/2,y+(1-ease.out3(p))*sz*.42-(1-out)*20);g.scale(k,k);g.fillStyle='rgba(0,7,12,.55)';g.shadowColor='rgba(0,8,14,.95)';g.shadowBlur=26;g.shadowOffsetY=6;g.fillText(ws[m],-wd[m]/2,0);g.shadowColor='transparent';
     const q=g.createLinearGradient(0,-sz*.75,0,sz*.1);q.addColorStop(0,'#ffffff');q.addColorStop(1,'#d3e4ec');g.fillStyle=q;g.fillText(ws[m],-wd[m]/2,0);const f=1-prog(t,at(i)+.05,.45);if(f>0&&p>.1){g.globalCompositeOperation='source-over';g.globalAlpha=a*f*.75;g.fillStyle='#ffc98a';g.fillText(ws[m],-wd[m]/2,0)}g.restore()}x+=wd[m]+sp})});g.restore()};

 // ---- luminous line ----
 const poly=it=>cache('p'+JSON.stringify(it.pts),()=>{const P=it.pts,o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)];for(let k=0;k<40;k++){const u=k/40,h=(q)=>.5*((2*b[q])+(-a[q]+c[q])*u+(2*a[q]-5*b[q]+4*c[q]-d[q])*u*u+(-a[q]+3*b[q]-3*c[q]+d[q])*u*u*u);o.push([h(0),h(1),b[2]!==undefined?h(2):0])}}o.push([...P.at(-1),0].slice(0,3));const L=[0];for(let i=1;i<o.length;i++)L.push(L[i-1]+Math.hypot(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1]));return{o,L}});
 const line=(g,it,t,T0,cam)=>{const{o,L}=poly(it),tot=L.at(-1);let p=ease.inOut(prog(t,it.at??T0,it.d||1));if(it.p0)p=lerp(it.p0,1,p);if(p<=0)return;const end=p*tot,pt=[];for(let i=0;i<o.length&&L[i]<=end;i++)pt.push(o[i]);const i=pt.length;if(i<o.length){const u=(end-L[i-1])/(L[i]-L[i-1]);pt.push(o[i].map((v,q)=>lerp(o[i-1][q],v,u)))}if(pt.length<2)return;
  const P=pt.map(q=>project([q[0],q[1],q[2]+(it.z||0)],cam));if(P.some(q=>q[2]<=0||q[2]>9))return;const path=()=>{g.beginPath();P.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]))};const col=it.warm?['255,140,44','255,196,120','255,244,226']:['58,178,214','128,220,244','238,252,255'],k=it.k||1;
  const stroke=()=>{g.save();g.lineCap=g.lineJoin='round';g.globalCompositeOperation='lighter';for(const[w,a,c]of[[46,.05,0],[24,.10,0],[12,.26,1],[5.5,1,2]]){g.lineWidth=w*k;g.strokeStyle=`rgba(${col[c]},${a})`;path();g.stroke()}g.restore()};
  if(it.floor){const fy=project([0,it.floor,it.z||0],cam)[1];g.save();g.beginPath();g.rect(0,fy,W,H);g.clip();g.translate(0,2*fy);g.scale(1,-1);g.globalAlpha=.22;g.filter='blur(5px)';stroke();g.restore()}
  stroke();const h=P.at(-1),pu=1+.12*Math.sin(t*7);g.save();g.globalCompositeOperation='lighter';for(const[r,a]of[[120,.30],[42,.7]]){const q=g.createRadialGradient(h[0],h[1],0,h[0],h[1],r*pu*k);q.addColorStop(0,`rgba(${col[1]},${a})`);q.addColorStop(1,`rgba(${col[0]},0)`);g.fillStyle=q;g.fillRect(h[0]-r*2,h[1]-r*2,r*4,r*4)}g.fillStyle='#fff';g.beginPath();g.arc(h[0],h[1],10*k,0,7);g.fill();g.restore()};

 // ---- speaker: grade, cool and amber rim, falloff ----
 const speaker=(g,bmp,s,t,T0,cam)=>{const w=subject.w,h=subject.h,k=s.s,x0=s.cx-subject.headCx*k,y0=s.top-subject.headTop*k;pg.reset();pg.drawImage(bmp,0,0);
  pg.globalCompositeOperation='multiply';let q=pg.createLinearGradient(0,0,0,h);const f=s.fall??1;q.addColorStop(0,'#fbfaf9');q.addColorStop(.42,'#f3f1ef');q.addColorStop(.74,f?'#b3afac':'#e4e2e0');q.addColorStop(1,f?'#2b2c2f':'#9b9a9a');pg.fillStyle=q;pg.fillRect(0,0,w,h);
  q=pg.createLinearGradient(subject.headCx-420*HR,0,subject.headCx+470*HR,0);q.addColorStop(0,'#ffffff');q.addColorStop(.55,'#fafafa');q.addColorStop(1,'#a3adb3');pg.fillStyle=q;pg.fillRect(0,0,w,h);
  pg.globalCompositeOperation='screen';for(const[dx,dy,c,a]of[[4.2*HR,4.6*HR,s.rimL||'#a9d3e6',.40],[-4.6*HR,3*HR,s.rimR||'#9cc6da',.25]]){rg.reset();rg.drawImage(bmp,0,0,w/2,h/2);rg.globalCompositeOperation='source-in';rg.fillStyle=c;rg.fillRect(0,0,w,h);rg.globalCompositeOperation='destination-out';rg.filter=`blur(${5.5*HR}px)`;rg.drawImage(bmp,dx,dy,w/2,h/2);rg.filter='none';rg.globalCompositeOperation='destination-in';const m=rg.createLinearGradient(0,0,0,h/2);{const a=subject.headTop/h,b=a+.55*subject.headW/h;m.addColorStop(0,'rgba(0,0,0,.42)');m.addColorStop(clamp(a),'rgba(0,0,0,.42)');m.addColorStop(clamp(b,0,.55),'rgba(0,0,0,.95)')}m.addColorStop(.6,'rgba(0,0,0,.8)');m.addColorStop(.95,'rgba(0,0,0,.1)');rg.fillStyle=m;rg.fillRect(0,0,w,h);pg.globalAlpha=a;pg.drawImage(rm,0,0,w,h)}
  pg.globalAlpha=1;pg.globalCompositeOperation='destination-in';pg.drawImage(bmp,0,0);
  const[a,b,m]=project([x0,y0,s.z||0],cam);if(m<=0||m>5)return;g.save();if(m>1.6)g.globalAlpha=clamp((5-m)/3);if(s.shadow!==0&&m<1.6){sg.globalCompositeOperation='copy';sg.filter='none';sg.drawImage(sp,a/4,b/4,w*k*m/4,h*k*m/4);sg.globalCompositeOperation='source-in';sg.fillStyle='#01060a';sg.fillRect(0,0,270,480);sg2.globalCompositeOperation='copy';sg2.filter='blur(7px)';sg2.drawImage(sl,0,0);g.save();g.globalAlpha*=.55;g.drawImage(sl2,18,26,W,H);g.restore()}
  g.drawImage(sp,a,b,w*k*m,h*k*m);if(s.dim){g.globalCompositeOperation='source-over'}g.restore()};

 // ---- studio set ----
 const COL={w:[.92,.98,1.0],c:[.46,.80,.98],a:[1.0,.60,.30]};
 const set=(g,s,t,cam,ex)=>{const bar=[],bc=[],br=[];for(let i=0;i<6;i++){const q=s.boxes[i];if(!q){bar.push(0,0,1,1);bc.push(0,0,0,0);br.push(0);continue}bar.push(q[0],q[1],q[2],q[3]);bc.push(...COL[q[5]],q[4]);br.push(q[6])}
  const r=s.ray;GL.set({off:[cam[0]*.35,cam[1]*.35],zoom:1+Math.min(cam[2],900)/F*.55,hz:s.hz,amb:s.amb,pool:s.pool,time:t,ex,pc:s.pc,bar,bc,br,ray:r?[r[0],r[1],r[2]*(.25+.75*ease.out3(prog(t,r[3],.5))),0]:[0,0,0,0]});g.imageSmoothingQuality='high';g.drawImage(GL.cv,0,960,540,960,0,0,W,H)};

 // ---- one scene ----
 const camera=(s,t,i)=>{const T0=B[i],T1=P0[i].out,p=clamp((t-T0)/(T1-T0)),a=s.cam[0],b=s.cam[1],e=lerp(p,ease.out3(clamp(p)),.45);const c=[0,1,2].map(j=>lerp(a[j],b[j],e));c[0]+=Math.sin(t*.9)*7;c[1]+=Math.sin(t*1.23+1)*4;
  for(const h of s.hits){const u=t-h;if(u>0&&u<.5){const d=Math.exp(-u*11);c[1]+=Math.sin(u*62)*13*d;c[2]+=46*d*clamp(u/.03)}}return c};
 const scene=(i,t,g,bmp,camX)=>{const s=SC[i],T0=B[i],cam=camera(s,t,i);if(camX)camX.forEach((v,j)=>cam[j]=lerp(cam[j],v,camX.k));g.reset();const ex=i?1:lerp(.3,1,ease.out3(prog(t,-.08,.5)));set(g,s.set,t,cam,ex);
  const items=s.items,plates=new Map(),draw=it=>{if(it.until&&it.type!=='caption'&&t>it.until+.3)return;switch(it.type){case'metal':drawMetal(g,it,t,T0,cam);break;case'line':line(g,it,t,T0,cam);break;case'caption':caption(g,it,t,cam,it.on&&plates.get(it.on));break;case'plate':{const q=plateState(it,t,T0);plates.set(it.id,q);if(q.vis)drawPlate(g,g.canvas,q,cam);break}}};
  for(const it of items)if(it.layer==='back')draw(it);
  if(s.window){const q=s.window,[a,b,k]=project([q.x,q.y,q.z||0],cam);g.save();g.beginPath();g.roundRect(a-q.w/2*k,b-q.h/2*k,q.w*k,q.h*k,q.r*k);g.clip();const gr=g.createRadialGradient(a,b-80,60,a,b,q.h*.7);gr.addColorStop(0,'rgba(196,112,44,.95)');gr.addColorStop(.55,'rgba(84,44,24,.95)');gr.addColorStop(1,'rgba(12,16,20,.96)');g.fillStyle=gr;g.fillRect(0,0,W,H);speaker(g,bmp,s.speaker,t,T0,cam);const v=g.createLinearGradient(0,b-q.h/2*k,0,b+q.h/2*k);v.addColorStop(0,'rgba(0,6,10,.45)');v.addColorStop(.16,'rgba(0,6,10,0)');v.addColorStop(.6,'rgba(0,6,10,0)');v.addColorStop(1,'rgba(0,6,10,.85)');g.fillStyle=v;g.fillRect(0,0,W,H);g.restore()}
  else if(s.speaker)speaker(g,bmp,s.speaker,t,T0,cam);
  if(s.speaker&&!s.window){const v=g.createLinearGradient(0,1300,0,H);v.addColorStop(0,'rgba(2,8,12,0)');v.addColorStop(.4,'rgba(2,8,12,.46)');v.addColorStop(1,'rgba(2,8,12,.88)');g.fillStyle=v;g.fillRect(0,1300,W,H-1300)}
  for(const it of items)if(it.layer!=='back')draw(it);return cam};

 // ---- transitions ----
 const slat=(g,y,h,k,seed,dark)=>{if(h<1)return;const q=g.createLinearGradient(0,y,0,y+h),b=k*255|0,c=(m,a=1)=>`rgba(${Math.min(255,b*m*.92)|0},${Math.min(255,b*m*1.0)|0},${Math.min(255,b*m*1.06)|0},${a})`;q.addColorStop(0,c(2.4));q.addColorStop(.05,c(1.5));q.addColorStop(.42,c(.95));q.addColorStop(.5,c(.28));q.addColorStop(.86,c(.62));q.addColorStop(.96,c(.95));q.addColorStop(1,'#020507');g.fillStyle=q;g.fillRect(0,y,W,h+1)};
 const brushed=()=>cache('br',()=>{const[c,g]=layer(),r=rng(7);for(let i=0;i<2600;i++){g.fillStyle=r()>.5?`rgba(255,255,255,${r()*.05})`:`rgba(0,0,0,${r()*.09})`;g.fillRect(r()*W-400,r()*H,300+r()*900,1+r()*1.5)}return c});
 const glow=(g,x,w,a,c='214,240,255')=>{const q=g.createLinearGradient(x-w,0,x+w,0);q.addColorStop(0,`rgba(${c},0)`);q.addColorStop(.35,`rgba(${c},${a*.18})`);q.addColorStop(.5,`rgba(${c},${a})`);q.addColorStop(.65,`rgba(${c},${a*.18})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x-w,-900,2*w,H+1800)};
 const TR={
  lightSweep(g,p,tr){const dir=tr.dir||1,e=ease.inOut(p),x=lerp(-420,1500,dir>0?e:1-e),c=tr.warm?'255,196,128':'214,240,255';g.drawImage(LA,0,0);gm.reset();gm.save();gm.translate(x,960);gm.rotate(.16);const q=gm.createLinearGradient(-70*dir,0,70*dir,0);q.addColorStop(0,'#000');q.addColorStop(1,'rgba(0,0,0,0)');gm.fillStyle=q;gm.fillRect(-2600,-2200,5200,4400);gm.restore();gm.globalCompositeOperation='source-in';gm.drawImage(LB,0,0);g.drawImage(LM,0,0);g.save();g.globalCompositeOperation='screen';g.translate(x,960);g.rotate(.16);g.translate(0,-960);glow(g,0,560,.42,c);glow(g,0,130,1,'255,255,255');glow(g,dir*-190,40,.5,c);g.restore()},
  glassPlate(g,p,tr){const e=smooth(p),v=tr.axis==='y',x=v?540:lerp(1750,-670,e)*1,y=v?lerp(2700,-800,e):960;g.drawImage(LA,0,0);gm.reset();const q=v?gm.createLinearGradient(0,y-330,0,y+330):gm.createLinearGradient(x-300,0,x+300,0);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'#000');gm.fillStyle=q;gm.fillRect(0,0,W,H);gm.globalCompositeOperation='source-in';gm.drawImage(LB,0,0);g.drawImage(LM,0,0);drawPlate(g,g.canvas,v?{x,y,w:1500,h:1150,r:60,bw:120,refr:170,rx:-14,clear:.10,smoke:1,tint:[.55,.68,.74],yaw:e*.5,depth:120,shadow:0}:{x,y,w:980,h:2300,r:70,bw:130,refr:190,ry:16,rz:4,clear:.10,smoke:1,tint:[.55,.68,.74],yaw:e*.5,depth:130,shadow:0},[0,0,0])},
  shutter(g,p){const n=11,h=H/n;g.drawImage(p<.5?LA:LB,0,0);for(let i=0;i<n;i++){const o=Math.abs(i-(n-1)/2)/n*.22,c=p<.5?ease.inOut(clamp((p-o)/(.5-.22*.5-.02))):1-ease.inOut(clamp((p-.5-(.11-o*.5))/(.5-.12))),hh=h*c;if(c<=0)continue;const yc=(i+.5)*h;g.fillStyle=`rgba(0,4,8,${.75*c})`;g.fillRect(0,yc-h/2,W,h);slat(g,yc-hh/2,hh,.20+.42*c*(1-Math.abs(i/(n-1)-.32)),i)}g.save();g.globalAlpha=clamp(1-Math.abs(p-.5)*2.4);g.drawImage(brushed(),0,0);g.globalCompositeOperation='screen';g.rotate(0);glow(g,lerp(-200,1300,p),330,.35);g.restore()},
  doors(g,p){const c=p<.46?ease.in3(clamp(p/.44)):p<.54?1:1-ease.inOut(clamp((p-.54)/.46)),open=p>=.5;g.drawImage(open?LB:LA,0,0);const w=560*c;for(const d of[-1,1]){const x=d<0?w-560:W-w;g.save();g.translate(x,0);g.shadowColor='rgba(0,0,0,.9)';g.shadowBlur=60;const q=g.createLinearGradient(0,0,560,0),st=[[0,'#0d151a'],[.25,'#33434c'],[.52,'#8fa4b0'],[.60,'#26323a'],[.82,'#1b252c'],[.955,'#4d606b'],[.985,'#dfeef6'],[1,'#0a1014']];for(const[o,k]of st)q.addColorStop(d<0?o:1-o,k);g.fillStyle=q;g.fillRect(0,-10,560,H+20);g.shadowBlur=0;g.beginPath();g.rect(0,0,560,H);g.clip();g.drawImage(brushed(),0,0);for(const yy of[470,1450]){g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,yy,560,5);g.fillStyle='rgba(220,240,250,.25)';g.fillRect(0,yy+5,560,2)}g.restore()}
   if(c>.55){g.save();g.globalCompositeOperation='screen';glow(g,540,260,.9*(c-.55)/.45,'255,176,96');g.restore()}},
  whip(g,p,tr){const n=26,dir=tr.dir||1;for(let i=0;i<n;i++){const e=ease.inOut(clamp(p+(i/(n-1)-.5)*.10)),x=-dir*e*W;g.globalAlpha=1/(i+1);const f=c=>c;g.drawImage(LA,x,0);g.drawImage(LB,x+dir*W,0)}g.globalAlpha=1;g.save();g.globalCompositeOperation='screen';glow(g,lerp(dir>0?1300:-200,dir>0?-200:1300,p),420,.35*Math.sin(p*Math.PI));g.restore()},
  counter(g,p,tr,i,t,bmp){ // camera flies through the counter of a metal letter
   const s=SC[i-1],{it,letter}=tr.through,{out}=letters(it,t,B[i-1]),q=out[letter],h=q.G.hole,C0=app(q.R,[h[0]*q.s,h[1]*q.s,0]),P=[q.C[0]+C0[0],q.C[1]+C0[1],q.C[2]],dist=F+P[2],e=p**1.55,near=(dist+(it.depth||90)+40)*(1-Math.exp(-2.6*e))/(1-Math.exp(-2.6)),k=ease.out3(clamp(p*1.7));const cx=[P[0]-VX,P[1]-VY,near];cx.k=1;const c0=camera(s,t,i-1),cam=[lerp(c0[0],cx[0],k),lerp(c0[1],cx[1],k),c0[2]+near*(1-c0[2]/dist)];cam.k=1;
   scene(i-1,t,ga,bmp,cam);g.drawImage(LA,0,0);const bb=metal({...it},t,B[i-1],cam,{matte:1});const full=ease.inOut(clamp((p-.93)/.07));gm.reset();gm.drawImage(GL.cv,0,0);gm.globalCompositeOperation='source-in';const z=lerp(.72,1,ease.out3(p));gm.fillStyle='#04090d';gm.fillRect(0,0,W,H);gm.globalCompositeOperation='source-atop';gm.drawImage(LB,540-540*z,960-960*z,W*z,H*z);g.globalAlpha=clamp(p*5);g.drawImage(LM,0,0);if(full>0){g.globalAlpha=full;g.drawImage(LB,540-540*z,960-960*z,W*z,H*z)}g.globalAlpha=1}
 };
 // widest counter (0 4 6 8 9 A B D O P Q R) of the big metal words in a scene, or null
 const opening=s=>{let best=null;for(const it of s.items)if(it.type==='metal'&&it.big){const str=it.words.map(i=>clean(words[i].w)).join(' ').toUpperCase(),L=layout(it.font,str,it.sx,0),k=it.w/L.w;L.L.forEach((q,letter)=>{const h=glyph(it.font,q.ch,it.sx).hole;if(h&&h[2]*k>9&&(!best||h[2]*k>best.r))best={it,letter,r:h[2]*k}})}return best};
 SC=P0.map(builder({words,subject,scenes:P0,metalSize:(f,str,sx)=>layout(f,str,sx,0),capWidth:ws=>{setFont(mctx,'Cap',100,-.018);return(ws.reduce((a,w)=>a+mctx.measureText(w).width,0)+24*(ws.length-1))/100}}));
 const used=[];const TRS=P0.map((s,i)=>{if(!i)return null;const dir=i%2?1:-1,tr={type:s.trans,dir,warm:s.layout==='gold'||s.layout==='window',axis:i%2?'x':'y'};if(tr.type==='counter'){tr.through=opening(SC[i-1]);if(!tr.through)tr.type=used[i-1]==='glassPlate'||P0[i+1]?.trans==='glassPlate'?'lightSweep':'glassPlate'}used[i]=tr.type;return tr});
 const grain=k=>cache('n'+k,()=>{const[c,g]=layer(360,360),r=rng(91+k),d=g.createImageData(360,360);for(let i=0;i<d.data.length;i+=4){const v=128+(r()+r()-1)*74;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);return c});
 const [fin,fg]=layer();
 return{async draw(G,t,bmp){let i=0;while(i+1<SC.length&&t>=B[i+1])i++;const g=fg;g.reset();
  if(i>0&&t<P0[i].in){const tr=TRS[i],p=clamp((t-B[i])/(P0[i].in-B[i]));scene(i,t,gb,bmp);if(tr.type!=='counter')scene(i-1,t,ga,bmp);TR[tr.type](g,p,tr,i,t,bmp)}else{scene(i,t,ga,bmp);g.drawImage(LA,0,0)}
  // bloom, vignette, grain
  sg.globalCompositeOperation='copy';sg.filter='brightness(.62) contrast(3.4)';sg.drawImage(fin,0,0,270,480);sg.filter='none';sg2.globalCompositeOperation='copy';sg2.filter='blur(9px)';sg2.drawImage(sl,0,0);g.globalCompositeOperation='screen';g.globalAlpha=.20;g.imageSmoothingQuality='high';g.drawImage(sl2,0,0,W,H);g.globalAlpha=1;
  g.globalCompositeOperation='multiply';const v=g.createRadialGradient(540,900,640,540,900,1260);v.addColorStop(0,'#fff');v.addColorStop(1,'#6d7a82');g.fillStyle=v;g.fillRect(0,0,W,H);
  g.globalCompositeOperation='overlay';g.globalAlpha=.10;const f=Math.floor(t*25+.001),r=rng(f*7919+3),ox=r()*360|0,oy=r()*360|0,n=grain(f%4);for(let y=-oy;y<H;y+=360)for(let x=-ox;x<W;x+=360)g.drawImage(n,x,y);g.globalAlpha=1;g.globalCompositeOperation='source-over';G.drawImage(fin,0,0)}}}
