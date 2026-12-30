// The speaker's own room as a clean, light-able set: people removed from the plate, soft extension on every side, no seams.
import{layer,clamp,lerp,rng}from'../../core/core.js';
export function makeRoom({subject,clip,plan}){
 const[ox,oy]=clip.offset,RW=clip.width,RH=clip.height,K=.6,sh=subject.shoulderY+oy,hw=subject.headW;
 const[plate,pg]=layer(Math.round(RW*K),Math.round(RH*K)),[ext,eg]=layer(Math.round(RW/4),Math.round(RH/2.4)),[low,lg]=layer(RW,RH);
 let ready,info={luma:0,side:-1};
 const build=async(speakerAt,room)=>{
  // median-like plate: every pixel comes from a moment when the speaker was not in front of it
  const[p0,p1]=plan.plate||[.4,.98],[tc,tg]=layer(plate.width,plate.height),[mc,mg]=layer(plate.width>>2,plate.height>>2),[sc,sg]=layer(64,36);
  const hole=async t=>{const c=await speakerAt(t);mg.globalCompositeOperation='source-over';mg.clearRect(0,0,mc.width,mc.height);mg.filter=`blur(${hw*K/4*.07}px)`;for(let i=0;i<5;i++)mg.drawImage(c,ox*K/4,oy*K/4,subject.w*K/4,subject.h*K/4);mg.filter='none';return c};
  for(let i=0;i<7;i++){const t=clip.duration*lerp(p0,p1,i/6),r=await room(t),cut=await hole(t);
   if(!i){ // diffuse the surroundings into the hole
    sg.drawImage(r,0,0,64,36);const src=sg.getImageData(0,0,64,36),h=new OffscreenCanvas(64,36).getContext('2d');h.drawImage(mc,0,0,64,36);const m=h.getImageData(0,0,64,36).data,d=Float32Array.from(src.data),n=64*36,H=new Uint8Array(n);
    for(let k=0;k<n;k++)if(m[k*4+3]>12){H[k]=1;d[k*4]=d[k*4+1]=d[k*4+2]=8}
    for(let q=0;q<260;q++)for(let k=0;k<n;k++)if(H[k]){const x=k%64,y=k/64|0;for(let c=0;c<3;c++){let s=0,w=0;if(x){s+=d[(k-1)*4+c];w++}if(x<63){s+=d[(k+1)*4+c];w++}if(y){s+=d[(k-64)*4+c];w++}if(y<35){s+=d[(k+64)*4+c];w++}d[k*4+c]=s/w}}
    let L=0;for(let k=0;k<n;k++){for(let c=0;c<3;c++)src.data[k*4+c]=d[k*4+c];if(k<n*.55)L+=(d[k*4]+d[k*4+1]+d[k*4+2])/765/(n*.55)}info.luma=L;sg.putImageData(src,0,0);
    pg.imageSmoothingQuality='high';pg.filter='blur(6px)';pg.drawImage(sc,-8,-8,plate.width+16,plate.height+16);pg.filter='none';
    // which side is the key light on? compare the two halves of the head
    const[q,qg]=layer(32,32);qg.drawImage(cut,subject.headCx-hw/2,subject.headTop+hw*.3,hw,hw*1.05,0,0,32,32);const z=qg.getImageData(0,0,32,32).data;let a=[0,0],b=[1,1];for(let k=0;k<1024;k++){const s=k%32>15?1:0,A=z[k*4+3]/255;a[s]+=(z[k*4]+z[k*4+1]+z[k*4+2])*A;b[s]+=A}info.side=a[0]/b[0]>a[1]/b[1]?-1:1}
   tg.globalCompositeOperation='source-over';tg.drawImage(r,0,0,plate.width,plate.height);tg.globalCompositeOperation='destination-out';tg.drawImage(mc,0,0,plate.width,plate.height);pg.drawImage(tc,0,0);r.close()}
  // extension: mirrored tiles, heavily blurred, so tone and colour continue past every edge
  const w=ext.width/2,h=ext.height/2.5;const[mm,mg2]=layer(ext.width,ext.height);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){mg2.save();mg2.translate(w*.5+i*w+(i?w:0),h+j*h+(j?h:0));mg2.scale(i?-1:1,j?-1:1);mg2.drawImage(plate,0,0,w,h);mg2.restore()}
  eg.filter=`blur(${w*.05}px)`;eg.drawImage(mm,0,0);eg.filter='none';
  // feather plate edges
  pg.globalCompositeOperation='destination-in';let q=pg.createLinearGradient(0,0,0,plate.height);q.addColorStop(0,'#0000');q.addColorStop(.12,'#000');q.addColorStop(1,'#000');pg.fillStyle=q;pg.fillRect(0,0,plate.width,plate.height);q=pg.createLinearGradient(0,0,plate.width,0);q.addColorStop(0,'#0000');q.addColorStop(.1,'#000');q.addColorStop(.9,'#000');q.addColorStop(1,'#0000');pg.fillStyle=q;pg.fillRect(0,0,plate.width,plate.height);return info};
 return{info,init:(s,r)=>ready||=build(s,r),
  frame(r){lg.globalCompositeOperation='source-over';lg.clearRect(0,0,RW,RH);lg.drawImage(r,0,0);lg.globalCompositeOperation='destination-in';const q=lg.createLinearGradient(0,sh+hw*.27,0,sh+hw*.95);q.addColorStop(0,'#0000');q.addColorStop(1,'#000');lg.fillStyle=q;lg.fillRect(0,0,RW,RH);lg.globalCompositeOperation='destination-out';const e=lg.createLinearGradient(0,0,RW,0);e.addColorStop(0,'#000');e.addColorStop(.07,'#0000');e.addColorStop(.93,'#0000');e.addColorStop(1,'#000');lg.fillStyle=e;lg.fillRect(0,0,RW,RH)},
  draw(g,F){g.save();g.translate(F.X-ox*F.S,F.Y-oy*F.S);g.scale(F.S,F.S);g.drawImage(ext,-RW/2,-RH,RW*2,RH*2.5);g.drawImage(plate,0,0,RW,RH);g.drawImage(low,0,0);g.restore()}}}
