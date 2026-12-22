import { store, subset, metrics, update, toggle } from '../store.js';
import { h, s, money, pct, bindTip, row, int } from '../ui.js';

const arc = (cx, cy, r0, r1, a0, a1) => {
  if (a1 - a0 >= Math.PI * 2) a1 = a0 + Math.PI * 2 - 1e-4;
  const p = (r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)], big = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0);
  return `M${x0} ${y0}A${r1} ${r1} 0 ${big} 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 ${big} 0 ${x3} ${y3}Z`;
};

export function render(root) {
  const { segs, f } = store, base = subset(['segs']);
  const stats = segs.map((_, i) => metrics(base.filter(c => c.seg === i)));
  const total = stats.reduce((a, b) => a + b.rev, 0) || 1, custs = segs.map((_, i) => base.filter(c => c.seg === i).length);
  const size = 190, c = size / 2, svg = s('svg', { width: size, height: size, viewBox: `0 0 ${size} ${size}`, style: 'margin:0 auto' });
  let a = 0;
  stats.forEach((st, i) => {
    const sweep = (st.rev / total) * Math.PI * 2;
    if (!sweep) return;
    const on = !f.segs.size || f.segs.has(i);
    const p = s('path', { d: arc(c, c, 58, 90, a, a + sweep), fill: segs[i].color, class: 'clickable', opacity: on ? 1 : 0.25,
      stroke: 'var(--card)', 'stroke-width': 2, onclick: () => update(ff => toggle(ff.segs, i)) });
    bindTip(p, () => `<b>${segs[i].name}</b>` + row('Revenue', money(st.rev)) + row('Share', pct(st.rev / total, 1)) + row('Customers', int(custs[i])));
    svg.append(p); a += sweep;
  });
  svg.append(s('text', { x: c, y: c - 2, 'text-anchor': 'middle', style: 'font-size:20px;font-weight:600;fill:var(--text)', text: money(total) }),
    s('text', { x: c, y: c + 16, 'text-anchor': 'middle', style: 'font-size:11px;fill:var(--muted)', text: 'total revenue' }));
  const order = [...segs.keys()].sort((x, y) => stats[y].rev - stats[x].rev);
  root.replaceChildren(svg, h('table', {}, [h('tbody', {}, order.map(i => h('tr', {
    class: 'row' + (f.segs.size && !f.segs.has(i) ? ' dimrow' : ''), onclick: () => update(ff => toggle(ff.segs, i)) }, [
    h('td', {}, [h('span', { class: 'pill' }, [h('i', { style: `background:${segs[i].color}` }), segs[i].name])]),
    h('td', { class: 'n', text: money(stats[i].rev) }), h('td', { class: 'n muted', text: pct(stats[i].rev / total, 1) }),
  ])))]));
}
