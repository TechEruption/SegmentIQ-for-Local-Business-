import { store, subset } from '../store.js';
import { h, money, int } from '../ui.js';

export function render(root) {
  const { segs, f } = store, rows = subset().map(c => {
    let rev = 0, ord = 0; for (let i = f.from; i <= f.to; i++) { rev += c.rev[i]; ord += c.ord[i]; }
    return { c, rev, ord };
  }).filter(d => d.rev > 0).sort((a, b) => b.rev - a.rev).slice(0, 10);
  if (!rows.length) return root.replaceChildren(h('p', { class: 'muted', text: 'No customers match the current filters.' }));
  const max = rows[0].rev;
  root.replaceChildren(h('table', {}, [
    h('thead', {}, [h('tr', {}, ['#', 'Customer', 'Segment', 'Orders', 'Revenue', 'Days since order'].map((t, k) => h('th', { class: k > 2 ? 'n' : '', text: t })))]),
    h('tbody', {}, rows.map((d, i) => h('tr', {}, [
      h('td', { class: 'muted', text: i + 1 }), h('td', { text: '#' + d.c.id }),
      h('td', {}, [h('span', { class: 'pill' }, [h('i', { style: `background:${segs[d.c.seg].color}` }), segs[d.c.seg].name])]),
      h('td', { class: 'n', text: int(d.ord) }),
      h('td', { class: 'n' }, [h('div', { class: 'inl' }, [h('div', { class: 'b' }, [h('i', { style: `width:${(d.rev / max) * 100}%;background:var(--accent)` })]), money(d.rev)])]),
      h('td', { class: 'n', text: d.c.r }),
    ]))),
  ]));
}
