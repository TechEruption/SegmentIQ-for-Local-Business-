import { store, update, toggle, mlabel, defaultRange, subset } from '../store.js';
import { h, int } from '../ui.js';

export function render(root) {
  const { f, segs, countries, nm } = store;
  const all = store.customers;
  const segCount = segs.map((_, i) => all.filter(c => c.seg === i).length);
  const cCount = countries.map((_, i) => all.filter(c => c.ctry === i).length);
  const monthOpts = sel => Array.from({ length: nm }, (_, i) => h('option', { value: i, selected: i === sel }, [mlabel(i)]));
  const setRange = (a, b) => update(f => { f.from = a; f.to = b; });

  root.replaceChildren(
    h('h4', {}, ['Filters', h('button', { class: 'linkbtn', text: 'Reset', onclick: () => update(f => {
      f.segs.clear(); f.ctry.clear(); f.rf.clear(); f.cohort = null; [f.from, f.to] = defaultRange(); }) })]),
    h('section', {}, [
      h('label', { class: 't', text: 'Customer segment' }),
      h('div', { class: 'chips' }, segs.map((sg, i) => h('button', {
        class: 'slc' + (f.segs.has(i) ? ' on' : ''), title: `${int(segCount[i])} customers`,
        onclick: () => update(ff => toggle(ff.segs, i)),
      }, [h('i', { style: `background:${sg.color}` }), sg.name]))),
    ]),
    h('section', {}, [
      h('label', { class: 't', text: 'Period' }),
      h('div', { class: 'row2' }, [
        h('div', {}, [h('small', { text: 'From' }), h('select', { onchange: e => setRange(Math.min(+e.target.value, f.to), f.to) }, monthOpts(f.from))]),
        h('div', {}, [h('small', { text: 'To' }), h('select', { onchange: e => setRange(f.from, Math.max(+e.target.value, f.from)) }, monthOpts(f.to))]),
      ]),
      h('div', { class: 'quick' }, [
        h('button', { class: 'slc', text: '3M', onclick: () => setRange(nm - 3, nm - 1) }),
        h('button', { class: 'slc', text: '6M', onclick: () => setRange(nm - 6, nm - 1) }),
        h('button', { class: 'slc', text: '12M', onclick: () => setRange(nm - 12, nm - 1) }),
        h('button', { class: 'slc', text: 'All', onclick: () => setRange(0, nm - 1) }),
      ]),
    ]),
    h('section', {}, [
      h('label', { class: 't', text: 'Region' }),
      ...countries.map((c, i) => h('label', { class: 'opt' }, [
        h('input', { type: 'checkbox', checked: f.ctry.has(i), onchange: () => update(ff => toggle(ff.ctry, i)) }),
        c, h('span', { class: 'n', text: int(cCount[i]) }),
      ])),
    ]),
    h('section', {}, [h('div', { class: 'muted', html: `Segments are scored as of <b>${store.meta.snapshot}</b> (RFM quintiles). Period filters change revenue &amp; activity, not segment membership.` })]),
  );
}
