import { ingest } from './store.js';
import { FIELDS, guessMap, parseFile, buildPayload, TEMPLATE_CSV } from './importer.js';
import { h } from './ui.js';

export function initDataUI() {
  const $ = id => document.getElementById(id), modal = $('dataModal'), drop = $('drop'), file = $('file'), status = $('dmStatus');
  let parsed = null, fileName = '';
  const say = (msg, err) => { status.hidden = !msg; status.textContent = msg || ''; status.classList.toggle('err', !!err); };
  const reset = () => { parsed = null; $('dmMap').hidden = true; drop.hidden = false; file.value = ''; say(''); };
  const open = () => { reset(); modal.hidden = false; };
  const close = () => { modal.hidden = true; };

  async function handle(f) {
    if (!f) return;
    say(`Reading ${f.name}…`);
    try {
      parsed = await parseFile(f); fileName = f.name;
      if (!parsed.rows.length) throw new Error('That file has no rows.');
      const map = guessMap(parsed.headers), grid = $('mapGrid');
      grid.replaceChildren(...FIELDS.map(fd => h('label', {}, [
        h('b', { text: fd.label + (fd.req ? ' *' : '') }),
        h('select', { 'data-key': fd.key }, [h('option', { value: '', text: '— none —' }), ...parsed.headers.map(x => h('option', { value: x, selected: map[fd.key] === x, text: x }))]),
      ])));
      drop.hidden = true; $('dmMap').hidden = false;
      say(`${parsed.rows.length.toLocaleString('en-IN')} rows · ${parsed.headers.length} columns found. Check the matches below.`);
    } catch (e) { say(e.message, true); }
  }

  $('dataBtn').onclick = open; document.getElementById('emptyUpload')?.addEventListener('click', open); $('dmClose').onclick = close; $('dmCancel').onclick = reset;
  modal.addEventListener('mousedown', e => { if (e.target === modal) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) close(); });
  drop.onclick = () => file.click();
  file.onchange = () => handle(file.files[0]);
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => handle(e.dataTransfer.files[0]));
  $('curSel').onchange = e => { $('rate').value = e.target.value; };

  $('dmGo').onclick = () => {
    const map = {}; document.querySelectorAll('#mapGrid select').forEach(s => { if (s.value) map[s.dataset.key] = s.value; });
    try {
      const rate = parseFloat($('rate').value) || 1;
      const payload = buildPayload(parsed.rows, map, rate, fileName);
      ingest(payload); close();
      const t = document.getElementById('subbar'); t.dataset.note = `Showing ${fileName}`;
    } catch (e) { say(e.message, true); }
  };
  const tpl = () => {
    const a = h('a', { href: URL.createObjectURL(new Blob([TEMPLATE_CSV], { type: 'text/csv' })), download: 'segmentiq-template.csv' });
    document.body.append(a); a.click(); a.remove();
  };
  $('dmTemplate').onclick = tpl; document.getElementById('emptyTpl')?.addEventListener('click', tpl);
  if (new URLSearchParams(location.search).has('upload')) open();
}
