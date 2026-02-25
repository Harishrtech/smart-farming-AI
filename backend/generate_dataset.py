"""
generate_dataset.py – Generate a realistic synthetic crop dataset.

Run this if you don't have a real dataset:
    python generate_dataset.py

It produces crop_dataset.csv with 2200 rows based on agronomic knowledge.
"""

import numpy as np
import pandas as pd

rng = np.random.RandomState(42)

# Each crop: (N_mean, N_std, P_mean, P_std, K_mean, K_std,
#             temp_mean, temp_std, hum_mean, hum_std,
#             ph_mean, ph_std, rain_mean, rain_std, count)
CROP_PROFILES = {
    "rice":        (80, 10,  45, 8,  40, 8,  24, 2,  82, 5,  6.0, 0.4, 200, 30, 100),
    "maize":       (78, 12,  48, 9,  20, 6,  22, 3,  65, 8,  6.0, 0.4, 100, 20, 100),
    "chickpea":    (40,  8,  68,10,  79,10,  18, 3,  16, 4,  7.1, 0.3,  70, 15, 100),
    "kidneybeans": (20,  5,  67, 9,  20, 5,  20, 2,  21, 4,  5.8, 0.3,  95, 18, 100),
    "pigeonpeas":  (20,  5,  68,10,  20, 5,  28, 2,  48, 6,  6.0, 0.4, 150, 25, 100),
    "mothbeans":   (21,  5,  48, 8,  20, 5,  30, 3,  51, 7,  6.9, 0.4,  50, 12, 100),
    "mungbean":    (20,  5,  48, 8,  19, 5,  29, 2,  85, 6,  6.8, 0.4,  45, 10, 100),
    "blackgram":   (40,  8,  68, 9,  19, 5,  30, 2,  65, 7,  7.0, 0.4,  65, 12, 100),
    "lentil":      (18,  4,  68, 9,  19, 5,  18, 2,  65, 7,  6.9, 0.3,  45,  9, 100),
    "pomegranate": (18,  4,  18, 5,  40, 7,  22, 2,  90, 5,  6.5, 0.4, 105, 20, 100),
    "banana":      (100,15,  82,12, 50,10,  27, 2,  80, 5,  5.8, 0.3, 105, 18, 100),
    "mango":       (20,  5,  27, 6,  30, 6,  32, 2,  50, 7,  6.0, 0.3,  95, 18, 100),
    "grapes":      (23,  5,  23, 5,  23, 5,  24, 2,  82, 6,  6.0, 0.3,  68, 14, 100),
    "watermelon":  (99, 12,  17, 5,  50, 9,  28, 2,  86, 5,  6.5, 0.3,  50, 10, 100),
    "muskmelon":   (100,12,  17, 5,  50, 9,  30, 2,  92, 5,  6.5, 0.3,  25,  8, 100),
    "apple":       (21,  5,  134,15, 199,20, 22, 2,  92, 5,  5.9, 0.3, 112, 20, 100),
    "orange":      (20,  5,  16, 5,  10, 4,  23, 2,  92, 5,  7.0, 0.3, 110, 20, 100),
    "papaya":      (50, 10,  59, 9,  50, 9,  34, 2,  92, 5,  6.5, 0.3, 140, 22, 100),
    "coconut":     (22,  5,  16, 4,  30, 6,  27, 2,  94, 4,  5.8, 0.3, 175, 25, 100),
    "cotton":      (118,15,  46, 8,  19, 5,  24, 2,  79, 6,  6.8, 0.3,  80, 15, 100),
    "jute":        (78, 10,  46, 8,  40, 8,  25, 2,  80, 5,  6.5, 0.3, 175, 28, 100),
    "coffee":      (101,13,  28, 6,  29, 6,  26, 2,  58, 7,  6.5, 0.3, 200, 30, 100),
}

rows = []
for crop, (nm, ns, pm, ps, km, ks, tm, ts, hm, hs, phm, phs, rm, rs, n) in CROP_PROFILES.items():
    for _ in range(n):
        rows.append({
            "N":           max(0, rng.normal(nm, ns)),
            "P":           max(0, rng.normal(pm, ps)),
            "K":           max(0, rng.normal(km, ks)),
            "temperature": max(-5, rng.normal(tm, ts)),
            "humidity":    np.clip(rng.normal(hm, hs), 0, 100),
            "ph":          np.clip(rng.normal(phm, phs), 0, 14),
            "rainfall":    max(0, rng.normal(rm, rs)),
            "label":       crop,
        })

df = pd.DataFrame(rows).round(2)
df = df.sample(frac=1, random_state=42).reset_index(drop=True)
df.to_csv("crop_dataset.csv", index=False)
print(f"Dataset saved: crop_dataset.csv  ({len(df)} rows, {df['label'].nunique()} crops)")
print(df["label"].value_counts().to_string())
