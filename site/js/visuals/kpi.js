import { store, subset, metrics, monthly, priorRange } from '../store.js';
import { h, s, money, inr, int, pct } from '../ui.js';

function spark(vals, from, to, color) {
  const w = 96, hgt = 38, max = Math.max(...vals, 1), step = w / (vals.length - 1);
  const pt = i => [i * step, hgt - 3 - (vals[i] / max) * (hgt - 8)];
  const path = (a, b) => { let d = ''; for (let i = a; i <= b; i++) { const [x, y] = pt(i); d += (i === a ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1); } return d; };
  const [lx, ly] = pt(to);
  return s('svg', { width: w, height: hgt, viewBox: `0 0 ${w} ${hgt}` }, [
    s('path', { d: path(0, vals.length - 1), fill: 'none', stroke: 'var(--faint)', 'stroke-width': 1.2, opacity: .5 }),
    s('path', { d: path(from, to), fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linejoin': 'round' }),
    s('circle', { cx: lx, cy: ly, r: 2.6, fill: color }),
  ]);
}

export function render(root) {
  const list = subset(), { from, to } = store.f;
  const cur = metrics(list), pr = priorRange(), prev = pr ? metrics(list, ...pr) : null;
  const m = monthly(list);
  const perMonth = m.rev.map((r, i) => (m.act[i] ? r / m.act[i] : 0));
  const aovSeries = m.rev.map((r, i) => (m.ord[i] ? r / m.ord[i] : 0));
  const defs = [
    { l: 'Revenue', tip: 'Total sales in the selected period', v: money(cur.rev), c: cur.rev, p: prev?.rev, ser: m.rev, col: '#F2611D' },
    { l: 'Orders', tip: 'Distinct orders placed', v: int(cur.ord), c: cur.ord, p: prev?.ord, ser: m.ord, col: '#5E8C4F' },
    { l: 'Active customers', tip: 'Customers who ordered at least once in the period', v: int(cur.active), c: cur.active, p: prev?.active, ser: m.act, col: '#4B4FA8' },
    { l: 'Avg order value', tip: 'Revenue divided by orders', v: inr(cur.aov), c: cur.aov, p: prev?.aov, ser: aovSeries, col: '#E8A317' },
    { l: 'Revenue / customer', tip: 'Revenue divided by active customers', v: money(cur.rpc), c: cur.rpc, p: prev?.rpc, ser: perMonth, col: '#D6336C' },
    { l: 'Repeat rate', tip: 'Share of active customers with 2 or more orders in the period', v: pct(cur.repeat), c: cur.repeat, p: prev?.repeat, bar: cur.repeat, pts: true },
  ];
  root.replaceChildren(...defs.map(d => {
    let delta = h('span', { class: 'd flat', text: '—' });
    if (d.p != null && d.p > 0) {
      const ch = d.pts ? (d.c - d.p) * 100 : (d.c / d.p - 1) * 100;
      const cls = Math.abs(ch) < 0.05 ? 'flat' : ch > 0 ? 'up' : 'down';
      const txt = `${ch > 0 ? '▲' : ch < 0 ? '▼' : ''} ${Math.abs(ch).toFixed(1)}${d.pts ? ' pts' : '%'}`;
      delta = h('span', { class: 'd ' + cls }, [txt, h('small', { text: 'vs prior period' })]);
    } else delta = h('span', { class: 'd flat' }, [h('small', { text: pr ? 'no prior data' : 'no prior period' })]);
    return h('article', { class: 'card kpi', title: d.tip }, [
      h('div', { class: 'l', text: d.l }), h('div', { class: 'v', text: d.v }), delta,
      d.ser ? spark(d.ser, from, to, d.col) : h('div', { class: 'bar' }, [h('i', { style: `width:${(d.bar * 100).toFixed(0)}%` })]),
    ]);
  }));
}
