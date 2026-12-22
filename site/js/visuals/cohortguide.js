import { store, subset, cohortMatrix, avgRetention } from '../store.js';
import { h, pct } from '../ui.js';

export function render(root) {
  const mx = cohortMatrix(subset(['cohort'])), tile = (k, label) => { const v = avgRetention(mx, k); return h('div', { class: 'stat' }, [h('b', { text: v == null ? '–' : pct(v) }), h('span', { text: label })]); };
  root.replaceChildren(
    h('div', { class: 'stats3' }, [tile(1, 'after 1 month'), tile(3, 'after 3 months'), tile(6, 'after 6 months')]),
    h('div', { class: 'scale' }, [h('span', { text: '0%' }), h('i'), h('span', { text: '60%+' })]),
    h('ol', { class: 'guide' }, [
      h('li', { html: '<b>Each row</b> is a group of customers who first bought in that month.' }),
      h('li', { html: '<b>Each column</b> is months since that first order (M1 = the next month).' }),
      h('li', { html: '<b>Darker cells</b> mean more of the group came back.' }),
      h('li', { html: '<b>Click a row</b> to filter the whole report to that cohort.' }),
    ]),
  );
}
