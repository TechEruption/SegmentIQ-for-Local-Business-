// chunky segmented arc gauge on phone 3
(() => {
  const svg = document.getElementById('arc'); if (!svg) return; const n = 11, on = 7, cx = 80, cy = 92, r = 66;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i / (n - 1)) * Math.PI, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a), deg = (a * 180) / Math.PI + 90;
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', -9); rect.setAttribute('y', -12); rect.setAttribute('width', 18); rect.setAttribute('height', 24); rect.setAttribute('rx', 6);
    rect.setAttribute('fill', i < on ? '#ff9a5a' : '#e4ddd4'); rect.setAttribute('transform', `translate(${x} ${y}) rotate(${deg})`);
    svg.append(rect);
  }
})();

// 3D hero: mouse parallax, with a gentle auto-sway when idle
(() => {
  const hero = document.getElementById('hero'), scene = document.getElementById('scene');
  if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let tx = -16, ty = 6, cx = -16, cy = 6, lastMove = 0;
  hero.addEventListener('mousemove', e => {
    const r = hero.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
    tx = -12 + nx * 34; ty = 6 - ny * 22; lastMove = performance.now();
  });
  hero.addEventListener('mouseleave', () => { lastMove = 0; });
  (function loop(t) {
    if (t - lastMove > 1800) { tx = -14 + Math.sin(t / 2600) * 12; ty = 6 + Math.cos(t / 3100) * 4; }
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
    scene.style.setProperty('--ry', cx.toFixed(2) + 'deg'); scene.style.setProperty('--rx', cy.toFixed(2) + 'deg');
    requestAnimationFrame(loop);
  })(0);
})();

// card tilt on hover
document.querySelectorAll('.tilt').forEach(el => {
  el.addEventListener('mousemove', e => {
    const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateX(${(-py * 9).toFixed(2)}deg) rotateY(${(px * 11).toFixed(2)}deg) translateY(-4px)`;
  });
  el.addEventListener('mouseleave', () => { el.style.transform = ''; });
});

// scroll reveal + count-up
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; e.target.classList.add('in'); io.unobserve(e.target);
  e.target.querySelectorAll('[data-count]').forEach(c => {
    const end = +c.dataset.count, t0 = performance.now();
    (function step(t) { const p = Math.min(1, (t - t0) / 1400); c.textContent = Math.round(end * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(step); })(t0);
  });
}), { threshold: 0.2 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// pricing toggle
document.querySelectorAll('#billing button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('#billing button').forEach(x => x.classList.toggle('on', x === b));
  const k = b.dataset.m;
  document.querySelectorAll('.price b[data-m]').forEach(p => { p.textContent = '₹' + p.dataset[k]; });
  document.querySelectorAll('.bill').forEach(p => { p.textContent = p.dataset[k]; });
}));

// scale the live dashboard iframe to fit its laptop screen
(() => {
  const box = document.getElementById('lscreen'), fr = document.getElementById('liveframe'); if (!box) return;
  const fit = () => { const s = box.clientWidth / 1440; fr.style.transform = `scale(${s})`; box.style.height = (900 * s) + 'px'; };
  new ResizeObserver(fit).observe(box); fit();
})();
