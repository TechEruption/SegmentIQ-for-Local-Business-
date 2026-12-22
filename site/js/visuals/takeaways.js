import { store, subset, metrics, priorRange, cohortMatrix, avgRetention, mlabel } from '../store.js';
import { money, pct } from '../ui.js';

// One-line headline for each report section (the "so what").
export function render() {
  const set = (id, t) => { const e = document.getElementById(id); if (e) { e.textContent = t || ''; } };
  const { f, segs } = store, list = subset();
  if (!list.length) { ['overview', 'segments', 'retention'].forEach(k => set('take-' + k, 'No customers match the current filters.')); return; }
  const cur = metrics(list), pr = priorRange(), prev = pr ? metrics(list, ...pr) : null;
  const trend = prev && prev.rev > 0 ? `, ${cur.rev >= prev.rev ? 'up' : 'down'} ${Math.abs((cur.rev / prev.rev - 1) * 100).toFixed(0)}% on the previous ${f.to - f.from + 1} months` : '';
  set('take-overview', `${money(cur.rev)} revenue from ${cur.active.toLocaleString('en-IN')} active customers between ${mlabel(f.from)} and ${mlabel(f.to)}${trend}.`);

  const base = subset(['segs']), st = segs.map((_, i) => { const l = base.filter(c => c.seg === i); return { i, n: l.length, rev: metrics(l).rev }; });
  const tr = st.reduce((a, b) => a + b.rev, 0), top = [...st].sort((a, b) => b.rev - a.rev)[0];
  set('take-segments', tr > 0 ? `${segs[top.i].name} are ${pct(top.n / base.length)} of customers but bring ${pct(top.rev / tr)} of revenue, so keeping them is the first priority.` : '');

  const mx = cohortMatrix(subset(['cohort'])), m1 = avgRetention(mx, 1), m3 = avgRetention(mx, 3);
  set('take-retention', m1 == null ? '' : `${pct(m1)} of new customers return the next month${m3 != null ? ` and ${pct(m3)} by month 3` : ''}. Most of the loss happens right after the first order.`);
}
