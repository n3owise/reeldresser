// Scrapbook materials: torn paper, scissor-cut letters, photocopies, tape, staples, crayon, paint.
import{W,H,clamp,lerp,rng,layer,setFont}from'../../core/core.js';
export const C={pink:'#ff3f8e',tomato:'#f2402b',cobalt:'#2146d6',butter:'#ffd652',ink:'#1a1613',news:'#cfcabd',white:'#f8f4ea',rose:'#ffb3cf',sky:'#9db8f5'};
export const TAU=Math.PI*2;
export const dark=c=>c===C.ink||c===C.cobalt||c===C.tomato||c===C.pink;
export const noise=seed=>{const r=rng(seed),v=Array.from({length:256},()=>r());return x=>{const i=Math.floor(x),f=x-i,s=f*f*(3-2*f);return v[i&255]*(1-s)+v[i+1&255]*s}};

// ---------- fibre grain, stored around neutral grey (use with 'hard-light')
let GR;
export function grain(){if(GR)return GR;const n=512,r=rng(41),h=new Float32Array(n*n);
 for(const[f,a]of[[8,5],[32,5],[128,7],[256,11],[512,15]]){const v=new Float32Array(f*f).map(()=>r()-.5),k=f/n;for(let y=0;y<n;y++){const Y=y*k|0,ty=y*k-Y,A=Y*f,B=(Y+1)%f*f;for(let x=0;x<n;x++){const X=x*k|0,tx=x*k-X,X1=(X+1)%f;h[y*n+x]+=a*((v[A+X]*(1-tx)+v[A+X1]*tx)*(1-ty)+(v[B+X]*(1-tx)+v[B+X1]*tx)*ty)}}}
 const[c,g]=layer(n,n);g.fillStyle='#808080';g.fillRect(0,0,n,n);
 for(let i=0;i<620;i++){const x=r()*n,y=r()*n,a=r()*6.3,l=6+r()*22;g.strokeStyle=r()<.55?`rgba(255,255,255,${.1+r()*.25})`:`rgba(0,0,0,${.08+r()*.2})`;g.lineWidth=.6+r()*.8;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*.5,y+Math.sin(a)*l*.5,x+Math.cos(a+r()-.5)*l,y+Math.sin(a+r()-.5)*l);g.stroke()}
 const im=g.getImageData(0,0,n,n),d=im.data;for(let i=0;i<n*n;i++){const v=clamp(d[i*4]+h[i]*2.1,30,225);d[i*4]=d[i*4+1]=d[i*4+2]=v}g.putImageData(im,0,0);return GR=c}
const grained=(q,w,h,a,seed,op='hard-light')=>{const p=q.createPattern(grain(),'repeat'),r=rng(seed*7+3);p.setTransform(new DOMMatrix().translate(r()*512,r()*512).rotate(r()*4|0?90:0));q.save();q.globalCompositeOperation=op;q.globalAlpha=a;q.fillStyle=p;q.fillRect(-80,-80,w+160,h+160);q.restore()};
// speckled holes: worn ink, dry paint, wax crayon
let SP;
const speck=()=>{if(SP)return SP;const n=512,r=rng(9),[c,g]=layer(n,n),im=g.createImageData(n,n),G=grain().getContext('2d').getImageData(0,0,n,n).data;for(let i=0;i<n*n;i++){im.data[i*4+3]=clamp((G[i*4]-128)*7+(r()-.5)*160,0,255)}g.putImageData(im,0,0);return SP=c};
export const wear=(q,w,h,a=.5,seed=1,sc=1)=>{const p=q.createPattern(speck(),'repeat'),r=rng(seed);p.setTransform(new DOMMatrix().translate(r()*512,r()*512).scale(sc));q.save();q.globalCompositeOperation='destination-out';q.globalAlpha=a;q.fillStyle=p;q.fillRect(-90,-90,w+180,h+180);q.restore()};

// ---------- torn outline. pts clockwise; torn[i] = is the edge i→i+1 torn (1) or cut (0)
export function torn(pts,{seed=1,edges,amp=9,core=13}={}){const N=[1,2,3,4,5].map(i=>noise(seed*31+i)),o=[],q=[];let s=0;
 pts.forEach((p,i)=>{const b=pts[(i+1)%pts.length],dx=b[0]-p[0],dy=b[1]-p[1],L=Math.hypot(dx,dy)||1,nx=dy/L,ny=-dx/L,T=edges?edges[i%edges.length]:1,k=Math.max(1,Math.round(L/5));
  for(let j=0;j<k;j++,s+=5){const u=j/k,x=p[0]+dx*u,y=p[1]+dy*u;let a=(N[0](s/170)-.5)*3,c=a;if(T){a=amp*((N[0](s/150)-.5)*2+(N[1](s/27)-.5)*.9+(N[2](s/7)-.5)*.42);c=a-core*(.25+1.5*N[3](s/46)**1.5+(N[4](s/10)-.5)*.5)}o.push([x+nx*a,y+ny*a]);q.push([x+nx*c,y+ny*c])}});
 return{outer:poly(o),inner:poly(q),pts:o}}
export const poly=l=>{const p=new Path2D;l.forEach((v,i)=>p[i?'lineTo':'moveTo'](v[0],v[1]));p.closePath();return p};

// ---------- printed patterns (never letters)
export const PRINT={
 dots:(c,s=26,dir=1)=>(g,w,h)=>{g.fillStyle=c;for(let y=0,j=0;y<h+s;y+=s*.5,j++)for(let x=(j%2)*s*.5;x<w+s;x+=s){const u=dir>0?y/h:1-y/h,r=s*.42*clamp(u*1.15-.12);if(r>.8){g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}}},
 stripes:(c,s=54,a=.6)=>(g,w,h)=>{g.save();g.translate(w/2,h/2);g.rotate(a);g.fillStyle=c;const d=Math.hypot(w,h);for(let x=-d;x<d;x+=s)g.fillRect(x,-d,s*.45,d*2);g.restore()},
 grid:(c,s=46)=>(g,w,h)=>{g.strokeStyle=c;g.lineWidth=1.6;g.beginPath();for(let x=s*.6;x<w;x+=s){g.moveTo(x,0);g.lineTo(x,h)}for(let y=s*.4;y<h;y+=s){g.moveTo(0,y);g.lineTo(w,y)}g.stroke()},
 // columns of plain bars that only suggest a printed page
 columns:(c,cw=250,seed=3)=>(g,w,h)=>{const r=rng(seed);g.fillStyle=c;for(let x=30;x<w;x+=cw+34){let y=24-r()*60;while(y<h){const k=r();if(k<.1){const b=70+r()*150;g.globalAlpha=.5;g.fillRect(x,y,cw,b);g.globalAlpha=1;y+=b+26}else if(k<.22){g.fillRect(x,y,cw*(.5+r()*.5),17);y+=34}else{const n=3+(r()*6|0);for(let i=0;i<n;i++,y+=14)g.fillRect(x,y,i===n-1?cw*(.3+r()*.5):cw,4.6);y+=16}}}}};

// ---------- sprite: canvas + quarter-size soft shadow; (ax,ay) is the anchor
const SH='#1c0b14';
export function sprite(w,h,ax,ay,fn,{pad=36,shadow=1,back}={}){const[c,g]=layer(Math.ceil(w+pad*2),Math.ceil(h+pad*2));g.translate(pad,pad);fn(g);const o={c,ax:ax+pad,ay:ay+pad,w:c.width,h:c.height};if(shadow)o.s=shadowOf(c,c.width,c.height);
 if(back){const[b,q]=layer(c.width,c.height);q.drawImage(c,0,0);q.globalCompositeOperation='source-in';q.fillStyle=back;q.fillRect(0,0,b.width,b.height);q.globalCompositeOperation='source-atop';q.translate(pad,pad);grained(q,w,h,.5,5);o.b=b}return o}
export function shadowOf(src,w,h){const M=20,k=.25,[t,z]=layer(Math.ceil(w*k)+M*2,Math.ceil(h*k)+M*2),[s,q]=layer(t.width,t.height);if(src instanceof Path2D){z.setTransform(k,0,0,k,M,M);z.fillStyle=SH;z.fill(src)}else{z.drawImage(src,M,M,w*k,h*k);z.globalCompositeOperation='source-in';z.fillStyle=SH;z.fillRect(0,0,t.width,t.height)}
 q.globalAlpha=.5;q.filter='blur(6px)';q.drawImage(t,2,3);q.globalAlpha=.6;q.filter='blur(1.6px)';q.drawImage(t,0,0);return s}
export const drawShadow=(g,s,ox,oy,a=1)=>{g.save();g.globalAlpha*=a;g.drawImage(s,-80+ox,-80+oy,s.width*4,s.height*4);g.restore()};
// peel = [corner 0..3 (TL,TR,BR,BL), distance in px]: the corner is folded over towards the viewer
export function put(g,sp,x,y,{rot=0,sc=1,sx=1,sy=1,lift=1,peel,alpha=1}={}){g.save();g.translate(x,y);g.rotate(rot);g.scale(sc*sx,sc*sy);g.globalAlpha*=alpha;const c=Math.cos(rot),s=Math.sin(rot),lx=6*lift,ly=9*lift;
 if(sp.s)drawShadow(g,sp.s,-sp.ax+lx*c+ly*s,-sp.ay-lx*s+ly*c,clamp(1.06-lift*.06,.45,1));
 g.translate(-sp.ax,-sp.ay);if(!peel||peel[1]<4||!sp.b)g.drawImage(sp.c,0,0);
 else{const[k,d]=peel,X=k===1||k===2?1:-1,Y=k>1?1:-1,a=.62+k*.07,n=[Math.cos(a)*X,Math.sin(a)*Y],P=[(X>0?sp.w-36:36)-n[0]*d,(Y>0?sp.h-36:36)-n[1]*d];fold(g,sp.c,sp.b,sp.w,sp.h,P,n,d)}
 g.restore()}
// draw canvas c folded along the line through P with outward normal n; the part beyond the line lands mirrored on top
export function fold(g,c,b,w,h,P,n,d,R=3000){const T=[-n[1],n[0]],half=q=>poly([[P[0]+T[0]*R,P[1]+T[1]*R],[P[0]-T[0]*R,P[1]-T[1]*R],[P[0]-T[0]*R+n[0]*q*R,P[1]-T[1]*R+n[1]*q*R],[P[0]+T[0]*R+n[0]*q*R,P[1]+T[1]*R+n[1]*q*R]]);
 const dt=P[0]*n[0]+P[1]*n[1],M=[1-2*n[0]*n[0],-2*n[0]*n[1],-2*n[0]*n[1],1-2*n[1]*n[1],2*dt*n[0],2*dt*n[1]],gone=half(1),D=Math.max(d,60);
 // flap: tinted back of the paper with a rolled highlight, built at half size
 const[z,q]=layer(Math.ceil(w/2),Math.ceil(h/2));q.scale(.5,.5);q.drawImage(b,0,0);q.globalCompositeOperation='source-atop';const l=q.createLinearGradient(P[0],P[1],P[0]+n[0]*D,P[1]+n[1]*D);for(const[o,k]of[[0,'rgba(30,10,20,.45)'],[.12,'rgba(255,255,255,.4)'],[.35,'rgba(255,255,255,0)'],[1,'rgba(30,10,20,.24)']])l.addColorStop(o,k);q.fillStyle=l;q.fillRect(0,0,w,h);
 const[y,v]=layer(Math.ceil(w/8),Math.ceil(h/8));v.filter='blur(3px)';v.drawImage(b,0,0,w/8,h/8);v.filter='none';v.globalCompositeOperation='source-in';v.fillStyle=SH;v.fillRect(0,0,y.width,y.height);
 g.save();g.clip(half(-1));g.drawImage(c,0,0);
 for(const[o,a]of[[14,.42]]){g.save();g.globalAlpha*=a;g.transform(...M);g.drawImage(y,n[0]*o-o/2,n[1]*o-o/2,w+o,h+o);g.restore()}
 g.transform(...M);g.clip(gone);g.drawImage(z,0,0,w,h);g.restore()}

// ---------- a torn (or cut) sheet of paper
export function sheet(w,h,{col=C.white,edges,seed=1,print,amp=9,core=13,skew=.02,pts,crease=3,back,ink=.55,pad=36,shadow=1}={}){const r=rng(seed*13+5),j=v=>(r()-.5)*2*v*Math.min(w,h);pts=pts||[[j(skew),j(skew)],[w+j(skew),j(skew)],[w+j(skew),h+j(skew)],[j(skew),h+j(skew)]].map(p=>[clamp(p[0],-20,w+20),clamp(p[1],-20,h+20)]);const T=torn(pts,{seed,edges,amp,core});
 return sprite(w,h,w/2,h/2,g=>{g.fillStyle='#f6efe2';g.fill(T.outer);
  g.strokeStyle='rgba(246,239,226,.75)';g.lineWidth=1;g.beginPath();for(let i=0;i<T.pts.length;i+=2)if(r()<.5){const p=T.pts[i],a=r()*TAU,l=2+r()*6;g.moveTo(p[0],p[1]);g.lineTo(p[0]+Math.cos(a)*l,p[1]+Math.sin(a)*l)}g.stroke();
  g.save();g.shadowColor='rgba(60,30,20,.5)';g.shadowBlur=4;g.shadowOffsetX=1;g.shadowOffsetY=1;g.fillStyle=col;g.fill(T.inner);g.restore();
  g.save();g.clip(T.inner);if(print){g.globalAlpha=ink;print(g,w,h);g.globalAlpha=1}
  for(let i=0;i<crease;i++){const a=r()*TAU,x=w*(.15+r()*.7),y=h*(.15+r()*.7),nx=Math.cos(a),ny=Math.sin(a),d=16+r()*46;for(const[s,c]of[[1,`rgba(255,255,255,${(dark(col)?.05:.1)+r()*.1})`],[-1,`rgba(30,8,20,${.05+r()*.1})`]]){const l=g.createLinearGradient(x,y,x+nx*d*s,y+ny*d*s);l.addColorStop(0,c);l.addColorStop(1,'rgba(128,128,128,0)');g.fillStyle=l;g.save();g.translate(x,y);g.rotate(a);const p=new Path2D;p.rect(s>0?0:-d,-3000,d,6000);g.clip(p);g.rotate(-a);g.translate(-x,-y);g.fillRect(-60,-60,w+120,h+120);g.restore()}}
  const l=g.createLinearGradient(0,0,w*.7,h);l.addColorStop(0,'rgba(255,250,235,.16)');l.addColorStop(.5,'rgba(255,250,235,0)');l.addColorStop(1,'rgba(40,10,30,.16)');g.fillStyle=l;g.fillRect(-60,-60,w+120,h+120);g.restore();
  g.save();g.clip(T.outer);grained(g,w,h,.36,seed);g.restore()},{pad,shadow,back})}

// ---------- contour tracing for scissors work
export function trace(a,w,h,lv){const A=(x,y)=>x<0||y<0||x>=w||y>=h?0:a[y*w+x],nx=new Map(),P=new Map(),K=(x,y,v)=>((y+1)*(w+3)+x+1)*2+v;
 const e=(x,y,v)=>{const k=K(x,y,v);if(!P.has(k)){const p=A(x,y),q=v?A(x,y+1):A(x+1,y),u=(lv-p)/(q-p);P.set(k,v?[x,y+u]:[x+u,y])}return k};
 for(let y=-1;y<h;y++)for(let x=-1;x<w;x++){const m=(A(x,y)>=lv?1:0)|(A(x+1,y)>=lv?2:0)|(A(x+1,y+1)>=lv?4:0)|(A(x,y+1)>=lv?8:0);if(!m||m===15)continue;
  const s=(p,q)=>{const f=i=>i===0?e(x,y,0):i===1?e(x+1,y,1):i===2?e(x,y+1,0):e(x,y,1);nx.set(f(p),f(q))};
  // 0 top, 1 right, 2 bottom, 3 left
  for(const[p,q]of({1:[[3,0]],2:[[0,1]],3:[[3,1]],4:[[1,2]],5:[[3,0],[1,2]],6:[[0,2]],7:[[3,2]],8:[[2,3]],9:[[2,0]],10:[[0,1],[2,3]],11:[[2,1]],12:[[1,3]],13:[[1,0]],14:[[0,3]]})[m])s(p,q)}
 const out=[];while(nx.size){let k=nx.keys().next().value;const l=[];while(nx.has(k)){l.push(P.get(k));const n=nx.get(k);nx.delete(k);k=n}if(l.length>7)out.push(l)}return out}
export function facet(l,tol){const dp=p=>{const keep=new Uint8Array(p.length);keep[0]=keep[p.length-1]=1;const st=[[0,p.length-1]];while(st.length){const[a,b]=st.pop();let m=0,k=0;const dx=p[b][0]-p[a][0],dy=p[b][1]-p[a][1],L=Math.hypot(dx,dy)||1e-6;for(let i=a+1;i<b;i++){const d=Math.abs((p[i][0]-p[a][0])*dy-(p[i][1]-p[a][1])*dx)/L;if(d>m){m=d;k=i}}if(m>tol){keep[k]=1;st.push([a,k],[k,b])}}return p.filter((_,i)=>keep[i]).slice(0,-1)};
 let k=0,m=0;l.forEach((p,i)=>{const d=Math.hypot(p[0]-l[0][0],p[1]-l[0][1]);if(d>m){m=d;k=i}});return[...dp(l.slice(0,k+1)),...dp([...l.slice(k),l[0]])]}
export const loops=(ls,k=1,dx=0,dy=0,ky=k)=>{const p=new Path2D;for(const l of ls){l.forEach((v,i)=>p[i?'lineTo':'moveTo'](v[0]*k+dx,v[1]*ky+dy));p.closePath()}return p};

// ---------- letters
const[,mg]=layer(8,8);
export const width=(s,font,size,tr=0)=>{setFont(mg,font,size,tr);return mg.measureText(s).width};
const CAP=new Map();export const cap=font=>{if(!CAP.has(font)){setFont(mg,font,200);CAP.set(font,mg.measureText('H').actualBoundingBoxAscent/200)}return CAP.get(font)};
export const inkBox=(s,font,size)=>{setFont(mg,font,size);const m=mg.measureText(s);return{l:-m.actualBoundingBoxLeft,r:m.actualBoundingBoxRight,a:m.actualBoundingBoxAscent,d:m.actualBoundingBoxDescent}};
// one letter cut out of paper with scissors. box: x0,x1 (ink), y up from the baseline
export function cutLetter(ch,font,size,{col=C.ink,edge=7,edgeCol='#f8f2e6',st=1,print,seed=1,thick=0}={}){const k=size>260?.5:1,P=10,w=Math.ceil(size*1.5*k)+P*2,h=Math.ceil(size*1.6*k)+P*2,[,g]=layer(w,h);setFont(g,font,size*k);g.fillText(ch,P+size*.2*k,P+size*1.15*k);const d=g.getImageData(0,0,w,h).data,a=new Float32Array(w*h);for(let i=0;i<a.length;i++)a[i]=d[i*4+3];
 const ls=trace(a,w,h,127).map(l=>facet(l,size*.0062*k)).filter(l=>l.length>2).map(l=>l.map(([x,y])=>[(x+.5-P)/k-size*.2,((y+.5-P)/k-size*1.15)*st]));if(!ls.length)return null;
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const l of ls)for(const[x,y]of l){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 const e=edge+2,cw=x1-x0+e*2,chh=y1-y0+e*2,p=loops(ls,1,e-x0,e-y0),fat=loops(ls.map(l=>l),1,e-x0,e-y0);
 return{x0,x1,y0,y1,sp:sprite(cw,chh,cw/2,chh+y1-y1-e,q=>{q.lineJoin='bevel';if(edge){q.strokeStyle=q.fillStyle=edgeCol;q.lineWidth=edge*2;q.stroke(fat);q.fill(fat)}if(thick){q.fillStyle=C.ink;for(let i=thick;i>0;i-=2){q.save();q.translate(i,i);q.fill(p,'evenodd');q.restore()}}
  q.save();q.clip(p,'evenodd');q.fillStyle=col;q.fillRect(-9,-9,cw+18,chh+18);if(print){q.globalAlpha=.8;print(q,cw,chh);q.globalAlpha=1}const l=q.createLinearGradient(0,0,cw,chh);l.addColorStop(0,'rgba(255,255,255,.2)');l.addColorStop(.5,'rgba(255,255,255,0)');l.addColorStop(1,'rgba(30,0,20,.2)');q.fillStyle=l;q.fillRect(-9,-9,cw+18,chh+18);q.restore();
  q.save();q.clip(edge?fat:p);grained(q,cw,chh,.34,seed);q.restore()},{pad:24})}}
// a word set to fill the box w x h. pick(i) gives per-letter colours
export function woodWord(text,w,h,{font='Anton',col=C.ink,edge=7,gap=.012,maxSt=1.6,jitter=1,seed=3,print,thick=0,edgeCol,lift=.4}={}){const r=rng(seed);let size=300;const full=z=>width(text,font,z)+gap*z*(text.length-1)+edge*2;size*=Math.min(w/full(300),1e9);const c=cap(font);let st=clamp(h*.94/(size*c),1,maxSt);if(size*c*st>h*.94){size=h*.94/c;st=1}
 const W0=full(size),ls=[];[...text].forEach((ch,i)=>{const L=cutLetter(ch,font,size,{col:Array.isArray(col)?col[i%col.length]:col,edge:Math.min(edge,size*.04),st,print:print&&print(i),seed:seed+i,thick,edgeCol});if(!L)return;const adv=width(text.slice(0,i+1),font,size)-width(ch,font,size)+gap*size*i;ls.push({...L,x:adv+(L.x0+L.x1)/2-W0/2+edge,y:L.y1+(r()-.5)*size*.035*jitter,rot:(r()-.5)*.075*jitter,i,ch})});
 return{ls,w:W0,h:size*c*st,size,st}}
// magazine letters: every character has its own paper, face and height
export function ransomWord(text,w,h,{seed=4,pal}={}){const r=rng(seed),F=['Anton','Fraunces','Archivo','Anton','Fredoka'],P=pal||[[C.white,C.ink],[C.ink,C.butter],[C.butter,C.ink],[C.pink,C.white],[C.news,C.tomato],[C.cobalt,C.white],[C.white,C.pink],[C.ink,C.white]];const ch=[...text];let last=-1;
 const it=ch.map((c,i)=>{const small=/[^\p{L}\p{N}%$€£₹&]/u.test(c);let k;do k=r()*P.length|0;while(k===last);last=k;const f=text.length>9?['Anton','Archivo','Anton'][r()*3|0]:F[r()*F.length|0],up=r()<.72,z=small?c:up?c.toUpperCase():c;const b=inkBox(z,f,100);return{c:z,f,b,aw:(b.r-b.l)/(b.a+b.d),hh:small?.3:.76+r()*.24,p:P[k],small,low:!up}});
 const H1=Math.min(h,330),pad=.13,nat=it.map(o=>{const ih=o.small?H1*.18:H1*o.hh*(1-pad*2);return ih*Math.min(o.aw,1.05)*(o.small?1:1)+H1*pad*1.35}),sum=nat.reduce((a,b)=>a+b,0)*.965,kx=Math.min(1,w/sum),ky=Math.max(kx,Math.min(1,.62+kx*.42));
 let x=-sum*kx/2;const ls=it.map((o,i)=>{const tw=nat[i]*kx,th=H1*ky*(o.small?.34:o.hh);const sp=sprite(tw,th,tw/2,th/2,g=>{const T=torn([[r()*4,r()*8],[tw-r()*4,r()*8],[tw-r()*5,th-r()*8],[r()*5,th-r()*8]],{seed:seed*9+i,edges:[r()<.3?1:0,0,r()<.35?1:0,0],amp:4,core:7});g.fillStyle='#f8f2e6';g.fill(T.outer);g.save();g.clip(T.inner);g.fillStyle=o.p[0];g.fillRect(-9,-9,tw+18,th+18);if(r()<.3&&!o.small){g.globalAlpha=.22;PRINT[r()<.5?'dots':'stripes'](o.p[1],22,1)(g,tw,th);g.globalAlpha=1}
   const b=o.b,m=H1*pad*.62*kx,sx=(tw-m*2)/(b.r-b.l),sy=(th-H1*pad*1.5*ky)/(b.a+b.d);g.save();g.translate(tw/2,th/2);g.scale(Math.min(sx,sy*1.15),Math.min(sy,sx*3.2));g.fillStyle=o.p[1];setFont(g,o.f,100);g.fillText(o.c,-(b.l+b.r)/2,(b.a-b.d)/2);g.restore();g.restore();g.save();g.clip(T.outer);grained(g,tw,th,.34,seed+i);g.restore()},{pad:16});
  const X=x+tw/2;x+=tw*.965;return{sp,x:X,y:o.small?(/[-–—'’"]/.test(o.c)?(o.c==='-'?0:-th*.8):th*.9):(r()-.5)*H1*ky*.13,rot:(r()-.5)*.17,i,ch:o.c}});return{ls,w:sum*kx,h:H1*ky,ransom:1}}
// one word on its own snipped strip
export function strip(text,size,{bg=C.white,fg=C.ink,font='Archivo',seed=1,rough=0}={}){const b=inkBox(text,font,size),tw=b.r-b.l,px=size*.26,w=tw+px*2,h=size*1.24,r=rng(seed+11),k=size*.07;
 return Object.assign(sprite(w,h,w/2,h/2,g=>{const T=torn([[r()*k,r()*k],[w-r()*k,r()*k],[w-r()*k*2,h-r()*k],[r()*k*2,h-r()*k]],{seed,edges:[0,1,rough,1],amp:4,core:7});g.fillStyle='#f8f2e6';g.fill(T.outer);g.fillStyle=bg;g.fill(T.inner);g.save();g.clip(T.outer);grained(g,w,h,.3,seed);g.restore();g.fillStyle=fg;setFont(g,font,size);g.fillText(text,px-b.l,h/2+size*cap(font)/2)},{pad:16}),{tw:w,th:h})}
// thick marker writing, a touch of dry edge
export function marker(text,size,{col=C.ink,seed=1,fat=.035,font='Kalam'}={}){const b=inkBox(text,font,size),w=b.r-b.l+size*.1,h=size*1.35;return Object.assign(sprite(w,h,w/2,h/2,g=>{setFont(g,font,size);g.fillStyle=g.strokeStyle=col;g.lineWidth=size*fat;g.lineJoin='round';const x=size*.05-b.l,y=h/2+size*.27;g.strokeText(text,x,y);g.fillText(text,x,y);wear(g,w,h,.16,seed,.9)},{pad:14,shadow:0}),{tw:w,th:h})}

// ---------- bits and pieces
export const tape=(w,h=62,seed=1,col='rgba(240,222,170,.86)')=>{const r=rng(seed);return sprite(w,h,w/2,h/2,g=>{const p=new Path2D,n=7;p.moveTo(0,0);p.lineTo(w,0);for(let i=0;i<=n;i++)p.lineTo(w-(i%2?0:7)+r()*3,h*i/n);p.lineTo(0,h);for(let i=n;i>=0;i--)p.lineTo((i%2?0:7)+r()*3,h*i/n);p.closePath();g.fillStyle=col;g.fill(p);g.clip(p);for(let i=0;i<9;i++){const x=r()*w;g.fillStyle=i%2?'rgba(255,255,255,.17)':'rgba(120,80,30,.1)';g.fillRect(x,0,3+r()*16,h)}g.fillStyle='rgba(255,255,255,.2)';g.fillRect(0,2,w,3);g.globalCompositeOperation='source-atop';grained(g,w,h,.3,seed)},{pad:14})};
export const staple=(()=>{let s;return()=>s=s||sprite(58,12,29,6,g=>{g.lineCap='round';g.lineWidth=7;g.strokeStyle='#6d6a68';g.beginPath();g.moveTo(5,6);g.lineTo(53,6);g.stroke();g.lineWidth=3;g.strokeStyle='#f1eeea';g.beginPath();g.moveTo(6,4.6);g.lineTo(52,4.6);g.stroke();g.fillStyle='rgba(20,10,10,.75)';for(const x of[3,55]){g.beginPath();g.ellipse(x,7,4,3,0,0,TAU);g.fill()}},{pad:10})})();
// wax crayon along points; several passes of broken line
export function crayon(w,h,pts,{col=C.ink,lw=13,seed=1,passes=3,wr=.62}={}){return sprite(w,h,w/2,h/2,g=>{const r=rng(seed);g.strokeStyle=col;g.lineCap=g.lineJoin='round';for(let k=0;k<passes;k++){g.lineWidth=lw*(k?.5:1);g.beginPath();pts.forEach(([x,y],i)=>{const X=x+(r()-.5)*lw*.45,Y=y+(r()-.5)*lw*.45;if(!i)g.moveTo(X,Y);else{const p=pts[i-1];g.quadraticCurveTo(p[0],p[1],(X+p[0])/2,(Y+p[1])/2)}});g.stroke()}wear(g,w,h,wr,seed,.55)},{pad:30,shadow:0})}
export const zig=(w,h,n=9,seed=1)=>{const r=rng(seed),p=[];for(let i=0;i<=n;i++)p.push([w*(i/n)*.92+(i%2?w*.08:0),i%2?h*(.06+r()*.14):h*(.8+r()*.2)]);return p};
export const underline=(w,h,seed=1)=>{const r=rng(seed),p=[];for(const[a,b,y]of[[0,1,.22],[1,.06,.5],[.06,.94,.8]])for(let i=0;i<=8;i++)p.push([w*lerp(a,b,i/8),h*(y+(r()-.5)*.12+Math.sin(i/8*3.1)*-.1)]);return p};
export const ring=(w,h,turns=2.2,seed=1)=>{const r=rng(seed),p=[],n=Math.round(turns*26);for(let i=0;i<=n;i++){const a=-1.9+i/n*turns*TAU,k=.44+.045*Math.sin(i*.33)+(r()-.5)*.012;p.push([w/2+Math.cos(a)*w*k,h/2+Math.sin(a)*h*k])}return p};
// wide paint stroke with bristle ends
export function brush(w,h,{col=C.ink,seed=1,dry=.35}={}){return sprite(w,h,w/2,h/2,g=>{const r=rng(seed),n=Math.round(h/3.2),N=noise(seed),M=noise(seed+4);g.strokeStyle=col;g.lineCap='round';for(let i=0;i<n;i++){const v=i/(n-1),e=Math.sin(v*Math.PI)**.35,a=w*(.09*(1-e)+.055*N(i/3.2)),b=w*(1-.1*(1-e)-.12*M(i/2.6)*(r()<.8?1:.3));g.lineWidth=3.2+r()*3;const y=h*.04+v*h*.92;g.beginPath();g.moveTo(a,y+(r()-.5)*4);for(let k=1;k<=6;k++)g.lineTo(lerp(a,b,k/6),y+Math.sin(k*.9+seed)*h*.018+(r()-.5)*1.6);g.stroke()}
  g.save();g.globalCompositeOperation='destination-out';for(let i=0;i<n*dry;i++){const y=r()*h,x=w*(.45+r()*.5);g.lineWidth=1+r()*2.4;g.globalAlpha=.4+r()*.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+w*(.1+r()*.4),y+(r()-.5)*6);g.stroke()}g.restore();const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'rgba(255,255,255,.2)');l.addColorStop(.3,'rgba(255,255,255,0)');l.addColorStop(1,'rgba(0,0,0,.18)');g.globalCompositeOperation='source-atop';g.fillStyle=l;g.fillRect(-40,-40,w+80,h+80)},{pad:26,shadow:0})}
export function rollerMark(w,h,{col=C.butter,seed=1}={}){return sprite(w,h,w/2,h/2,g=>{const r=rng(seed);g.fillStyle=col;const T=torn([[4,0],[w-4,0],[w,h],[0,h]],{seed,amp:7,core:0});g.fill(T.outer);g.globalCompositeOperation='destination-out';for(let i=0;i<70;i++){const y=h*(1-r()**2.2),x=r()*w;g.globalAlpha=.6;g.beginPath();g.ellipse(x,y,2+r()*12,2+r()*26,0,0,TAU);g.fill()}wear(g,w,h,.42,seed,1.2)},{pad:16,shadow:0})}

// ---------- photocopy: 1-bit screen print of a cutout, on its own coloured paper
// src region [x,y,w,h] in cutout pixels, k = output px per cutout px
export function xerox(bmp,[x,y,w,h],k,{paper=C.white,ink='#15110f',panel=0,seed=1,edge=15,cell=6.4,gain=1.25}={}){const cw=Math.round(w*k),ch=Math.round(h*k),f=.5,sw=Math.ceil(cw*f),sh=Math.ceil(ch*f),[s,q]=layer(sw,sh);q.drawImage(bmp,x,y,w,h,0,0,sw,sh);const im=q.getImageData(0,0,sw,sh),d=im.data,r=rng(seed),col=[1,3,5].map(i=>parseInt(ink.slice(i,i+2),16)),al=new Float32Array(sw*sh);const ca=Math.cos(.7),sa=Math.sin(.7),z=TAU/cell/f/2*1;
 for(let j=0,i=0;j<sh;j++)for(let X=0;X<sw;X++,i++){const a=d[i*4+3];al[i]=a;let l=(d[i*4]*.35+d[i*4+1]*.5+d[i*4+2]*.15)/255;l=clamp((l**.62-.42)*gain*1.5+.42);const u=(X*ca-j*sa)*z,v=(X*sa+j*ca)*z,th=.5+.25*(Math.sin(u)+Math.sin(v))+(r()-.5)*.12;const on=clamp((th*.86+.07-l)*7+.5);d[i*4]=col[0];d[i*4+1]=col[1];d[i*4+2]=col[2];d[i*4+3]=a>120?on*255:0}q.putImageData(im,0,0);
 const P=edge+6;let path;if(!panel){const kk=.25/f,[b,z2]=layer(Math.ceil(sw*kk)+20,Math.ceil((sh)*kk)+20);z2.filter=`blur(${edge/4/1.1}px)`;const[m,mq]=layer(sw,sh);mq.drawImage(bmp,x,y,w,h,0,0,sw,sh);z2.drawImage(m,10,10,sw*kk,sh*kk);const D=z2.getImageData(0,0,b.width,b.height).data,A=new Float32Array(b.width*b.height);for(let i=0;i<A.length;i++)A[i]=D[i*4+3];path=loops(trace(A,b.width,b.height,28).map(l=>facet(l,.9)),4,-40,-40)}
 return sprite(cw,ch,cw/2,ch/2,g=>{if(panel){g.fillStyle=paper;g.fillRect(0,0,cw,ch)}else{g.fillStyle=paper;g.fill(path)}g.drawImage(s,0,0,cw,ch);g.save();if(!panel)g.clip(path);else{g.beginPath();g.rect(0,0,cw,ch);g.clip()}
  g.globalAlpha=.16;g.fillStyle='#000';for(let i=0;i<5;i++)g.fillRect(r()*cw,-40,1+r()*3,ch+80);g.globalAlpha=1;grained(g,cw,ch,.3,seed);g.restore()},{pad:P+8,shadow:panel?0:1})}
