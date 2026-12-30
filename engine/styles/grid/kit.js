// Tools of the grid style: the module, the inks, the photo plates, type fitting and setting.
import{W,H,clamp,prog,ease,rng,layer,once}from'../../core/core.js';
export const U=160,gx=i=>60+U*i,gy=j=>U*j,TAU=Math.PI*2; // square module: 6 columns inside 60 px margins, 12 rows
export const C={o:'#ff5b22',k:'#1b3fd8',m:'#a3e6c9',g:'#cbc5b9',p:'#f5f1e8',i:'#111114'};
export const snap=p=>ease.back(clamp(p),1.15),glide=p=>ease.inOut(clamp(p));
export const steps=(p,n)=>{p=clamp(p)*n;const k=Math.floor(p);return Math.min(1,(k+ease.out5(clamp((p-k)*1.5)))/n)}; // grows by n exact steps
const FONT='GridSans',keep=once();
export async function loadType(){const f=new FontFace(FONT,`url(${new URL("../../fonts/inter-tight-var.ttf",import.meta.url).href})`,{weight:'100 900'});await f.load();document.fonts.add(f)}
export const face=(g,size,weight=850,track=-.055)=>{g.font=`${weight} ${size}px ${FONT}`;g.letterSpacing=track*size+'px';g.textBaseline='alphabetic';g.textAlign='left'};
const[,mg]=layer(8,8);
export const bigText=w=>w.w.toLowerCase().replace(/[.,;:]+$/,''),capText=w=>w.w.toLowerCase();

// ---- type ----
export const fit=(txt,w,h)=>keep(`f${txt}|${w|0}|${h|0}`,()=>{face(mg,200);const m=mg.measureText(txt),iw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,ih=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,k=Math.min(w/iw,h/ih);
  return{txt,size:200*k,w:iw*k,h:ih*k,l:m.actualBoundingBoxLeft*k,a:m.actualBoundingBoxAscent*k,d:m.actualBoundingBoxDescent*k}});
// x,y = top left of the ink. mode: roll (letters turn like a departure board) or rise
export function big(g,f,x,y,t,at,col,mode='roll'){const p=(t-at)/.42;if(p<=0)return;const sg=Math.min(.02,.1/f.txt.length);const yb=y+f.a,x0=x+f.l,ch=[...f.txt];if(/\d/.test(f.txt))mode='rise'; /* never show a wrong figure while letters turn */face(g,f.size);g.fillStyle=col;
  if(t-at>.3+ch.length*sg){g.fillText(f.txt,x0,yb);return}
  if(mode==='rise'){g.save();g.beginPath();g.rect(x-30,y-f.h*.06,f.w+60,f.h*1.12);g.clip();g.fillText(f.txt,x0,yb+(1-snap(p*1.5))*f.h*1.1);g.restore();return}
  ch.forEach((c,i)=>{const q=clamp((t-at-i*sg)/.28);if(q<=0)return;const wx=g.measureText(ch.slice(0,i+1).join('')).width,cw=g.measureText(c).width,X=x0+wx-cw,turns=1+i%2,off=(1-snap(q))*turns,ph=f.size*1.02;
    if(off===0){g.fillText(c,X,yb);return}g.save();g.beginPath();g.rect(X-f.size*.02,y-f.h*.04,cw+f.size*.08,f.h*1.08);g.clip();
    const n=Math.floor(off);for(const k of[n-1,n,n+1])if(k<=turns)g.fillText(ch[(i+Math.max(0,k))%ch.length],X,yb+(off-k)*ph*(i%2?1:-1));g.restore()})}
const wrap=(ws,w,size,weight)=>{face(mg,size,weight,-.04);const sp=size*.2,L=[[]];let x=0;for(const o of ws){const a=mg.measureText(capText(o)).width;if(x&&x+a>w){L.push([]);x=0}if(a>w)return null;L.at(-1).push({o,x,a});x+=a+sp}return L};
export const fitCap=(ws,w,h,max,weight=750)=>keep(`c${ws.map(o=>o.i)}|${w|0}|${h|0}|${max}`,()=>{for(let s=max;s>=30;s-=3){const L=wrap(ws,w,s,weight);if(L&&L.length*s*1.0<=h)return{L,s,h:L.length*s}}return{L:wrap(ws,1e4,30,weight),s:30,h:30}});
// Left-aligned caption block; every word is pushed up into its line when it is spoken.
export function cap(g,ws,t,x,y,w,h,col,{max=104,foot=0,weight=750}={}){if(!ws.length)return 0;const f=fitCap(ws,w,h,max,weight),s=f.s;if(foot)y+=h-f.h;
  f.L.forEach((l,n)=>l.forEach(({o,x:dx,a})=>{const p=(t-o.at)/.24;if(p<=0)return;const yb=y+n*s+s*.78;face(g,s,weight,-.04);g.fillStyle=col;
    if(p>=1){g.fillText(capText(o),x+dx,yb);return}g.save();g.beginPath();g.rect(x+dx-6,yb-s*.86,a+16,s*1.12);g.clip();g.fillText(capText(o),x+dx,yb+(1-snap(p))*s*1.05);g.restore()}));return f.h}
export const parts=s=>{const b=s.bigWords,a=b[0]?.i??1e9,z=b.at(-1)?.i??1e9;return{pre:s.smallWords.filter(w=>w.i<a),mid:s.smallWords.filter(w=>w.i>a&&w.i<z),post:s.smallWords.filter(w=>w.i>z)}};
// Reading stack: words before, the big word, words after, inside one box.
export function stack(g,s,t,x,y,w,h,col,bcol,{mode='roll',pre,post}={}){const q=parts(s);pre??=q.pre;post??=q.post;const b=s.bigWords[0];if(!b){cap(g,pre,t,x,y,w,h,col,{max:132});return}
  const gap=26,hc=(pre.length>4||post.length>4?.36:.27)*h,P=pre.length?fitCap(pre,w,hc,92).h+gap:0,Q=post.length?fitCap(post,w,hc,92).h+gap:0,f=fit(bigText(b),w,h-P-Q),top=y+Math.max(0,h-P-Q-f.h)*.35;
  cap(g,pre,t,x,top,w,hc,col,{max:92});big(g,f,x,top+P,t,b.at,bcol,mode);cap(g,post,t,x,top+P+f.h+gap,w,hc,col,{max:92})}
// Largest x' range of a turned text box that keeps it inside the safe area.
export const span=(px,py,ang,y0,y1,{x0=60,x1=W-60,top=110,bot=1705}={})=>keep(`s${[px,py,ang,y0|0,y1|0,x0,x1,top,bot]}`,()=>{const c=Math.cos(ang),n=Math.sin(ang),ok=x=>[y0,y1].every(y=>{const X=px+x*c-y*n,Y=py+x*n+y*c;return X>=x0&&X<=x1&&Y>=top&&Y<=bot});let a=null,b=null;for(let x=-1100;x<=1100;x+=4)if(ok(x)){a??=x;b=x}return a==null?[-300,300]:[a,b]});
export const turned=(g,px,py,ang,f)=>{g.save();g.translate(px,py);g.rotate(ang);f();g.restore()};

// ---- photo ----
const[pc,pg]=layer(),[qc,qg]=layer(),[mc,mm]=layer(135,240);
const reset=g=>{g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.filter='none'};
const stripe=(col,pitch,duty,ang)=>keep(`st${col}${pitch}${duty}${ang}`,()=>{const[c,g]=layer(8,pitch);g.fillStyle=col;g.fillRect(0,0,8,pitch*duty);const p=mg.createPattern(c,'repeat');p.setTransform(new DOMMatrix().rotate(ang));return p});
export const lines=stripe;
const wave=(pitch,ang)=>keep(`wv${pitch}${ang}`,()=>{const[c,g]=layer(4,pitch*4),d=g.createLinearGradient(0,0,0,pitch*4);d.addColorStop(0,'#1c1c1c');d.addColorStop(.5,'#fff');d.addColorStop(1,'#1c1c1c');g.fillStyle=d;g.fillRect(0,0,4,pitch*4);const p=mg.createPattern(c,'repeat');p.setTransform(new DOMMatrix().rotate(ang).scale(.25));return p});
// Position any cutout by its head, grown when needed so that no cut edge shows inside the frame.
export function place(sub,{cx,top,hw,floor=H+6}){let k=hw/sub.headW;k=Math.max(k,(floor-top)/(sub.bottom-sub.headTop),Math.min(1.3*k,cx/sub.headCx,1e9),Math.min(1.3*k,(W-cx)/(sub.w-sub.headCx)));return{k,x:cx-sub.headCx*k,y:top-sub.headTop*k,cx,top,hw:sub.headW*k,chin:top+sub.headW*k*1.27}}
const put=(g,im,b)=>g.drawImage(im,b.x,b.y,im.width*b.k,im.height*b.k);
// Black-and-white cutout. echo = colour of a line-screened copy printed out of register behind it.
export function person(g,im,b,{echo,dx=0,dy=0,ang=0,tint,side=1,shadow=.42}={}){
  reset(pg);pg.clearRect(0,0,W,H);pg.filter='grayscale(1) contrast(1.32) brightness(1.1)';put(pg,im,b);pg.filter='none';
  if(tint){pg.globalCompositeOperation='multiply';pg.fillStyle=tint;pg.fillRect(0,0,W,H);pg.globalCompositeOperation='destination-in';put(pg,im,b)}
  pg.globalCompositeOperation='source-atop';const l=pg.createLinearGradient(b.cx-side*b.hw*1.6,0,b.cx+side*b.hw*1.8,0);l.addColorStop(0,'rgba(255,255,255,.10)');l.addColorStop(.45,'rgba(255,255,255,0)');l.addColorStop(1,'rgba(10,10,20,.34)');pg.fillStyle=l;pg.fillRect(0,0,W,H);
  if(echo){reset(qg);qg.clearRect(0,0,W,H);qg.drawImage(pc,0,0);qg.globalCompositeOperation='source-in';qg.fillStyle=stripe(echo,16,.56,ang);qg.fillRect(0,0,W,H);g.drawImage(qc,dx,dy)}
  if(shadow){reset(mm);mm.clearRect(0,0,135,240);mm.drawImage(pc,0,0,135,240);mm.globalCompositeOperation='source-in';mm.fillStyle='#0b0b18';mm.fillRect(0,0,135,240);g.save();g.globalAlpha*=shadow;g.filter='blur(3px)';
    reset(qg);qg.clearRect(0,0,135,240);qg.filter='blur(3px)';qg.drawImage(mc,0,0);qg.filter='none';g.filter='none';g.drawImage(qc,0,0,135,240,side*22,26,W,H);g.restore()}
  g.drawImage(pc,0,0)}
// Coarse line screen: tone becomes line weight, one ink, overprinted on what is below.
export function screenPrint(g,im,b,ink,{pitch=14,ang=0}={}){reset(pg);pg.fillStyle='#fff';pg.fillRect(0,0,W,H);pg.filter='grayscale(1) contrast(1.25) brightness(1.22)';put(pg,im,b);pg.filter='none';pg.globalAlpha=.5;pg.fillStyle=wave(pitch,ang);pg.fillRect(0,0,W,H);
  reset(qg);qg.filter='contrast(7)';qg.drawImage(pc,0,0);qg.filter='none';qg.globalCompositeOperation='screen';qg.fillStyle=ink;qg.fillRect(0,0,W,H);g.save();g.globalCompositeOperation='multiply';g.drawImage(qc,0,0);g.restore()}

// ---- geometry ----
export const over=(g,f,mode='multiply')=>{g.save();g.globalCompositeOperation=mode;f();g.restore()};
export const disc=(g,x,y,r,col)=>{if(r<=0)return;g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
export const ring=(g,x,y,r,w,a,b,col)=>{if(b<=a)return;g.strokeStyle=col;g.lineWidth=w;g.lineCap='butt';g.beginPath();g.arc(x,y,r,a,b);g.stroke()};
// Shade that a front plane throws on the figure behind it (drawn just before the plane, above its edge)
export const lip=(g,x,y,w,d=46)=>{const l=g.createLinearGradient(0,y-d,0,y);l.addColorStop(0,'rgba(8,8,20,0)');l.addColorStop(1,'rgba(8,8,20,.34)');g.fillStyle=l;g.fillRect(x,y-d,w,d)};
export function gridLines(g,p,col,al=.2){g.save();g.globalAlpha=al;g.fillStyle=col;for(let i=0;i<=6;i++){const q=glide(p*1.5-i*.06);g.fillRect(gx(i)-1,i%2?0:H*(1-q),2,H*q)}for(let j=1;j<12;j++){const q=glide(p*1.5-j*.035);g.fillRect(j%2?0:W*(1-q),gy(j)-1,W*q,2)}g.restore()}
export const grain=g=>{const p=keep('grain',()=>{const[c,x]=layer(320,320),d=x.createImageData(320,320),r=rng(7);for(let i=0;i<d.data.length;i+=4){const v=r();d.data[i]=d.data[i+1]=d.data[i+2]=v<.5?0:255;d.data[i+3]=v<.03||v>.975?34:r()*15}x.putImageData(d,0,0);return mg.createPattern(c,'repeat')});g.fillStyle=p;g.fillRect(0,0,W,H)};
