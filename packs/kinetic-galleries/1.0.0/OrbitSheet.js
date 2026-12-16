import { createElement, useEffect, useRef } from "react";

// Layers are cached in three resolutions. The lower-resolution pair creates
// depth of field without CSS filters, external assets or per-frame SVG work.
function setup(paintSlide) {
  const title="Orbit Sheet", palette=["#131313","#121212","#161616","#22222a","#2e3140","#383e54","#424c65","#4e5975","#5d6886","#6d7993","#7e899f","#9098ab","#a6acbf"];
  const count=5;
  const crop={w:960,h:720,pad:24}, cache=new Map();
  const mod=(a,n)=>((a%n)+n)%n;
  const {min,max,sin,cos,PI}=Math;
  const mix=(a,b,t)=>a+(b-a)*t;
  const sat=x=>min(1,max(0,x));
  // Uniform knots, monotone cubic slopes. No overshoot on the hold frames.
  function curve(t,knots){
    const u=sat(t/(knots.length-1))*(knots.length-1);
    const i=min(knots.length-2,Math.floor(u)),a=knots[i],b=knots[i+1],f=u-i;
    const m=Math.min(b-a,a-(knots[i-1]??a));
    const n=Math.min(b-a,(knots[i+2]??b)-b);
    return mix(a,b,f*f*(3-2*f))+f*(1-f)*((1-f)*m-f*n);
  }
  function board(i){
    const k=mod(i,count);
    if(cache.has(k))return cache.get(k);
    const {w,h,pad}=crop;
    const panel=document.createElement("canvas");
    panel.width=w+2*pad;panel.height=h+2*pad;
    const p=panel.getContext("2d");
    p.translate(pad,pad);
    p.beginPath();p.roundRect(0,0,w,h,10);p.clip();
    if(paintSlide)paintSlide(p,k,w,h);
    else{
      const color=p.createLinearGradient(0,0,0,h);
      palette.forEach((value,j)=>color.addColorStop(j/(palette.length-1),value));
      p.fillStyle=color;p.fillRect(0,0,w,h);
      p.save();
      p.scale(0.87,1);
      p.fillStyle="#f5f4f3";
      p.font="80px 'Times New Roman', serif";
      p.fillText(title,30,85);
      p.font="italic 76px 'Times New Roman', serif";
      p.fillStyle="rgba(255,255,255,0.42)";p.fillText("Desktop",30,154);
      p.restore();
      p.save();
      p.translate(w-23,h-23);
      p.fillStyle="#f7f6f5";
      p.font="190px 'Helvetica Neue', Arial, sans-serif";
      p.textAlign="right";
      const num=String(k+1).padStart(2,"0");
      p.scale(0.93,1);
      p.fillText(num[1],0,0);p.fillText(num[0],-p.measureText(num[1]).width+13,0);
      p.restore();
      p.fillStyle="#fff";p.font="italic bold 31px Arial, sans-serif";
      p.fillText("I’MON",27,h-27);
    }
    function soften(n){
      const layer=document.createElement("canvas");layer.width=n;layer.height=Math.round(n*panel.height/panel.width);
      const c=layer.getContext("2d");
      c.imageSmoothingQuality="high";
      c.drawImage(panel,0,0,n,layer.height);
      const cloud=document.createElement("canvas");cloud.width=n;cloud.height=layer.height;
      const d=cloud.getContext("2d");
      d.globalCompositeOperation="lighter";
      const mask=[1,4,6,4,1];
      for(let x=0;x<5;x++)for(let y=0;y<5;y++){
        d.globalAlpha=mask[x]*mask[y]/256;
        d.drawImage(layer,x-2,y-2);
      }
      return cloud;
    }
    const planes=[panel,soften(124),soften(58)];cache.set(k,planes);return planes;
  }
  function card(ctx,index,x,y,w,soft,opacity=1){
    const h=w*0.75;
    const pad=w*crop.pad/crop.w;
    const lv=board(index),q=sat(soft)*2,lo=Math.min(1,Math.floor(q));
    const rect=[x-w/2-pad,y-h/2-pad,w+2*pad,h+2*pad];
    ctx.globalAlpha=opacity;ctx.drawImage(lv[lo],...rect);
    if(q>lo+0.001){ctx.globalAlpha=(q-lo)*opacity;ctx.drawImage(lv[lo+1],...rect);}
    ctx.globalAlpha=1;
  }
  function viewport(ctx,w,h,span){
    const scale=min(w/360,h*span/360);
    ctx.translate(w/2,h/2);ctx.scale(scale,scale);
    return [w/(2*scale),h/(2*scale)];
  }
  // Five positions travel through a revolving edge-on ellipse. The plane
  // turns at constant speed; promotion to the front is eased independently.
  return (ctx,time,w,h)=>{
    viewport(ctx,w,h,0.93);
    const age=mod(time,11),beat=age/2.2,step=Math.floor(beat),s=age-step*2.2;
    const turn=2*PI*age/11;
    const shift=curve(s*5,[0,0.002,0.013,0.035,0.091,0.31,0.68,0.87,0.95,0.985,0.997,1]);
    const outgoing=curve(s*5,[0,0.009,0.041,0.125,0.365,0.707,0.866,0.95,0.98,0.994,0.999,1]);
    const incoming=curve(s*5,[0,0.002,0.007,0.01,0.032,0.095,0.30,0.66,0.88,0.96,0.992,1]);
    const blur=curve(s*5,[0,0,0,0.04,0.14,0.35,0.68,0.9,0.99,1,1,1]);
    const slots=[-170,-105,105,170,0];
    const widths=[151,56,56,151,233];
    const order=[0,4,3,2,1];
    const frames=order.map((current,index)=>{
      const next=order[mod(index-1,5)];
      let r=mix(slots[current],slots[next],shift);
      if(index===1) r=-170*outgoing;
      if(index===2) r=170*(1-incoming);
      const width=mix(widths[current],widths[next],index===1?incoming:index===2?outgoing:shift);
      const soft=mix([.69,1,1,.69,0][current],[.69,1,1,.69,0][next],blur);
      return {id:step+index-1, x:-sin(turn)*r, y:cos(turn)*r, width, soft};
    });
    frames.sort((a,b)=>a.width-b.width);
    for(const frame of frames)card(ctx,frame.id,frame.x,frame.y,frame.width,frame.soft);
  };
}

function mount(canvas, still, rate, paintSlide) {
  const ctx=canvas.getContext("2d",{alpha:false});
  if (!ctx) return;
  const draw=setup(paintSlide);
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible=true, frameId=0, anchor=null, elapsed=0, disposed=false;
  const seek=Number.isFinite(still);
  const speed=Number.isFinite(rate)?Math.max(0,rate):1;
  function paint(now) {
    cancelAnimationFrame(frameId);
    if(disposed) return;
    const run=visible && !document.hidden && !seek && !reduced.matches && speed>0;
    if(run && anchor!=null) elapsed+=Math.max(0,now-anchor)*0.001*speed;
    anchor=run ? now : null;
    const w=canvas.width, h=canvas.height;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation="source-over";
    ctx.fillStyle="#000"; ctx.fillRect(0,0,w,h);
    ctx.save(); draw(ctx,seek?Math.max(0,still):elapsed,w,h); ctx.restore();
    if(run) frameId=requestAnimationFrame(paint);
  }
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const ratio=Math.min(window.devicePixelRatio || 1,2,2400/Math.max(w,h,1));
    const sw=Math.max(1,Math.round(w*ratio)),sh=Math.max(1,Math.round(h*ratio));
    if(canvas.width!==sw || canvas.height!==sh){ canvas.width=sw; canvas.height=sh; }
    paint(performance.now());
  }
  function sync(){paint(performance.now());}
  const ro=new ResizeObserver(resize);
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
  ro.observe(canvas);io.observe(canvas);
  document.addEventListener("visibilitychange",sync);
  reduced.addEventListener("change",sync);
  resize();
  return ()=>{
    disposed=true;cancelAnimationFrame(frameId);ro.disconnect();io.disconnect();
    reduced.removeEventListener("change",sync);document.removeEventListener("visibilitychange",sync);
  };
}

export default function OrbitSheet({still, speed=1, drawSlide, style, ...props} = {}) {
  const canvas=useRef(null);
  useEffect(()=>mount(canvas.current,still,speed,drawSlide),[still,speed,drawSlide]);
  return createElement("canvas",{role:"img","aria-label":"Orbit Sheet", ...props, ref:canvas,
    style:{display:"block",width:"100%",aspectRatio:"3 / 4",background:"#000",...style}});
}
