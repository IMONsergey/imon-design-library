import { createElement, useEffect, useRef } from "react";


function setup(paintSlide) {
  const title="Orbit Sheet", palette=["#131313","#121212","#161616","#22222a","#2e3140","#383e54","#424c65","#4e5975","#5d6886","#6d7993","#7e899f","#9098ab","#a6acbf"];
  const count=5;
  const crop={w:960,h:720,pad:24}, cache=new Map();
  const mod=(a,n)=>a-Math.floor(a/n)*n;
  const {min,max,sin,cos,abs,PI}=Math;
  const mix=(a,b,t)=>a+(b-a)*t;
  const sat=x=>max(0,min(1,x));
  // Integrate a smooth ramp into a constant-speed run, then mirror the
  // braking leg. Position, velocity and acceleration all meet the holds.
  function glide(f,r=.30){
    const t=sat(f),u=min(t,1-t),z=u/r;
    const half=u<r ? u*z*z*(1-.5*z) : u-.5*r;
    const s=half/(1-r);
    return t<=.5 ? s : 1-s;
  }
  function fade(a,b,x){
    const t=sat((x-a)/(b-a));
    return t*t*t*(t*(t*6-15)+10);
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
      const pass=(src,horizontal)=>{
        const result=document.createElement("canvas");
        result.width=n;result.height=layer.height;
        const g=result.getContext("2d");
        g.globalCompositeOperation="lighter";
        const mask=[1,4,6,4,1];
        for(let i=0;i<5;i++){
          g.globalAlpha=mask[i]/16;
          g.drawImage(src,horizontal?i-2:0,horizontal?0:i-2);
        }
        return result;
      };
      return pass(pass(layer,true),false);
    }
    const planes=[panel,soften(124),soften(58)];cache.set(k,planes);return planes;
  }
  for(let i=0;i<count;i++)board(i);

  // Compensated source-over keeps the opacity of the largely opaque
  // card face constant during the focus blend. Only cached textures are
  // sampled per frame, so mobile browsers need no on-screen blur passes
  // or temporary surfaces. The fade has zero slope at both knots.
  function card(ctx,index,x,y,w,soft,opacity=1){
    if(opacity<=0)return;
    const h=w*.75,pad=w*crop.pad/crop.w,W=w+2*pad,H=h+2*pad;
    const left=x-w/2-pad,top=y-h/2-pad;
    const lv=board(index),q=sat(soft)*2,lo=min(1,Math.floor(q));
    const t=fade(0,1,q-lo),over=opacity*t;
    if(t<1){
      ctx.globalAlpha=opacity*(1-t)/(1-over);
      ctx.drawImage(lv[lo],left,top,W,H);
    }
    if(over>0){
      ctx.globalAlpha=over;
      ctx.drawImage(lv[lo+1],left,top,W,H);
    }
    ctx.globalAlpha=1;
  }
  function viewport(ctx,w,h,span){
    const scale=min(w/360,h*span/360);
    ctx.translate(w/2,h/2);ctx.scale(scale,scale);
  }

  // Each card lives through all five slots. The two travelling focal
  // cards trade draw order only when their padded bounds cannot overlap.
  // The remaining depth order is fixed rather than sorted every frame.
  return (ctx,time,w,h)=>{
    viewport(ctx,w,h,.93);
    const age=mod(time,11),beat=age/2.2,step=Math.floor(beat),s=age-step*2.2;
    const turn=2*PI*age/11,rx=-sin(turn),ry=cos(turn);
    const t=glide((s-.04)/2.12),track=glide((s-.02)/2.16,.34);
    const draw=(id,r,width,soft,opacity)=>card(ctx,step+id,rx*r,ry*r,width,soft,opacity);
    const focal=(id,r)=>{
      const d=abs(r)/170,depth=fade(0,1,d);
      const size=233-115*fade(0,.62,d)+33*fade(.52,1,d);
      draw(id,r,size,.69*depth,1-.10*depth);
    };
    draw(-2,mix(-105,105,track),56,.96,.84);
    draw(-1,mix(-170,-105,track),mix(151,56,track),mix(.69,.96,track),mix(.90,.84,track));
    draw(2,mix(105,170,track),mix(56,151,track),mix(.96,.69,track),mix(.84,.90,track));
    const left=-170*t,right=170*(1-t);
    if(t<.5){focal(1,right);focal(0,left);}
    else{focal(0,left);focal(1,right);}
  };
}

function mount(canvas, still, rate, paintSlide) {
  const ctx=canvas.getContext("2d",{alpha:false});
  if(!ctx)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const finite=t=>Number.isFinite(t)?Math.max(0,t):null;
  let seek=finite(still),speed=finite(rate)??1,draw=setup(paintSlide);
  let visible=true,frameId=0,anchor=null,elapsed=seek??0,disposed=false;
  function paint(now) {
    cancelAnimationFrame(frameId);frameId=0;
    if(disposed)return;
    const run=visible && !document.hidden && seek===null && !reduced.matches && speed>0;
    // A tab resume or a delayed main-thread frame must not skip past the
    // hand-over. Clamp stalls, keep normal display refresh cadence.
    if(run && anchor!==null)elapsed+=Math.max(0,Math.min(42,now-anchor))*.001*speed;
    anchor=run?now:null;
    const w=canvas.width,h=canvas.height;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
    ctx.fillStyle="#000";ctx.fillRect(0,0,w,h);
    ctx.save();draw(ctx,seek??elapsed,w,h);ctx.restore();
    if(run)frameId=requestAnimationFrame(paint);
  }
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const ratio=Math.min(window.devicePixelRatio||1,2,2400/Math.max(w,h,1));
    const sw=Math.max(1,Math.round(w*ratio)),sh=Math.max(1,Math.round(h*ratio));
    if(canvas.width!==sw)canvas.width=sw;
    if(canvas.height!==sh)canvas.height=sh;
    paint(performance.now());
  }
  function sync(){anchor=null;paint(performance.now());}
  const ro=new ResizeObserver(resize);
  const io=new IntersectionObserver(([entry])=>{
    if(visible!==entry.isIntersecting){visible=entry.isIntersecting;sync();}
  });
  ro.observe(canvas);io.observe(canvas);
  document.addEventListener("visibilitychange",sync);
  if(reduced.addEventListener)reduced.addEventListener("change",sync);
  else reduced.addListener(sync);
  resize();
  return {
    update(nextStill,nextSpeed,nextSlide){
      const nextSeek=finite(nextStill),play=finite(nextSpeed)??1;
      if(nextSeek===seek && play===speed && paintSlide===nextSlide)return;
      if(nextSeek!==null)elapsed=nextSeek;
      if(paintSlide!==nextSlide){paintSlide=nextSlide;draw=setup(paintSlide);}
      seek=nextSeek;speed=play;sync();
    },
    dispose(){
      disposed=true;cancelAnimationFrame(frameId);ro.disconnect();io.disconnect();
      if(reduced.removeEventListener)reduced.removeEventListener("change",sync);
      else reduced.removeListener(sync);
      document.removeEventListener("visibilitychange",sync);
    }
  };
}

export default function OrbitSheet({still, speed=1, drawSlide, style, ...props} = {}) {
  const canvas=useRef(null),player=useRef(null),options=useRef(null);
  options.current=[still,speed,drawSlide];
  useEffect(()=>{
    const instance=mount(canvas.current,...options.current);
    player.current=instance;
    return ()=>{instance?.dispose();player.current=null;};
  },[]);
  useEffect(()=>{player.current?.update(still,speed,drawSlide);},[still,speed,drawSlide]);
  return createElement("canvas",{role:"img","aria-label":"Orbit Sheet", ...props, ref:canvas,
    style:{display:"block",width:"100%",aspectRatio:"3 / 4",background:"#000",...style}});
}
