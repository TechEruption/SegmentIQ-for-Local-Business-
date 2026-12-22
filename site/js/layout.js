// Shared header + footer for the marketing pages (landing, pricing, FAQ).
const page = document.body.dataset.page || '';

const header = `
<div class="hdr-in">
  <a class="brand" href="index.html" aria-label="SegmentIQ home"><img class="brand-logo" src="img/logo.png" alt="SegmentIQ"></a>
  <div class="panel">
    <nav class="nav" aria-label="Main">
      <a href="index.html#features">Features</a>
      <a href="index.html#how">How it works</a>
      <a href="index.html#preview">Live preview</a>
      <a href="pricing.html" target="_blank" rel="noopener" class="${page === 'pricing' ? 'on' : ''}">Pricing</a>
    </nav>
    <div class="hdr-cta"><a class="btn btn-ghost btn-sm" href="app.html?upload">Upload data</a><a class="btn btn-primary btn-sm" href="app.html">Open dashboard</a></div>
  </div>
  <button class="hamb" aria-label="Menu" aria-expanded="false"><i></i><i></i><i></i></button>
</div>
<span class="progress"></span>`;

const footer = `
<div class="ft-wrap">
  <div class="ft-row">
    <div class="ft-brand"><a class="brand" href="index.html" aria-label="SegmentIQ home"><img class="brand-logo" src="img/logo-light.png" alt="SegmentIQ"></a><p>Customer segments and retention, in rupees.</p></div>
    <div class="ft-col"><h5>Product</h5><a href="index.html#features">Features</a><a href="index.html#preview">Live preview</a><a href="app.html">Dashboard</a></div>
    <div class="ft-col"><h5>Resources</h5><a href="pricing.html" target="_blank" rel="noopener">Pricing</a><a href="faq.html">FAQ</a><a href="#" id="tpl">CSV template</a></div>
    <a class="btn btn-primary btn-sm ft-btn" href="app.html?upload">Upload your data</a>
  </div>
  <div class="ft-bottom"><span>© 2026 SegmentIQ · Made in India 🇮🇳</span><span class="ft-meta"><i class="chip">₹ INR</i><i class="chip">🔒 Private by design</i><a href="faq.html#privacy">Privacy</a><a href="#top" class="up">Back to top ↑</a></span></div>
</div>`;

const hdr = document.getElementById('hdr'), ftr = document.getElementById('ftr');
if (!hdr.children.length) hdr.innerHTML = header; // the dashboard brings its own header
ftr.innerHTML = footer;

// scroll effect: transparent -> dark glass, shrink, progress line
const onScroll = () => {
  hdr.classList.toggle('scrolled', scrollY > 24);
  const max = document.documentElement.scrollHeight - innerHeight;
  hdr.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
};
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// mobile menu
const hamb = hdr.querySelector('.hamb');
hamb?.addEventListener('click', () => { const o = hdr.classList.toggle('open'); hamb.setAttribute('aria-expanded', o); });
hdr.querySelectorAll('.panel a').forEach(a => a.addEventListener('click', () => hdr.classList.remove('open')));

// CSV template download
document.getElementById('tpl').addEventListener('click', async e => {
  e.preventDefault();
  const { TEMPLATE_CSV } = await import('./importer.js');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([TEMPLATE_CSV], { type: 'text/csv' })), download: 'segmentiq-template.csv' });
  document.body.append(a); a.click(); a.remove();
});
