// Turns any font into bent-glass tube paths: rasterise the word, find the centre line of every stroke
// (or a line parallel to its edge), trace it into smooth curves, then draw glass, clips and light along them.
import{layer,setFont,once}from'../../core/core.js';
const EM=190,PAD=26,memo=once();
export const FACE='NeonBlock',TUBE='NeonRound';

function raster(font,text,track){
  const[,m]=layer(8,8);setFont(m,font,EM,track);const x=m.measureText(text),l=Math.ceil(x.actualBoundingBoxLeft),a=Math.ceil(x.actualBoundingBoxAscent),d=Math.ceil(x.actualBoundingBoxDescent);
  const w=Math.max(4,Math.ceil(x.actualBoundingBoxRight)+l)+PAD*2,h=Math.max(4,a+d)+PAD*2,[,g]=layer(w,h);setFont(g,font,EM,track);g.fillText(text,PAD+l,PAD+a);
  const px=g.getImageData(0,0,w,h).data,b=new Uint8Array(w*h);for(let i=0;i<b.length;i++)b[i]=px[i*4+3]>127?1:0;
  const n=[...text],xb=n.map((_,i)=>l+m.measureText(n.slice(0,i).join('')).width);
  return{b,w,h,ox:PAD,oy:PAD+a,wide:w-PAD*2,xb,lx:l}}
function distance(b,w,h){ // chamfer distance to the outside
  const d=new Float32Array(w*h),D=1.4142;for(let i=0;i<d.length;i++)d[i]=b[i]?1e6:0;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(d[i])d[i]=Math.min(d[i],d[i-1]+1,d[i-w]+1,d[i-w-1]+D,d[i-w+1]+D)}
  for(let y=h-2;y>0;y--)for(let x=w-2;x>0;x--){const i=y*w+x;if(d[i])d[i]=Math.min(d[i],d[i+1]+1,d[i+w]+1,d[i+w+1]+D,d[i+w-1]+D)}return d}
function thin(src,w){const b=src.slice();let live=[];for(let i=0;i<b.length;i++)if(b[i])live.push(i);
  for(let go=1;go;){go=0;for(let s=0;s<2;s++){const del=[];for(const i of live){const p=[b[i-w],b[i-w+1],b[i+1],b[i+w+1],b[i+w],b[i+w-1],b[i-1],b[i-w-1]];let n=0,c=0;for(let k=0;k<8;k++){n+=p[k];if(!p[k]&&p[(k+1)%8])c++}
    if(n<2||n>6||c!==1)continue;if(s?(p[0]&p[2]&p[6])|(p[0]&p[4]&p[6]):(p[0]&p[2]&p[4])|(p[2]&p[4]&p[6]))continue;del.push(i)}
    if(del.length){go=1;for(const i of del)b[i]=0;live=live.filter(i=>b[i])}}}
  // drop staircase corners so every line is one pixel wide
  for(const i of live){const n=b[i-w],e=b[i+1],s=b[i+w],o=b[i-1];if((n&e&!s&!o&!b[i+w-1])|(e&s&!n&!o&!b[i-w-1])|(s&o&!n&!e&!b[i-w+1])|(o&n&!s&!e&!b[i+w+1]))b[i]=0}
  return b}
const smooth=(p,closed,s)=>{const n=p.length;if(n<4)return p;const r=Math.ceil(s*2.2),k=[];for(let j=-r;j<=r;j++)k.push(Math.exp(-j*j/(2*s*s)));
  return p.map((q,i)=>{const m=closed?r:Math.min(r,i,n-1-i);let x=0,y=0,t=0;for(let j=-m;j<=m;j++){const c=p[(i+j+n)%n],z=k[j+r];x+=c[0]*z;y+=c[1]*z;t+=z}return[x/t,y/t]})};
const thinOut=(p,step=3)=>p.filter((_,i)=>i%step===0||i===p.length-1);

function centreLines(R,gap=1){const{b,w,h}=R,d=distance(b,w,h),s=thin(b,w),id=new Int32Array(w*h).fill(-1),N=[],E=[],nb=i=>[i-w,i+1,i+w,i-1,i-w+1,i+w+1,i+w-1,i-w-1].filter(j=>s[j]),px=[];
  for(let i=0;i<s.length;i++)if(s[i])px.push(i);const isN=i=>nb(i).length!==2;
  for(const i of px)if(isN(i)&&id[i]<0){const q=[i],me=N.length;id[i]=me;for(let k=0;k<q.length;k++)for(const j of nb(q[k]))if(id[j]<0&&nb(j).length>2&&nb(q[k]).length>2){id[j]=me;q.push(j)}
    N.push({x:q.reduce((a,j)=>a+j%w,0)/q.length,y:q.reduce((a,j)=>a+(j/w|0),0)/q.length,r:Math.max(...q.map(j=>d[j])),q})}
  const seen=new Uint8Array(w*h),pt=i=>[i%w,i/w|0];
  N.forEach((n,a)=>{for(const i of n.q)for(let j of nb(i)){if(id[j]===a||seen[j])continue;const p=[[n.x,n.y]];if(id[j]>=0){if(id[j]>a){const m=N[id[j]];E.push({a,b:id[j],p:[...p,[m.x,m.y]]})}continue}
    let prev=i;for(;;){seen[j]=1;p.push(pt(j));const nx=nb(j).filter(k=>k!==prev&&!(seen[k]&&id[k]<0)),e=nx.find(k=>id[k]>=0&&(id[k]!==a||p.length>3))??nx.find(k=>id[k]<0);if(e===undefined){E.push({a,b:-1,p});break}if(id[e]>=0){const m=N[id[e]];p.push([m.x,m.y]);E.push({a,b:id[e],p});break}prev=j;j=e}}});
  const out=[];for(const i of px)if(!seen[i]&&id[i]<0){const p=[];let j=i;while(j!==undefined){seen[j]=1;p.push(pt(j));j=nb(j).find(k=>!seen[k]&&id[k]<0)}if(p.length>8)out.push({p,closed:true,r:d[i]})}
  // remove the short spurs a square stroke end produces, then join what is left
  let L=E;const deg=k=>L.reduce((n,e)=>n+(e.a===k)+(e.b===k),0),D0=N.map((_,k)=>deg(k));
  L=L.filter(e=>{const ea=D0[e.a]===1,eb=e.b<0||D0[e.b]===1;if(ea===eb)return true;const J=N[ea?e.b:e.a];return e.p.length>J.r*(R.font===TUBE?.95:1.55)});
  const ends=N.map(()=>[]);L.forEach((e,i)=>{ends[e.a].push([i,0]);if(e.b>=0)ends[e.b].push([i,1])});
  const dir=([i,z])=>{const p=L[i].p,n=p.length,a=z?p[n-1]:p[0],k=Math.min(n-1,14),c=z?p[n-1-k]:p[k],l=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return[(c[0]-a[0])/l,(c[1]-a[1])/l]},link=new Map(),key=(i,z)=>i*2+z;
  N.forEach((n,k)=>{const f=ends[k].slice();while(f.length>1){let best=null;for(let x=0;x<f.length;x++)for(let y=x+1;y<f.length;y++){const A=dir(f[x]),B=dir(f[y]),c=A[0]*B[0]+A[1]*B[1];if(!best||c<best[0])best=[c,x,y]}if(best[0]>(D0[k]>2&&f.length<3&&ends[k].length>2?-.3:.95))break;const[,x,y]=best,A=f[x],B=f[y];link.set(key(...A),B);link.set(key(...B),A);f.splice(y,1);f.splice(x,1)}for(const e of f)if(ends[k].length>1)link.set(key(...e),'gap')});
  const used=new Set();const walk=(i,z)=>{let p=[],s0=link.get(key(i,z)),cl=false;const i0=i;for(;;){used.add(i);const q=z?L[i].p.slice().reverse():L[i].p;p.push(...(p.length?q.slice(1):q));const n=link.get(key(i,1-z));if(!n||n==='gap')return{p,g0:s0==='gap',g1:n==='gap',closed:false};if(used.has(n[0])){cl=n[0]===i0;return{p,closed:cl}}i=n[0];z=n[1]}};
  const take=o=>out.push({...o,r:N[0]?Math.max(...N.map(n=>n.r)):8});
  L.forEach((_,i)=>{for(const z of[0,1])if(!used.has(i)){const l=link.get(key(i,z));if(!l||l==='gap')take(walk(i,z))}});L.forEach((_,i)=>{if(!used.has(i))take(walk(i,0))});
  const mid=[];for(const i of px)mid.push(d[i]);mid.sort((a,b)=>a-b);const hw=mid[mid.length*.6|0]||8;
  return out.map(o=>{let p=o.p;if(p.length<hw*1.1&&!o.closed){const c=p[p.length>>1];return{p:[[c[0],c[1]-hw*.25],[c[0],c[1]],[c[0],c[1]+hw*.25]],dot:true}}
    if(!o.closed){const ext=(a,b,k)=>{const l=Math.hypot(a[0]-b[0],a[1]-b[1])||1;return[a[0]+(a[0]-b[0])/l*k,a[1]+(a[1]-b[1])/l*k]};const n=p.length,c=Math.min(8,n-1);
      if(o.g0&&gap)p=p.slice(Math.min(n>>2,hw*.95|0));else if(!o.g0)p=[ext(p[0],p[c],hw*.3),...p];if(o.g1&&gap)p=p.slice(0,p.length-Math.min(n>>2,hw*.95|0));else if(!o.g1)p=[...p,ext(p.at(-1),p[Math.max(0,p.length-1-c)],hw*.3)]}
    return{p:thinOut(smooth(smooth(p,o.closed,hw*.42),o.closed,hw*.3)),closed:o.closed}})}

function edgeLines(R,inset){const{b,w,h}=R,d=distance(b,w,h),seg=new Map(),k=inset,V=(i,j)=>(k-d[i])/((d[j]-d[i])||1e-6),out=[];
  const pt={};for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const i=y*w+x,c=(d[i]>k)|(d[i+1]>k)<<1|(d[i+w+1]>k)<<2|(d[i+w]>k)<<3;if(!c||c===15)continue;
    const e=[()=>[2*i,[x+V(i,i+1),y]],()=>[2*(i+1)+1,[x+1,y+V(i+1,i+w+1)]],()=>[2*(i+w),[x+V(i+w,i+w+1),y+1]],()=>[2*i+1,[x,y+V(i,i+w)]]];
    for(const[a,z]of({1:[[3,0]],2:[[0,1]],3:[[3,1]],4:[[1,2]],5:[[3,2],[1,0]],6:[[0,2]],7:[[3,2]],8:[[2,3]],9:[[2,0]],10:[[0,3],[2,1]],11:[[2,1]],12:[[1,3]],13:[[1,0]],14:[[0,3]]})[c]){const A=e[a](),Z=e[z]();pt[A[0]]=A[1];pt[Z[0]]=Z[1];seg.set(A[0],Z[0])}}
  while(seg.size){let k=seg.keys().next().value;const p=[];while(seg.has(k)){p.push(pt[k]);const n=seg.get(k);seg.delete(k);k=n}if(p.length>10)out.push({p:thinOut(smooth(p,true,p.length>60?3.2:1.6)),closed:true})}return out}

// {paths, w, cap, xb}: unit = 1 em, baseline y=0, x from 0 to w; xb = left edge of each letter
export function tubeWord(font,text,kind='line',track=.05){return memo(`${font}|${text}|${kind}|${track}`,()=>{const R=Object.assign(raster(font,text,track),{font}),L=kind==='line'?centreLines(R):kind==='cap'?centreLines(R,0):edgeLines(R,+kind);
  const M=raster(font,'H',0);return{text,font,kind,track,paths:L.map(o=>({...o,p:o.p.map(([x,y])=>[(x-R.ox)/EM,(y-R.oy)/EM])})),w:R.wide/EM,cap:(M.oy-PAD)/EM,top:(R.oy-PAD)/EM,low:(R.h-PAD-R.oy)/EM,xb:R.xb.map(x=>x/EM),lx:R.lx/EM}})}

export const P2=(o)=>{const q=new Path2D,p=o.p;if(!p.length)return q;if(p.length<3){q.moveTo(...p[0]);p.forEach(a=>q.lineTo(...a));return q}
  if(o.closed){const m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];q.moveTo(...m(p.at(-1),p[0]));for(let i=0;i<p.length;i++)q.quadraticCurveTo(...p[i],...m(p[i],p[(i+1)%p.length]));q.closePath();return q}
  q.moveTo(...p[0]);for(let i=1;i<p.length-1;i++){const e=i===p.length-2?p[i+1]:[(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2];q.quadraticCurveTo(...p[i],...e)}return q};
const rgb=(c,k=1)=>`rgb(${c.map(v=>Math.round(Math.max(0,Math.min(255,v*k*255)))).join()})`,mix=(a,b,p)=>a.map((v,i)=>v+(b[i]-v)*p);
// paths in pixels on the sprite. m = things light falls on (glass, clips, shadow); e = light the gas gives off
export function drawTubes(m,e,paths,r,col,{clips=true,shadow=.6,drop=1.1}={}){const Q=paths.map(P2);for(const g of[m,e]){g.lineCap=g.lineJoin='round'}
  if(shadow){m.save();m.shadowColor=`rgba(0,0,0,${shadow})`;m.shadowBlur=r*2.6;m.shadowOffsetX=r*.7*drop+4000;m.shadowOffsetY=r*1.7*drop;m.translate(-4000,0);m.lineWidth=r*3;m.strokeStyle='#000';Q.forEach(q=>m.stroke(q));m.restore()}
  const caps=[];if(clips)for(const o of paths){const p=o.p,n=p.length;if(o.dot)continue;
    if(!o.closed)for(const[a,b]of[[p[0],p[Math.min(4,n-1)]],[p[n-1],p[Math.max(0,n-5)]]])caps.push([a,Math.atan2(a[1]-b[1],a[0]-b[0])]);
    let acc=r*13;for(let i=1;i<n;i++){acc+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(acc>r*34&&i>4&&i<n-4){acc=0;const t=Math.atan2(p[i+1][1]-p[i-1][1],p[i+1][0]-p[i-1][0]);m.save();m.translate(...p[i]);m.rotate(t);m.fillStyle='rgba(120,116,112,.95)';m.fillRect(-r*.34,-r*2.1,r*.68,r*4.2);m.fillStyle='rgba(220,214,205,.9)';m.fillRect(-r*.34,-r*2.1,r*.22,r*4.2);m.restore()}}}
  const S=(g,w,c,dx=0,dy=0)=>{g.save();g.translate(dx,dy);g.lineWidth=w;g.strokeStyle=c;Q.forEach(q=>g.stroke(q));g.restore()};
  S(m,r*2.05,'rgba(34,30,30,1)');S(m,r*1.72,rgb(mix(col,[.62,.6,.58],.62),.62));S(m,r*1.0,rgb(mix(col,[.8,.78,.76],.7),.86),-r*.12,-r*.16);S(m,r*.3,'rgba(255,255,255,.95)',-r*.34,-r*.42);
  S(e,r*2.0,rgb(col,.62));S(e,r*1.66,rgb(col,1));S(e,r*1.22,rgb(mix(col,[1,.95,.88],.42)));S(e,r*.8,rgb(mix(col,[1,.98,.94],.8)));S(e,r*.42,'#fffdf8');
  for(const[a,t]of caps){for(const g of[m,e]){g.save();g.translate(...a);g.rotate(t);g.fillStyle=g===m?'#15110f':'#000';if(g===e)g.globalCompositeOperation='destination-out';g.beginPath();g.roundRect(-r*.75,-r*1.16,r*2.05,r*2.32,r*.5);g.fill();if(g===m){g.fillStyle='#a39a8e';g.fillRect(-r*.75,-r*1.16,r*.34,r*2.32);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(-r*.3,-r*.8,r*1.2,r*.3)}g.restore()}}}

// Small lettering: the round font's own strokes are the tube, so every letter stays readable in any script.
// Shrinking uses the traced outline of the whole word, so overlapping contours inside a font never show.
export function drawSolid(m,e,w,ox,oy,em,sy,col,slim=3.5){const shape=k=>{const q=new Path2D;for(const o of tubeWord(w.font,w.text,String(k),w.track).paths)q.addPath(P2(o),new DOMMatrix([em,0,0,em*sy,ox,oy]));return q};
  const base=shape(slim),put=(g,q,c,d=0)=>{g.save();g.translate(d,d);g.fillStyle=c;g.fill(q,'evenodd');g.restore()};m.save();m.shadowColor='rgba(0,0,0,.95)';m.shadowBlur=em*.13;m.shadowOffsetX=em*.02;m.shadowOffsetY=em*.05;put(m,base,'#000');put(m,base,'#000');m.restore();
  put(m,base,rgb(mix(col,[.62,.6,.58],.6),.6));put(m,shape(slim+5),rgb(mix(col,[.8,.78,.76],.7),.8),-em*.006);
  put(e,base,rgb(col,.95));put(e,shape(slim+3),rgb(mix(col,[1,.95,.88],.4)));put(e,shape(slim+5.5),rgb(mix(col,[1,.98,.94],.82)));put(e,shape(slim+8.5),'#fffdf8')}
