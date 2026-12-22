// Pricing -> order form -> "Pay by mail". There is no backend: the order is composed as an email
// (mailto: or Gmail compose) that the customer sends themselves. No card details are collected.
const TO = 'soumabha015@gmail.com';
const PLANS = { growth: { name: 'Growth', m: 799, y: 7668 }, scale: { name: 'Scale', m: 2499, y: 23988 } };
const GST = 0.18;
const $ = id => document.getElementById(id);
const modal = $('ck'), form = $('ckForm');
const st = { plan: 'growth', bill: 'm' };
const inr = n => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const val = n => (form.elements[n].value || '').trim();

function totals() { const sub = PLANS[st.plan][st.bill], gst = +(sub * GST).toFixed(2); return { sub, gst, total: +(sub + gst).toFixed(2) }; }

function message() {
  const p = PLANS[st.plan], t = totals(), yearly = st.bill === 'y';
  const lines = [
    'Hello SegmentIQ team,', '', 'I would like to order the plan below and pay by email / invoice.', '',
    'PLAN',
    `Plan: ${p.name}`, `Billing: ${yearly ? 'Yearly (billed once a year)' : 'Monthly'}`,
    `Subtotal: ${inr(t.sub)}`, `GST (18%): ${inr(t.gst)}`, `Total payable: ${inr(t.total)}`, '',
    'CUSTOMER DETAILS',
    `Name: ${val('name')}`, `Email: ${val('email')}`, `Phone: ${val('phone')}`,
    `Company: ${val('company') || '-'}`, `GSTIN: ${val('gstin').toUpperCase() || '-'}`, `City, state: ${val('city') || '-'}`,
    `Team size: ${val('team')}`, `Notes: ${val('notes') || '-'}`, '',
    'Please send me an invoice and payment instructions (UPI / bank transfer).', '', 'Thank you,', val('name'),
  ];
  return { subject: `SegmentIQ order: ${p.name} (${yearly ? 'Yearly' : 'Monthly'}) - ${val('name') || 'new customer'}`, body: lines.join('\n') };
}

function sync() {
  const p = PLANS[st.plan], t = totals(), yearly = st.bill === 'y';
  $('ckName').textContent = `${p.name} · ${yearly ? 'yearly' : 'monthly'}`;
  $('ckSub').textContent = inr(t.sub); $('ckGst').textContent = inr(t.gst); $('ckTot').textContent = inr(t.total);
  $('ckNote').textContent = yearly ? `Billed once a year (about ${inr(t.sub / 12)} a month). You save 20%.` : 'Billed monthly. Cancel any time.';
  document.querySelectorAll('#ckPlans button').forEach(b => b.classList.toggle('on', b.dataset.p === st.plan));
  document.querySelectorAll('#ckBill button').forEach(b => b.classList.toggle('on', b.dataset.b === st.bill));
  const { subject, body } = message();
  $('ckMail').href = `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body).replace(/%0A/g, '%0D%0A')}`;
  $('ckGmail').href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(TO)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function validate() {
  const bad = [];
  for (const el of form.elements) {
    if (!el.name) continue;
    let ok = el.checkValidity();
    if (el.name === 'phone' && ok) ok = val('phone').replace(/\D/g, '').length >= 10;
    if (el.name === 'gstin' && val('gstin') && !/^[0-9A-Z]{15}$/.test(val('gstin').toUpperCase())) ok = false;
    el.classList.toggle('bad', !ok); if (!ok) bad.push(el);
  }
  const err = $('ckErr');
  err.hidden = !bad.length;
  if (bad.length) {
    const n = bad[0].name;
    err.textContent = n === 'ok' ? 'Please tick the consent box.' : n === 'phone' ? 'Enter a valid phone number (at least 10 digits).' : n === 'gstin' ? 'GSTIN should be 15 letters/digits, or leave it empty.' : 'Please fill in the highlighted fields.';
    bad[0].focus();
  }
  return !bad.length;
}

function open(plan) {
  st.plan = plan; st.bill = document.querySelector('#billing button.on')?.dataset.m === 'y' ? 'y' : 'm';
  $('ckDone').hidden = true; $('ckErr').hidden = true; sync();
  modal.hidden = false; document.body.style.overflow = 'hidden'; form.elements.name.focus();
}
const close = () => { modal.hidden = true; document.body.style.overflow = ''; };

document.querySelectorAll('[data-plan]').forEach(b => b.addEventListener('click', () => open(b.dataset.plan)));
$('ckClose').addEventListener('click', close);
modal.addEventListener('mousedown', e => { if (e.target === modal) close(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) close(); });
$('ckPlans').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.plan = b.dataset.p; sync(); } });
$('ckBill').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.bill = b.dataset.b; sync(); } });
form.addEventListener('input', sync);
form.addEventListener('submit', e => e.preventDefault());

for (const id of ['ckMail', 'ckGmail']) $(id).addEventListener('click', e => {
  sync();
  if (!validate()) { e.preventDefault(); return; }
  $('ckDone').hidden = false;
});
$('ckCopy').addEventListener('click', async () => {
  if (!validate()) return;
  const { subject, body } = message(), text = `To: ${TO}\nSubject: ${subject}\n\n${body}`;
  try { await navigator.clipboard.writeText(text); } catch { const t = Object.assign(document.createElement('textarea'), { value: text }); document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
  $('ckCopy').textContent = 'Copied ✓'; setTimeout(() => { $('ckCopy').textContent = 'Copy details'; }, 2000);
});
