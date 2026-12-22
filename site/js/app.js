import { store, load, subset, subscribe, update, mlabel, isDefaultRange, defaultRange, activeFilterCount } from './store.js';
import { initDataUI } from './dataui.js';
import { h, int } from './ui.js';
import * as kpi from './visuals/kpi.js';
import * as filters from './visuals/filters.js';
import * as trend from './visuals/trend.js';
import * as donut from './visuals/donut.js';
import * as country from './visuals/country.js';
import * as rfgrid from './visuals/rfgrid.js';
import * as cohort from './visuals/cohort.js';
import * as segtable from './visuals/segtable.js';
import * as topcust from './visuals/topcust.js';
import * as insights from './visuals/insights.js';
import * as takeaways from './visuals/takeaways.js';
import * as cohortguide from './visuals/cohortguide.js';
import * as method from './visuals/method.js';

const visuals = { kpis: kpi, filters, trend, donut, country, rfgrid, cohort, segtable, topcust, insights,
  summary: { render: insights.renderSummary }, takeaways, cohortguide, method };

function renderChips() {
  const { f, segs, countries } = store, bar = document.getElementById('subbar'), chips = [];
  const chip = (label, remove, color) => h('span', { class: 'chip' }, [color && h('span', { class: 'dot', style: `background:${color}` }), label, h('button', { title: 'Remove', onclick: remove, text: '×' })]);
  f.segs.forEach(i => chips.push(chip(segs[i].name, () => update(x => x.segs.delete(i)), segs[i].color)));
  f.ctry.forEach(i => chips.push(chip(countries[i], () => update(x => x.ctry.delete(i)))));
  f.rf.forEach(k => chips.push(chip(`R${k[0]} · F${k[1]}`, () => update(x => x.rf.delete(k)))));
  if (f.cohort !== null) chips.push(chip(`Cohort ${mlabel(f.cohort)}`, () => update(x => (x.cohort = null))));
  bar.replaceChildren(...[
    h('span', { class: 'period', html: `Period <b>${mlabel(f.from)} – ${mlabel(f.to)}</b>${isDefaultRange() ? ` (last ${defaultRange()[1] - defaultRange()[0] + 1} months)` : ''}` }),
    ...chips,
    chips.length ? h('button', { class: 'linkbtn', text: 'Clear filters', onclick: () => update(x => { x.segs.clear(); x.ctry.clear(); x.rf.clear(); x.cohort = null; }) }) : null,
  ].filter(Boolean));
}

function renderAll() {
  if (!store.customers.length) return;
  document.body.classList.add('has-data');
  document.getElementById('psub').textContent = `${store.meta.source || 'Uploaded data'} · ${int(store.customers.length)} customers · ${int(store.meta.rows)} order lines · ${mlabel(store.f.from)} to ${mlabel(store.f.to)} · scored as of ${store.meta.snapshot}`;
  const fc = document.getElementById('fcount');
  if (fc) { const n = activeFilterCount(); fc.textContent = n; fc.hidden = !n; }
  renderChips();
  for (const [name, mod] of Object.entries(visuals)) {
    const node = document.querySelector(`[data-viz="${name}"]`);
    if (node) mod.render(node, node.clientWidth);
  }
}

// "preview" mode (preview.html) loads built-in sample data, auto-scrolls and is non-interactive.
// The dashboard itself (app.html) starts empty and only ever shows data the user uploads.
const preview = document.body.dataset.mode === 'preview';
const root = document.documentElement;
root.dataset.theme = preview ? 'dark' : localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const themeBtn = document.getElementById('themeBtn');
if (themeBtn) themeBtn.onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', root.dataset.theme);
};
const app = document.getElementById('app');
if (preview || innerWidth < 1180) app.classList.add('pane-closed');
const paneBtn = document.getElementById('paneBtn');
if (paneBtn) paneBtn.onclick = () => { app.classList.toggle('pane-closed'); setTimeout(renderAll, 220); };

let raf = 0;
const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(renderAll); };
addEventListener('resize', schedule);
subscribe(schedule);

function autoScroll() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.style.scrollBehavior = 'auto'; // site-wide smooth scrolling would fight per-frame updates
  const ease = x => 0.5 - Math.cos(Math.PI * x) / 2, DUR = 15000, PAUSE = 1800, t0 = performance.now();
  (function frame(t) {
    const max = document.documentElement.scrollHeight - innerHeight, c = (t - t0) % (2 * (DUR + PAUSE));
    const p = c < DUR ? ease(c / DUR) : c < DUR + PAUSE ? 1 : c < 2 * DUR + PAUSE ? 1 - ease((c - DUR - PAUSE) / DUR) : 0;
    scrollTo(0, p * max); requestAnimationFrame(frame);
  })(t0);
}

// report actions + section tabs
document.getElementById('printBtn')?.addEventListener('click', () => print());
document.getElementById('exportBtn')?.addEventListener('click', () => {
  const q = v => `"${String(v).replace(/"/g, '""')}"`, rows = [['customer_id', 'region', 'segment', 'recency_days', 'orders', 'lifetime_spend_inr', 'R', 'F', 'M']];
  for (const c of subset()) rows.push([c.id, store.countries[c.ctry], store.segs[c.seg].name, c.r, c.f, c.m, c.rs, c.fs, c.ms].map(q));
  const a = h('a', { href: URL.createObjectURL(new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' })), download: 'segmentiq-customers.csv' });
  document.body.append(a); a.click(); a.remove();
});
const tabs = [...document.querySelectorAll('#tabs a')];
if (tabs.length) {
  const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) tabs.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-35% 0px -60% 0px' });
  document.querySelectorAll('.rsec').forEach(s => spy.observe(s));
}

if (preview) {
  load().then(() => { renderAll(); setTimeout(autoScroll, 900); }).catch(console.error);
} else {
  initDataUI();
}
