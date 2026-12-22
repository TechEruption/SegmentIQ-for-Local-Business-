import { store, subset, cohortMatrix, avgRetention, update, mlabel } from '../store.js';
import { s, int, bindTip, row } from '../ui.js';

const K = 12;
export function render(root) {
  const { nm, f } = store, mx = cohortMatrix(subset(['cohort']), K);
  const W = Math.max(380, root.clientWidth - 28), L = 96, rh = 17, hh = 22, cw = (W - L) / (K + 1), H = hh + nm * rh + rh + 6;
  const svg = s('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
  const ax = s('g', { class: 'axis' });
  for (let k = 0; k <= K; k++) ax.append(s('text', { x: L + (k + 0.5) * cw, y: 14, 'text-anchor': 'middle', text: k === 0 ? 'M0' : `M${k}` }));
  svg.append(ax);
  for (let c = 0; c < nm; c++) {
    const size = mx.sizes[c], y = hh + c * rh, sel = f.cohort === c, dim = f.cohort !== null && !sel;
    const g = s('g', { class: 'clickable', opacity: dim ? 0.35 : 1, onclick: () => update(ff => (ff.cohort = ff.cohort === c ? null : c)) });
    g.append(s('rect', { x: 0, y, width: W, height: rh, fill: sel ? 'var(--accent-soft)' : 'transparent' }),
      s('text', { x: 0, y: y + 12, style: 'font-size:11px;fill:var(--text)', text: mlabel(c) }),
      s('text', { x: L - 8, y: y + 12, 'text-anchor': 'end', style: 'font-size:10px;fill:var(--faint)', text: size ? int(size) : '' }));
    for (let k = 0; k <= K && c + k < nm; k++) {
      if (!size) break;
      const v = mx.ret[c][k] / size, p = k === 0 ? 0 : Math.min(1, v / 0.6) * 100;
      const cell = s('g', {}, [
        s('rect', { x: L + k * cw + 1, y: y + 1, width: cw - 2, height: rh - 2, rx: 2, style: k === 0 ? 'fill:var(--grid)' : `fill:color-mix(in srgb,var(--heat1) ${p.toFixed(0)}%,var(--heat0))` }),
        s('text', { x: L + (k + 0.5) * cw, y: y + 12, 'text-anchor': 'middle', style: `font-size:10px;fill:${p > 50 ? '#fff' : 'var(--text)'}`, text: k === 0 ? '100' : Math.round(v * 100) }),
      ]);
      bindTip(cell, () => `<b>${mlabel(c)} cohort · month ${k}</b>` + row('Retained', `${int(mx.ret[c][k])} of ${int(size)}`) + row('Rate', (v * 100).toFixed(1) + '%') + row('Calendar month', mlabel(c + k)));
      g.append(cell);
    }
    svg.append(g);
  }
  const ay = hh + nm * rh + 4;
  svg.append(s('line', { x1: 0, x2: W, y1: ay - 2, y2: ay - 2, stroke: 'var(--border)' }), s('text', { x: 0, y: ay + 12, style: 'font-size:11px;font-weight:600;fill:var(--text)', text: 'Average' }));
  for (let k = 1; k <= K; k++) {
    const v = avgRetention(mx, k);
    if (v != null) svg.append(s('text', { x: L + (k + 0.5) * cw, y: ay + 12, 'text-anchor': 'middle', style: 'font-size:10px;font-weight:600;fill:var(--text)', text: Math.round(v * 100) }));
  }
  root.replaceChildren(svg);
}
