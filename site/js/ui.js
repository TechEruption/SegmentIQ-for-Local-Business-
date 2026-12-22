const NS = 'http://www.w3.org/2000/svg';
function apply(n, attrs) {
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'html') n.innerHTML = v;
    else if (k === 'text') n.textContent = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
}
const add = (n, kids) => { for (const k of [kids].flat()) if (k != null && k !== false) n.append(k); return n; };
export const s = (tag, attrs = {}, kids = []) => { const n = document.createElementNS(NS, tag); apply(n, attrs); return add(n, kids); };
export const h = (tag, attrs = {}, kids = []) => { const n = document.createElement(tag); apply(n, attrs); return add(n, kids); };

// Indian numbering: lakh (1,00,000) and crore (1,00,00,000)
export const inr = v => '₹' + Math.round(v).toLocaleString('en-IN');
export const money = v => {
  const a = Math.abs(v), sg = v < 0 ? '-' : '';
  if (a >= 1e7) return sg + '₹' + (a / 1e7).toFixed(a >= 1e8 ? 1 : 2) + ' Cr';
  if (a >= 1e5) return sg + '₹' + (a / 1e5).toFixed(a >= 1e6 ? 1 : 2) + ' L';
  if (a >= 1e4) return sg + '₹' + (a / 1e3).toFixed(1) + 'K';
  return sg + inr(a);
};
export const int = v => Math.round(v).toLocaleString('en-IN');
export const pct = (v, d = 0) => (v * 100).toFixed(d) + '%';

const tip = () => document.getElementById('tip');
export function moveTip(e) {
  const t = tip(), r = t.getBoundingClientRect(), pad = 14;
  let x = e.clientX + pad, y = e.clientY + pad;
  if (x + r.width > innerWidth - 8) x = e.clientX - r.width - pad;
  if (y + r.height > innerHeight - 8) y = e.clientY - r.height - pad;
  t.style.transform = `translate(${x}px,${y}px)`;
}
export function showTip(e, html) { const t = tip(); t.innerHTML = html; t.style.opacity = 1; moveTip(e); }
export function hideTip() { tip().style.opacity = 0; }
export function bindTip(node, htmlFn) {
  node.addEventListener('mousemove', e => showTip(e, htmlFn()));
  node.addEventListener('mouseleave', hideTip);
}
export const row = (label, value, color) =>
  `<div><span>${color ? `<i style="background:${color}"></i>` : ''}${label}</span><b style="margin:0">${value}</b></div>`;
