// PAPERCRAFT: a hand-cut paper theatre around a full-colour speaker. Pure function of time.
// scene.options (all optional): world: any name in worlds.js (hills sea town night garden mountains clouds book road theatre; only by name: palace party),
//   tone: 'day'|'dusk'|'storm' (palace), side: 'left'|'right'|'center' (where the speaker stands), crown: 1|2 (paper crowns on plinths),
//   compare: [wordA, wordB] = two spoken numbers drawn as paper towers in their true ratio, falls: word index at which the palace folds down, wave: true (ground letters dance)
import{W,H,clamp,lerp,ease,rng,layer}from'../../core/core.js';
import{C,mix,texture,trace,facet,area,toPath,sprite,put,letters,strip,textW,inkBox}from'./paper.js';
import*as S from'./props.js';
import{worlds,CYCLE,INSET,INK}from'./worlds.js';
export const fonts={PaperSerif:'fraunces-700.ttf'};
export const layouts={
 stage:{use:'one key word stands on the front hill under a mid-size speaker, lead-in words above them. The default. Good with options.crown or options.world',big:[1,1],small:6,maxLen:12},
 strings:{use:'one word hangs from strings above the head, any length up to 15 letters',big:[1,1],small:6,maxLen:15},
 plinth:{use:'a short word stands on a paper plinth beside the speaker',big:[1,1],small:6,maxLen:7},
 giant:{use:'a number or very short word as big as the frame, half behind the head',big:[1,1],small:5,maxLen:5},
 sign:{use:'close shot, the sentence is on a paper sign planted in front. Long words fit',big:[1,1],small:6,maxLen:15},
 wide:{use:'small speaker in a big landscape, the word fills the sky. Also takes options.compare for two number towers',big:[1,1],small:6,maxLen:15},
 strips:{use:'closest shot, no big word: every word is a torn strip on the front hill',big:[0,0],small:7},
 split:{use:'two key words: the first in the sky, the second on the front hill',big:[2,2],small:5,maxLen:13},
 stack:{use:'two key words stacked above the head. A strong ending',big:[2,2],small:6,maxLen:15}};
export const transitions=['page','wipe','fold','slats','wipeUp','tear'];
const PI=Math.PI,step=(t,f=12)=>Math.floor(t*f+1e-4)/f;

export async function create({words,subject,clip,plan}){
const SC=plan.scenes.map((s,i)=>({...s,D:s.dur,stop:s.out,a0:i?s.t0+s.dur*(s.trans==='fold'?.32:.38):-.42}));
const wt=i=>Math.max(0,words[i].s-.06),grain=texture();

// ---------------------------------------------------------------- speaker as a scissor-cut photo
const cuts=new Map();
async function cutline(t,at){const n=Math.min(subject.count-1,Math.floor(t*subject.fps+.001)),k=n>>1;if(cuts.has(k))return cuts.get(k);
 const q=.25,M=14,w=Math.ceil(subject.w*q)+M*2,h=Math.ceil(subject.h*q)+M*2,[a,g]=layer(w,h);for(const j of[k*2,k*2+1]){const b=await at((Math.min(j,subject.count-1)+.5)/subject.fps);g.drawImage(b,M,M,subject.w*q,subject.h*q)}
 const[b,z]=layer(w,h);for(let i=0;i<10;i++)z.drawImage(a,Math.cos(i*PI/5)*4,Math.sin(i*PI/5)*4);const[c,y]=layer(w,h);y.filter='blur(2.4px)';y.drawImage(b,0,0);y.drawImage(b,0,0);
 const d=y.getImageData(0,0,w,h).data,f=new Float32Array(w*h);for(let i=0;i<f.length;i++)f[i]=d[i*4+3];
 const ls=trace(f,w,h,128).filter(l=>-area(l)>350).map(l=>facet(l.map(([x,y])=>[(x-M+.5)/q,(y-M+.5)/q]),3.2));const path=toPath(ls);
 const[s,x]=layer(w+40,h+40);x.translate(20+M,20+M);x.scale(q,q);x.fillStyle='#24091f';x.filter='blur(9px)';x.globalAlpha=.62;x.fill(path);x.filter='blur(2.5px)';x.globalAlpha=.45;x.fill(path);
 const r={path,s,o:20+M};cuts.set(k,r);if(cuts.size>6)cuts.delete(cuts.keys().next().value);return r}
function drawSpeaker(g,bmp,cut,p){g.save();g.translate(p.x,p.y);g.rotate(p.rot||0);g.scale(p.s,p.s);g.translate(-subject.headCx,-subject.bottom);const q=4;
 g.drawImage(cut.s,-cut.o*q+20,-cut.o*q+24,cut.s.width*q,cut.s.height*q);
 for(let i=7;i>0;i-=1.4){g.save();g.translate(i*.62,i);g.fillStyle=i>3?'#a98768':'#cbb08c';g.fill(cut.path);g.restore()}
 g.save();g.clip(cut.path);g.fillStyle='#f7ecda';g.fillRect(-40,-40,subject.w+80,subject.h+80);g.globalAlpha=.6;g.globalCompositeOperation='hard-light';g.drawImage(grain,0,0,1240,1024);g.globalCompositeOperation='source-over';g.globalAlpha=1;
 g.drawImage(bmp,0,0);g.globalAlpha=.08;g.globalCompositeOperation='hard-light';g.drawImage(grain,0,0,1240,1024);g.restore();
 g.save();g.clip(cut.path);g.lineWidth=3;g.strokeStyle='rgba(255,252,240,.8)';g.translate(1.4,1.4);g.stroke(cut.path);g.restore();g.restore()}

// ---------------------------------------------------------------- moving pieces
const HALF=PI/2;let FALL=null;
const spring=(x,d=.62)=>ease.spring(clamp(x/d),1.15,5.2);
// a piece of scenery; base = hinge line. mode: stand | rise | left | right | hang | static. fall = seconds after options.falls
function prop(sp,x,y,o={}){const{d=.6,lift=1,sway=0,rot=0,dur=.62,sc=1,string=0,spin=0,fps=12,drift=0,bob=0}=o,falls=FALL!==null&&o.fall!==undefined?FALL+o.fall:null;return{d,draw(g,c){let{at=0,mode='stand'}=o,dist=o.dist||0,still=mode==='static';if(still&&c.foldIn){mode='rise';dist=700;at=c.foldIn}
 const t=c.ts(fps),e=t-(c.in+at);if(e<0&&mode!=='static')return;const k=mode==='static'?1:spring(e+1/fps,dur);let X=x+Math.sin(t*.55+x*.013)*drift,Y=y+Math.sin(t*1.25+x*.02)*bob,R=rot+spin*t+Math.sin(t*1.7+x*.01)*sway,F=0,L=lift;const out=c.out(still?.7:o.delay||0);
 if(mode==='stand'){F=HALF*(1-k)+HALF*ease.in3(out)}else if(mode==='rise')Y+=(1-k)*(dist||500)+ease.in3(out)*(dist||500);else if(mode==='left')X-=(1-k)*(dist||700)+ease.in3(out)*(dist||700);else if(mode==='right')X+=(1-k)*(dist||700)+ease.in3(out)*(dist||700);else if(mode==='hang')Y-=(1-k)*(dist||900)+ease.in3(out)*(dist||900);else if(out)Y+=ease.in3(out)*(o.down??700);
 if(falls!==null){const q=clamp((step(c.t,15)-falls)/.5);F=Math.min(HALF,F+HALF*ease.in3(q))}
 if(string){const py=-80;g.save();g.translate(X,py);g.rotate(R);str(g,0,0,0,Y-py+string);put(g,sp,0,Y-py,{sc,lift:L});g.restore()}else put(g,sp,X,Y,{rot:R,sc,fold:F,lift:L})}}}
function str(g,x0,y0,x1,y1){g.save();g.lineWidth=2.5;g.strokeStyle='rgba(36,9,31,.28)';g.beginPath();g.moveTo(x0+7,y0+9);g.lineTo(x1+7,y1+9);g.stroke();g.strokeStyle='#e9d9bd';g.lineWidth=3;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.strokeStyle='rgba(76,39,71,.5)';g.lineWidth=1;g.beginPath();g.moveTo(x0+1.2,y0);g.lineTo(x1+1.2,y1);g.stroke();g.restore()}
function big(L,cx,y,o={}){const{at,mode='stand',d=1.05,stag=.03,lift=1.3,arc=0,wave=0,dur=o.mode==='hang'?.42:.55,early=0}=o;return{d,big:1,draw(g,c){const n=L.ls.length,t=c.ts(25);
 for(const F of[0,1])for(const l of L.ls){const S2=F?l.face:l.sp;const e=t-(at-early+l.i*stag);if(e<0)continue;const k=spring(e+.04,dur),out=clamp(c.out(0)*1.3-l.i*.02),u=n>1?l.i/(n-1)*2-1:0,X=cx+l.x,Y=y+l.y+l.dy+arc*u*u,idle=c.ts(8);
  if(mode==='hang'){const sw=.045*Math.exp(-2.6*e)*Math.sin(e*8+l.i*.7)+Math.sin(idle*1.5+l.i*1.3)*.006,top=-90,yy=Y-(1-k)*(Y+300)-ease.in3(out)*(Y+300);g.save();g.translate(X,top);g.rotate(sw);const off=l.h*.06;if(!F)str(g,0,0,0,yy-l.h+L.size*.12-top);put(g,S2,0,yy-top,{rot:l.rot,lift});g.restore();continue}
  if(mode==='slot'){put(g,S2,X,Y+(1-k)*(l.h+60)+ease.in3(out)*(l.h+80),{rot:l.rot,lift});continue}
  if(mode==='drop'){const q=clamp(e/.2),z=1+.55*(1-ease.out3(q)),b=e>.2?Math.exp(-9*(e-.2))*Math.sin((e-.2)*26)*.035:0;put(g,S2,X,Y-ease.in3(out)*0,{rot:l.rot+(1-q)*.18*(l.i%2?1:-1),sc:z+b,lift:lift+4*(1-q),alpha:clamp(q*5),fold:HALF*ease.in3(out)});continue}
  const w=wave?Math.max(0,Math.sin(idle*5-l.i*.8))*wave:0;put(g,S2,X,Y-w,{rot:l.rot,fold:HALF*(1-k)+HALF*ease.in3(out),lift})}}}}
// ---------------------------------------------------------------- text flow: rows in reading order, measured and fitted to a box
function flow(list,box,o={}){const{cap=84,big:bm=300,maxW=940,al='bottom',cols=[C.terra],mode='stand',d=.7,seed=3,stag=.03,lift=2,dur=.55,wave=0,arc=0}=o,rows=[];if(!list.length)return{items:[],y0:box.y0,y1:box.y0,bigY1:0,none:1};
 for(const w of list){const r=rows.at(-1);if(w.big)rows.push({big:w});else if(r&&r.caps)r.caps.push(w);else rows.push({caps:[w]})}
 const h=box.y1-box.y0,wd=(s,z)=>textW(s,z)+z*.6;let k=1,tot;
 for(;;k*=.94){const cz=cap*Math.max(.7,Math.sqrt(k));tot=0;for(const r of rows){if(r.big){const b=inkBox(r.big.w),n=r.big.w.length;r.z=Math.min(bm*k,maxW/(b.w+.015*n+.13));r.a=b.a*r.z+r.z*.06;r.h=r.a+(b.d+.105)*r.z}
   else{let z=cz;for(const w of r.caps)z=Math.min(z,cz*maxW/wd(w.w,cz));const need=r.caps.reduce((a,w)=>a+wd(w.w,z)-z*.2,z*.2),wrap=lim=>{const L=[];let x=1e9;for(const w of r.caps){const q=wd(w.w,z)-z*.2;if(x+q+z*.2>lim){L.push([]);x=0}L.at(-1).push(w);x+=q}return L},n=wrap(maxW).length;let lim=need/n;while(lim<maxW&&wrap(lim).length>n)lim+=z*.15;r.lines=wrap(Math.min(lim,maxW));r.z=z;r.h=r.lines.length*z*1.45}
   tot+=r.h}tot+=(rows.length-1)*cz*.16;if(tot<=h||k<.3){r0=cz*.16;break}}
 let y=al==='bottom'?box.y1-tot:al==='top'?box.y0:(box.y0+box.y1-tot)/2;const y0=y,B=[],K=[];let bigY1=0,j=0;
 for(const r of rows){if(r.big){B.push(big(letters(r.big.w,r.z,{col:cols[j%cols.length],back:cols[j%cols.length]===C.mari?C.night:C.white,seed:seed+j*3+r.big.i,maxW:1e4,thick:Math.min(22,r.z*.045)}),box.x,y+r.a,{at:r.big.at,mode,d,stag:Math.min(stag,.26/r.big.w.length),lift,dur,wave,arc}));bigY1=y+r.h;j++}
  else r.lines.forEach((ln,q)=>{const w=ln.map(a=>wd(a.w,r.z)),sum=w.reduce((a,b)=>a+b,0)-(ln.length-1)*r.z*.2,rn=rng(ln[0].i+5);let x=box.x-sum/2;ln.forEach((a,i)=>{K.push({sp:strip(a.w,r.z,{sd:a.i+3}).sp,x:x+w[i]/2,y:y+(q+.5)*r.z*1.45+(rn()-.5)*r.z*.08,r:(rn()-.5)*.036,t:a.at});x+=w[i]-r.z*.2})});y+=r.h+r0}
 const caps={d:d+.01,draw(g,c){K.forEach((p,i)=>{const e=c.t-p.t;if(e<0)return;const q=clamp(e/.16),b=e>.16?Math.exp(-11*(e-.16))*Math.sin((e-.16)*30)*.05:0,ex=clamp(c.out(0)*1.6-i*.04),u=ease.in3(ex);if(ex>=1)return;put(g,p.sp,p.x-u*900,p.y+(1-ease.out3(q))*-34,{rot:p.r+(1-q)*.12-u*.3,sc:1+.35*(1-ease.out3(q))+b,lift:.8+3*(1-q)+u*3,alpha:clamp(q*4)})})}};
 return{items:[...B,...(K.length?[caps]:[])],y0,y1:y-r0,bigY1}}
let r0=0;
const skyI=(sp,o={})=>({draw(g,c){g.drawImage(sp.c,-80,-80);if(o.after)o.after(g,c)}});
// the body reaches out towards where the speaker faces: leave that side open first
const LOOK=subject.headCx>subject.w/2?1:-1;
const WORLD_INK=INK,WORLD=worlds({prop,skyI,step});
const num=i=>{const m=(words[i]?.w||'').replace(/,(?=\d{3})/g,'').match(/\d+(\.\d+)?/);if(!m)throw Error('options.compare: word '+i+' has no number');return+m[0]};

// ---------------------------------------------------------------- one scene = layout frame + world
function build(s){const o=s.options,n=s.n,name=o.world||(n&&n===SC.length-1?'theatre':CYCLE[n%CYCLE.length]);if(!WORLD[name])throw Error(`scene ${n}: no world "${name}". Use: ${Object.keys(WORLD).join(', ')}`);
 const side={left:-1,right:1,center:0}[o.side]??(n%2?-LOOK:LOOK),ins=INSET[name]||0,maxW=940-ins*2,cmp=o.compare,ly=cmp?'towers':s.layout,g0=WORLD_INK[name];
 const ws=s.words,fb=ws.findIndex(w=>w.big),lb=ws.length-1-[...ws].reverse().findIndex(w=>w.big),pre=fb<0?ws:ws.slice(0,fb),post=fb<0?[]:ws.slice(lb+1);
 // frame: head width, head centre, head top, top of the front ground
 const F={stage:[340,150,pre.length?590:480,2],strings:[325,165,860,2.2],plinth:[350,205,pre.length?600:500,2.15],giant:[305,85,850,2.05],sign:[375,125,pre.length>3?430:400,2.05],wide:[210,225,1090,2.25],strips:[450,165,250,1.98],split:[310,95,740,2.02],stack:[295,110,955,2.15],towers:[240,0,1030,2]}[ly];
 let[hw,off,hy,cr]=F;const sc=hw/subject.headW,hx=540+side*off,crest=hy+hw*cr,bottom=Math.max(crest+100,hy+(subject.bottom-subject.headTop)*sc);hy=bottom-(subject.bottom-subject.headTop)*sc;
 const sky={x:540,y0:ins?170:125,y1:hy-44},gnd={x:540,y0:crest+50,y1:1700},sk={cols:g0.sk,maxW,seed:n+3},gr={cols:g0.gr,maxW,d:1.1,lift:1.3,seed:n+5};let T=null,G=null,extra=[],under=[],g2;
 if(ly==='stage'){T=flow(pre,sky,{...sk,cap:92});G=flow(ws.slice(fb),gnd,{...gr,big:330,cap:104,al:'center',wave:o.wave?16:0})}
 else if(ly==='strings')T=flow(ws,{...sky,y0:sky.y0+20},{...sk,big:340,mode:'hang',cap:88,lift:2.2});
 else if(ly==='plinth'){T=flow(pre,sky,{...sk,cap:92});const px=540-(side||1)*205,top=crest+40;under=[prop(S.plinth(560,700,[C.white,g0.gr[0]===C.terra?C.terra:C.plum,C.cream]),px,top+690,{d:1.1,mode:'rise',at:-.05,dist:700,lift:1.6})];G=flow(ws.slice(fb,lb+1),{x:px,y0:crest-330,y1:top+14},{...gr,cols:[C.terra],maxW:500,big:330});G.bigY1=0;const P2=flow(post,{x:px,y0:top+70,y1:1690},{...gr,maxW:480,al:'top',cap:80});G.items.push(...P2.items);g2=1690}
 else if(ly==='giant'){T=flow(ws.slice(0,lb+1),{...sky,y1:hy+62},{...sk,big:660,stag:.07,dur:.7,maxW:maxW+10});G=flow(post,{...gnd,y0:crest+80},{...gr,al:'center',cap:104})}
 else if(ly==='sign'){const y=crest+8;under=[prop(S.board(1000-ins*2,1690-y,C.cream,200),540,y,{d:1.1,mode:'rise',at:s.trans==='fold'?.12:-.05,dist:800,lift:1.8})];G=flow(ws,{x:540,y0:y+44,y1:1655},{...gr,cols:[C.terra],maxW:880-ins*2,big:270,al:'center',mode:'drop',lift:.9,cap:86});G.bigY1=0;g2=1740}
 else if(ly==='wide')T=flow(ws,{...sky,y0:sky.y0+30,y1:sky.y1-20},{...sk,big:430,al:'center',cap:104});
 else if(ly==='strips')G=flow(ws,gnd,{...gr,cap:122,al:'center'});
 else if(ly==='split'){T=flow(ws.slice(0,lb),sky,{...sk,big:300,cap:84,mode:'hang'});G=flow(ws.slice(lb),{...gnd,y0:crest+40},{...gr,big:290,al:'center',wave:o.wave?16:0})}
 else if(ly==='stack')T=flow(ws,sky,{...sk,big:350,cap:84});
 if(cmp){const[a,b]=cmp,u=num(a),v=num(b),mx=Math.max(u,v),gy=crest+20,full=gy-460,t0=i=>i>=s.words[0].i&&i<=s.words.at(-1).i?wt(i):s.a0+.03;
  extra=[[a,205,u,C.teal,C.deep],[b,875,v,C.terra,C.terra]].map(([i,x,val,c,cl])=>{const hh=full*val/mx,b0=inkBox(words[i].w),z=Math.min(230,345/(b0.w+.2)),L=letters(words[i].w,z,{col:cl,seed:i+6}),sp=S.column(290,hh,c,Math.round(clamp(val/mx*21,4,40))),at=t0(i);return{d:.7,draw(g,q){const e=q.ts(12)-at;if(e<0)return;const k=spring(e+.08,.8),out=ease.in3(q.out(0)),top=gy-hh*k*(1-out);put(g,sp,x,top+hh,{lift:1.6});for(const F of['sp','face'])for(const l of L.ls)put(g,l[F],x+l.x,top+l.y-6,{rot:l.rot,lift:1.2,fold:HALF*(1-spring(e-.1,.6))+HALF*out})}}});
  G=flow(ws.filter(w=>!cmp.includes(w.i)).map(w=>({...w,big:false})),{...gnd,y0:crest+50},{...gr,al:'center',cap:104})}
 const top=T&&!T.none?T.y1:0,L={s:side,hx,hy,hw,crest,fx:side>0?225:side<0?855:180,ex:side>0?1010:side<0?70:930,top,giant:ly==='giant',hor:ly==='giant'?top-34:clamp(hy+hw*1.02,860,crest-70),k:clamp(hw/310,.78,1.25),fh:G&&!G.none?380:600};
 FALL=o.falls!==undefined?wt(o.falls)+.05:null;const w=WORLD[name](L,o),[kind,c1,c2,c3]=w.g;FALL=null;
 if(o.crown){const py=hy+hw*1.12,cw=Math.min(300,300*L.k),ps=(x,a)=>[prop(S.plinth(270*L.k,crest+160-py,[C.white,C.terra,C.cream]),x,crest+160,{d:.9,at:a,lift:1.5}),prop(S.crown(cw),x,py+12,{d:.92,at:a+.12,lift:1.5,dur:.75})];w.near.push(...ps(L.fx-(side?30:0),.14));if(o.crown>1)w.near.push(...ps(side?540+side*425:905,.18))}
 // front ground in two sheets: letters stand between them, their feet tucked behind the second
 const amp={hill:24,wave:15,hedge:20,puff:24,roof:26,snow:24,flat:16}[kind],y2=g2||(G&&G.bigY1?G.bigY1-6:crest+130),lo=G&&G.bigY1?8:14;
 const g1=prop(S.ground(kind,2060-crest,amp,n*7+5,c1,c2,{step:Math.max(110,(y2-crest)*.45)}),540,crest,{d:1.1,fps:25,mode:'static',lift:1.5,drift:kind==='wave'?22:0}),gB=prop(S.ground(kind,2060-y2,lo,n*7+9,c3,null,{tuft:kind==='hill'||kind==='hedge'?9:0}),540,y2,{d:1.1,fps:25,mode:'static',lift:1.2,drift:kind==='wave'?-26:0});
 const gi=G?G.items:[],bigs=gi.filter(x=>x.big),rest=gi.filter(x=>!x.big),tk=T?T.items:[];
 return{sky:w.sky,back:[...w.back,...(ly==='giant'?tk:[]),...extra,...w.near,...(ly==='giant'?[]:tk)],crest,sp:{x:hx,y:bottom,s:sc},front:ly==='plinth'||ly==='sign'?[g1,...under,...bigs,...rest,gB,...w.fg]:[g1,...bigs,gB,...rest,...w.fg]}}

const built=new Map();const get=s=>{if(!built.has(s.n)){built.set(s.n,build(s));for(const k of built.keys())if(k<s.n-1||k>s.n+1)built.delete(k)}return built.get(s.n)};
const ctxOf=(s,t,next)=>({t,in:s.a0,foldIn:s.trans==='fold'?-.3*s.D:0,ts:f=>f>=50?t:step(t,f),out:next?(dl=>clamp((t-next.t0)/(next.D*.6)-dl)):()=>0});
function cam(g,s,t,d,fn){const p=clamp((t-s.t0)/(s.stop-s.t0)),dir=s.n%2?1:-1,z=1+.045*ease.inOut(p*.5+.25)*(.35+.75*d),x=dir*lerp(-22,22,p)*(d-.2)+Math.sin(t*.9)*3*d,y=Math.sin(t*.7+1)*3*d;g.save();g.translate(W/2+x,960+y);g.scale(z,z);g.translate(-W/2,-960);fn();g.restore()}
const items=(g,s,t,list,c)=>{for(const it of list)cam(g,s,t,it.d,()=>it.draw(g,c))};
const pose=(s,t,b)=>{const e=clamp((t-s.a0+.05)/.6),k=s.n&&s.trans!=='fold'?1-spring(e*.6,.6):0;return{x:b.sp.x,y:b.sp.y+k*70,s:b.sp.s}};
function scene(g,s,t,bmp,cut){const b=get(s),c=ctxOf(s,t);cam(g,s,t,.12,()=>b.sky.draw(g,c));items(g,s,t,b.back,c);cam(g,s,t,1,()=>drawSpeaker(g,bmp,cut,pose(s,t,b)));items(g,s,t,b.front,c)}

// ---------------------------------------------------------------- transitions
const tx=(g,p,c,a=.6)=>{g.save();g.clip(p);g.fillStyle=c;g.fillRect(-300,-300,W+600,H+600);g.globalCompositeOperation='hard-light';g.globalAlpha=a;for(let y=0;y<H;y+=1024)for(let x=-1024;x<W+300;x+=1024)g.drawImage(grain,x,y);g.restore()};
const cast=(g,p,b,a)=>{g.save();g.shadowColor=`rgba(36,9,31,${a})`;g.shadowBlur=b;g.shadowOffsetX=b*.35;g.shadowOffsetY=b*.4;g.fillStyle='#24091f';g.fill(p);g.restore()};
const TR={
 // the sheet is peeled from the right edge, rolls over a soft cylinder and leaves to the left
 page(g,A,B,p){g.drawImage(B,0,0);const r=130,n=180,dw=W/n,D=2600,e=p*p*(3-2*p),f=lerp(W+20,-r*2.2,e),at=s=>{if(s<=f)return[s,0,0];const a=(s-f)/r;return a<PI?[f+r*Math.sin(a),r*(1-Math.cos(a)),a]:[f-(s-f-PI*r),2*r,PI]},R=([x,z])=>{const s=D/(D-z);return[W/2+(x-W/2)*s,s]};
  let mx=f;for(let i=0;i<=n;i++)mx=Math.max(mx,R(at(i*dw))[0]);let l=g.createLinearGradient(mx-40,0,mx+230,0);const al=.62*clamp(p*6);l.addColorStop(0,`rgba(36,9,31,${al})`);l.addColorStop(.3,`rgba(36,9,31,${al*.42})`);l.addColorStop(1,'rgba(36,9,31,0)');g.fillStyle=l;g.fillRect(0,0,W,H);
  let cast1=false;for(let i=0;i<n;i++){const s0=i*dw,A0=at(s0),A1=at(s0+dw),a=R(A0),b=R(A1),ph=A1[2],s=(a[1]+b[1])/2;if(!cast1&&ph>PI/2){cast1=true;const xe=R(at(W))[0];if(xe<f){l=g.createLinearGradient(xe-150,0,xe+20,0);l.addColorStop(0,'rgba(36,9,31,0)');l.addColorStop(.7,'rgba(36,9,31,.22)');l.addColorStop(1,'rgba(36,9,31,.55)');g.fillStyle=l;g.fillRect(xe-150,0,Math.max(0,f-xe+150),H)}}
   const h=H*s,y=(H-h)*.5,x0=Math.min(a[0],b[0]),w=Math.abs(b[0]-a[0])+.8;if(x0>W||x0+w<0)continue;const front=b[0]>=a[0];if(front)g.drawImage(A,s0,0,dw,H,x0,y,w,h);else{g.fillStyle=C.cream;g.fillRect(x0,y,w,h);g.globalCompositeOperation='hard-light';g.globalAlpha=.55;g.drawImage(grain,s0%1000,0,dw,1024,x0,y,w,h/2);g.drawImage(grain,s0%1000,0,dw,1024,x0,y+h/2,w,h/2);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
   const k=Math.sin(ph),sh=front?.5*k*k:.42*k;if(sh>.01){g.fillStyle=`rgba(50,14,40,${sh})`;g.fillRect(x0,y,w,h)}}
  const xe=R(at(W))[0];if(f<W-PI*r){g.fillStyle='rgba(255,250,235,.7)';g.fillRect(xe,0,3,H)}},
 // three coloured sheets with cut edges cross the frame
 wipe(g,A,B,p,s,up){const cols=up?[C.terra,C.mari,C.white]:[C.plum,C.terra,C.cream],L=up?H:W,X=up?W:H,r=ridgeP(X,s.n);const pos=(i,k)=>{const q=clamp((p-i*.06-k*.24)/.64);return L+140-ease.inOut(q)*(L+280)};
  const poly=(a,b,sd)=>{const pt=[];for(let i=0;i<r.length;i++)pt.push([a+r[i][1]*(sd%2?1:-1),r[i][0]]);for(let i=r.length-1;i>=0;i--)pt.push([b+r[i][1]*(sd%2?-1:1),r[i][0]]);return toPath([up?pt.map(([x,y])=>[y,x]):pt])};
  g.drawImage(A,0,0);const tr=pos(2,1);const bp=poly(pos(0,1)+1,L+400,1);
  if(pos(0,1)<L+130){g.save();g.clip(poly(pos(0,1)+20,L+400,1));g.drawImage(B,0,0);g.restore()}
  for(let i=0;i<3;i++){const a=pos(i,0),b=Math.max(a,pos(2-i,1)+i*0);const e=pos(i,1)+60*(0),q=Math.max(a+2,pos(2-i,1));if(q-a<4)continue;const P=poly(a,q,i);cast(g,P,46,.6);const E=poly(a-0,q,i);tx(g,E,cols[i]);g.save();g.clip(E);g.lineWidth=5;g.strokeStyle='rgba(255,246,226,.6)';g.stroke(E);g.restore()}},
 wipeUp(g,A,B,p,s){TR.wipe(g,A,B,p,s,true)},
 // the picture is cut in slats that slide out of their slots
 slats(g,A,B,p){g.drawImage(B,0,0);const n=6,h=H/n;for(let i=0;i<n;i++){const q=ease.in3(clamp((p-i*.05)/.72)),d=i%2?1:-1,x=d*(q*(W+160)-Math.sin(clamp(p*5)*PI)*8),P=new Path2D;P.rect(x,i*h,W,h);cast(g,P,34*clamp(p*6),.6);g.drawImage(A,0,i*h,W,h,x,i*h,W,h);g.fillStyle=C.cream;g.globalAlpha=clamp(p*8);g.fillRect(x,i*h,W,4);g.fillRect(d>0?x:x+W-7,i*h,7,h);g.fillStyle='rgba(36,9,31,.4)';g.fillRect(x,(i+1)*h-3,W,3);g.globalAlpha=1}},
 // ripped from top to bottom, white fibre along the tear
 tear(g,A,B,p,s){g.drawImage(B,0,0);const r=rng(s.n*31),pt=[],n=64;let w=0;for(let i=0;i<=n;i++){w=w*.8+(r()-.5)*44;pt.push([600-i*2.6+w+Math.sin(i*.35)*22,i*H/n,r()*20+8,r()*16+6])}const rip=clamp(p/.3),op=ease.in3(clamp((p-.12)/.88));
  for(const d of[-1,1]){const E=d<0?-60:W+60,out=toPath([[...pt.map(q=>[q[0]-d*(d<0?q[2]+6:-2),q[1]]),[E,H+40],[E,-40]]]),inn=toPath([[...pt.map(q=>[q[0]+d*(d<0?-0:q[3]+10)+ (d<0?-2:0),q[1]]),[E,H+40],[E,-40]]]);
   g.save();const gapTop=ease.out3(rip)*16;g.translate(d*(op*820+gapTop),op*90+0);g.translate(540,H);g.rotate(d*(op*.34+.006*rip));g.translate(-540,-H);cast(g,out,40,.6);tx(g,out,C.white,.8);g.clip(inn);g.drawImage(A,0,0);g.restore()}}
};
const ridgeP=(X,sd)=>S.ridge(X+60,0,26,sd*5+3,2.4).map(([x,y])=>[x-20,y]);
function fold(g,s,q,t,bmp,cut){const a=get(s),b=get(q),p=clamp((t-q.t0)/q.D),ca=ctxOf(s,t,q),cb=ctxOf(q,t);cam(g,s,t,.12,()=>a.sky.draw(g,ca));const y=-(1-ease.inOut(clamp(p/.8)))*(H+130);
 if(p>0){const P=new Path2D;P.rect(-20,-20,W+40,H+y+40);if(y<-1){cast(g,P,50,.65)}g.save();g.clip(P);g.translate(0,y);cam(g,q,t,.12,()=>b.sky.draw(g,cb));g.restore();if(y<-1){g.fillStyle=C.cream;g.fillRect(0,H+y+14,W,6);g.fillStyle='rgba(36,9,31,.35)';g.fillRect(0,H+y+20,W,2)}}
 items(g,s,t,a.back,ca);items(g,q,t,b.back,cb);const k=ease.inOut(p),A=pose(s,t,a),B=b.sp,hop=Math.sin(k*PI);cam(g,k<.5?s:q,t,1,()=>drawSpeaker(g,bmp,cut,{x:lerp(A.x,B.x,k),y:lerp(A.y,B.y,k)-hop*14,s:lerp(A.s,B.s,k),rot:hop*.008*(B.x>A.x?1:-1)}));items(g,s,t,a.front,ca);
 // the new ground follows the travelling speaker, so it never rises over the face
 const zs=lerp(A.s,B.s,k),chest=lerp(A.y,B.y,k)-(subject.bottom-subject.headTop)*zs+subject.headW*zs*1.85;g.save();g.translate(0,Math.max(0,chest-b.crest));items(g,q,t,b.front,cb);g.restore()}

// soft lamp from the upper left, falloff to the lower right
const[LT,lg]=layer(W/4,H/4);{lg.scale(.25,.25);let r=lg.createRadialGradient(140,120,60,140,120,1500);r.addColorStop(0,'rgba(255,238,196,.2)');r.addColorStop(.55,'rgba(255,238,196,0)');lg.fillStyle=r;lg.fillRect(0,0,W,H);r=lg.createRadialGradient(450,880,720,450,880,1500);r.addColorStop(0,'rgba(36,9,31,0)');r.addColorStop(1,'rgba(36,9,31,.34)');lg.fillStyle=r;lg.fillRect(0,0,W,H)}
const[L1,g1]=layer(),[L2,g2]=layer();
return{async draw(g,t,bmp,at){const cut=await cutline(t,at);let i=0;while(i<SC.length-1&&t>=SC[i+1].t0)i++;const s=SC[i],pv=SC[i-1],p=s.D?clamp((t-s.t0)/s.D):1;
 if(i&&p<1){if(s.trans==='fold')fold(g,pv,s,t,bmp,cut);else{for(const x of[g1,g2]){x.reset()}scene(g1,pv,t,bmp,cut);scene(g2,s,t,bmp,cut);TR[s.trans](g,L1,L2,p,s)}}else scene(g,s,t,bmp,cut);
 const f=Math.sin(t*.5)*26;g.drawImage(LT,-40+f,-40,W+80,H+80)}}
}
