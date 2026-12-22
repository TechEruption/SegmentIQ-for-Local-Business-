import { store, subset, metrics, cohortMatrix, avgRetention, priorRange, monthly, mlabel } from '../store.js';
import { h, money, pct } from '../ui.js';

// Build every insight once; callers choose which to show.
function build() {
  const { segs, countries, f } = store, out = [], base = subset(['segs']);
  if (!base.length) return out;
  const add = (key, icon, html, tip, warn) => out.push({ key, node: h('li', { class: warn ? 'warn' : '' }, [h('div', { class: 'ic', text: icon }), h('div', { html: html + `<span class="do">${tip}</span>` })]) });

  const st = segs.map((_, i) => { const l = base.filter(c => c.seg === i); return { i, n: l.length, rev: metrics(l).rev }; });
  const tn = base.length, tr = st.reduce((a, b) => a + b.rev, 0), top = [...st].sort((a, b) => b.rev - a.rev)[0];

  const pr = priorRange(), cur = metrics(subset()), mm = monthly(subset());
  let best = f.from; for (let i = f.from; i <= f.to; i++) if (mm.rev[i] > mm.rev[best]) best = i;
  if (pr) { const pv = metrics(subset(), ...pr).rev; if (pv > 0) { const ch = cur.rev / pv - 1;
    add('trend', ch >= 0 ? '↗' : '↘', `Revenue is <b>${ch >= 0 ? 'up' : 'down'} ${Math.abs(ch * 100).toFixed(0)}%</b> vs the prior period; best month was <b>${mlabel(best)}</b> (${money(mm.rev[best])}).`,
      ch >= 0 ? 'Plan stock and campaigns around your peak months.' : 'Investigate which segment or region is slipping.', ch < 0); } }

  if (tr > 0) add('conc', '◔', `<b>${segs[top.i].name}</b> are ${pct(top.n / tn)} of customers but generate <b>${pct(top.rev / tr)}</b> of revenue.`, 'Protect this group first: early access, loyalty perks, referral asks.');

  const mx = cohortMatrix(subset(['cohort', 'segs'])), m1 = avgRetention(mx, 1), m3 = avgRetention(mx, 3);
  if (m1 != null) add('ret', '↻', `Only <b>${pct(m1)}</b> of customers buy again in the month after their first order${m3 != null ? ` (${pct(m3)} by month 3)` : ''}.`,
    'The first 30 days decide retention. Test a day-14 follow-up offer and a second-purchase incentive.', m1 < 0.3);

  const ar = segs.findIndex(x => x.name === 'At Risk'), arl = base.filter(c => c.seg === ar), arv = arl.reduce((a, c) => a + c.m, 0);
  if (arl.length) add('risk', '⚠', `<b>${arl.length.toLocaleString('en-IN')}</b> At Risk customers have <b>${money(arv)}</b> of lifetime spend.`,
    `Recovering just 10% with a win-back campaign is worth about ${money(arv * 0.1)}.`, true);

  const cs = countries.map((_, i) => ({ i, rev: metrics(base.filter(c => c.ctry === i)).rev })).sort((a, b) => b.rev - a.rev), ct = cs.reduce((a, b) => a + b.rev, 0);
  if (ct > 0 && cs[1]) add('mkt', '⌖', `<b>${countries[cs[0].i]}</b> delivers ${pct(cs[0].rev / ct)} of revenue; <b>${countries[cs[1].i]}</b> is the next largest.`,
    'Localise offers and shipping for the runner-up to diversify revenue.');
  return out;
}
const empty = () => h('p', { class: 'muted', text: 'No customers match the current filters.' });

export function render(root) {
  const o = build(); root.replaceChildren(o.length ? h('ul', { class: 'insights' }, o.map(x => x.node)) : empty());
}
// Executive summary: the headline three, laid out in a row
export function renderSummary(root) {
  const o = build(), order = ['trend', 'conc', 'ret', 'risk', 'mkt'];
  const pick = order.map(k => o.find(x => x.key === k)).filter(Boolean).slice(0, 3);
  root.replaceChildren(pick.length ? h('ul', { class: 'insights row' }, pick.map(x => x.node)) : empty());
}
