// grid: a page built on a square module in the tradition of the International Typographic Style.
import{W,H,clamp,lerp,layer,ease}from'../../core/core.js';
import{U,gx,gy,TAU,C,snap,glide,steps,loadType,fit,big,cap,fitCap,parts,stack,span,turned,place,person,screenPrint,lines,over,disc,ring,lip,gridLines,grain,bigText,face}from'./kit.js';
export const fonts={};
export const layouts={
  axis:{use:'whole page turned 30 degrees, one word on the diagonal; for a statement or a long word',big:[1,1],small:6,maxLen:16},
  arcs:{use:'stepped arcs turn round the head, word on a rising disc; for a name, a result, a high point',big:[1,1],small:6,maxLen:12},
  board:{use:'no big word: the whole phrase set large above turning tiles; for linking phrases and questions',big:[0,0],small:7},
  monument:{use:'one very large number or short word; for figures and short key words',big:[1,1],small:5,maxLen:6},
  spine:{use:'word runs up the full height of the page edge; for a long or heavy word',big:[1,1],small:6,maxLen:16},
  slices:{use:'word cut in bands that lock into line; for turns, doubt, a contrast',big:[1,1],small:6,maxLen:10},
  duo:{use:'two big words on two opposed diagonals; for a pair or a contradiction',big:[2,2],small:5,maxLen:12},
  close:{use:'very large line-screen portrait with a stepped text block; for a personal or intense line',big:[0,1],small:7,maxLen:12},
  overprint:{use:'transparent discs overlap, text above; for calm or explaining lines, with or without a big word',big:[0,1],small:7,maxLen:13},
  stairs:{use:'word repeated in growing rows behind the speaker; for emphasis, growth, repetition',big:[1,1],small:6,maxLen:11}};
export const transitions=['cells','turn','bars','iris','shift','stairway'];
// bg ground, tx text on ground, a/b/c geometry, pl front plane, pt text on plane, pb big word on plane. Several schemes per layout, never the same ground twice running.
const{o,k,m,g:gr,p:pa,i:ik}=C,S={
  axis:[{bg:gr,tx:ik,hi:k,a:k,b:o,pl:k,pt:pa},{bg:k,tx:pa,hi:m,a:m,b:o,pl:m,pt:ik}],
  arcs:[{bg:k,tx:pa,a:m,b:o,c:pa,pl:m,pt:ik,pb:ik},{bg:m,tx:ik,a:k,b:pa,c:o,pl:k,pt:pa,pb:pa}],
  board:[{bg:pa,tx:ik,a:k,b:m,c:gr,d:o},{bg:ik,tx:pa,a:k,b:gr,c:m,d:o}],
  monument:[{bg:m,tx:ik,hi:k,a:pa,b:o,pl:ik,pt:pa},{bg:k,tx:pa,hi:pa,a:m,b:o,pl:o,pt:ik}],
  spine:[{bg:gr,tx:ik,a:o,b:pa,c:m,pl:k,pt:pa,q:m,qt:ik},{bg:pa,tx:ik,a:k,b:m,c:gr,pl:o,pt:ik,q:k,qt:pa}],
  slices:[{bg:k,tx:pa,hi:m,a:o,pl:pa,pt:ik,c:'#1632b0'},{bg:gr,tx:ik,hi:ik,a:k,pl:m,pt:ik,c:'#bfb8aa'}],
  duo:[{bg:pa,tx:ik,pl:k,pt:pa,q:m,qt:ik,a:o},{bg:m,tx:ik,pl:ik,pt:pa,q:k,qt:pa,a:o}],
  close:[{bg:m,ink:k,a:o,pl:k,pt:pa,pb:m},{bg:pa,ink:ik,a:m,pl:ik,pt:pa,pb:o}],
  overprint:[{bg:pa,tx:ik,hi:ik,a:o,b:m,c:gr},{bg:gr,tx:ik,hi:ik,a:m,b:pa,c:o}],
  stairs:[{bg:m,tx:ik,rep:'#7fcfab',pl:k,pt:pa,pb:pa,a:o},{bg:gr,tx:ik,rep:'#b3ab9b',pl:o,pt:ik,pb:ik,a:k}]};

export async function create({subject,plan}){await loadType();
  const M=subject.headCx/subject.w>=.5?1:-1,X=(x,w=0)=>M>0?x:W-x-w; // the speaker stands on the side his cutout allows and looks into the page
  const used={};let prev='';for(const s of plan.scenes){const l=S[s.layout],n=used[s.layout]||0;let c=l[n%l.length];if(c.bg===prev)c=l[(n+1)%l.length];used[s.layout]=n+1;prev=c.bg;s.c=c}
  const L={
  axis({g,s,t,im,c,e,push}){const A=-Math.PI/6*M,px=540,py=770,b=s.bigWords[0],q=parts(s);gridLines(g,e.l(0,.7),c.tx,.16);
    turned(g,px,py,A,()=>{let y=26;[18,36,72,144,288].forEach((h,n)=>{const p=steps(e.l(.04+n*.06,.5),6);g.fillStyle=n%2?c.b:c.a;const w=2300*p;g.fillRect(n%2?1150-w:-1150,y,w,h);y+=h+20})});
    const B=place(subject,{cx:X(760),top:770,hw:330*push});
    const word=()=>turned(g,px,py,A,()=>{let h=300,f,r;for(;;h-=12){r=span(px,py,A,-h,0);f=fit(bigText(b),r[1]-r[0],h);if(f.h>=h-14||h<90)break}
      const x=M>0?r[0]:r[1]-f.w,y=-f.h;big(g,f,x+(1-snap(e.w(b.at,.4)))*-U*2,y,t,b.at,c.hi,'rise');
      if(q.pre.length){const H1=230,z=span(px,py,A,y-34-H1,y-34),w=Math.min(620,z[1]-z[0]);cap(g,q.pre,t,z[0],y-34-H1,w,H1,c.tx,{foot:1,max:100})}});
    word();person(g,im,B,{echo:c.tx===pa?pa:ik,dx:M*46,dy:-26,ang:A*57.3,side:M});
    const by=q.post.length?1625:1560,h=q.post.length?280:96;turned(g,px,by,A,()=>{const p=steps(e.l(.1,.5),6);lip(g,-1200,-h/2,2400);g.fillStyle=c.pl;g.fillRect(M>0?1200-2400*p:-1200,-h/2,2400*p,h);g.fillStyle=c.b;g.fillRect(M>0?-1200:1200-2400*p,h/2+22,2400*p,44);
      if(q.post.length){const z=span(px,by,A,-h/2+34,h/2-34);cap(g,q.post,t,z[0],-h/2+36,z[1]-z[0],h-72,c.pt,{max:112})}})},
  arcs({g,s,t,im,c,e,push,lt}){const cx=540,cy=810,q=parts(s),d=[[330,24],[392,48],[486,96],[640,160]];gridLines(g,e.l(0,.7),c.tx,.16);disc(g,cx,cy,300*snap(e.l(0,.4)),c.b);
    d.forEach(([r,w],n)=>{const p=steps(e.l(.05+n*.06,.75),4),len=[1.5,1.25,1,.75][n]*Math.PI*p,a0=(-.47+n*.02+lt*.012*(n%2?1:-1))*Math.PI,col=[c.c,c.a,c.b,c.a][n];g.save();if(M<0){g.translate(W,0);g.scale(-1,1)}ring(g,cx,cy,r+w/2,w,a0,a0+len,col);g.restore()});
    cap(g,q.pre,t,X(60,490),130,490,330,c.tx,{max:112});
    person(g,im,place(subject,{cx,top:570,hw:400*push}),{side:M});
    const r=1180,y=1262+(1-snap(e.l(.05,.5)))*760;g.save();g.globalAlpha=.055;for(let i=1;i<8;i++)disc(g,cx,y+r,r+i*7,'#0b0b18');g.restore();disc(g,cx,y+r,r,c.pl);ring(g,cx,y+r,r-26,10,Math.PI,TAU,c.b);
    stack(g,s,t,60,1395,960,305,c.pt,c.pb,{pre:[]})},
  board({g,s,t,im,c,e,push}){const z=360;for(let j=0;j<3;j++)for(let i=0;i<3;i++){const n=(i*2+j*4+s.n)%7,x=i*z,y=840+j*z,p=snap(e.l(.03*(i+j*2),.36)),turn=Math.floor(Math.max(0,t-s.t0-.75-n*.13)/1.1),tp=snap((Math.max(0,t-s.t0-.75-n*.13)%1.1)/.36),R=(turn+(t-s.t0>.75+n*.13?tp:0)+n)*Math.PI/2;
      const f1=[c.a,c.b,c.c,c.d,c.b,c.a,c.c][n],f2=[c.b,c.a,c.d,c.b,c.c,c.c,c.a][n];g.save();g.beginPath();g.rect(x,y+z*(1-Math.min(1,p)),z,z);g.clip();g.fillStyle=f1;g.fillRect(x,y,z,z+1);g.translate(x+z/2,y+z/2);g.rotate(R);g.fillStyle=f2;g.beginPath();
      if(n%3===0){g.moveTo(-z/2,-z/2);g.arc(-z/2,-z/2,z,0,Math.PI/2)}else if(n%3===1){g.arc(0,-z/2,z/2,0,Math.PI);g.arc(0,z/2,z/2,Math.PI,TAU)}else for(let q=0;q<4;q++)g.rect(-z/2,-z/2+q*z/4,z,z/8*(q+1)*.5);g.fill();g.restore()}
    gridLines(g,e.l(0,.7),c.tx,.15);cap(g,s.words,t,60,150,960,650,c.tx,{max:190,weight:850});person(g,im,place(subject,{cx:540,top:880,hw:350*push}),{echo:c.bg===pa?ik:pa,dx:-M*40,dy:-22,ang:90,side:M})},
  monument({g,s,t,im,c,e,push}){const b=s.bigWords[0],q=parts(s),py=q.pre.length?fitCap(q.pre,960,200,104).h+130+40:170,f=fit(bigText(b),960,Math.min(620,860-py)),narrow=f.w<560;gridLines(g,e.l(0,.7),c.tx,.16);
    over(g,()=>disc(g,X(700),950,400*snap(e.l(0,.45)),c.b),'source-over');cap(g,q.pre,t,60,130,960,200,c.tx,{max:104});
    const x=narrow?X(60,f.w):60,n=6;for(let i=n;i>0;i--){const p=snap(e.w(b.at+.1+i*.03,.3));if(p<=0)continue;g.save();g.globalAlpha=.16+.1*(n-i);g.translate(0,p*i*24);face(g,f.size);g.strokeStyle=c.hi;g.lineWidth=3;g.strokeText(f.txt,x+f.l,py+f.a);g.restore()}
    big(g,f,x,py,t,b.at,c.hi);person(g,im,place(subject,{cx:X(narrow?740:680),top:narrow?620:py+f.h*.93,hw:(narrow?390:350)*push}),{echo:c.a,dx:M*44,dy:-20,ang:M*45,side:M});
    const r=(q.post.length?760:400)*snap(e.l(.08,.5));g.save();g.globalAlpha=.055;for(let i=1;i<8;i++)disc(g,X(0),H,r+i*7,'#0b0b18');g.restore();disc(g,X(0),H,r,c.pl);for(const[w,d]of[[12,34],[24,72]])ring(g,X(0),H,r+d,w,Math.PI,TAU,c.a);
    const w=520;cap(g,q.post,t,X(60,w),1390,w,310,c.pt,{foot:1,max:150})},
  spine({g,s,t,im,c,e,push}){const b=s.bigWords[0],q=parts(s),cw=380,x0=X(0,cw),rx=X(cw,W-cw)+(M>0?40:60),rw=W-cw-100;gridLines(g,e.l(0,.7),c.tx,.16);
    [1,2,3,4,5,6].forEach(n=>{const p=steps(e.l(.04*n,.5),n),h=n*165;g.fillStyle=n===4?c.a:n%2?c.b:c.c;const w=(W-cw)/6+1;g.fillRect(X(cw+(n-1)*(w-1),w),1400-(h+240)*p,w,(h+240)*p+520)});
    person(g,im,place(subject,{cx:X(720),top:560,hw:360*push}),{side:M});cap(g,q.pre,t,rx,140,rw,370,c.tx,{max:124});
    const l=g.createLinearGradient(X(cw),0,X(cw+60),0);l.addColorStop(0,'rgba(8,8,20,.36)');l.addColorStop(1,'rgba(8,8,20,0)');g.fillStyle=l;g.fillRect(X(cw,60),0,60,H);
    const p=steps(e.l(0,.5),6);g.fillStyle=c.pl;g.fillRect(x0,H-H*p,cw,H*p);
    const f=fit(bigText(b),1580,cw-110);turned(g,x0+cw/2+(M>0?14:-14),1710,-Math.PI/2,()=>{for(let i=1,x=f.w+70;x<1900&&f.w<800;i++,x+=f.w+70){const p=snap(e.w(b.at+.16+i*.07,.35));if(p<=0)continue;g.save();g.beginPath();g.rect(x-20,-f.h,(f.w+60)*p,f.h*2);g.clip();g.globalAlpha=.6;g.strokeStyle=c.pt;g.lineWidth=3;face(g,f.size);g.strokeText(f.txt,x+f.l,-f.h/2+f.a);g.restore()}big(g,f,(1-snap(e.w(b.at,.28)))*-U*3,-f.h/2,t,b.at,c.pt)});
    if(q.post.length){const y=1400+(1-snap(e.l(.12,.45)))*540;lip(g,X(cw,W-cw),y,W-cw);g.fillStyle=c.q;g.fillRect(X(cw,W-cw),y,W-cw,H-y);cap(g,q.post,t,rx,y+44,rw,256,c.qt,{max:116})}},
  slices({g,s,t,im,c,e,push}){const b=s.bigWords[0],q=parts(s),n=6;for(let i=0;i<12;i++){const p=steps(e.l(.02*i,.5),4);if(i%2){g.fillStyle=c.c;g.fillRect(i%4===1?0:W-W*p,gy(i),W*p,U)}}
    const top=q.pre.length?fitCap(q.pre,960,200,104).h+175:160,f=fit(bigText(b),960,Math.min(470,800-top)),B=place(subject,{cx:540,top:top+f.h*.9,hw:380*push});cap(g,q.pre,t,60,130,960,200,c.tx,{max:104});
    g.save();for(let i=0;i<n;i++){const p=(t-b.at-i*.018)/.3;if(p<=0)continue;const y=top+i*f.h/n,d=(i%2?1:-1)*(1-snap(p))*U*(3-(i%3)),rest=[0,0,18,18,0,0][i]*snap((t-b.at-.38)/.16);g.save();g.beginPath();g.rect(0,y-(i?0:6),W,f.h/n+(i<n-1?.6:6));g.clip();face(g,f.size);g.fillStyle=c.hi;g.globalAlpha=clamp(p*4);g.fillText(f.txt,60+f.l+d+rest,top+f.a);g.restore()}g.restore();
    // out-of-register copy in bands, then the figure
    const[c1,g1]=tmp;g1.setTransform(1,0,0,1,0,0);g1.clearRect(0,0,W,H);person(g1,im,B,{echo:c.a,dx:0,dy:0,ang:0,shadow:0,side:M});g1.globalCompositeOperation='source-in';g1.fillStyle=lines(c.a,16,.6,0);g1.fillRect(0,0,W,H);g1.globalCompositeOperation='source-over';
    for(let y=Math.floor(B.top/80)*80,i=0;y<H;y+=80,i++){const d=[70,-50,110,-90,40,-120][i%6]*snap(e.l(.06+i*.02,.4));g.drawImage(c1,0,y,W,80,d*M,y,W,80)}
    person(g,im,B,{side:M});const full=q.post.length,rows=full?[[1340,1080,0],[1520,920,1]]:[[1560,760,0],[1660,440,1]];
    rows.forEach(([y,w,d],i)=>{const p=steps(e.l(.1+i*.07,.45),6),h=full?180:80;lip(g,d?W-w*p:0,y,w*p,i?0.1:40);g.fillStyle=i&&!full?c.a:c.pl;g.fillRect(d?W-w*p:0,y,w*p,h+(full?1:0))});if(full){g.fillStyle=c.a;g.fillRect(0,1520,160*steps(e.l(.14,.4),2)+1,181);cap(g,q.post,t,220,1376,800,290,c.pt,{max:128})}},
  duo({g,s,t,im,c,e,push}){const[b1,b2]=s.bigWords,q=parts(s),A=-14*Math.PI/180*M,y1=590,y2=1290;gridLines(g,e.l(0,.7),c.tx,.16);over(g,()=>disc(g,X(720),900,360*snap(e.l(.05,.45)),c.a));
    person(g,im,place(subject,{cx:X(720),top:600,hw:350*push}),{echo:c.tx,dx:M*44,dy:-18,ang:A*57.3,side:M});cap(g,q.mid,t,X(60,350),860,350,320,c.tx,{max:96});
    turned(g,540,y1,A,()=>{const p=glide(e.l(0,.42)),off=(1-p)*-900;lip(g,-1000,0,0);g.fillStyle=c.q;g.fillRect(-1000,-1400+off,2000,1400);g.fillStyle=c.a;g.fillRect(M>0?-1000:1000-2000*steps(e.l(.15,.5),6),14,2000*steps(e.l(.15,.5),6),20);
      const h0=q.pre.length?230:320,r=span(540,y1,A,-h0-30,-40),f=fit(bigText(b1),r[1]-r[0],h0);big(g,f,r[0],-40-f.h,t,b1.at,c.qt);
      if(q.pre.length){const h=fitCap(q.pre,560,170,92).h,z=span(540,y1,A,-60-f.h-h,-60-f.h);cap(g,q.pre,t,Math.max(r[0],z[0]),-60-f.h-h,560,h,c.qt,{max:92})}});
    turned(g,540,y2,-A,()=>{const p=glide(e.l(.05,.42)),off=(1-p)*1100;lip(g,-1000,off,2000,54);g.fillStyle=c.pl;g.fillRect(-1000,off,2000,1500);const h0=q.post.length?180:290,r=span(540,y2,-A,40,40+h0),f=fit(bigText(b2),r[1]-r[0],h0);big(g,f,r[0],44,t,b2.at,c.pt);
      if(q.post.length){const h=fitCap(q.post,620,110,88).h,z=span(540,y2,-A,62+f.h,62+f.h+h,{bot:1740});cap(g,q.post,t,Math.max(r[0],z[0]),62+f.h,620,h,c.pt,{max:88})}})},
  close({g,s,t,im,c,e,push,lt}){const B=place(subject,{cx:X(590),top:190,hw:600*push,floor:1300});over(g,()=>{disc(g,X(700),600,(400+lt*6)*snap(e.l(0,.5)),c.a);const p=steps(e.l(.1,.6),5);for(let i=0;i<5;i++){g.fillStyle=c.a;g.fillRect(X(0,60+i*40),200+i*110,(60+i*40)*p,55)}},'source-over');
    screenPrint(g,im,B,c.ink,{pitch:15,ang:-28*M});const base=1240;g.fillStyle=c.pl;for(let i=0;i<6;i++){const p=snap(e.l(.03*i,.42)),h=(i<3?0:(i-2))*54,x=X(i*180,181),y=base-h+(1-p)*760;lip(g,x,y,181,36);g.fillStyle=c.pl;g.fillRect(x,y,181,H-y+60)}
    stack(g,s,t,60,1290,960,415,c.pt,c.pb)},
  overprint({g,s,t,im,c,e,push,lt}){const q=parts(s),b=s.bigWords[0];gridLines(g,e.l(0,.7),c.tx,.14);
    over(g,()=>{disc(g,X(790)+M*lt*5,1010,370*snap(e.l(0,.45)),c.a);disc(g,X(330)-M*lt*5,600,480*snap(e.l(.07,.45)),c.b);disc(g,X(300),1500,320*snap(e.l(.14,.45)),c.c)});
    person(g,im,place(subject,{cx:X(770),top:790,hw:340*push}),{side:M});
    over(g,()=>{disc(g,X(250)+M*lt*7,1650,270*snap(e.l(.18,.45)),c.a);disc(g,X(900),1810,240*snap(e.l(.24,.45)),c.b)});
    if(!b)cap(g,s.words,t,60,150,960,590,c.tx,{max:176,weight:850});else{const P=q.pre.length?fitCap(q.pre,960,210,108).h+36:0,f=fit(bigText(b),960,Math.min(400,610-P));cap(g,q.pre,t,60,140,960,210,c.tx,{max:108});big(g,f,60,140+P,t,b.at,c.hi);cap(g,q.post,t,X(60,390),Math.max(780,190+P+f.h),390,400,c.tx,{max:100})}},
  stairs({g,s,t,im,c,e,push,lt}){const b=s.bigWords[0],q=parts(s),tx=bigText(b);let y=q.pre.length?470:150;const hs=q.pre.length?[52,84,136,220,356]:[52,84,136,220,356,300];
    hs.forEach((h,i)=>{const p=snap(e.w(b.at+i*.035,.34));if(t>b.at){const f=fit(tx,5000,h),st=f.w+h*.35,off=(i%2?-1:1)*((1-p)*U*2+lt*8)-(i*U)%st;g.save();g.globalAlpha=clamp(p*2);face(g,f.size);g.fillStyle=c.rep;for(let x=60+off-st*2;x<W;x+=st)if(x+f.w>0)g.fillText(tx,x+f.l,y+f.a);g.restore()}y+=h+28});
    disc(g,X(660),840,280*snap(e.l(.05,.45)),c.a);person(g,im,place(subject,{cx:X(660),top:600,hw:360*push}),{side:M});cap(g,q.pre,t,60,135,960,290,c.tx,{max:120});
    const base=1290;for(let i=0;i<6;i++){const h=(5-i)*48,p=snap(e.l(.035*i,.42)),x=X(i*180,181),yy=base-h+(1-p)*760;lip(g,x,yy,181,40);g.fillStyle=c.pl;g.fillRect(x,yy,181,H-yy+60)}
    stack(g,s,t,60,1335,960,365,c.pt,c.pb,{pre:[]})}};
  const tmp=layer(),A=layer(),B=layer();
  const scene=(g,s,t,im)=>{g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.fillStyle=s.c.bg;g.fillRect(0,0,W,H);const t0=s.dur?s.t0+s.dur*.15:-.2,lt=Math.max(0,t-s.t0);
    L[s.layout]({g,s,t,im,c:s.c,lt,push:1+Math.min(.05,lt*.014),e:{l:(a,d)=>clamp((t-t0-a)/d),w:(a,d)=>clamp((t-a)/d)}});g.globalAlpha=1;g.globalCompositeOperation='source-over';grain(g)};
  // a = page going out, b = page coming in, p = 0..1, c/d = their colours
  const T={
  cells(g,a,b,p,c,d){const cw=180,ch=192;g.drawImage(a,0,0);for(let j=0;j<10;j++)for(let i=0;i<6;i++){const q=clamp((p*1.75-((M>0?i:5-i)+j*.8)/13.2*.95)/.8);if(q<=0)continue;const x=i*cw,y=j*ch,f=Math.cos(ease.inOut(q)*Math.PI),w=cw*Math.abs(f);g.fillStyle=(i+j)%3?d.pl||d.a:d.a;g.fillRect(x,y,cw,ch);if(w>1){g.drawImage(f>0?a:b,x,y,cw,ch,x+(cw-w)/2,y,w,ch);g.fillStyle=`rgba(8,8,20,${.4*(1-Math.abs(f))})`;g.fillRect(x+(cw-w)/2,y,w,ch)}}},
  turn(g,a,b,p,c,d){g.fillStyle=d.pl||d.a;g.fillRect(0,0,W,H);const n=4;for(let i=0;i<n;i++){const q=ease.inOut(clamp(p-.012*(n-1-i)*Math.sin(p*Math.PI)*2)),r=q*Math.PI/2*M,px=M>0?0:W;g.save();g.globalAlpha=1/(i+1);g.fillStyle=d.bg;for(const[im,ro]of[[b,r-Math.PI/2*M],[a,r]]){g.save();g.translate(px,H);g.rotate(ro);g.drawImage(im,-px,-H);g.restore()}g.restore()}},
  bars(g,a,b,p,c,d){g.drawImage(a,0,0);const th=-Math.PI/4*M,h=310;const run=(q0,draw)=>{g.save();g.beginPath();const co=Math.cos(th),si=Math.sin(th);for(let i=0;i<8;i++){const q=ease.inOut(clamp((q0*1.35-(i%4)*.09)/1))*2400,x0=i%2?1200-q:-1200,y0=(i-4)*h,P=(x,y)=>[540+x*co-y*si,960+x*si+y*co];if(q<=0)continue;const v=[P(x0,y0),P(x0+q,y0),P(x0+q,y0+h+1),P(x0,y0+h+1)];g.moveTo(...v[0]);v.slice(1).forEach(z=>g.lineTo(...z));g.closePath()}draw();g.restore()};
    run(p*1.3,()=>{g.fillStyle=d.a;g.fill()});run((p-.24)/.76,()=>{g.clip();g.drawImage(b,0,0)})},
  iris(g,a,b,p,c,d){g.drawImage(a,0,0);const x=X(gx(4)),y=gy(5),R=1500;[[0,d.a],[.1,d.pl||d.b],[.2,null]].forEach(([l,col])=>{const r=R*ease.inOut(clamp((p-l)/.8))**1.15;if(r<1)return;if(col)disc(g,x,y,r,col);else{g.save();g.beginPath();g.arc(x,y,r,0,TAU);g.clip();const z=1.16-.16*ease.out3(p);g.translate(x,y);g.scale(z,z);g.translate(-x,-y);g.drawImage(b,0,0);g.restore()}})},
  shift(g,a,b,p,c,d){const n=12,h=H/n;for(let i=0;i<n;i++){const q=snapEnd(clamp((p*1.4-(i%4)*.1-(i>5?.05:0))/1.05)),dir=i%2?1:-1,x=q*(W+U)*dir;g.fillStyle=i%3?d.a:d.pl||d.b;g.fillRect(0,i*h,W,h+1);g.drawImage(a,0,i*h,W,h,x,i*h,W,h+1);g.drawImage(b,0,i*h,W,h,x-(W+U)*dir,i*h,W,h+1)}},
  stairway(g,a,b,p,c,d){g.drawImage(a,0,0);const n=6,w=W/n;for(let i=0;i<n;i++){const k=M>0?i:n-1-i,q=z=>H-H*ease.inOut(clamp(z*1.5-k*.09));const y1=q(p*1.18),y2=q((p-.13)/.87);g.fillStyle=k%2?d.a:d.pl||d.b;g.fillRect(i*w,y1,w+1,H-y1);if(y2<H)g.drawImage(b,i*w,y2,w,H-y2,i*w,y2,w+(i<n-1?1:0),H-y2)}}};
  const snapEnd=p=>p>=1?1:ease.inOut(p);
  return{draw(g,t,im){const N=plan.scenes;let n=0;while(n<N.length-1&&t>=N[n+1].t0)n++;const s=N[n];
    if(n&&t<s.in){const p=clamp((t-s.t0)/s.dur);scene(A[1],N[n-1],t,im);scene(B[1],s,t,im);T[s.trans](g,A[0],B[0],p,N[n-1].c,s.c)}else scene(g,s,t,im)}}}
