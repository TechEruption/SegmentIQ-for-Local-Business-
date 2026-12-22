import { store, subset, revBySegment, update, mlabel, defaultRange } from '../store.js';
import { h, s, money, bindTip, row } from '../ui.js';

export const niceStep = max => {
  const raw = max / 4, p = 10 ** Math.floor(Math.log10(raw)), n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
};

export function render(root) {
  const W = Math.max(320, root.clientWidth - 28), H = 270, m = { l: 46, r: 6, t: 8, b: 26 };
  const { segs, nm, f } = store, data = revBySegment(subset());
  const totals = data.map(r => r.reduce((a, b) => a + b, 0));
  const step = niceStep(Math.max(...totals, 1)), top = step * 4;
  const iw = W - m.l - m.r, ih = H - m.t - m.b, band = iw / nm, y = v => m.t + ih - (v / top) * ih;
  const inRange = i => i >= f.from && i <= f.to;

  const svg = s('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
  const axis = s('g', { class: 'axis' });
  for (let k = 0; k <= 4; k++) {
    const v = k * step;
    axis.append(s('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: k ? 'gridline' : '', stroke: 'var(--grid)' }),
      s('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end', text: money(v).replace('.0', '') }));
  }
  for (let i = 0; i < nm; i += nm > 18 ? 3 : 1) axis.append(s('text', { x: m.l + i * band + band / 2, y: H - 7, 'text-anchor': 'middle', text: mlabel(i) }));
  svg.append(axis);

  for (let i = 0; i < nm; i++) {
    const x = m.l + i * band, bg = s('rect', { x, y: m.t, width: band, height: ih, fill: 'transparent' });
    const g = s('g', { opacity: inRange(i) ? 1 : 0.3, style: 'transition:opacity .2s' });
    let acc = 0;
    data[i].forEach((v, si) => {
      if (!v) return;
      const y1 = y(acc), y2 = y(acc + v);
      g.append(s('rect', { x: x + band * 0.16, width: band * 0.68, y: y2, height: Math.max(0, y1 - y2 - 0.6), fill: segs[si].color, rx: 1.5 }));
      acc += v;
    });
    const hit = s('rect', { x, y: m.t, width: band, height: ih, fill: 'transparent', class: 'clickable',
      onmouseenter: () => bg.setAttribute('fill', 'var(--accent-soft)'),
      onmouseleave: () => bg.setAttribute('fill', 'transparent'),
      onclick: () => update(ff => { if (ff.from === i && ff.to === i) [ff.from, ff.to] = defaultRange(); else ff.from = ff.to = i; }) });
    bindTip(hit, () => `<b>${mlabel(i)} · ${money(totals[i])}</b>` +
      [...segs.keys()].filter(k => data[i][k]).sort((a, b) => data[i][b] - data[i][a]).map(k => row(segs[k].name, money(data[i][k]), segs[k].color)).join(''));
    svg.append(bg, g, hit);
  }
  root.replaceChildren(
    h('div', { class: 'legend' }, segs.map(sg => h('span', {}, [h('i', { style: `background:${sg.color}` }), sg.name]))),
    svg);
}
