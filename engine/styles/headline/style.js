// HEADLINE: magazine-cover type built into the speaker's real room. One giant word per phrase, one coral accent, a restless camera.
import{W,H,clamp,lerp,prog,ease,rng,layer,once,setFont}from'../../core/core.js';
import{makeRoom}from'./room.js';
export const fonts={Tall:'anton-400.ttf',Wide:'archivo-800.ttf'};
export const layouts={
 cover:{use:'the key word of a phrase, huge and condensed behind the head',big:[1,1],small:6,maxLen:9},
 spines:{use:'one or two words set vertically like magazine spines beside the speaker; good for a pair or a longer word',big:[1,2],small:6,maxLen:13},
 crop:{use:'emphasis: tight on the face, coral word across the chest; takes any word length',big:[1,1],small:6,maxLen:16},
 stack:{use:'insistence: the word repeated down the wall in outlines with one solid row; takes any word length',big:[1,1],small:6,maxLen:16},
 rise:{use:'one or two wide words climbing up from behind the shoulders; good for reveals',big:[1,2],small:6,maxLen:12},
 orbit:{use:'the word circles the speaker on a ring; good for a name or a repeated idea; takes any word length',big:[1,1],small:6,maxLen:16},
 corridor:{use:'words on two walls running away behind the head; two words read left then right',big:[1,2],small:6,maxLen:9},
 split:{use:'a short word cut in two by the head; pick a word that still reads when split, best with 4 to 6 letters',big:[1,1],small:6,maxLen:6},
 bleed:{use:'the loudest moment: wall turns coral, type fills the frame, speaker small; short words only',big:[1,2],small:6,maxLen:6},
 quiet:{use:'no big word: the whole phrase as large text above the speaker',big:[0,0],small:7}};
export const transitions=['whip','punch','type','leak','focus','tilt'];
// wall light: scenes cycle through these, or set options.wall
const WALL={clay:[[0,'#c08a68'],[.25,'#85583f'],[.58,'#3a241a'],[1,'#0d0807']],sea:[[0,'#5fa3a0'],[.25,'#2f6b6e'],[.58,'#123336'],[1,'#050d0e']],ochre:[[0,'#e2ad4e'],[.25,'#a8742a'],[.58,'#4a2f12'],[1,'#0f0905']],plum:[[0,'#a56c8c'],[.25,'#6b3c5c'],[.58,'#2f1a2b'],[1,'#0c060b']]},WALLS=['clay','sea','ochre','plum'];
const PAPER='#fff1e0',CORAL='#ff4d2e',INK='#120806',CAP={Tall:.8,Wide:.7};
const clean=w=>w.replace(/[.,;:]+$/,'').toUpperCase(),io=p=>p*p*(3-2*p),pop=(p,k=1.35)=>ease.back(clamp(p),k);

export async function create({words,subject,clip,plan}){
 const SC=plan.scenes,R=makeRoom({subject,clip,plan}),cache=once(),[mc,mg]=layer(8,8);
 const mk=n=>Array.from({length:n},()=>layer()),[[A,ga],[B,gb],[T,tg],[M,sg]]=mk(4),[q1,qg]=layer(270,480),[q2,qg2]=layer(270,480),[sil,silg]=layer(270,480),[rim,rg]=layer(360,640),[rim2,rg2]=layer(360,640);
 for(const f of Object.keys(CAP)){setFont(mg,f,1000);CAP[f]=mg.measureText('H').actualBoundingBoxAscent/1000}
 // ---------- type ----------
 const fit=(str,font,w,h,tr=font==='Wide'?-.045:-.005)=>cache(['f',str,font,w,h].join(),()=>{setFont(mg,font,1000,tr);const m=mg.measureText(str),l=-m.actualBoundingBoxLeft,iw=m.actualBoundingBoxRight-l,k=Math.min(w/iw,h/(CAP[font]*1000));const L=[...str].map((ch,i)=>({ch,x:(mg.measureText(str.slice(0,i+1)).width-mg.measureText(ch).width-l)*k,w:mg.measureText(ch).width*k}));return{str,font,size:1000*k,w:iw*k,h:CAP[font]*1000*k,L}});
 // f = fitted word, (x,y) = left / baseline, each(i) -> per-letter motion
 const put=(g,f,x,y,{col=PAPER,line=0,each,alpha=1,deep=1}={})=>{setFont(g,f.font,f.size);g.lineJoin='round';const n=f.L.length;
  const pass=(dx,dy,c)=>{f.L.forEach((q,i)=>{const e=each?each(i,n):null;if(e&&e.a===0)return;g.save();g.globalAlpha*=alpha*(e?.a??1);g.translate(x+q.x+q.w/2+(e?.x||0)+dx,y+(e?.y||0)+dy);if(e?.r)g.rotate(e.r);if(e?.s!=null){g.translate(0,-f.h/2);g.scale(e.s,e.s);g.translate(0,f.h/2)}g.textAlign='center';if(line){g.strokeStyle=c;g.lineWidth=line;g.strokeText(q.ch,0,0)}else{g.fillStyle=c;g.fillText(q.ch,0,0)}g.restore()})};
  if(!line&&deep&&edge>0){g.save();g.globalAlpha*=edge;const d=clamp(f.h*.018,2,9),s=-R.info.side,k=col===CORAL?'#8e1f10':'#9c7f6c';pass(d*s,d*.8,k);pass(d*s*.5,d*.4,k);g.restore()}pass(0,0,col)};
 let edge=1; // letter thickness fades in once a letter has stopped (sides cannot be summed in the shutter)
 // motion blur: average the type over a short shutter while it is moving
 const moving=(g,t,ats,dur,fn)=>{const hot=ats.some(a=>t>=a-.02&&t<a+dur),n=hot?14:1;edge=hot?0:clamp(Math.min(...ats.map(a=>t<a?9:(t-a-dur)/.14)));g.save();if(n>1)g.globalCompositeOperation='lighter';for(let i=0;i<n;i++){g.save();g.globalAlpha=1/n;fn(t-i*.0015);g.restore()}g.restore();edge=1};
 const grain=cache('grain',()=>{const[c,g]=layer(512,512),r=rng(7),d=g.createImageData(512,512);for(let i=0;i<d.data.length;i+=4){const v=128+(r()+r()-1)*110;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);return c});
 const wear=cache('wear',()=>{const[c,g]=layer(512,512),r=rng(21);for(const[n,a]of[[6,.5],[14,.35],[40,.25]]){const[s,h]=layer(n,n),d=h.createImageData(n,n);for(let i=0;i<d.data.length;i+=4){d.data[i+3]=r()*255*a}h.putImageData(d,0,0);g.imageSmoothingQuality='high';g.drawImage(s,0,0,512,512)}return c});
 // warm practical light on the back wall, mottled like plaster
 const glow=(k)=>cache('glow'+k,()=>{const[c,g]=layer(540,960),flood=k==='flood',q=g.createRadialGradient(270+R.info.side*70,330,10,270+R.info.side*30,400,flood?760:520);
  (flood?[[0,'#ff6a48'],[.4,'#f2482a'],[.75,'#b52a14'],[1,'#5e130a']]:WALL[k]||WALL.clay).forEach(([p,c])=>q.addColorStop(p,c));g.fillStyle=q;g.fillRect(0,0,540,960);g.globalAlpha=flood?.3:.5;g.drawImage(wear,0,0,540,960);g.globalAlpha=1;g.globalCompositeOperation='destination-in';const v=g.createLinearGradient(0,500,0,flood?900:820);v.addColorStop(0,'#000');v.addColorStop(1,'#0000');g.fillStyle=v;g.fillRect(0,0,540,960);return c});
 const vig=cache('vig',()=>{const[c,g]=layer(270,480),q=g.createRadialGradient(135,215,110,135,235,300);q.addColorStop(0,'#0000');q.addColorStop(1,'rgba(8,3,2,.62)');g.fillStyle=q;g.fillRect(0,0,270,480);return c});
 // ---------- camera ----------
 // the head wanders during a clip, so each scene is framed on where it really is (measured on four moments of that scene)
 let head={cx:subject.headCx,top:subject.headTop,w:subject.headW};
 const locate=async(s,speakerAt)=>{if(s.head)return;const k=128/subject.w,h=Math.round(subject.h*k),[c,q]=layer(128,h),R0=subject.headTop*k,hw=subject.headW*k;let L=1e9,Q=0,top=0,m=0;
  for(let i=0;i<4;i++){const b=await speakerAt(lerp(s.t0,Math.min(s.out,clip.duration-.05),(i+.5)/4));q.clearRect(0,0,128,h);q.drawImage(b,0,0,128,h);const d=q.getImageData(0,0,128,h).data,on=(x,y)=>x>=0&&x<128&&d[(y*128+x)*4+3]>110,l=[],r=[];
   for(let y=Math.round(R0+hw*.35);y<R0+hw*.95;y++){let x=Math.round(subject.headCx*k),o=0;while(!on(x,y)&&o<hw*.6){o++;x=Math.round(subject.headCx*k)+(o%2?1:-1)*(o>>1)}if(!on(x,y))continue;let a=x,z=x;while(on(a-1,y))a--;while(on(z+1,y))z++;if(z-a<hw*1.5){l.push(a);r.push(z)}}
   if(l.length<3)continue;l.sort((a,b)=>a-b);r.sort((a,b)=>a-b);const a=l[l.length>>1],z=r[r.length>>1],mid=Math.round((a+z)/2);let y=0;while(y<h&&!on(mid,y))y++;L=Math.min(L,a);Q=Math.max(Q,z+1);top+=y/k;m++}
  s.head=m?{cx:clamp((L+Q)/2/k,subject.headCx-subject.headW*.6,subject.headCx+subject.headW*.6),top:clamp(top/m,subject.headTop-subject.headW*.3,subject.headTop+subject.headW*.4),w:clamp((Q-L)/k,subject.headW*.9,subject.headW*1.35)}:head};
 const place=(hs,hx,ty)=>{const need=(H+50-ty)/(clip.height-clip.offset[1]-head.top),S=Math.max(hs/subject.headW,Math.min(need,hs*1.45/subject.headW));return{S,X:hx-head.cx*S,Y:ty-head.top*S,hx,ty,hw:head.w*S,chin:ty+(subject.shoulderY-subject.headTop)*S}};
 const cam=(s,t,F)=>{const len=Math.max(.8,s.out-s.t0),p=clamp((t-s.t0)/len),m=s.n%3;let z=m===1?1.075-.065*io(p):1.01+.07*ease.out3(p),x=(m===2?-1:1)*lerp(-14,14,p),y=0;
  for(const w of s.bigWords){const d=t-w.at-.05;if(d>-.05)z+=.05*(d<0?1+d/.05:Math.exp(-d*7)*Math.cos(d*9))}
  x+=Math.sin(t*1.3+s.n)*4+Math.sin(t*2.9)*1.6;y+=Math.cos(t*1.05+s.n*2)*4+Math.sin(t*3.4+1)*1.3;if(!s.n)z+=.16*(1-ease.out5(prog(t,0,.55)));return{z,x,y,cx:F.hx,cy:F.ty+F.hw*.75}};
 const plane=(g,c,d)=>{const z=1+(c.z-1)*d;g.translate(c.cx+c.x*d,c.cy+c.y*d);g.scale(z,z);g.translate(-c.cx,-c.cy)};
 // ---------- layouts: frame() places the speaker, back()/front() paint type on the T layer ----------
 const M1=36,FW=W-2*M1;
 const curve=(str,h,col,line)=>cache(['strip',str,h,col,line].join(),()=>{const f=fit(str,'Tall',1e5,h),[c,g]=layer(Math.ceil(f.w)+24,Math.ceil(h*1.12)+24);put(g,f,12,h+16+h*.04,{col,line,deep:!line});return{c,f}});
 const D={
  cover:{F(s){const f=fit(clean(s.bigWords[0].w),'Tall',FW,590),ty=clamp(170+f.h-Math.min(90,f.h*.24),500,720);return{...place(320,540,ty),f}},
   back(g,s,t,F){const a=s.bigWords[0].at,f=F.f,y=F.ty+Math.min(90,f.h*.24);moving(g,t,[a],.3,t=>put(g,f,(W-f.w)/2,y,{each:i=>{const p=prog(t,a+i*.018,.34);return{a:p>0?1:0,y:(1-pop(p,1.2))*f.h*.75}}}))}},
  spines:{F(s){const two=s.bigWords.length>1,F=place(two?285:320,two?540:712,two?700:600);F.w=s.bigWords.map(w=>fit(clean(w.w),'Tall',two?1050:1100,two?(W-F.hw)/2-20:430));return F},
   back(g,s,t,F){const two=F.w.length>1;s.bigWords.forEach((w,k)=>{const f=F.w[k];moving(g,t,[w.at],.34,t=>{const p=pop(prog(t,w.at,.4),1);if(prog(t,w.at,.4)<=0)return;g.save();if(k===0){g.translate(two?34+f.h:44+f.h,(two?1200:1250)+(1-p)*900);g.rotate(-Math.PI/2)}else{g.translate(W-34-f.h,140-(1-p)*900);g.rotate(Math.PI/2)}put(g,f,0,0,{col:k===F.w.length-1?CORAL:PAPER});g.restore()})})}},
  crop:{F(s){return{...place(600,560,150),f:fit(clean(s.bigWords[0].w),'Tall',W-120,360)}},
   front(g,s,t,F){const a=s.bigWords[0].at,f=F.f,y=1300+f.h*.5;moving(g,t,[a],.24,t=>{const p=prog(t,a,.3);if(p<=0)return;const z=1+.7*(1-pop(p,1.1));g.save();g.translate(W/2,y-f.h/2);g.scale(z,z);g.rotate(-.02);put(g,f,-f.w/2,f.h/2,{col:CORAL,alpha:clamp(p*5)});g.restore()})}},
  stack:{F(s){const f=fit(clean(s.bigWords[0].w),'Tall',FW,270);return{...place(330,540,560),f}},
   back(g,s,t,F){const a=s.bigWords[0].at,f=F.f,gap=f.h*1.13+8,top=150,n=Math.min(9,Math.ceil((1250-top)/gap)),hit=clamp(Math.floor((F.ty+f.h*.2-top)/gap)-1,0,n-1);
    moving(g,t,[a],.3,t=>{for(let j=0;j<n;j++){const d=Math.abs(j-hit),p=ease.out5(prog(t,a+d*.045,.42));if(prog(t,a+d*.045,.42)<=0)continue;const y=top+f.h+hit*gap+(j-hit)*gap*p,sl=(j%2?1:-1)*(10+16*(t-a))*(d?1:0);if(d){const st=f.w+f.h*.22,k=Math.ceil((W/2+f.w/2)/st);for(let c=-k;c<=k;c++)put(g,f,(W-f.w)/2+sl+c*st,y,{line:3.5,alpha:(c?.5:.95)-.08*d})}else put(g,f,(W-f.w)/2,y,{col:CORAL,each:()=>({s:1+.18*(1-pop(prog(t,a,.3)))})})}})}},
  rise:{F(s){const n=s.bigWords.length,w=s.bigWords.map(w=>fit(clean(w.w),'Wide',W-120,n>1?270:400)),tot=w.reduce((a,f)=>a+f.h,0)+(n-1)*36,ty=clamp(200+tot-w.at(-1).h*.1,470,700);return{...place(330,540,ty),w}},
   back(g,s,t,F){let y=F.ty+F.w.at(-1).h*.1;for(let k=F.w.length-1;k>=0;k--){const f=F.w[k],a=s.bigWords[k].at,yy=y,from=F.chin+f.h*1.3-yy;y-=f.h+36;moving(g,t,[a],.45,t=>put(g,f,(W-f.w)/2,yy,{col:k===F.w.length-1?CORAL:PAPER,each:(i,n)=>{const p=prog(t,a+Math.abs(i-(n-1)/2)*.028,.42);return{a:p>0?1:0,y:from*(1-pop(p,1.15)),r:(1-ease.out3(p))*(i-(n-1)/2)*.05}}}))}}},
  orbit:{F(s){const F=place(385,540,430),str=clean(s.bigWords[0].w);F.R=430;let h=210;const f=fit(str,'Tall',1e5,h);h*=Math.min(1,F.R*1.75/f.w);F.h=h;F.a=curve(str,h,CORAL,0);F.b=curve(str,h,PAPER,0);F.gap=h*.5;const c=2*Math.PI*F.R;F.n=Math.max(2,Math.floor(c/(F.a.c.width+F.gap)));F.step=c/F.n;return F},
   ring(g,s,t,F,front){const a=s.bigWords[0].at,p=prog(t,a,.7);if(p<=0)return;const spin=(1-ease.out5(p))*3.2+.1-.13*(t-a),{R:r}=F,cy=Math.min(1240,F.chin+230),st=.0105,up=(1-pop(prog(t,a,.4),1))*160;g.save();g.translate(540,cy+up);g.rotate(-.05);g.globalAlpha=clamp(p*8);
    for(let k=0;k<F.n;k++){const o=k?F.b:F.a,half=o.c.width/2/r;for(let q=-half;q<half;q+=st){let th=q+k*2*Math.PI/F.n+spin;const c=Math.cos(th);if((c>0)!==front)continue;const e=1500/(1500-c*r),x=Math.sin(th)*r*e,x2=Math.sin(th+st)*r*(1500/(1500-Math.cos(th+st)*r)),hh=o.c.height*e,u=(q+half)*r;g.globalAlpha=clamp(p*8)*(front?1:.6)*clamp(Math.abs(c)*7);const l=Math.min(x,x2),w=Math.abs(x2-x);if(w>.05&&u<o.c.width-1)g.drawImage(o.c,u,0,Math.min(st*r,o.c.width-u),o.c.height,l,(c*175-120)*e-hh/2,w+.7,hh)}}g.restore()},
   back(g,s,t,F){this.ring(g,s,t,F,false)},front(g,s,t,F){this.ring(g,s,t,F,true)}},
  corridor:{F(s){const F=place(310,540,650);F.w=s.bigWords.map(w=>clean(w.w));return F},
   back(g,s,t,F){const hy=F.ty+F.hw*.5,xe=F.hw*.5+58;[0,1].forEach(k=>{const two=F.w.length>1,w=s.bigWords[two?k:0],a=w.at+(two?0:k*.07),p0=prog(t,a,.45);if(p0<=0)return;const p=ease.out5(p0),o=curve(F.w[two?k:0],420,k===(two?1:0)?CORAL:PAPER,two||!k?0:5),Hn=1000,n0=1/540,n1=1/xe,slide=(1-p)*.9;
     for(let d=xe;d<560;d+=3){const u0=(1/d-n0)/(n1-n0),u1=(1/(d+3)-n0)/(n1-n0),f=x=>k?1-x:x;let a0=f(u0)+(k?slide:-slide),a1=f(u1)+(k?slide:-slide);const l=Math.min(a0,a1),w=Math.abs(a1-a0);if(l<0||l+w>1)continue;const h=Hn*(d+1.5)/540*1.13;g.globalAlpha=clamp((d-xe)/12);g.drawImage(o.c,l*o.c.width,0,w*o.c.width+.5,o.c.height,k?540+d:540-d-3,hy-h/2,3.6,h)}});g.globalAlpha=1}},
  split:{F(s){const F=place(290,540,720),str=clean(s.bigWords[0].w),n=Math.ceil(str.length/2),w=(W-F.hw)/2-54;F.a=fit(str.slice(0,n),'Tall',w,640);F.b=fit(str.slice(n)||str,'Tall',w,620);const h=Math.min(F.a.h,F.b.h);F.a=fit(F.a.str,'Tall',1e5,h);F.b=fit(F.b.str,'Tall',1e5,h);return F},
   back(g,s,t,F){const a=s.bigWords[0].at,y=F.ty+F.hw*.62+F.a.h/2,gx=F.hw*.5+6;moving(g,t,[a],.3,t=>{const p=prog(t,a,.4),k=pop(p,1.1);if(p<=0)return;put(g,F.a,540-gx-F.a.w-(1-k)*-260,y,{});put(g,F.b,540+gx+(1-k)*-260,y,{col:CORAL})})}},
  bleed:{F(s){const n=s.bigWords.length,w=s.bigWords.map(w=>fit(clean(w.w),'Tall',W-46,n>1?500:900)),tot=w.reduce((a,f)=>a+f.h,0)+(n-1)*34,ty=clamp(120+tot-w.at(-1).h*.1,760,1000);return{...place(235,540,ty),w,flood:1}},
   back(g,s,t,F){let y=F.ty+F.w.at(-1).h*.1;for(let k=F.w.length-1;k>=0;k--){const f=F.w[k],a=s.bigWords[k].at,yy=y;y-=f.h+34;moving(g,t,[a],.28,t=>{const p=prog(t,a,.32);if(p<=0)return;const z=1.9-.9*pop(p,1.05);g.save();g.translate(W/2,yy-f.h/2);g.scale(z,z);put(g,f,-f.w/2,f.h/2,{alpha:clamp(p*6)});g.restore()})}}},
  quiet:{F(s){const b=block(s.words,'Wide',W-128,118,4,-.035);return{...place(330,540,clamp(190+b.h,520,740)),text:b}}}};
 // ---------- captions ----------
 const block=(ws,font,w,size,maxL,tr)=>{for(;;size-=3){setFont(mg,font,size,tr);const sp=size*.24,lines=[[]];let x=0,ok=true;for(const q of ws){const a=mg.measureText(q.w).width;if(a>w)ok=false;if(x&&x+a>w){lines.push([]);x=0}lines.at(-1).push({q,x,a});x+=a+sp}
   if((ok&&lines.length<=maxL)||size<34){if(lines.length>1&&lines.at(-1).length===1&&lines.at(-2).length>2){const m=lines.at(-2).pop();lines.at(-1).unshift({q:m.q,x:0,a:m.a});lines.at(-1)[1].x=m.a+sp}const lh=size*1.1;return{size,tr,lines:lines.map(l=>({l,w:l.at(-1).x+l.at(-1).a})),lh,h:lines.length*lh}}}};
 // small words; a big word is repeated in the sentence only when small words follow it, so meaning (and any "not") stays intact
 const capWords=s=>{const i=s.words.findIndex(w=>!w.big);let j=-1;s.words.forEach((w,k)=>{if(!w.big)j=k});return i<0?[]:s.words.filter((w,k)=>!w.big||(k>i&&k<j)||(k<i&&/^(not|no|never|cannot|can't|don't|won't|isn't|aren't)\b/i.test(w.w)))};
 const text=(g,b,x,y,t,{live}={})=>{setFont(g,'Wide',b.size,b.tr);g.textBaseline='alphabetic';b.lines.forEach((L,j)=>{const x0=x==null?(W-L.w)/2:x,by=y+j*b.lh;for(const{q,x:xx}of L.l){const p=prog(t,q.at,.2);if(p<=0)continue;const e=ease.out5(p);g.save();g.beginPath();g.rect(0,by-b.size*.98,W,b.size*1.26);g.clip();g.globalAlpha=clamp(p*3);g.shadowColor='rgba(12,4,2,.75)';g.shadowBlur=18;g.shadowOffsetY=3;g.fillStyle=q.big||(live&&t<Math.max(q.e,q.at+.24))?CORAL:PAPER;if(q.big)g.fillStyle='#ff7a5c';g.fillText(q.w,x0+xx,by+(1-e)*b.size*.9);g.restore()}})};
 // ---------- compose one scene ----------
 const scene=(g,s,t,cut)=>{const d=D[s.layout],F=cache('F'+s.n,()=>{head=s.head;return d.F(s)}),c=cam(s,t,F),side=R.info.side;g.save();g.globalAlpha=1;g.fillStyle=INK;g.fillRect(0,0,W,H);
  g.save();plane(g,c,.55);R.draw(g,F);g.restore();
  // wall light
  const on=F.flood?ease.out3(prog(t,s.bigWords[0].at-.05,.18)):0,k=lerp(1,.3,clamp(R.info.luma*2.4))*(1+.05*Math.sin(t*1.7)+.03*Math.sin(t*4.1));g.save();g.globalCompositeOperation='screen';plane(g,c,.4);const gy=Math.min(-60,(F.ty+F.hw*.5)-700)+Math.sin(t*.6)*14,gx=Math.sin(t*.45)*30;g.globalAlpha=clamp(k)*(1-on);g.drawImage(glow(s.options.wall||WALLS[s.n%4]),-160+gx,gy-60,W+320,H+140);if(on){g.globalCompositeOperation='source-over';g.globalAlpha=on*.97;g.drawImage(glow('flood'),-160,-60,W+320,H+260)}g.restore();
  // speaker silhouette, small, for shadows
  const spk=(q,z=1,ex=0,ey=0)=>{q.save();q.scale(z,z);plane(q,c,1);q.drawImage(cut,F.X+ex,F.Y+ey,subject.w*F.S,subject.h*F.S);q.restore()};
  silg.globalCompositeOperation='source-over';silg.clearRect(0,0,270,480);spk(silg,.25);silg.globalCompositeOperation='source-in';silg.fillStyle='#0c0302';silg.fillRect(0,0,270,480);
  g.filter='none';qg2.clearRect(0,0,270,480);qg2.filter='blur(11px)';qg2.drawImage(sil,0,0);qg2.filter='none';g.globalAlpha=.5;g.drawImage(q2,-side*70,34,W,H);g.globalAlpha=1;
  const type=(fn,front)=>{tg.save();tg.globalCompositeOperation='source-over';tg.clearRect(0,0,W,H);plane(tg,c,front?1.25:.62);fn.call(d,tg,s,t,F);tg.restore();
   // room light falls across the letters, plus worn-paint texture and the speaker's contact shadow
   tg.save();tg.globalCompositeOperation='source-atop';const q=tg.createRadialGradient(540+side*330,F.ty-120,60,540+side*120,F.ty+100,1150);q.addColorStop(0,'rgba(255,246,232,.18)');q.addColorStop(.3,'rgba(80,24,12,0)');q.addColorStop(1,`rgba(52,16,8,${front?.1:.36})`);tg.fillStyle=q;tg.fillRect(0,0,W,H);tg.globalAlpha=.13;tg.drawImage(wear,0,0,W,H);
   if(!front){tg.globalAlpha=.8;qg2.clearRect(0,0,270,480);qg2.filter='blur(5px)';qg2.drawImage(sil,0,0);qg2.filter='none';tg.drawImage(q2,-side*22,16,W,H)}tg.restore();
   qg.save();qg.globalCompositeOperation='source-over';qg.clearRect(0,0,270,480);qg.filter=`blur(${front?5:4}px)`;qg.drawImage(T,0,0,270,480);qg.filter='none';qg.globalCompositeOperation='source-in';qg.fillStyle='#070201';qg.fillRect(0,0,270,480);qg.restore();
   g.globalAlpha=front?.62:.75;g.drawImage(q1,-side*(front?14:26),front?20:26,W,H);g.globalAlpha=1;
   if(!front)g.filter='blur(.7px)';g.drawImage(T,0,0);g.filter='none'};
  if(d.back)type(d.back,0);
  spk(g);
  // rim light from the lit wall, only on the edge of hair and shoulders
  rg.globalCompositeOperation='source-over';rg.clearRect(0,0,360,640);spk(rg,1/3);rg.globalCompositeOperation='source-in';rg.fillStyle=F.flood?'#ff6b48':'#ff8a5e';rg.fillRect(0,0,360,640);rg2.clearRect(0,0,360,640);rg2.filter='blur(4px)';rg2.drawImage(rim,0,5);rg2.filter='none';rg.globalCompositeOperation='destination-out';rg.drawImage(rim2,0,0);rg.drawImage(rim2,0,0);
  const fade=rg.createLinearGradient(0,F.chin/3,0,F.chin/3+150);fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');rg.fillStyle=fade;rg.fillRect(0,0,360,640);g.globalCompositeOperation='screen';g.globalAlpha=F.flood?.75:.5;g.drawImage(rim,0,0,W,H);g.globalAlpha=1;g.globalCompositeOperation='source-over';
  // lower falloff keeps captions readable and buries the bottom of the plate
  const sc=g.createLinearGradient(0,1120,0,H);sc.addColorStop(0,'rgba(14,5,3,0)');sc.addColorStop(.36,'rgba(14,5,3,.6)');sc.addColorStop(.72,'rgba(12,4,3,.74)');sc.addColorStop(1,'rgba(8,3,2,.66)');g.fillStyle=sc;g.fillRect(0,1120,W,H-1120);
  if(d.front)type(d.front,1);
  g.drawImage(vig,0,0,W,H);
  if(F.text)text(g,F.text,64,F.ty-F.text.h-10+F.text.size*.8,t,{live:1});
  else{const cw=cache('cw'+s.n,()=>capWords(s));if(cw.length){const b=cache('cb'+s.n,()=>block(cw,'Wide',W-140,82,2,-.03));text(g,b,null,1690-(b.lines.length-1)*b.lh,t)}}
  g.restore()};
 // ---------- transitions: paint(p) mixes A (old) and B (new) ----------
 const acc=(g,n,f)=>{g.save();for(let i=0;i<n;i++){g.globalAlpha=1/(i+1);f(i/(n-1||1))}g.restore()};
 const soft=(g,src,px,z=1)=>{if(px<1.5&&z===1)return g.drawImage(src,0,0);const w=W*z,h=H*z;if(px<1.5)return g.drawImage(src,(W-w)/2,(H-h)/2,w,h);qg.save();qg.globalCompositeOperation='copy';qg.filter=`blur(${px/4}px)`;qg.drawImage(src,-px/2,-px/2,270+px,480+px);qg.restore();const m=clamp(px/7);sg.save();sg.globalCompositeOperation='source-over';if(m<1)sg.drawImage(src,(W-w)/2,(H-h)/2,w,h);sg.globalAlpha=m;sg.drawImage(q1,(W-w)/2,(H-h)/2,w,h);sg.restore();g.drawImage(M,0,0)};
 const[S1,sq1]=layer(),[S2,sq2]=layer();const pan=(g,p,ver,dir)=>{const L=ver?H:W,e=x=>{x=clamp(x);return x<.5?16*x**5:1-(-2*x+2)**5/2},pos=e(p),v=e(p+.06)-e(p-.06);const n=v>.01?20:1,step=v*.75*L/n,k=Math.max(1,Math.ceil(step*1.15));let a=A,b=B;if(k>1){const w=ver?W:Math.ceil(W/k),h=ver?Math.ceil(H/k):H;for(const[c,q,src]of[[S1,sq1,A],[S2,sq2,B]]){q.save();q.globalCompositeOperation='copy';let cw=W,ch=H,im=src;while(cw>w||ch>h){const nw=Math.max(w,Math.ceil(cw/2)),nh=Math.max(h,Math.ceil(ch/2));q.drawImage(im,0,0,cw,ch,0,0,nw,nh);im=c;cw=nw;ch=nh}q.restore()}a=[S1,w,h];b=[S2,w,h]}
  acc(g,n,u=>{const o=(pos+(u-.5)*v*.75)*L*dir,dr=(s,k)=>{const x=ver?0:k,y=ver?k:0;s.length?g.drawImage(s[0],0,0,s[1],s[2],x,y,W,H):g.drawImage(s,x,y)};dr(a,-o);dr(b,L*dir-o)})};
 const X={
  whip:(g,p,s)=>pan(g,p,0,s.n%2?1:-1),tilt:(g,p,s)=>pan(g,p,1,s.n%2?1:-1),
  punch(g,p,s){const cut=.42,a=p<cut,q=a?ease.in3(p/cut):1-ease.out5((p-cut)/(1-cut)),src=a?A:B,F=cache('F'+(a?SC[s.n-1]:s).n,()=>0),cx=F.hx||540,cy=(F.ty||700)+(F.hw||300)*.7,base=a?1+.5*q:1+.42*q;acc(g,q>.02?10:1,u=>{const z=base+u*.16*q;g.drawImage(src,cx-cx*z,cy-cy*z,W*z,H*z)});const f=a?0:Math.exp(-(p-cut)*16);g.globalCompositeOperation='screen';g.globalAlpha=f*.55;g.fillStyle='#ffb394';g.fillRect(0,0,W,H)},
  type(g,p,s){const w=s.words[0],str=clean(w.w),K=cache('k'+str,()=>{ // fattest point of the word: the zoom goes through it
     const f=fit(str,'Tall',900,1e4),[c,h]=layer(320,260),z=300/900;h.scale(z,z);put(h,f,30,f.h+30,{col:'#fff',deep:0});const d=h.getImageData(0,0,320,260).data,I=(x,y)=>x>=0&&y>=0&&x<320&&y<260&&d[(y*320+x)*4+3]>127;let b=[0,0,0];for(let y=0;y<260;y+=2)for(let x=0;x<320;x+=2){if(!I(x,y))continue;let r=b[2];for(;;r+=.5){let ok=true;for(let a=0;a<24&&ok;a++)ok=I(Math.round(x+Math.cos(a*.2618)*r),Math.round(y+Math.sin(a*.2618)*r));if(!ok)break;if(r>60)break}if(r>b[2])b=[x,y,r]}return{f,x:b[0]/z-30,y:b[1]/z-30-f.h,r:Math.max(4,(b[2]-1.5)/z)}});
    const e=p<.3?0:((p-.3)/.7)**1.5,z0=1.08-.5*(1-ease.out5(clamp(p/.26)))*-1,zEnd=1260/K.r,z=z0*(zEnd/z0)**clamp(e*1.12),m=clamp(e*3),px=lerp(K.f.w/2,K.x,m),py=lerp(-K.f.h/2,K.y,m);
    g.drawImage(A,0,0);g.globalAlpha=.72*clamp(p*4);g.fillStyle=INK;g.fillRect(0,0,W,H);g.globalAlpha=1;sg.save();sg.globalCompositeOperation='source-over';sg.clearRect(0,0,W,H);sg.globalAlpha=clamp(p*9);sg.translate(540,860);sg.scale(z,z);sg.translate(-px,-py);sg.fillStyle=CORAL;if(z*K.f.size>5200){sg.setTransform(1,0,0,1,0,0);const cv=clamp(K.r*z/1130);if(cv>=1)sg.fillRect(0,0,W,H);else{sg.translate(540,860);sg.scale(z,z);sg.translate(-px,-py);put(sg,K.f,0,0,{col:CORAL,deep:0})}}else put(sg,K.f,0,0,{col:CORAL,deep:0});sg.restore();
    sg.save();sg.globalCompositeOperation='source-atop';sg.globalAlpha=io(clamp((p-.42)/.4));const bz=1+.12*(1-ease.out3(p));sg.drawImage(B,(W-W*bz)/2,(H-H*bz)/2,W*bz,H*bz);sg.restore();g.drawImage(M,0,0)},
  leak(g,p,s){const d=s.n%2?1:-1,m=io(clamp((p-.25)/.5)),z=1.03;g.drawImage(A,0,0);g.globalAlpha=m;g.drawImage(B,0,0);g.globalAlpha=1;g.globalCompositeOperation='screen';const h=Math.sin(Math.PI*p);for(const[o,r,c,k]of[[0,900,'255,96,52',1],[.16,620,'255,176,92',.95],[-.2,760,'255,52,60',.7]]){const x=540+d*(p+o-.5)*-1900,y=700+o*1500,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${c},${h*k})`);q.addColorStop(.45,`rgba(${c},${h*k*.5})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(0,0,W,H)}},
  focus(g,p){const m=io(clamp((p-.3)/.4)),b=52*Math.sin(Math.PI*clamp(p))**1.3;soft(g,A,b,1+.1*p);g.globalAlpha=m;soft(g,B,b,1+.08*(1-ease.out3(p)))}};
 const finish=(g,t)=>{const r=rng(Math.floor(t*25)*31+5),x=-Math.floor(r()*512),y=-Math.floor(r()*512);g.setTransform(1,0,0,1,0,0);g.globalAlpha=.11;g.globalCompositeOperation='overlay';g.filter='none';for(let i=x;i<W;i+=512)for(let j=y;j<H;j+=512)g.drawImage(grain,i,j);g.globalAlpha=1;g.globalCompositeOperation='source-over'};
 return{async draw(g,t,speaker,speakerAt,room){await R.init(speakerAt,room);const r=await room(t);R.frame(r);r.close();
  let n=0;while(n+1<SC.length&&t>=SC[n+1].t0)n++;const s=SC[n];await locate(s,speakerAt);if(n&&t<s.in)await locate(SC[n-1],speakerAt);const cut=await speakerAt(t);
  if(n&&t<s.in){scene(ga,SC[n-1],t,cut);scene(gb,s,t,cut);g.save();g.fillStyle=INK;g.fillRect(0,0,W,H);X[s.trans](g,clamp((t-s.t0)/s.dur),s);g.restore()}
  else if(!n&&t<.4){scene(ga,s,t,cut);soft(g,A,13*(1-ease.out3(prog(t,0,.4))))}else scene(g,s,t,cut);
  finish(g,t)}}}
