// Gold ornament drawings. Each set is drawn in screen pixels (margin M) as gold line-work plus a "panel" mask, then packed as
// RG = surface normal, B = gold coverage, A = panel coverage.
import{layer,rng}from'../../core/core.js';
export const M=60,AW=1200,AH=2040;const pi=Math.PI,{cos,sin}=Math;
const sets={
 // stepped sunburst; o.x,o.y = centre, o.r = inner radius
 sun(g,p,o){const N=48,{x,y,r}=o;for(let i=0;i<N;i++){const a=i/N*2*pi-pi/2,k=i%4,R=r*[5.2,2.35,3.2,2.35][k],w=[.020,.007,.012,.007][k];g.beginPath();g.moveTo(x+cos(a-w*.5)*r*1.16,y+sin(a-w*.5)*r*1.16);g.lineTo(x+cos(a-w)*R,y+sin(a-w)*R);g.lineTo(x+cos(a+w)*R,y+sin(a+w)*R);g.lineTo(x+cos(a+w*.5)*r*1.16,y+sin(a+w*.5)*r*1.16);g.fill();
   if(k!==0){g.beginPath();g.arc(x+cos(a)*(R+13),y+sin(a)*(R+13),k===2?11:7,0,7);g.fill()}
   if(k===0){p.beginPath();const b=pi/N*1.02;p.moveTo(x+cos(a-b)*r,y+sin(a-b)*r);p.lineTo(x+cos(a-b)*r*6,y+sin(a-b)*r*6);p.lineTo(x+cos(a+b)*r*6,y+sin(a+b)*r*6);p.lineTo(x+cos(a+b)*r,y+sin(a+b)*r);p.fill();for(const s of[-1,1]){g.lineWidth=2.6;g.beginPath();g.moveTo(x+cos(a+s*b)*r*1.16,y+sin(a+s*b)*r*1.16);g.lineTo(x+cos(a+s*b)*r*5.4,y+sin(a+s*b)*r*5.4);g.stroke()}}}
  for(const[k,w]of[[1,16],[1.075,4],[1.13,4]]){g.lineWidth=w;g.beginPath();g.arc(x,y,r*k,0,7);g.stroke()}p.beginPath();p.arc(x,y,r,0,7);p.fill()},
 // one great fan of rounded blades opening from the bottom centre
 fan(g,p,o){const N=18,{x,y,r}=o;for(let i=0;i<N;i++){const a=-pi+pi*(i+.5)/N,b=pi/N*.5,R=r*(1-.17*Math.abs((i-(N-1)/2)/(N-1)*2)**1.5),blade=(k,q,c)=>{const h=b*k,cr=R*q,w=Math.tan(h)*cr;c.beginPath();c.moveTo(x+cos(a)*r*.16,y+sin(a)*r*.16);c.lineTo(x+cos(a-h)*cr,y+sin(a-h)*cr);c.arc(x+cos(a)*cr*cos(h),y+sin(a)*cr*cos(h),cr*sin(h),a-pi/2,a+pi/2);c.closePath()};
   if(i%2===0){blade(.98,.88,p);p.fill()}g.lineWidth=8;blade(.98,.88,g);g.stroke();g.lineWidth=2.6;blade(.76,.875,g);g.stroke();blade(.5,.85,g);g.stroke();
   g.save();g.translate(x+cos(a)*R*.83,y+sin(a)*R*.83);g.rotate(a+pi/2);const s=R*sin(b);for(let k=-3;k<=3;k++){g.save();g.rotate(k*.38);g.beginPath();g.moveTo(-2,s*.12);g.lineTo(-s*.07,-s*.52);g.arc(0,-s*.52,s*.07,pi,0);g.lineTo(2,s*.12);g.fill();g.restore()}g.restore()}},
 // setback towers: rising pilasters and stacked chevrons
 tower(g,p,o){const{x,y}=o;for(let i=0;i<9;i++){const d=70+i*62,top=y-900+i*i*7+i*88;for(const s of[-1,1]){const X=x+s*d;p.fillRect(Math.min(X,X+s*30),top,30,2200);g.fillRect(X-4,top,8,2200);g.fillRect(X+s*13-1.3,top+26,2.6,2200);g.fillRect(X+s*21-1.3,top+26,2.6,2200);g.beginPath();g.moveTo(X-(s>0?4:34),top);g.lineTo(X+s*15,top-46);g.lineTo(X+(s>0?34:4),top);g.closePath();g.fill()}}
  for(let i=0;i<26;i++){const Y=y-860+i*64;g.lineWidth=i%3?3.4:12;g.beginPath();g.moveTo(x-54,Y+44);g.lineTo(x,Y);g.lineTo(x+54,Y+44);g.stroke()}},
 // nested stepped arches with a keystone fan
 arch(g,p,o){const{x,y,r}=o;for(let i=0;i<6;i++){const R=r+i*i*9+i*66,st=30,path=c=>{c.beginPath();c.moveTo(x-R,2100);c.lineTo(x-R,y);for(let k=0;k<4;k++){c.lineTo(x-R+k*R*.2,y-k*R*.24-(k?0:0));c.lineTo(x-R+k*R*.2,y-(k+1)*R*.24);c.lineTo(x-R+(k+1)*R*.2,y-(k+1)*R*.24)}for(let k=3;k>=0;k--){c.lineTo(x+R-(k+1)*R*.2,y-(k+1)*R*.24);c.lineTo(x+R-k*R*.2,y-(k+1)*R*.24);c.lineTo(x+R-k*R*.2,y-k*R*.24)}c.lineTo(x+R,2100)};
   g.lineWidth=[16,3,9,3,6,3][i];path(g);g.stroke();if(i===0){path(p);p.fill()}}
  const t=y-r*.96-330;for(let i=-6;i<=6;i++){const a=-pi/2+i*.21,L=i%2?150:210;g.lineWidth=i%2?3:8;g.beginPath();g.moveTo(x+cos(a)*46,t+260+sin(a)*46);g.lineTo(x+cos(a)*L,t+260+sin(a)*L);g.stroke()}},
 // overlapping fan tiles
 scallop(g,p){const R=150;for(let j=-1;j<16;j++)for(let i=-1;i<6;i++){const x=i*2*R+(j&1)*R,y=j*R;if((i+j)&1){p.beginPath();p.arc(x,y,R,pi,2*pi);p.fill()}for(const[k,w]of[[1,7],[.86,2.4],[.4,3]]){g.lineWidth=w;g.beginPath();g.arc(x,y,R*k-3,pi*1.0,pi*2);g.stroke()}for(let k=1;k<9;k++){const a=pi+k*pi/9;g.lineWidth=k%2?2.2:4.5;g.beginPath();g.moveTo(x+cos(a)*R*.4,y+sin(a)*R*.4);g.lineTo(x+cos(a)*R*.84,y+sin(a)*R*.84);g.stroke()}}},
 // --- plates that stand in front ---
 // proscenium: solid stepped surround, opening o.w wide from o.top down
 frame(g,p,o){const{top,w}=o,l=540-w/2,r=540+w/2,open=(c,d)=>{c.beginPath();c.moveTo(l-d,2200);c.lineTo(l-d,top+96-d*.4);c.lineTo(l+46-d*.7,top+96-d*.4);c.lineTo(l+46-d*.7,top+48-d*.7);c.lineTo(l+128-d*.5,top+48-d*.7);c.lineTo(l+128-d*.5,top-d);c.lineTo(r-128+d*.5,top-d);c.lineTo(r-128+d*.5,top+48-d*.7);c.lineTo(r-46+d*.7,top+48-d*.7);c.lineTo(r-46+d*.7,top+96-d*.4);c.lineTo(r+d,top+96-d*.4);c.lineTo(r+d,2200)};
  p.fillRect(-M,-M,AW,AH);p.globalCompositeOperation='destination-out';open(p,0);p.fill();p.globalCompositeOperation='source-over';
  g.lineWidth=16;open(g,8);g.stroke();g.lineWidth=3;open(g,26);g.stroke();open(g,34);g.stroke();
  g.lineWidth=6;g.strokeRect(40,64,1000,top-64-64);g.lineWidth=2.4;g.strokeRect(54,78,972,top-64-92);
  for(const s of[0,1080])for(let k=0;k<7;k++){const a=(s?pi:0)+(s?-1:1)*(k*.5*pi/6+.0);g.lineWidth=k%2?2.6:6;g.beginPath();g.moveTo(s+cos(a)*20,0+sin(a)*20);g.lineTo(s+cos(a)*58,sin(a)*58);g.stroke()}},
 // hanging blade sign, o.x o.y o.w o.h
 blade(g,p,o){const{x,y,w,h}=o,sh=d=>c=>{c.beginPath();c.moveTo(x-d,y+h+d*.4);c.lineTo(x-d,y-d*.4);c.lineTo(x+w*.16-d*.6,y-d*.4);c.lineTo(x+w*.16-d*.6,y-34-d*.7);c.lineTo(x+w*.34-d*.4,y-34-d*.7);c.lineTo(x+w*.34-d*.4,y-68-d);c.lineTo(x+w*.66+d*.4,y-68-d);c.lineTo(x+w*.66+d*.4,y-34-d*.7);c.lineTo(x+w*.84+d*.6,y-34-d*.7);c.lineTo(x+w*.84+d*.6,y-d*.4);c.lineTo(x+w+d,y-d*.4);c.lineTo(x+w+d,y+h+d*.4);c.lineTo(x+w*.7,y+h+42+d);c.lineTo(x+w*.3,y+h+42+d);c.closePath()};
  sh(26)(p);p.fill();g.lineWidth=13;sh(20)(g);g.stroke();g.lineWidth=2.8;sh(5)(g);g.stroke();g.lineWidth=7;for(const k of[.4,.6]){g.beginPath();g.moveTo(x+w*k,y-80);g.lineTo(x+w*k,-80);g.stroke()}for(let i=-3;i<=3;i++){const a=-pi/2+i*.36;g.lineWidth=5;g.beginPath();g.moveTo(x+w/2+cos(a)*8,y-26+sin(a)*8);g.lineTo(x+w/2+cos(a)*34,y-26+sin(a)*34);g.stroke()}},
 // pair of closed doors, meeting at x=540
 door(g,p){p.fillRect(-M,-M,AW,AH);for(const s of[-1,1]){g.fillRect(540+(s>0?0:-22),-M,22,AH);for(let k=0;k<5;k++){const d=58+k*k*6+k*38;g.lineWidth=k%2?3:9;g.strokeRect(s>0?540+d:540-620,150+k*62-(k?0:0),620-d,1620-k*124)}for(let i=0;i<15;i++){const a=-pi/2+s*(i+.5)*pi/15,R=i%2?330:430;g.beginPath();g.lineWidth=i%2?4:13;g.moveTo(540+s*22+cos(a)*120,960+sin(a)*120);g.lineTo(540+s*22+cos(a)*R,960+sin(a)*R);g.stroke()}g.lineWidth=16;g.beginPath();g.arc(540+s*14,960,104,-pi/2,pi/2,s<0);g.stroke()}}
};
export const setNames=['sun','fan','tower','arch','scallop'];
export function bake(name,o){const[a,g]=layer(AW,AH),[b,p]=layer(AW,AH);for(const c of[g,p]){c.translate(M,M);c.fillStyle=c.strokeStyle='#fff'}sets[name](g,p,o);
 const[c,q]=layer(AW,AH);q.fillStyle='#000';q.fillRect(0,0,AW,AH);q.globalCompositeOperation='lighter';q.globalAlpha=.5;q.filter='blur(1.2px)';q.drawImage(a,0,0);q.filter='blur(4px)';q.drawImage(a,0,0);
 const h=q.getImageData(0,0,AW,AH).data,G=g.getImageData(0,0,AW,AH).data,P=p.getImageData(0,0,AW,AH).data,o2=new Uint8Array(AW*AH*4);
 for(let y=1;y<AH-1;y++)for(let x=1;x<AW-1;x++){const i=(y*AW+x)*4;o2[i]=Math.max(0,Math.min(255,128-(h[i+4]-h[i-4])*1.5));o2[i+1]=Math.max(0,Math.min(255,128-(h[i+AW*4]-h[i-AW*4])*1.5));o2[i+2]=G[i+3];o2[i+3]=P[i+3]}
 return o2}
// Tileable noise. A: R soft cloud, G fine grain, B/A crinkle normal of beaten leaf. Second map: R veins, G cloud, B brushed streaks.
export function noises(n=512){const r=rng(77),lat=(f)=>{const v=Float32Array.from({length:f*f},r);return(x,y)=>{const a=x*f/n,b=y*f/n,i=Math.floor(a),j=Math.floor(b),u=a-i,w=b-j,s=u*u*(3-2*u),t=w*w*(3-2*w),q=(i,j)=>v[((j%f+f)%f)*f+(i%f+f)%f];return(q(i,j)*(1-s)+q(i+1,j)*s)*(1-t)+(q(i,j+1)*(1-s)+q(i+1,j+1)*s)*t}};
 const L=[4,8,16,32,64].map(lat),L2=[3,6,12,24,48,96].map(lat),st=[lat(128),lat(256)],A=new Uint8Array(n*n*4),B=new Uint8Array(n*n*4),H=new Float32Array(n*n),pts=Array.from({length:70},()=>[r()*n,r()*n,r()]);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;let c=0,k=.5;for(const l of L){c+=l(x,y)*k;k*=.52}A[i*4]=c*255;A[i*4+1]=r()*255;
  let d1=1e9,d2=1e9,id=0;for(const q of pts){let dx=Math.abs(x-q[0]),dy=Math.abs(y-q[1]);if(dx>n/2)dx=n-dx;if(dy>n/2)dy=n-dy;const d=dx*dx+dy*dy;if(d<d1){d2=d1;d1=d;id=q[2]}else if(d<d2)d2=d}
  H[i]=Math.min(1,(Math.sqrt(d2)-Math.sqrt(d1))/26)*.6+L2[4](x,y)*.5+L2[5](x,y)*.22+id*.0;
  const wx=x+(L2[1](x,y)-.5)*190,wy=y+(L2[1](y,x)-.5)*190;let v=0;k=1;for(const[l,q]of[[L2[1],1],[L2[2],.5],[L2[3],.25]])v+=q*Math.abs(l(wx,wy)-.5)*2;v=1-Math.min(1,v*2.6);B[i*4]=Math.max(0,v)**2.2*255;let c2=0;k=.5;for(const l of L2){c2+=l(wx,wy)*k;k*=.55}B[i*4+1]=c2*230;B[i*4+3]=255}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,X=H[y*n+(x+1)%n]-H[y*n+(x-1+n)%n],Y=H[((y+1)%n)*n+x]-H[((y-1+n)%n)*n+x];A[i*4+2]=Math.max(0,Math.min(255,128-X*420));A[i*4+3]=Math.max(0,Math.min(255,128-Y*420));B[i*4+2]=128}
 return[A,B]}
