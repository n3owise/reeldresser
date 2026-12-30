const $=(q,e=document)=>e.querySelector(q),$$=(q,e=document)=>[...e.querySelectorAll(q)],still=matchMedia('(prefers-reduced-motion: reduce)').matches,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ramp=(p,a,b)=>{const x=clamp((p-a)/(b-a));return x*x*(3-2*x)};
const go=v=>v.play().catch(()=>{}),base=new URL('.',document.currentScript?.src||location.href).href;
const paint=(el,s)=>{el.style.setProperty('--bg',s.bg);el.style.setProperty('--ink',s.ink)};

// arrivals
const arrive=new IntersectionObserver(es=>{let d=0;es.forEach(e=>{if(e.isIntersecting){e.target.style.setProperty('--d',d++);e.target.classList.add('in');arrive.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
$$('.stage h2,.looks h2,.form>h2,.two h2,.two article,.install>div,.install li,.faq h2,.faq details,.end h2,.lays li,.use>*,.sk section>*').forEach(e=>{e.classList.add('rise');arrive.observe(e)});

// short silent loops: load and play only near the screen
const loops=new IntersectionObserver(es=>es.forEach(({target:v,isIntersecting:on})=>{if(on){if(!v.src)v.src=v.dataset.src;if(!still)go(v)}else if(v.src)v.pause()}),{rootMargin:'120px'});
$$('video.loop').filter(v=>!v.closest('.looks')).forEach(v=>loops.observe(v));

// full reels with sound
const seen=new IntersectionObserver(es=>es.forEach(({target:v,isIntersecting:on})=>{const r=v.closest('.reel');if(!on)v.pause();else if(!still&&!r.hold)go(v)}),{threshold:.3});
$$('.reel').forEach(r=>{const p=$('[data-play]',r),s=$('[data-sound]',r),vid=()=>$('video',r);
  r.sync=()=>{p.textContent=vid().paused?'Play':'Pause';s.textContent=vid().muted?'Sound on':'Sound off'};
  r.watch=v=>['play','pause','volumechange'].forEach(e=>v.addEventListener(e,r.sync));
  p.onclick=()=>{const v=vid();r.hold=!v.paused;v.paused?go(v):v.pause()};
  s.onclick=()=>{const v=vid();v.muted=!v.muted;if(!v.muted){r.hold=false;go(v)}};
  if(still){vid().autoplay=false;vid().pause()}r.watch(vid());r.sync();seen.observe(vid())});

$$('[data-copy]').forEach(b=>b.onclick=async()=>{const c=$('code',b.parentNode);try{await navigator.clipboard.writeText(c.textContent);b.textContent='Copied';b.classList.add('did')}catch{getSelection().selectAllChildren(c);b.textContent='Selected'}setTimeout(()=>{b.textContent='Copy';b.classList.remove('did')},1600)});

const ticks=[];
if(window.DATA){const hero=$('#hero'),sets=$$('.set'),cv=$('#speaker'),btn=$('#heroPlay'),LK=DATA.looks;

// opening: giant words fit the space behind the head
const fit=()=>{const W=hero.clientWidth,H=hero.clientHeight,small=innerWidth<=760,room=small?W*.94:Math.min(W*.64,(W*.33-34)*2),tall=small?W*.42:H*.37;
  $$('.word',hero).forEach(w=>{w.style.setProperty('--fs',100);const r=w.firstElementChild,k=Math.min(room/r.offsetWidth,tall/r.offsetHeight*1.12);w.style.setProperty('--fs',(100*k).toFixed(1))})};
document.fonts.ready.then(()=>Promise.all(['Anton','700 1em Fraunces','800 1em "Inter Tight"','800 1em Archivo'].map(f=>document.fonts.load(f.includes('1em')?f:'1em '+f)))).then(()=>{fit();show(cur<0?0:cur,true)});addEventListener('resize',fit);
let cur=-1;function show(i,force){if(i===cur&&!force)return;const old=cur;cur=i;sets.forEach((s,n)=>{s.classList.toggle('was',n===old&&old!==i);s.classList.toggle('on',n===i);s.style.zIndex=n===i?2:n===old?1:0});hero.style.setProperty('--ink',LK[i].ink);hero.style.setProperty('--hb',LK[i].bg)}
cv.style.zIndex=3;

// the speaker: colour on top, transparency below, joined on the graphics chip
const v=document.createElement('video');Object.assign(v,{muted:true,loop:true,playsInline:true,preload:'auto',src:'media/speaker.mp4'});
const gl=cv.getContext('webgl',{premultipliedAlpha:true,alpha:true});let ready=false;
const poster=new Image();poster.src='media/speaker.webp';
if(gl){const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}'));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 u;uniform sampler2D t;void main(){float a=smoothstep(.06,.94,texture2D(t,vec2(u.x,.5+clamp(u.y,.002,.996)*.5)).r);gl_FragColor=vec4(texture2D(t,vec2(u.x,min(u.y,.995)*.5)).rgb*a,a);}'));gl.linkProgram(pr);gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(pr,0,'p');gl.vertexAttribPointer(gl.getAttribLocation(pr,'p'),2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const[k,x]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,x)}
const draw=()=>{if(!gl||v.readyState<2)return;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,v);gl.drawArrays(gl.TRIANGLES,0,3);if(!ready){ready=true;cv.style.background='none'}};
poster.decode().then(()=>{if(!ready)cv.style.background=`url(${poster.src}) 0 0/100% 100%`}).catch(()=>{});
let hold=still,near=true,last=-1;const set=()=>{hold||!near?v.pause():go(v);btn.textContent=hold?'Play':'Pause'};btn.onclick=()=>{hold=!hold;set()};
new IntersectionObserver(([e])=>{near=e.isIntersecting;set()}).observe(hero);
const loop=()=>{if(near&&v.currentTime!==last){last=v.currentTime;draw();let i=0;LK.forEach((l,n)=>{if(v.currentTime>=l.t-.08)i=n});show(i)}requestAnimationFrame(loop)};loop();v.addEventListener('loadeddata',draw);v.addEventListener('seeked',draw);if(still)v.addEventListener('loadeddata',()=>{v.currentTime=3.6},{once:true});

// pinned scene follows the scroll
const made=$('#made'),st=$('.stack'),steps=$$('.made li'),space=$('.space');
const made_=()=>{const r=made.getBoundingClientRect(),p=still?.62:clamp(-r.top/(r.height-innerHeight));if(r.top>innerHeight||r.bottom<0)return;
  const x={a:ramp(p,-.02,.2),c:ramp(p,.24,.36),b:ramp(p,.44,.53),w:ramp(p,.5,.58),e:ramp(p,.46,.6)*(1-ramp(p,.76,.9))};for(const k in x)space.style.setProperty('--'+k,x[k].toFixed(4));st.classList.toggle('open',x.e>.02);
  const n=p<.24?0:p<.46?1:p<.77?2:3;steps.forEach((s,i)=>s.classList.toggle('on',i===n))};ticks.push(made_);

// rows of frames drift and lean with the scroll
const [ra,rb]=$$('.row'),strips=$('.strips');let lean=0,ly=scrollY,x0=0;const row=()=>{const r=strips.getBoundingClientRect(),dy=scrollY-ly;ly=scrollY;lean+=(clamp(dy*.12,-7,7)-lean)*.12;if(r.bottom<0||r.top>innerHeight)return;x0+=.35;const s=(innerHeight-r.top)*.32+x0,wa=Math.max(1,ra.scrollWidth-innerWidth),wb=Math.max(1,rb.scrollWidth-innerWidth),tri=(v,w)=>{v%=2*w;return v<w?v:2*w-v};
  ra.style.setProperty('--x',-tri(s,wa)+'px');rb.style.setProperty('--x',-wb+tri(s,wb)+'px');ra.style.setProperty('--k',-lean+'deg');rb.style.setProperty('--k',lean+'deg')};if(!still)ticks.push(row);
const fan=$('.fan');ticks.push(()=>{const r=fan.getBoundingClientRect();if(r.top<innerHeight*1.2)fan.style.setProperty('--f',still?1:ramp((innerHeight-r.top)/(r.height*.95),0,1))});

// list of looks
const rows=$$('.looks li');let open;const openRow=li=>{if(open===li)return;if(open){open.classList.remove('on');$$('video',open).forEach(v=>v.pause())}open=li;if(li){li.classList.add('on');$$('video',li).filter(v=>v.offsetParent).forEach(v=>{if(!v.src)v.src=v.dataset.src;if(!still)go(v)})}};
if(matchMedia('(hover: hover)').matches)rows.forEach(li=>{li.onmouseenter=()=>openRow(li);li.onmouseleave=()=>openRow(null)});
else{const ul=$('.looks ul');ticks.push(()=>{const r=ul.getBoundingClientRect(),y=innerHeight*.5-r.top;openRow(y>0&&y<r.height?rows[Math.floor(y/r.height*rows.length)]:null)})}
rows.forEach(li=>{li.addEventListener('focusin',()=>openRow(li));li.addEventListener('focusout',()=>openRow(null))});

// style switch: the next video takes over at the same word
const stage=$('#same'),player=$('#player');let want='papercraft';
function swapTo(id){if(id===want)return;want=id;const old=$('video',player),n=old.cloneNode();n.removeAttribute('src');n.poster=`media/${id}.webp`;n.preload='auto';n.muted=true;$$('.pick button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.style===id));const s=DATA.styles[id];paint(stage,s);$('#s-name').textContent=s.name;$('#s-look').textContent=s.look;$('#s-good').textContent=s.good;$('#s-link').href=`styles/${id}/`;
  let done;const swap=()=>{if(done||want!==id)return;done=1;const live=$('video',player),run=!live.paused||!player.hold,mute=live.muted;seen.unobserve(live);live.replaceWith(n);live.pause();live.removeAttribute('src');live.load();n.muted=mute;player.watch(n);seen.observe(n);if(run&&!still)go(n);player.sync()};
  n.addEventListener('loadeddata',()=>{n.addEventListener('seeked',swap,{once:true});n.currentTime=Math.min($('video',player).currentTime+.08,n.duration-.1)},{once:true});n.src=`media/${id}.mp4`;n.load()}
$$('.pick button').forEach(b=>b.onclick=()=>swapTo(b.dataset.style));

// live preview: the real engine in its own frame, one style at a time
const box=$('#phone'),area=$('#line'),msg=$('#trymsg'),hint=msg.textContent,trySec=$('#try');let frame,tid,turn=0,style=new URLSearchParams(location.search).get('style'),on=false,alive=false;if(!DATA.styles[style])style='headline';
const send=m=>frame?.contentWindow?.postMessage(m,location.origin),text=()=>area.value.trim().replace(/\s+/g,' ');
const push=()=>{if(!alive)return;if(!text()){msg.textContent='Type a few words first.';return}send({text:text(),turn});};
function choose(id){style=id;paint(trySec,DATA.styles[id]);$$('.chips button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.try===id));$('img',box).src=`media/${id}.webp`;if(on)load()}
function load(){frame?.remove();alive=false;box.classList.add('wait');msg.textContent=`Loading ${DATA.styles[style].name}…`;frame=document.createElement('iframe');frame.title='Live preview';frame.tabIndex=-1;frame.src=`try/frame.html?style=${style}`;box.append(frame)}
addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==frame?.contentWindow||e.data?.from!=='reel')return;const d=e.data;if(d.type==='loaded'){alive=true;send({run:near2});push()}
  if(d.type==='ready'){frame.classList.add('ok');box.classList.remove('wait');msg.textContent=hint}
  if(d.type==='error'){box.classList.remove('wait');msg.textContent=/No layout/.test(d.text)?'This style cannot fit one of those words. Try a shorter one.':'The live preview does not run in this browser. The style pages show every layout instead.'}});
let near2=false;new IntersectionObserver(([e])=>{near2=e.isIntersecting;if(near2&&!on){on=true;load()}send({run:near2})},{rootMargin:'200px'}).observe(trySec);
area.oninput=()=>{clearTimeout(tid);tid=setTimeout(push,450)};$$('.ex button').forEach(b=>b.onclick=()=>{area.value=b.textContent;push()});$$('.chips button').forEach(b=>b.onclick=()=>choose(b.dataset.try));$('#again').onclick=()=>send({run:true,again:true});$('#mix').onclick=()=>{turn++;push()};choose(style);
}
const tick=()=>{ticks.forEach(f=>f());requestAnimationFrame(tick)};if(ticks.length){if(still){const f=()=>ticks.forEach(f=>f());f();addEventListener('scroll',f,{passive:true})}else tick()}
