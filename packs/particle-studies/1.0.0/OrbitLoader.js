import {createElement, useEffect, useRef} from "react";

// A saddle orbit viewed at a grazing angle. The back arc is further away:
 // it is more tightly spaced, dimmer and thinner than the near arc.
function setup(){
  const {sin,cos,PI}=Math;
  const N=56;
  const ring=Array.from({length:N},(_,i)=>{
    const a=2*PI*(i+0.5)/N;
    return {a, height:cos(2*a)};
  });
  return (ctx,time)=>{
    const spin=2*PI*(time%1.48)/1.48;
    ctx.save();
    ctx.translate(-4.4,-12.7);
    for(const bead of ring){
      const theta=bead.a+spin;
      const z=cos(theta);
      const radius=80.15+4.0*bead.height;
      const x=radius*sin(theta)*(1+0.124*z);
      const y=15.6*bead.height+(6.6+0.75*bead.height)*z;
      const r=1.98+0.78*z+0.1*z*z;
      ctx.globalAlpha=0.795+0.205*z;
      ctx.fillStyle="#fff";
      ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.fillStyle="#505050";ctx.font="20px Arial, sans-serif";
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText("loading",0,76,76);
    ctx.restore();
  };
}
function mount(canvas, still) {
  const ctx=canvas.getContext("2d",{alpha:false});
  if (!ctx) return;
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  const paint=setup();
  let active=true, disposed=false, id=0, clock=0, prev=0;
  function frame(now) {
    if (disposed) return;
    cancelAnimationFrame(id);
    const run=active && !document.hidden && !motion.matches && still==null;
    if (run && prev) clock+=Math.min(80,now-prev)/1000;
    prev=run?now:0;
    const w=canvas.width, h=canvas.height;
    const scale=Math.min(w,h)/750;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle="#000";
    ctx.fillRect(0,0,w,h);
    ctx.setTransform(scale,0,0,scale,w/2,h/2);
    paint(ctx, still ?? (motion.matches?0.176:clock));
    if (run) id=requestAnimationFrame(frame);
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const dpr=Math.min(window.devicePixelRatio || 1, 2, 2400/Math.max(w,h,1));
    canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));
    frame(performance.now());
  }
  const ro=new ResizeObserver(resize);
  const io=new IntersectionObserver(([entry])=>{active=entry.isIntersecting;frame(performance.now())});
  ro.observe(canvas);io.observe(canvas);
  document.addEventListener("visibilitychange",resize);
  motion.addEventListener("change",resize);
  resize();
  return ()=>{disposed=true;cancelAnimationFrame(id);ro.disconnect();io.disconnect();
    document.removeEventListener("visibilitychange",resize);motion.removeEventListener("change",resize)};
}

export default function OrbitLoader({still, style, ...props}) {
  const canvas=useRef(null);
  useEffect(()=>mount(canvas.current,still),[still]);
  return createElement("canvas",{role:"img","aria-label":"Петля загрузки",...props,ref:canvas,
    style:{display:"block",width:"100%",aspectRatio:"1 / 1",background:"#000",...style}});
}
