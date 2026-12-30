// Print-shop toolkit: inks, paper, letterpress type, halftone speaker. All textures are static and cached.
import{W,H,clamp,lerp,ease,rng,layer,setFont,measure}from'../../core/core.js';
export const C={navy:'#15233d',brick:'#b9422d',mustard:'#e4a72f',sea:'#93c4b0',teal:'#2c6a6c',cream:'#f2e6ca',white:'#fbf4e2',deep:'#0d172b',rust:'#8a2c21',gold:'#c98718'};
export const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
export const TAU=Math.PI*2,sm=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const N=512,M=N-1;
const field=(cell,seed)=>{const n=N/cell,r=rng(seed),v=Float32Array.from({length:n*n},r),o=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const fx=x/cell,fy=y/cell,i=fx|0,j=fy|0,a=sm(0,1,fx-i),b=sm(0,1,fy-j),q=(i,j)=>v[(j%n)*n+i%n];o[y*N+x]=lerp(lerp(q(i,j),q(i+1,j),a),lerp(q(i,j+1),q(i+1,j+1),a),b)}return o};
export const n1=field(1,3),n2=field(2,5),n4=field(4,7),n16=field(16,11),n64=field(64,13);
export const dots=(()=>{ // horizontal press specks
 const o=new Float32Array(N*N);for(let i=0;i<N*N;i++)o[i]=n2[i]*.55+n4[i]*.45;return o})();
// Turns an alpha mask into a worn, slightly spread ink print.
export function inkify(src,col,{rough=.34,wear=.5,soft=1.5,seed=0,rim=1}={}){
 const w=src.width,h=src.height,[a,g]=layer(w,h);g.filter=`blur(${soft}px)`;g.drawImage(src,0,0);
 const[b,k]=layer(w,h);if(rim){k.filter='blur(6px)';k.drawImage(src,0,0)}
 const im=g.getImageData(0,0,w,h),d=im.data,e=rim?k.getImageData(0,0,w,h).data:d,[R,G,B]=rgb(col),ox=seed*97&M,oy=seed*57&M;
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const A=d[i+3];if(!A)continue;const q=((y+oy)&M)*N+((x+ox)&M),r=((y*2+oy)&M)*N+((x*2+ox)&M);
  let v=sm(.3,.7,A/255+(n4[q]*.6+n2[r]*.4-.5)*rough);const m=n64[q]*.5+n16[q]*.5,s=dots[r];v*=1-wear*sm(.80-.12*m,.90-.1*m,s);
  const t=rim?sm(.55,1,e[i+3]/255)*(.05+.07*m):.06*m;d[i]=R+(242-R)*t;d[i+1]=G+(230-G)*t;d[i+2]=B+(202-B)*t;d[i+3]=v*255}
 k.filter='none';k.clearRect(0,0,w,h);k.putImageData(im,0,0);return b}
const spread=(src,r,op,n=20)=>{const[c,g]=layer(src.width,src.height);g.drawImage(src,0,0);g.globalCompositeOperation=op;for(let i=0;i<n;i++)g.drawImage(src,Math.cos(i/n*TAU)*r,Math.sin(i/n*TAU)*r);return c};
export const grow=(s,r)=>{let c=s;for(;r>9;r-=9)c=spread(c,9,'source-over');return spread(c,r,'source-over')},shrink=(s,r)=>{let c=s;for(;r>6;r-=6)c=spread(c,6,'destination-in');return spread(c,r,'destination-in')};
const minus=(a,b)=>{const[c,g]=layer(a.width,a.height);g.drawImage(a,0,0);g.globalCompositeOperation='destination-out';g.drawImage(b,0,0);return c};
const plate=(m,p,seed)=>{const o={seed,...p};
 if(p.k==='shade'){const[c,g]=layer(m.width,m.height),n=Math.ceil(Math.hypot(p.dx,p.dy)/1.5);for(let i=1;i<=n;i++)g.drawImage(m,p.dx*i/n,p.dy*i/n);return inkify(p.gap?minus(c,grow(m,p.gap)):minus(c,shrink(m,2)),p.col,o)}
 if(p.k==='inline'){const a=shrink(m,p.d);return inkify(minus(a,shrink(a,p.w)),p.col,{...o,rim:0,soft:1})}
 if(p.k==='outline')return inkify(grow(m,p.r),p.col,o);
 if(p.k==='half'){const[c,g]=layer(m.width,m.height);g.drawImage(m,0,0);g.globalCompositeOperation='destination-in';const l=g.createLinearGradient(0,m.height*.25,0,m.height*.85);l.addColorStop(p.flip?1:0,'#0000');l.addColorStop(p.flip?0:1,'#000b');g.fillStyle=l;g.fillRect(0,0,m.width,m.height);return stip(c,p.col)}
 return inkify(m,p.col,o)};
// grain-dither an alpha gradient into litho stipple
export function stip(c,col,seed=1){const g=c.getContext('2d'),w=c.width,h=c.height,im=g.getImageData(0,0,w,h),d=im.data,[R,G,B]=rgb(col);for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const A=d[i+3];if(!A)continue;const q=((y+seed*31)&M)*N+((x+seed*17)&M),n=n1[q]*.42+.58*n1[((y>>1)+seed*13&M)*N+((x>>1)+seed*29&M)];d[i]=R;d[i+1]=G;d[i+2]=B;d[i+3]=255*sm(-.07,.07,A/255-(.04+n*.92))}g.putImageData(im,0,0);return c}
// Stippled gradient shade inside a path, painted on g
export function shade(g,path,col,x0,y0,x1,y1,a0=.75,a1=0,seed=1){const[c,k]=layer();k.save();if(path)k.clip(path);const l=k.createLinearGradient(x0,y0,x1,y1);const h=v=>`rgba(0,0,0,${v})`;l.addColorStop(0,h(a0));l.addColorStop(1,h(a1));k.fillStyle=l;k.fillRect(0,0,W,H);k.restore();g.drawImage(stip(c,col,seed),0,0)}
const meter=layer(8,8)[1];
// One line of type, fitted to w x cap-height h, split into words that print separately.
export function line(strs,{font,h,w=0,track=0,x=W/2,y,align='c',plates,warp,maxStretch=9,gap=1,seed=0,pad=0}){
 setFont(meter,font,400,track);const cap=measure(meter,'H').a,sy=h/cap,sp=meter.measureText('n').width*.48*gap;let X=0;const ws=strs.map((s,i)=>{const m=measure(meter,s),o={s,x:X+(i?0:0),m};X+=m.adv+sp;return o});
 const L=-ws[0].m.l,last=ws.at(-1),Rr=last.x-last.m.l+last.m.w,tot=Rr-L;let sx=w?Math.min(w/tot,sy*maxStretch):sy;const TW=tot*sx,x0=align==='c'?x-TW/2:align==='r'?x-TW:x,base=y+h;
 const out=ws.map((o,i)=>{const P=Math.ceil(Math.max(44,h*.36,pad)),up=warp?Math.ceil(warp.up||0):0,iw=o.m.w*sx,wx=x0+(o.x-o.m.l-L)*sx,cw=Math.ceil(iw+2*P),ch=Math.ceil(h+2*P+up);let[c,g]=layer(cw,ch);
  g.setTransform(sx,0,0,sy,P+o.m.l*sx,P+up+h);setFont(g,font,400,track);g.fillStyle='#fff';g.fillText(o.s,0,0);g.resetTransform();
  if(warp){const[c2,g2]=layer(cw,ch),b=P+up+h;for(let q=0;q<cw;q++){const u=((wx-P+q)-(x0+TW/2))/(TW/2),{s=1,dy=0}=warp.f(clamp(u,-1.15,1.15));g2.setTransform(1,0,0,s,0,b-b*s+dy);g2.drawImage(c,q,0,1,ch,q,0,1,ch)}c=c2}
  return{s:o.s,x:wx+iw/2,y:base-h/2,w:iw,h,ox:wx-P,oy:base-h-P-up,cw,ch,pl:plates.map((p,j)=>({c:plate(c,p,seed+i*3+j),...p}))}});
 out.box={x:x0,y,w:TW,h};return out}
// Print a line: every word hits the paper at its own time, inks slide into register one after another.
export function print(g,ln,times,t,{kick=1,skip}={}){const np=ln[0].pl.length;for(let j=0;j<np;j++)ln.forEach((o,i)=>{const p=o.pl[j];if(skip&&skip(p))return;const d=t-times[i]-(p.dt||0);if(d<0)return;
 const q=clamp(d/.13),e=1-(1-q)**3,s=1+.26*kick*(1-e)-.018*kick*Math.sin(clamp((d-.1)/.16)*Math.PI),r=1-ease.out5(clamp(d/.34)),sg=j%2?-1:1,mx=(p.mx||0)+sg*24*r*kick*(p.dt?1:.2),my=(p.my||0)-sg*13*r*kick*(p.dt?1:.2);
 g.save();g.globalAlpha=clamp(d/.045+.25);if(p.op)g.globalCompositeOperation=p.op;g.translate(o.x+mx,o.y+my);g.scale(s,s);g.drawImage(p.c,o.ox-o.x,o.oy-o.y);g.restore()})}
// ---------- paper ----------
export function paper(){const mk=f=>{const[c,g]=layer(),im=g.createImageData(W,H),d=im.data;for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4)f(d,i,x,y,(y&M)*N+(x&M));g.putImageData(im,0,0);return[c,g]};
 const big=(x,y)=>n64[((y>>2)&M)*N+((x>>2)&M)];
 const[mul,mg]=mk((d,i,x,y,q)=>{const e=Math.min(x,y,W-x,H-y),v=1-.05*(1-n1[q])-.05*n2[q]-.07*sm(.45,.95,big(x,y))-.13*sm(130,0,e+60*big(x+300,y));d[i]=255*v;d[i+1]=255*(v-.012);d[i+2]=255*(v-.04);d[i+3]=255});
 const[wear,wg]=mk((d,i,x,y,q)=>{const e=Math.min(x,y,W-x,H-y),b=big(x+900,y+500),r=((y*2)&M)*N+((x*2+77)&M),s=dots[r]*.7+n4[q]*.3;let a=sm(.83-.1*b,.9-.1*b,s)*.75;a=Math.max(a,sm(10,2,e+16*n16[q]-5));d[i]=242;d[i+1]=231;d[i+2]=207;d[i+3]=a*235});
 return{mul,wear}}
// fold lines: [vertical? , position]
export function folds(list,seed){const[c,g]=layer(),r=rng(seed);for(const[v,p]of list){g.save();if(v){g.translate(p,0)}else{g.translate(0,p);g.rotate(-Math.PI/2);g.scale(-1,1)}const L=v?H:W;for(const[x,w,col]of[[-34,34,'rgba(10,15,30,.10)'],[2,30,'rgba(255,250,235,.12)']]){const l=g.createLinearGradient(x<0?0:x,0,x<0?x:x+w,0);l.addColorStop(0,col);l.addColorStop(1,'#0000');g.fillStyle=l;g.fillRect(x,0,w,L)}
  g.beginPath();let o=0;for(let y=0;y<=L;y+=14){o=o*.8+(r()-.5)*2.2;g.lineTo(o,y)}g.strokeStyle='rgba(250,240,218,.5)';g.lineWidth=1.6;g.stroke();for(let y=0;y<L;y+=9)if(r()<.42){g.fillStyle=`rgba(246,236,212,${.3+.6*r()})`;const s=1+r()*3.4;g.fillRect((r()-.5)*5,y,s,s*(1+r()*2))}g.restore()}
 for(let i=0;i<3;i++){let x=r()<.5?r()*160:W-r()*160,y=r()*H,a=r()*TAU;g.beginPath();g.moveTo(x,y);for(let k=0;k<9;k++){a+=(r()-.5)*.7;x+=Math.cos(a)*22;y+=Math.sin(a)*22;g.lineTo(x,y)}g.strokeStyle='rgba(248,238,215,.35)';g.lineWidth=1.4;g.stroke();g.translate(1.5,2);g.strokeStyle='rgba(20,20,40,.12)';g.stroke();g.resetTransform()}
 return c}
// ---------- speaker ----------
const TB=Float32Array.from({length:1024},(_,i)=>Math.cos(i/1024*TAU)),bufs={};const buf=(k)=>bufs[k]||(bufs[k]=(()=>{const c=new OffscreenCanvas(W,H);return[c,c.getContext('2d',{willReadFrequently:k==='s'})]})());
const RAMP=[[0,[17,27,48]],[.2,[52,42,54]],[.4,[142,82,60]],[.62,[214,155,108]],[.82,[242,213,165]],[1,[252,243,222]]];
const LUT=(()=>{const o=new Float32Array(768);for(let i=0;i<256;i++){const v=i/255;let k=0;while(k<RAMP.length-2&&v>RAMP[k+1][0])k++;const[a,A]=RAMP[k],[b,B]=RAMP[k+1],p=(v-a)/(b-a);for(let c=0;c<3;c++)o[i*3+c]=lerp(A[c],B[c],p)}return o})();
// Prints the cut-out: limited-ink grade, key-plate halftone locked to the sheet, ink outline, plate slip.
export function speaker(g,bmp,sub,{cx,top,s,t=9,cell=7.2,rim=0,rimCol=C.cream,cast=C.navy,castA=.5,cdx=20,cdy=14,plateCol=C.brick}){
 const x=cx-sub.headCx*s,y=top-sub.headTop*s,x0=Math.max(0,Math.floor(x)),y0=Math.max(0,Math.floor(y)),x1=Math.min(W,Math.ceil(x+sub.w*s)),y1=Math.min(H,Math.ceil(y+sub.h*s)),w=x1-x0,h=y1-y0;
 const[S,k]=buf('s'),[A,a]=buf('a');k.clearRect(0,0,W,H);k.imageSmoothingQuality='high';k.drawImage(bmp,x,y,sub.w*s,sub.h*s);
 const im=k.getImageData(x0,y0,w,h),d=im.data,f=1024/cell,c4=Math.SQRT1_2*f,cb=Math.cos(1.31)*f*1.0,sb=Math.sin(1.31)*f;
 for(let j=0,i=0;j<h;j++){const Y=j+y0;let u=(x0+Y)*c4+1048576,v=(Y-x0)*c4+1048576,p=x0*cb+Y*sb+1048576,q=Y*cb-x0*sb+1048576;const ny=(Y&M)*N;for(let X=x0;X<x1;X++,i+=4,u+=c4,v-=c4,p+=cb,q-=sb){const al=d[i+3];if(!al)continue;
  let r=d[i],G=d[i+1],b=d[i+2],L=(r*.3+G*.59+b*.11)/255;L=Math.pow(L,.8);const st=Math.round(L*6)/6;let l=L+(st-L)*.28;l=l<0?0:l>1?1:l;const o=((l*255)|0)*3;
  const lift=.3*(1-L)*(1-L)*255*.55;r=(r*1.05+lift)*.56+LUT[o]*.44;G=(G*1.02+lift*.95)*.56+LUT[o+1]*.44;b=(b*.96+lift*1.1)*.56+LUT[o+2]*.44;
  const sc=(TB[u&1023]+TB[v&1023])*.5,cov=(.60-L)*1.75;let e=(cov*2-1-sc)*3.2+.5;e=e<0?0:e>1?1:e;e*=L<.34?.8:.8-(L-.34)*1.7;if(e<0)e=0;
  const sat=d[i]-d[i+2],s2=(TB[p&1023]+TB[q&1023])*.5;let m=((sat/255*1.5+(.55-Math.abs(L-.55))*.5)*1.6-1-s2)*2.4+.5;m=m<0?0:m>1?1:m;m*=.13;
  r+=(186-r)*m;G+=(74-G)*m;b+=(48-b)*m;r+=(21-r)*e;G+=(32-G)*e;b+=(56-b)*e;const n=(n2[ny+(X&M)]-.5)*15;d[i]=r+n;d[i+1]=G+n;d[i+2]=b+n;d[i+3]=al<40?0:al>215?255:(al-40)*1.457}}
 k.putImageData(im,x0,y0);
 const sil=(col,pat)=>{a.globalCompositeOperation='copy';a.drawImage(S,0,0);a.globalCompositeOperation='source-in';a.fillStyle=pat||col;a.fillRect(0,0,W,H);a.globalCompositeOperation='source-over';return A};
 const slip=1-ease.out5(clamp(t/.4));
 if(castA){const P=bufs[cast]||(bufs[cast]=(()=>{const[c,q]=layer(12,12);q.fillStyle=cast;for(const[X,Y]of[[3,3],[9,9]]){q.beginPath();q.arc(X,Y,3.4,0,TAU);q.fill()}return g.createPattern(c,'repeat')})());sil(0,P);g.globalAlpha=castA;g.drawImage(A,cdx,cdy);g.globalAlpha=1}
 if(rim){sil(rimCol);for(let i=0;i<20;i++)g.drawImage(A,Math.cos(i/20*TAU)*rim,Math.sin(i/20*TAU)*rim)}
 sil(plateCol);g.drawImage(A,-5-30*slip,2+12*slip);sil(C.navy);for(let i=0;i<10;i++)g.drawImage(A,Math.cos(i/10*TAU)*2.6+1,Math.sin(i/10*TAU)*2.6+1);
 g.drawImage(S,10*slip,-6*slip)}
// ---------- vector ornaments ----------
export const poly=p=>{const q=new Path2D;p.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));q.closePath();return q};
export const curve=(p,close=H+20)=>{const q=new Path2D;q.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length-1;i++)q.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);const l=p.at(-1);q.lineTo(l[0],l[1]);if(close){q.lineTo(l[0],close);q.lineTo(p[0][0],close);q.closePath()}return q};
export const disc=(x,y,r)=>{const q=new Path2D;q.arc(x,y,r,0,TAU);return q};
export const star=(x,y,R,r=R*.42,n=5,a=-Math.PI/2)=>poly(Array.from({length:n*2},(_,i)=>{const q=i%2?r:R,b=a+i*Math.PI/n;return[x+Math.cos(b)*q,y+Math.sin(b)*q]}));
export const fill=(g,p,c)=>{g.fillStyle=c;g.fill(p)};
export const rays=(g,x,y,n,a,col,R=2200,duty=.5)=>{g.fillStyle=col;g.beginPath();for(let i=0;i<n;i++){const b=a+i/n*TAU,w=TAU/n*duty;g.moveTo(x,y);g.lineTo(x+Math.cos(b)*R,y+Math.sin(b)*R);g.lineTo(x+Math.cos(b+w)*R,y+Math.sin(b+w)*R)}g.fill()};
export const flat=(f,w=W,h=H)=>{const[c,g]=layer(w,h);f(g);return c};
// curved ribbon with swallow tails, drawn once
export function ribbon({x=W/2,y,w,h,bow=0,col,dark,tail=90,drop=34,line:ln}){return flat(g=>{const x0=x-w/2,x1=x+w/2,f=X=>y+bow*(1-((X-x)/(w/2))**2)*-1,edge=(a,b,o)=>Array.from({length:41},(_,i)=>{const X=lerp(a,b,i/40);return[X,f(X)+o]});
 for(const s of[-1,1]){const e=s<0?x0:x1,ey=f(e)+drop,tx=e+s*tail,q=poly([[e-s*60,ey],[tx,ey],[tx-s*34,ey+h/2],[tx,ey+h],[e-s*60,ey+h]]);fill(g,q,col);shade(g,q,dark,e-s*60,0,tx,0,.95,.1);fill(g,poly([[e,f(e)+h],[e-s*60,f(e-s*60)+h],[e-s*60,ey+h]]),dark)}
 const b=poly([...edge(x0,x1,0),...edge(x0,x1,h).reverse()]);fill(g,b,col);shade(g,b,dark,x0,0,x0+w*.2,0,.42,0,2);shade(g,b,dark,x1,0,x1-w*.2,0,.5,0,3);
 if(ln){g.strokeStyle=ln;g.lineWidth=4;for(const o of[13,h-13]){g.beginPath();edge(x0+14,x1-14,o).forEach(p=>g.lineTo(...p));g.stroke()}}})}
// paper strip with worn ends
export function strip({x,y,w,h,col,rot=0,seed=1}){const r=rng(seed+50),P=30,e=[];for(let q=0;q<=w;q+=16)e.push([P+q,P+(r()-.5)*3]);for(let q=0;q<=h;q+=9)e.push([P+w+(r()-.5)*9,P+q]);for(let q=w;q>=0;q-=16)e.push([P+q,P+h+(r()-.5)*3]);for(let q=h;q>=0;q-=9)e.push([P+(r()-.5)*9,P+q]);
 const c=flat(g=>{g.shadowColor='rgba(8,12,25,.5)';g.shadowBlur=16;g.shadowOffsetX=5;g.shadowOffsetY=9;fill(g,poly(e),col);g.shadowColor='#0000';g.strokeStyle='rgba(255,250,235,.4)';g.lineWidth=2;g.stroke(poly(e))},w+2*P,h+2*P);return{c,x:x-P,y:y-P,w,h,P,rot}}
export function drawStrip(g,s,d,dir=1){if(d<0)return;const p=ease.out5(clamp(d/.26)),l=(s.w+2*s.P)*p;g.save();g.translate(s.x+s.c.width/2,s.y+s.c.height/2);g.rotate(s.rot+(1-p)*.03*dir);g.translate(-s.c.width/2,-s.c.height/2);g.beginPath();dir>0?g.rect(0,0,l,s.c.height):g.rect(s.c.width-l,0,l,s.c.height);g.clip();g.drawImage(s.c,0,0);g.restore()}

// ---------- fitting ----------
// Sets words in 1..lines rows inside a box, as large as measurement allows. up = extra height share used by a warp.
export function fit(strs,{x=W/2,y,w,h,cap=1e9,lines=1,min=.8,max=1.7,gap=.3,valign='c',up=0,just=0,warp,...op}){
 setFont(meter,op.font,400,op.track||0);const c=measure(meter,'H').a,sp=meter.measureText('n').width*.48,ms=strs.map(s=>measure(meter,s)),r=(a,b)=>{let X=0;for(let i=a;i<b;i++)X+=ms[i].adv+sp;return(X-sp)/c};
 let best;const n=strs.length;for(let k=1;k<=Math.min(lines,n);k++){let part;(function go(a,left,acc,mx){if(part&&mx>=part.mx)return;if(left===1){const q=Math.max(mx,r(a,n));if(!part||q<part.mx)part={mx:q,cuts:[...acc,[a,n]]};return}for(let b=a+1;b<=n-left+1;b++)go(b,left-1,[...acc,[a,b]],Math.max(mx,r(a,b)))})(0,k,[],0);
  const cp=Math.min(cap,h/(k*(1+up)+(k-1)*gap),w/(part.mx*min));if(!best||cp>best.cp*1.12)best={cp,...part}}
 const H1=best.cp,k=best.cuts.length,tot=H1*(k*(1+up)+(k-1)*gap),y0=y+(valign==='c'?(h-tot)/2:valign==='b'?h-tot:0),all=Math.min(max,Math.max(min,w/(best.mx*H1)));let X0=1e9,X1=-1e9;
 const ls=best.cuts.map(([a,b],i)=>{const R=r(a,b),tw=Math.min(w,R*H1*(just?Math.min(max,Math.max(min,w/(R*H1))):all)),ln=line(strs.slice(a,b),{...op,x,h:H1,w:tw,y:y0+i*H1*(1+gap)+up*H1,seed:(op.seed||0)+i*5,warp:warp&&warp(H1,tw)});X0=Math.min(X0,ln.box.x);X1=Math.max(X1,ln.box.x+ln.box.w);return{ln,a,b}});
 return{ls,cap:H1,y0,y1:y0+tot,x0:X0,x1:X1}}
