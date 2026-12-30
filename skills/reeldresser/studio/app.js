const $=s=>document.getElementById(s),el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e},press=(box,v)=>[...box.children].forEach(b=>b.setAttribute('aria-pressed',b.value===v));
const still=matchMedia('(prefers-reduced-motion: reduce)').matches,fmt=s=>`${Math.floor(s/60)}:${(s%60).toFixed(1).padStart(4,'0')}`;
let S={setup:{state:'checking'},jobs:[]},cur=null,style='',agent='',agents=[],choosing=false,shown='',since=0,frame=0;
const call=async(p,b,m='POST')=>{const r=await fetch('/api/'+p,{method:m,headers:{'x-reel':K},body:b?JSON.stringify(b):undefined}),j=await r.json();if(!r.ok)throw Error(j.error);return j};
const fail=(t,warn)=>{$('error').hidden=!t;$('error').textContent=t||'';$('error').classList.toggle('warn',!!warn)};
let mine='';const act=f=>async e=>{e?.preventDefault?.();mine='';fail('');try{await f(e)}catch(x){fail(mine=x.message)}};
const job=()=>S.jobs.find(j=>j.id===cur);

// looks
for(const s of STYLES){const pic=el('div',{className:'pic'},el('img',{src:`/looks/${s.id}.webp`,alt:''})),b=el('button',{type:'button',value:s.id},pic,el('span',{textContent:s.name}));let v;const on=()=>{info(s.id);if(still)return;v??=el('video',{src:`/looks/${s.id}.mp4`,muted:true,loop:true,playsInline:true});if(!v.isConnected)pic.append(v);v.play().catch(()=>{})},off=()=>{v?.remove();v?.pause();info(style)};b.onmouseenter=on;b.onfocus=on;b.onmouseleave=off;b.onblur=off;b.onclick=()=>{style=s.id;press($('looks'),style);info(style)};$('looks').append(b);
 const p=el('video',{src:`/looks/${s.id}.mp4`,poster:`/looks/${s.id}.webp`,muted:true,loop:true,playsInline:true,autoplay:!still});$('parade').append(p)}
const info=id=>{const s=STYLES.find(x=>x.id===id);$('lookinfo').textContent=s?`${s.look} Good for: ${s.good}`:'Point at a look to see it move.'};info('');

// agents
async function findAgents(){try{agents=await call('agents',null,'GET')}catch{}drawAgents()}
function drawAgents(){const list=[...(S.chat?[{id:'chat',name:'This chat'}]:[]),...agents,{id:'auto',name:'No agent'}];if(!list.some(a=>a.id===agent))agent=S.chat?'chat':'auto';for(const box of[$('agents'),$('agents2')]){const sig=list.map(a=>a.id).join();if(box.dataset.sig!==sig){box.dataset.sig=sig;box.replaceChildren(...list.filter(a=>box.id==='agents'||a.id!=='auto').map(a=>el('button',{type:'button',value:a.id,textContent:a.name,onclick:()=>{agent=a.id;try{localStorage.agent=agent}catch{}drawAgents()}})))}press(box,agent)}
 $('agenthint').textContent=agent==='auto'?'A quick automatic plan, made without AI. You can still change it later.':agent==='chat'?'The agent that opened Studio plans the edit.':agents.find(a=>a.id===agent)?.local?'Runs on this computer. Nothing is sent anywhere.':'It gets the words of the speech, never the video. Uses your own account.';$('apply').disabled=agent==='auto'}
try{agent=localStorage.agent||''}catch{}

// upload
const upload=f=>{const x=new XMLHttpRequest;fail('');x.open('POST','/api/upload?name='+encodeURIComponent(f.name));x.setRequestHeader('x-reel',K);x.upload.onprogress=e=>$('up').textContent=e.loaded<e.total?`Adding ${Math.round(e.loaded/e.total*100)}%`:'Checking the video';x.onload=()=>{const j=JSON.parse(x.responseText);$('pick').value='';if(x.status!==200)return $('up').textContent=j.error;$('up').textContent='';if(!S.jobs.some(x=>x.id===j.id))S.jobs.unshift(j);open(j.id)};x.onerror=()=>$('up').textContent='The video could not be added. Is Studio still running?';x.send(f)};
$('pick').onchange=e=>e.target.files[0]&&upload(e.target.files[0]);
for(const n of['dragover','dragleave','drop'])addEventListener(n,e=>{e.preventDefault();$('drop').classList.toggle('over',n==='dragover');if(n==='drop'&&!$('start').hidden&&e.dataTransfer.files[0])upload(e.dataTransfer.files[0])});

function open(id){cur=id;mine='';shown='';frame=0;choosing=false;const j=job();if(!j)return;$('from').max=$('to').max=j.duration;$('from').value=j.start??0;$('to').value=j.end??Math.min(30,j.duration);style=j.style||'';agent=j.agent||agent;press($('looks'),style);info(style);$('wish').value='';$('change').value='';trim();draw()}
function trim(e){const a=$('from'),b=$('to'),d=+b.max;if(+b.value-a.value<2)e?.target===a?a.value=Math.max(0,b.value-2):b.value=Math.min(d,+a.value+2);$('trimbar').style.setProperty('--a',a.value/d*100+'%');$('trimbar').style.setProperty('--b',b.value/d*100+'%');const l=b.value-a.value;$('trimtext').textContent=`${fmt(+a.value)} to ${fmt(+b.value)}, ${l.toFixed(0)} seconds${l>60?'. Shorter parts work better and finish sooner.':''}`;const v=$('screen').firstChild;if(e&&v?.className==='src')v.currentTime=e.target.value}
$('from').oninput=$('to').oninput=trim;

const view=(sig,f)=>{if(shown!==sig){shown=sig;$('screen').replaceChildren(f())}};
function draw(){const j=job(),ready=S.setup.state==='ready';$('setup').hidden=ready;$('start').hidden=!ready||!!j;$('work').hidden=!ready||!j;$('new').hidden=!ready||!j;
 if(!ready){const w=S.setup.state;$('setup-text').textContent={checking:'Checking what is already installed.',needed:'Reeldresser needs a few free tools on this computer. This takes some minutes and needs about 1.5 GB.',working:'Installing. You can leave this page open and do something else.',failed:'Something is missing. The lines marked MISSING say what to install.'}[w];$('setup-go').hidden=w==='checking'||w==='working';$('setup-go').textContent=w==='failed'?'Try again':'Set up';$('setup-log').textContent=S.setup.log||'';return}
 $('recent').replaceChildren(...S.jobs.slice(0,8).map(x=>{const b=el('button',{textContent:x.name,onclick:()=>open(x.id)});b.setAttribute('aria-current',x.id===cur);return b}));drawAgents();if(!j)return;
 const busy=!!j.busy,review=!busy&&j.stills&&!choosing;$('p-busy').hidden=!busy;$('p-review').hidden=!review;$('p-choose').hidden=busy||review;
 mine?fail(mine):fail(busy?'':j.error||j.warn||'',!j.error);
 if(busy){$('busy-note').textContent=j.note||'Working';const b=$('busy-bar');j.part==null?b.removeAttribute('value'):b.value=j.part;since||=Date.now();}else since=0;
 const st=`/job/${j.id}/`;$('film').hidden=!j.stills||(busy&&j.busy==='make')||choosing;
 if(!$('film').hidden){const sig=j.id+j.stamp+j.style;if($('film').dataset.sig!==sig){$('film').dataset.sig=sig;frame=Math.min(frame,j.stills.length-1);$('film').replaceChildren(...j.stills.map((f,i)=>el('button',{type:'button',value:i,onclick:()=>{frame=i;shown='';look=true;draw()}},el('img',{src:`${st}still/${f}?${j.stamp}`,alt:`Scene ${i+1}`}))))}press($('film'),j.video&&!look?'':String(frame))}
 if(j.video&&!choosing&&!busy&&!look)view('v'+j.id+j.stamp,()=>el('video',{src:`${st}video?${j.stamp}`,controls:true,playsInline:true,autoplay:!still}));
 else if(!$('film').hidden)view('s'+j.id+j.stamp+frame,()=>el('img',{src:`${st}still/${j.stills[frame]}?${j.stamp}`,alt:`Scene ${frame+1}`}));
 else view('o'+j.id,()=>el('video',{src:st+'source#t='+$('from').value,className:'src',controls:true,playsInline:true}));
 if(review){const s=STYLES.find(x=>x.id===j.style);$('review-title').textContent=j.video?'Your reel is ready':`${s.name}, ${j.stills.length} scenes`;$('by').textContent=j.video?`${s.name}. Kept in the Reeldresser folder on this computer.`:`Planned by ${j.by}. Click the scenes to look at them, then make the video.`;$('render').hidden=!!j.video;$('done').hidden=!j.video;$('save').href=st+'video';$('save').download=j.video||'';
  const sig=j.id+(j.words||[]).join();if($('words').dataset.sig!==sig){$('words').dataset.sig=sig;$('words').replaceChildren(...(j.words||[]).map((w,i)=>{const n=el('input',{value:w});n.setAttribute('aria-label','Word '+(i+1));return n}))}}}
let look=false;setInterval(()=>{if(since){const s=Math.round((Date.now()-since)/1000);$('busy-time').textContent=`${s<60?s+' seconds':Math.floor(s/60)+' min '+s%60+' s'} so far. You can close this page; the work goes on.`}},500);

$('make').onclick=act(async()=>{if(!style)throw Error('Choose a look first.');await call('make',{id:cur,start:+$('from').value,end:+$('to').value,style,agent,wish:$('wish').value,lang:$('lang').value,names:$('names').value,better:$('better').checked});choosing=look=false;frame=0});
$('apply').onclick=act(async()=>{const w=$('change').value.trim();if(!w)throw Error('Write what you want changed.');await call('change',{id:cur,agent,wish:w});look=false;$('change').value=''});
$('render').onclick=act(async()=>{look=false;await call('render',{id:cur})});$('stop').onclick=act(()=>call('stop',{id:cur}));$('show').onclick=act(()=>call('show',{id:cur}));
$('savewords').onclick=act(async()=>{look=false;await call('words',{id:cur,words:[...$('words').children].map(i=>i.value)})});
$('other').onclick=()=>{choosing=true;draw()};$('new').onclick=()=>{cur=null;draw()};$('setup-go').onclick=()=>call('setup',{});$('panel').onsubmit=e=>e.preventDefault();
const live=()=>{const es=new EventSource('/api/events?k='+K);es.onmessage=e=>{S=JSON.parse(e.data);draw()};es.onerror=()=>{es.close();setTimeout(async()=>{try{const r=await fetch('/api/agents',{headers:{'x-reel':K}});r.ok?live():location.reload()}catch{$('error').textContent='Studio was closed. Open it again to continue.';$('error').hidden=false;setTimeout(live,3000)}},1500)}};live();findAgents();
