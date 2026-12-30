// darkroom: living prints on a photographer's editing table, marked up by hand.
import{W,H,clamp,lerp,prog,ease,rng,layer,once,setFont,measure}from'../../core/core.js';
import{hand,canHand,clean,mark,M}from'./marker.js';
import{surface,lamp,blinds,shadow,paper,gloss,backdrop,filmGrain,blank,perfs,PROP,put,loupeRing,ripples,rr,sprite,fbm}from'./kit.js';
export const fonts={DrText:'archivo-800.ttf',DrHand:'kalam-700.ttf'};
// options.mark on any layout: 'underline' | 'circle' | 'none' (mark drawn on the first big word)
export const layouts={
  bigprint:{use:'One key word: large black-and-white print, speaker stepping out of it, word in red grease pencil across the front',big:[1,1],small:5,maxLen:12},
  contact:{use:'Listing, repeating, choosing or a longer phrase: contact sheet of moments, the live frame gets circled',big:[0,1],small:7,maxLen:15},
  crop:{use:'Statement or headline: full-size colour print, huge word behind the head, black cropping cards close in. A second big word goes in front',big:[1,2],small:5,maxLen:15},
  strip:{use:'Movement, time, process, long words: film strip pulled over a light table',big:[1,1],small:6,maxLen:15},
  tray:{use:'Reveal, change, a slow or serious line: print develops in the tray under red safelight, word written in light',big:[0,1],small:6,maxLen:13},
  slides:{use:'Two things side by side or a cause and result: two mounted slides, one big word beside each',big:[2,2],small:6,maxLen:10},
  loupe:{use:'Detail, attention, a close look: magnifier over a contact sheet',big:[1,1],small:5,maxLen:12},
  pile:{use:'Energy or accumulation: prints drop onto a sunlit wooden table on the words',big:[0,1],small:7,maxLen:12},
  teststrip:{use:'A phrase with no single key word: exposure test, one more band appears with each word',big:[0,0],small:7},
};
export const transitions=['glide','drop','loupe','pull','develop','shutter'];
const RED='#d81f16',WHITE='#f6f3ec',INK='#14171a',YEL='#ffc62e',BONE='#f3efe6';

export async function create({words,subject:Q,clip,plan}){
  const S=plan.scenes,static_=once(),meas=layer(8,8)[1],bodyH=Q.bottom-Q.headTop;
  // ---------- speaker sources ----------
  const[mc,mg]=layer(Q.w,Q.h),[bc,bg]=layer(Q.w,Q.h),[sc8,sg8]=layer(Math.ceil(Q.w/10),Math.ceil(Q.h/10));let bwOK=false;
  const edge=(g,w,h)=>{g.globalCompositeOperation='destination-in';const q=g.createLinearGradient(0,0,w,0);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(.035,'#000');q.addColorStop(.965,'#000');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over'};
  const setMain=b=>{mg.clearRect(0,0,Q.w,Q.h);mg.drawImage(b,0,0,Q.w,Q.h);edge(mg,Q.w,Q.h);bwOK=false;sg8.globalCompositeOperation='source-over';sg8.clearRect(0,0,999,999);sg8.filter='blur(1.6px)';sg8.drawImage(mc,0,0,sc8.width,sc8.height);sg8.filter='none';sg8.globalCompositeOperation='source-in';sg8.fillStyle='#000';sg8.fillRect(0,0,999,999)};
  const BW='grayscale(1) contrast(1.16) brightness(1.04)';
  const main=k=>{if(k!=='bw')return mc;if(!bwOK){bg.clearRect(0,0,Q.w,Q.h);bg.filter=BW;bg.drawImage(mc,0,0);bg.filter='none';bwOK=true}return bc};
  const thumbs=new Map();let thumbPx=0;
  const wrap=t=>{const d=clip.duration-.2;t=((t%d)+d)%d;return t};
  const thumb=async(at,t,k,bw)=>{const n=Math.min(Q.count-1,Math.floor(wrap(t)*Q.fps+.001)),key=n+'|'+k+'|'+(bw?1:0);if(thumbs.has(key)){const v=thumbs.get(key);thumbs.delete(key);thumbs.set(key,v);return v}
    const b=await at(n/Q.fps),w=Math.round(Q.w*k),h=Math.round(Q.h*k),[c,g]=layer(w,h);if(bw)g.filter=BW;g.imageSmoothingQuality='medium';g.drawImage(b,0,0,w,h);g.filter='none';edge(g,w,h);thumbs.set(key,c);thumbPx+=w*h;while(thumbPx>7e6&&thumbs.size>8){const o=thumbs.keys().next().value,q=thumbs.get(o);thumbPx-=q.width*q.height;thumbs.delete(o)}return c};
  /** Photograph window: backdrop, speaker, finish. hw = head width / window width, hy = head top / height. */
  const place=(x,y,w,h,{hx=.5,hy=.14,hw=.32})=>{const s=Math.max(hw*w/Q.headW,(h*(1-hy)+6)/bodyH);return{s,x:x+hx*w-Q.headCx*s,y:y+hy*h-Q.headTop*s}};
  const photo=(g,x,y,w,h,o)=>{const p=place(x,y,w,h,o),src=o.src||mc,up=o.out||0,dw=Q.w*p.s,dh=Q.h*p.s;g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.drawImage(backdrop(o.bg||'smoke'),x-w*.03,y-h*.03,w*1.06,h*1.06);o.behind&&o.behind(g,p);g.restore();
    g.save();g.beginPath();g.rect(x,y-up,w,h+up);g.clip();if(!o.src||o.live){g.globalAlpha=.36;g.drawImage(sc8,p.x+dw*.035,p.y+dh*.022,dw,dh);g.globalAlpha=1}g.drawImage(src,p.x,p.y,dw,dh);g.restore();
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();const v=g.createLinearGradient(0,y+h*.55,0,y+h);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,`rgba(0,0,0,${o.foot??.34})`);g.fillStyle=v;g.fillRect(x,y,w,h);
    g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=2;if(!up)g.strokeRect(x,y,w,h);g.restore();return p};
  const print=(g,x,y,w,h,b,o)=>{const bot=o.bot??b;paper(g,x-b,y-b,w+2*b,h+b+bot,o.z||1);photo(g,x,y,w,h,o)};
  // ---------- text ----------
  const flow=sc=>{const R=[];for(const w of sc.words){if(w.big)R.push({b:w});else{const l=R.at(-1);l&&l.s?l.s.push(w):R.push({s:[w]})}}return R};
  const lines=(ws,size,max)=>{setFont(meas,'DrText',size,-.018);const sp=size*.25,w=ws.map(q=>meas.measureText(q.w).width);const fit=lim=>{const L=[[]];let x=0;ws.forEach((q,i)=>{if(x&&x+w[i]>lim){L.push([]);x=0}L.at(-1).push({w:q,x,wd:w[i]});x+=w[i]+sp});return L};if(Math.max(...w)>max)return null;let n=fit(max).length,lo=Math.max(...w),hi=max;for(let i=0;i<9;i++){const m=(lo+hi)/2;fit(m).length<=n?hi=m:lo=m}return fit(hi+.5).map(l=>({l,w:l.at(-1).x+l.at(-1).wd}))};
  const seedOf=w=>w.i*7+3;
  const bigShape=(w,W0,maxH)=>{const tx=clean(w.w);if(canHand(tx)){const q=hand(tx,seedOf(w)),h=Math.min(maxH,1.75*W0/q.aspect),sx=Math.min(1.12,W0/(q.aspect*h)),wt=Math.min(h*.165,sx*h*.215,44);return{tx,q,h,sx,wt,w:q.aspect*h*sx}}
    setFont(meas,'DrHand',100);const m=measure(meas,tx),h0=m.a+m.d,k=Math.min(W0/m.w,maxH/h0);return{tx,font:100*k,h:h0*k,a:m.a*k,l:m.l*k,w:m.w*k,wt:18}};
  /** Vertical stack of captions and big words, sized to its box. Computed once. */
  const stack=(key,segs,b,o={})=>static_(key,()=>{if(!segs.length)return{it:[],h:0,y:b.y+b.h,top:b.y+b.h};const cap=o.cap||72,only=segs.every(s=>s.s);let best;
    for(let f=1;f>.34;f-=.04){let y=0,it=[],bad=false;const cs=Math.round((only?(o.capOnly||cap*1.45)*f:cap*(1-(1-f)*.4)));for(const s of segs){if(it.length)y+=(s.b||it.at(-1).b?.5:.2)*cs+(it.at(-1).b&&o.ul!==0?38+it.at(-1).q.h*.06:0);if(s.s){const L=lines(s.s,cs,b.w);if(!L){bad=true;break}const lh=cs*1.06;it.push({s:L,y,cs,lh});y+=lh*(L.length-1)+cs*.76}else{const q=bigShape(s.b,b.w-34,(o.maxH||300)*f);it.push({b:s.b,q,y});y+=q.h}}if(bad)continue;best={it,h:y};if(y<=b.h)break}
    const top=o.v==='top'?b.y:o.v==='mid'?b.y+(b.h-best.h)/2:b.y+b.h-best.h;for(const i of best.it){i.y+=top;if(i.s)for(const l of i.s)l.x0=o.a==='l'?b.x:o.a==='r'?b.x+b.w-l.w:b.x+(b.w-l.w)/2;else i.x=o.a==='l'?b.x+12:o.a==='r'?b.x+b.w-i.q.w-12:b.x+(b.w-i.q.w)/2}return{...best,top}});
  const caption=(g,i,t,o)=>{setFont(g,'DrText',i.cs,-.018);g.textBaseline='alphabetic';i.s.forEach((l,n)=>{const y=i.y+i.cs*.74+n*i.lh;for(const q of l.l){const p=prog(t,q.w.at,.16);if(p<=0)continue;const e=ease.out3(p),z=1.1-.1*ease.back(p,2.2);g.save();g.globalAlpha*=clamp(p*2.6);g.translate(l.x0+q.x+q.wd/2,y-i.cs*.35+(1-e)*i.cs*.22);g.scale(z,z);if(o.lift){g.fillStyle=`rgba(0,0,0,.5)`;g.fillText(q.w.w,-q.wd/2+2,i.cs*.35+4)}g.fillStyle=o.ink||BONE;g.fillText(q.w.w,-q.wd/2,i.cs*.35);g.restore()}})};
  const writeDur=w=>clamp((w.e-w.s)*1.05,.26,.55);
  const bigWord=(g,sc,w,q,x,y,t,o)=>{const p=prog(t,w.at-.03,writeDur(w));if(p<=0)return;const e=.35*p+.65*ease.inOut(p);
    if(q.q){const P=q.P||(q.P=q.q.S.map(s=>s.map(([u,v])=>[u*q.h*q.sx,v*q.h])));g.save();g.translate(x+q.wt*.2,y);mark(g,P,p>=1?1:.04+.96*(.6*p+.4*e),{color:o.pen||RED,width:q.wt,seed:w.i+1,store:sc.store,key:'w'+w.i,glow:o.glow,glowColor:o.glowColor,shade:o.shade});g.restore()}
    else{g.save();g.beginPath();g.rect(x-20,y-q.h*.3,(q.w+40)*ease.inOut(p),q.h*1.6);g.clip();setFont(g,'DrHand',q.font);g.fillStyle=o.pen||RED;if(o.glow){g.shadowColor=o.glowColor;g.shadowBlur=o.glow}g.fillText(q.tx,x+q.l,y+q.a);g.restore()}};
  const pen=p=>p<=0?0:.06+.94*(.5*p+.5*ease.inOut(p));
  const deco=(g,sc,w,q,x,y,t,o)=>{const k=sc.options.mark||o.mark;if(!k||k==='none')return;const p=pen(prog(t,w.at+writeDur(w)+.03,.3)),wd=clamp(q.h*.055,8,15),op={color:o.markPen||o.pen||RED,width:wd,seed:w.i+9,store:sc.store,key:'d'+w.i,glow:o.glow,glowColor:o.glowColor,shade:o.shade};
    if(k==='underline')mark(g,M.underline(x-8,y+q.h+wd*1.7+8,q.w+18,w.i),p,op);else if(k==='circle')mark(g,M.circle(x+q.w/2,y+q.h/2,Math.min(q.w/2+64,W/2-52),q.h/2+46,w.i),p,op)};
  const drawStack=(g,sc,st,t,o={})=>{st.it.forEach(i=>{if(i.s)caption(g,i,t,o);else{bigWord(g,sc,i.b,i.q,i.x,i.y,t,o);if(i.b===sc.bigWords[0])deco(g,sc,i.b,i.q,i.x,i.y,t,o)}})};
  const split=(sc)=>{const f=flow(sc),n=f.findIndex(s=>s.b);return n<0?[[],f]:[f.slice(0,n),f.slice(n)]};
  // ---------- camera ----------
  const U=(sc,t)=>clamp((t-sc.t0)/Math.max(.6,sc.out-sc.t0),0,1.1);
  const cam=(g,sc,t,d=1)=>{const u=U(sc,t),s=sc.n%2?1:-1,z=1+.034*u*d;g.translate(W/2,H*.42);g.scale(z,z);g.rotate(s*(.004-.009*u)*d);g.translate(-W/2+s*(6-12*u)*d,-H*.42)};
  const pin=(g,cx,cy,a,f)=>{g.save();g.translate(cx,cy);g.rotate(a);f(g);g.restore()};
  /** object settling onto the table: returns lift 1..0 */
  const land=(t,at,d=.3)=>{const p=prog(t,at,d);return p<=0?1:1-ease.back(p,1.1)};
  const film=(g,x,y,w,h)=>{const q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,'#1c1512');q.addColorStop(.5,'#120e0d');q.addColorStop(1,'#1c1512');g.fillStyle=q;g.fillRect(x,y,w,h);g.fillStyle='rgba(255,255,255,.13)';g.fillRect(x,y,w,1.5);g.fillRect(x,y+h-1.5,w,1.5)};
  const ticks=(g,x,y,w,off,step)=>{g.fillStyle='rgba(255,176,62,.85)';for(let X=x-((off%step)+step)%step;X<x+w;X+=step){g.beginPath();g.moveTo(X,y-7);g.lineTo(X+12,y);g.lineTo(X,y+7);g.fill();g.fillRect(X+26,y-1.5,30,3)}};

  // ---------- scenes ----------
  const D={
    async bigprint(g,t,sc){const[pre,post]=split(sc),z=1-land(t,sc.t0,.42);
      surface(g,'felt');lamp(g,t,470,700,.74);
      const st1=stack(sc.n+'a',pre,{x:80,y:118,w:920,h:180},{cap:78,v:'mid'}),hasPre=st1.it.length,py=hasPre?452:380,ph=hasPre?960:1030;
      put(g,PROP.can(),150,1772,.5,1.05);put(g,PROP.pencil(),820,1790,-.12+.01*Math.sin(t),1);
      // an older print underneath
      pin(g,560,py+ph/2+20,.055,g=>{paper(g,-446,-ph/2-40,892,ph+140,1);g.drawImage(backdrop('smoke'),-406,-ph/2,812,ph)});
      const a=-.018+.006*Math.sin(t*.6);pin(g,540,py+ph/2,a,g=>{print(g,-420,-ph/2,840,ph,46,{bg:'paper',src:main('bw'),live:1,hx:.5,hy:-.1,hw:.38,out:400,bot:120,z:1.6});filmGrain(g,-420,-ph/2,840,ph,t,.2);gloss(g,-466,-ph/2-46,932,ph+166,t,.11)});
      const st2=stack(sc.n+'b',post,{x:66,y:py+ph*.6,w:948,h:1692-(py+ph*.6)},{cap:76,maxH:350,v:'mid'});
      if(hasPre)drawStack(g,sc,st1,t);
      // caption after the word sits on a black strip so it reads over print and felt alike
      for(const i of st2.it)if(i.s)tag(g,i,t,INK);drawStack(g,sc,st2,t,{pen:RED,mark:'underline',shade:.25})},

    async contact(g,t,sc,X){const u=U(sc,t),segs=flow(sc),has=sc.bigWords.length;surface(g,'light');
      const st=stack(sc.n+'a',segs,{x:80,y:1262,w:920,h:430},{cap:78,maxH:230,capOnly:118,v:'mid'});
      const fw=432,fh=300,gx=22,row=436,cy=560,key=sc.t0+.35;
      g.save();g.translate(540,cy);g.scale(1+.05*u,1+.05*u);g.rotate(-.052);g.translate(-540-10*u,-cy);
      const T=[[-1,-1,2.6],[0,-1,5.2],[1,-1,-2.2],[-1,0,-1.1],[1,0,1.4],[-1,1,5.2],[0,1,-2.2],[1,1,2.6]];
      shadow(g,-200,-240,1480,1296,.9,.5);g.fillStyle='#0b0b0c';g.fillRect(-200,-240,1480,1296);
      for(let r=-1;r<=1;r++){const y=cy+r*row-fh/2;film(g,-200,y-60,1480,fh+120);perfs(g,-200,y-46,1480,r*17,30,'rgba(226,230,230,.88)');perfs(g,-200,y+fh+25,1480,r*17,30,'rgba(226,230,230,.88)');
        for(let c=-1;c<=1;c++){const x=540+c*(fw+gx)-fw/2;if(r||c){const q=T.find(k=>k[0]===c&&k[1]===r),im=await X.thumb(q[2]+t,.4,1);photo(g,x,y,fw,fh,{bg:(r+c)%2?'paper':'smoke',src:im,hy:.1,hw:.24+.05*((r*c+3)%2),hx:.5+.03*c})}else photo(g,x,y,fw,fh,{bg:'paper',src:main('bw'),live:1,hy:.08,hw:.3})}}
      const dim=prog(t,key,.35)*.5;g.fillStyle=`rgba(6,6,8,${dim})`;g.beginPath();g.rect(-200,-240,1480,1296);g.rect(540-fw/2,cy-fh/2,fw,fh);g.fill('evenodd');
      gloss(g,-200,-240,1480,1296,t,.09);
      mark(g,M.cross(540-fw*1.5-gx+90,cy-row-30,230,150),pen(prog(t,key-.22,.22)),{color:YEL,width:13,seed:3,store:sc.store,key:'x1'});
      mark(g,M.circle(540,cy,fw/2+42,fh/2+48,sc.n+2),pen(prog(t,key,.42)),{color:RED,width:19,seed:5,store:sc.store,key:'c'});g.restore();
      lamp(g,t,540,620,.2);put(g,PROP.pencil(),800,1800,-.07,1);drawStack(g,sc,st,t,{ink:INK,pen:RED,mark:has?'underline':0,shade:.12})},

    async crop(g,t,sc){const[pre,rest]=split(sc),big=rest[0].b,after=rest.slice(1),u=U(sc,t),bg=['teal','ochre','brick'][(sc.v||0)%3];
      const bx={x:80,y:1290,w:920,h:400},st=stack(sc.n+'b',after,bx,{cap:78,maxH:250,capOnly:104,ul:0}),st1=stack(sc.n+'a',pre,{x:80,y:112,w:920,h:92},{cap:78,v:'mid'});
      const shut=ease.back(prog(t,sc.t0+.06,.5),1.05),topY=st1.it.length?232:96,botY=after.length?st.top-60:1792;
      const q=static_(sc.n+'q',()=>bigShape(big,900,440)),wy=topY+70,headTop=wy+q.h*(q.h>300?.76:.93);
      const p=photo(g,-60,-60,W+120,H+120,{bg,hx:.5+.012*Math.sin(t*.4),hy:(headTop+60)/(H+120),hw:.4+.012*u,foot:.55,behind:g=>{g.save();const st=(W-q.w)/2;bigWord(g,sc,big,q,st,wy,t,{pen:bg==='ochre'?'#fffaf0':'#fff6e6',shade:.3});g.restore()}});
      filmGrain(g,0,0,W,H,t,.13);gloss(g,0,0,W,H,t,.08);
      // black cropping cards
      const card=(x,y,w,h)=>{shadow(g,x,y,w,h,1.4,.75);const q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,'#26292c');q.addColorStop(1,'#101113');g.fillStyle=q;g.fillRect(x,y,w,h);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(x,y,w,2);g.fillRect(x,y,2,h)};
      const o=(1-shut)*420,sw=40;g.save();g.rotate(.0016);
      pin(g,0,0,0,()=>{card(-80-o,-90-o,sw+80,H+200);card(-80-o,-90-o,W+200,topY+90)});card(W-sw+o,topY-30+o,sw+90,H);card(-90+o,botY+o,W+200,H-botY+120);g.restore();
      const k=prog(t,sc.t0+.45,.45);mark(g,M.crop(sw+22,topY+22,W-2*sw-44,botY-topY-44,64),k,{color:YEL,width:9,seed:2,store:sc.store,key:'cr'});
      if(botY>1700)put(g,PROP.pencil('#e2b31d'),760,1858,-.02,.9);else put(g,PROP.ruler(),600,1836,-.012,1);
      drawStack(g,sc,st1,t);drawStack(g,sc,st,t,{pen:YEL,mark:'none'})},

    async strip(g,t,sc,X){const[pre,post]=split(sc),u=U(sc,t);surface(g,'light');lamp(g,t,540,900,.26,'10,20,30');
      const fw=880,fh=640,cy=750,step=fw+46,dt=t-sc.t0,off=ease.out5(prog(dt,0,.75)),sx=lerp(step*.55,-22*dt,off);
      const st1=stack(sc.n+'a',pre,{x:80,y:112,w:920,h:176},{cap:78,v:'mid'}),st=stack(sc.n+'b',post,{x:80,y:1236,w:920,h:456},{cap:78,maxH:290,v:'mid'});
      g.save();g.translate(540,cy);g.rotate(-.035);g.translate(-540,-cy);const top=cy-fh/2-118,hh=fh+236;shadow(g,-240,top,1560,hh,1.1,.55);film(g,-240,top,1560,hh);
      const po=-sx;perfs(g,-240,top+18,1560,po,54,'#e9f3f5');perfs(g,-240,top+hh-55,1560,po,54,'#e9f3f5');ticks(g,-240,top+80,1560,po,step/2);ticks(g,-240,top+hh-80,1560,po+90,step/2);
      for(const c of[-1,0,1]){const x=540-fw/2+c*step+sx;if(x>1240||x+fw<-160)continue;const im=c?await X.thumb(t+(c<0?-1.6:2.3),.5,0):mc;photo(g,x,cy-fh/2,fw,fh,{bg:'sky',src:im,live:!c,hy:.07,hw:.27,foot:.2});if(c){g.fillStyle='rgba(8,8,10,.4)';g.fillRect(x,cy-fh/2,fw,fh)}}
      filmGrain(g,-60,cy-fh/2,1200,fh,t,.12);gloss(g,-240,top,1560,hh,t,.12);
      g.restore();
      put(g,sprite('mini',420,420,g=>{loupeRing(g,200,190,120,1)}),905,1800,0,1);drawStack(g,sc,st1,t,{ink:INK});drawStack(g,sc,st,t,{ink:INK,pen:'#1a1d22',markPen:RED,mark:'underline',shade:.12})},

    async tray(g,t,sc){const[pre,post]=split(sc),only=!sc.bigWords.length,u=U(sc,t);surface(g,'bench');
      const segT=only?[]:pre,segB=post,st1=stack(sc.n+'a',segT,{x:80,y:112,w:920,h:170},{cap:78,v:'mid'}),st=stack(sc.n+'b',segB,{x:80,y:1250,w:920,h:440},{cap:78,maxH:270,capOnly:112,v:'mid',ul:0});
      const x=84,y=st1.it.length?316:180,w=912,h=1196-y+(-0),a=.012*Math.sin(t*.9),dev=clamp((t-sc.t0+.05)/clamp((sc.out-sc.t0)*.55,.5,1.1));
      // enamel tray
      shadow(g,x,y,w,h,2.2,.8);const q=g.createLinearGradient(x,y,x+w,y+h);q.addColorStop(0,'#fff');q.addColorStop(1,'#a5a5a5');g.fillStyle=q;rr(g,x,y,w,h,54);g.fill();g.fillStyle='rgba(0,0,0,.5)';rr(g,x+24,y+24,w-48,h-48,38);g.fill();const q2=g.createLinearGradient(0,y,0,y+h);q2.addColorStop(0,'#5b5b5b');q2.addColorStop(.12,'#a8a8a8');q2.addColorStop(1,'#c4c4c4');g.fillStyle=q2;rr(g,x+30,y+34,w-60,h-62,32);g.fill();
      g.save();rr(g,x+30,y+34,w-60,h-62,32);g.clip();ripples(g,x,y,w,h,t,.25);
      const pw=700,ph=h-190;pin(g,x+w/2+6*Math.sin(t*.7),y+h/2+5*Math.cos(t*.8),-.024+a,g=>{shadow(g,-pw/2-26,-ph/2-26,pw+52,ph+52,1.1,.55);g.fillStyle='#d2cec6';g.fillRect(-pw/2-26,-ph/2-26,pw+52,ph+52);photo(g,-pw/2,-ph/2,pw,ph,{bg:'paper',src:main('bw'),live:1,hy:.09,hw:.42,foot:.12});blank(g,-pw/2,-ph/2,pw,ph,dev);filmGrain(g,-pw/2,-ph/2,pw,ph,t,.15)});
      ripples(g,x,y,w,h,t+40,.11);gloss(g,x,y,w,h,t*1.4,.14);g.restore();
      put(g,PROP.tongs(),985,y+h-330+10*Math.sin(t*.8),.42+.016*Math.sin(t*1.1),.9);
      g.globalCompositeOperation='multiply';g.fillStyle='rgb(255,58,34)';g.fillRect(-90,-120,W+180,H+240);g.globalCompositeOperation='source-over';lamp(g,t,500,620,.74,'14,0,2');
      const b=g.createRadialGradient(150,60,0,150,60,640);b.addColorStop(0,'rgba(255,70,30,.34)');b.addColorStop(1,'rgba(255,40,20,0)');g.globalCompositeOperation='screen';g.fillStyle=b;g.fillRect(-90,-120,W+180,H);g.globalCompositeOperation='source-over';
      const o={ink:'#ffe6da',pen:'#fff1e6',glow:34,glowColor:'rgba(255,66,24,.95)',mark:'none',lift:1};drawStack(g,sc,st1,t,o);drawStack(g,sc,st,t,o)},

    async slides(g,t,sc,X){const f=flow(sc),i1=f.findIndex(s=>s.b),i2=f.findIndex((s,n)=>n>i1&&s.b),[b1,b2]=sc.bigWords;surface(g,'mat');lamp(g,t,420,560,.66,'0,8,10');
      const cap=78,A=stack(sc.n+'a',f.slice(0,i1),{x:80,y:112,w:920,h:168},{cap,v:'mid'}),B=stack(sc.n+'b',f.slice(i1+1,i2),{x:80,y:866,w:920,h:160},{cap,v:'mid'}),C=stack(sc.n+'c',f.slice(i2+1),{x:80,y:1586,w:920,h:112},{cap,v:'mid'});
      put(g,PROP.ruler(),560,1790,-.03,1);
      const sz=500,y1=A.it.length?566:480,y2=B.it.length?1300:1190,wb=452;
      const slide=async(x,y,a,at,src,bg)=>{const l=land(t,at,.34);if(l>=1)return;pin(g,x+l*120,y-l*260,a+l*.22,g=>{const k=1+Math.max(0,l)*.35;g.scale(k,k);g.globalAlpha=clamp((1-l)*4);shadow(g,-sz/2,-sz/2,sz,sz,1+Math.max(0,l)*3,.55);const q=g.createLinearGradient(-sz/2,-sz/2,sz/2,sz/2);q.addColorStop(0,'#fbfbf8');q.addColorStop(1,'#c9ccca');g.fillStyle=q;rr(g,-sz/2,-sz/2,sz,sz,26);g.fill();g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=2;rr(g,-sz/2+1,-sz/2+1,sz-2,sz-2,25);g.stroke();g.strokeStyle='rgba(0,0,0,.13)';g.lineWidth=2;rr(g,-sz/2+20,-sz/2+20,sz-40,sz-40,14);g.stroke();
        const iw=sz-108,ih=sz-108;g.fillStyle='#16181a';rr(g,-iw/2-7,-ih/2-7,iw+14,ih+14,12);g.fill();photo(g,-iw/2,-ih/2,iw,ih,{bg,src:src||mc,live:!src,hy:.09,hw:.4});filmGrain(g,-iw/2,-ih/2,iw,ih,t,.1);gloss(g,-iw/2,-ih/2,iw,ih,t,.2)})};
      await slide(312,y1,-.045,sc.n?sc.t0-.32:-1,null,'teal');await slide(768,y2,.04,Math.max(sc.in,b2.at-.24),await X.thumb(t+3.1,.56,0),'ochre');
      const q1=static_(sc.n+'q1',()=>bigShape(b1,wb-34,330)),q2=static_(sc.n+'q2',()=>bigShape(b2,wb-56,330)),X1=574+(wb-q1.w)/2,X2=62+(wb-40-q2.w)/2;
      bigWord(g,sc,b1,q1,X1,y1-q1.h/2,t,{pen:WHITE});deco(g,sc,b1,q1,X1,y1-q1.h/2,t,{pen:WHITE,mark:'none'});bigWord(g,sc,b2,q2,X2,y2-q2.h/2,t,{pen:YEL});
      const pu=pen(prog(t,b2.at+writeDur(b2)+.04,.28));mark(g,M.underline(X2-4,y2+q2.h/2+30,q2.w+12,1),pu,{color:RED,width:15,seed:4,store:sc.store,key:'u2'});
      for(const s of[A,B,C])drawStack(g,sc,s,t)},

    async loupe(g,t,sc,X){const segs=flow(sc),u=U(sc,t);surface(g,'felt');
      const st=stack(sc.n+'a',segs,{x:80,y:1180,w:920,h:512},{cap:78,maxH:270,v:'mid'}),fw=520,fh=350,row=492,cy=610;
      g.save();g.translate(540,cy);g.rotate(.06);g.translate(-540-30*u,-cy);shadow(g,-240,-250,1560,1370,1,.6);g.fillStyle='#0a0a0b';g.fillRect(-240,-250,1560,1370);
      for(let r=-1;r<=1;r++){const y=cy+r*row-fh/2;film(g,-240,y-62,1560,fh+124);perfs(g,-240,y-48,1560,r*23,32,'rgba(214,220,222,.8)');perfs(g,-240,y+fh+25,1560,r*23,32,'rgba(214,220,222,.8)');for(let c=-1;c<=1;c++){const x=540+c*(fw+24)-fw/2;photo(g,x,y,fw,fh,{bg:'smoke',src:await X.thumb(t+[2.2,-1.4,4.1][((r*2+c)%3+3)%3],.4,1),hy:.09,hw:.28})}}
      g.fillStyle='rgba(5,6,8,.5)';g.fillRect(-240,-250,1560,1370);g.restore();lamp(g,t,540,560,.6);
      const fade=g.createLinearGradient(0,1020,0,1240);fade.addColorStop(0,'rgba(8,9,11,0)');fade.addColorStop(1,'rgba(8,9,11,.9)');g.fillStyle=fade;g.fillRect(-60,1020,W+120,H);
      const l=ease.out5(prog(t,sc.t0,.62)),x=540+(1-l)*(sc.n%2?620:-620)+6*Math.sin(t*.8),y=cy+(1-l)*180+5*Math.cos(t*.7),r=424;
      g.save();g.beginPath();g.arc(x,y,r+3,0,7);g.clip();photo(g,x-r-20,y-r-20,2*r+40,2*r+40,{bg:'paper',src:main('bw'),live:1,hy:.13,hw:.46+.03*u,hx:.5+(1-l)*.3,foot:.2});filmGrain(g,x-r,y-r,2*r,2*r,t,.25);g.restore();loupeRing(g,x,y,r,1.2);
      put(g,PROP.pencil(),250,1795,.09,.95);drawStack(g,sc,st,t,{pen:YEL,mark:'underline',markPen:RED})},

    async pile(g,t,sc,X){const segs=flow(sc),has=sc.bigWords.length;surface(g,'wood');
      const st=stack(sc.n+'a',segs,{x:80,y:1236,w:920,h:456},{cap:80,maxH:280,capOnly:124,v:'mid'}),ws=sc.words,n=Math.min(4,Math.max(2,Math.ceil(ws.length/2))),cy=640;
      const pos=[[330,560,-.13],[770,610,.12],[430,760,.07],[540,cy,-.028]].slice(4-n),bgs=['brick','ochre','sky','teal'];
      for(let i=0;i<n;i++){const last=i===n-1,at=i?Math.max(sc.in,ws[Math.min(ws.length-1,Math.round(i*(ws.length-1)/n))].at)-.2:sc.t0-.4,l=land(t,at,.3);if(l>=1)continue;const[x,y,a]=pos[i],w=last?720:560,h=last?820:660;
        const src=last?null:await X.thumb(t+[-2.4,3.3,1.7][i],.62,0);pin(g,x+l*(i%2?190:-190),y-l*340,a+l*(i%2?.3:-.3),g=>{const k=1+Math.max(0,l)*.4;g.scale(k,k);g.globalAlpha=clamp((1-l)*5);print(g,-w/2,-h/2,w,h,34,{bg:bgs[(i+4-n+sc.n)%4],src:src||undefined,live:!src,hy:.12,hw:.38,z:1.1+Math.max(0,l)*3,foot:.2});gloss(g,-w/2,-h/2,w,h,t,.13)})}
      blinds(g,t);lamp(g,t,430,600,.6,'12,5,2');const fade=g.createLinearGradient(0,1080,0,1330);fade.addColorStop(0,'rgba(18,9,4,0)');fade.addColorStop(1,'rgba(18,9,4,.72)');g.fillStyle=fade;g.fillRect(-60,1080,W+120,H);
      put(g,PROP.can(),900,1786,-.35,1);drawStack(g,sc,st,t,{pen:'#fff4df',markPen:RED,mark:has?'underline':0,lift:1})},

    async teststrip(g,t,sc){const ws=sc.words,n=clamp(ws.length,3,7);surface(g,'mat');lamp(g,t,480,640,.66,'0,8,10');
      const st=stack(sc.n+'a',flow(sc),{x:80,y:1226,w:920,h:466},{capOnly:128,v:'mid'}),x=130,y=190,w=820,h=900;put(g,PROP.ruler(),600,1800,.02,1);
      pin(g,540,640,.016,g=>{g.translate(-540,-640);print(g,x,y,w,h,48,{bg:'paper',src:main('bw'),live:1,hy:.1,hw:.38,z:1.4,foot:.2});filmGrain(g,x,y,w,h,t,.2);
        const bw=w/n,end=ws.at(-1).at+.12;for(let i=0;i<n;i++){const at=ws.length<n?sc.in+i*.14:ws[i].at,p=ease.inOut(prog(t,at-.04,.2)),fix=ease.inOut(prog(t,end,.4)),k=i/(n-1)*2-1,X0=x+i*bw,W0=bw+.7;if(p<1){g.fillStyle=`rgba(243,241,235,${1-p})`;g.fillRect(X0,y,W0,h)}const a=Math.abs(k)*.46*(1-fix)*p;if(a>.004){g.fillStyle=k<0?`rgba(246,244,238,${a})`:`rgba(8,9,11,${a*1.25})`;g.fillRect(X0,y,W0,h)}if(i){g.fillStyle=`rgba(255,255,255,${.5*(1-fix)*p})`;g.fillRect(X0-1,y,2,h)}}
        gloss(g,x-48,y-48,w+96,h+96,t,.12);mark(g,M.crop(x+26,y+26,w-52,h-52,92),pen(prog(t,end+.05,.35)),{color:RED,width:13,seed:6,store:sc.store,key:'c'})});drawStack(g,sc,st,t)},
  };
  const tag=(g,i,t,col)=>{const p=ease.out5(prog(t,i.s[0].l[0].w.at-.08,.2));if(p<=0)return;i.s.forEach((l,n)=>{if(t<l.l[0].w.at-.1)return;const x=l.x0-28,y=i.y+n*i.lh-i.cs*.19,h=i.lh+2;g.fillStyle=col;g.fillRect(x,y,(l.w+56)*(n?1:p),h+(n===i.s.length-1?i.cs*.1:0))})};
  {const c={};for(const s of S){s.v=c[s.layout]=(c[s.layout]??-1)+1}}

  // ---------- frame ----------
  const [ca,ga]=layer(),[cb,gb]=layer(),[cm,gm]=layer(W/2,H/2);
  const scene=async(g,t,sc,X)=>{sc.store=sc.store||new Map();g.save();cam(g,sc,t);await D[sc.layout](g,t,sc,X);g.restore()};
  const smear=(g,n,f)=>{if(n<2){g.save();f(0,g);g.restore();return}gm.save();gm.setTransform(.5,0,0,.5,0,0);for(let i=0;i<n;i++){gm.save();gm.globalAlpha=1/(i+1);f((i+.5)/n-.5,gm);gm.restore()}gm.restore();g.drawImage(cm,0,0,W,H)};
  const TR={
    glide(g,A,B,p,s){const d=[[1,0],[0,1],[-1,0],[0,-1]][s.n%4],e=q=>{q=clamp(q);return q<.5?8*q**4:1-(-2*q+2)**4/2},gap=30,LX=(W+gap)*d[0],LY=(H+gap)*d[1];g.fillStyle='#08080a';g.fillRect(0,0,W,H);
      const v=Math.abs(e(p+.03)-e(p-.03));smear(g,v*H<14?1:Math.min(18,4+Math.ceil(v*70)),(o,g)=>{const q=e(p+o*.06),z=1+.05*Math.sin(p*Math.PI);g.translate(W/2,H/2);g.scale(z,z);g.translate(-W/2-LX*q,-H/2-LY*q);g.drawImage(A,0,0);g.drawImage(B,LX,LY);
        // metal edge between the tables
        const k=d[0]?g.createLinearGradient(d[0]>0?W:-gap,0,d[0]>0?W+gap:0,0):g.createLinearGradient(0,d[1]>0?H:-gap,0,d[1]>0?H+gap:0);k.addColorStop(0,'#0a0b0c');k.addColorStop(.25,'#8d949a');k.addColorStop(.45,'#3a3e42');k.addColorStop(1,'#050506');g.fillStyle=k;d[0]?g.fillRect(d[0]>0?W-1:-gap-1,0,gap+2,H):g.fillRect(0,d[1]>0?H-1:-gap-1,W,gap+2)})},
    drop(g,A,B,p,s){const a=clamp(p/.46),b=ease.inOut(clamp((p-.46)/.54)),r=(s.n%2?1:-1);g.drawImage(A,0,0);g.fillStyle=`rgba(0,0,0,${.3*a})`;g.fillRect(0,0,W,H);const f=1-a*a,z=p<.46?lerp(.8,1.24,f):lerp(.8,1,b)+.012*Math.sin(clamp((p-.46)/.2)*Math.PI),bd=54;
      const one=(k,al)=>{g.save();g.globalAlpha=al;g.translate(W/2+r*150*k,H/2-430*k);g.rotate(r*(.035*(1-b)+.16*k));g.scale(z,z);g.translate(-W/2,-H/2);shadow(g,-bd,-bd,W+2*bd,H+2*bd,1.6+6*k,.6);g.fillStyle='#f6f4ee';g.fillRect(-bd,-bd,W+2*bd,H+2*bd);g.drawImage(B,0,0);g.restore()};one(f,clamp(a*5))},
    loupe(g,A,B,p,s){const r=s.n%2?1:-1,a=ease.out3(clamp(p/.45)),b=ease.inOut(clamp((p-.3)/.7)),R=lerp(250,1260,b),x=W/2+r*(1-a)*760,y=lerp(H*.42,H/2,b)+(1-a)*260;g.drawImage(A,0,0);g.save();g.beginPath();g.arc(x,y,R+2,0,7);g.clip();const z=lerp(1.5,1,b),m=clamp((p-.16)/.2);g.save();g.translate(x,y);g.scale(z,z);g.translate(-lerp(x,W/2,b),-lerp(y,H/2,b));g.drawImage(A,0,0);g.globalAlpha=m;g.drawImage(B,0,0);g.restore();g.restore();if(R<1240)loupeRing(g,x,y,R,1.6)},
    pull(g,A,B,p,s){const e=ease.inOut(p),k=Math.sin(Math.PI*clamp(p*1.04))**.8,z=1-.2*k,gap=110,d=s.n%2?1:-1,L=(H+gap)*d;const v=(ease.inOut(clamp(p+.03))-ease.inOut(clamp(p-.03)));g.fillStyle='#e6eff1';g.fillRect(0,0,W,H);
      smear(g,v*H<14?1:Math.min(18,4+Math.ceil(v*70)),(o,g)=>{const q=e+o*v,m=66;g.translate(W/2,H/2);g.scale(z,z);g.translate(-W/2,-H/2-L*q);g.fillStyle='#120e0d';g.fillRect(-m*2.1,-H*2.4,W+m*4.2,H*6);g.fillStyle='#e6eff1';for(let y=-H*1.6;y<H*2.6;y+=104){rr(g,-m*1.55,y,50,68,12);g.fill();rr(g,W+m*1.55-50,y,50,68,12);g.fill()}g.drawImage(A,0,0);g.drawImage(B,0,L)})},
    develop(g,A,B,p,s){const a=ease.out3(clamp(p/.36)),dev=clamp((p-.3)/.7);if(p<.36){g.drawImage(A,0,0);g.fillStyle='rgba(0,0,0,'+.3*a+')';g.fillRect(0,0,W,H);g.save();g.translate(W/2,H/2+(1-a)*H*1.12);g.rotate((1-a)*.09);g.translate(-W/2,-H/2);shadow(g,-70,-70,W+140,H+140,3,.6);g.drawImage(B,0,0);blank(g,-80,-80,W+160,H+160,dev*.9);g.restore()}else{g.drawImage(B,0,0);blank(g,0,0,W,H,dev)}},
    shutter(g,A,B,p){const o=p<.42?1-ease.in3(p/.42)*1:ease.inOut(clamp((p-.5)/.5)),R=1210*o,N=8,rot=.5*(1-o)+.2;g.drawImage(p<.46?A:B,0,0);if(o<1){g.save();g.translate(W/2,H/2);g.rotate(rot);const V=i=>[Math.cos(i/N*2*Math.PI)*R,Math.sin(i/N*2*Math.PI)*R];
        for(let i=0;i<N;i++){const[a,b]=V(i),[c,d]=V(i+1),th=(i+1)/N*2*Math.PI,far=2600,u=[Math.cos(th-1.05),Math.sin(th-1.05)],th0=i/N*2*Math.PI,u0=[Math.cos(th0-1.05),Math.sin(th0-1.05)];g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.lineTo(c+u[0]*far,d+u[1]*far);g.lineTo(a+u0[0]*far,b+u0[1]*far);g.closePath();const q=g.createLinearGradient(a,b,a+u0[0]*700,b+u0[1]*700),l=.5+.5*Math.cos(th0+rot+2.2);q.addColorStop(0,`rgb(${34+l*46|0},${36+l*47|0},${40+l*50|0})`);q.addColorStop(1,'#0c0d0f');g.fillStyle=q;g.fill();g.strokeStyle='rgba(0,0,0,.75)';g.lineWidth=5;g.stroke();g.strokeStyle=`rgba(255,255,255,${.1+.25*l})`;g.lineWidth=1.6;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()}g.restore()}
      const f=p>.52?Math.max(0,1-(p-.52)/.46)**1.5:0;if(f>0){const q=g.createRadialGradient(W/2,H*.45,0,W/2,H*.45,1200);q.addColorStop(0,`rgba(255,253,246,${.92*f})`);q.addColorStop(1,`rgba(255,250,240,${.5*f})`);g.fillStyle=q;g.fillRect(0,0,W,H)}},
  };
  const draw=async(g,t,sp,at)=>{setMain(sp);const X={thumb:(q,k,bw)=>thumb(at,q,k,bw)};let n=S.length-1;while(n>0&&t<S[n].t0)n--;const sc=S[n];
    S.forEach((s,i)=>{if(s.store&&(t>s.out+.3||t<s.t0-1)&&i!==n)s.store=null});
    if(n&&t<sc.in){const p=clamp((t-sc.t0)/sc.dur);await scene(ga,t,S[n-1],X);await scene(gb,t,sc,X);TR[sc.trans](g,ca,cb,p,sc);return}
    if(!n&&t<.5){const p=ease.out3(clamp(t/.45));g.save();const z=1.06-.06*p;g.translate(W/2,H/2);g.scale(z,z);g.translate(-W/2,-H/2);await scene(g,t,sc,X);g.restore();g.fillStyle=`rgba(5,4,6,${.42*(1-p)*(t>.06&&t<.1?.5:1)})`;g.fillRect(0,0,W,H);return}
    await scene(g,t,sc,X)};
  return{draw}}
