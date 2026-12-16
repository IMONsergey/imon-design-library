import {createElement, useEffect, useRef} from "react";

// Fixed emitter grid, rotating low-frequency field and additive optical bloom.
function setup(){
  const light=document.createElement("canvas");
  light.width=light.height=240;
  const g=light.getContext("2d");
  const bloom=[9,26,85].map(n=>{
    const layer=document.createElement("canvas");
    layer.width=layer.height=n;
    return layer.getContext("2d");
  });
  const img=g.createImageData(240,240);
  const {sin,cos,hypot,exp,min,max,PI}=Math;
  const clamp=x=>min(1,max(0,x));
  return (ctx,time)=>{
    const phase=time*2*PI/4.616;
    const u=phase*3+0.28*sin(phase*5);
    const topX=-0.25*cos(u)+0.13*sin(phase*4);
    const lowX=-0.18+0.28*cos(u+1);
    const dip=clamp((-sin(phase)-0.56)*2.5);
    const slope=0.28*cos(u)+0.07;
    img.data.fill(0);
    for(let j=-64;j<=64;j++) for(let i=-64;i<=64;i++){
      const x=i/51,y=j/51;
      const r=hypot(x,y);
      const shell=clamp((1.06-r)*8);
      if(!shell) continue;
      const v=y+0.065*sin(x*3+phase*2);
      const roof=v+0.69+slope*x;
      const foot=v-0.77-slope*x;
      const top=exp(-2.8*(x-topX)**2-7.5*roof**2);
      const base=exp(-4*(x-lowX)**2-10*foot**2);
      const mask=clamp(1.11-1.23*top-1.02*base-0.26*r*r);
      const f=clamp(0.57+0.57*x+0.10*sin(u+v*3));
      const dim=1-dip*clamp((-y-0.29+0.15*sin(3*x+u))*4);
      const value=dim*shell*(mask+0.23*exp(-190*(r-0.96)**2));
      const k=((120+j)*240+120+i)*4;
      img.data[k]=value*38; img.data[k+1]=value*(28+215*f);
      img.data[k+2]=value*(235-22*f);img.data[k+3]=255;
    }
    g.putImageData(img,0,0);
    ctx.save();ctx.globalCompositeOperation="lighter";ctx.scale(1.19,1.19);
    for(const [index,gain] of [[0,0.43],[1,0.35],[2,0.23]]){
      const layer=bloom[index],n=layer.canvas.width;
      layer.clearRect(0,0,n,n);layer.imageSmoothingQuality="high";
      layer.drawImage(light,0,0,n,n);
      ctx.globalAlpha=gain;ctx.drawImage(layer.canvas,-300,-300,600,600);
    }
    ctx.globalAlpha=0.82;
    ctx.fillStyle="#b9f4ff";ctx.beginPath();
    for(let j=-60;j<=60;j+=2)for(let i=-60;i<=60;i+=2){
      const k=((120+j)*240+120+i)*4;
      const r=(img.data[k+1]+img.data[k+2])*0.0032;
      if(r<0.08)continue;
      ctx.moveTo(i*2.5+r,j*2.5);ctx.arc(i*2.5,j*2.5,r,0,PI*2);
    }
    ctx.fill();ctx.restore();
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
    paint(ctx, still ?? (motion.matches ? 0.12 : clock));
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

export default function NeonMatrix({still, style, ...props}) {
  const canvas=useRef(null);
  useEffect(()=>mount(canvas.current,still),[still]);
  return createElement("canvas",{role:"img","aria-label":"NeonMatrix",...props,ref:canvas,
    style:{display:"block",width:"100%",aspectRatio:"1 / 1",background:"#000",...style}});
}
