import { store, subset, update, toggle } from '../store.js';
import { h, s, money, int, bindTip, row } from '../ui.js';

export function render(root) {
  const { f } = store, base = subset(['rf']);
  const cell = {}; let max = 1;
  for (const c of base) { const k = `${c.rs}${c.fs}`; (cell[k] ||= { n: 0, m: 0 }); cell[k].n++; cell[k].m += c.m; max = Math.max(max, cell[k].n); }
  const W = Math.max(280, root.clientWidth - 28), left = 34, bottom = 38, cs = Math.min(76, (W - left) / 5), H = cs * 5 + bottom;
  const svg = s('svg', { width: left + cs * 5, height: H, viewBox: `0 0 ${left + cs * 5} ${H}`, style: 'margin:0 auto' });
  for (let fs = 5; fs >= 1; fs--) for (let rs = 1; rs <= 5; rs++) {
    const k = `${rs}${fs}`, d = cell[k] || { n: 0, m: 0 }, x = left + (rs - 1) * cs, y = (5 - fs) * cs, p = (d.n / max) * 100, on = !f.rf.size || f.rf.has(k);
    const g = s('g', { class: 'clickable', opacity: on ? 1 : 0.3, onclick: () => update(ff => toggle(ff.rf, k)) }, [
      s('rect', { x: x + 1.5, y: y + 1.5, width: cs - 3, height: cs - 3, rx: 3, style: `fill:color-mix(in srgb,var(--heat1) ${p.toFixed(0)}%,var(--heat0))`, stroke: f.rf.has(k) ? 'var(--accent)' : 'none', 'stroke-width': 2.5 }),
      s('text', { x: x + cs / 2, y: y + cs / 2 + 1, 'text-anchor': 'middle', style: `font-size:14px;font-weight:600;fill:${p > 45 ? '#fff' : 'var(--text)'}`, text: d.n ? int(d.n) : '' }),
      s('text', { x: x + cs / 2, y: y + cs / 2 + 15, 'text-anchor': 'middle', style: `font-size:10px;fill:${p > 45 ? '#e6f3ff' : 'var(--muted)'}`, text: d.n ? money(d.m / d.n) + ' avg' : '' }),
    ]);
    bindTip(g, () => `<b>Recency ${rs} · Frequency ${fs}</b>` + row('Customers', int(d.n)) + row('Lifetime spend', money(d.m)) + row('Avg per customer', d.n ? money(d.m / d.n) : '—'));
    svg.append(g);
  }
  const ax = s('g', { class: 'axis' });
  for (let r = 1; r <= 5; r++) ax.append(s('text', { x: left + (r - 0.5) * cs, y: cs * 5 + 14, 'text-anchor': 'middle', text: r }));
  for (let q = 5; q >= 1; q--) ax.append(s('text', { x: left - 8, y: (5 - q + 0.5) * cs + 4, 'text-anchor': 'end', text: q }));
  ax.append(s('text', { x: left + cs * 2.5, y: H - 6, 'text-anchor': 'middle', text: 'Recency score  (5 = bought most recently)  →' }),
    s('text', { transform: `translate(8 ${cs * 2.5}) rotate(-90)`, 'text-anchor': 'middle', text: 'Frequency score  →' }));
  svg.append(ax);
  root.replaceChildren(svg);
}
