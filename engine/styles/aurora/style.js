// aurora: a folded ribbon of light around the speaker, and real glass that carries the words.
import{W,H,clamp,lerp,prog,ease,layer,setFont}from'../../core/core.js';
import{makeGL,distance,F}from'./gl.js';
export const fonts={AuroraBase:'inter-tight-var.ttf'};
export const layouts={
 weave:{use:'one huge word standing behind the speaker, ribbon winding around both; for a key figure or a strong short word',big:[1,1],small:6,maxLen:9},
 lens:{use:'a round lens magnifies one word in front of the chest; for something to look at closely',big:[1,1],small:5,maxLen:9},
 bar:{use:'a frosted bar across the full width carries one word; takes very long words',big:[1,1],small:6,maxLen:18},
 reeded:{use:'speaker at one side, a tall ribbed pane at the other, words in front of it; for a turn in the argument or a longer phrase',big:[0,2],small:7,maxLen:12},
 letters:{use:'one word as solid glass letters full of ribbon light; for the payoff word',big:[1,1],small:6,maxLen:10},
 doorway:{use:'speaker steps out of a tall frosted doorway with the words on it; for an entrance, a name, a title',big:[1,2],small:6,maxLen:13},
 slabs:{use:'thin slabs stacked in depth, one line of the sentence on each; for a sentence that builds up',big:[0,2],small:7,maxLen:12},
 macro:{use:'no speaker: a close look at the ribbon through a tall ribbed pane, words very large; for a statement or a pause',big:[0,2],small:7,maxLen:16},
 close:{use:'large speaker, plain large caption on one thin plate; for linking phrases without a key word',big:[0,0],small:7,maxLen:0}};
export const fullCaptions=true;
export const transitions=['silk','reeded','lens','frost','slabs','louvre'];
const FONT='AuroraVar',MODE={silk:1,reeded:2,lens:3,frost:4,slabs:5,louvre:6},INK=[.965,1,.985];
const smooth=p=>p*p*(3-2*p),spring=p=>ease.spring(p,.95,5.2);
const rot=(ya=0,pi=0,ro=0)=>{const a=Math.cos(ya),b=Math.sin(ya),c=Math.cos(pi),d=Math.sin(pi),e=Math.cos(ro),f=Math.sin(ro);
 const ax=[a,0,b],ay=[b*d,c,-a*d],az=[-b*c,d,a*c];return[...ax.map((v,i)=>v*e+ay[i]*f),...ay.map((v,i)=>v*e-ax[i]*f),...az]};
const clean=w=>w.w.replace(/[.,;:]+$/,'');
export async function create({subject:S,plan}){
 const ff=new FontFace(FONT,`url(${new URL("../../fonts/inter-tight-var.ttf",import.meta.url).href})`,{weight:'100 900'});await ff.load();document.fonts.add(ff);
 const gl=makeGL(),scenes=plan.scenes,[,m]=layer(8,8),font=(g,s,wt,tr=0)=>{setFont(g,FONT,s,tr);g.font=`${wt} ${s}px "${FONT}"`};
 const face=S.headCx>S.w/2?-1:1; // the side the speaker leans to; free space is opened there

 // ---- type: runs of small words wrap, big words get their own line and are fitted to the box
 const PAD=30;
 function label(words,{w=940,big=300,small=66,align='c',bigW=640,smallW=560,maxH=9999}){
  const lines=[];let run=[];const flush=()=>{if(!run.length)return;let sz=small;const wrap=()=>{font(m,sz,smallW,-.022);const sp=m.measureText(' ').width+sz*.03,o=[];let l=[],x=0;for(const q of run){const a=m.measureText(q.w).width;if(l.length&&x+a>w){o.push({l,x:x-sp});l=[];x=0}l.push({q,x,a});x+=a+sp}o.push({l,x:x-sp});return o};
    let o=wrap();if(o.length>1&&o.at(-1).l.length===1&&run.length>2){const keep=w,tot=o.reduce((a,b)=>a+b.x,0);w=Math.min(w,Math.max(tot/o.length*1.18,...o.map(l=>Math.max(...l.l.map(z=>z.a)))));const p=wrap();if(p.length<=o.length)o=p;w=keep}
    while(o.some(l=>l.x>w)&&sz>30){sz*=.94;o=wrap()}
    for(const l of o)lines.push({...l,sz,wt:smallW,tr:-.022,up:sz*.80,dn:sz*.26,gap:sz*.10});run=[]};
  for(const q of words){if(!q.big){run.push(q);continue}flush();const tx=clean(q);let sz=big;font(m,sz,bigW,-.045);let k=m.measureText(tx).width;sz=Math.min(sz,sz*w/k);font(m,sz,bigW,-.045);const b=m.measureText(tx);
   lines.push({l:[{q,x:0,a:b.width,tx}],x:b.width,sz,wt:bigW,tr:-.045,up:b.actualBoundingBoxAscent+4,dn:Math.max(b.actualBoundingBoxDescent,2)+4,gap:Math.max(16,sz*.09),big:1})}flush();
  let hh=lines.reduce((a,l)=>a+l.up+l.dn,0)+lines.slice(1).reduce((a,l,i)=>a+Math.max(l.gap,lines[i].gap),0);const k=Math.min(1,maxH/hh);if(k<1)for(const l of lines){for(const n of['sz','up','dn','gap','x'])l[n]*=k;l.l.forEach(z=>{z.x*=k;z.a*=k})}
  const cw=Math.ceil(Math.max(...lines.map(l=>l.x))+PAD*2);let y=PAD;const rects=[],at=[];lines.forEach((l,i)=>{if(i)y+=Math.max(l.gap,lines[i-1].gap);l.y=y+l.up;y+=l.up+l.dn});const ch=Math.ceil(y+PAD),[c,g]=layer(cw,ch);g.fillStyle='#fff';
  lines.forEach((l,i)=>{font(g,l.sz,l.wt,l.tr);const x0=align==='l'?PAD:align==='r'?cw-PAD-l.x:(cw-l.x)/2,top=i?(lines[i-1].y+lines[i-1].dn+l.y-l.up)/2:0,bot=lines[i+1]?(l.y+l.dn+lines[i+1].y-lines[i+1].up)/2:ch;
   for(const z of l.l){const tx=z.tx??z.q.w;g.fillText(tx,x0+z.x,l.y);rects.push([x0+z.x,top,x0+z.x+z.a+l.sz*l.tr,bot]);at.push(z.q.at)}});
  return{cv:c,w:cw,h:ch,rects,at,tex:gl.upload(c),lines}}
 const labU=(L,t)=>L?{lab:L.tex,ls:[L.w,L.h],wr:L.rects.flat().concat(Array(32-L.rects.length*4).fill(0)),wa:Array.from({length:8},(_,i)=>i<L.at.length?prog(t,L.at[i],.28):0),wn:L.at.length}:{wn:0};
 function glyph(word,{w=960,big=420}){const tx=clean(word);let sz=big;font(m,sz,760,-.02);sz=Math.min(sz,sz*w/m.measureText(tx).width);font(m,sz,760,-.02);const b=m.measureText(tx),p=60,cw=Math.ceil(b.width+p*2),ch=Math.ceil(b.actualBoundingBoxAscent+b.actualBoundingBoxDescent+p*2),q=.5,[c,g]=layer(Math.ceil(cw*q),Math.ceil(ch*q));
  g.scale(q,q);font(g,sz,760,-.02);g.fillStyle='#fff';g.fillText(tx,p,p+b.actualBoundingBoxAscent);return{w:cw,h:ch,sz,sdf:gl.field(distance(c,1/q),c.width,c.height)}}

 // ---- speaker: sized so the body always reaches the bottom of the frame
 const stand=(top,cx=540,k0=0)=>{const k=Math.max(k0,(H+14-top)/(S.h-S.headTop)),x=cx-S.headCx*k,y=top-S.headTop*k;return{k,rect:[x,y,S.w*k,S.h*k],chin:y+(S.headTop+(S.shoulderY-S.headTop)*.88)*k,cx,top,head:S.headW*k}};
 const P=(...a)=>a,mir=pts=>pts.map(p=>[W-p[0],p[1],p[2],p[3],Math.PI-p[4]]);
 // depth order: back ribbon, back items, speaker, front ribbon, front items
 const split=s=>{const a=s.words.findIndex(w=>w.big),z=s.words.findLastIndex(w=>w.big);return{pre:s.words.slice(0,a),mid:s.words.slice(a,z+1),post:s.words.slice(z+1)}};
 const enter=(s,t,d=0,l=.75)=>spring(prog(t,s.t0+d,l));
 const B={
  weave(s){const{pre,mid,post}=split(s),sp=stand(690),L=label(mid,{w:955,big:470,bigW:700,maxH:430}),A=pre.length&&label(pre,{w:900,small:76}),C=post.length&&label(post,{w:900,small:82});
   const bot=sp.top+(L.w>sp.head*1.7?62:6),cy=bot-L.h/2+PAD;const top=cy-L.h/2+PAD;
   return{sp,low:.6,pool:[540,560],items:[{k:'text',L,layer:0,at:(t)=>({c:[540,cy+(1-enter(s,t))*90,170]}),shade:.3},A&&{k:'text',L:A,layer:1,at:()=>({c:[540,Math.max(150+A.h/2,top-A.h/2+4),0]})},C&&{k:'text',L:C,layer:1,at:()=>({c:[540,1560-C.h/2+40,-60]}),shade:.9}],
    rib:[{pts:[P(-700,1500,500,230,.5),P(-250,1150,480,240,.9),P(330,640,430,250,1.7),P(950,430,330,270,2.7),P(1330,980,0,240,3.3),P(900,1500,-420,210,4.1),P(260,1500,-440,200,4.9),P(-500,1180,-260,230,5.4)],hue:.52,span:.95,seed:1.3,gain:.95}]}},
  lens(s){const sp=stand(300),L=label(s.words,{w:610,big:260,small:62,maxH:470}),R=385,cy=1375;
   return{sp,pool:[540,1100],items:[{k:'glass',L,layer:1,at:t=>{const e=enter(s,t,0,.8),q=t-s.t0;return{c:[540+face*(1-e)*760+8*Math.sin(q*1.3),cy-(1-e)*120,-150],a:[face*(.30*(1-e)-.10+.05*Math.sin(q*.9)),.06,0]}},hs:[R,R],rad:R,bw:58,T:34,frost:.62,refr:120,mag:.62,textz:20,tint:[.27,.43,.415],add:[.006,.018,.017],shadow:.62}],
    rib:[{pts:[P(1500,300,420,240,.4),P(1150,420,420,250,.8),P(600,520,430,270,1.6),P(-80,800,260,260,2.5),P(-160,1250,-120,220,3.1),P(330,1640,-330,210,3.9),P(960,1560,-330,220,4.6),P(1500,1200,-200,240,5.1)],hue:.45,span:.9,seed:4.1,gain:.95}]}},
  bar(s){const{pre,mid,post}=split(s),sp=stand(330),L=label(mid,{w:890,big:300,maxH:250}),h=Math.max(230,L.h+34),cy=1370,A=pre.length&&label(pre,{w:900,small:74}),C=post.length&&label(post,{w:900,small:74});
   return{sp,pool:[540,700],items:[{k:'glass',L,layer:1,at:t=>{const e=enter(s,t,Math.max(0,mid[0].at-s.t0-.42),.7),q=t-s.t0;return{c:[540-face*(1-e)*1250,cy,-120],a:[face*.05*Math.cos(q*.8),-.05+.03*Math.sin(q),0]}},hs:[690,h/2],rad:34,bw:34,T:60,frost:.94,refr:80,textz:24,tint:[.23,.40,.385],add:[.005,.016,.016],shadow:.6},
     A&&{k:'text',L:A,layer:1,at:()=>({c:[540,cy-h/2-A.h/2+4,-60]}),shade:.95},C&&{k:'text',L:C,layer:1,at:()=>({c:[540,cy+h/2+C.h/2-2,-60]}),shade:.95}],
    rib:[{pts:[P(-600,300,300,230,.2),P(-200,420,380,250,.6),P(360,330,430,280,1.4),P(980,520,360,270,2.3),P(1240,1000,120,230,3.),P(800,1420,-60,220,3.6),P(200,1500,-60,220,4.4),P(-500,1700,-60,240,5.)],hue:.36,span:.8,seed:2.2,gain:.95}]}},
  reeded(s){const sd=face,sp=stand(400,540-sd*190),pane=540+sd*365,L=label(s.words,{w:840,big:250,small:84,maxH:520}),cy=1330;
   return{sp,pool:[pane,800],items:[{k:'glass',layer:1,at:t=>{const e=enter(s,t,0,.85),q=t-s.t0;return{c:[pane+sd*(1-e)*760,900,-60],a:[sd*(.24-.04*Math.sin(q*.8)),0,0]}},hs:[262,770],rad:22,bw:20,T:44,frost:.10,refr:40,rib:66,tint:[.74,.90,.87],add:[.002,.009,.009],shadow:.5},
     {k:'text',L,layer:1,at:t=>({c:[540,cy,-190]}),shade:1}],
    rib:(q=>[{pts:sd>0?q:mir(q),hue:.60,span:.85,seed:5.5,gain:1.0}])([P(1500,1700,300,240,.4),P(1200,1300,340,250,.9),P(820,820,340,280,1.6),P(960,300,360,280,2.4),P(420,180,420,260,3.1),P(-60,560,330,250,3.8),P(-60,1150,-100,220,4.4),P(-500,1700,-300,240,5.)])}},
  letters(s){const{pre,mid,post}=split(s),sp=stand(250),K=glyph(mid[0],{w:890,big:420}),cy=1370,gh=K.h-120,A=pre.length&&label(pre,{w:900,small:78}),C=post.length&&label(post,{w:900,small:78}),at=mid[0].at;
   return{sp,pool:[540,1250],items:[A&&{k:'text',L:A,layer:1,at:()=>({c:[540,cy-gh/2-A.h/2-4,-70]}),shade:1},
     {k:'glass',K,layer:1,at:t=>{const p=prog(t,Math.max(s.t0,at-.05),.75),e=spring(p),q=t-at;return{c:[540,cy+(1-e)*170,-110],a:[.16*Math.sin(q*1.1-.4)*face,(1-e)*-.9+.04,0],alpha:clamp(p*7)}},hs:[K.w/2,K.h/2],bw:Math.max(9,K.sz*.05),T:K.sz*.11,frost:.45,refr:K.sz*.24,tint:[.55,.72,.68],add:[.02,.05,.045],shadow:.62,lit:1},
     C&&{k:'text',L:C,layer:1,at:()=>({c:[540,cy+gh/2+C.h/2+10,-70]}),shade:1}],
    low:.30,rib:[{pts:[P(-600,700,360,230,.3),P(-240,460,420,250,.8),P(420,300,430,260,1.5),P(1050,520,330,260,2.3),P(1250,1020,60,250,2.9),P(840,1390,-70,270,3.6),P(260,1350,-70,280,4.2),P(-600,1330,-60,260,4.7)],hue:.62,span:.8,seed:7.7,gain:1.05}]}},
  doorway(s){const{mid}=split(s),post=split(s).post,sp=stand(790),L=label(s.words.filter(w=>!post.includes(w)),{w:790,big:270,small:74,maxH:430}),C=post.length&&label(post,{w:900,small:80});const top=205,bot=sp.top-6,cy=1010,hh=850,yL=lerp(top,bot,.54);
   const lab={...L};return{sp,pool:[540,900],items:[{k:'glass',layer:0,at:t=>{const e=enter(s,t,0,.9),q=t-s.t0;return{c:[540,cy,230-(1-e)*200],a:[face*(.05+.05*Math.sin(q*.7)+(1-e)*.7),0,0]}},hs:[505,hh],rad:220,bw:40,T:70,frost:.97,refr:90,tint:[.50,.68,.66],add:[.004,.014,.015],shadow:.5,blur:2.6},
     {k:'text',L:lab,layer:0,at:()=>({c:[540,yL,130]}),shade:.65},C&&{k:'text',L:C,layer:1,at:()=>({c:[540,1590-C.h/2,-60]}),shade:1}],
    rib:[{pts:[P(-500,1700,600,280,.3),P(-100,1350,620,300,.9),P(700,1000,640,330,1.7),P(620,520,640,320,2.5),P(100,260,620,300,3.2),P(-250,700,300,240,3.8),P(-60,1350,-260,200,4.5),P(700,1900,-420,220,5.2)],hue:.48,span:.95,seed:9.2,gain:1.1}]}},
  slabs(s){const sp=stand(300),G=[];let run=[];const n0=s.smallWords.length,per=n0<=2?2:n0<=6?Math.ceil(n0/Math.ceil(n0/3)):4;for(const w of s.words){if(w.big){if(run.length)G.push(run);G.push([w]);run=[]}else{run.push(w);if(run.length>=per){G.push(run);run=[]}}}if(run.length)G.push(run);
   while(G.length>4){let b=-1,bs=99;for(let i=0;i+1<G.length;i++)if(!G[i][0].big&&!G[i+1][0].big&&G[i].length+G[i+1].length<bs){bs=G[i].length+G[i+1].length;b=i}if(b<0)break;G.splice(b,2,[...G[b],...G[b+1]])}
   const Ls=G.map(g=>label(g,{w:820,big:190,small:G.length<3?92:80,maxH:210})),hs=Ls.map(L=>Math.max(118,L.h+2)),gap=20,tot=hs.reduce((a,b)=>a+b+gap,-gap);let y=Math.max(1010,1370-tot/2);const k=Math.min(1,690/tot);
   return{sp,pool:[540,1200],items:Ls.map((L,i)=>{const cy=y+hs[i]/2,h=hs[i],sg=i%2?1:-1;y+=(h+gap)*k;const first=L.at[0];return{k:'glass',L,layer:1,at:t=>{const e=spring(prog(t,Math.max(s.t0,first-.22),.7)),q=t-s.t0;return{c:[540+sg*face*(Math.max(20,Math.min(90,(860-L.w)/2))+(1-e)*420),cy+(1-e)*60,-40-i*62],a:[sg*face*(.17+(1-e)*.6)+.03*Math.sin(q+i),-.04,0],alpha:clamp(prog(t,Math.max(s.t0,first-.22),.16))}},hs:[Math.max(300,L.w/2+26),h/2],rad:26,bw:20,T:30,frost:.86,refr:50,textz:12,tint:[.23,.40,.385],add:[.006,.017,.017],shadow:.55}}),
    rib:[{pts:[P(1500,1500,200,230,.4),P(1250,1000,330,240,.8),P(900,500,420,260,1.5),P(300,330,430,270,2.3),P(-140,700,330,250,3.),P(-60,1300,0,220,3.7),P(560,1720,-100,230,4.3),P(1500,1700,-200,240,5.)],hue:.40,span:.85,seed:3.4,gain:.95}]}},
  macro(s){const L=label(s.words,{w:840,big:330,small:104,maxH:900}),cy=900;
   return{sp:null,pool:[540,900],items:[{k:'glass',layer:1,at:t=>{const e=enter(s,t,0,.9),q=t-s.t0;return{c:[540-face*(230+(1-e)*600)+face*q*22,960,60],a:[face*(-.20+.05*Math.sin(q)),0,0]}},hs:[330,1240],rad:20,bw:22,T:60,frost:.12,refr:50,rib:94,tint:[.80,.94,.9],add:[.002,.008,.008],shadow:.55},
     {k:'text',L,layer:1,at:t=>({c:[540,cy,-140]}),shade:.95}],
    rib:[{pts:[P(-900,1900,-60,420,.3),P(-300,1650,-80,430,.8),P(500,1350,-90,470,1.5),P(900,900,-90,480,2.2),P(420,520,-90,470,2.9),P(200,250,-90,440,3.5),P(900,-50,-60,420,4.2),P(1800,-300,-50,400,4.8)].map(p=>[p[0],p[1],p[2]+260,p[3],p[4]]),hue:.55,span:.9,seed:6.1,gain:.85}]}},
  close(s){const sp=stand(300),L=label(s.words,{w:800,small:92}),h=L.h+40,cy=1400;
   return{sp,pool:[540,700],items:[{k:'glass',L,layer:1,at:t=>{const e=enter(s,t,0,.75),q=t-s.t0;return{c:[540,cy+(1-e)*260,-120],a:[face*(.07*Math.cos(q*.8)),-.05+(1-e)*-.7,0],alpha:clamp(prog(t,s.t0,.14))}},hs:[L.w/2+34,h/2],rad:44,bw:32,T:42,frost:.9,refr:70,textz:14,tint:[.23,.40,.385],add:[.006,.017,.017],shadow:.6}],
    rib:[{pts:[P(-600,900,300,230,.4),P(-250,600,400,250,.9),P(260,250,430,260,1.6),P(850,360,420,260,2.4),P(1200,800,300,240,3.),P(1050,1300,-150,220,3.7),P(500,1690,-300,210,4.3),P(-400,1750,-300,230,5.)],hue:.40,span:.8,seed:8.3,gain:.95}]}}};
 const live=new Map();
 const get=n=>{for(const[k,v]of live)if(k<n-1||k>n+1){live.delete(k);gl.free(...v.items.flatMap(i=>[i.L?.tex,i.K?.sdf]))}if(!live.has(n)){const b=B[scenes[n].layout](scenes[n]);b.items=b.items.filter(Boolean);live.set(n,b)}return live.get(n)};
 const camera=(s,t)=>{const q=t-s.t0,d=s.out-s.t0,sg=s.n%2?1:-1;return[sg*(32*Math.cos(q*.75)),18*Math.sin(q*.6+s.n),1.0+.045*smooth(clamp(q/Math.max(1.6,d)))+(s.n?0:.05*(1-ease.out5(prog(t,0,1))))]};
 const bounds=(c,R,hs,T,cam,pad)=>{let b=[1e9,1e9,-1e9,-1e9];for(const x of[-1,1])for(const y of[-1,1])for(const z of T?[0,T]:[0]){const l=[x*(hs[0]+pad),y*(hs[1]+pad),z],p=[0,1,2].map(i=>c[i]+R[i]*l[0]+R[3+i]*l[1]+R[6+i]*l[2]),k=F/(F+p[2])*cam[2],X=540+(p[0]-540-cam[0])*k,Y=960+(p[1]-960-cam[1])*k;b=[Math.min(b[0],X),Math.min(b[1],Y),Math.max(b[2],X),Math.max(b[3],Y)]}return b};
 function item(k,i,t,cam){const a=i.at(t),al=a.alpha??1;if(al<=0)return;const R=rot(...(a.a||[]));if(i.k==='text'){const L=i.L;if(!L.at.some(x=>t>x))return;gl.text(k,{cam,C:a.c,R,ink:INK,shade:i.shade??.7,alpha:al,...labU(L,t)},bounds(a.c,R,[L.w/2,L.h/2],0,cam,4));return}
  gl.glass(k,{cam,C:a.c,R,kind:i.K?1:0,sdf:i.K?.sdf,ss:i.K?[i.K.w,i.K.h]:[1,1],hs:i.hs,rad:i.rad||0,bw:i.bw,T:i.T,frost:i.frost,refr:i.refr,rib:i.rib||0,mag:i.mag||1,sweep:Math.sin(t*.8+cam[0]*.02)*.8+(a.a?.[0]||0)*2,alpha:al,shadow:i.shadow,lit:i.lit??1,textz:i.textz||0,tint:i.tint,add:i.add,blur:i.blur,...labU(i.L,t)},bounds(a.c,R,i.hs,i.T,cam,i.K?60:135),i.layer)}
 function scene(k,s,t){const b=get(s.n),cam=camera(s,t),gain=s.n?1:.35+.65*ease.out3(prog(t,0,.7));
  gl.ribbons(b.rib.map(r=>({...r,gain:r.gain*gain})),cam,t+s.n*3.7);gl.back(k,{cam,t,seed:s.n*1.7,gain:1,pool:b.pool});b.items.filter(i=>!i.layer).forEach(i=>item(k,i,t,cam));
  if(b.sp){const z=cam[2],r=b.sp.rect,x=540+(r[0]-540-cam[0])*z,y=960+(r[1]-960-cam[1])*z;gl.person(k,{rect:[x,y,r[2]*z,r[3]*z],ts:[S.w,S.h],fade:[1560,1905],low:b.low??.42,key:s.n?.92:.92*(.5+.5*prog(t,0,.5))})}
  gl.front(k,b.front??1);gl.dust(k,{cam,t,seed:s.n+1});b.items.filter(i=>i.layer).forEach(i=>item(k,i,t,cam))}
 const sheet=(p,dir,t)=>{const l=Math.hypot(dir,.42),n=[dir/l,.42/l],P0=lerp(-1250,1250,p);return[{pts:[-1900,-1350,-800,-260,280,820,1360,1900].map((y,i)=>{const d=P0+70*Math.sin(y*.004+p*4);return[540-n[1]*y+n[0]*d,960+n[0]*y+n[1]*d,-420,300,i*.55+p*2.2]}),hue:.5,span:1,seed:2.5,pleat:1.1,gain:1.15,soft:1}]};
 return{draw(g,t,speaker){let n=scenes.length-1;while(n>0&&t<scenes[n].t0)n--;const s=scenes[n],mixing=n>0&&t<s.in;gl.speaker(speaker);
   if(mixing){const p=prog(t,s.t0,s.dur),dir=n%2?1:-1,mode=MODE[s.trans];scene(0,scenes[n-1],t);scene(1,s,t);const q=mode===2?p:mode===1?lerp(p,smooth(p),.5):mode===6?p:smooth(p);if(mode===1)gl.ribbons(sheet(q,dir,t),[0,0,1],t);gl.post(0,1,{mode,p:q,dir,t,fo:[540,mode===3?1000:900]})}
   else{scene(0,s,t);gl.post(0,0,{mode:0,p:0,dir:1,t,fo:[540,900]})}
   g.drawImage(gl.cv,0,0)}}}
