// Поле точек, которое выгибается под мышкой, как будто под ним катится шар. Щелчок пускает волну.
// Без мыши по полю изредка проходит лёгкая волна. Рисуем, только когда блок виден.
const mix = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
export function dots(box, { base = [38, 48, 77], hot = [122, 167, 255], step = 24, radius = 210, push = 26, grow = 4.2 } = {}) {
  const c = document.createElement('canvas'); c.className = 'dots'; c.setAttribute('aria-hidden', 'true'); box.prepend(c); box.classList.add('has-dots');
  const x = c.getContext('2d'); let w = 0, h = 0, seen = false, raf = 0, waves = [], idle = performance.now() + 1200;
  const p = { x: 0, y: 0, tx: 0, ty: 0, s: 0, ts: 0 };
  const fit = () => { const k = Math.min(2, devicePixelRatio || 1); w = box.clientWidth; h = box.clientHeight; c.width = w * k; c.height = h * k; x.setTransform(k, 0, 0, k, 0, 0); kick(); };
  function frame(t) {
    raf = 0; if (!seen || document.hidden) return;
    p.x += (p.tx - p.x) * .16; p.y += (p.ty - p.y) * .16; p.s += (p.ts - p.s) * .09;
    if (!p.ts && t > idle) { waves.push({ x: w * (.15 + Math.random() * .7), y: h * (.2 + Math.random() * .6), t, soft: 1 }); idle = t + 5200; }
    waves = waves.filter(v => t - v.t < 2600);
    x.clearRect(0, 0, w, h); x.fillStyle = `rgb(${base})`; x.beginPath();
    const lit = [];
    for (let gy = step / 2; gy < h + step; gy += step) for (let gx = step / 2; gx < w + step; gx += step) {
      let dx = 0, dy = 0, f = 0;
      if (p.s > .01) {
        const ax = gx - p.x, ay = gy - p.y, d = Math.hypot(ax, ay);
        if (d < radius) { const k = (1 - d / radius) ** 2 * (1 + 2 * d / radius); f = k * p.s; const m = d ? Math.sin(Math.PI * d / radius) * push * p.s / d : 0; dx = ax * m; dy = ay * m; }
      }
      for (const v of waves) {
        const ax = gx - v.x, ay = gy - v.y, d = Math.hypot(ax, ay), age = (t - v.t) / 2600, off = Math.abs(d - age * (v.soft ? 620 : 820));
        if (off < 70) { const k = (1 - off / 70) ** 2 * (1 - age) * (v.soft ? .38 : .9); f = Math.max(f, k); if (d) { dx += ax / d * k * 12; dy += ay / d * k * 12; } }
      }
      if (f > .015) lit.push(gx + dx, gy + dy, f); else { x.moveTo(gx + 1.1, gy); x.arc(gx, gy, 1.1, 0, 6.2832); }
    }
    x.fill();
    for (let i = 0; i < lit.length; i += 3) { const f = lit[i + 2]; x.fillStyle = `rgb(${mix(base, hot, Math.min(1, f * 1.25))})`; x.beginPath(); x.arc(lit[i], lit[i + 1], 1.1 + f * grow, 0, 6.2832); x.fill(); }
    kick();
  }
  const kick = () => { if (!raf && seen) raf = requestAnimationFrame(frame); };
  const at = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  box.addEventListener('pointermove', e => { [p.tx, p.ty] = at(e); if (p.s < .05) { p.x = p.tx; p.y = p.ty; } p.ts = 1; kick(); });
  box.addEventListener('pointerleave', () => { p.ts = 0; idle = performance.now() + 2500; });
  box.addEventListener('pointerdown', e => { const [a, b] = at(e); waves.push({ x: a, y: b, t: performance.now() }); if (waves.length > 5) waves.shift(); kick(); });
  new IntersectionObserver(L => { seen = L[L.length - 1].isIntersecting; kick(); }).observe(box);
  document.addEventListener('visibilitychange', kick);
  new ResizeObserver(fit).observe(box); fit();
}
