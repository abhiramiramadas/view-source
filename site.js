// View Source: dithered particle landscapes, drawn fresh on every visit.
// An ordered (Bayer) dither turns a soft brightness field into on/off dots,
// the same trick old printers and Game Boy screens used.
(() => {
  const BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v => (v + .5) / 16);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function hash(n){ n = Math.sin(n * 127.1) * 43758.5453; return n - Math.floor(n); }
  function noise(x, y){ const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const a = hash(xi + yi * 57), b = hash(xi + 1 + yi * 57), c = hash(xi + (yi + 1) * 57), d = hash(xi + 1 + (yi + 1) * 57);
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function field(canvas, opts){
    const ctx = canvas.getContext('2d'); const seed = opts.seed || 1; const cell = opts.cell || 3;
    let W = 0, H = 0, mouse = { x: -1e4, y: -1e4 }, t = 0, raf = 0, visible = true;
    const size = () => { const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      W = Math.max(1, Math.floor(r.width)); H = Math.max(1, Math.floor(r.height));
      canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const draw = () => {
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#ececec';
      const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
      for (let j = 0; j < rows; j++) { const y = j * cell, ny = y / H;
        for (let i = 0; i < cols; i++) { const x = i * cell, nx = x / W;
          let v = 0;
          // flowing ridgelines, like hills made of light
          for (let k = 0; k < opts.ridges; k++) {
            const base = opts.horizon + k * opts.spread;
            const h = base + (opts.amp || .07) * Math.sin(nx * (2.2 + k * 1.3) + t * .22 + seed * k) + .06 * (noise(nx * 3 + k * 9 + seed, t * .07 + k) - .5);
            const d = (ny - h) / (opts.width * (1 + k * .35)); v += Math.exp(-d * d) * (opts.glow / (1 + k * .5));
          }
          // a soft orb
          if (opts.orb) { const dx = (nx - opts.orb[0]) * W / H, dy = ny - opts.orb[1]; v += .85 * Math.exp(-(dx * dx + dy * dy) / opts.orb[2]); }
          v *= .35 + .95 * noise(nx * 22 + seed, ny * 22 - t * .05);
          // the cursor lights up the dust near it
          const mx = x - mouse.x, my = y - mouse.y; v += .7 * Math.exp(-(mx * mx + my * my) / 5000);
          // a few stars
          if (hash(i * 31.7 + j * 91.3 + seed) > .9965) v = Math.max(v, .9);
          if (v > BAYER[(i & 3) + ((j & 3) << 2)]) ctx.fillRect(x, y, cell - 1, cell - 1);
        } }
    };
    const loop = () => { t += .016; if (visible) draw(); raf = reduce ? 0 : requestAnimationFrame(loop); };
    size(); draw(); if (!reduce) raf = requestAnimationFrame(loop);
    addEventListener('resize', () => { size(); draw(); });
    canvas.parentElement.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; if (reduce) draw(); });
    canvas.parentElement.addEventListener('pointerleave', () => { mouse = { x: -1e4, y: -1e4 }; if (reduce) draw(); });
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(canvas);
  }
  document.querySelectorAll('canvas[data-field]').forEach(c => {
    const kind = c.dataset.field, seed = Number(c.dataset.seed || 1);
    if (kind === 'hero') field(c, { seed, cell: 3, ridges: 5, horizon: .26, spread: .085, width: .022, glow: .85, amp: .09, orb: [.74, .17, .004] });
    else field(c, { seed, cell: 3, ridges: 3, horizon: .34, spread: .2, width: .05, glow: .75, amp: .12, orb: null });
  });

  // wires from the hub to each note window
  const web = document.querySelector('.web'); if (!web) return;
  const svg = web.querySelector('svg.wires');
  const wire = () => { const r = web.getBoundingClientRect(), cx = r.width / 2, cy = r.height / 2; let d = '';
    svg.innerHTML = '';
    web.querySelectorAll('.win').forEach(w => { const b = w.getBoundingClientRect(), x = b.left - r.left + b.width / 2, y = b.top - r.top + b.height / 2;
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const mx = (cx + x) / 2 + (y - cy) * .18, my = (cy + y) / 2 - (x - cx) * .18;
      p.setAttribute('d', `M${cx} ${cy} Q${mx} ${my} ${x} ${y}`); svg.appendChild(p);
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y - b.height / 2); c.setAttribute('r', 2); svg.appendChild(c);
      w.querySelector('.xy').textContent = `x: ${Math.round(x * 2.4)} y: ${Math.round(y * 2.4)}`; });
  };
  wire(); addEventListener('resize', wire);
})();
