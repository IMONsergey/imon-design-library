import {createElement, useEffect, useRef} from "react";

// Each frame is illuminated by the projection of two deforming particle
// membranes. Vertical scattering, ghost images and color separation all
// come from that same energy buffer. No texture, source video or plugins.
function setup(){
  const {sin,cos,PI,pow,abs,min,max,sqrt}=Math;
  const W=500,N=W*W;
  const out=document.createElement("canvas");
  out.width=out.height=W;
  const ink=out.getContext("2d",{alpha:false});
  const pixels=ink.createImageData(W,W);
  const data=pixels.data;
  const field=new Float32Array(N),beam=new Float32Array(N),glow=new Float32Array(N);
  let seed=63241;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const noise=new Float32Array(N);
  const fringe=new Float32Array(N),dispersion=new Float32Array(N),fade=new Float32Array(N);
  for(let y=0,i=0;y<W;y++)for(let x=0;x<W;x++,i++){
    noise[i]=rand();
    const wave=1.34*x+1.07*sin(y*.027+x*.082)+.35*sin(y*.064);
    fringe[i]=cos(wave); dispersion[i]=sin(wave);
    if(y===0||y===W-1){
      data[4*i]=2;data[4*i+1]=10;data[4*i+2]=16;data[4*i+3]=255;
    }
    fade[i]=min(1,(W-abs(x*2-W))*.02,(W-abs(y*2-W))*.02);
  }
  const count=190;
  const packets=Array.from({length:300},(_,i)=>{
    const a=2*PI*i/300,s=sin(a),c=cos(a),p=[];
    for(let j=0;j<count;j++){
      const side=j%2?1:-1;
      const k=rand(),d=rand()*2-1;
      const r=j%4<=1? .90+.10*sqrt(1-d*d):sqrt(1-d*d);
      const halo=j>112;
      const tail=j>130;
      p.push({side,rad:tail?1.48+1.65*k:r, depth:d,
        dx:(rand()-.5)*(tail?16:3),dy:(rand()-.5)*(tail?16:3),
        alpha:(.15+rand()*1.45)*(tail? .84:halo? .22:1)});
    }
    return {s,c,a,p};
  });
  function spark(x,y,v){
    if(!(x>=1&&y>=1&&x<W-2&&y<W-2))return;
    const a=x|0,b=y|0,i=a+W*b,u=x-a,f=y-b;
    field[i]+=v*(1-u)*(1-f);field[i+1]+=v*u*(1-f);
    field[i+W]+=v*(1-u)*f;field[i+W+1]+=v*u*f;
  }
  return(ctx,time)=>{
    field.fill(0);
    const t=(time%1.92)*2*PI/1.92;
    const s=sin(t),c=cos(t);
    const round=.5-.5*c;
    const twist=.5-.5*cos(t*2);
    const turn=sin(t+.12);
    const cx=250+6*s,cy=239-3*s;
    for(const ring of packets){
      const a=ring.a;
      const u=Math.sign(ring.c)*pow(abs(ring.c),.56+.43*round);
      const v=Math.sign(ring.s)*pow(abs(ring.s),.56+.43*round);
      const face=.58+.3*cos(3*a-t+.36)+.3*sin(2*a+t);
      const warp=1+.033*sin(3*a+2*t)+.028*cos(4*a-t);
      const ripple=sin(t*2-a*5);
      const light=sin(2*a-2*t-.91);
      const x0=53*u*warp, y0=77*v*warp+5*u;
      const seam=27*twist*max(0,-s)*u;
      const caustic=.5+.5*cos(3*a+t*2);
      const shellX=(36-23*twist)*u+23*c*v+7*ripple+19*sin(t+.62);
      const shellY=66*v-17*s*u+19*s+9*cos(a*3-t);
      const cloud=max(0,.61*cos(t*3+a*4)+face-.52);
      const spread=sin(4*a+2*t);
      for(const q of ring.p){
        const sign=q.side;
        const depth=q.depth,z=q.rad;
        const d=round*sign;
        const w=.52-.38*sign*turn;
        const hx=24*d+z*(x0+d*(6*v+3*ripple)+5*s*light+sign*(.65*seam+5*spread))+depth*(6*s+3*u)+q.dx;
        const hy=4*d+z*(y0+6*d*light-sign*(.48*seam+6*s*spread+2.5*ripple))+depth*(4*c+5*v)+q.dy;
        const inner=q.rad<1.12;
        const x=cx+hx,y=cy+hy;
        if(inner){
          if(z>.86 && q.side===1){
            spark(cx+shellX*z+4*depth*light+q.dx,cy+shellY*z+10*depth*ripple+q.dy,q.alpha*(.26+.52*twist)*caustic);
          }
          const bright=.87*(w+.15)*(.30+.50*face)*(1+.63*sign*light);
          spark(x,y,q.alpha*bright);
        }else{
          spark(x-6+depth*11+25*sign*s+29*spread,y+5*depth-28*light,q.alpha*cloud*.92);
        }
      }
    }
    // Two-sided light scattering in the columns of the optical grating.
    for(let x=0;x<W;x++){
      let b=0,g=0;
      for(let i=x;i<N;i+=W){
        b=.955*b+.045*field[i];g=.79*g+.21*field[i];
        beam[i]=b;glow[i]=g;
      }
      b=g=0;
      for(let i=x+N-W;i>=0;i-=W){
        b=.955*b+.045*field[i];g=.79*g+.21*field[i];
        beam[i]=(beam[i]+b)*.5;glow[i]=(glow[i]+g)*.5;
      }
    }
    // Shift reflected bands, then disperse highlights into color channels.
    for(let i=W;i<N-W;i++){
      const dust=noise[i];
      const distant=i>92*W&&i<N-92*W?(glow[i+45*W]+glow[i-45*W])*.124+(glow[i+91*W]+glow[i-91*W])*.044:0;
      const m=fringe[i]*.88+.12*dispersion[i]*s;
      const body=(field[i]*.60+glow[i]*.54);
      const tail=(beam[i]+distant)*(.47+.45*m);
      const radiance=(body*(1+.27*m)+tail)*(.57+.86*dust);
      const halo=glow[i-3]+glow[i+3]+glow[i-7]+glow[i+7];
      const a=radiance*fade[i],k=4*i;
      const chroma=(beam[i+1]-beam[i-1])*.5+dispersion[i]*(body+beam[i]*.3);
      const mask=fade[i];
      data[k]=2+mask*(max(0,a*70-6+chroma*29+halo*2.7)+dust*7-3.5);
      data[k+1]=10+mask*(a*82+halo*3.8+dust*10-5);
      data[k+2]=16+mask*(a*108+halo*6.3-chroma*38+dust*13-6.5);
      data[k+3]=255;
    }
    ink.putImageData(pixels,0,0);
    ctx.drawImage(out,-250,-250);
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
    ctx.fillStyle="#020a10";
    ctx.fillRect(0,0,w,h);
    ctx.setTransform(scale,0,0,scale,w/2,h/2);
    paint(ctx, still ?? (motion.matches?0.62:clock));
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

export default function SignalEcho({still, style, ...props}) {
  const canvas=useRef(null);
  useEffect(()=>mount(canvas.current,still),[still]);
  return createElement("canvas",{role:"img","aria-label":"Световое эхо",...props,ref:canvas,
    style:{display:"block",width:"100%",aspectRatio:"1 / 1",background:"#020a10",...style}});
}
