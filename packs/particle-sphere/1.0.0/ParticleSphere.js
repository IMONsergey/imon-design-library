'use client';
import { createElement, useEffect, useRef } from 'react';
// Orthographic stage units are pixels at the design size of 600 × 600.
// Each point has its own longitude, latitude, shell depth and loop seam.
export const PERIOD = 1500;
export function seedCloud(count = 12600) {
  let seed = 126967;
  const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  const cloud = [];
  for (let i=0; i<count; i++) {
    const sign = rand() < .507 ? 1 : -1;
    const t = 1 - Math.pow(rand(), sign > 0 ? .583 : .486);
    const theta = t * (Math.PI/2 + sign * .061) + (sign > 0 ? .03 * Math.sin(Math.PI * t) : -.045 * Math.sin(Math.PI * t) + .03 * Math.sin(2 * Math.PI * t) + .061 * t**4);
    const radius = 142 + rand() * 14;
    cloud.push({
      height: sign * radius * Math.cos(theta), ring: radius * Math.sin(theta),
      angle: rand() * 2 * Math.PI, phase: rand(), size: .22 + rand() * .758,
      energy: .486 + .514 * rand(), velocity: .215 + rand() * .065
    });
  }
  return cloud;
}

// Draw the small circular sprites directly into an opaque grayscale buffer.
// The edge integrates over a pixel instead of snapping particles to a grid.
export function paint(pixels, side, cloud, elapsed, yaw = 0, tilt = 0) {
  pixels.fill(0xff000000);
  const scale = side / 360, mid = side / 2;
  const st = Math.sin(tilt), ct = Math.cos(tilt);
  const phase = (elapsed % PERIOD) / PERIOD;
  for (let i=0; i<cloud.length; i++) {
    const p = cloud[i];
    let u = phase + p.phase;
    if (u >= 1) u -= 1;
    const angle = p.angle + yaw + p.velocity * (u - .5);
    const depth = p.ring * Math.cos(angle);
    const z = ct * depth + st * p.height;
    const zoom = 1 / (1 - z / 475);
    const x = mid - scale + scale * zoom * p.ring * Math.sin(angle);
    const y = mid + scale * zoom * (ct * p.height - st * depth);
    const radius = scale * zoom * p.size;
    const intensity = Math.min(1, u * 14, (1-u) * 14) * p.energy;
    const reach = radius + .5;
    const x0 = Math.ceil(x - reach), x1 = Math.floor(x + reach);
    const y0 = Math.ceil(y - reach), y1 = Math.floor(y + reach);
    for(let j=y0; j<=y1; j++) {
      const row = j*side, dy = (y-j)*(y-j);
      for(let k=x0; k<=x1; k++) {
        const a = reach - Math.sqrt((k-x)*(k-x) + dy);
        if(a<=0) continue;
        const old = pixels[row+k] & 255;
        const value = old + Math.round((255-old) * Math.min(a,1) * intensity);
        pixels[row+k] = 0xff000000 | value*0x010101;
      }
    }
  }
}

export default function ParticleSphere({ className, style }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const cloud = seedCloud();
    let side, image, pixels, raf = 0, last = null, time = 0, visible = true;
    let yaw = 0, tilt = 0, drag = null;

    function draw() {
      if (!side) return;
      paint(pixels, side, cloud, time, yaw, tilt);
      ctx.putImageData(image, 0, 0);
    }
    function tick(now) {
      raf = 0;
      const dt = last === null ? 0 : now - last;
      if (dt >= 15 || last === null) {
        time += dt;
        last = now;
        if (!drag) {
          const decay = Math.exp(-dt/280);
          yaw *= decay;
          tilt *= decay;
        }
        draw();
      }
      schedule();
    }
    function schedule() {
      if (!motion.matches && visible && side && !document.hidden && !raf)
        raf = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(raf);
      raf = 0;
      last = null;
      if (motion.matches) {
        drag = null; yaw = tilt = time = 0;
        draw();
      }
      schedule();
    }
    function resize() {
      const size = Math.min(canvas.clientWidth, canvas.clientHeight);
      const n = Math.min(1080, Math.max(360, Math.round(size * devicePixelRatio)));
      if (n !== side) {
        side = canvas.width = canvas.height = n;
        image = ctx.createImageData(n,n);
        pixels = new Uint32Array(image.data.buffer);
        draw();
      }
      schedule();
    }
    function down(e) {
      if (motion.matches || e.button !== 0 || drag) return;
      drag = { id:e.pointerId, x:e.clientX, y:e.clientY, yaw, tilt };
      canvas.setPointerCapture(e.pointerId);
    }
    function move(e) {
      if (drag?.id !== e.pointerId) return;
      const d = Math.max(canvas.clientWidth, 1);
      yaw = drag.yaw + (e.clientX - drag.x) * Math.PI / d;
      tilt = Math.max(-.55,Math.min(.55,drag.tilt - (e.clientY-drag.y) * 2/d));
    }
    function release(e) { if (drag?.id === e.pointerId) drag = null; }
    const events = { pointerdown: down, pointermove: move, pointerup: release,
      lostpointercapture: release, pointercancel: release };
    for (const [type, fn] of Object.entries(events)) canvas.addEventListener(type, fn);
    document.addEventListener('visibilitychange',sync);
    motion.addEventListener('change',sync);
    window.addEventListener('resize',resize);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    io.observe(canvas);
    resize();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect();
      window.removeEventListener('resize',resize);
      document.removeEventListener('visibilitychange',sync);
      motion.removeEventListener('change',sync);
      for (const [type, fn] of Object.entries(events)) canvas.removeEventListener(type, fn);
    };
  }, []);
  return createElement('div', {
    className, style: { background:'#000', width:'100%', height:'100%', display:'grid',
      placeItems:'center', containerType:'size', overflow:'hidden', ...style }
  }, createElement('canvas', { ref, role:'img', 'aria-label':'Сфера из белых частиц',
    style: { width:'60cqmin', height:'60cqmin', touchAction:'pan-y', display:'block' }
  }));
}
