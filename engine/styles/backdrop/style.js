// backdrop: a high-end fashion set. Seamless paper, plinths, arches, cloth, stands and lamps in real 3D, lit by two
// complementary coloured keys. Words are part of the set: painted, cut from foam, projected, printed on a roll or on a light.
import{W,H,clamp,lerp,ease,rng,layer,setFont,measure}from'../../core/core.js';
import{engine,xf}from'./gl.js';
import{kit}from'./set.js';
export const fonts={Fraunces:'fraunces-700.ttf',Grotesk:'inter-tight-800.ttf'};
export const layouts={
  painted:{use:'the word is painted huge on the paper behind the head; the default for a key word (two words stack)',big:[1,2],small:7,maxLen:10},
  tabletop:{use:'foam letters flip up on the counter in front of the chest; a punchy, physical word',big:[1,1],small:7,maxLen:11},
  letters:{use:'wide shot of the whole studio, foam letters standing on the floor; openings, names, long words',big:[1,2],small:6,maxLen:15},
  gobo:{use:'the set goes dim and the word is projected as light; a warning, a doubt, a turn',big:[1,1],small:6,maxLen:12},
  roll:{use:'speaker to one side, a paper roll drops beside them with the word printed down it; long words. options.side: "left"|"right"',big:[1,1],small:6,maxLen:15},
  softbox:{use:'the word sits on a glowing light box above the head; numbers and short bright words',big:[1,1],small:6,maxLen:11},
  shadowplay:{use:'speaker off camera, only their two coloured shadows on the paper and the word cut as a shadow; a breath, a short beat',big:[1,2],small:5,maxLen:15},
  duo:{use:'two key words: the first painted on the paper, the second in foam on the counter',big:[2,2],small:5,maxLen:9},
  portrait:{use:'tight portrait, large caption only; linking phrases without a key word',big:[0,0],small:7}};
export const fullCaptions=true;
export const transitions=['rollDrop','colourSwitch','dollyFlat','pull','strobe','barnDoors'];
// options (all optional): light:'saffron'|'mint'|'sky'|'lilac', side:'left'|'right', prop:'arch'|'plinths'|'cloth'|'discs'|'none'
const HW=17.5,F=2100,WALL=-150,CAPB=1700; // head width in cm, lens in px, paper wall, lowest caption pixel
const PAL={
  saffron:{c:[[1.25,.52,.025],[.05,.24,1.45]],paper:[.86,.84,.80],ink:[.018,.016,.085],counter:[.022,.035,.17],foam:[.93,.17,.02],foamT:[.86,.10,.02],props:[[.93,.55,.10],[.07,.14,.62],[.88,.84,.76]],sheet:[.92,.88,.80]},
  mint:{c:[[.10,1.0,.56],[1.30,.17,.07]],paper:[.86,.85,.81],ink:[.085,.012,.012],counter:[.17,.026,.018],foam:[.015,.36,.25],foamT:[.012,.27,.19],props:[[.62,.15,.08],[.40,.80,.62],[.88,.84,.76]],sheet:[.86,.93,.86]},
  sky:{c:[[.06,.58,1.30],[1.32,.36,.02]],paper:[.86,.84,.82],ink:[.012,.035,.095],counter:[.012,.075,.13],foam:[.96,.27,.02],foamT:[.88,.17,.01],props:[[.95,.40,.08],[.30,.62,.88],[.90,.86,.78]],sheet:[.95,.88,.76]},
  lilac:{c:[[.66,.34,1.30],[.62,.74,.04]],paper:[.86,.84,.83],ink:[.05,.014,.10],counter:[.075,.028,.15],foam:[.72,.72,.03],foamT:[.20,.045,.42],props:[[.40,.42,.08],[.62,.45,.86],[.90,.86,.78]],sheet:[.93,.91,.70]}};
const ORDER=['saffron','mint','sky','lilac'];
const lum=c=>Math.max(...c),strip=w=>w.replace(/[.,;:]+$/,'');
export async function create({words,subject:S,clip,plan}){
  const E=engine(),K=kit(E),sc=plan.scenes,cm=HW/S.headW,line=Math.min(S.bottom*.985,S.headTop+3.35*S.headW),body=(line-S.headTop)*cm;
  const spk={w:S.w*cm,h:S.h*cm,x:(S.w/2-S.headCx)*cm},bodyHW=body/HW; // body length in head widths
  let last='';sc.forEach((s,n)=>{let l=s.options.light;if(!PAL[l]){l=ORDER[n%4];if(l===last)l=ORDER[(n+1)%4]}last=l;s.light=l;s.side=s.options.side==='left'?-1:s.options.side==='right'?1:n%2?1:-1});
  const box=(w,h,d)=>{const k=[w,h,d].map(x=>Math.round(x)).join();return cache[k]??=K.box(w,h,d)},cache={};
  const sweepWide=K.sweep(176,215,430,60),sweepFull=K.sweep(420,420,430,60),cyl=K.lathe([[0,0],[1,0],[1,.985],[.985,1],[0,1]]),cloth=K.cloth(1,1,5);
  const archM={};const theArch=(w,h)=>archM[[w,h]]??=K.arch(w,h,16,w*.2);

  // ---- type
  const textTex=(own,str,font,px,fill='#fff')=>{const[,q]=layer(4,4);setFont(q,font,px,font==='Grotesk'?-.012:-.015);const m=measure(q,str),P=Math.ceil(px*.06)+3,[c,g]=layer(Math.ceil(m.w)+P*2,Math.ceil(m.a+m.d)+P*2);setFont(g,font,px,font==='Grotesk'?-.012:-.015);g.fillStyle=fill;g.fillText(str,P+m.l,P+m.a);const tex=E.texture(c);own.tex.push(tex);return{tex,w:c.width,h:c.height,P,m}};
  const unit=(str,font='Fraunces')=>{const[,q]=layer(4,4);setFont(q,font,200,font==='Grotesk'?-.012:-.015);const m=measure(q,str);return{w:m.w/200,h:(m.a+m.d)/200,a:m.a/200,d:m.d/200,adv:m.adv/200}};
  const capLines=(ws,w,h,max)=>{const[,q]=layer(4,4);let best;for(let n=1;n<=3;n++){setFont(q,'Grotesk',100,-.012);const wd=ws.map(x=>q.measureText(x.w).width),sp=24,L=[];
      // most even split into n lines
      const go=(i,k,cur)=>{if(k===1){const l=[...cur,[i,ws.length]],m=Math.max(...l.map(([a,b])=>wd.slice(a,b).reduce((x,y)=>x+y+sp,-sp)));if(!L.m||m<L.m){L.m=m;L.l=l}return}for(let j=i+1;j<=ws.length-k+1;j++)go(j,k-1,[...cur,[i,j]])};if(n>ws.length)break;go(0,n,[]);
      const size=Math.min(max,w/L.m*100,h/(n*1.12)*1);if(!best||size>best.size*1.04)best={size,l:L.l,wd,sp}}return best};

  // ---- one set per scene, built when first needed
  const makeSet=s=>{const pal=PAL[s.light],own={mesh:[],tex:[]},items=[],big=s.bigWords.map(w=>({...w,t:strip(w.w)})),side=s.side,name=s.layout,r=rng(s.n*97+13);
    const spec={painted:{hw:244,hy:520,hx:540},tabletop:{hw:262,hy:235,hx:540},letters:{hw:166,hy:300,hx:540},gobo:{hw:244,hy:500,hx:540},roll:{hw:236,hy:440,hx:540-side*200},softbox:{hw:232,hy:600,hx:540},shadowplay:{hw:250,hy:740,hx:540},duo:{hw:234,hy:530,hx:540},portrait:{hw:304,hy:245,hx:540}}[name];
    // a short cutout must still reach the counter: the counter follows the body line
    const CT=name==='letters'?56:58,HT=CT+body,eye=name==='letters'?84:name==='shadowplay'?80:77;
    const d=F*HW/spec.hw,Y0=spec.hy+F*(HT-eye)/d,X0=spec.hx,cam={x:0,y:eye,z:d,f:F,X:X0,Y:Y0};
    const un=(px,py,z)=>[(px-X0)*(d-z)/F,eye-(py-Y0)*(d-z)/F],pp=(x,y,z)=>[X0+x*F/(d-z),Y0-(y-eye)*F/(d-z)],pcm=z=>F/(d-z);
    const wide=name==='letters',Zc=name==='tabletop'?30:22,put=(mesh,m,col,o={})=>items.push({mesh,m:xf(m),col,cast:1,spec:.25,...o});
    // room and paper
    if(wide)items.push({mesh:K.card,m:xf({y:-10,z:-340,sx:1500,sy:700}),far:2,col:[.10,.10,.115]},{mesh:box(1600,2,1500),m:xf({y:-2.6,z:0}),far:2,col:[.13,.125,.13]});
    items.push({mesh:wide?sweepWide:sweepFull,m:xf({z:-90}),mode:1,far:1,soft:0,col:pal.paper});
    if(wide){items.push(K.bar(-104,104,214,WALL-1,6.5,pal.paper),K.bar(-112,112,214,WALL-1,1.6),...K.stand(-109,WALL-1,216),...K.stand(109,WALL-1,216));
      items.push(...K.softbox(-93,150,-70,34,62,.72,pal.c[0].map(v=>v*1.5),1.5),...K.stand(-97,-78,118),...K.softbox(94,168,-70,34,46,-.72,pal.c[1].map(v=>v*1.5),1.5),...K.stand(98,-78,142))}
    // counter: hides the lower edge of the cutout and carries the caption
    const cw=wide?92:name==='shadowplay'?500:340,ctop=name==='shadowplay'?un(540,1360,Zc)[1]:CT;
    if(name==='shadowplay')items.push({mesh:box(66,CT,20),m:xf({z:-11}),cast:1,hide:1});
    put(box(cw,ctop,Zc),{z:Zc/2+.6},name==='shadowplay'?pal.counter.map(v=>v*.5):pal.counter,{spec:name==='shadowplay'?0:.5,soft:1});
    put(box(wide?104:cw+8,3,Zc+(wide?8:2)),{y:wide?0:ctop-2.6,z:Zc/2+.6},pal.props[2]);
    // props stay below the words and away from the head
    const want=s.options.prop||['arch','plinths','cloth','discs'][(s.n*3+(name==='letters'?0:1))%4],lim={painted:760,tabletop:330,letters:420,gobo:900,roll:560,softbox:830,shadowplay:9999,duo:760,portrait:420}[name];
    const Zp=-88,top=un(0,lim,Zp)[1],xa=px=>un(px,0,Zp)[0],sx=(q,sd=side)=>xa(540+sd*q);
    if(lim<9999&&want!=='none'){const sd=name==='roll'?-side:side,x=wide?sd*52:sx(name==='roll'?470:400,sd),c=pal.props;
      if(want==='arch'){const h=clamp(top,60,150),w=wide?46:58;put(theArch(w,Math.round(h)),{x,z:Zp,ry:-sd*.32},c[0]);put(cyl,{x:-x*1.06,z:Zp,sx:15,sz:15,sy:h*.62},c[1]);put(K.ball,{x:-x*1.06,y:h*.62+11,z:Zp,s:11},c[2])}
      if(want==='plinths'){const h=clamp(top,60,150);put(box(30,h,30),{x,z:Zp,ry:.5},c[1]);put(box(26,h*.72,26),{x:x-sd*21,z:Zp+22,ry:-.25},c[0]);put(cyl,{x:-x,z:Zp,sx:17,sz:17,sy:h*.8},c[2]);put(cyl,{x:-x,y:h*.8,z:Zp,sx:11,sz:11,sy:h*.2},c[0])}
      if(want==='cloth'){const h=name==='portrait'||name==='tabletop'||wide?230:Math.max(70,top),y=h>200?0:0;put(cloth,{x:x*1.02,y,z:Zp-18,sx:46,sy:h},c[0],{mode:6,spec:.1});if(h<=200)items.push(K.bar(x-29,x+29,h,Zp-18,1.5));put(cyl,{x:-x,z:Zp,sx:19,sz:19,sy:clamp(top,60,150)*.66},c[1])}
      if(want==='discs'){const h=clamp(top,60,150),R=h*.30;put(cyl,{x,y:h-R,z:Zp-10,rx:Math.PI/2,sx:R,sz:R,sy:7},c[0]);put(box(9,h-R*1.6,9),{x,z:Zp-9},c[2]);put(box(34,h*.55,24),{x:-x,z:Zp,ry:.3},c[1]);put(K.ball,{x:-x,y:h*.55+13,z:Zp,s:13},c[0])}}
    // a working lamp in shot where the top of the frame is free
    if(['tabletop','portrait','roll'].includes(name)){const sd=name==='roll'?-side:-side,[lx,ly]=un(540+sd*(name==='portrait'?440:430),name==='roll'?250:200,-46);items.push(...K.lamp(lx,ly,-46,-sd*.62,.42,pal.c[sd<0?0:1],1.5),{mesh:K.tube,m:xf({x:lx,y:ly+7,z:-48,sx:1.2,sz:1.2,sy:200}),col:[.2,.2,.21],cast:1})}
    const L=[],o={s,pal,own,items,cam,CT,HT,spec,L,un,pp,name};
    // ---- big words
    const paint=(w,x0,y0,x1,y1,z,col,ex={})=>{const u=unit(w.t),k=pcm(z),size=Math.min((x1-x0)/u.w,(y1-y0)/u.h),T=textTex(own,w.t,'Fraunces',Math.min(620,size*1.15)),q=size/k/Math.min(620,size*1.15),cx=(x0+x1)/2,top=ex.mid?(y0+y1)/2-u.h*size/2:y1-u.h*size,[X,Y]=un(cx,top+u.h*size,z);
      const it={mesh:K.card,m:xf({x:X,y:Y-T.P*q,z,sx:T.w*q,sy:T.h*q}),mode:2,tex:T.tex,col,blend:1,unlit:ex.unlit||0};L.push(t=>{const p=clamp((t-w.at+.04)/.36);if(p<=0)return[];return[{...it,rev:ex.flick?2:ease.inOut(p)*1.12,alpha:ex.flick?flick(t-w.at):1}]});return top};
    const flick=q=>q<0?0:q<.05?.8:q<.10?.55:lerp(.8,1,clamp((q-.1)/.1)); // one soft stutter, never a strobe
    const foam=(w,cx,y,z,maxW,maxH,col)=>{const G=K.letters(w.t,'Fraunces',wide?.07:.12);own.mesh.push(...G.free.mesh);own.tex.push(...G.free.tex);const slab=.03+G.d,size=Math.min(maxW/G.w,maxH/(G.a+slab)),x0=cx-G.w*size/2-G.l*size,sh=slab*size,sm=K.box(G.w*size+size*.12,sh,size*.17,.35);own.mesh.push(sm);
      const dark=col.map(v=>v*(wide?.5:.62));L.push(t=>{const out=[];const p0=clamp((t-w.at+.10)/.16);if(p0>0)out.push({mesh:sm,m:xf({x:cx,y,z:z-size*.085-.3,sx:ease.out3(p0)}),col:pal.ink.map(v=>v*1.6+.01),cast:1,spec:.4});
        G.list.forEach((l,k)=>{const q=(t-w.at+.03-k*Math.min(.022,.16/G.list.length))/.42;if(q<=0)return;const p=ease.back(Math.min(1,q),2.1),rx=(1-p)*1.5,wob=q<1?0:.02*Math.exp(-(q-1)*7)*Math.sin(q*20+k);
          const b={x:x0,y:y+sh,z,rx:rx+wob,s:size};out.push({mesh:l.side,m:xf(b),col:dark,cast:1,spec:.3});const m=xf(b),fx=l.fx*size,fy=l.fy*size;m[12]=x0+fx;m[13]=y+sh+Math.cos(rx+wob)*fy;m[14]=z+Math.sin(rx+wob)*fy;for(let i=0;i<3;i++){m[i]*=l.fw;m[4+i]*=l.fh}
          out.push({mesh:K.card,m,mode:5,tex:l.tex,col,cast:1,blend:2,unlit:.6})});return out});return size};
    const foamPx=(w,pxW,pxH,y,z,col)=>foam(w,(540-X0)/pcm(z),y,z,pxW/pcm(z),pxH/pcm(z),col);
    const gobo=(x0,y0,x1,y1,kind)=>{const z=WALL,[a,b]=un(x0,y0,z),[c2,e]=un(x1,y1,z),w=c2-a,h=b-e,px=1400/w,[c,g]=layer(1400,Math.round(h*px));g.globalCompositeOperation='lighter';const n=big.length,rh=c.height/n;
      big.forEach((v,k)=>{const u=unit(v.t),size=Math.min(1400*.93/u.w,rh*.86/u.h);setFont(g,'Fraunces',size,-.015);g.fillStyle=k?'#0f0':'#f00';const m=measure(g,v.t);g.fillText(v.t,(1400-m.w)/2+m.l,rh*k+(rh-u.h*size)/2+m.a)});
      const tex=E.texture(c);own.tex.push(tex);o.gobo=t=>({tex,kind,rect:[(a+c2)/2,(b+e)/2,w,h],shear:kind===1?-.10:0,lod:kind===1?lerp(5.5,1.6,ease.out3(clamp((t-big[0].at)/.4))):lerp(4,1.2,ease.out3(clamp((t-big[0].at)/.4))),w:[0,1].map(k=>big[k]?kind===1?flick(t-big[k].at):ease.out3(clamp((t-big[k].at+.05)/.22)):0),off:[kind===2?.0045+.02*(1-ease.out5(clamp((t-big[0].at)/.6))):0,0],c:pal.c[0].map((v,i)=>1.5*(v*.35+pal.c[1][i]*.2+.95))})};
    o.gain=[1,1];o.amb=.06;
    if(name==='painted'){const lo=spec.hy+spec.hw*.03;if(big.length>1){paint(big[0],70,215,1010,385,WALL+.6,pal.ink);paint(big[1],70,405,1010,lo,WALL+.6,pal.ink)}else paint(big[0],92,215,988,lo,WALL+.6,pal.ink)}
    if(name==='duo'){paint(big[0],92,215,988,spec.hy+6,WALL+.6,pal.ink);foamPx(big[1],880,265,CT,Zc-3,pal.foamT)}
    if(name==='tabletop')foamPx(big[0],890,330,CT,Zc-3,pal.foamT);
    if(name==='letters'){if(big.length>1){foamPx(big[0],820,185,0,52,pal.foam);foamPx(big[1],880,215,0,72,pal.foam)}else foamPx(big[0],880,400,0,62,pal.foam)}
    if(name==='gobo'){o.gain=[.34,.42];o.amb=.035;gobo(62,190,1018,spec.hy+20,1)}
    if(name==='shadowplay')gobo(92,200,988,big.length>1?700:660,2);
    if(name==='softbox'){const z=-34,[x0,y0]=un(96,205,z),[x1,y1]=un(984,545,z),w=x1-x0,h=y0-y1,cx=(x0+x1)/2;const face=pal.c[0].map((v,i)=>.80+.20*v);
      o.glow=1;L.push(t=>{const on=lerp(.55,1,flick(t-big[0].at+.02));return K.softbox(cx,(y0+y1)/2,z,w,h,0,face.map(v=>v*1.25),on*1.15)});items.push({mesh:K.tube,m:xf({x:cx-w*.32,y:y0,z:z-8,sx:.9,sz:.9,sy:120}),col:[.2,.2,.2]},{mesh:K.tube,m:xf({x:cx+w*.32,y:y0,z:z-8,sx:.9,sz:.9,sy:120}),col:[.2,.2,.2]});
      paint(big[0],140,235,940,518,z+.9,pal.ink,{mid:1,unlit:1,flick:1})}
    if(name==='roll'){const z=-16,k=pcm(z),u=unit(big[0].t),x0=side>0?716:62,x1=x0+302,y0=130,y1=1120,[xa0,ya]=un(x0,y0,z),[xb0,yb]=un(x1,y1,z),w=xb0-xa0,cx=(xa0+xb0)/2,len=ya-yb,size=Math.min((y1-y0-110)/u.w,(x1-x0-64)/u.h),pxs=Math.min(520,size*1.1),T=textTex(own,big[0].t,'Fraunces',pxs),q=size/k/pxs,wl=T.w*q,wh=T.h*q,at=big[0].at;
      items.push(K.bar(xa0-5,xb0+5,ya+1,z,1.5),{mesh:K.tube,m:xf({x:cx+side*(w/2+3),y:0,z:z-4,sx:1.2,sz:1.2,sy:ya+8}),col:[.4,.4,.42],cast:1,spec:1.5});
      const wy=ya-(len-wl)/2; // word starts here and runs down
      L.push(t=>{const p=clamp((t-Math.max(s.t0,at-.16))/.5),e=p<1?ease.inOut(p)*1:1+.012*Math.exp(-(t-at-.34)*7)*Math.sin((t-at-.34)*22),l=Math.max(3,len*lerp(.05,1,e)),rad=lerp(5.4,2.3,Math.min(1,e)),rev=clamp((l-(ya-wy)-2)/wl,0,1);
        const out=[{mesh:K.card,m:xf({x:cx,y:ya-l,z,sx:w,sy:l}),col:pal.sheet,cast:1},K.bar(xa0,xb0,ya-l,z+rad*.6,rad,pal.sheet)];if(rev>0)out.push({mesh:K.card,m:xf({x:cx-wh/2,y:wy-wl/2,z:z+.5,rz:-Math.PI/2,sx:wl,sy:wh}),mode:2,tex:T.tex,col:pal.ink,blend:1,rev:rev>=1?2:rev});return out})}
    // ---- caption, painted on the counter front
    if(s.smallWords.length){const z=Zc+1,yt=pp(0,wide?ctop:ctop-2.6,z+2)[1],y0=yt+(wide?48:44),y1=wide?Math.min(pp(0,0,z)[1]-200,y0+260):CAPB,bw=wide?Math.min(960,cw*pcm(z)-70):910,C=capLines(s.smallWords,bw,y1-y0,name==='portrait'?150:wide?150:128),lh=C.size*1.12,th=lh*C.l.length;let y=y0+Math.max(0,(Math.min(y1-y0,wide?999:330)-th)*.4);const k=pcm(z);
      C.l.forEach(([a,b],li)=>{const sp=C.sp*C.size/100,wd=C.wd.map(v=>v*C.size/100);let x=540-(wd.slice(a,b).reduce((p,v)=>p+v+sp,-sp))/2;const base=y+li*lh+C.size*.86;
        for(let i=a;i<b;i++){const w=s.smallWords[i],T=textTex(own,w.w,'Grotesk',C.size*1.2),q=1/1.2/k,ww=T.w*q,hh=T.h*q,[X,Y]=un(x-T.m.l/1.2,base+T.m.d/1.2,z),it={x:X-T.P*q+ww/2,y:Y-T.P*q,z,sx:ww,sy:hh};
          L.push(t=>{const p=clamp((t-w.at)/.17);if(p<=0)return[];const e=ease.out3(p);return[{mesh:K.card,m:xf({...it,y:it.y-(1-e)*1.6}),mode:2,tex:T.tex,col:[.96,.93,.87],unlit:1,alpha:Math.min(1,p*2.2),blend:1}]});x+=wd[i]+sp}})}
    const hi=r();o.key=[{p:[-lerp(84,122,hi),lerp(84,122,r()),lerp(290,340,r())],barn:[lerp(.30,.38,r()),lerp(.40,.56,r()),.05,lerp(.10,.34,r())]},{p:[lerp(84,122,r()),lerp(84,122,1-hi),lerp(290,340,r())],barn:[lerp(.30,.38,r()),lerp(.40,.56,r()),.05,-lerp(.10,.34,r())]}];
    if(name==='shadowplay'){o.key=[{p:[-25,56,150],barn:[.62,.62,.06,.16]},{p:[27,62,150],barn:[.62,.62,.06,-.2]}];o.gain=[.52,.52]}
    if(wide)o.key=[{p:[-150,150,330],barn:[.40,.62,.06,.2]},{p:[150,128,330],barn:[.40,.62,.06,-.24]}];
    o.vline=(line-6)/S.h;return o};
  const sets=new Map(),setOf=s=>{if(!sets.has(s.n)){for(const[n,o]of sets)if(n<s.n-1||n>s.n+1){E.free(o.own);sets.delete(n)}sets.set(s.n,makeSet(s))}return sets.get(s.n)};
  let up=-1;
  const shoot=(s,t,bmp,o={})=>{const q=setOf(s),pal=o.pal||q.pal,life=clamp((t-s.t0)/Math.max(1,s.out-s.t0)),e=lerp(life,ease.out3(life),.5),push=(s.n%2?lerp(1.025,.985,e):lerp(.975,1.03,e)),cx=(s.n%2?-1:1)*lerp(-1,1,e)*(q.name==='letters'?2.6:5)+1.2*Math.sin(t*.9+s.n);
    const d=q.cam.z/push,Y=q.spec.hy+F*(q.HT-q.cam.y)/d,cam={x:cx+(o.dx||0),y:q.cam.y,z:d,f:F,X:q.cam.X+F*cx/d,Y};
    const g=o.gain||[1,1],lights=q.key.map((k,i)=>({p:[k.p[0]+9*Math.sin(t*.55+i*2+s.n),k.p[1]+4*Math.sin(t*.7+i),k.p[2]],at:[(i?1:-1)*(q.name==='shadowplay'?12:q.name==='letters'?50:46),q.name==='letters'?84:104,-70],c:(o.c?o.c[i]:pal.c[i]).map(v=>v*g[i]*q.gain[i]*1.12),barn:k.barn}));
    const items=[...q.items];for(const f of q.L)items.push(...f(t));
    if(up!==bmp){E.speaker(bmp);up=bmp}
    items.push({mesh:K.card,m:xf({x:spk.x,y:q.HT-(S.h-S.headTop)*cm,z:0,sx:spk.w,sy:spk.h}),mode:4,tex:E.speaker.tex||spkTex,cast:1,blend:1,rev:q.vline,hide:q.name==='shadowplay'});
    // the speaker has to be drawn after what is on the wall and before what stands in front
    items.sort((a,b)=>(a.blend||0)-(b.blend||0)||((a.blend===1?a.m[14]:0)-(b.blend===1?b.m[14]:0)));
    const a=q.amb*(g[0]+g[1])/2;return E.render({cam,lights,amb:[a,a,a*1.08],expo:(o.expo||1)*1.28,gobo:q.gobo&&{...q.gobo(t)},seed:Math.floor(t*50)%97/97,px:[1/S.w,1/S.h],items})};
  const spkTex=E.speaker(await createImageBitmap(new ImageData(2,2)));

  // ---- frame
  const[bl,bg]=layer(135,240);
  const bloom=g=>{bg.globalCompositeOperation='copy';bg.filter='brightness(.72) contrast(2.6) blur(7px)';bg.drawImage(g.canvas,0,0,135,240);bg.filter='none';g.save();g.globalCompositeOperation='screen';g.globalAlpha=.20;g.imageSmoothingQuality='high';g.drawImage(bl,0,0,W,H);g.restore()};
  const css=(c,m=1)=>`rgb(${c.map(v=>Math.round(255*Math.pow(clamp(1-Math.exp(-v*m*1.4)),1/2.2))).join()})`;
  const grain=(()=>{const[c,g]=layer(256,256),d=g.createImageData(256,256),r=rng(9);for(let i=0;i<d.data.length;i+=4){const v=r()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=16}g.putImageData(d,0,0);return c})();
  const[tmp,tg]=layer();const hold=c=>{tg.globalCompositeOperation='copy';tg.drawImage(c,0,0);tg.globalCompositeOperation='source-over';return tmp};
  // back of a scenery flat: ply, timber frame, soft because it is close to the lens
  const flat=(()=>{const[c,g]=layer(560,960),r=rng(5);g.fillStyle='#3a2a1e';g.fillRect(0,0,560,960);for(let i=0;i<420;i++){g.fillStyle=`rgba(${r()<.5?'20,12,8':'120,88,60'},${r()*.10})`;g.fillRect(r()*560,0,1+r()*5,960)}
    const bar=(x,y,w,h)=>{g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x+9,y+9,w,h);const q=w>h?g.createLinearGradient(0,y,0,y+h):g.createLinearGradient(x,0,x+w,0);q.addColorStop(0,'#8d6a49');q.addColorStop(.5,'#74543a');q.addColorStop(1,'#4c3524');g.fillStyle=q;g.fillRect(x,y,w,h)};bar(0,0,52,960);bar(508,0,52,960);bar(52,120,456,48);bar(52,520,456,48);bar(52,880,456,48);
    const[o,h]=layer(760,960);for(let k=0;k<40;k++){h.globalAlpha=1/(k+1);h.globalAlpha=.09;h.drawImage(c,60+k*2,0)}const[o2,h2]=layer(760,960);for(let k=0;k<4;k++)h2.drawImage(o,0,0);return o2})();
  const TR={
    rollDrop(g,A,B,q,s){const p=PAL[s.light],e1=ease.inOut(clamp(q/.52)),e2=ease.in3(clamp((q-.5)/.5)),top=e2*(H+160)-0,bot=e1*(H+130);g.drawImage(q<.5?A():B(),0,0);
      const y0=q<.5?0:top,y1=q<.5?bot:H;if(y1<=y0)return;const l=g.createLinearGradient(0,0,W,0);l.addColorStop(0,css(p.paper.map((v,i)=>v*(p.c[0][i]*.75+.12))));l.addColorStop(.5,css(p.paper.map((v,i)=>v*(p.c[0][i]*.38+p.c[1][i]*.38+.12))));l.addColorStop(1,css(p.paper.map((v,i)=>v*(p.c[1][i]*.75+.12))));
      const sh=g.createLinearGradient(0,y1,0,y1+170);sh.addColorStop(0,'rgba(8,4,14,.5)');sh.addColorStop(1,'rgba(8,4,14,0)');if(q<.5){g.fillStyle=sh;g.fillRect(0,y1,W,170)}else{const s2=g.createLinearGradient(0,y0-90,0,y0);s2.addColorStop(0,'rgba(8,4,14,0)');s2.addColorStop(1,'rgba(8,4,14,.42)');g.fillStyle=s2;g.fillRect(0,y0-90,W,90)}
      g.fillStyle=l;g.fillRect(0,y0,W,y1-y0);const R=lerp(74,46,q),yt=q<.5?y1:y0;g.fillRect(0,yt-R,W,R*2);const c=g.createLinearGradient(0,yt-R,0,yt+R);c.addColorStop(0,'rgba(10,5,16,.42)');c.addColorStop(.34,'rgba(255,255,255,.34)');c.addColorStop(.6,'rgba(10,5,16,.12)');c.addColorStop(1,'rgba(10,5,16,.62)');g.fillStyle=c;g.fillRect(0,yt-R,W,R*2);g.save();g.translate(0,yt);g.fillStyle=g.createPattern(grain,'repeat');g.fillRect(0,y0-yt,W,y1-y0);g.restore()},
    colourSwitch(g,A,B,q,s,p){const a=PAL[p.light].c,b=PAL[s.light].c;if(q<.5){const k=ease.inOut(clamp(q/.34)),up=clamp((q-.3)/.2);g.drawImage(A({c:a.map((v,i)=>v.map((x,j)=>lerp(x,b[1-i][j],k))),gain:[lerp(1,1.3,k)*(1+up*2),lerp(1,.35,Math.sin(k*3.14))*(1+up*2)],expo:1+up*1.6}),0,0);g.fillStyle=`rgba(255,250,240,${up*up*.9})`}
      else{const k=1-ease.out3(clamp((q-.5)/.5));g.drawImage(B({gain:[1+k*2.4,1+k*2.4],expo:1+k*1.5}),0,0);g.fillStyle=`rgba(255,250,240,${k*k*.85})`}g.fillRect(0,0,W,H)},
    dollyFlat(g,A,B,q,s){const dir=s.n%2?1:-1,e=ease.inOut(q)*.7+q*.3,FW=1000,xl=lerp(W+60,-FW-60,e),D=66;g.save();if(dir<0){g.beginPath();g.rect(0,0,W,H)}
      const cut=(x0,x1,f)=>{const a=dir>0?x0:W-x1,b=dir>0?x1:W-x0;if(b<=0||a>=W)return;const im=f();g.save();g.beginPath();g.rect(a,0,b-a,H);g.clip();g.drawImage(im,0,0);g.restore()};
      if(xl+FW*.13>0)cut(0,xl+FW*.4,()=>A({dx:dir*e*D}));if(xl+FW*.87<W)cut(xl+FW*.6,W+4,()=>B({dx:-dir*(1-e)*D}));
      const x=dir>0?xl:W-xl-FW;const G=g.createLinearGradient(x+30,0,x+FW-30,0);G.addColorStop(0,'rgba(34,24,18,0)');G.addColorStop(.12,'rgb(34,24,18)');G.addColorStop(.88,'rgb(34,24,18)');G.addColorStop(1,'rgba(34,24,18,0)');g.fillStyle=G;g.fillRect(x,0,FW,H);g.drawImage(flat,x,-20,FW,H+40);
      const c=PAL[s.light].c,l=g.createLinearGradient(x,0,x+FW,0),r=v=>v.map(x=>Math.round(clamp(x)*255)).join();l.addColorStop(0,`rgba(${r(c[0])},.55)`);l.addColorStop(.16,`rgba(${r(c[0])},0)`);l.addColorStop(.84,`rgba(${r(c[1])},0)`);l.addColorStop(1,`rgba(${r(c[1])},.55)`);g.globalCompositeOperation='screen';g.globalAlpha=.0;g.fillStyle=l;g.fillRect(x,0,FW,H);g.restore()},
    pull(g,A,B,q,s){const im=hold(A());g.drawImage(B(),0,0);const dir=s.n%2?-1:1,e=ease.in3(q)*.45+ease.inOut(q)*.55,n=54,edge=W*(1-e)-e*60,sh=g.createLinearGradient(edge,0,edge+190,0);g.save();if(dir<0){g.translate(W,0);g.scale(-1,1)}
      sh.addColorStop(0,'rgba(8,4,14,.62)');sh.addColorStop(1,'rgba(8,4,14,0)');g.fillStyle=sh;g.fillRect(edge-2,0,192,H);const amp=clamp(q*4);
      for(let k=0;k<n;k++){const u=k/n,f=v=>edge*v+amp*(8+e*14)*Math.sin(v*34)*(.3+v),x0=f(u),x1=f((k+1)/n),fold=Math.cos(u*34),sag=amp*(6+10*Math.sin(u*34));if(x1<-20)continue;const sx=dir>0?u*W:W-(u+1/n)*W;
        const w=Math.max(1.5,x1-x0+1.4);if(dir<0){g.save();g.translate(x0+w,0);g.scale(-1,1);g.drawImage(im,sx,0,W/n,H,0,-sag-6,w,H+12);g.restore()}else g.drawImage(im,sx,0,W/n,H,x0,-sag-6,w,H+12);
        g.fillStyle=fold>0?`rgba(255,250,240,${.20*fold*amp})`:`rgba(10,4,18,${-.52*fold*amp})`;g.fillRect(x0,-20,w,H+40)}g.restore()},
    strobe(g,A,B,q){const blk=a=>{g.fillStyle=`rgba(4,3,7,${a})`;g.fillRect(0,0,W,H)};
      if(q<.26){const k=ease.inOut(q/.26);g.drawImage(A({gain:[1-k,1-k*.8],expo:1-k*.6}),0,0);g.fillStyle='#040307';for(let i=0;i<6;i++){const h=H/6;g.fillRect(0,i*h,W,h*k*1.02)}}
      else if(q<.36){blk(1)}else if(q<.56){const k=1-(q-.36)/.2;g.drawImage(B({gain:[2.6*k,.15],expo:.55+k*1.1}),0,0);blk(.55*(1-k))}
      else if(q<.62){g.drawImage(B({gain:[.08,.05],expo:.7}),0,0);blk(.35)}else{const k=1-ease.out3((q-.62)/.38);g.drawImage(B({gain:[1+k*1.4,1+k*2.4],expo:1+k*.8}),0,0);g.fillStyle=`rgba(255,250,240,${k*k*.4})`;g.fillRect(0,0,W,H)}},
    barnDoors(g,A,B,q,s){const c=q<.5?ease.inOut(q/.48>1?1:q/.48):1-ease.inOut(clamp((q-.52)/.48));const im=q<.5?A({expo:1+c*.3}):B({expo:1+c*.6}),z=1+c*.05;g.save();g.translate(540,960);g.scale(z,z);g.drawImage(im,-540,-960);g.restore();if(c<=0)return;
      const pc=PAL[s.light].c,col=v=>v.map(x=>Math.round(clamp(x*.9)*255)).join();const leaf=(rot,reach,span,cc)=>{g.save();g.translate(540,960);g.rotate(rot+(1-c)*.10);const y=-reach*(1-c)-6;g.shadowColor='rgba(0,0,0,.75)';g.shadowBlur=60;const l=g.createLinearGradient(0,y-420,0,y);l.addColorStop(0,'#08070b');l.addColorStop(.86,'#1a181f');l.addColorStop(.985,`rgb(${cc})`);l.addColorStop(1,'#0c0a10');g.fillStyle=l;g.beginPath();g.moveTo(-span,y-1500);g.lineTo(span,y-1500);g.lineTo(span*.8,y);g.lineTo(-span*.8,y);g.fill();g.restore()};
      leaf(Math.PI/2,680,1500,col(pc[1]));leaf(-Math.PI/2,680,1500,col(pc[0]));leaf(Math.PI,1080,1100,col(pc[1]));leaf(0,1080,1100,col(pc[0]))}};
  return{async draw(g,t,bmp){let i=0;while(i+1<sc.length&&sc[i+1].t0<=t)i++;const s=sc[i],p=sc[i-1];g.imageSmoothingQuality='high';
    if(p&&t<s.in){const A=o=>shoot(p,t,bmp,o),B=o=>shoot(s,t,bmp,o);g.fillStyle='#050408';g.fillRect(0,0,W,H);TR[s.trans](g,A,B,clamp((t-s.t0)/s.dur),s,p)}
    else{const k=i?1:clamp(t/.45);g.drawImage(shoot(s,t,bmp,i?{}:{gain:[lerp(.55,1,ease.out3(clamp(k*1.8))),lerp(.25,1,ease.out3(clamp(k*1.6-.5)))],expo:1+.35*Math.sin(k*3.14)*(k<1?1:0)}),0,0)}
    bloom(g)}}}
