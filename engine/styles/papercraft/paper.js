// Paper engine: texture, hand-cut outlines, sprites with thickness and baked shadows, pop-up folds.
import{W,H,clamp,lerp,rng,layer,setFont}from'../../core/core.js';
export const C={terra:'#c9573c',rust:'#963a2b',mari:'#f0a92f',amber:'#d9851f',plum:'#4c2747',night:'#331a35',mauve:'#87506f',teal:'#6b9aa0',deep:'#2f5962',ink:'#2b1730',white:'#f8eedd',cream:'#eedcbf',blush:'#ecb695',sand:'#dfae7c'};
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
export const mix=(a,b,p)=>{const x=hex(a),y=hex(b);return'#'+x.map((v,i)=>Math.round(lerp(v,y[i],p)).toString(16).padStart(2,'0')).join('')};
const SH='#24091f';

// ---------- fibre texture: a height field lit from the upper left, stored around neutral grey for 'hard-light'
let TEX;
export function texture(){if(TEX)return TEX;const n=1024,r=rng(77),h=new Float32Array(n*n);
 const oct=(f,a)=>{const v=new Float32Array(f*f).map(()=>r()-.5),k=f/n;for(let y=0;y<n;y++){const fy=y*k,y0=fy|0,ty=fy-y0,sy=ty*ty*(3-2*ty),a0=y0*f,a1=(y0+1)%f*f;for(let x=0;x<n;x++){const fx=x*k,x0=fx|0,tx=fx-x0,sx=tx*tx*(3-2*tx),x1=(x0+1)%f;h[y*n+x]+=a*((v[a0+x0]*(1-sx)+v[a0+x1]*sx)*(1-sy)+(v[a1+x0]*(1-sx)+v[a1+x1]*sx)*sy)}}};
 oct(16,5);oct(64,2.6);oct(170,1.8);oct(341,1.7);oct(512,1.3);
 const[c,g]=layer(n,n);g.fillStyle='#808080';g.fillRect(0,0,n,n);g.lineCap='round';
 for(let i=0;i<2600;i++){const x=r()*n,y=r()*n,a=r()*6.3,l=8+r()*34,b=(r()-.5)*1.6,up=r()<.6;g.strokeStyle=up?`rgba(255,255,255,${.12+r()*.3})`:`rgba(0,0,0,${.1+r()*.22})`;g.lineWidth=.7+r()*1.1;for(const dx of[0,-n,n])for(const dy of[0,-n,n]){if(x+dx<-50||x+dx>n+50||y+dy<-50||y+dy>n+50)continue;g.beginPath();g.moveTo(x+dx,y+dy);g.quadraticCurveTo(x+dx+Math.cos(a)*l*.5,y+dy+Math.sin(a)*l*.5,x+dx+Math.cos(a+b)*l,y+dy+Math.sin(a+b)*l);g.stroke()}}
 const im=g.getImageData(0,0,n,n),d=im.data;for(let i=0;i<n*n;i++)h[i]+=(d[i*4]-128)/46;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,l=h[i]-h[((y+2)%n)*n+(x+2)%n],v=clamp(128+l*12+h[i]*3.2,40,215);d[i*4]=v+1;d[i*4+1]=v;d[i*4+2]=v-1;d[i*4+3]=255}
 g.putImageData(im,0,0);return TEX=c}

// ---------- contour tracing (marching squares) + simplification = scissor facets
export function trace(a,w,h,lv){const seg=new Map(),pt=new Map(),A=(x,y)=>x<0||y<0||x>=w||y>=h?0:a[y*w+x];
 const hE=(x,y)=>{const k=(y+1)*(w+2)*2+(x+1)*2;if(!pt.has(k)){const p=A(x,y),q=A(x+1,y);pt.set(k,[x+(lv-p)/(q-p),y])}return k},vE=(x,y)=>{const k=(y+1)*(w+2)*2+(x+1)*2+1;if(!pt.has(k)){const p=A(x,y),q=A(x,y+1);pt.set(k,[x,y+(lv-p)/(q-p)])}return k};
 for(let y=-1;y<h;y++)for(let x=-1;x<w;x++){const m=(A(x,y)>=lv)|(A(x+1,y)>=lv)<<1|(A(x+1,y+1)>=lv)<<2|(A(x,y+1)>=lv)<<3;if(!m||m===15)continue;const T=()=>hE(x,y),R=()=>vE(x+1,y),B=()=>hE(x,y+1),L=()=>vE(x,y),s=(p,q)=>seg.set(p,q);
  switch(m){case 1:s(L(),T());break;case 2:s(T(),R());break;case 3:s(L(),R());break;case 4:s(R(),B());break;case 5:s(L(),T());s(R(),B());break;case 6:s(T(),B());break;case 7:s(L(),B());break;case 8:s(B(),L());break;case 9:s(B(),T());break;case 10:s(T(),R());s(B(),L());break;case 11:s(B(),R());break;case 12:s(R(),L());break;case 13:s(R(),T());break;case 14:s(T(),L());break}}
 const out=[];while(seg.size){const st=seg.keys().next().value,l=[];let k=st;while(seg.has(k)){l.push(pt.get(k));const n=seg.get(k);seg.delete(k);k=n}if(l.length>5)out.push(l)}return out}
const dp=(p,tol)=>{const n=p.length,keep=new Uint8Array(n);keep[0]=keep[n-1]=1;const st=[[0,n-1]];while(st.length){const[a,b]=st.pop();let m=0,mi=0;const[ax,ay]=p[a],dx=p[b][0]-ax,dy=p[b][1]-ay,L=Math.hypot(dx,dy)||1e-6;for(let i=a+1;i<b;i++){const d=Math.abs((p[i][0]-ax)*dy-(p[i][1]-ay)*dx)/L;if(d>m){m=d;mi=i}}if(m>tol){keep[mi]=1;st.push([a,mi],[mi,b])}}return p.filter((_,i)=>keep[i])};
export const area=l=>{let s=0;for(let i=0;i<l.length;i++){const a=l[i],b=l[(i+1)%l.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
export function facet(l,tol){let mi=0,m=0;l.forEach((p,i)=>{const d=Math.hypot(p[0]-l[0][0],p[1]-l[0][1]);if(d>m){m=d;mi=i}});return[...dp(l.slice(0,mi+1),tol).slice(0,-1),...dp([...l.slice(mi),l[0]],tol).slice(0,-1)]}
export const toPath=(ls,k=1,dx=0,dy=0)=>{const p=new Path2D;for(const l of ls){l.forEach(([x,y],i)=>p[i?'lineTo':'moveTo'](x*k+dx,y*k+dy));p.closePath()}return p};

// ---------- one piece of card, drawn on a bake canvas. mask(g) paints the shape in the current fillStyle.
let seed=1;
export function card(g,x,y,w,h,mask,col,o={}){const{thick=5,sh=1,grain=1,rim=1,side,light=1}=o,P=70,cw=Math.ceil(w+P*2),ch=Math.ceil(h+P*2);
 const mk=c=>{const[l,q]=layer(cw,ch);q.translate(P,P);q.fillStyle=q.strokeStyle=c;mask(q);return l},m=mk('#fff');
 if(sh){const s=mk(SH);g.save();g.globalAlpha=.42*sh;g.filter='blur(13px)';g.drawImage(s,x-P+9,y-P+12);g.globalAlpha=.5*sh;g.filter='blur(3px)';g.drawImage(s,x-P+thick*.6+3,y-P+thick*.8+4);g.restore()}
 if(thick){const e=side||mix(col,SH,.34),s=mk(e),s2=mk(mix(e,'#ffffff',.16));for(let k=thick;k>0;k-=.8)g.drawImage(k>thick*.5?s:s2,x-P+k*.62,y-P+k)}
 const[f,q]=layer(cw,ch);q.fillStyle=col;q.fillRect(0,0,cw,ch);q.globalCompositeOperation='hard-light';q.globalAlpha=.62*grain;const pt=q.createPattern(texture(),'repeat'),r=rng(seed++);pt.setTransform(new DOMMatrix().translate(r()*1024,r()*1024).rotate(r()<.5?0:90));q.fillStyle=pt;q.fillRect(0,0,cw,ch);q.globalCompositeOperation='source-over';q.globalAlpha=1;
 if(light){const l=q.createLinearGradient(P,P,P+w*.8,P+h);l.addColorStop(0,`rgba(255,240,205,${.2*light})`);l.addColorStop(.5,'rgba(255,240,205,0)');l.addColorStop(1,`rgba(50,10,45,${.24*light})`);q.fillStyle=l;q.fillRect(0,0,cw,ch)}
 if(rim){for(const[c,a,d]of[['#fff6e2',.62,1.6],[SH,.3,-1.6]]){const[l,z]=layer(cw,ch);z.drawImage(m,0,0);z.globalCompositeOperation='source-in';z.fillStyle=c;z.fillRect(0,0,cw,ch);z.globalCompositeOperation='destination-out';z.drawImage(m,d,d);q.globalAlpha=a*rim;q.drawImage(l,0,0)}q.globalAlpha=1}
 q.globalCompositeOperation='destination-in';q.drawImage(m,0,0);g.drawImage(f,x-P,y-P)}
export const shape=(path,rule)=>g=>g.fill(path,rule||'nonzero');

// ---------- sprite = canvas + quarter-size shadow. (ax,ay) = anchor
export function sprite(w,h,ax,ay,fn,o={}){const P=o.pad??40;let[c,g]=layer(Math.ceil(w+P*2),Math.ceil(h+P*2));g.translate(P,P);fn(g);
 if(o.blur){const[b,q]=layer(c.width,c.height);q.filter=`blur(${o.blur}px)`;q.drawImage(c,0,0);c=b}
 const k=.25,M=28,[s,q]=layer(Math.ceil(c.width*k)+M*2,Math.ceil(c.height*k)+M*2);if(o.shadow!==0){const[t,z]=layer(s.width,s.height);z.drawImage(c,M,M,c.width*k,c.height*k);z.globalCompositeOperation='source-in';z.fillStyle=SH;z.fillRect(0,0,s.width,s.height);q.globalAlpha=.5;q.filter='blur(8px)';q.drawImage(t,2,2);q.globalAlpha=.5;q.filter='blur(2.2px)';q.drawImage(t,0,0)}
 return{c,s:o.shadow===0?null:s,ax:ax+P,ay:ay+P,k,M,w:c.width,h:c.height}}
// lift = distance from what is behind (moves and softens the shadow); fold = radians tipped back from upright about the base line
export function put(g,sp,x,y,{rot=0,sc=1,sx=1,lift=1,fold=0,alpha=1}={}){g.save();g.translate(x,y);g.rotate(rot);g.scale(sc*sx,sc);g.globalAlpha=alpha;const co=Math.cos(fold);
 if(sp.s&&co>.04){g.save();g.globalAlpha=alpha*clamp(1.05-lift*.12,.35,1)*clamp(co*1.4);const ox=9*lift,oy=11*lift;g.scale(1,co);g.drawImage(sp.s,-sp.ax-sp.M/sp.k+ox,-sp.ay-sp.M/sp.k+oy,sp.s.width/sp.k,sp.s.height/sp.k);g.restore()}
 if(Math.abs(fold)<.004)g.drawImage(sp.c,-sp.ax,-sp.ay);
 else if(co>.015){const[l,q]=layer(sp.w+260,sp.h+300),D=1500,cx=l.width/2,by=sp.ay+240,n=Math.ceil(sp.h/5),si=Math.sin(fold);const pr=v=>{const hh=sp.ay-v,s=D/(D+hh*si);return[by-hh*co*s,s]};
  for(let i=n-1;i>=0;i--){const v0=i*5,v1=Math.min(sp.h,v0+5),[y0,s0]=pr(v0),[y1]=pr(v1);if(y1>y0)q.drawImage(sp.c,0,v0,sp.w,v1-v0,cx-sp.w/2*s0,y0,sp.w*s0,y1-y0+.7)}
  q.globalCompositeOperation='source-atop';q.fillStyle=fold>0?`rgba(36,9,31,${.62*Math.abs(si)})`:`rgba(255,240,210,${.3*Math.abs(si)})`;q.fillRect(0,0,l.width,l.height);g.drawImage(l,-sp.ax+sp.w/2-cx,-by)}
 g.restore()}

// ---------- lettering cut from card with a knife: glyph traced, simplified to small facets
export const FONT='PaperSerif';
const[mc,mg]=layer(8,8);
export function glyph(ch,size,tol=size*.0055){const P=20,k=size>150?1:2,w=Math.ceil(size*1.5*k)+P*2,h=Math.ceil(size*1.5*k)+P*2,[c,g]=layer(w,h);setFont(g,FONT,size*k);g.fillText(ch,P+size*.15*k,P+size*1.08*k);const d=g.getImageData(0,0,w,h).data,a=new Float32Array(w*h);for(let i=0;i<a.length;i++)a[i]=d[i*4+3];
 const ls=trace(a,w,h,127).map(l=>facet(l,tol*k)).filter(l=>l.length>2);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const o=ls.map(l=>l.map(([x,y])=>{x=(x+.5-P)/k-size*.15;y=(y+.5-P)/k-size*1.08;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);return[x,y]}));return{ls:o,x0,x1,y0,y1}}
export function letters(text,size,o={}){const{col=C.terra,back=C.white,gap=.012,thick=size*.045,bw=size*.058,seed:sd=5,tilt=.045,maxW=940,weight=.02}=o;setFont(mg,FONT,size);let full=mg.measureText(text).width+gap*size*text.length;if(full>maxW)return letters(text,size*maxW/full,o);const r=rng(sd),out=[];
 [...text].forEach((ch,i)=>{if(ch===' ')return;const adv=mg.measureText(text.slice(0,i+1)).width-mg.measureText(ch).width+gap*size*i,G=glyph(ch,size),w=G.x1-G.x0,h=G.y1-G.y0,pp=toPath(G.ls,1,-G.x0+bw,-G.y0+bw),c=Array.isArray(col)?col[i%col.length]:col,W2=w+bw*2,H2=h+bw*2;
  const face=sprite(W2,H2,W2/2,H2-bw,g=>card(g,0,0,W2,H2,q=>{q.lineJoin='bevel';q.lineWidth=size*weight;q.stroke(pp);q.fill(pp,'evenodd')},c,{thick:3,sh:.55,rim:1.1}),{shadow:0}),sp=sprite(W2,H2,W2/2,H2-bw,g=>{card(g,0,0,W2,H2,q=>{q.lineJoin='bevel';q.lineWidth=bw*2;q.stroke(pp);q.fill(pp)},back,{thick,sh:0,side:back===C.plum||back===C.night?mix(back,"#120812",.5):mix(back,C.sand,.55)});});
  out.push({ch,sp,face,x:adv+(G.x0+G.x1)/2-full/2,y:G.y1,top:G.y0-bw,h:H2,rot:(r()-.5)*2*tilt,dy:(r()-.5)*size*.03,i})});
 return{ls:out,w:full,size}}
export const textW=(s,size)=>{setFont(mg,FONT,size);return mg.measureText(s).width};
// a word on a torn strip
export function strip(text,size,o={}){const{col=C.white,ink=C.ink,sd=3,px=size*.3}=o,tw=textW(text,size),w=tw+px*2,h=size*1.42,r=rng(sd),J=size*.09;
 const pts=(k)=>{const p=[],q=rng(sd+9),sk=(r()-.5)*size*.05;p.push([k,k*.6+sk],[w*.5,k*.6],[w-k,k*.6-sk]);const n=9;for(let i=1;i<n;i++)p.push([w-k-J/2+(q()-.5)*J*2,h*i/n]);p.push([w-k,h-k*.6],[w*.45,h-k*.6-sk],[k,h-k*.6]);for(let i=n-1;i>0;i--)p.push([k+J/2+(q()-.5)*J*2,h*i/n]);return toPath([p])};
 return{w,h,sp:sprite(w,h,w/2,h/2,g=>{const a=pts(0),b=pts(size*.075);card(g,0,0,w,h,shape(a),mix(col,'#ffffff',.55),{thick:4,sh:0,side:mix(col,C.plum,.3)});card(g,0,0,w,h,shape(b),col,{thick:0,sh:0,rim:.35,light:.5});g.save();g.fillStyle=ink;setFont(g,FONT,size);g.fillText(text,px,h/2+size*.335);g.restore()},{pad:16})}}
// measured ink box of a string at size 1: width, height above and below the base line
export const inkBox=s=>{setFont(mg,FONT,200);const m=mg.measureText(s);return{w:m.width/200,a:m.actualBoundingBoxAscent/200,d:Math.max(0,m.actualBoundingBoxDescent/200)}};
