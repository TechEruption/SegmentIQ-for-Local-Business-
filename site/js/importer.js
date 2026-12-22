// Browser-side version of analysis/analyze.py: any order-line file -> the dashboard payload.
export const SEGMENTS = [
  { name: 'Champions', color: '#F2611D', action: 'Reward them. Ask for referrals and reviews.' },
  { name: 'Loyal', color: '#FFA45C', action: 'Upsell and enrol in a loyalty tier.' },
  { name: 'New', color: '#5E8C4F', action: 'Onboarding series; push a 2nd purchase within 30 days.' },
  { name: 'Promising', color: '#4B4FA8', action: 'Recommend related products; build the habit.' },
  { name: 'At Risk', color: '#D6336C', action: 'Win-back offer before they slip away.' },
  { name: 'Hibernating', color: '#9A948C', action: 'Low-cost reactivation; otherwise deprioritise.' },
];

export const FIELDS = [
  { key: 'cust', label: 'Customer ID', req: true, alias: ['customerid', 'custid', 'clientid', 'userid', 'customer', 'customername', 'email', 'phone', 'mobile', 'buyer'] },
  { key: 'date', label: 'Order date', req: true, alias: ['invoicedate', 'orderdate', 'date', 'transactiondate', 'purchasedate', 'billdate', 'timestamp', 'createdat', 'orderdatetime'] },
  { key: 'amount', label: 'Amount / line total', alias: ['amount', 'total', 'revenue', 'sales', 'ordervalue', 'linetotal', 'netamount', 'totalamount', 'value', 'gmv', 'sellingprice'] },
  { key: 'price', label: 'Unit price', alias: ['unitprice', 'unitpriceinr', 'price', 'rate', 'mrp', 'sellingprice', 'itemprice'] },
  { key: 'qty', label: 'Quantity', alias: ['quantity', 'qty', 'units', 'count'] },
  { key: 'order', label: 'Order / invoice ID', alias: ['invoice', 'invoiceno', 'orderid', 'orderno', 'ordernumber', 'transactionid', 'billno', 'bill', 'invoicenumber'] },
  { key: 'region', label: 'Region / state / country', alias: ['region', 'state', 'country', 'city', 'location', 'zone', 'area'] },
];
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

export function guessMap(headers) {
  const map = {}, used = new Set();
  // pass 1: exact (normalised) match; pass 2: header contains an alias, e.g. "unit_price_inr" -> unitprice
  for (const exact of [true, false]) for (const f of FIELDS) {
    if (map[f.key]) continue;
    for (const a of f.alias) {
      if (!exact && a.length < 4) continue;
      const h = headers.find(x => !used.has(x) && (exact ? norm(x) === a : norm(x).includes(a)));
      if (h) { map[f.key] = h; used.add(h); break; }
    }
  }
  return map;
}

// ---------- parsing ----------
function parseDelimited(text) {
  const first = text.slice(0, 2000).split('\n')[0], delim = [',', '\t', ';', '|'].map(d => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
    else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  const headers = rows.shift().map(x => x.trim());
  return { headers, rows: rows.map(r => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? '']))) };
}
let xlsxLoading;
const loadXLSX = () => window.XLSX ? Promise.resolve() : (xlsxLoading ||= new Promise((res, rej) => {
  const s = document.createElement('script'); s.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
  s.onload = res; s.onerror = () => rej(new Error('Could not load the Excel reader (are you offline?). Save the sheet as CSV and try again.')); document.head.append(s);
}));
export async function parseFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (['xlsx', 'xls'].includes(ext)) {
    await loadXLSX();
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
    const rows = wb.SheetNames.flatMap(n => XLSX.utils.sheet_to_json(wb.Sheets[n], { raw: true, defval: '' }));
    return { headers: rows.length ? Object.keys(rows[0]) : [], rows };
  }
  const text = await file.text();
  if (ext === 'json') {
    let j = JSON.parse(text); if (!Array.isArray(j)) j = j.data || j.rows || j.orders || Object.values(j).find(Array.isArray) || [];
    return { headers: j.length ? Object.keys(j[0]) : [], rows: j };
  }
  return parseDelimited(text.replace(/^\uFEFF/, ''));
}

// ---------- cleaning helpers ----------
const num = v => { if (typeof v === 'number') return v; const n = parseFloat(String(v).replace(/[₹$£€,\s]/g, '').replace(/[^\d.\-]/g, '')); return isNaN(n) ? NaN : n; };
function parseDate(v) {
  if (v instanceof Date) return isNaN(v) ? null : v;
  if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 864e5)); // Excel serial
  const s = String(v).trim(); if (!s) return null;
  let m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})(?:[ T](\d{1,2}):(\d{2}))?/); // day-first (Indian convention)
  if (m) { let [, d, mo, y, H, M] = m; y = +y < 100 ? 2000 + +y : +y; if (+mo > 12 && +d <= 12) [d, mo] = [mo, d]; return new Date(Date.UTC(y, +mo - 1, +d, +(H || 0), +(M || 0))); }
  const d = new Date(s); return isNaN(d) ? null : d;
}
const ym = d => d.getUTCFullYear() * 12 + d.getUTCMonth();
const quint = (vals, desc = false) => { // rank-based quintiles; ties broken by position, like pandas rank(method="first")
  const idx = vals.map((v, i) => i).sort((a, b) => (desc ? vals[b] - vals[a] : vals[a] - vals[b]) || a - b);
  const out = new Array(vals.length), n = vals.length;
  idx.forEach((i, r) => { out[i] = Math.min(5, Math.floor((r * 5) / n) + 1); });
  return out;
};
function segment(R, F, freq) {
  if (R >= 4 && F >= 4) return 0; if (R >= 3 && F >= 3) return 1; if (R >= 4 && freq === 1) return 2;
  if (R >= 3) return 3; if (F >= 3) return 4; return 5;
}

export function validateMap(map) {
  if (!map.cust) return 'Pick the Customer ID column.';
  if (!map.date) return 'Pick the Order date column.';
  if (!map.amount && !map.price) return 'Pick either an Amount column or a Unit price column.';
  return null;
}

export function buildPayload(rows, map, rate = 1, sourceName = 'upload') {
  const err = validateMap(map); if (err) throw new Error(err);
  const recs = []; let dropped = 0;
  for (const r of rows) {
    const cust = String(r[map.cust] ?? '').trim(), d = parseDate(r[map.date]);
    if (!cust || /^(nan|null|undefined|none)$/i.test(cust) || !d) { dropped++; continue; }
    const qty = map.qty ? num(r[map.qty]) : 1;
    const amt = (map.amount ? num(r[map.amount]) : num(r[map.price]) * (isNaN(qty) ? 1 : qty)) * rate;
    const oid = map.order ? String(r[map.order] ?? '').trim() : '';
    if (!(amt > 0) || (map.qty && qty <= 0) || /^c\d/i.test(oid)) { dropped++; continue; } // refunds / cancellations
    recs.push({ cust, d, amt, oid: oid || `${cust}|${d.toISOString().slice(0, 10)}`, reg: map.region ? String(r[map.region] ?? '').trim() || 'Unknown' : 'All' });
  }
  if (!recs.length) throw new Error('No usable rows after cleaning. Check the column mapping, date format and amounts.');
  let lo = Infinity, hi = -Infinity, maxT = 0;
  for (const x of recs) { const k = ym(x.d); if (k < lo) lo = k; if (k > hi) hi = k; if (x.d > maxT) maxT = x.d; }
  if (hi - lo + 1 > 60) lo = hi - 59; // keep the latest 60 months
  const nm = hi - lo + 1, snapshot = new Date(Math.floor(maxT / 864e5) * 864e5 + 864e5);
  const cust = new Map();
  for (const x of recs) {
    const k = ym(x.d) - lo; if (k < 0) continue;
    let c = cust.get(x.cust); if (!c) cust.set(x.cust, c = { rev: new Array(nm).fill(0), ord: new Array(nm).fill(0), orders: new Set(), seen: new Set(), last: 0, reg: x.reg, first: nm });
    c.rev[k] += x.amt; c.last = Math.max(c.last, +x.d); c.first = Math.min(c.first, k);
    c.orders.add(x.oid);
    if (!c.seen.has(x.oid)) { c.seen.add(x.oid); c.ord[k]++; }
  }
  const ids = [...cust.keys()], list = ids.map(id => { const c = cust.get(id); return { id, ...c, m: c.rev.reduce((a, b) => a + b, 0), f: c.orders.size, r: Math.floor((snapshot - Math.floor(c.last / 864e5) * 864e5) / 864e5) }; });
  list.sort((a, b) => b.m - a.m);
  const rs = quint(list.map(c => c.r), true), fs = quint(list.map(c => c.f)), ms = quint(list.map(c => c.m));
  const regions = [...new Set(list.map(c => c.reg))].sort(), months = [];
  for (let k = 0; k < nm; k++) { const t = lo + k; months.push(`${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`); }
  const numId = list.every(c => /^\d+$/.test(c.id));
  return {
    meta: { snapshot: snapshot.toISOString().slice(0, 10), rows: recs.length, months, source: sourceName, dropped },
    segments: SEGMENTS, countries: regions,
    cols: {
      id: list.map(c => (numId ? +c.id : c.id)), r: list.map(c => c.r), f: list.map(c => c.f), m: list.map(c => Math.round(c.m)),
      rs, fs, ms, seg: list.map((c, i) => segment(rs[i], fs[i], c.f)), ctry: list.map(c => regions.indexOf(c.reg)),
      cohort: list.map(c => c.first), rev: list.map(c => c.rev.map(Math.round)), ord: list.map(c => c.ord),
    },
  };
}

export const TEMPLATE_CSV = 'order_id,customer_id,order_date,quantity,unit_price_inr,state\n' +
  'ORD1001,C001,2025-01-14,2,1499,Maharashtra\nORD1001,C001,2025-01-14,1,799,Maharashtra\nORD1002,C002,2025-01-20,1,4599,Karnataka\n' +
  'ORD1003,C001,2025-03-02,3,650,Maharashtra\nORD1004,C003,2025-03-11,1,12999,Delhi NCR\n';
