// Shared helpers. Everything is a pure function of time; no Math.random, no Date.
export const W=1080,H=1920,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,p)=>a+(b-a)*p;
export const prog=(t,at,d)=>clamp((t-at)/d);
export const ease={out3:p=>1-(1-p)**3,out5:p=>1-(1-p)**5,in3:p=>p**3,inOut:p=>p<.5?4*p**3:1-(2-2*p)**3/2,back:(p,s=1.7)=>p<=0?0:1+(s+1)*(p-1)**3+s*(p-1)**2,spring:(p,f=2.2,k=6)=>p<=0?0:p>=1?1:1-Math.exp(-k*p)*Math.cos(f*Math.PI*2*p)};
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const layer=(w=W,h=H)=>{const c=new OffscreenCanvas(w,h);return[c,c.getContext('2d')]};
export const once=()=>{const m=new Map();return(k,f)=>{if(!m.has(k))m.set(k,f());return m.get(k)}}; // cache expensive textures by key
export const setFont=(g,font,size,track=0)=>{g.font=`${size}px "${font}"`;g.letterSpacing=track*size+'px'};
export const measure=(g,s)=>{const m=g.measureText(s);return{w:m.actualBoundingBoxLeft+m.actualBoundingBoxRight,l:m.actualBoundingBoxLeft,a:m.actualBoundingBoxAscent,d:m.actualBoundingBoxDescent,adv:m.width}};
export const LEAD=.06; // transcribers mark words slightly late
