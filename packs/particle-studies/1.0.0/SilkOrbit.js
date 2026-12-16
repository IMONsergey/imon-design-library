import {createElement, useEffect, useRef} from "react";

// Two translucent ripples folded through one another. A half phase turn
// exchanges the two faces, closing the loop without reversing direction.
function setup(){
  const {sin,cos,PI,max,min,abs}=Math;
  const N=410,W=604,H=560,S=2;
  const out=document.createElement("canvas");
  out.width=W; out.height=H;
  const ink=out.getContext("2d",{alpha:false});
  const raster=ink.createImageData(W,H);
  const energy=new Float32Array(W*H);
  const meridians=Array.from({length:N*2},(_,i)=>{
    const a=PI*((i%N+.5)/N-.5);
    const s=sin(a), c=cos(a);
    const v=3.43*s+.55*(a-s)+(i>=N?PI:0);
    const f=.34+.66*c;
    return {dx:s*S,u:sin(v),v:cos(v),stretch:1-.27*s*s,drop:c*c,
      top:f*max(.03,1.19-s*1.12),bottom:.4*f};
  });
  const M=436;
  const ribbon=[];
  for(let i=0;i<M;i++){
    const phi=2*PI*(i+.5)/M;
    const y=sin(phi),x=cos(phi);
    const tilt=y-2.13;
    const light=(.16+.84*y*y)*(x<0?max(0,1+1.12*x):1);
    if(light>0) ribbon.push({rad:84+47*x,y,w:cos(tilt),z:sin(tilt),light});
  }
  return(ctx,time)=>{
    energy.fill(0);
    const t=-PI*(time%0.54)/0.54;
    const ct=cos(t),st=sin(t);
    for(const m of meridians){
      const p=m.u*ct+m.v*st;
      const q=m.v*ct-m.u*st;
      for(const row of ribbon){
        const x=W/2+row.rad*m.dx;
        const h=(95+26*(p*row.w+q*row.z))*m.stretch;
        const y=H/2+S*(h*row.y+m.drop);
        const ix=x|0, iy=y|0;
        const f=x-ix,g=y-iy;
        const start=ix+iy*W;
        const rim=row.light*(row.y<0?m.top*max(.08,1+(q*row.w-p*row.z)*1.16):m.bottom);
        energy[start]+=rim*(1-f)*(1-g);
        energy[start+1]+=rim*f*(1-g);
        energy[start+W]+=rim*(1-f)*g;
        energy[start+W+1]+=rim*f*g;
      }
    }
    const a=raster.data;
    for(let i=W,k=4*W;i<energy.length-W;i++,k+=4){
      const v=(energy[i]*3+energy[i-W]+energy[i+W]+energy[i-1]+energy[i+1])/7;
      const l=min(255,v*48);
      a[k]=a[k+1]=a[k+2]=l;a[k+3]=255;
    }
    ink.putImageData(raster,0,0);
    ctx.drawImage(out,-W/(2*S),-H/(2*S),W/S,H/S);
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
    const scale=Math.min(w,h)/500;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle="#000";
    ctx.fillRect(0,0,w,h);
    ctx.setTransform(scale,0,0,scale,w/2,h/2);
    paint(ctx, still ?? (motion.matches?0.13:clock));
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

export default function SilkOrbit({still, style, ...props}) {
  const canvas=useRef(null);
  useEffect(()=>mount(canvas.current,still),[still]);
  return createElement("canvas",{role:"img","aria-label":"Шелковая сфера",...props,ref:canvas,
    style:{display:"block",width:"100%",aspectRatio:"1 / 1",background:"#000",...style}});
}
