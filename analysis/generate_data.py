"""Generate a realistic synthetic retail transactions CSV.

Swap this out for a real dataset (e.g. UCI Online Retail II) by producing a CSV with
columns: InvoiceNo, CustomerID, InvoiceDate, Quantity, UnitPrice (INR), Region.
"""
import numpy as np
import pandas as pd
from pathlib import Path

rng = np.random.default_rng(42)
N_CUSTOMERS = 3200
START, END = pd.Timestamp("2024-01-01"), pd.Timestamp("2025-12-31")
COUNTRIES = ["Maharashtra", "Karnataka", "Delhi NCR", "Tamil Nadu", "Gujarat", "Telangana", "West Bengal", "Uttar Pradesh"]
C_P = [0.22, 0.16, 0.15, 0.12, 0.10, 0.09, 0.08, 0.08]

# Behaviour archetypes: (share, orders/yr, basket value mean, churn hazard per month)
ARCH = {
    "whale":   (0.06, 14, 3600, 0.01),
    "loyal":   (0.20, 8, 1500, 0.02),
    "casual":  (0.36, 3, 900, 0.06),
    "oneoff":  (0.38, 1, 700, 0.5),
}
names = list(ARCH)
probs = [ARCH[n][0] for n in names]

days_total = (END - START).days
# signups skew earlier + a growth trend
signup_offsets = (rng.beta(1.3, 1.6, N_CUSTOMERS) * (days_total - 5)).astype(int)
rows, inv = [], 100000
for cid in range(12000, 12000 + N_CUSTOMERS):
    a = ARCH[rng.choice(names, p=probs)]
    _, rate, basket, hazard = a
    country = rng.choice(COUNTRIES, p=C_P)
    t = START + pd.Timedelta(days=int(signup_offsets[cid - 12000]))
    first = True
    while t <= END:
        inv += 1
        # seasonality: Nov/Dec boost
        season = 1.35 if t.month in (11, 12) else 1.0
        n_lines = max(1, int(rng.poisson(3)))
        for _ in range(n_lines):
            price = round(float(rng.lognormal(np.log(basket / 3.2), 0.5)), 2)
            qty = int(rng.integers(1, 5))
            rows.append((f"INV{inv}", cid, t.strftime("%Y-%m-%d %H:%M"), qty, round(max(price, 49.0)), country))
        # next order gap
        gap = rng.exponential(365 / (rate * season))
        t = t + pd.Timedelta(days=max(1, gap))
        # churn: monthly hazard converted to per-order hazard
        if not first and rng.random() < hazard * 2.5 * (gap / 30):
            break
        if first and a is ARCH["oneoff"]:
            if rng.random() < 0.75:
                break
        first = False

df = pd.DataFrame(rows, columns=["InvoiceNo", "CustomerID", "InvoiceDate", "Quantity", "UnitPrice", "Region"])
# sprinkle some dirt to mimic real data (cleaning step handles it)
dirt = df.sample(frac=0.01, random_state=1).copy()
dirt["InvoiceNo"] = "C" + dirt["InvoiceNo"]
dirt["Quantity"] = -dirt["Quantity"]
df = pd.concat([df, dirt, df.sample(frac=0.005, random_state=2)], ignore_index=True)
df.loc[df.sample(frac=0.02, random_state=3).index, "CustomerID"] = np.nan

out = Path(__file__).parent / "transactions.csv"
df.to_csv(out, index=False)
print(f"Wrote {len(df):,} rows -> {out}")
