// CHROME layouts: each one turns a resolved scene into measured items (metal, glass, captions), a speaker frame, a camera
// move and a light set. Nothing here knows the clip: sizes come from measured type and from subject.json.
import{clamp}from'../../core/core.js';
const F=1800,VX=540,VY=800,SAFE=1692;
export const layouts={
 behind:{use:'one short strong word or number standing behind the head; words after it go on a glass strip (options.tail:"metal" sets them in metal; options.line:true adds a rising light line)',big:[1,1],small:6,maxLen:8},
 slab:{use:'a phrase built round one word, all on one thick glass plate in front of the speaker',big:[1,1],small:6,maxLen:12},
 low:{use:'one word low across the chest, any length; options.frame "close" or "medium", options.crown:true only when the words are about a king, winner or best',big:[1,1],small:6,maxLen:15},
 plates:{use:'two big words or numbers side by side on two glass plates; with one big word the lead-in takes the other plate; options.with:<index of an earlier word> repeats it for a comparison',big:[1,2],small:5,maxLen:12},
 floor:{use:'the word alone on a glossy floor, speaker off screen; a breather or a key noun (options.line:true adds a rising light line)',big:[1,1],small:6,maxLen:15},
 gold:{use:'the peak of the clip: a gold word behind the head with warm light rays',big:[1,1],small:5,maxLen:10},
 window:{use:'speaker inside a chrome window frame, longer sentences, optional gold word below',big:[0,1],small:8,maxLen:12},
 closeup:{use:'no key word: a tight face shot with the caption on glass',big:[0,0],small:9},
 stack:{use:'two key words stacked in perspective, speaker to one side',big:[2,2],small:5,maxLen:11}
};
export const clean=w=>w.replace(/[.,;:!?]+$/,'');
const digits=w=>/\d/.test(w);

export function builder({words,subject:S,scenes,metalSize,capWidth}){
 // speaker frame: head width in px, top of the hair, centre. Grows or drops until no cut edge of the cutout can show.
 const frame=(head,top,cx,win)=>{const[l,r,b]=win||[-55,1135,1975],below=S.bottom-S.headTop;let s=Math.max(head/S.headW,(r-l)/S.w);s=Math.max(s,Math.min((b-top)/below,s*1.2));top=Math.max(top,b-below*s);
  const lo=r-(S.w-S.headCx)*s,hi=S.headCx*s+l,ok=x=>x>=lo&&x<=hi;if(!ok(cx)&&ok(1080-cx))cx=1080-cx;cx=lo>hi?(lo+hi)/2:clamp(cx,lo,hi);return{cx,s,top,head:s*S.headW,chin:top+1.34*s*S.headW}};
 const len=i=>[...clean(words[i].w)].length;
 const fitMetal=(i,mw,mh,tall)=>{const str=(Array.isArray(i)?i.map(q=>clean(words[q].w)).join(' '):clean(words[i].w)).toUpperCase();
  if(!tall){const m=metalSize('Metal',str,1),s=Math.min(mw/m.w,mh/m.h);if(s*m.h>=.66*mh)return{font:'Metal',sx:1,w:s*m.w,h:s*m.h}}
  const m=metalSize('Tall',str,1),s=Math.min(mw/m.w,mh/m.h);let sx=Math.floor(clamp(mw/(m.w*s),1,1.3)*20)/20;const q=metalSize('Tall',str,sx),k=Math.min(mw/q.w,mh/q.h);return{font:'Tall',sx,w:k*q.w,h:k*q.h}};
 const fitCap=(ids,mw,mh,max=132,maxLines=3)=>{let best;const n=ids.length;for(let m=0;m<1<<(n-1);m++){const L=[[ids[0]]];for(let i=1;i<n;i++)m>>(i-1)&1?L.push([ids[i]]):L.at(-1).push(ids[i]);if(L.length>maxLines)continue;
   const w=L.map(l=>capWidth(l.map(i=>words[i].w))),big=Math.max(...w),size=Math.min(max,mw/big,mh/(L.length*1.07)),v=size-L.length*5-(big-Math.min(...w))/big*14+(L.slice(0,-1).every(l=>/[.,;:!?]$/.test(words[l.at(-1)].w))&&L.length>1?7:0);if(!best||v>best.v)best={v,lines:L,size,w:big*size,h:L.length*1.07*size}}return best};

 return sc=>{const o=sc.options,n=sc.n,dir=o.side==='left'?-1:o.side==='right'?1:n%2?1:-1,t0=sc.t0,bigs=sc.bigWords.map(w=>w.i),items=[],out={items,hits:[]};
  const b0=bigs[0]??1e9,b1=bigs.at(-1)??-1,sm=sc.smallWords.map(w=>w.i),before=sm.filter(i=>i<b0),mid=sm.filter(i=>i>b0&&i<b1),after=sm.filter(i=>i>b0&&i>b1),at=i=>Math.max(0,words[i].s-.06);
  const cam=(a,b)=>{out.cam=[[a[0]*dir,a[1],a[2]],[b[0]*dir,b[1],b[2]]]};
  const km=z=>F/(F+z-out.cam[1][2]-8),kc=z=>F/(F+z-(out.cam[0][2]+out.cam[1][2])/2),wide=(m=50)=>1080-2*m-2*Math.max(Math.abs(out.cam[0][0]),Math.abs(out.cam[1][0]));
  const X=(x,z)=>VX+(x-VX)/kc(z),Y=(y,z)=>VY+(y-VY)/kc(z);
  const metal=(ids,f,x,y,q={})=>{const z=q.z??-80,a=Array.isArray(ids)?ids:[ids],cnt=a.reduce((s,i)=>s+len(i),0);const it={type:'metal',words:a,byWord:a.length>1,font:f.font,sx:f.sx,x:X(x,z),y:Y(y,z),z,w:f.w/km(z),px:f.h,depth:q.depth??clamp(f.h*.42,40,150),stag:Math.min(.045,.24/cnt),d:.55,enter:'swing',layer:'front',big:bigs.includes(a[0]),...q};it.z=z;items.push(it);if(it.enter==='slam')out.hits.push(at(a[0])+.14);return it};
  const cap=(ids,f,x,y,q={})=>{const z=q.z??0,it={type:'caption',lines:f.lines,size:f.size/km(z),lh:1.07,x:X(x,z),y:Y(y,z),z,layer:'front',...q};if(q.on){const p=q.on,k=kc(p.z);it.on=p.id;it.x=(x-p.X)/k;it.y=(y-p.Y)/k;it.size=f.size/km(p.z)}items.push(it);return it};
  const plate=(id,x,y,w,h,q={})=>{const z=q.z??-70,it={type:'plate',id,x:X(x,z),y:Y(y,z),z,w:w/km(z),h:h/km(z),enter:'up',at:t0+.04,d:.6,r:56,layer:'front',X:x,Y:y,...q};items.push(it);return it};
  // a column of captions and metal words, in reading order, fitted into a box
  const column=(els,b)=>{els=els.filter(e=>e.cap?e.cap.length:e.metal!==undefined);if(!els.length)return{top:b.bot,bot:b.bot,h:0};let f,h,k=1;const gap=b.gap??34;for(let r=0;r<9;r++,k*=.9){f=els.map(e=>e.cap?fitCap(e.cap,b.w,(e.mh||290)*Math.sqrt(k),(e.max||122)*Math.sqrt(k),e.lines||3):fitMetal(e.metal,e.w||b.w,(e.mh||240)*k,e.tall));h=f.reduce((s,q)=>s+q.h,0)+gap*(els.length-1);if(h<=b.bot-b.top)break}
   if(b.dry)return{h,w:Math.max(...f.map(q=>q.w))};let y=b.align==='bot'?b.bot-h:b.align==='top'?b.top:(b.top+b.bot-h)/2;const top=y,made=[];els.forEach((e,i)=>{const x=b.x+(e.side||0)*(b.w-f[i].w)/2,yy=y+f[i].h/2;made.push(e.cap?cap(e.cap,f[i],x,yy,{...(b.on?{on:b.on}:{}),...e.q}):metal(e.metal,f[i],x,yy,e.q));y+=f[i].h+gap});return{top,bot:y-gap,h,made,f}};
  const headline=(ids,bot,q={})=>column([{cap:ids,max:o.capMax||138,mh:300}],{x:540,w:wide(70),top:165,bot,align:q.align||'mid',...q});
  const tail=(ids,top)=>{if(!ids.length)return;if(o.tail==='metal'){const half=ids.length>2?Math.ceil(ids.length/2):ids.length,rows=[ids.slice(0,half),ids.slice(half)].filter(r=>r.length);column(rows.map((r,i)=>({metal:r,mh:rows.length>1?200:220,tall:1,q:{z:-90,tint:i&&i===rows.length-1?'gold':'steel'}})),{x:540,w:wide(56),top,bot:SAFE,align:'bot',gap:36});return}
    const f=fitCap(ids,wide(130),230,126,2),h=f.h+86,p=plate('tail',540,SAFE-h/2,Math.min(f.w+150,wide(50)),h,{at:Math.max(t0+.04,at(ids[0])-.24),d:.5});cap(ids,f,540,SAFE-h/2,{on:p})};
  const B={
   behind(){cam([18,0,-60],[-18,-12,120]);const lead=before.length,sp=out.speaker=frame(lead?345:385,lead?760:660,540+dir*18),z=160,f=fitMetal(b0,wide(32),len(b0)<4?380:330,0);if(f.font==='Tall'){f.w*=1;}
    const y=sp.top+f.h*(.15-.5);metal(b0,f,540,y,{z,depth:clamp(f.h*.6,110,220),enter:'slam',layer:'back',from:n%4<2?'centre':undefined});if(lead)headline(before,y-f.h/2-46,{align:'bot'});tail(after,sp.chin+90);
    out.set={hz:1380,amb:.75,pool:1.25,pc:[540,700],boxes:[[540,40,330,66,.9,'w',.10],[540-dir*560,760,104,300,.8,'w',.16*dir],[540+dir*570,820,96,260,.8,'a',-.16*dir]]}},
   gold(){cam([0,24,-130],[0,-14,120]);const sp=out.speaker={...frame(410,790,540+dir*10),rimL:'#ffd3a4',rimR:'#ffc184'},z=190,f=fitMetal(b0,wide(26),430,0),y=sp.top+f.h*(.13-.5);metal(b0,f,540,y,{z,tint:'gold',depth:220,enter:'slam',from:'centre',layer:'back'});if(before.length)headline(before,y-f.h/2-50,{align:'bot'});tail(after,sp.chin+80);
    out.set={hz:1400,amb:1.7,pool:.8,pc:[540,620],ray:[540,sp.top+120,1,at(b0)-.05],boxes:[[-20,560,90,330,.7,'a',.18],[1100,560,90,330,.7,'a',-.18]]}},
   low(){const close=(o.frame||(n%4<2?'medium':'close'))==='close';if(close){cam([34,0,0],[-26,0,130]);const sp=out.speaker=frame(500,250,540+dir*70);column([{cap:before,mh:240,max:118},{metal:b0,mh:270,q:{z:-100}},{cap:after,mh:200,max:112}],{x:540,w:wide(50),top:sp.chin+50,bot:SAFE,align:'bot',gap:44});
     out.set={hz:1500,amb:.4,pool:1.1,pc:[540-dir*220,640],boxes:[[540-dir*400,400,170,250,1,'w',.14*dir],[540+dir*560,640,70,330,.6,'c',-.12*dir]]}}
    else{cam([26,0,0],[-26,-10,120]);const sp=out.speaker=frame(355,735,540+dir*50),c=column([{metal:b0,mh:o.crown?250:280,q:{z:-95,enter:'rise',h:0,depth:120,tint:o.tint}},{cap:after,mh:130,max:112}],{x:540,w:wide(56),top:sp.chin+110,bot:SAFE,align:'bot',gap:44});if(before.length)headline(before,sp.top-70);
     if(o.crown){const f=c.f[0],w=clamp(f.h*1.05,170,250);items.push({type:'metal',icon:'@crown',tint:'gold',at:at(b0)-.16,x:X(540-f.w/2+w*.30,-110),y:Y(c.top-w*.23,-110),z:-110,w,px:300,depth:60,enter:'spin',d:.6,layer:'front',sway:5,rz:-13})}
     out.set={hz:1430,amb:1.1,pool:1,pc:[540,860],boxes:[[540-dir*520,620,120,340,.9,'a',.16*dir],[540+dir*500,560,120,300,.95,'w',-.16*dir]]}}},
   slab(){cam([30,0,0],[-26,0,115]);const sp=out.speaker=frame(425,430,540+dir*120),w=wide(46),els=[{cap:before,max:116,mh:230},{metal:b0,mh:230,q:{z:-130,ry:-5*dir,layer:'front'}},{cap:after,max:116,mh:230}],bx={x:540,w:w-130,top:sp.chin+92,bot:SAFE-56,gap:38},c=column(els,{...bx,dry:1}),h=c.h+124;
    const p=plate('p',540,SAFE-h/2,w,h,{z:-60,enter:dir>0?'left':'right',ry:-5*dir,clear:.2,depth:80,bw:44,refr:70});column(els,{...bx,align:'bot',on:p});
    out.set={hz:1500,amb:.4,pool:1.05,pc:[540-dir*60,600],boxes:[[540-dir*330,330,210,180,1,'w',.14*dir],[540+dir*540,620,80,250,.6,'c',-.14*dir]]}},
   plates(){cam([26,0,-20],[-24,-14,115]);let ref=o.with;if(ref===undefined&&bigs.length===1&&digits(words[b0].w))for(const q of scenes.slice(0,n))for(const w of q.bigWords)if(digits(w.w)&&w.w!==words[b0].w)ref=w.i;
    const pair=bigs.length>1||ref!==undefined,a=bigs.length>1?b0:ref,b=bigs.length>1?b1:b0,short=i=>len(i)<=4,side=pair?short(a)&&short(b):short(b)&&before.length>0&&before.length<4&&before.every(i=>len(i)<8);
    const top=pair?before:[],inA=pair?[{metal:a,q:{z:-110,depth:44,at:bigs.length>1?undefined:t0+.22}},{cap:mid,max:96,mh:190}]:[{cap:before,max:120,mh:300}],inB=[{metal:b,q:{z:-160,depth:62,tint:'gold',enter:'slam'}},{cap:after,max:100,mh:190}];
    const sp=out.speaker=frame(side?375:350,side?620:470,540-dir*24);if(top.length)headline(top,sp.top-60);
    const ap={clear:.3,depth:72,tint:[.22,.30,.35],enter:'grow',at:t0+.02},bp={clear:.28,depth:82,tint:[.36,.27,.19],glow:1.5,enter:'grow',at:Math.max(t0+.1,at(b)-.34)};
    if(side){const y0=Math.max(sp.chin+30,1120),wa=wide(30)/2-14,ha=Math.min(480,SAFE-y0-50),hb=Math.min(560,SAFE-y0),xa=540-wa/2-12,xb=540+wa/2+12;const p=plate('a',xa,SAFE-ha/2,wa-14,ha,{ry:6,...ap});column(inA,{x:xa,w:wa-84,top:SAFE-ha+40,bot:SAFE-40,on:p});const q=plate('b',xb,SAFE-hb/2,wa,hb,{z:-100,ry:-6,...bp});column(inB,{x:xb,w:wa-78,top:SAFE-hb+40,bot:SAFE-40,on:q})}
    else{const y0=sp.chin+36,w=wide(44),A=inA.some(e=>e.cap?e.cap.length:1),av=SAFE-y0-(A?28:0),ca=A?column(inA,{w:w-120,top:0,bot:av*.44-70,dry:1}).h+76:0,cb=column(inB,{w:w-120,top:0,bot:av-ca-76,dry:1}).h+84,yb=SAFE-cb/2,ya=SAFE-cb-28-ca/2;
     if(A){const p=plate('a',540-14,ya,w-28,ca,{ry:3.5,...ap,enter:'left'});column(inA,{x:526,w:w-120,top:ya-ca/2+36,bot:ya+ca/2-36,on:p})}const q=plate('b',540+8,yb,w,cb,{z:-90,ry:-3.5,...bp,enter:'right'});column(inB,{x:548,w:w-120,top:yb-cb/2+38,bot:yb+cb/2-38,on:q})}
    out.set={hz:1540,amb:1,pool:1.2,pc:[540,700],boxes:[[540+dir*20,50,360,72,.85,'w',.1],[540+dir*560,640,100,280,.8,'a',-.16*dir]]}},
   floor(){cam([-60,-46,-60],[44,-64,120]);const hz=1130,f=fitMetal(b0,wide(60),len(b0)<6?430:360,1),y=hz-f.h/2;metal(b0,f,540,y,{z:0,depth:200,enter:'rise',h:0,ry:-14*dir,dry:11*dir,floor:1,shadow:0});if(before.length)headline(before,y-f.h/2-95,{align:'bot'});if(after.length)column([{cap:after,mh:240,max:128}],{x:540,w:wide(90),top:hz+150,bot:SAFE-60,align:'top'});
    out.set={hz:hz+6,amb:.8,pool:1.5,pc:[540,820],boxes:[[540,120,390,84,1,'w',.12],[540-430*dir,760,84,220,.75,'c',.18*dir],[540+430*dir,760,84,220,.8,'a',-.18*dir]]}},
   stack(){cam([-50,0,-50],[40,0,110]);const sp=out.speaker=frame(before.length?375:420,before.length?620:430,540+dir*130);if(before.length)headline(before,sp.top-60);const q=(i,x)=>({z:-40-i*40,ry:-13*dir,dry:3*dir,depth:100,...x});
    column([{metal:b0,mh:220,tall:1,side:-dir,q:q(0,{})},{cap:mid,max:112,mh:120,side:-dir*.7},{metal:b1,mh:220,tall:1,side:-dir*.8,q:q(1,{enter:'rise',h:0,tint:'gold'})},{cap:after,max:108,mh:130}],{x:540,w:wide(52),top:sp.chin+40,bot:SAFE,align:'bot',gap:mid.length?56:40});
    out.set={hz:1240,amb:.6,pool:1.3,pc:[540+dir*160,700],boxes:[[540-dir*300,before.length?70:360,230,before.length?120:150,1,'w',.13*dir],[540+dir*560,720,80,240,.8,'a',-.14*dir]]}},
   window(){cam([0,0,-40],[0,0,105]);let up=bigs.length?before:sm,lo=[];if(up.length>4){let c=Math.ceil(up.length/2);for(const d of[0,-1,1])if(/[.,;:!?]$/.test(words[up[c+d-1]]?.w||'')&&up[c+d]!==undefined){c+=d;break}lo=up.slice(c);up=up.slice(0,c)}
    const under=bigs.length>0,ft=up.length?480:300,fb=under?(after.length?1200:1290):1450,w=780,h=fb-ft,z=40;out.window={x:540,y:Y((ft+fb)/2,z),w,h,r:108,z};out.speaker={...frame(under?300:340,ft+(under?120:170),540,[540-w/2-14,540+w/2+14,fb+24]),z:60,fall:0,rimL:'#ffd3a4',rimR:'#ffc184',shadow:0};
    if(up.length)column([{cap:up,max:132,mh:270}],{x:540,w:wide(80),top:165,bot:ft-62,align:'mid'});items.push({type:'metal',icon:`@frame:${w+60}:${h+60}:138:32`,at:t0-.5,x:540,y:Y((ft+fb)/2,0),z:0,w:w+60,px:300,depth:80,enter:'still',layer:'front',bevel:16,sway:0});
    let yb=fb+60;if(lo.length){const f=fitCap(lo,wide(110),200,112,2),ph=f.h+70,y=fb+10,p=plate('p',540,y,Math.min(f.w+130,wide(44)),ph,{at:at(lo[0])-.24,d:.5});cap(lo,f,540,y,{on:p});yb=y+ph/2+44}
    column([{metal:b0<1e9?b0:undefined,mh:250,q:{z:-120,depth:110,tint:o.tint||'gold',enter:'slam'}},{cap:after,max:108,mh:130}],{x:540,w:wide(70),top:yb,bot:SAFE,align:'mid'});
    out.set={hz:1450,amb:2.1,pool:.7,pc:[540,900],boxes:[[-6,800,84,360,.8,'a',.16],[1086,800,84,360,.8,'a',-.16]]}},
   closeup(){const far=n%4<2;cam([-44,0,0],[28,0,125]);const sp=out.speaker=frame(far?455:560,far?400:210,540+dir*(far?150:60)),f=fitCap(sm,wide(120),390,sm.length<3?170:138,3),h=f.h+110,w=Math.min(f.w+170,wide(46)),y=clamp(sp.chin+70+h/2,1380,SAFE-h/2),p=plate('p',540,y,w,h,{z:-80,enter:dir>0?'left':'right',ry:-4*dir,at:t0+.02});cap(sm,f,540,y,{on:p});
    out.set={hz:1500,amb:.35,pool:1,pc:[540+dir*200,680],boxes:[[540-dir*330,390,180,270,1,'w',.15*dir],[540+dir*560,560,60,360,.6,'a',-.12*dir]]}}
  };
  B[sc.layout]();if(o.line){const h=out.set.hz,fl=sc.layout==='floor',z=fl?420:300,u=fl?h-150:1240;items.unshift({type:'line',layer:'back',k:1.3,z,floor:fl?h:0,at:t0+.1,d:1.2,pts:[[-120,u],[120,u-70],[330,u-190],[560,u-250],[790,u-400],[960,u-660],[1220,u-920]].map(p=>fl?[p[0],u-(u-p[1])*.62]:p)})}
  items.forEach(i=>{if(i.type==='caption'&&!i.on&&i.y<sc_top(out))i.layer='back'});items.sort((a,b)=>(a.type==='caption')-(b.type==='caption'));return out}}
const sc_top=o=>o.speaker&&!o.window?o.speaker.top:0;
