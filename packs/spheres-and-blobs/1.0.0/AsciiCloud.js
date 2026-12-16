import {createElement, useEffect, useRef} from "react";

// A bilaterally symmetric, folded particle surface and its live ASCII projection.
function setup(){
  const {sin,cos,PI,max,min,exp,sqrt,floor,abs}=Math;
  const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
  const glyphs="  .:;ijtrvcnxoO080MWB";
  let seed=873;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const N=56000, W=720,H=1080;
  const samples=new Float32Array(N*6);
  for(let i=0;i<samples.length;i+=6){
    const phi=2*PI*random(),z=random()*2-1;
    const r=sqrt(1-z*z);
    samples.set([z,r,phi,(random()+random()-1)*0.065,random(),random()],i);
  }
  const layer=document.createElement("canvas");
  layer.width=W;layer.height=H;
  const g=layer.getContext("2d",{alpha:false});
  const pixels=g.createImageData(W,H);
  const data=pixels.data, grid=new Float32Array(72*72);
  for(let i=3;i<data.length;i+=4)data[i]=255;
  const alpha=new Float32Array(W/2*H);
  return (ctx,time)=>{
    const t=time%7.13,p=t%3.565;
    const split=t<5?0.5+0.5*cos(0.6*PI*t):0;
    const strength=smooth(p/0.75)*smooth((3.56-p)/0.82);
    const mid=0.50-0.96*smooth(p/2.95);
    const a=2*PI*p/3.565;
    alpha.fill(0);grid.fill(0);
    for(let i=0;i<samples.length;i+=6){
      const lat=samples[i],r=samples[i+1],phi=samples[i+2];
      const dust=samples[i+3];
      const u=phi+a*0.8+2.9*lat;
      const front=cos(u);
      const rib=sin(17*lat+2.3*sin(2*u+3*lat)-a*2);
      const fold=cos(6*lat+a+sin(3*u+lat));
      const body=r*(0.89+0.095*fold+0.071*rib+dust);
      const neck=0.13*sin(5*lat-2*a+front);
      const dx=body*(0.52+0.44*sin(u)+neck)+0.01;
      const y=lat*(0.65+0.2*sin(a-1))+mid+r*(0.154*fold+0.107*rib+0.08*front+dust);
      const x=dx*(0.86-0.21*cos(a));
      const radius=x*x+y*y;
      const mask=exp(-0.75*radius)*smooth((1.28-radius)*3);
      const brightness=strength*mask*(0.10+0.90*smooth(x*2.7))*(0.34+samples[i+4])*(0.08+0.92*smooth(0.48+front));
      const X=floor(abs(x)*352),Y=floor(y*454+540);
      if(X>=360||Y>=H||brightness<0.003)continue;
      alpha[Y*360+X]+=brightness*450;
      grid[floor(Y/15)*72+36+floor(X/10)]+=brightness;
    }
    const edge=floor(split*W);
    if(edge>0){
      for(let j=0;j<H;j++)for(let i=0;i<360;i++){
        const f=alpha[j*360+i],idx=4*(j*W+359-i),other=idx+4*(1+2*i);
        data[idx]=data[idx+1]=data[idx+2]=data[other]=data[other+1]=data[other+2]=f;
      }
      g.putImageData(pixels,0,0);
      ctx.drawImage(layer,0,0,edge,H,-300,-450,edge/1.2,900);
    }
    ctx.save();ctx.beginPath();ctx.rect(-300+edge/1.2,-450,600-edge/1.2,900);ctx.clip();
    ctx.font="13px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle="#eee";
    for(let j=0;j<72;j++)for(let i=floor(edge/10);i<72;i++){
      const n=j*72+(i<36?71-i:i);
      const x=(i-35.5)/36,y=(j-35.5)/29;
      const grain=samples[6*(j*72+i)+4], noise=sin(x*21+y*6+a)+0.6*cos(y*18+x*5-a);
      const veil=smooth((p-0.58)/0.82)*smooth((2.65-p)/0.78);
      const windowX=x+0.03*noise;
      const opening=0.76*veil-0.05+0.06*noise;
      const margin=sqrt(windowX*windowX+((y-mid-0.19)*0.90)**2)-opening;
      const island=0.62*smooth((0.08-abs(x+0.04*sin(8*y+a)))*18)*smooth((0.21-y)*4);
      const tear=smooth((margin+0.07+grain*0.13)*6);
      const ridge=1-smooth((0.038-abs(x))*50)*smooth((-y-0.35)*5);
      const energy=grid[n]*(0.38+1.5*grain)*max(island,tear)*ridge;
      if(energy<1.35) continue;
      const weight=sqrt(energy)*4.1;
      ctx.globalAlpha=min(1,weight/11);
      const glyph=glyphs[min(glyphs.length-1, floor(weight+samples[6*n+5]*3))];
      ctx.fillText(glyph,(i-35.5)*600/72,(j-35.5)*900/72);
    }
    ctx.restore();
    if(edge>0&&edge<W){
      ctx.fillStyle="#303030";ctx.fillRect(-300+edge/1.2,-450,0.84,900);
    }
  };
}
function mount(canvas, still) {
  const ctx = canvas.getContext("2d", {alpha:false});
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const paint = setup();
  let active = true, id = 0, clock = 0, prev = 0;
  function frame(now) {
    cancelAnimationFrame(id);
    const run = active && !document.hidden && !motion.matches && still == null;
    if (run && prev) clock += Math.min(60, now - prev) / 1000;
    prev = run ? now : 0;
    const w=canvas.width, h=canvas.height;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle="#000"; ctx.fillRect(0,0,w,h);
    const scale=Math.min(w, h / 1.5) / 600;
    ctx.setTransform(scale,0,0,scale,w/2,h/2);
    paint(ctx, still ?? (motion.matches ? 0.91 : clock));
    if (run) id=requestAnimationFrame(frame);
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    const dpr=Math.min(devicePixelRatio || 1, 2, 2400 / Math.max(w,h,1));
    canvas.width=Math.max(1,Math.round(w*dpr)); canvas.height=Math.max(1,Math.round(h*dpr));
    frame(performance.now());
  }
  const ro = new ResizeObserver(resize);
  const io = new IntersectionObserver(([entry])=>{active=entry.isIntersecting;frame(performance.now())});
  ro.observe(canvas);io.observe(canvas);
  document.addEventListener("visibilitychange",resize);
  motion.addEventListener("change",resize);
  resize();
  return ()=>{active=false;cancelAnimationFrame(id);ro.disconnect();io.disconnect();
    document.removeEventListener("visibilitychange",resize);motion.removeEventListener("change",resize)};
}

export default function AsciiCloud({still, style, ...props}) {
  const canvas=useRef(null);
  useEffect(()=>mount(canvas.current,still),[still]);
  return createElement("canvas",{role:"img","aria-label":"AsciiCloud",...props,ref:canvas,
    style:{display:"block",width:"100%",aspectRatio:"1 / 1.5",background:"#000",...style}});
}
