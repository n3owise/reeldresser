const $=(q,e=document)=>e.querySelector(q),$$=(q,e=document)=>[...e.querySelectorAll(q)],still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const paint=(el,id)=>{const s=STYLES[id];el.style.setProperty('--bg',s.bg);el.style.setProperty('--ink',s.ink)};
const go=v=>v.play().catch(()=>{});

// play and sound buttons
$$('.reel').forEach(r=>{const p=$('[data-play]',r),s=$('[data-sound]',r),vid=()=>$('video',r);
  r.sync=()=>{p.textContent=vid().paused?'Play':'Pause';s.textContent=vid().muted?'Sound on':'Sound off'};
  r.watch=v=>['play','pause','volumechange'].forEach(e=>v.addEventListener(e,r.sync));
  p.onclick=()=>{const v=vid();r.hold=!v.paused;v.paused?go(v):v.pause()};
  s.onclick=()=>{const v=vid();if(v.muted)$$('video').forEach(o=>o.muted=true);v.muted=!v.muted;if(!v.muted){r.hold=false;go(v)}};
  r.watch(vid());r.sync()});

// opening: the colour follows the style on screen
const intro=$('#intro video'),top_=$('.top');
fetch('media/montage.json').then(r=>r.json()).then(cuts=>{let now;const f=()=>{const c=cuts.findLast(c=>intro.currentTime>=c.at-.02)||cuts[0];if(c.id!==now){now=c.id;paint(top_,now)}
  intro.requestVideoFrameCallback?intro.requestVideoFrameCallback(f):setTimeout(f,100)};f()});
if(still){intro.autoplay=false;intro.pause()}

// play only what is on screen
const seen=new IntersectionObserver(es=>es.forEach(({target:v,isIntersecting:on})=>{const r=v.closest('.reel');if(!on)v.pause();else if(!still&&!r?.hold)go(v)}),{threshold:.35});
$$('video').forEach(v=>seen.observe(v));
const raw=$('.raw video'),out=$('.out video');SHIFT=8.24; // the plain clip starts here in the finished one
raw.addEventListener('timeupdate',()=>{const t=raw.currentTime+SHIFT;if(Math.abs(t-out.currentTime)>.25&&!out.seeking&&out.readyState>2)out.currentTime=t});

// style switch: the new video takes over at the same moment
const stage=$('#styles'),player=$('#player'),words=$$('#words button');let cur='headline',want=cur;
const mark=()=>{const t=$('video',player).currentTime+.04;let k=-1;words.forEach((w,i)=>{if(+w.dataset.t<=t)k=i});words.forEach((w,i)=>w.classList.toggle('on',i===k))};
const listen=v=>{v.addEventListener('timeupdate',mark);v.addEventListener('seeked',mark)};listen($('video',player));
function show(id){if(id===want)return;want=id;const old=$('video',player),v=old.cloneNode();v.removeAttribute('src');v.poster=`media/${id}.webp`;v.preload='auto';v.muted=true;
  $$('.pick button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.style===id));const s=STYLES[id];paint(stage,id);$('#s-name').textContent=s.name;$('#s-look').textContent=s.look;$('#s-good').textContent=s.good;
  let done;const swap=()=>{if(done||want!==id)return;done=1;const live=player.contains(old)?old:$('video',player),run=!live.paused||!player.hold;v.muted=live.muted;const mutedOld=live.muted;seen.unobserve(live);live.replaceWith(v);live.pause();live.removeAttribute('src');live.load();v.muted=mutedOld;player.watch(v);listen(v);seen.observe(v);if(run&&!still)go(v);player.sync();cur=id;mark()};
  v.addEventListener('loadeddata',()=>{v.addEventListener('seeked',swap,{once:true});v.currentTime=Math.min($('video',player).currentTime+.08,v.duration-.1)},{once:true});
  v.addEventListener('error',()=>{if(want===id)want=cur},{once:true});v.src=`media/${id}.mp4`;v.load()}
$$('.pick button').forEach(b=>b.onclick=()=>show(b.dataset.style));
$$('[data-show]').forEach(b=>b.onclick=()=>{show(b.dataset.show);stage.scrollIntoView();$(`.pick [data-style=${b.dataset.show}]`).focus({preventScroll:true})});
words.forEach(w=>w.onclick=()=>{const v=$('video',player),t=+w.dataset.t+.01;if(v.readyState)v.currentTime=t;else{v.addEventListener('loadedmetadata',()=>v.currentTime=t,{once:true});v.preload='auto';v.load()}if(!player.hold)go(v)});

$$('[data-copy]').forEach(b=>b.onclick=async()=>{const c=$('code',b.parentNode);try{await navigator.clipboard.writeText(c.textContent);b.textContent='Copied'}catch{getSelection().selectAllChildren(c);b.textContent='Press Ctrl+C'}setTimeout(()=>b.textContent='Copy',1600)});
