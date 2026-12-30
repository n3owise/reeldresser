// One plan format for every style.
// {"style":"x","scenes":[{"layout":"name","words":[0,2],"big":[1],"trans":"name","options":{}}]}
// words = inclusive word range; big = the words set large; trans/options may be left out.
import{LEAD}from'./core.js';
const len=w=>w.w.replace(/[^\p{L}\p{N}%$€£₹]/gu,'').length;
// Caption line for styles that set captions apart from the big words (they export fullCaptions=true):
// a big word is repeated in the line when the sentence would not read without it, and a "not" is never lost.
const NEG=/^(not|no|never|nothing|cannot|can't|don't|won't|isn't|aren't|wasn't|didn't|doesn't)\b/i;
const caption=W=>{const a=W.findIndex(w=>!w.big),b=W.findLastIndex(w=>!w.big);return a<0?[]:W.filter((w,k)=>!w.big||(k>a&&k<b)||(k<a&&NEG.test(w.w)))};
export function resolve(plan,words,duration,style){
  const L=style.layouts,T=style.transitions,E=[];let next=0;
  const sc=plan.scenes.map((s,n)=>{const l=L[s.layout];if(!l)E.push(`scene ${n}: no layout "${s.layout}". Use: ${Object.keys(L).join(', ')}`);
    const[a,b]=s.words;if(a!==next)E.push(`scene ${n}: starts at word ${a}, expected ${next}`);if(b<a||b>=words.length)E.push(`scene ${n}: bad range ${a}-${b}`);next=b+1;
    const big=s.big||[],W=words.slice(a,b+1).map(w=>({...w,at:Math.max(0,w.s-LEAD),big:big.includes(w.i)}));
    for(const i of big)if(i<a||i>b)E.push(`scene ${n}: big word ${i} is outside the scene`);
    if(l){if(big.length<l.big[0]||big.length>l.big[1])E.push(`scene ${n}: "${s.layout}" takes ${l.big[0]}-${l.big[1]} big words, got ${big.length}`);const small=W.length-big.length;if(small>l.small)E.push(`scene ${n}: "${s.layout}" fits ${l.small} small words, got ${small}`);
      for(const w of W)if(w.big&&l.maxLen&&len(w)>l.maxLen)E.push(`scene ${n}: "${w.w}" is too long for "${s.layout}" (max ${l.maxLen})`)}
    if(s.trans&&!T.includes(s.trans))E.push(`scene ${n}: no transition "${s.trans}". Use: ${T.join(', ')}`);
    return{...s,n,options:s.options||{},words:W,bigWords:W.filter(w=>w.big),smallWords:style.fullCaptions?caption(W):W.filter(w=>!w.big)}});
  if(next!==words.length)E.push(`words ${next}-${words.length-1} are in no scene`);
  if(E.length)throw Error('Plan problems:\n'+E.join('\n'));
  sc.forEach((s,n)=>{const p=sc[n-1];s.trans=s.trans||T[(n*5+1)%T.length];
    if(!p){s.t0=0;s.dur=0;s.in=0;return}
    const first=s.words[0].at,last=p.words.at(-1),free=Math.max(0,first-last.e);s.dur=Math.min(.5,Math.max(.3,free+.18));
    s.t0=Math.max(first-s.dur*.75,Math.min(last.at+.5,first-.12));s.in=s.t0+s.dur});
  sc.forEach((s,n)=>{s.end=sc[n+1]?sc[n+1].t0:duration;s.out=sc[n+1]?sc[n+1].in:duration});return sc}
// Baseline plan when nobody wrote one: split on pauses and punctuation, enlarge the most telling word.
const STOP=new Set('a an the and or but if so of to in on at is are was were be been i you he she it we they that this these those my your his her its our their with for as from by do does did have has had will would can could should just like about even used kind really there here what when how who then still now also well okay yes some any all more very much one i\'m i\'ll it\'s you\'re'.split(' '));
export function autoplan(words,style,id){const G=[];let g=[];
  words.forEach((w,k)=>{g.push(w);const n=words[k+1],d=w.e-g[0].s;if(!n||(/[.!?,;:]$/.test(w.w)&&d>.8)||(n.s-w.e>.35&&d>.7)||d>1.9||g.length>=7){G.push(g);g=[]}});
  for(let k=1;k<G.length;k++)if(G[k].length===1&&G[k][0].e-G[k-1][0].s<2.6&&G[k-1].length<7){G[k-1].push(...G[k]);G.splice(k--,1)}
  const score=w=>(/\d/.test(w.w)?9:0)+(/^(not|never|no)$/i.test(w.w)?7:0)+(STOP.has(w.w.toLowerCase().replace(/[^a-z']/g,''))?-6:0)+Math.min(9,len(w))*.5;
  const names=Object.keys(style.layouts),used={};let prev='';
  return{style:id,scenes:G.map(g=>{const r=[...g].sort((a,b)=>score(b)-score(a)),o=[];
    for(const n of names){const l=style.layouts[n];for(let b=l.big[0];b<=Math.min(l.big[1],2,g.length);b++){const big=r.slice(0,b);if(g.length-b>l.small||big.some(w=>l.maxLen&&len(w)>l.maxLen))continue;o.push({n,b,c:(used[n]||0)*4+(n===prev?20:0)+(b===1?0:b===0?3:1.5)+(b&&score(big[b-1])<0?4:0)})}}
    if(!o.length)throw Error(`No layout of "${id}" fits: ${g.map(w=>w.w).join(' ')}`);o.sort((a,b)=>a.c-b.c);const p=o[0];prev=p.n;used[p.n]=(used[p.n]||0)+1;
    return{layout:p.n,words:[g[0].i,g.at(-1).i],big:r.slice(0,p.b).map(w=>w.i).sort((a,b)=>a-b)}})}}
