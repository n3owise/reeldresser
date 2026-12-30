// Gala lettering: a stroke-built deco alphabet. Every letter is a centreline, so any word can be made as tall and narrow as
// its box asks without distorting the stroke, and the gold inlay is that same centreline drawn thin.
// Characters outside the set fall back to Anton with a contour inlay.
import{layer}from'../../core/core.js';
const pi=Math.PI;
class Pen{constructor(){this.p=[]}M(x,y){this.p.push([[x,y]]);return this}L(...a){for(let i=0;i<a.length;i+=2)this.p.at(-1).push([a[i],a[i+1]]);return this}
 A(cx,cy,rx,ry,a,b){for(let i=0;i<=18;i++){const t=a+(b-a)*i/18;this.p.at(-1).push([cx+Math.cos(t)*rx,cy+Math.sin(t)*ry])}return this}
 C(x1,y1,x2,y2,x,y){const q=this.p.at(-1),[x0,y0]=q.at(-1);for(let i=1;i<=18;i++){const t=i/18,u=1-t;q.push([u*u*u*x0+3*u*u*t*x1+3*u*t*t*x2+t*t*t*x,u*u*u*y0+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y])}return this}}
const bowl=(p,a,b,W)=>{const r=Math.min(W*.5,(b-a)/2);return p.M(0,a).L(W-r,a).A(W-r,a+r,r,r,-pi/2,0).A(W-r,b-r,r,r,0,pi/2).L(0,b)};
const ring=(p,x0,y0,x1,y1)=>{const r=(x1-x0)/2,c=(x0+x1)/2,m=(y0+y1)/2;return p.M(x0,m).A(c,y0+r,r,r,-pi,0).A(c,y1-r,r,r,0,pi).L(x0,m-.01)};
// [width in letter units, builder(pen, W, H, R)]
const G={
A:[1,(p,W,H,R)=>p.M(0,H).A(R,R,R,R,pi,2*pi).L(W,H).M(0,H*.64).L(W,H*.64)],
B:[1,(p,W,H)=>{p.M(0,0).L(0,H);bowl(p,0,H*.46,W);bowl(p,H*.46,H,W)}],
C:[1,(p,W,H,R)=>p.M(W,H*.31).A(R,R,R,R,0,-pi).A(R,H-R,R,R,pi,0).L(W,H*.69)],
D:[1,(p,W,H)=>{p.M(0,0).L(0,H);bowl(p,0,H,W)}],
E:[.86,(p,W,H)=>p.M(W,0).L(0,0,0,H,W,H).M(0,H*.42).L(W*.86,H*.42)],
F:[.84,(p,W,H)=>p.M(W,0).L(0,0,0,H).M(0,H*.42).L(W*.86,H*.42)],
G:[1,(p,W,H,R)=>p.M(W,H*.29).A(R,R,R,R,0,-pi).A(R,H-R,R,R,pi,0).L(W,H*.56,W*.5,H*.56)],
H:[1,(p,W,H)=>p.M(0,0).L(0,H).M(W,0).L(W,H).M(0,H*.42).L(W,H*.42)],
I:[0,(p,W,H)=>p.M(0,0).L(0,H)],
J:[.84,(p,W,H,R)=>p.M(W,0).A(R,H-R,R,R,0,pi).L(0,H*.7)],
K:[1,(p,W,H)=>p.M(0,0).L(0,H).M(W,-H*.02).L(W*.12,H*.55).M(W*.3,H*.43).L(W,H*1.02)],
L:[.8,(p,W,H)=>p.M(0,0).L(0,H,W,H)],
M:[1.4,(p,W,H)=>p.M(0,H).L(0,0,W/2,H*.62,W,0,W,H)],
N:[1.06,(p,W,H)=>p.M(0,H).L(0,0,W,H,W,0)],
O:[1,(p,W,H)=>ring(p,0,0,W,H)],
P:[1,(p,W,H)=>{p.M(0,0).L(0,H);bowl(p,0,H*.56,W)}],
Q:[1,(p,W,H)=>{ring(p,0,0,W,H);p.M(W*.45,H*.74).L(W*1.08,H*1.02)}],
R:[1,(p,W,H,R)=>{p.M(0,0).L(0,H);bowl(p,0,H*.54,W);p.M(W*.3,H*.54).L(W-R,H*.54).A(W-R,H*.54+R,R,R,-pi/2,0).L(W,H)}],
S:[1,(p,W,H,R)=>p.M(W,H*.27).A(R,R,R,R,0,-pi).L(0,H*.3).C(0,H*.5,W,H*.47,W,H*.68).A(R,H-R,R,R,0,pi).L(0,H*.73)],
T:[1,(p,W,H)=>p.M(0,0).L(W,0).M(W/2,0).L(W/2,H)],
U:[1,(p,W,H,R)=>p.M(0,0).A(R,H-R,R,R,pi,0).L(W,0)],
V:[1.06,(p,W,H)=>p.M(0,-H*.02).L(W/2,H,W,-H*.02)],
W:[1.56,(p,W,H)=>p.M(0,-H*.02).L(W*.26,H,W*.5,H*.3,W*.74,H,W,-H*.02)],
X:[1.06,(p,W,H)=>p.M(0,-H*.02).L(W,H*1.02).M(W,-H*.02).L(0,H*1.02)],
Y:[1.06,(p,W,H)=>p.M(0,-H*.02).L(W/2,H*.56,W,-H*.02).M(W/2,H*.5).L(W/2,H)],
Z:[.96,(p,W,H)=>p.M(0,0).L(W,0,0,H,W,H)],
0:[1,(p,W,H)=>ring(p,0,0,W,H)],
1:[.5,(p,W,H)=>p.M(0,H*.17).L(W,0,W,H)],
2:[1,(p,W,H,R)=>p.M(0,H*.28).A(R,R,R,R,pi,2*pi).L(W,H*.32).C(W,H*.6,0,H*.64,0,H).L(W,H)],
3:[1,(p,W,H,R)=>p.M(0,H*.26).A(R,R,R,R,pi,2*pi).A(W-R,H*.46-R,R,R,0,pi/2).L(W*.3,H*.46).M(W*.3,H*.46).L(W-R,H*.46).A(W-R,H*.46+R,R,R,-pi/2,0).A(R,H-R,R,R,0,pi).L(0,H*.74)],
4:[1.05,(p,W,H)=>p.M(W*.74,H).L(W*.74,0,0,H*.7,W,H*.7)],
5:[1,(p,W,H,R)=>p.M(W*.94,0).L(0,0,0,H*.4,W-R,H*.4).A(W-R,H*.4+R,R,R,-pi/2,0).A(R,H-R,R,R,0,pi).L(0,H*.74)],
6:[1,(p,W,H,R)=>p.M(W,H*.27).A(R,R,R,R,0,-pi).A(R,H-R,R,R,pi,0).A(R,H*.44+R,R,R,0,-pi)],
7:[.98,(p,W,H)=>p.M(0,0).L(W,0,W*.28,H*1.02)],
8:[1,(p,W,H)=>{ring(p,W*.05,0,W*.95,H*.46);ring(p,0,H*.46,W,H)}],
9:[1,(p,W,H,R)=>p.M(0,H*.73).A(R,H-R,R,R,pi,0).A(R,R,R,R,0,-pi).A(R,H*.56-R,R,R,pi,0)],
'%':[1.7,(p,W,H)=>{ring(p,0,0,W*.34,H*.44);ring(p,W*.66,H*.56,W,H);p.M(W*.84,-H*.02).L(W*.16,H*1.02)}],
'-':[.6,(p,W,H)=>p.M(0,H*.5).L(W,H*.5)],"'":[0,(p,W,H)=>p.M(0,0).L(0,H*.16)],'.':[0,(p,W,H,R,s)=>p.M(0,H).L(0,H+.02)],
'!':[0,(p,W,H,R,s)=>p.M(0,0).L(0,H*.7).M(0,H).L(0,H+.02)],':':[0,(p,W,H,R,s)=>p.M(0,H*.3).L(0,H*.3+.02).M(0,H).L(0,H+.02)],
'?':[.95,(p,W,H,R,s)=>p.M(0,H*.26).A(R,R,R,R,pi,2*pi).L(W,H*.3).C(W,H*.5,R,H*.46,R,H*.72).M(R,H).L(R,H+.02)],
'+':[1,(p,W,H)=>p.M(0,H*.5).L(W,H*.5).M(W/2,H*.5-W/2).L(W/2,H*.5+W/2)],
'$':[1,(p,W,H,R,s)=>{G.S[1](p,W,H,R);p.M(R,-s).L(R,H+s)}],
'€':[1,(p,W,H,R)=>{G.C[1](p,W,H,R);p.M(-W*.2,H*.42).L(W*.7,H*.42).M(-W*.2,H*.56).L(W*.7,H*.56)}]};
const SW=.62,GAP=.30;
const KR={L:.16,T:.13,F:.12,P:.05,Y:.13,V:.1,E:.05,K:.05,'-':.12},KL={T:.13,Y:.13,V:.1,J:.08,'-':.12},kern=(a,b)=>b?Math.min(GAP*.75,((KR[a]||0)+(KL[b]||0)))*(a==='L'&&/[TYV]/.test(b)?1.2:1):0;
export const clean=s=>s.normalize('NFC').toUpperCase().replace(/[’‘]/g,"'").replace(/[–—]/g,'-').replace(/^[^\p{L}\p{N}$€£₹+-]+|[^\p{L}\p{N}%!?+]+$/gu,'')||s;
const stroke=(g,segs,x,y)=>{g.beginPath();for(const s of segs){s.forEach((q,i)=>i?g.lineTo(x+q[0],y+q[1]):g.moveTo(x+q[0],y+q[1]))}g.stroke()};
const PAD=30;
// Returns {c,w,h}: canvas with R cream face, G inlay, B left-to-right letter index, A outer brass rim. w,h exclude the padding.
export function word(text,bw,bh,{vertical=false,ratio=2.15,maxRatio=5.4}={}){const T=[...clean(text)],known=T.every(c=>G[c]);let W,H,w,h,cells;
 if(known&&!vertical){const u=T.reduce((a,c)=>a+G[c][0],0)+T.length*SW+(T.length-1)*GAP-T.reduce((a,c,i)=>a+kern(c,T[i+1]),0);W=Math.min(bw/u,bh/ratio/(1+SW));w=W*u;h=Math.min(bh,W*(1+SW)*maxRatio);let x=0;cells=T.map((c,i)=>{const r={c,x,y:0,h};x+=(G[c][0]+SW+GAP-kern(c,T[i+1]))*W;return r})}
 else if(known){const gap=.13,ch=Math.min(bh/(T.length+(T.length-1)*gap),bw*1.5);W=Math.min(bw/(Math.max(...T.map(c=>G[c][0]))+SW),ch/1.05/(1+SW)*1.0);w=bw;h=ch*(T.length+(T.length-1)*gap);cells=T.map((c,i)=>({c,x:(bw-(G[c][0]+SW)*W)/2,y:i*ch*(1+gap),h:ch}))}
 else{w=bw;h=bh}
 const mk=()=>{const[c,g]=layer(Math.ceil(w)+PAD*2,Math.ceil(h)+PAD*2);g.lineJoin='miter';g.lineCap='square';g.miterLimit=30;return[c,g]};
 const[A,a]=mk(),[R,r]=mk(),[I,n]=mk(),rim=Math.max(3,Math.min(7,(W||60)*.055));
 if(known){const s=W*SW,at=(g,lw,cut)=>{g.lineWidth=lw;for(const q of cells){const[k,f]=G[q.c],p=new Pen(),HH=q.h-s;f(p,k*W,HH,k*W/2,s);g.save();g.beginPath();g.rect(0,PAD+q.y-(cut?-s*.36:rim*(g===a)),w+PAD*2,q.h+(cut?-s*.72:2*rim*(g===a)));if(!cut)g.rect(PAD+q.x-s,PAD+q.y-s*1.2,k*W+3*s,q.c==='$'?q.h+s*2.4:0);g.clip();stroke(g,p.p,PAD+q.x+s/2,PAD+q.y+s/2);g.restore()}};
  a.strokeStyle='#fff';a.lineJoin='miter';at(a,s+rim*2);r.strokeStyle='#fff';at(r,s);n.strokeStyle='#fff';if(s>11)at(n,Math.max(2.4,s*.105),1);
  // open stroke ends: pull the inlay back from them
  if(s>11){n.globalCompositeOperation='destination-in';const[E,e]=mk();e.drawImage(R,0,0);e.globalCompositeOperation='destination-in';const d=s*.3;for(const[dx,dy]of[[d,0],[-d,0],[0,d],[0,-d]])e.drawImage(R,dx,dy);n.drawImage(E,0,0)}}
 else{const size=200;a.font=`${size}px "Anton"`;const L=vertical?T:[T.join('')],ms=L.map(x=>a.measureText(x)),mw=Math.max(...ms.map(m=>m.width)),as=Math.max(...ms.map(m=>m.actualBoundingBoxAscent)),ds=Math.max(...ms.map(m=>m.actualBoundingBoxDescent)),lh=h/L.length,sy=Math.min(lh*(vertical?.9:1)/(as+ds),w/mw*2.2),sx=Math.min(w/mw,sy*.85),oh=(as+ds)*sy;
  const put=(g,mode,lw)=>L.forEach((x,i)=>{g.save();g.font=`${size}px "Anton"`;g.translate(PAD+w/2-ms[i].width*sx/2,PAD+(vertical?i*lh:h-oh)+as*sy);g.scale(sx,sy);g.lineJoin='round';g.lineWidth=(lw||0)/Math.min(sx,sy);g[mode](x,0,0);g.restore()});
  for(const g of[a,r,n]){g.fillStyle=g.strokeStyle='#fff'}put(a,'fillText');put(a,'strokeText',rim*2);put(r,'fillText');put(n,'fillText');n.globalCompositeOperation='destination-out';put(n,'strokeText',14);const[E,e]=mk();e.drawImage(n.canvas,0,0);e.globalCompositeOperation='destination-out';e.fillStyle=e.strokeStyle='#fff';put(e,'strokeText',20);n.drawImage(E,0,0)}
 const cw=A.width,chh=A.height,x=a.getImageData(0,0,cw,chh),y=r.getImageData(0,0,cw,chh).data,z=n.getImageData(0,0,cw,chh).data,d=x.data;
 for(let i=0;i<d.length;i+=4){d[i]=y[i+3];d[i+1]=z[i+3];d[i+2]=0}
 return{px:d,cw,ch:chh,w,h,pad:PAD}}
