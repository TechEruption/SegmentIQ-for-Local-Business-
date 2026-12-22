# Retail Customer Intelligence — RFM & Cohort dashboard

A Power BI–style, fully static dashboard. Python prepares the sample data (or the browser imports yours); the browser does all
aggregation, so every chart cross-filters every other chart. No backend, no build step.

```
analysis/generate_data.py  → analysis/transactions.csv   (synthetic; swap for a real dataset)
analysis/analyze.py        → site/data/demo.json    (clean → RFM scores → segments)
site/                      → static dashboard (HTML + CSS + vanilla JS modules, no dependencies)
```

## Pages
- `site/index.html`: 3D landing page (hero, features, how it works, dark auto-scrolling live preview). The header's **Pricing** link opens `pricing.html` in a new tab.
- `site/pricing.html`, `site/faq.html`: INR pricing (demo) and FAQ. Header and footer are shared via `js/layout.js`; the footer also has quick FAQs.
- `site/app.html`: the dashboard. It starts **empty** and only shows data you upload (CSV, TSV, Excel, JSON) via `js/importer.js`.
- `site/preview.html`: the sample-data dashboard that auto-scrolls inside the landing page's laptop frame (not linked anywhere else, `noindex`).

## Run it
```powershell
python analysis/generate_data.py            # optional: regenerate the INR sample data
python analysis/analyze.py                  # -> site/data/demo.json
python -m http.server 8000 --directory site # then open http://localhost:8000
```
(Opening `index.html` directly won't work: browsers block `fetch` on `file://`.)

## Use your own data
Easiest: open the dashboard and click **Upload data**. Needed: customer ID, order date, and an amount (or unit price, optionally with quantity). Order ID and region are optional. A CSV template is in the upload window.
Offline alternative: `python analysis/analyze.py path/to/file.xlsx`.

## Deploy on Netlify
Drag the repo's `site/` folder into Netlify Drop, or connect the repo: `netlify.toml`
already sets `publish = "site"` with no build command.

## How it works
- **RFM:** Recency (days since last order), Frequency (distinct orders), Monetary (total spend), each scored 1–5 by quintile; rules map scores to six segments.
- **Cohorts:** customers grouped by first-purchase month; retention = share of the cohort ordering again k months later.
- **Interactivity:** click segments, months, countries, cohort rows or RFM cells; the filter pane and chips stay in sync. Segments are scored as of the snapshot date, so period filters change revenue/activity, not membership.
- Insights are generated from the filtered data; the seasonality tip is written for this dataset's Nov–Dec peak, so reword it for other data.

## Orders by email
On `pricing.html`, choosing Growth or Scale opens an order form (plan, monthly/yearly, GST, customer details). **Pay by mail** opens a pre-filled `mailto:` email to the address set in `site/js/checkout.js` (`TO`); **Open in Gmail** and **Copy details** are fallbacks. There is no backend and no card data is collected; the customer sends the email and you reply with an invoice and payment details.
