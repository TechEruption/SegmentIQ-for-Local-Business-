import { store } from '../store.js';
import { h, int } from '../ui.js';

export function render(root) {
  const m = store.meta, mo = store.months, kv = (k, v) => h('tr', {}, [h('td', { class: 'muted', text: k }), h('td', { class: 'n', text: v })]);
  root.replaceChildren(
    h('table', {}, [h('tbody', {}, [
      kv('Source', m.source || 'Uploaded file'), kv('Order lines analysed', int(m.rows)),
      kv('Rows removed (refunds, blanks)', m.dropped != null ? int(m.dropped) : '–'), kv('Customers', int(store.customers.length)),
      kv('Data covers', `${mo[0]} to ${mo[mo.length - 1]}`), kv('Scored as of', m.snapshot), kv('Currency', '₹ INR'),
    ])]),
    h('div', { class: 'defs', html: '<b>R</b>ecency = days since last order · <b>F</b>requency = distinct orders · <b>M</b>onetary = total spend. Each is scored 1–5 by quintile.<br><b>Champions</b> R≥4 &amp; F≥4 · <b>Loyal</b> R≥3 &amp; F≥3 · <b>New</b> R≥4, one order · <b>Promising</b> R≥3 · <b>At Risk</b> R≤2 &amp; F≥3 · <b>Hibernating</b> the rest.' }),
  );
}
