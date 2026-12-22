"""Clean transactions -> RFM scores + segments -> compact JSON for the static dashboard.

The browser does the aggregation (so every chart can cross-filter), so we export
customer-level columns plus per-month revenue/order arrays instead of pre-baked totals.
"""
import json
from pathlib import Path
import numpy as np
import pandas as pd

HERE = Path(__file__).parent
OUT = HERE.parent / "site" / "data" / "demo.json"

# ---------- 1. Clean ----------
import sys
# Usage: python analyze.py [path]   (.csv or .xlsx; defaults to transactions.csv)
# Accepts our schema or the UCI "Online Retail II" schema (columns are renamed below).
src = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "transactions.csv"
if src.suffix.lower() in (".xlsx", ".xls"):
    df = pd.concat(pd.read_excel(src, sheet_name=None).values(), ignore_index=True)  # all sheets
else:
    df = pd.read_csv(src)
df = df.rename(columns={"Invoice": "InvoiceNo", "Customer ID": "CustomerID", "Price": "UnitPrice", "Region": "Country"})
df["InvoiceDate"] = pd.to_datetime(df["InvoiceDate"])
print(f"Loaded {src.name}")
raw_rows = len(df)
df = df.dropna(subset=["CustomerID"])
df = df[~df["InvoiceNo"].astype(str).str.startswith("C")]
df = df[(df["Quantity"] > 0) & (df["UnitPrice"] > 0)]
df = df.drop_duplicates()
df["CustomerID"] = df["CustomerID"].astype(int)
df["Revenue"] = df["Quantity"] * df["UnitPrice"]
df["Month"] = df["InvoiceDate"].dt.to_period("M")
print(f"Cleaned {raw_rows:,} -> {len(df):,} rows")

months = pd.period_range(df["Month"].min(), df["Month"].max(), freq="M")
month_idx = {p: i for i, p in enumerate(months)}
snapshot = df["InvoiceDate"].max().normalize() + pd.Timedelta(days=1)

# ---------- 2. RFM ----------
g = df.groupby("CustomerID")
rfm = pd.DataFrame({
    "recency": (snapshot - g["InvoiceDate"].max().dt.normalize()).dt.days,
    "frequency": g["InvoiceNo"].nunique(),
    "monetary": g["Revenue"].sum().round(2),
    "first_month": g["Month"].min().map(month_idx),
    "country": g["Country"].first(),
})
# rank(first) breaks ties so qcut always yields 5 bins on heavily tied data
rfm["R"] = pd.qcut(rfm["recency"].rank(method="first", ascending=False), 5, labels=[1, 2, 3, 4, 5]).astype(int)
rfm["F"] = pd.qcut(rfm["frequency"].rank(method="first"), 5, labels=[1, 2, 3, 4, 5]).astype(int)
rfm["M"] = pd.qcut(rfm["monetary"].rank(method="first"), 5, labels=[1, 2, 3, 4, 5]).astype(int)

SEGMENTS = [
    ("Champions", "#F2611D", "Reward them. Ask for referrals and reviews."),
    ("Loyal", "#FFA45C", "Upsell and enrol in a loyalty tier."),
    ("New", "#5E8C4F", "Onboarding series; push a 2nd purchase within 30 days."),
    ("Promising", "#4B4FA8", "Recommend related products; build the habit."),
    ("At Risk", "#D6336C", "Win-back offer before they slip away."),
    ("Hibernating", "#9A948C", "Low-cost reactivation; otherwise deprioritise."),
]
seg_names = [s[0] for s in SEGMENTS]

def segment(r):
    R, F = r["R"], r["F"]
    if R >= 4 and F >= 4: return "Champions"
    if R >= 3 and F >= 3: return "Loyal"
    if R >= 4 and r["frequency"] == 1: return "New"
    if R >= 3: return "Promising"
    if F >= 3: return "At Risk"
    return "Hibernating"

rfm["segment"] = rfm.apply(segment, axis=1)
print(rfm["segment"].value_counts().to_string())

# ---------- 3. Per-customer monthly arrays ----------
nm = len(months)
rev = df.groupby(["CustomerID", "Month"])["Revenue"].sum().round(0).astype(int)
orders = df.groupby(["CustomerID", "Month"])["InvoiceNo"].nunique()
rev_m = {c: [0] * nm for c in rfm.index}
ord_m = {c: [0] * nm for c in rfm.index}
for (c, p), v in rev.items(): rev_m[c][month_idx[p]] = int(v)
for (c, p), v in orders.items(): ord_m[c][month_idx[p]] = int(v)

countries = sorted(rfm["country"].unique())
rfm = rfm.sort_values("monetary", ascending=False)
ids = rfm.index.tolist()
payload = {
    "meta": {
        "snapshot": str(snapshot.date()),
        "rows": int(len(df)),
        "months": [str(p) for p in months],
    },
    "segments": [{"name": n, "color": c, "action": a} for n, c, a in SEGMENTS],
    "countries": countries,
    "cols": {
        "id": ids,
        "r": rfm["recency"].tolist(),
        "f": rfm["frequency"].tolist(),
        "m": rfm["monetary"].round(0).astype(int).tolist(),
        "rs": rfm["R"].tolist(), "fs": rfm["F"].tolist(), "ms": rfm["M"].tolist(),
        "seg": [seg_names.index(s) for s in rfm["segment"]],
        "ctry": [countries.index(c) for c in rfm["country"]],
        "cohort": rfm["first_month"].tolist(),
        "rev": [rev_m[c] for c in ids],
        "ord": [ord_m[c] for c in ids],
    },
}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(payload, separators=(",", ":")))
print(f"Wrote {OUT} ({OUT.stat().st_size/1024:.0f} KB), {len(ids):,} customers, {nm} months")
