import { store, subset, metrics, update, toggle } from '../store.js';
import { h, money, inr, pct, int, bindTip, row } from '../ui.js';

export function render(root) {
  const { countries, f } = store, base = subset(['ctry']);
  const st = countries.map((_, i) => { const l = base.filter(c => c.ctry === i); return { i, ...metrics(l), n: l.length }; })
    .sort((a, b) => b.rev - a.rev);
  const max = st[0]?.rev || 1, total = st.reduce((a, b) => a + b.rev, 0) || 1;
  root.replaceChildren(h('div', { style: 'display:grid;gap:8px;padding-top:6px' }, st.map(d => {
    const on = !f.ctry.size || f.ctry.has(d.i);
    const el = h('div', { class: 'clickable', style: `display:grid;grid-template-columns:96px 1fr 54px;gap:8px;align-items:center;opacity:${on ? 1 : .3}`,
      onclick: () => update(ff => toggle(ff.ctry, d.i)) }, [
      h('span', { text: countries[d.i], style: 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis' }),
      h('div', { style: 'height:16px;background:var(--grid);border-radius:2px;overflow:hidden' }, [h('i', { style: `display:block;height:100%;width:${(d.rev / max) * 100}%;background:var(--accent);border-radius:2px;transition:width .3s` })]),
      h('b', { text: money(d.rev), style: 'text-align:right;font-weight:600' }),
    ]);
    bindTip(el, () => `<b>${countries[d.i]}</b>` + row('Revenue', money(d.rev)) + row('Share', pct(d.rev / total, 1)) + row('Active customers', int(d.active)) + row('Avg order', inr(d.aov)));
    return el;
  })));
}
