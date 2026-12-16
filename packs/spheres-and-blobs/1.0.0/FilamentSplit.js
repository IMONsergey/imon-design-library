import {createElement, useEffect, useRef} from "react";

// Polar fibres: interpolate the signed radius from disk to a tangent doublet.
function setup(){
  const {sin,cos,abs,PI,max,min,pow}=Math;
  const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
  const N=2160;
  let seed=127;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const threads=Array.from({length:N},(_,i)=>[2*PI*(i+random())/N,random(),random(),random()]);
  return (ctx,time)=>{
    const t=time%5;
    const two=smooth((t-1.42)/0.94)-smooth((t-3.48)/0.96);
    const change=4*two*(1-two), side=t<3?1:-1;
    const wave=sin((t-0.48)*PI/2.5);
    const glow=pow(abs(wave),3.7);
    const warm=wave>0;
    const scale=192;
    ctx.save();ctx.globalCompositeOperation="lighter";
    ctx.scale(scale,scale);
    // Closed outer contour and the central pinch share the same endpoints.
    function contour(k,alpha,angle){
      ctx.beginPath();
      for(let i=0;i<=720;i++){
        const a=i*PI/360;
        const r=1-k+k*abs(cos(a));
        const l=a+angle;
        ctx.lineTo(r*cos(l),r*sin(l));
      }
      ctx.closePath();ctx.strokeStyle="rgba(226,230,255,"+alpha+")";
      ctx.lineWidth=(1.35+0.7*glow)/scale;ctx.stroke();
    }
    contour(smooth(two*1.6),0.91-0.36*change,0);
    if(change>0.02)contour(smooth(1.7*two-0.7),0.11*change,side*0.52*change);
    if(glow>0.001){
      const offset=warm?-0.78:0.72;
      const spin=side*change*0.52;
      for(let group=0;group<18;group++){
        ctx.beginPath();
        for(let i=group;i<N;i+=18){
          const [a,z,q,seed]=threads[i];
          const ca=cos(a),sa=sin(a);
          const intensity=pow(abs(cos(a-offset+0.43*change)),3.3);
          const bend=0.09*sin(11*a+t*7)+0.04*cos(27*a-t*3);
          const extent=(0.026+0.83*intensity+0.17*glow+0.32*change)*(0.42+z*0.68+bend)*glow;
          const jitter=(q-0.50)*0.024*glow;
          for(let j=0;j<=15;j++){
            const f=j/15;
            const s=f*f;
            const k=smooth(two*1.6-0.7*s);
            const theta=a+spin*s;
            const d=extent*s;
            const radius=1-k+k*abs(ca)+jitter;
            const cx=ca>=0?0.5:-0.5;
            const dx=radius*ca-k*cx;
            const dy=radius*sa;
            const turn=side*d*(0.37+seed*0.56)+0.4*(theta-a);
            const x=k*cx+(1-d)*(dx*cos(turn)-dy*sin(turn));
            const y=(1-d)*(dx*sin(turn)+dy*cos(turn));
            const X=x*cos(spin*s)-y*sin(spin*s),Y=x*sin(spin*s)+y*cos(spin*s);
            if(!j)ctx.moveTo(X,Y);else ctx.lineTo(X,Y);
          }
        }
        ctx.lineWidth=(0.45+0.22*(group%3))/scale;
        ctx.strokeStyle=(group%6<3?"rgba(230,233,238,":group%6<5?"rgba(242,150,86,":"rgba(112,164,235,")+(0.025+0.29*glow*(1-0.30*change))+")";
        ctx.stroke();
      }
    }
    ctx.restore();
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
    const scale=Math.min(w, h / 1) / 600;
    ctx.setTransform(scale,0,0,scale,w/2,h/2);
    paint(ctx, still ?? (motion.matches ? 1.98 : clock));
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

export default function FilamentSplit({still, style, ...props}) {
  const canvas=useRef(null);
  useEffect(()=>mount(canvas.current,still),[still]);
  return createElement("canvas",{role:"img","aria-label":"FilamentSplit",...props,ref:canvas,
    style:{display:"block",width:"100%",aspectRatio:"1 / 1",background:"#000",...style}});
}
