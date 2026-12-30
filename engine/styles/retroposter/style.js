// RETROPOSTER: every phrase is a different mid-century printed poster. Works from the resolved scene plan; nothing here knows the clip.
import{W,H,clamp,lerp,ease,rng,layer}from'../../core/core.js';
import{C,TAU,line,print,paper,folds,speaker,poly,curve,disc,star,fill,rays,flat,ribbon,strip,drawStrip,shade,stip,inkify,fit}from'./kit.js';
export const fonts={Anton:'anton-400.ttf',Archivo:'archivo-800.ttf',Fraunces:'fraunces-700.ttf',DM:'dm-sans-700.ttf'};
export const layouts={
 cinema:{use:'opener or a name: film-strip edges, light beams, arched big word, ribbon for the words after it',big:[1,2],small:4,maxLen:15},
 travel:{use:'a number or a bright claim: sun, mountains, very tall big word; words after it ride in on a hill',big:[1,2],small:4,maxLen:12},
 notice:{use:'a warning, a "not", a hard fact: diagonal split, giant block word, long caption panel below',big:[1,2],small:7,maxLen:12},
 bill:{use:'plain running speech with no single key word: fight-bill stack of up to four lines',big:[0,1],small:8,maxLen:15},
 jazz:{use:'a number or short word with swing: cut-paper shapes, outlined serif word across the chest',big:[1,2],small:4,maxLen:15},
 matchbox:{use:'a phrase that ends in its key word: arch window, words set round it, word on a plate. options.top: "star" (default), "crown", "none"',big:[1,1],small:5,maxLen:12},
 carnival:{use:'a high point: turning rays, laurel, arched big word',big:[1,2],small:5,maxLen:12},
 atomic:{use:'a longer thought in steps: each phrase is a pasted slip',big:[0,2],small:7,maxLen:15},
 theatre:{use:'the closing statement or a dramatic turn: curtain, words on the proscenium and on a stage board',big:[1,1],small:6,maxLen:9},
 road:{use:'time, distance, what comes next: night road and slanted big word. options.poles:false removes the telegraph poles',big:[1,2],small:4,maxLen:15},
 fair:{use:'a warm or happy line: rosette, two pasted strips, big word on bunting (one letter per pennant)',big:[0,1],small:8,maxLen:9}
};
// Any last scene ends with a pull-back to a wall of all posters; options.wall:false on that scene turns it off.
export const transitions=['slap','peel','roller','pull','rays','drop','tear','panels','dots','pan','prism'];
const face=(col,o={})=>({k:'face',col,...o}),shd=(col,dx,dy,gap=0,o={})=>({k:'shade',col,dx,dy,gap,dt:.07,...o}),cut=(col,d,w,o={})=>({k:'inline',col,d,w,dt:.12,wear:.3,...o}),half=(col,dt=.12)=>({k:'half',col,dt});
const all=(g,c)=>{g.fillStyle=c;g.fillRect(0,0,W,H)};
const border=(g,col,m,w)=>{g.strokeStyle=col;g.lineWidth=w;g.strokeRect(m+w/2,m+w/2,W-2*m-w,H-2*m-w)};
const arch=r=>h=>({up:r*h,f:u=>({s:1+r*.94*(1-u*u)})});
const box=(x,y,w,h,r=0)=>{const p=new Path2D;r?p.roundRect(x,y,w,h,r):p.rect(x,y,w,h);return p};
const dia=(x,y,r)=>poly([[x,y-r],[x+r,y],[x,y+r],[x-r,y]]);
const chars=l=>l.reduce((n,w)=>n+w.w.length+1,0);
// contiguous split of l into k groups; cost(groups) decides
const split=(l,k,cost)=>{let b,bc=1e9;(function go(a,left,acc){if(left===1){const q=[...acc,l.slice(a)],c=cost(q);if(c<bc)bc=c,b=q;return}for(let e=a+1;e<=l.length-left+1;e++)go(e,left-1,[...acc,l.slice(a,e)])})(0,k,[]);return b};
const even=gs=>{const m=gs.reduce((s,x)=>s+chars(x),0)/gs.length;return gs.reduce((s,x)=>s+(chars(x)-m)**2,0)};
// a printed panel pasted over its ornament, wiped on by the brush
const wipe=(g,d,x,y,w,h,f,dir=1)=>{if(d<0)return;const p=ease.out5(clamp(d/.24)),l=w*p,e=dir>0?x+l:x+w-l;g.save();g.beginPath();g.rect(dir>0?x:e,y,l,h);g.clip();f();g.restore();if(p<.995){const q=g.createLinearGradient(e,0,e+dir*26,0);q.addColorStop(0,'rgba(8,12,25,.5)');q.addColorStop(1,'rgba(8,12,25,0)');g.fillStyle=q;g.fillRect(dir>0?e:e-26,y,26,h)}};
const rise=(g,d,f,by=620)=>{if(d<0)return;const p=ease.out5(clamp(d/.32));g.save();g.translate(0,(1-p)*by);f();g.restore()};

// f(g,S). S: pre / b1 / rest(= mid+b2+post) word lists, all; fit(key,list,box), put(g,fit), at(list), face(top,o) + sp(g,p), o(key,make) cache, t, life.
const LAY={
cinema(g,S){const{pre,b1,rest}=S;
 const lead=S.fit('lead',pre,{font:'Fraunces',y:150,h:146,w:pre.length>2?860:760,cap:78,lines:2,min:.86,max:1,plates:[face(C.mustard)]}),big=S.fit('big',b1,{font:'Anton',y:306,h:386,up:.287,w:900,max:2.1,valign:'t',warp:arch(.287),plates:[shd(C.brick,18,22),face(C.white),half(C.mustard)]});
 g.drawImage(S.o('bg',()=>flat(g=>{all(g,C.navy);shade(g,null,C.deep,0,0,0,900,.75,0);shade(g,null,C.teal,0,1500,0,620,.85,0,4)})),0,0);
 g.save();g.translate(540,2050);for(const[i,b,w,c]of[[0,-.44,.2,C.teal],[1,-.13,.17,C.brick],[2,.15,.19,C.mustard],[3,.45,.17,C.teal]]){const q=b+Math.sin(S.t*.9+i*1.7)*.05+(1-ease.out5(clamp(S.t/.6)))*b*.8;g.fillStyle=c;g.globalAlpha=i%3?.95:.7;g.beginPath();g.moveTo(0,0);g.lineTo(Math.sin(q-w/2)*2300,-Math.cos(q-w/2)*2300);g.lineTo(Math.sin(q+w/2)*2300,-Math.cos(q+w/2)*2300);g.fill()}g.restore();
 g.drawImage(S.o('fg0',()=>flat(g=>{shade(g,null,C.navy,0,0,0,900,.8,0,7);g.fillStyle=C.navy;g.fillRect(0,0,64,H);g.fillRect(W-64,0,64,H);for(let y=22;y<H;y+=74)for(const x of[14,W-50])fill(g,box(x,y,36,44,7),C.cream);
  const a=lead?Math.min(540-lead.x0,lead.x1-540):40;if(!lead)fill(g,star(540,228,34),C.mustard);if(a<330&&(!lead||lead.ls.length<2)){g.fillStyle=C.mustard;const w=Math.min(300,400-a);for(const x of[540-a-30-w,540+a+30]){g.fillRect(x,214,w,7);g.fillRect(x,228,w,3)}}})),0,0);
 S.put(g,lead);S.put(g,big);S.sp(g,S.face(big.y1+12,{k:1.45,ref:704,panel:1420,dx:30}),{rim:9});
 const p=ease.out5(clamp((S.t-S.at(rest)+.06)/.26));
 if(p>0){const r=S.o('rib',()=>ribbon({y:1420,w:880,h:216,bow:26,col:C.brick,dark:C.rust,tail:62,line:C.cream}));g.save();g.beginPath();g.rect(540-560*p,0,1120*p,H);g.clip();g.globalAlpha=.4;g.drawImage(S.o('ribs',()=>flat(g=>{g.filter='blur(14px)';g.drawImage(tint(r,C.deep),0,0)})),8,20);g.globalAlpha=1;g.drawImage(r,0,0);g.restore();
  S.put(g,S.fit('rib',rest,{font:'Anton',y:1458,h:138,cap:126,w:790,track:.015,min:.74,max:1.6,plates:[shd(C.deep,6,7),face(C.white)],warp:(h,w)=>({up:30,f:u=>({s:1,dy:-26*(1-(u*w/880)**2)})})}))}
},
travel(g,S){const{pre,b1,rest}=S,u=S.life,rs=1-ease.out3(clamp(u/.9));
 const lead=S.fit('lead',pre,{font:'Archivo',y:96,h:pre.length>2?160:96,cap:92,lines:2,w:880,max:1.25,plates:[shd(C.teal,6,8),face(C.cream)]}),y=lead?lead.y1+44:122,big=S.fit('big',b1,{font:'Anton',y,h:622-y,w:892,max:2.3,valign:'t',plates:[shd(C.teal,20,24),face(C.white),half(C.mustard,.14)]}),F=S.face(big.y1+94,{k:1.2,ref:716,panel:1500,base:1520,dx:45});
 g.drawImage(S.o('sky',()=>flat(g=>{all(g,C.sea);['#7fb8a8','#9ccab4','#b9d6b9','#d6dfbd','#ecdcae'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,i*235-60,W,1400)});shade(g,null,C.teal,0,0,0,760,.8,0)})),0,0);
 g.save();g.translate(F.cx,F.top+244*F.k/1.2+rs*190);g.globalAlpha=.55;rays(g,0,0,18,S.t*.09,'#f0d488',1500,.5);g.globalAlpha=1;g.scale(F.k/1.2,F.k/1.2);g.drawImage(S.o('sun',()=>flat(g=>{const p=disc(400,400,372);fill(g,p,C.mustard);shade(g,p,C.brick,0,800,0,300,.9,0)},800,800)),-400,-400);g.restore();
 g.drawImage(S.o('cl',()=>flat(g=>{for(const[x,y,s]of[[170,760,1],[905,850,.85],[760,690,.55]]){const p=new Path2D;p.roundRect(x-150*s,y,300*s,40*s,20*s);p.roundRect(x-80*s,y-32*s,190*s,50*s,25*s);p.roundRect(x-190*s,y+26*s,240*s,32*s,16*s);fill(g,p,C.white)}})),S.t%30*14-50,0);
 S.put(g,lead);S.put(g,big);
 g.drawImage(S.o('m1',()=>flat(g=>{const m=(p,c,s)=>{const q=poly([...p,[p.at(-1)[0],H],[p[0][0],H]]);fill(g,q,c);shade(g,q,s,W,0,300,0,.75,0,p[0][1])};
  m([[-40,1010],[120,820],[200,890],[330,700],[470,930],[560,1000],[700,900],[860,730],[960,840],[1140,690]],C.teal,C.navy);
  for(const p of[[[330,700],[392,805],[350,790],[318,830],[296,785],[262,803]],[[860,730],[916,792],[880,790],[850,828],[826,788],[786,820]],[[120,820],[166,860],[132,862],[96,848]]])fill(g,poly(p),C.white);
  m([[-40,1180],[180,1010],[300,1110],[480,1040],[760,1120],[930,980],[1140,1130]],C.navy,C.deep)})),-u*7,rs*50+Math.max(0,big.y1-690));
 S.sp(g,F,{rim:9});
 g.drawImage(S.o('m2',()=>flat(g=>{const h=(p,c,s,sd)=>{const q=curve(p);fill(g,q,c);shade(g,q,s,W,p[0][1]+260,0,p[0][1]-60,.85,0,sd);return q};
  h([[-60,1370],[120,1290],[330,1420],[600,1480],[840,1370],[1140,1330]],C.sea,C.teal,2);const q=h([[-60,1480],[200,1400],[480,1500],[800,1510],[1140,1420]],C.mustard,C.brick,3);
  g.save();g.clip(q);g.strokeStyle=C.brick;g.lineWidth=9;g.lineCap='round';for(let i=0;i<8;i++){g.setLineDash(i%2?[2,24]:[]);g.globalAlpha=.8;g.stroke(curve([[-60,1560+i*48],[200,1480+i*50],[480,1580+i*46],[800,1590+i*46],[1140,1500+i*50]],0))}g.restore();
  for(const[x,y,s]of[[92,1500,1.25],[172,1470,.95],[985,1465,1.2],[905,1492,.8]]){const p=new Path2D;p.moveTo(x,y-330*s);p.bezierCurveTo(x+52*s,y-190*s,x+50*s,y-50*s,x+8*s,y);p.lineTo(x-8*s,y);p.bezierCurveTo(x-50*s,y-50*s,x-52*s,y-190*s,x,y-330*s);fill(g,p,C.navy);shade(g,p,C.teal,x-50*s,0,x+25*s,0,.9,0)}})),0,rs*90);
 rise(g,S.t-S.at(rest)+.12,()=>g.drawImage(S.o('m3',()=>flat(g=>{const q=curve([[-60,1560],[260,1490],[560,1540],[860,1486],[1140,1540]]);fill(g,q,C.brick);shade(g,q,C.rust,W,1820,0,1500,.85,0,5)})),0,0),460);
 S.put(g,S.fit('band',rest,{font:'Archivo',y:1550,h:154,cap:142,lines:2,w:880,max:1.7,plates:[shd(C.navy,9,11),face(C.white)]}));
 g.drawImage(S.o('bd',()=>flat(g=>{border(g,C.cream,0,40);border(g,C.navy,48,5)})),0,0)
},
notice(g,S){const{pre,b1,mid,b2,post,rest}=S;
 const lead=S.fit('lead',pre,{font:'Archivo',x:78,align:'l',y:pre.length>2?100:128,h:pre.length>2?156:104,cap:88,lines:2,w:920,max:1.15,plates:[face(C.navy)]}),y=lead?lead.y1+42:150,big=S.fit('big',b1,{font:'Anton',y,h:826-y,cap:570,w:930,max:2.3,valign:'t',plates:[shd(C.navy,24,28),face(C.brick,{wear:.9}),half(C.rust)]});
 g.drawImage(S.o('bg',()=>flat(g=>{all(g,C.sea);const p=poly([[0,0],[W,0],[W,560],[0,1010]]);fill(g,p,C.cream);shade(g,p,'#dcc596',0,900,300,100,.6,0);shade(g,poly([[0,1010],[W,560],[W,H],[0,H]]),C.teal,W,H,200,760,.95,0,4);fill(g,poly([[0,1010],[W,560],[W,600],[0,1050]]),C.navy);if(!lead){g.fillStyle=C.navy;g.fillRect(78,96,924,8);g.fillRect(78,112,924,3)}})),0,0);
 S.put(g,lead);S.put(g,big);S.sp(g,S.face(big.y1-Math.min(86,big.cap*.17),{k:1.42,ref:740,panel:1338,dx:30}),{rim:10,cdx:26,cdy:16});
 const h=S.o('hz',()=>flat(g=>{g.fillStyle=C.mustard;g.fillRect(0,0,W+240,54);for(let x=-60;x<W+240;x+=80)fill(g,poly([[x,54],[x+40,54],[x+94,0],[x+54,0]]),C.navy)},W+240,54)),o=(S.t*26)%80;g.drawImage(h,-80+o,0);
 const p=ease.out5(clamp((S.t-S.at(rest)+.12)/.28));if(p>0){g.save();g.translate((1-p)*-1150,0);g.drawImage(S.o('fg',()=>flat(g=>{const p=poly([[-20,1338],[1100,1286],[1100,H+10],[-20,H+10]]);g.save();g.shadowColor='rgba(8,12,25,.5)';g.shadowBlur=30;g.shadowOffsetY=-6;fill(g,p,C.navy);g.restore();shade(g,p,C.deep,0,H,0,1400,.9,0);fill(g,poly([[-20,1354],[1100,1302],[1100,1312],[-20,1364]]),C.mustard);g.fillStyle=C.mustard;for(let i=0;i<13;i++)fill(g,i%2?dia(120+i*70,1784,9):star(120+i*70,1784,17),i%2?C.brick:C.mustard)})),0,0);g.restore()}
 g.drawImage(h,-o,H-54);if(!rest.length)return;
 const[a,b]=S.o('sp',()=>b2.length&&mid.length?[mid,[...b2,...post]]:rest.length<3||b2.length?[[],rest]:split(rest,2,([a,b])=>Math.abs(chars(a)-1.7*chars(b))));
 if(a.length&&S.t<S.at(b))for(let i=-4;i<=4;i++)fill(g,i%2?dia(540+i*104,1602,14):star(540+i*104,1606,i?30:52),i%2?C.sea:C.brick);
 S.put(g,S.fit('l1',a,{font:'Archivo',y:1392,h:84,cap:74,w:920,min:.72,max:1.15,plates:[face(C.cream)]}));
 S.put(g,S.fit('l2',b,{font:'Anton',y:a.length?1506:1410,h:a.length?184:270,cap:220,lines:a.length?1:2,w:920,max:1.8,plates:[shd(C.brick,9,10,3),face(C.mustard)]}))
},
bill(g,S){const G=S.o('gr',()=>{const n=S.all.length,k=Math.min(n,4),gs=split(S.all,k,gs=>even(gs)+gs.reduce((c,q,i)=>c+(q.some(w=>w.big)?(q.length>1?60:0)+(k===4&&i===2?90:0):0),0));return{t1:gs[0],t2:k>2?gs[1]:[],bar:k>3?gs[2]:[],l3:k>1?gs.at(-1):[]}}),two=G.t2.length>0;
 g.drawImage(S.o('bg',()=>flat(g=>{all(g,C.cream);shade(g,null,'#d9c092',0,H,0,900,.5,0);const p=box(76,662,928,700);fill(g,p,C.mustard);shade(g,p,C.brick,0,1400,0,820,.85,0,3);for(let i=0;i<9;i++)if(i<3||i>5)fill(g,star(140+i*100,714,25),C.navy);g.fillStyle=C.navy;for(const y of two?[372,648]:[648])g.fillRect(76,y,928,7)})),0,0);
 S.put(g,S.fit('t1',G.t1,{font:'Anton',y:104,h:two?246:516,cap:480,lines:two?1:2,w:920,max:2.2,plates:[face(C.brick,{wear:.9}),half(C.rust,.1)]}));
 S.put(g,S.fit('t2',G.t2,{font:'Archivo',y:402,h:222,w:920,min:.72,max:1.8,plates:[face(C.navy,{wear:.9})]}));
 g.save();g.beginPath();g.rect(76,0,928,1310);g.clip();S.sp(g,S.face(606,{k:1.12,ref:606,panel:1306,base:1320,dx:12}),{rim:9,castA:.6});g.restore();
 const lo=(g,txt)=>{const p=box(54,1306,972,192);fill(g,p,C.navy);shade(g,p,C.deep,0,1500,0,1306,.8,0);g.fillStyle=C.mustard;g.fillRect(54,1316,972,6);g.fillRect(54,1482,972,6);if(!txt)for(let i=0;i<9;i++)fill(g,i%2?star(140+i*100,1404,38):dia(140+i*100,1400,16),i%2?C.mustard:C.sea)},
  bk=(g,txt)=>{const p=box(58,1498,964,364);fill(g,p,C.cream);shade(g,p,'#d9c092',0,1862,0,1500,.5,0);if(!txt){for(const[x,r]of[[540,92],[320,58],[760,58]])fill(g,star(x,1634,r),C.brick);for(const x of[180,430,650,900])fill(g,dia(x,1622,20),C.navy)}for(let i=0;i<13;i++)fill(g,i%2?star(120+i*70,1796,19):disc(120+i*70,1794,7),i%2?C.brick:C.navy)};
 g.drawImage(S.o('fg',()=>flat(g=>{lo(g);bk(g)})),0,0);
 if(G.bar.length)wipe(g,S.t-S.at(G.bar)+.1,54,1306,972,192,()=>g.drawImage(S.o('lo',()=>flat(g=>lo(g,1))),0,0));
 if(G.l3.length)wipe(g,S.t-S.at(G.l3)+.1,54,1498,972,250,()=>g.drawImage(S.o('bk',()=>flat(g=>bk(g,1))),0,0));
 g.drawImage(S.o('bdr',()=>flat(g=>{border(g,C.navy,34,12);border(g,C.navy,54,4)})),0,0);
 S.put(g,S.fit('bar',G.bar,{font:'Archivo',y:1346,h:112,cap:104,w:760,track:.04,min:.74,max:1.6,plates:[face(C.cream)]}));if(S.t>S.at(G.bar)-.02)for(const x of[116,964])fill(g,star(x,1402,32,13,5,S.t*.8*(x<500?1:-1)),C.mustard);
 S.put(g,S.fit('l3',G.l3,{font:'Anton',y:1526,h:200,w:900,max:1.9,plates:[shd(C.navy,11,12,4),face(C.brick,{wear:.9})]}))
},
jazz(g,S){const{pre,b1,rest}=S,u=S.life,k=(a,d=.4)=>ease.out5(clamp((u-a)/d));
 const lead=S.fit('lead',pre,{font:'Fraunces',y:pre.length>2?130:176,h:pre.length>2?230:158,lines:2,w:880,min:.88,max:1.25,plates:[face(C.navy)]}),big=S.fit('big',b1,{font:'Fraunces',y:1124,h:372,upper:1,w:940,min:.72,max:1.5,valign:'b',plates:[shd(C.navy,16,18),face(C.mustard),cut(C.navy,b1[0].w.length>9?7:13,b1[0].w.length>9?3:5)]}),F=S.face(lead?Math.max(420,lead.y1+140):300,{k:1.34,ref:520,panel:Math.max(1124,big.y0),base:1540,dx:60});
 g.drawImage(S.o('bg',()=>flat(g=>{all(g,C.cream);shade(g,null,'#d8c294',W,H,300,500,.5,0)})),0,0);
 g.save();g.globalCompositeOperation='multiply';const sh=(n,f)=>S.o(n,()=>inkify(flat(f),{s1:C.sea,s2:C.mustard,s3:C.brick,s4:C.teal}[n],{wear:.8,rim:0,rough:.2}));
 const dr=(n,f,x,y,a,rx=0)=>{const p=k(a);if(p<=0)return;g.save();g.globalAlpha=clamp(p*3);g.translate(540+x*(1-p),960+y*(1-p));g.rotate(rx);g.drawImage(sh(n,f),-540,-960);g.restore()};
 dr('s1',g=>fill(g,disc(360,820,420),'#000'),-500,0,.02,Math.sin(S.t*.5)*.02);
 dr('s2',g=>fill(g,poly([[560,300],[1010,230],[1040,1500],[640,1560]]),'#000'),420,0,.08,Math.sin(S.t*.6)*.012);
 dr('s3',g=>{g.beginPath();g.moveTo(1080,1010);g.arc(740,1010,372,Math.PI*.5,Math.PI*1.5);g.closePath();g.fill()},0,700,.14,-Math.sin(S.t*.55)*.02);
 dr('s4',g=>{for(let i=0;i<6;i++)fill(g,poly([[60+i*78,1560-(i%3)*70],[112+i*78,1540-(i%3)*70],[132+i*78,1800],[80+i*78,1800]]),'#000')},0,500,.2);
 g.restore();S.put(g,lead);
 S.sp(g,F,{rim:0,cast:C.brick,castA:.75,cdx:-34,cdy:18});
 const row=(g,y,o)=>{for(let i=0;i<9;i++){const c=i+o;g.save();fill(g,disc(140+i*100,y,58),[C.sea,C.mustard,C.brick][c%3]);if(i){g.clip(disc(40+i*100,y,58));fill(g,disc(140+i*100,y,58),[C.rust,C.teal,C.gold][c%3])}g.restore()}},hill=g=>{const p=curve([[-40,1500],[200,1420],[540,1530],[860,1440],[1120,1500]]);fill(g,p,C.navy);shade(g,p,C.deep,0,H,0,1440,.9,0);row(g,1806,0)};
 g.drawImage(S.o('fg',()=>flat(g=>{hill(g);row(g,1690,1);row(g,1574,2)})),0,(1-k(.02))*500);
 wipe(g,S.t-S.at(rest)+.1,0,1512,W,236,()=>g.drawImage(S.o('fg2',()=>flat(g=>{const p=box(0,1500,W,260);hill(g);fill(g,p,C.navy);shade(g,p,C.deep,0,H,0,1440,.9,0);row(g,1806,0);g.fillStyle=C.navy;g.fillRect(0,1740,W,8)})),0,0));
 S.put(g,big);S.put(g,S.fit('band',rest,{font:'Archivo',y:1552,h:148,cap:116,lines:2,w:860,max:1.5,plates:[face(C.cream)]}));
 g.strokeStyle='rgba(60,45,30,.16)';for(const[r,w]of[[508,9],[494,3]]){g.lineWidth=w;g.beginPath();g.arc(540,960,r,-.3,2.2);g.stroke();g.beginPath();g.arc(540,960,r,2.7,5.2);g.stroke()}
},
matchbox(g,S){const X=540,Y=742,R=440,{pre,b1,rest}=S,top=S.opt.top||'star';
 g.drawImage(S.o('bg',()=>flat(g=>{all(g,C.brick);shade(g,null,C.rust,0,H,0,500,.9,0);const s=box(150,1756,780,74,10);fill(g,s,C.navy);g.fillStyle=C.rust;for(let i=0;i<13;i++)fill(g,dia(180+i*60,1793,i%2?12:22),i%2?C.cream:C.mustard);
  const fr=(m,c,w,r)=>{const p=new Path2D,a=m,b=W-m,q=H-m;p.moveTo(a+r,a);p.lineTo(b-r,a);p.arc(b,a,r,Math.PI,Math.PI/2,true);p.lineTo(b,q-r);p.arc(b,q,r,-Math.PI/2,Math.PI,true);p.lineTo(a+r,q);p.arc(a,q,r,0,-Math.PI/2,true);p.lineTo(a,a+r);p.arc(a,a,r,Math.PI/2,0,true);p.closePath();g.strokeStyle=c;g.lineWidth=w;g.stroke(p)};fr(38,C.cream,12,86);fr(62,C.mustard,4,82);
  for(const q of[-1,1]){for(let i=0;i<5;i++){g.save();g.translate(540+q*(452-i*18),232);g.rotate(q*(-.15-i*.36));fill(g,poly([[0,-20],[9,-92],[0,-112],[-9,-92]]),i%2?C.cream:C.mustard);g.restore()}fill(g,star(540+q*425,236,20,9,8),C.cream)}
  for(const[x,y]of[[70,70],[W-70,70],[70,H-70],[W-70,H-70]])fill(g,star(x,y,40,16,8),C.mustard);
  const w=new Path2D;w.arc(X,Y,R+82,Math.PI,0);w.lineTo(X+R+82,1722);w.lineTo(X-R-82,1722);w.closePath();g.save();g.beginPath();g.rect(66,0,W-132,H);g.clip();fill(g,w,C.navy);shade(g,w,C.deep,W,0,300,0,.8,0);g.restore();
  g.save();g.setLineDash([3,15]);g.lineCap='round';g.strokeStyle=C.mustard;g.lineWidth=9;g.beginPath();g.arc(X,Y,R+64,Math.PI*1.1,-Math.PI*.1);g.stroke();g.restore();
  if(!pre.length)for(let i=-6;i<=6;i++){const a=-Math.PI/2+i*.2;fill(g,i%2?dia(X+Math.cos(a)*(R+6),Y+Math.sin(a)*(R+6),13):star(X+Math.cos(a)*(R+6),Y+Math.sin(a)*(R+6),27,11,5,a),i%2?C.brick:C.cream)}})),0,0);
 const win=S.o('wp',()=>{const w=new Path2D;w.arc(X,Y,R-52,Math.PI,0);w.lineTo(X+R-52,1690);w.lineTo(X-R+52,1690);w.closePath();return w});
 g.save();g.clip(win);g.fillStyle=C.sea;g.fillRect(0,0,W,1700);g.save();g.translate(X,1010);rays(g,0,0,26,S.t*.11,C.cream,1200,.44);g.restore();g.drawImage(S.o('ws',()=>flat(g=>shade(g,win,C.teal,0,1500,0,700,.95,0,8))),0,0);g.restore();g.strokeStyle=C.cream;g.lineWidth=9;g.stroke(win);
 if(pre.length)drawArc(g,S.o('arc',()=>arcText(pre.map(w=>w.w.toUpperCase()),{font:'Archivo',h:64,r:R+12,track:.03,col:C.white,span:2.66})),X,Y,pre.map(w=>w.at),S.t);
 const F=S.face(top==='none'?520:610,{k:1.29,ref:610,panel:1318,base:1700,dx:32,x0:X-R+52,x1:X+R-52});g.save();g.clip(win);S.sp(g,F,{rim:9});g.restore();
 // ornament over the head lands with the big word
 const cd=S.t-S.at(b1)+.26,cp=clamp(cd/.26);if(cd>0&&top!=='none'){g.save();g.translate(F.cx-10*S.dir,(top==='crown'?556:512)-(1-cp*cp)*330+(cd>.26?-Math.sin(clamp((cd-.26)/.22)*Math.PI)*12+Math.sin(S.t*2.4)*3:0));g.rotate((1-cp)*-.35-.05);g.globalAlpha=clamp(cd/.06);g.drawImage(S.o('top',top==='crown'?crown:spark),-190,-150);g.restore()}
 const pd=S.t-S.at(b1)+.05,pq=clamp(pd/.11);if(pd>0){g.save();g.globalAlpha=clamp(pq*3);const z=1.26-.26*(1-(1-pq)**3);g.translate(540,1520);g.scale(z,z);g.translate(-540,-1520);g.drawImage(S.o('fg',()=>flat(g=>{const p=box(92,1318,896,404,26);g.save();g.shadowColor='rgba(8,12,25,.55)';g.shadowBlur=26;g.shadowOffsetY=14;g.shadowOffsetX=6;fill(g,p,C.mustard);g.restore();shade(g,p,C.gold,0,1722,0,1318,.9,0);g.strokeStyle=C.navy;g.lineWidth=6;g.stroke(box(110,1336,860,368,16));for(const x of[92,988])fill(g,star(x,1520,46,20,8),C.cream)})),0,0);g.restore()}
 const two=rest.length>0;S.put(g,S.fit('big',b1,{font:'Anton',y:two?1366:1380,h:two?190:280,w:760,max:1.7,plates:[shd(C.brick,two?11:15,two?11:15,5),face(C.navy),cut(C.mustard,b1[0].w.length>7?7:11,b1[0].w.length>7?4:6)]}));
 if(two){if(S.t<S.at(rest)&&pq>=1)for(let i=-3;i<=3;i++)fill(g,i%2?dia(540+i*70,1634,11):star(540+i*70,1636,20),i%2?C.navy:C.brick);S.put(g,S.fit('sub',rest,{font:'Archivo',y:1592,h:88,cap:80,w:770,min:.72,max:1.2,plates:[face(C.navy)]}))}
},
carnival(g,S){const{pre,b1,rest}=S,u=S.life,wide=chars(pre)>12,rw=wide?800:560;
 const big=S.fit('big',b1,{font:'Anton',y:pre.length?290:190,h:430,up:.344,w:940,max:2,valign:'t',warp:arch(.344),plates:[shd(C.navy,20,25),{k:'outline',r:7,col:C.navy},face(C.white),half(C.mustard)]}),F=S.face(big.y1-4,{k:1.36,ref:716,panel:rest.length?1440:1500,dx:32}),X=F.cx-12*S.dir,q=F.k/1.36,Y=F.top+294*q;
 all(g,C.brick);g.save();g.translate(X,Y);rays(g,0,0,16,S.t*.16-.2*(1-ease.out5(clamp(u/.7))),C.mustard,1900,.5);g.restore();
 g.drawImage(S.o('bg',()=>flat(g=>{shade(g,null,C.rust,0,H,0,950,.95,0);shade(g,null,C.rust,0,0,0,560,.7,0,3);const p=disc(X,Y,455*q);fill(g,p,C.navy);shade(g,p,C.teal,X-260,Y-410,X+200,Y+290,.9,0);g.strokeStyle=C.cream;g.lineWidth=10;g.stroke(disc(X,Y,430*q));if(!pre.length)for(let i=-2;i<=2;i++)fill(g,star(540+i*92,120,i?22:36),C.cream)})),0,0);
 const lp=ease.out5(clamp((S.t-S.at(b1)+.1)/.5));if(lp>0)for(const s of[-1,1]){g.save();g.translate(X,Y+380*q);g.scale(s*q,q);g.rotate((1-lp)*.5);g.drawImage(S.o('laurel',laurel),0,(1-lp)*200-900);g.restore()}
 S.put(g,big);S.sp(g,F,{rim:10});
 const band=(k,l,y,w,h,op)=>{const p=ease.out5(clamp((S.t-S.at(l)+.08)/.22));if(p<=0)return;g.save();g.beginPath();g.rect(540-540*p,0,1080*p,H);g.clip();g.drawImage(S.o(k,()=>ribbon({y,w,h,bow:14,col:C.navy,dark:C.deep,tail:w>700?70:84,drop:22,line:C.mustard})),0,0);g.restore();S.put(g,S.fit(k+'t',l,{font:'Archivo',track:.03,min:.72,max:1.3,...op,warp:(h,tw)=>({up:16,f:u=>({dy:-14*(1-(u*tw/w)**2)})})}))};
 band('r1',pre,120,rw,132,{y:148,h:76,cap:68,w:rw-70,plates:[face(C.cream)]});
 g.drawImage(S.o('fg',()=>flat(g=>{const y=1690;const q=new Path2D;q.moveTo(-20,H);q.lineTo(-20,y);for(let i=0;i<8;i++)q.arc(50+i*140,y,70,Math.PI,0);q.lineTo(1100,H);fill(g,q,C.navy);shade(g,q,C.deep,0,H,0,y-60,.9,0);for(let i=0;i<8;i++)fill(g,star(50+i*140,y+18,30),C.mustard);g.fillStyle=C.cream;g.fillRect(0,y+84,W,9);g.fillStyle=C.brick;g.fillRect(0,y+106,W,54)})),0,(1-ease.out5(clamp(u/.4)))*300);
 band('r2',rest,1414,880,186,{y:1452,h:116,cap:100,w:800,plates:[shd(C.brick,5,6),face(C.cream)]})
},
atomic(g,S){const u=S.life,k=(a,d=.45)=>ease.back(clamp((u-a)/d),1.3);
 const P=S.o('pl',()=>{const a=S.all,n=a.length;let lead=S.pre,sl;if(S.b1.length)sl=[[S.b1,1],[S.mid,0],[S.b2,1],[S.post,0]];else if(n<3){lead=a.slice(0,n-1);sl=[[a.slice(n-1),1]]}else{const q=split(a,3,even);lead=q[0];sl=[[q[1],0],[q[2],1]]}
  sl=sl.filter(x=>x[0].length).map(([l,b])=>({l,b,two:!b&&chars(l)>21,h:0}));let nb=0;for(const x of sl){x.c=x.b?nb++%2:2;x.h=x.b?(sl.length===1?236:x.c?202:172):x.two?176:112}if(sl.length===2&&sl[0].b)sl[0].h=210;const tot=sl.reduce((s,x)=>s+x.h-9,9),z=Math.min(1,476/tot);let y=1696-tot*z;for(const x of sl){x.h*=z;x.y=y;y+=x.h-9*z}return{lead,sl}});
 const lead=S.fit('lead',P.lead,{font:'Fraunces',y:P.lead.length>2?120:170,h:P.lead.length>2?230:146,cap:146,lines:2,w:920,min:.88,max:1.2,plates:[shd(C.navy,7,9),face(C.cream)]}),y0=P.sl[0]?.y??1500,F=S.face(lead?lead.y1+(P.lead.length>2?170:346)-(y0>1300?60:0):380,{k:1.5,ref:662,panel:Math.min(1400,y0),dx:45}),X=F.cx,Y=F.top+213*F.k/1.5;
 g.drawImage(S.o('bg',()=>flat(g=>{all(g,C.teal);shade(g,null,C.navy,0,H,0,200,.85,0);const b=(x,y,s,r,c,d)=>{g.save();const p=new Path2D,m=new DOMMatrix().translate(x,y).rotate(r).scale(s),q=new Path2D('M-190,-40 C-150,-150 -20,-130 40,-60 C100,0 190,10 200,90 C205,170 90,180 10,120 C-60,70 -230,80 -190,-40Z');p.addPath(q,m);fill(g,p,c);shade(g,p,d,x+150*s,y+150*s,x-80*s,y-100*s,.85,0,x);g.restore()};
  b(200,560,1.25,-20,C.sea,C.teal);b(900,690,1.2,150,C.mustard,C.brick);b(170,1180,1.05,70,C.brick,C.rust);b(960,1230,1,200,C.sea,C.teal)})),0,0);
 const bur=(x,y,r,a,c)=>{const p=k(a);if(p<=0)return;g.save();g.translate(x,y);g.rotate(S.t*.25*(x<500?1:-1));g.scale(p,p);g.strokeStyle=c;g.fillStyle=c;g.lineWidth=5;for(let i=0;i<12;i++){g.rotate(TAU/12);const l=i%2?r:r*.62;g.beginPath();g.moveTo(0,10);g.lineTo(0,l);g.stroke();if(i%2){g.beginPath();g.arc(0,l,9,0,TAU);g.fill()}}g.restore()};
 bur(150,860,96,.1,C.cream);bur(950,lead?450:300,84,.16,C.cream);bur(930,980,70,.22,C.mustard);if(!lead)bur(170,260,110,.2,C.mustard);
 const orb=f=>{for(const[i,r,c]of[[0,-.42,C.cream],[1,.42,C.mustard],[2,1.57,C.cream]]){const q=ease.out3(clamp((u-.1-i*.07)/.6));if(q<=0)continue;g.save();g.translate(X,Y);g.rotate(r+Math.sin(S.t*.4+i)*.03);g.strokeStyle=c;g.lineWidth=6;g.beginPath();const a0=f?0:Math.PI;if(i<2){g.ellipse(0,0,455,150,0,a0,a0+Math.PI*q);g.stroke()}else if(!f){g.ellipse(0,0,415,190,0,0,TAU*q);g.stroke()}
   const b=S.t*2.1+i*2.2,sy=Math.sin(b);if(i<2&&(sy>0)===f||i>1&&!f){const x=Math.cos(b)*(i<2?455:415),y=sy*(i<2?150:190);g.beginPath();g.arc(x,y,25*q,0,TAU);g.fillStyle=[C.brick,C.cream,C.mustard][i];g.fill();g.strokeStyle=C.navy;g.lineWidth=4;g.stroke()}g.restore()}};
 orb(false);S.sp(g,F,{rim:9});S.put(g,lead);
 P.sl.forEach((s,i)=>{const[x,w,rot]=[[48,984,-.018],[78,924,.008],[44,992,-.012],[84,912,.007]][i],d=S.t-S.at(s.l)+.05;if(d<0)return;const[col,ink]=[[C.mustard,C.navy],[C.brick,C.white],[C.cream,C.navy]][s.c];
  drawStrip(g,S.o('s'+i,()=>strip({x,y:s.y,w,h:s.h,col,rot,seed:i*6+9})),d);tilt(g,540,s.y+s.h/2,rot,()=>S.put(g,S.fit('p'+i,s.l,{font:s.b?'Anton':'Archivo',y:s.y+s.h*.18,h:s.h*.62,cap:s.b?156:64,lines:s.two?2:1,w:w-90,min:s.b?.8:.74,max:s.b?1.9:1.2,plates:s.c===1?[shd(C.navy,8,9),face(ink)]:s.c?[face(ink)]:[face(ink),half(C.brick,.1)]})))})
},
theatre(g,S){const{pre,b1,rest}=S,u=S.life;
 const big=S.fit('big',b1,{font:'Anton',y:404,h:330,w:700,max:1.9,valign:'t',plates:[shd(C.navy,20,24),{k:'outline',r:8,col:C.navy},face(C.white),half(C.mustard)]});
 g.drawImage(S.o('bg',()=>flat(g=>{all(g,C.navy);shade(g,null,C.teal,0,1300,0,450,.8,0)})),0,0);
 g.save();const b=Math.sin(S.t*.9)*.02;for(const[x,a]of[[60,.36],[1020,-.36]]){g.fillStyle='#e9c878';g.globalAlpha=.24;g.beginPath();const q=a+b;g.moveTo(x,120);g.lineTo(x+Math.sin(q-.16)*2100,120+Math.cos(q-.16)*2100);g.lineTo(x+Math.sin(q+.16)*2100,120+Math.cos(q+.16)*2100);g.fill()}g.restore();
 const op=(1-ease.out3(clamp((u-.02)/.6)))*126;g.drawImage(S.o('cl',()=>curtain(-1)),op,0);g.drawImage(S.o('cr',()=>curtain(1)),-op,0);
 S.put(g,big);S.sp(g,S.face(big.y1-Math.min(34,big.cap*.12),{k:1.24,ref:700,panel:1392,base:1420,dx:25}),{rim:9});
 const bd=g=>{const s=box(0,1392,W,H-1392);g.save();g.shadowColor='rgba(8,12,25,.6)';g.shadowBlur=30;fill(g,s,C.brick);g.restore();shade(g,s,C.rust,0,H,0,1392,.95,0);g.fillStyle=C.cream;g.fillRect(0,1392,W,9);g.fillRect(0,1408,W,4)};
 g.drawImage(S.o('fr',()=>flat(g=>{const p=new Path2D;p.rect(0,0,W,H);p.moveTo(70,H);p.lineTo(70,520);p.ellipse(540,520,470,250,0,Math.PI,0);p.lineTo(1010,H);p.closePath();g.fillStyle=C.mustard;g.fill(p,'evenodd');const[c,k]=layer(),l=k.createLinearGradient(0,0,W,H);l.addColorStop(0,'#0000');l.addColorStop(1,'#000d');k.fillStyle=l;k.fill(p,'evenodd');g.drawImage(stip(c,C.gold),0,0);
   g.strokeStyle=C.navy;g.lineWidth=7;for(const o of[0,18]){g.beginPath();g.moveTo(70-o,H);g.lineTo(70-o,520);g.ellipse(540,520,470+o,250+o,0,Math.PI,0);g.lineTo(1010+o,H);g.stroke()}border(g,C.brick,0,26);if(!pre.length)for(let i=-3;i<=3;i++)fill(g,i%2?dia(540+i*92,196+i*i*5,16):star(540+i*92,196+i*i*5,34),i%2?C.brick:C.navy);
   // bare stage: boards in perspective with a pool of light
   bd(g);g.save();g.beginPath();g.rect(0,1416,W,H);g.clip();g.strokeStyle=C.rust;g.lineWidth=5;for(let i=-9;i<=9;i++){g.beginPath();g.moveTo(540+i*82,1416);g.lineTo(540+i*170,H);g.stroke()}const e=new Path2D;e.ellipse(540,1600,430,118,0,0,TAU);fill(g,e,C.mustard);shade(g,e,C.brick,0,1720,0,1500,.95,0);g.strokeStyle=C.cream;g.lineWidth=6;g.stroke(e);for(let i=-2;i<=2;i++)fill(g,star(540+i*130,1600,i?26:48),i%2?C.navy:C.cream);g.restore()})),0,0);
 rise(g,S.t-S.at(rest)+.12,()=>g.drawImage(S.o('bd',()=>flat(g=>{bd(g);for(let i=0;i<13;i++)fill(g,i%2?dia(120+i*70,1790,10):star(120+i*70,1790,18),i%2?C.mustard:C.cream)})),0,0),540);
 for(let i=0;i<11;i++){const on=((i+Math.floor(S.t*6))%3)>0,c=disc(60+i*96,1392,15);fill(g,c,on?C.white:C.mustard);g.strokeStyle=C.navy;g.lineWidth=4;g.stroke(c)}
 if(pre.length)drawArc(g,S.o('arc',()=>arcText(pre.map(w=>w.w.toUpperCase()),{font:'Archivo',h:84,r:1000,track:.02,col:C.navy,span:.88})),540,1196,pre.map(w=>w.at),S.t);
 if(!rest.length)return;const[a,c]=S.o('sp',()=>rest.length<3?[rest,[]]:split(rest,2,([a,b])=>Math.abs(chars(a)-chars(b))+a.length*.1));
 S.put(g,S.fit('l1',a,{font:'Anton',y:1438,h:c.length?150:250,cap:190,lines:c.length?1:2,w:900,max:1.9,plates:[shd(C.navy,11,12),face(C.cream)]}));
 if(c.length&&S.t>S.at(rest)-.02&&S.t<S.at(c))for(let i=-4;i<=4;i++)fill(g,i%2?dia(540+i*100,1668,13):star(540+i*100,1670,i?25:40),i%2?C.cream:C.mustard);
 S.put(g,S.fit('l2',c,{font:'Archivo',y:1622,h:96,cap:92,w:900,track:.02,min:.74,max:1.5,plates:[face(C.mustard)]}))
},
road(g,S){const{pre,b1,rest}=S,u=S.life,vx=540+20*S.dir,vy=900;
 const lead=S.fit('lead',pre,{font:'Fraunces',x:80,align:'l',y:96,h:pre.length>2?200:150,cap:138,lines:2,w:920,min:.88,max:1.05,valign:pre.length>2?'c':'t',plates:[face(C.mustard)]}),y=lead?264:140,big=S.fit('big',b1,{font:'Anton',y,h:396,up:.2,w:930,max:1.9,valign:lead?'c':'t',plates:[shd(C.brick,18,22),face(C.white),half(C.mustard)],warp:h=>({up:h*.22,f:u=>({s:1.17-.3*(u+1)/2,dy:-h*.103*(u+1)/2})})}),F=S.face(big.y1+110,{k:1.39,ref:770,panel:1452,dx:32});
 g.drawImage(S.o('sky',()=>flat(g=>{all(g,C.navy);[['#24395a',300],['#4b4a66',470],['#8a4d4b',610],[C.brick,720],['#d07a38',815],[C.mustard,880]].forEach(([c,y])=>{const p=curve([[-60,y+14],[200,y-14],[520,y+10],[820,y-16],[1140,y+8]]);fill(g,p,c);shade(g,p,C.navy,0,y-10,0,y+170,.35,0,y)});
  for(let i=0,r=rng(8);i<46;i++){const x=r()*W,y=r()*620;fill(g,i%5?disc(x,y,2+r()*2.4):star(x,y,12,3.5,4),C.cream)}})),0,0);
 fill(g,disc(F.cx-12*S.dir,F.top+60+ease.out3(clamp(u/1.4))*46,190),C.cream);S.put(g,lead);S.put(g,big);
 g.drawImage(S.o('land',()=>flat(g=>{const m=(p,c,s,sd)=>{const q=curve(p);fill(g,q,c);shade(g,q,s,0,p[0][1]+420,0,p[0][1]-30,.95,0,sd)};m([[-60,860],[150,820],[330,900],[560,905],[760,890],[930,810],[1140,850]],C.teal,C.navy,2);m([[-60,930],[260,900],[560,908],[860,900],[1140,930]],C.navy,C.deep,3)})),0,0);
 fill(g,poly([[vx-6,vy+4],[vx+6,vy+4],[1500,H+60],[-380,H+60]]),'#33456a');fill(g,poly([[vx-6,vy+4],[vx-3.5,vy+4],[-300,H+60],[-380,H+60]]),C.cream);fill(g,poly([[vx+6,vy+4],[vx+3.5,vy+4],[1420,H+60],[1500,H+60]]),C.cream);
 for(let i=0;i<14;i++){const f=((i+14-(S.t*2.2)%1)%14)+.5,y0=vy+1100/(f+.45),y1=vy+1100/f,w=q=>(q-vy)*.032;fill(g,poly([[vx-w(y0),y0],[vx+w(y0),y0],[vx+w(y1),y1],[vx-w(y1),y1]]),C.mustard)}
 if(S.opt.poles!==false)for(let i=9;i>=0;i--){const f=((i+10-(S.t*1.1)%1)%10)*.55+.62,k=1/f;for(const s of[-1,1]){const x=vx+s*650*k,y=vy+240*k,h=760*k;g.fillStyle=C.deep;g.fillRect(x-9*k,y-h,18*k,h);g.fillRect(x-80*k,y-h+40*k,160*k,13*k);g.fillRect(x-62*k,y-h+92*k,124*k,11*k)}}
 S.sp(g,F,{rim:9,rimCol:C.mustard});if(!rest.length)return;
 drawStrip(g,S.o('st',()=>strip({x:96,y:1452,w:888,h:236,col:C.brick,rot:0,seed:5})),S.t-S.at(rest)+.05);
 S.put(g,S.fit('band',rest,{font:'Archivo',y:1486,h:166,cap:138,lines:2,w:800,max:1.6,plates:[shd(C.navy,8,9),face(C.white)]}))
},
fair(g,S){const u=S.life,big=S.b1,post=S.rest,G=S.o('gr',()=>{const l=big.length?S.pre:S.all;return l.length>3||chars(l)>24?split(l,2,even):[l,[]]}),n=G.filter(x=>x.length).length,F=S.face([330,500,640][n],{k:1.53,ref:640,panel:1290,dx:30}),q=F.k/1.53,Y=F.top+320*q;
 g.drawImage(S.o('bg',()=>flat(g=>{all(g,C.mustard);shade(g,null,C.gold,0,H,0,300,.9,0);for(let i=0,r=rng(4);i<70;i++){const x=r()*W,y=r()*H,a=r()*TAU,c=[C.cream,C.brick,C.teal][i%3];g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;i%2?g.fillRect(-15,-6,30,12):fill(g,disc(0,0,9),c);g.restore()}})),0,0);
 const sc=ease.back(clamp((u-.02)/.5),1.2)*q;g.save();g.translate(F.cx,Y);g.scale(sc,sc);g.rotate(S.t*.13);g.drawImage(S.o('scal',()=>flat(g=>{const p=new Path2D;for(let i=0;i<24;i++){const a=i/24*TAU;p.moveTo(560,560);p.arc(560+Math.cos(a)*448,560+Math.sin(a)*448,72,0,TAU)}p.addPath(disc(560,560,470));fill(g,p,C.brick);for(let i=0;i<24;i++){const a=i/24*TAU;fill(g,disc(560+Math.cos(a)*456,560+Math.sin(a)*456,20),C.cream)}g.save();g.beginPath();g.arc(560,560,404,0,TAU);g.clip();g.fillStyle=C.cream;g.fillRect(0,0,1120,1120);g.translate(560,560);rays(g,0,0,20,0,C.sea,420,.5);g.restore()},1120,1120)),-560,-560);g.restore();
 S.sp(g,F,{rim:10});
 const st=(k,l,y,h,rot,col,ink,dir,seed,cap)=>{if(!l.length)return;drawStrip(g,S.o(k,()=>strip({x:60,y,w:960,h,col,rot,seed})),S.t-S.at(l)+.05,dir);tilt(g,540,y+h/2,rot,()=>S.put(g,S.fit(k+'t',l,{font:'Archivo',y:y+h*.2,h:h*.6,cap,w:880,min:.72,max:1.3,plates:[face(ink)]})))};
 st('s1',G[0],150,n>1?144:176,-.018,C.navy,C.cream,1,21,n>1?72:98);st('s2',G[1],322,164,.012,C.cream,C.brick,1,33,82);st('s3',post,1552,144,-.01,C.navy,C.cream,1,45,78);
 // bunting: the big word, one letter per pennant; stars when there is none
 const d=big.length?S.t-S.at(big)+.16:u-.1,p=ease.out5(clamp(d/.34));if(d<=0)return;const ls=S.o('ls',()=>{if(!big.length)return[...'*****'];const w=big[0].w.toUpperCase(),a=[...w.replace(/[^\p{L}\p{N}%$€£₹]+$/u,'')];a[a.length-1]+=w.slice(a.join('').length);return a}),N=ls.length,cw=[C.navy,C.brick,C.teal],y0=post.length?1190:1300,sag=x=>y0+120*(post.length?.5:1)*(1-((x-540)/600)**2)*(1+.35*Math.sin(clamp(d/1.1)*9)*Math.exp(-d*4))-(1-p)*500;
 g.strokeStyle=C.navy;g.lineWidth=9;g.beginPath();for(let x=-20;x<=1100;x+=20)g.lineTo(x,sag(x));g.stroke();const w=190,gap=5,x0=540-(N*w+(N-1)*gap)/2,k=Math.min(post.length?.72:1,960/(N*195));
 ls.forEach((c,i)=>{const X=540+(x0+w/2+i*(w+gap)-540)*k,y=sag(X),sw=Math.sin(S.t*5+i*.9)*.035+Math.sin(d*13-i*.7)*.24*Math.exp(-d*3.2),f=S.o('fl'+i,()=>{const cc=flat(g=>{const q=poly([[30,20],[220,20],[220,310],[125,372],[30,310]]);g.save();g.shadowColor='rgba(10,14,30,.5)';g.shadowBlur=18;g.shadowOffsetY=12;g.shadowOffsetX=5;fill(g,q,cw[i%3]);g.restore();shade(g,q,C.deep,0,380,0,60,.55,0,i+2);g.strokeStyle=C.cream;g.lineWidth=5;g.stroke(poly([[44,34],[206,34],[206,302],[125,354],[44,302]]));if(c==='*')fill(g,star(125,180,62),C.cream)},250,400);if(c!=='*'){const l=line([c],{font:'Anton',h:190,x:125,y:78,plates:[shd(C.deep,6,7),face(C.white)],w:/[^\p{L}\p{N}]$/u.test(c)&&c.length>1?150:124,maxStretch:1.3})[0],q=cc.getContext('2d');l.pl.forEach(p=>q.drawImage(p.c,l.ox,l.oy))}return cc});
  g.save();g.translate(X,y);g.rotate(sw+(y-sag(X+10))*-.008);g.scale(k,k);g.drawImage(f,-125,-20);g.restore()})
}};
function spark(){return flat(g=>{g.translate(190,120);const r=star(0,0,92,40,8,-Math.PI/2);g.save();g.translate(9,10);fill(g,r,C.navy);g.restore();fill(g,r,C.mustard);g.strokeStyle=C.navy;g.lineWidth=7;g.lineJoin='round';g.stroke(r);fill(g,disc(0,0,27),C.brick);g.stroke(disc(0,0,27));for(const s of[-1,1])for(const[x,z]of[[122,18],[164,10]]){fill(g,dia(s*x,6,z),C.cream);g.lineWidth=5;g.stroke(dia(s*x,6,z))}},380,240)}
const tint=(c,col)=>flat(g=>{g.drawImage(c,0,0);g.globalCompositeOperation='source-in';all(g,col)});
const tilt=(g,x,y,a,f)=>{g.save();g.translate(x,y);g.rotate(a);g.translate(-x,-y);f();g.restore()};
function arcText(words,{font,h,r,track,col,span}){const out=[];let x=0;const ms=words.map(w=>[...w].map(c=>{const l=line([c],{font,h,x:200,y:60,plates:[face(col,{soft:1,rough:.24})]})[0];return{l,w:l.w}}));const tk=h*(.1+track),sp=h*.52;for(const[wi,cs]of ms.entries()){cs.forEach((o,i)=>{out.push({...o,wi,x:x+o.w/2});x+=o.w+tk});x+=sp-tk}x-=sp;const k=Math.min(1.25,span*r/x);out.forEach(o=>{o.a=(o.x-x/2)*k/r;o.k=k;o.r=r});return out}
function drawArc(g,gl,X,Y,times,t){for(const o of gl){const d=t-times[o.wi];if(d<0)continue;const q=1-(1-clamp(d/.13))**3;g.save();g.translate(X,Y);g.rotate(o.a);g.translate(0,-o.r+(1-q)*-26);g.scale(o.k*(1+.25*(1-q)),o.k*(1+.25*(1-q)));g.globalAlpha=clamp(d/.045+.25);const c=o.l.pl[0].c;g.drawImage(c,-(o.l.x-o.l.ox),-(o.l.y-o.l.oy));g.restore()}}
function crown(){return flat(g=>{g.translate(190,130);const p=poly([[-130,70],[-158,-62],[-82,2],[-58,-96],[0,-14],[58,-96],[82,2],[158,-62],[130,70]]);g.save();g.translate(9,10);fill(g,p,C.navy);g.restore();fill(g,p,C.mustard);g.strokeStyle=C.navy;g.lineWidth=7;g.lineJoin='round';g.stroke(p);fill(g,poly([[-130,70],[130,70],[124,34],[-124,34]]),C.brick);g.stroke(poly([[-130,70],[130,70],[124,34],[-124,34]]));for(const[x,y]of[[-158,-66],[-58,-102],[58,-102],[158,-66]]){fill(g,disc(x,y,17),C.cream);g.stroke(disc(x,y,17))}for(const x of[-70,0,70])fill(g,star(x,52,13,6,4),C.cream)},380,240)}
function laurel(){return flat(g=>{g.translate(0,900);g.strokeStyle=C.cream;g.lineWidth=9;g.beginPath();const P=i=>{const a=Math.PI/2-.12-i*2.05;return[Math.cos(a)*465,-385+Math.sin(a)*465,a]};for(let i=0;i<=1;i+=.05){const[x,y]=P(i);g.lineTo(x,y)}g.stroke();for(let i=.06;i<=1.01;i+=.085){const[x,y,a]=P(i);for(const s of[-1,1]){g.save();g.translate(x,y);g.rotate(a-Math.PI/2+s*.62);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(38,-30,96,0);g.quadraticCurveTo(38,30,0,0);g.fillStyle=s>0?C.sea:C.cream;g.fill();g.strokeStyle=C.navy;g.lineWidth=3.5;g.stroke();g.restore()}}},700,900)}
function curtain(s){return flat(g=>{const n=5,out=s<0?0:W,X=(i,y)=>{const b=[70,118,160,196,228,262][i],pinch=1-.62*Math.exp(-(((y-1120)/210)**2));return out-s*(40+(b-40)*pinch*(y>1120?.82:1.12))};for(let i=n-1;i>=0;i--){const a=[],b=[];for(let y=240;y<=1450;y+=30){a.push([X(i+1,y),y]);b.push([out+s*20,y])}const p=poly([...a,...b.reverse()]);fill(g,p,i%2?C.brick:'#a63a28');shade(g,p,C.rust,X(i+1,300),0,X(i+1,300)+s*70,0,.95,0,i+3);g.strokeStyle=C.rust;g.lineWidth=3;g.stroke(p)}
 g.save();g.translate(out-s*95,1120);fill(g,(()=>{const p=new Path2D;p.roundRect(-85,-18,170,36,14);return p})(),C.mustard);g.strokeStyle=C.navy;g.lineWidth=4;g.strokeRect(-85,-18,170,36);g.restore()})}

export async function create({subject,clip,plan}){
 const SC=plan.scenes.map((s,i)=>({...s,i,words:s.words.map(w=>({...w}))})),pp=paper(),caches=new Map(),bufs=[layer(),layer()],U=248/subject.headW,dir=subject.headCx>=subject.w/2?1:-1;
 // The clip may stop right after the last word: print it together with the word before it so it can still be read.
 {const w=SC.at(-1).words,l=w.at(-1),p=w.at(-2);if(p&&clip.duration-l.at<.82)l.at=Math.max(p.at,l.at-.35,Math.min(l.at,clip.duration-.82))}
 for(const s of SC){const b=s.words.flatMap((w,i)=>w.big?[i]:[]),w=s.words,a=b[0]??w.length,c=b[1]??w.length;s.slots={all:w,pre:w.slice(0,a),b1:w.slice(a,a+1),rest:w.slice(a+1),mid:b.length>1?w.slice(a+1,c):[],b2:w.slice(c,c+1),post:b.length>1?w.slice(c+1):w.slice(a+1)}}
 const FOLD=[[[1,540]],[[0,960]],[[0,640],[0,1280]],[],[[1,540],[0,960]],[[0,960]],[[1,360],[1,720]],[[0,960],[1,540]],[[0,480],[0,960],[0,1440]],[[1,540]],[[0,960]]];
 const hits=SC.flatMap(s=>s.words.filter(w=>w.big).map(w=>w.at+.05)).concat(SC.filter(s=>s.n&&s.trans==='slap').map(s=>s.t0+s.dur*.72));
 const sheet=(i,t,bmp,b)=>{const s=SC[i],[c,g]=bufs[b];if(!caches.has(i))caches.set(i,new Map());const m=caches.get(i),o=(k,f)=>{if(!m.has(k))m.set(k,f());return m.get(k)};g.reset();
  const S={...s.slots,opt:s.options,t,dir,life:t-s.t0-s.dur*.35,o,at:l=>l[0]?.at??1e9,
   fit:(k,l,op)=>l.length?o('F'+k,()=>{const f=fit(l.map(w=>op.font==='Fraunces'&&!op.upper?w.w:w.w.toUpperCase()),{seed:i*7+k.length,...op});f.ls.forEach(r=>r.at=l.slice(r.a,r.b).map(w=>w.at));return f}):null,
   put:(g,f)=>{if(f)for(const r of f.ls)print(g,r.ln,r.at,t)},
   // Head top at `top`; size follows the room above `panel`, and the cut-out always reaches `base`.
   face:(top,{k,ref,panel,base=H+12,dx=30,x0=0,x1=W})=>{const kk=clamp(k*(panel-top)/(panel-ref),k*.86,Math.max(k,1.8)),q=Math.max(kk*U,(base-top)/(subject.bottom-subject.headTop));let cx=540+dx*dir;const lo=x1-(subject.w-subject.headCx)*q,hi=x0+subject.headCx*q;if(lo<hi)cx=clamp(clamp(cx,lo,hi),cx-80,cx+80);return{cx,top,s:q,k:q/U}},
   sp:(g,f,op)=>{m.face=[f.cx,f.top,f.k];speaker(g,bmp,subject,{t:t-s.t0-s.dur*.4,cx:f.cx,top:f.top,s:f.s,...op})}};
  LAY[s.layout](g,S);
  g.globalCompositeOperation='multiply';const f=(im,a,b)=>{g.save();g.translate(a?W:0,b?H:0);g.scale(a?-1:1,b?-1:1);g.drawImage(im,0,0);g.restore()};f(pp.mul,i&1,i&2);g.globalCompositeOperation='source-over';g.drawImage(o('wear',()=>flat(q=>{q.save();q.translate(i&2?W:0,i&1?H:0);q.scale(i&2?-1:1,i&1?-1:1);q.drawImage(pp.wear,0,0);q.restore();q.globalAlpha=.8;q.drawImage(folds(FOLD[i%11],i+20),0,0);q.globalAlpha=1;const[x,y,z]=m.face||[540,900,1],l=q.createRadialGradient(0,0,.62,0,0,1);l.addColorStop(0,'rgba(0,0,0,.93)');l.addColorStop(1,'#0000');q.globalCompositeOperation='destination-out';q.translate(x-14*z,y+185*z);q.scale(190*z,240*z);q.fillStyle=l;q.beginPath();q.arc(0,0,1,0,TAU);q.fill()})),0,0);
  const lx=300+Math.sin(t*.35)*140,l=g.createRadialGradient(lx,380,80,lx,620,1700);l.addColorStop(0,'rgba(255,246,220,.13)');l.addColorStop(.45,'rgba(255,240,210,0)');l.addColorStop(1,'rgba(8,12,30,.26)');g.fillStyle=l;g.fillRect(0,0,W,H);return c};
 const wall=flat(g=>{all(g,'#26394f');const r=rng(12);for(let y=0,j=0;y<H;y+=62,j++)for(let x=-(j%2)*75;x<W;x+=150){g.fillStyle=`rgba(${r()<.5?'10,16,30':'120,150,160'},${r()*.16})`;g.fillRect(x+3,y+3,144,56);g.fillStyle='rgba(6,10,22,.55)';g.fillRect(x,y+58,150,5);g.fillRect(x+146,y,5,60);g.fillStyle='rgba(190,205,205,.09)';g.fillRect(x+3,y+2,143,3)}g.globalCompositeOperation='multiply';g.drawImage(pp.mul,0,0)});
 const smear=(g,n,f)=>{for(let k=0;k<n;k++){g.save();g.globalAlpha=1/(k+1);f(n>1?k/(n-1)-.5:0);g.restore()}};
 const T={ // (g, old sheet, new sheet, p, seconds)
 slap(g,a,b,p){g.drawImage(a,0,0);const at=p=>{const q=clamp(p/.7),e=q*q*(1.6-.6*q),n=p>.7?(p-.7)/.3:0;g.translate(540+(1-e)*220,960-2250*(1-e));g.rotate(-.2*(1-e)+Math.sin(n*TAU)*.006*(1-n));const z=1.16-.16*e+.012*Math.sin(n*Math.PI);g.scale(z,z);return e};
  g.save();const e=at(p);g.shadowColor='rgba(5,8,20,.7)';g.shadowBlur=30+80*(1-e);g.shadowOffsetY=20+110*(1-e);g.fillStyle=C.cream;g.fillRect(-540,-960,W,H);g.restore();smear(g,p<.7?14:1,o=>{at(Math.min(p+o*.03,.7+Math.max(0,p-.7)));g.drawImage(b,-540,-960)})},
 peel(g,a,b,p,o){curl(g,a,b,ease.inOut(p),-.62)},
 roller(g,a,b,p){const q=ease.inOut(p)*.85+p*.15,y=lerp(H+130,-190,q);g.drawImage(a,0,0);g.save();g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=12)g.lineTo(x,y+60+Math.sin(x*.21)*5+Math.sin(x*.047)*9);g.lineTo(W,H);g.clip();g.drawImage(b,0,0);const l=g.createLinearGradient(0,y+60,0,y+420);l.addColorStop(0,'rgba(120,32,22,.85)');l.addColorStop(1,'rgba(120,32,22,0)');g.fillStyle=l;g.fillRect(0,y,W,460);g.restore();
  g.save();g.shadowColor='rgba(5,8,20,.65)';g.shadowBlur=40;g.shadowOffsetY=46;const l2=g.createLinearGradient(0,y-105,0,y+105);[[0,'#4a120d'],[.22,'#c9523c'],[.34,'#f0a48a'],[.44,'#c24631'],[.8,'#6f1d14'],[1,'#350b08']].forEach(s=>l2.addColorStop(...s));g.fillStyle=l2;g.fillRect(-10,y-105,W+20,210);g.restore();g.fillStyle='rgba(255,235,220,.10)';for(let x=0;x<W;x+=9)g.fillRect(x+(x*7%5),y-105,2,210)},
 pull(g,a,b,p){g.drawImage(b,0,0);const at=p=>{const e=clamp(p*p*(1.35*p-.35),-.1,1.2);g.translate(540,960-e*2150);g.rotate(-.05*e);g.scale(1,1+.05*Math.sin(p*Math.PI))};g.save();at(p);g.shadowColor='rgba(5,8,20,.75)';g.shadowBlur=70;g.shadowOffsetY=50;g.fillStyle='#000';g.fillRect(-540,-960,W,H);g.restore();smear(g,p>.3?14:1,o=>{at(p+o*.03);g.drawImage(a,-540,-960)})},
 rays(g,a,b,p){g.drawImage(a,0,0);const e=ease.inOut(p),n=16;for(const[k,c]of[[1.35,C.navy],[1,0]]){const w=Math.min(TAU/n,TAU/n*e*k),R=2300*Math.min(1,p*3.2);g.save();g.beginPath();const rot=(1-e)*-.9;for(let i=0;i<n;i++){const q=i/n*TAU+rot;g.moveTo(560,1010);g.arc(560,1010,R,q-w/2-.002,q+w/2+.002);g.closePath()}g.clip();if(c)all(g,c);else g.drawImage(b,0,0);g.restore()}},
 drop(g,a,b,p){g.drawImage(b,0,0);const s=clamp(p/.42),f=clamp((p-.3)/.7),r=.17*ease.inOut(s)+f*f*.5,y=f*f*2700;g.save();g.translate(40,30);g.translate(f*f*-120,y);g.rotate(r);g.shadowColor='rgba(5,8,20,.7)';g.shadowBlur=60;g.shadowOffsetX=-18;g.shadowOffsetY=46;g.drawImage(a,-40,-30);g.shadowColor='#0000';const l=g.createLinearGradient(0,0,900,1500);l.addColorStop(0,'rgba(255,245,225,.16)');l.addColorStop(.5,'#0000');l.addColorStop(1,'rgba(10,14,30,.35)');g.globalAlpha=clamp(p*4);g.fillStyle=l;g.fillRect(-40,-30,W,H);g.restore()},
 tear(g,a,b,p){g.drawImage(b,0,0);const r=rng(5),pt=[];let o=0;for(let i=0;i<=60;i++){o=o*.82+(r()-.5)*26;pt.push([-60+i*20,1240-i*9.6+o])}const e=p*p*(1.2-.2*p),q=Math.min(1,p*3.4),half=(s)=>{const m=d=>pt.map(([x,y],i)=>[x,y+d+(d?Math.sin(i*2.3)*5:0)]),P=d=>poly([...m(d),[1140,s<0?-60:H+60],[-60,s<0?-60:H+60]]);g.save();g.translate(s*e*150,s*(e*1500+q*14));g.translate(540,960);g.rotate(s*e*-.28);g.translate(-540,-960);g.save();g.shadowColor='rgba(5,8,20,.7)';g.shadowBlur=36;g.shadowOffsetY=20;fill(g,P(-s*-1*16),C.white);g.restore();g.clip(P(0));g.drawImage(a,0,0);g.restore()};half(1);half(-1)},
 panels(g,a,b,p,o){g.drawImage(a,0,0);const n=4,h=H/n;for(let i=0;i<n;i++){const j=n-1-i,q=clamp((p-i*.16)/.52);if(q<=0)continue;const e=ease.out5(q),s=i%2?1:-1,x=s*1180*(1-e);g.save();g.translate(540+x,j*h+h/2);g.rotate(s*.05*(1-e));g.shadowColor='rgba(5,8,20,.65)';g.shadowBlur=36*(1-e)+4;g.shadowOffsetY=26*(1-e)+2;g.drawImage(b,0,j*h,W,h,-540,-h/2,W,h);g.shadowColor='#0000';if(e<.9){g.globalAlpha=.3;g.drawImage(b,0,j*h,W,h,-540+s*90*(1-e),-h/2,W,h)}g.restore()}},
 dots(g,a,b,p){g.drawImage(a,0,0);const c=78,path=k=>{const q=new Path2D;for(let y=0,j=0;y<=H+c;y+=c/2,j++)for(let x=(j%2)*c/2;x<=W+c;x+=c){const d=Math.hypot(x-570,y-1000)/1250,r=clamp((p*1.75-d)*1.25*k)*c*.56;if(r>.5){q.moveTo(x+r,y);q.arc(x,y,r,0,TAU)}}return q};g.save();g.clip(path(1.5));all(g,C.brick);g.restore();g.save();g.clip(path(1));g.drawImage(b,0,0);g.restore()}};
 const curl=(g,a,b,p,ang)=>{g.drawImage(b,0,0);const nx=Math.cos(ang),ny=-Math.sin(ang),ln=q=>q,cx=540,cy=960,span=1210,d=lerp(span,-span*1.35,p);// fold line: (P-c).n = d, keep the side below d
  const hp=(d0,d1)=>{const tx=-ny,ty=nx,L=2600;return poly([[cx+nx*d0+tx*L,cy+ny*d0+ty*L],[cx+nx*d1+tx*L,cy+ny*d1+ty*L],[cx+nx*d1-tx*L,cy+ny*d1-ty*L],[cx+nx*d0-tx*L,cy+ny*d0-ty*L]])};
  g.save();g.clip(hp(-4000,d));g.drawImage(a,0,0);g.restore();const gr=(d0,d1,st)=>{const l=g.createLinearGradient(cx+nx*d0,cy+ny*d0,cx+nx*d1,cy+ny*d1);st.forEach(s=>l.addColorStop(...s));return l};
  g.fillStyle=gr(d,d+190,[[0,'rgba(5,8,20,.62)'],[1,'rgba(5,8,20,0)']]);g.fill(hp(d,d+190));
  g.save();g.translate(cx+nx*d,cy+ny*d);const M=[1-2*nx*nx,-2*nx*ny,-2*nx*ny,1-2*ny*ny];g.transform(M[0],M[1],M[2],M[3],0,0);g.translate(-(cx+nx*d),-(cy+ny*d));g.save();g.shadowColor='rgba(5,8,20,.6)';g.shadowBlur=60;g.beginPath();g.clip(hp(d,4000));g.fillStyle='#e8d8b4';g.fillRect(0,0,W,H);g.globalAlpha=.1;g.drawImage(a,0,0);g.globalAlpha=1;
  g.fillStyle=gr(d,d+520,[[0,'rgba(60,45,30,.55)'],[.1,'rgba(255,250,235,.55)'],[.3,'rgba(120,95,60,.18)'],[1,'rgba(70,50,35,.38)']]);g.fillRect(0,0,W,H);g.restore();g.restore()};
 T.prism=(g,a,b,p)=>{all(g,C.deep);const n=6,w=W/n;for(let i=0;i<n;i++){const q=ease.inOut(clamp((p-i*.05)/.75)),A=q*Math.PI/2,x=i*w;for(const[im,c,l,sh]of[[a,Math.cos(A),0,Math.sin(A)],[b,Math.sin(A),1,Math.cos(A)]]){const ww=w*c;if(ww<.5)continue;const tot=w*(Math.cos(A)+Math.sin(A)),x0=x+w/2-tot/2+(l?w*Math.cos(A):0);g.drawImage(im,x,0,w,H,x0,0,ww+.6,H);g.fillStyle=`rgba(5,8,20,${.62*sh})`;g.fillRect(x0,0,ww+.6,H)}}};
 // ---- the wall of posters: 'pan' transition and the closing pull-back
 const GX=1160,GY=1990,lay=[[-1,0],[1,0],[-1,-1],[0,-1],[1,-1],[-1,1],[0,1],[1,1]],last=SC.length-1,lw=SC[last],hasWall=last>0&&lw.options.wall!==false;
 const order=(()=>{const o=[last-1],rest=[];for(let i=0;i<last-1;i++)rest.push(i);while(rest.length&&o.length<8)o.push(rest.splice(Math.floor(rest.length*.6),1)[0]);for(let i=0;o.length<8;i++)o.push(o[i]);return o})();
 const D=clip.duration,la=lw.words.at(-1)?.at??lw.in,q0=Math.max(lw.in+.25,Math.min(la-.2,D-1.5)),q1=Math.max(q0+.5,Math.min(D-.05,q0+1.6));
 let still=null;const gallery=async sp=>{if(still)return still;const m=new Map(),k=.7;for(const n of new Set(order)){const e=SC[n+1].t0-.02,c=sheet(n,e,await sp(e),1);m.set(n,flat(g=>g.drawImage(c,0,0,W*k,H*k),W*k,H*k));if(n<last-1)caches.delete(n)}return still=m};
 const wallView=(g,i,e,q,zoom,sx,sy,cur,prev,st)=>{const k=lerp(zoom,.74,q);g.save();g.translate(540+sx,960+sy-26*q);g.scale(k,k);g.rotate(-.012*q);g.translate(GX*(1-e.v),0);for(let y=-2;y<2;y++)for(let x=-3;x<3;x++)g.drawImage(wall,x*W,y*H);
  const put=(im,x,y,r,dx=0)=>{g.save();g.translate(x,y);g.rotate(r);g.shadowColor='rgba(4,7,16,.75)';g.shadowBlur=34*k;g.shadowOffsetX=10;g.shadowOffsetY=20;g.fillStyle=C.cream;g.fillRect(-540,-960,W,H);g.shadowColor='#0000';smear(g,dx>6?14:1,o=>g.drawImage(im,-540+dx*o,-960,W,H));g.restore()};
  if(prev)put(prev,-GX,0,0,e.dx);if(st)lay.forEach(([x,y],n)=>put(st.get(order[n]),x*GX,y*GY+(y?46*x*(y>0?1:-1):0),[0,.012,-.014,.008,.016,.01,-.01,-.012][n]));put(cur,0,0,0,e.dx);g.restore();
  if(q>0){const v=g.createRadialGradient(540,900,600,540,960,1250);v.addColorStop(0,'#0000');v.addColorStop(1,`rgba(4,7,16,${.6*q})`);g.fillStyle=v;g.fillRect(0,0,W,H)}};
 return{async draw(g,t,bmp,speakerAt){
  let i=last;while(i>0&&t<SC[i].t0)i--;for(const k of caches.keys())if(k<i-1||k>i)caches.delete(k);const s=SC[i],p=i?clamp((t-s.t0)/s.dur):1;
  let sx=0,sy=0,z=i?0:.06*(1-ease.out5(clamp(t/.5)));for(const h of hits){const d=t-h;if(d>=0&&d<.4){const e=Math.exp(-d*13);sx+=Math.sin(d*92+h*7)*7*e;sy+=Math.cos(d*80+h*3)*11*e;z+=.011*e}}
  const zoom=1.014+z+.022*clamp((t-s.t0)/2.4);
  if(i===last&&hasWall&&p>=1&&t>q0){const st=await gallery(speakerAt),b=await speakerAt(t);return wallView(g,i,{v:1,dx:0},ease.inOut(clamp((t-q0)/(q1-q0))),zoom,sx,sy,sheet(i,t,b,0),null,st)}
  if(p<1&&s.trans==='pan'){const f=v=>ease.inOut(clamp(v));return wallView(g,i,{v:f(p),dx:GX*(f(p+.014)-f(p-.014))},0,zoom,sx,sy,sheet(i,t,bmp,0),sheet(i-1,t,bmp,1))}
  g.save();g.translate(540+sx,960+sy);g.scale(zoom,zoom);g.translate(-540,-960);if(p>=1)g.drawImage(sheet(i,t,bmp,0),0,0);else{const a=sheet(i-1,t,bmp,1),b=sheet(i,t,bmp,0);T[s.trans](g,a,b,p)}g.restore()
 }}
}
