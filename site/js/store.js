// Single source of truth: customer-level data + the active filter state.
// Every visual asks the store for aggregates, so any click re-slices the whole report.
export const store = {
  customers: [], months: [], segs: [], countries: [], meta: null, nm: 0,
  f: { segs: new Set(), ctry: new Set(), cohort: null, rf: new Set(), from: 0, to: 0 },
};
const subs = [];
export const subscribe = fn => subs.push(fn);
export const update = mut => { mut(store.f); subs.forEach(fn => fn()); };
export const toggle = (set, k) => (set.has(k) ? set.delete(k) : set.add(k));

const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const mlabel = i => { const [y, m] = store.months[i].split('-'); return `${MN[+m - 1]} ${y.slice(2)}`; };
export const defaultRange = () => [Math.max(0, store.nm - 12), store.nm - 1];
export const isDefaultRange = () => { const [a, b] = defaultRange(); return store.f.from === a && store.f.to === b; };

export async function load() {
  const j = await (await fetch('data/demo.json')).json();
  j.meta.source ||= 'Sample data';
  ingest(j);
}

// Accepts the dashboard payload (from analysis/analyze.py or from importer.js) and resets the report.
export function ingest(j) {
  const c = j.cols, n = c.id.length;
  store.meta = j.meta; store.months = j.meta.months; store.nm = store.months.length;
  store.segs = j.segments; store.countries = j.countries;
  store.customers = Array.from({ length: n }, (_, i) => ({
    id: c.id[i], r: c.r[i], f: c.f[i], m: c.m[i], rs: c.rs[i], fs: c.fs[i], ms: c.ms[i],
    seg: c.seg[i], ctry: c.ctry[i], cohort: c.cohort[i], rev: c.rev[i], ord: c.ord[i],
  }));
  const f = store.f;
  f.segs.clear(); f.ctry.clear(); f.rf.clear(); f.cohort = null;
  [f.from, f.to] = defaultRange();
  subs.forEach(fn => fn());
}

// Customers passing every filter except the ones listed in `ignore`
// (a visual ignores its own dimension so it can still show the choices it offers).
export function subset(ignore = []) {
  const { f } = store, ig = new Set(ignore);
  return store.customers.filter(c =>
    (ig.has('segs') || !f.segs.size || f.segs.has(c.seg)) &&
    (ig.has('ctry') || !f.ctry.size || f.ctry.has(c.ctry)) &&
    (ig.has('cohort') || f.cohort === null || c.cohort === f.cohort) &&
    (ig.has('rf') || !f.rf.size || f.rf.has(`${c.rs}${c.fs}`)));
}

export function metrics(list, a = store.f.from, b = store.f.to) {
  let rev = 0, ord = 0, active = 0, repeat = 0;
  for (const c of list) {
    let r = 0, o = 0;
    for (let i = a; i <= b; i++) { r += c.rev[i]; o += c.ord[i]; }
    rev += r; ord += o;
    if (o > 0) { active++; if (o > 1) repeat++; }
  }
  return { rev, ord, active, aov: ord ? rev / ord : 0, rpc: active ? rev / active : 0, repeat: active ? repeat / active : 0 };
}

export function priorRange() {
  const { from, to } = store.f, len = to - from + 1;
  return from - len >= 0 ? [from - len, from - 1] : null;
}

export function monthly(list) {
  const nm = store.nm, rev = Array(nm).fill(0), ord = Array(nm).fill(0), act = Array(nm).fill(0);
  for (const c of list) for (let i = 0; i < nm; i++) { rev[i] += c.rev[i]; ord[i] += c.ord[i]; if (c.ord[i]) act[i]++; }
  return { rev, ord, act };
}

export function revBySegment(list) {
  const out = Array.from({ length: store.nm }, () => Array(store.segs.length).fill(0));
  for (const c of list) for (let i = 0; i < store.nm; i++) out[i][c.seg] += c.rev[i];
  return out;
}

export function activeFilterCount() {
  const f = store.f;
  return f.segs.size + f.ctry.size + f.rf.size + (f.cohort !== null ? 1 : 0) + (isDefaultRange() ? 0 : 1);
}

// Cohort retention: for each first-purchase month, how many customers bought again k months later.
export function cohortMatrix(list, maxK = 12) {
  const nm = store.nm, sizes = Array(nm).fill(0), ret = Array.from({ length: nm }, () => Array(maxK + 1).fill(0));
  for (const c of list) {
    sizes[c.cohort]++;
    for (let k = 0; k <= maxK && c.cohort + k < nm; k++) if (c.ord[c.cohort + k] > 0) ret[c.cohort][k]++;
  }
  return { sizes, ret };
}
// Size-weighted average retention at offset k, over cohorts old enough to have a month k.
export function avgRetention(mx, k) {
  let a = 0, b = 0;
  for (let c = 0; c + k < store.nm; c++) { a += mx.ret[c][k]; b += mx.sizes[c]; }
  return b ? a / b : null;
}
