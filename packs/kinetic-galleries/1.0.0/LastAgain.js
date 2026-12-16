import { createElement, useEffect, useRef } from "react";

// Layers are cached in three resolutions. The lower-resolution pair creates
// depth of field without CSS filters, external assets or per-frame SVG work.
function setup(paintSlide) {
  const title="Last Again", palette=["#101011","#111111","#141414","#211517","#2a1a1d","#331a20","#3e1d26","#47222a","#5b313b","#6e4951","#846064","#9a7378","#b38e90"];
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
  // One sheet leaves left, the others advance one step. The departing
  // sheet returns from the right only after it has cleared the viewport.
  return (ctx,time,w,h)=>{
    const [edge]=viewport(ctx,w,h,1.35);
    const beat=mod(time,13)/2.6,step=Math.floor(beat),s=(beat-step)*2.6;
    const leave=curve(s*10,[0,.004,.018,.044,.094,.17,.316,.569,.782,.894,.964,1]);
    const enter=curve((s-.50)*10,[0,.002,.013,.056,.145,.303,.552,.722,.84,.922,.958,.984,.997,1]);
    const back=curve((s-1.10)*10,[0,.002,.009,.025,.073,.178,.362,.58,.754,.859,.928,.97,.99,.999,1]);
    const slot=(n,d)=>{
      const width=233-16.5*d;
      card(ctx,n,-24+22*d,0,width,min(.98,d*.30),1-d*.065);
    };
    if(s>=1.1)card(ctx,step,mix(edge+90,64,back),0,167,1,.74);
    for(let i=4;i>=1;i--)slot(step+i,i-enter);
    if(s<1.10)card(ctx,step,mix(-24,-edge-124,leave),0,233,0);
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

export default function LastAgain({still, speed=1, drawSlide, style, ...props} = {}) {
  const canvas=useRef(null);
  useEffect(()=>mount(canvas.current,still,speed,drawSlide),[still,speed,drawSlide]);
  return createElement("canvas",{role:"img","aria-label":"Last Again", ...props, ref:canvas,
    style:{display:"block",width:"100%",aspectRatio:"3 / 4",background:"#000",...style}});
}
