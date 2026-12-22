import { store, subset, metrics, update, toggle } from '../store.js';
import { h, money, int, pct } from '../ui.js';

export function render(root) {
  const { segs, f } = store, base = subset(['segs']);
  const st = segs.map((sg, i) => {
    const l = base.filter(c => c.seg === i), m = metrics(l);
    return { i, n: l.length, rev: m.rev, life: l.length ? l.reduce((a, c) => a + c.m, 0) / l.length : 0, rec: l.length ? l.reduce((a, c) => a + c.r, 0) / l.length : 0 };
  });
  const tn = st.reduce((a, b) => a + b.n, 0) || 1, tr = st.reduce((a, b) => a + b.rev, 0) || 1, max = Math.max(...st.map(d => d.rev), 1);
  root.replaceChildren(h('table', {}, [
    h('thead', {}, [h('tr', {}, ['Segment', 'Customers', '% cust.', 'Revenue (period)', 'Avg lifetime', 'Days since order', 'Recommended action']
      .map((t, k) => h('th', { class: k > 0 && k < 6 ? 'n' : '', text: t })))]),
    h('tbody', {}, st.map(d => h('tr', { class: 'row' + (f.segs.has(d.i) ? ' sel' : f.segs.size ? ' dimrow' : ''), onclick: () => update(ff => toggle(ff.segs, d.i)) }, [
      h('td', {}, [h('span', { class: 'pill' }, [h('i', { style: `background:${segs[d.i].color}` }), segs[d.i].name])]),
      h('td', { class: 'n', text: int(d.n) }), h('td', { class: 'n muted', text: pct(d.n / tn, 1) }),
      h('td', { class: 'n' }, [h('div', { class: 'inl' }, [h('div', { class: 'b' }, [h('i', { style: `width:${(d.rev / max) * 100}%;background:${segs[d.i].color}` })]), money(d.rev)])]),
      h('td', { class: 'n', text: money(d.life) }), h('td', { class: 'n', text: Math.round(d.rec) }),
      h('td', { class: 'act', text: segs[d.i].action }),
    ]))),
    h('tfoot', {}, [h('tr', {}, [h('td', { text: 'Total' }), h('td', { class: 'n', text: int(tn) }), h('td', { class: 'n', text: '100%' }), h('td', { class: 'n', text: money(tr) }), h('td'), h('td'), h('td')])]),
  ]));
}
