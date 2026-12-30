// Set building: paper sweep, plinths, arches, cloth, lamps, stands and foam letters, all as small meshes.
import{setFont,measure,layer}from'../../core/core.js';
import{xf}from'./gl.js';
const V=()=>{const v=[],i=[];let n=0;return{v,i,p(...a){v.push(...a);return n++},q(a,b,c,d){i.push(a,b,c,a,c,d)}}};
const grid=(nu,nv,f)=>{const m=V(),e=1e-3;for(let b=0;b<=nv;b++)for(let a=0;a<=nu;a++){const u=a/nu,v=b/nv,p=f(u,v),q=f(u+e,v),r=f(u,v+e),A=q.map((x,k)=>x-p[k]),B=r.map((x,k)=>x-p[k]);let N=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]];const l=Math.hypot(...N)||1;N=N.map(x=>x/l);m.p(...p,...N,u,v)}
  for(let b=0;b<nv;b++)for(let a=0;a<nu;a++){const k=b*(nu+1)+a;m.q(k,k+1,k+nu+2,k+nu+1)}return m};
export function kit(E){
  const mk=m=>E.mesh(m.v,m.i),L={};
  // unit card: x -.5...5, y 0..1, facing +z; texture upright
  {const m=V();for(const[x,y]of[[-.5,0],[.5,0],[.5,1],[-.5,1]])m.p(x,y,0,0,0,1,x+.5,1-y);m.q(0,1,2,3);L.card=mk(m)}
  // chamfered box: built at real size so the bevel stays even
  L.box=(w,h,d,b=1.1)=>{const m=V(),x=w/2,z=d/2,f=(a,n)=>{const k=a.map(p=>m.p(...p,...n,0,0));m.q(...k)},r=.7071;
    f([[-x+b,0,z],[x-b,0,z],[x-b,h-b,z],[-x+b,h-b,z]],[0,0,1]);f([[x-b,0,-z],[-x+b,0,-z],[-x+b,h-b,-z],[x-b,h-b,-z]],[0,0,-1]);
    f([[x,0,z-b],[x,0,-z+b],[x,h-b,-z+b],[x,h-b,z-b]],[1,0,0]);f([[-x,0,-z+b],[-x,0,z-b],[-x,h-b,z-b],[-x,h-b,-z+b]],[-1,0,0]);f([[-x+b,h,z-b],[x-b,h,z-b],[x-b,h,-z+b],[-x+b,h,-z+b]],[0,1,0]);
    f([[-x+b,h-b,z],[x-b,h-b,z],[x-b,h,z-b],[-x+b,h,z-b]],[0,r,r]);f([[x-b,0,z],[x,0,z-b],[x,h-b,z-b],[x-b,h-b,z]],[r,0,r]);f([[-x,0,z-b],[-x+b,0,z],[-x+b,h-b,z],[-x,h-b,z-b]],[-r,0,r]);
    f([[x,h-b,z-b],[x,h-b,-z+b],[x-b,h,-z+b],[x-b,h,z-b]],[r,r,0]);f([[-x,h-b,-z+b],[-x,h-b,z-b],[-x+b,h,z-b],[-x+b,h,-z+b]],[-r,r,0]);
    const c=.577;f([[x-b,h-b,z],[x,h-b,z-b],[x-b,h,z-b],[x-b,h,z-b]],[c,c,c]);f([[-x,h-b,z-b],[-x+b,h-b,z],[-x+b,h,z-b],[-x+b,h,z-b]],[-c,c,c]);f([[-x+b,0,-z],[x-b,0,-z],[x-b,0,z],[-x+b,0,z]],[0,-1,0]);f([[x-b,0,-z+b],[x,0,-z+b],[x,0,z-b],[x-b,0,z]],[0,-1,0]);f([[-x,0,-z+b],[-x+b,0,-z+b],[-x+b,0,z],[-x,0,z-b]],[0,-1,0]);return mk(m)};
  // turned shape from a profile of [radius,y]
  L.lathe=(pr,seg=48)=>{const m=V();for(let k=0;k<pr.length-1;k++){const[a,b]=[pr[k],pr[k+1]],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,base=m.v.length/8;for(let s=0;s<=seg;s++){const t=s/seg*Math.PI*2,c=Math.cos(t),d=Math.sin(t);for(const p of[a,b])m.p(p[0]*d,p[1],p[0]*c,dy/l*d,-dx/l,dy/l*c,s/seg,0)}for(let s=0;s<seg;s++){const q=base+s*2;m.q(q,q+2,q+3,q+1)}}return mk(m)};
  L.ball=mk((()=>{const m=grid(40,24,(u,v)=>{const a=u*Math.PI*2,b=v*Math.PI;return[Math.sin(a)*Math.sin(b),-Math.cos(b),Math.cos(a)*Math.sin(b)]});return m})());
  L.sweep=(w,h,front,r)=>{const a=r*Math.PI/2,tot=front+a+h,m=V(),n=90;for(let k=0;k<=n;k++){const s=k/n*tot;let y,z,ny,nz;if(s<front){y=0;z=front-s;ny=1;nz=0}else if(s<front+a){const t=(s-front)/r;y=r-r*Math.cos(t);z=-r*Math.sin(t);ny=Math.cos(t);nz=Math.sin(t)}else{y=r+s-front-a;z=-r;ny=0;nz=1}
      m.p(-w/2,y,z,0,ny,nz,0,0);m.p(w/2,y,z,0,ny,nz,1,0);if(k<n){const q=k*2;m.q(q,q+1,q+3,q+2)}}return mk(m)}; // origin: where the curve starts on the floor
  // arch block with a round opening
  L.arch=(w,h,d,t)=>{const m=V(),n=26,O=[],I=[],R=w/2,r=R-t;O.push([-R,0]);I.push([-r,0]);for(let k=0;k<=n;k++){const a=Math.PI*(1-k/n);O.push([Math.cos(a)*R,h-R+Math.sin(a)*R]);I.push([Math.cos(a)*r,h-R+Math.sin(a)*r])}O.push([R,0]);I.push([r,0]);
    for(const[z,s]of[[d/2,1],[-d/2,-1]]){const b=m.v.length/8;O.forEach((o,k)=>{m.p(...o,z,0,0,s,0,0);m.p(...I[k],z,0,0,s,0,0);if(k)m.q(b+k*2-2,b+k*2-1,b+k*2+1,b+k*2)})}
    for(const[A,s]of[[O,1],[I,-1]])for(let k=1;k<A.length;k++){const[a,b]=[A[k-1],A[k]],q=m.v.length/8,g=p=>p[1]<=h-R+.01?[Math.sign(p[0])*s,0,0]:[p[0]/R*s,(p[1]-h+R)/R*s,0];m.p(...a,d/2,...g(a),0,0);m.p(...b,d/2,...g(b),0,0);m.p(...b,-d/2,...g(b),0,0);m.p(...a,-d/2,...g(a),0,0);m.q(q,q+1,q+2,q+3)}return mk(m)};
  L.cloth=(w,h,k=5)=>mk(grid(110,24,(u,v)=>{const x=(u-.5)*w,o=1-v*.35;return[x+Math.sin(u*k*6.28)*1.2*o,v*h,(Math.sin(u*k*6.283+Math.sin(v*2.2)*.7)*4.2+Math.sin(u*k*13.1+v*2.)*1.3)*o]}));
  // foam letters: one mesh per glyph, side walls traced from the glyph's own outline
  L.letters=(word,font,depth)=>{const S=300,P=24,[,mg]=layer(8,8);setFont(mg,font,S);let list=[];const chars=[...word];
    chars.forEach((ch,k)=>{const pre=mg.measureText(chars.slice(0,k+1).join('')).width-mg.measureText(ch).width,b=measure(mg,ch),w=Math.ceil(b.w)+P*2,h=Math.ceil(b.a+b.d)+P*2,[c,g]=layer(w,h);setFont(g,font,S);g.fillStyle='#fff';g.fillText(ch,P+b.l,P+b.a);
      const D=g.getImageData(0,0,w,h).data,al=(x,y)=>x<0||y<0||x>=w||y>=h?0:D[(y*w+x)*4+3]/255,ST=4,m=V(),X0=pre-b.l-P,wx=x=>(X0+x)/S,wy=y=>(P+b.a-y)/S;
      const pt=(x0,y0,x1,y1)=>{const a=al(x0,y0),b2=al(x1,y1),t=Math.abs(a-b2)<.01?.5:(.5-a)/(b2-a);return[x0+(x1-x0)*t,y0+(y1-y0)*t]};
      const nr=([x,y])=>{let a=0,b2=0;x=Math.round(x);y=Math.round(y);for(const r of[2,5]){a-=al(x+r,y)-al(x-r,y);b2-=al(x,y+r)-al(x,y-r)}const l=Math.hypot(a,b2)||1;return[a/l,-b2/l,0]};
      for(let y=0;y<h;y+=ST)for(let x=0;x<w;x+=ST){const a=al(x,y)>.5,b2=al(x+ST,y)>.5,c2=al(x+ST,y+ST)>.5,d=al(x,y+ST)>.5,e=[];if(a!==b2)e.push(pt(x,y,x+ST,y));if(b2!==c2)e.push(pt(x+ST,y,x+ST,y+ST));if(c2!==d)e.push(pt(x+ST,y+ST,x,y+ST));if(d!==a)e.push(pt(x,y+ST,x,y));
        for(let q=0;q+1<e.length;q+=2){const[s,t]=[e[q],e[q+1]],ns=nr(s),nt=nr(t),k0=m.p(wx(s[0]),wy(s[1]),0,...ns,0,0);m.p(wx(t[0]),wy(t[1]),0,...nt,0,0);m.p(wx(t[0]),wy(t[1]),-depth,...nt,0,0);m.p(wx(s[0]),wy(s[1]),-depth,...ns,0,0);m.q(k0,k0+1,k0+2,k0+3)}}
      if(m.i.length)list.push({side:mk(m),tex:E.texture(c),fx:wx(w/2),fy:wy(h),fw:w/S,fh:h/S,cx:wx(w/2)})});
    const b=measure(mg,word);return{list,l:-b.l/S,w:b.w/S,a:b.a/S,d:Math.max(0,b.d/S),free:{mesh:list.map(x=>x.side),tex:list.map(x=>x.tex)}}};
  // reusable gear
  L.tube=L.lathe([[0,0],[1,0],[1,1],[0,1]],20);
  const metal=[.03,.03,.034],steel=[.42,.42,.44],tube=(x,y,z,r,h,col,o={})=>({mesh:L.tube,m:xf({x,y,z,sx:r,sy:h,sz:r,...o}),col,cast:1,spec:1.6});
  L.stand=(x,z,h)=>[tube(x,0,z,1.1,h,steel),tube(x,h*.45,z,1.7,5,metal),...[0,2.1,4.2].map(a=>tube(x,16,z,.8,38,steel,{rx:2.02,ry:a+.4}))];
  L.bar=(x0,x1,y,z,r=1.4,col=steel)=>tube(x0,y,z,r,x1-x0,col,{rz:-Math.PI/2});
  const sb=L.box(1,1,1,.02),head=L.lathe([[0,-9],[8,-9],[9,-7],[9,9],[8,10],[0,10]],28);
  // box light with a glowing face; yaw turns it towards the set
  L.softbox=(x,y,z,w,h,ry,col,on)=>{const c=Math.cos(ry),s=Math.sin(ry);return[{mesh:sb,m:xf({x:x-s*8,y:y-h/2,z:z-c*8,ry,sx:w+4,sy:h+4,sz:15}),col:metal,cast:1},{mesh:L.card,m:xf({x:x+s*.2,y:y-h/2+2,z:z+c*.2,ry,sx:w,sy:h}),mode:3,col,alpha:on}]};
  L.lamp=(x,y,z,ry,rx,col,on)=>{const o=(px,py,pz)=>{const a=py*Math.cos(rx)-pz*Math.sin(rx),b=py*Math.sin(rx)+pz*Math.cos(rx);return{x:x+px*Math.cos(ry)+b*Math.sin(ry),y:y+a,z:z-px*Math.sin(ry)+b*Math.cos(ry)}};
    const f=o(0,0,10.4);return[{mesh:head,m:xf({x,y,z,rx:rx+Math.PI/2,ry}),col:metal,cast:1,spec:1.2},{mesh:L.disc,m:xf({...f,rx,ry,s:7.6}),mode:3,col,alpha:on*2.2},
      {mesh:sb,m:xf({...o(0,9,10),rx:rx-.6,ry,sx:17,sy:11,sz:.5}),col:metal,cast:1},{mesh:sb,m:xf({...o(0,-9,10),rx:rx+Math.PI+.6,ry,sx:17,sy:11,sz:.5}),col:metal,cast:1},{mesh:sb,m:xf({...o(11,-8,15),rx,ry:ry+1.05,sx:11,sy:16,sz:.5}),col:metal,cast:1},{mesh:sb,m:xf({...o(-11,-8,15),rx,ry:ry-1.05,sx:11,sy:16,sz:.5}),col:metal,cast:1}]};
  {const m=V();m.p(0,0,0,0,0,1,.5,.5);for(let k=0;k<=32;k++){const a=k/32*6.2832;m.p(Math.cos(a),Math.sin(a),0,0,0,1,.5+.33*Math.cos(a),.5+.33*Math.sin(a));if(k)m.i.push(0,k,k+1)}L.disc=mk(m)}
  return L}
