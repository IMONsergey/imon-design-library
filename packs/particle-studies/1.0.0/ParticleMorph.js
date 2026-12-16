import { createElement, useEffect, useRef } from "react";

// A shared UV grid turns four independent analytic surfaces into one
// continuous cloud. Coordinates and temporal phase are in model space.
function setup(){
  const {min,max,abs,cos,sin,exp,sqrt,pow,PI}=Math;
  const clamp=x=>max(0,min(1,x));
  const ease=x=>(x=clamp(x),x*x*x*(x*(x*6-15)+10));
  const splat=(x,c,width)=>exp(-((x-c)**2)/(width*width));
  const mix=(a,b,t)=>a+(b-a)*t;
  const cols=114,rows=83,N=cols*rows;
  const shapes=Array.from({length:4},()=>new Float32Array(N*6));
  const seeds=new Float32Array(N);
  // A deliberately non-portrait, stylised facial silhouette, from crown
  // through brow, bridge, philtrum, chin and the base of the neck.
  const contour=[
    [2,-236,8],[-46,-231,70],[-97,-208,129],[-135,-167,155],
    [-144,-113,164],[-147,-87,165],[-141,-70,165],[-137,-61,164],
    [-144,-45,162],[-154,-30,161],[-164,-13,158],[-170,-3,156],
    [-168,5,153],[-155,12,150],[-149,17,147],[-151,23,143],
    [-158,30,140],[-156,33,136],[-151,37,133],[-154,42,131],
    [-151,48,127],[-143,55,124],[-145,68,120],[-144,80,117],
    [-137,90,114],[-123,95,111],[-99,92,109],[-61,86,107],
    [-36,92,108],[-18,112,110],[7,156,136],[4,197,169],
    [-76,224,193],[-116,238,218]
  ];
  function interpolate(v,j){
    const t=v*(contour.length-1),k=Math.floor(t),u=t-k;
    const c=p=>contour[max(0,min(contour.length-1,p))][j];
    const a=c(k-1),b=c(k),d=c(k+1),f=c(k+2);
    return b+0.5*u*(d-a+u*(2*a-5*b+4*d-f+u*(3*(b-d)+f-a)));
  }
  // Evenly distribute the profile samples in model space. A small
  // arclength correction prevents chin and lip highlights from blowing out.
  const arc=[0];
  for(let j=1;j<contour.length;j++){
    const [x0,y0]=contour[j-1], [x1,y1]=contour[j];
    arc.push(arc[j-1]+Math.hypot((x1-x0)*.6,y1-y0));
  }
  function sample(q){
    const length=q*arc[arc.length-1];
    let j=1;
    while(j<arc.length-1 && arc[j]<length)j++;
    return (j-1+(length-arc[j-1])/(arc[j]-arc[j-1]))/(arc.length-1);
  }
  for(let row=0;row<rows;row++){
    const v=row/(rows-1),b=v*2-1;
    const f=sample(v),front=interpolate(f,0),fy=interpolate(f,1),back=interpolate(f,2);
    for(let col=0;col<cols;col++){
      const i=row*cols+col,k=i*6,u=(col+0.5*(row%2))/cols,a=u*2-1;
      const hash=sin(i*12.9898+3.1)*834.241;
      seeds[i]=hash-Math.floor(hash);
      const envelope=ease((1-abs(a))*4)*ease((1-abs(b))*5);
      const gx=a*(264+62*b);
      const ridge=0.11+0.19*sin(a*4.9)+0.085*sin(a*8.6);
      const crest=splat(b,ridge,.53);
      const m=(102+185*splat(a,.06,.36)+8*cos(26*a+0.9*sin(b*5))+4*sin(48*a));
      const gy=112+128*b-m*crest+7*sin(6*a+b*2);
      const glint=splat(b,ridge-.035,.095)*(.36+.51*clamp(a+.45));
      const shine=splat(a,.24+0.16*b,.115)*crest*.60;
      shapes[0].set([gx,gy,b*115,0.93+v*1.72, (.16+.28*v+glint+shine)*envelope*(row%2===0?1:1-.85*ease((v-.46)*4)),15],k);
      const theta=u*PI,skull=(1-cos(theta))*0.5;
      const nose=splat(fy,-8,28)*splat(u,0,.225);
      const eye=splat(fy,-60,12)*splat(u,.245,.069);
      const cheek=splat(fy,-9,45)*splat(u,.34,.15);
      const fx=mix(front,back,skull)+25*eye-19*cheek+14*skull*sin(fy*.019);
      const fz=sin(theta)*(back-front)*.55*(1+0.1*cheek-0.18*eye);
      const faceFade=ease(v*11)*ease((1-v)*9)*ease((1-u)*2.9)*ease((.89-v)*4+u*2.25);
      const flare=splat(u,.047,.059)*.56+splat(u,.73,.11)*.12+splat(fy,91,18)*.2+splat(fy,-80,10)*.08;
      const tilt=splat(v,.72,.41)*sin(theta);
      const fx2=fx*1.02+2+tilt*34+max(0,fy-94)*.16;
      const fy2=fy*1.12+4*sin(theta*2)*cos(fy*.016)-tilt*47+26*sin(1.2*theta+v*7)*sin(theta);
      const select=(col%2===0?1:1-.94*ease(u*6-0.7))*(row%2===0?1:1-.73*ease(u*4-.3));
      const gleam=.25+.14*nose+.17*cheek+.29*eye+flare;
      shapes[1].set([fx2,fy2+(seeds[i]-.5)*5.8*exp(-u*7),fz,3.15-.21*sin(theta),gleam*faceFade*select,2],k);
      // A low-discrepancy shell avoids two over-bright poles.
      const sy=1-(2*i+1)/N,sz=sqrt(1-sy*sy),longitude=2.39996323*i;
      const sx=sz*cos(longitude),z=sz*sin(longitude);
      shapes[2].set([sx*230,sy*230,z*230,1.40,1,0],k);
      const twist=sin(a*3.1+0.25),ribbon=sin(PI*b*.59);
      const wx=a*270-35*b*sin(a*4);
      const wy=-105*twist-9+94*ribbon*cos(2.48*a-.54)+35*sin(b*2.7+a*2);
      const wz=96*b*sin(a*3.3-.1);
      const axis=0.4+0.5*sin(6*a+2*b);
      shapes[3].set([wx,wy,wz,1.7+1.8*axis,(.19+.54*axis+0.24*splat(b,.48,.28))*envelope*(col%2===0?1:.08)*(row%2===0?1:.13),22],k);
    }
  }
  // Rasterise the point light into a small energy buffer. This avoids
  // thousands of canvas draw calls or a dependency on GPU/WebGL support.
  const surface=document.createElement("canvas");
  surface.width=surface.height=720;
  const c=surface.getContext("2d",{alpha:false});
  const raster=c.createImageData(720,720);
  const energy=new Float32Array(720*720);
  const levels=Array.from({length:1300},(_,i)=>Math.round(255*(1-exp(-i/145))));
  const bloom=[100,34,11].map(n=>{
    const layer=document.createElement("canvas");layer.width=layer.height=n;
    const context=layer.getContext("2d",{alpha:false});
    context.imageSmoothingQuality="high";
    return context;
  });
  return (ctx,time,w,h)=>{
    const segment=(time%14)/3.5,index=Math.floor(segment),phase=segment-index;
    const second=(index+1)%4,s=shapes[index],e=shapes[second];
    const progress=ease((phase-.50)/.49);
    const turn=(time%14)*PI/7,wind=sin(2*turn),cosa=cos(turn),sina=sin(turn);
    const useSphere=index===2||second===2;
    energy.fill(0);
    for(let i=0,k=0;i<N;i++,k+=6){
      const seed=seeds[i],p=progress===0||progress===1?progress:ease(progress*1.26-.26*seed);
      let x=mix(s[k],e[k],p), y=mix(s[k+1],e[k+1],p),z=mix(s[k+2],e[k+2],p);
      let a=mix(s[k+4],e[k+4],p),r=mix(s[k+3],e[k+3],p);
      const swirl=4*p*(1-p),sphere=useSphere?(index===2?1-p:p):0;
      const displacement=mix(s[k+5],e[k+5],p);
      const wiggle=sin(.018*x+.015*z+4*turn);
      y+=wiggle*displacement+swirl*(seed-.5)*122;
      x+=swirl*cos(i*13.384)*61+z*(.10*wind*(1-sphere)+.12*swirl);
      if(sphere>0){
        const px=mix(x,x*cosa-z*sina,sphere),pz=mix(z,z*cosa+x*sina,sphere);
        x=px;z=pz;
        const edge=pow(1-clamp(abs(pz)/230),3.7);
        a=mix(a,.12+.57*edge+.09*clamp(pz/230)+.28*splat(y,-194,52)*edge,sphere);
        r=mix(r,1.12+.56*edge,sphere);
      }
      a*=1-.50*swirl;
      if(a<.009)continue;
      x=x*1.18+360;y=y*1.18+360;
      const radius=r*1.14,falloff=1/(radius*radius);
      const lim=Math.ceil(radius),ix=Math.floor(x),iy=Math.floor(y);
      if(ix<lim||ix>=720-lim||iy<lim||iy>=720-lim)continue;
      for(let oy=iy-lim;oy<=iy+lim;oy++){
        const dy=oy-y,strip=1-dy*dy*falloff;
        if(strip<=0)continue;
        for(let ox=ix-lim;ox<=ix+lim;ox++){
          const dx=ox-x,kernel=strip-dx*dx*falloff;
          if(kernel>0)energy[oy*720+ox]+=a*kernel;
        }
      }
    }
    const pixels=raster.data;
    for(let j=0,k=0;j<energy.length;j++,k+=4){
      const b=levels[min(1299,(energy[j]*318)|0)];
      pixels[k]=b*.97; pixels[k+1]=b*.985;pixels[k+2]=b;pixels[k+3]=255;
    }
    c.putImageData(raster,0,0);
    const size=min(w,h);ctx.translate((w-size)/2,(h-size)/2);
    ctx.drawImage(surface,0,0,size,size);
    ctx.globalCompositeOperation="lighter";
    for(let l=0;l<bloom.length;l++){
      const layer=bloom[l],n=layer.canvas.width;
      layer.drawImage(surface,0,0,n,n);
      ctx.globalAlpha=[.56,.36,.15][l];
      ctx.drawImage(layer.canvas,0,0,size,size);
    }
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

export default function ParticleMorph({still, speed=1, style, ...props} = {}) {
  const canvas=useRef(null);
  useEffect(()=>mount(canvas.current,still,speed),[still,speed]);
  return createElement("canvas",{role:"img","aria-label":"Particle Morph", ...props, ref:canvas,
    style:{display:"block",width:"100%",aspectRatio:"1 / 1",background:"#000",...style}});
}
