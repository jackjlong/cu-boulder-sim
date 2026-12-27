"""Gathers what the measuring scripts found into measured.json, the one file that paint.ts reads.
    python3 pack.py survey.json paving.json marks.json low.json traced-out.json"""
import json, sys
import numpy as np
from pathlib import Path

survey, paving, marks, low, traced = [json.load(open(f)) for f in sys.argv[1:6]]
rings = [np.array([q[:2] for q in r]) for r in survey["halls"] if len(r) > 2]
boxes = np.array([[*r.min(0), *r.max(0)] for r in rings])
def to_hall(x, z):
    best = 99.
    for k in np.nonzero((boxes[:, 0] < x + 3) & (boxes[:, 1] < z + 3) & (boxes[:, 2] > x - 3) & (boxes[:, 3] > z - 3))[0]:
        a = rings[k]; b = np.roll(a, -1, 0); d = b - a
        t = np.clip(((x - a[:, 0]) * d[:, 0] + (z - a[:, 1]) * d[:, 1]) / np.maximum(1e-9, (d ** 2).sum(1)), 0, 1)
        best = min(best, np.hypot(a[:, 0] + d[:, 0] * t - x, a[:, 1] + d[:, 1] * t - z).min())
        c = ((a[:, 1] > z) != (b[:, 1] > z)); c[c] = x < d[c, 0] * (z - a[c, 1]) / d[c, 1] + a[c, 0]
        if c.sum() % 2: return 0.
    return best
leeds = lambda x, z: 540 < x < 729 and 243 < z < 441
walls, hedges = [], []
for l in low["lines"]:
    (ax, az), (bx, bz) = l["a"], l["b"]
    mx, mz = (ax + bx) / 2, (az + bz) / 2
    if l["street"] > .2 or leeds(mx, mz): continue
    apart = min(to_hall(ax, az), to_hall(mx, mz), to_hall(bx, bz))
    smooth = l["even"] <= .075 and l["bins"] >= 6 and l["light"] < 1500 and l["long"] >= 3 and .28 <= l["high"][2] <= 2.1
    if smooth and apart > .8 and abs(l["ya"] - l["yb"]) < .3 * l["long"]: walls.append([ax, az, bx, bz, l["ya"], l["yb"], l["foot"], l["walk"]])
    elif l["even"] > .06 and l["even"] < .3 and l["long"] >= 3.4 and .4 < l["high"][1] < 1.7 and l["light"] > 900 and l["walk"] < .3 and apart > .5:
        n = max(2, round(l["long"] / 1.05))
        hedges += [[ax + (bx - ax) * k / (n - 1), az + (bz - az) * k / (n - 1), l["high"][2], .62] for k in range(n)]
# Short ones a car could be are left out, unless they are seat height or go on from another piece.
ends = np.array([[*w[:2], *w[2:4]] for w in walls])
def joined(k):
    a = ends[k]; rest = np.delete(ends, k, 0).reshape(-1, 2)
    return min(np.hypot(*(rest - a[:2]).T).min(), np.hypot(*(rest - a[2:]).T).min()) < 1.1
walls = [w for k, w in enumerate(walls) if np.hypot(w[0] - w[2], w[1] - w[3]) > 5.6 or max(w[4], w[5]) - w[6] < .85 or joined(k)]
shrubs = [[x, z, h, r] for x, z, h, r, light, _ in low["shrubs"] if .45 <= h <= 1.95 and light > 700 and not leeds(x, z) and to_hall(x, z) > .45]
kept = []
for s in shrubs + hedges:
    if all(abs(s[0] - q[0]) > .95 or abs(s[1] - q[1]) > .95 for q in kept[-900:]): kept.append(s)
flights = [f for f in low["flights"] if not leeds(*f["a"]) and .16 < abs(f["high"] - f["low"]) / np.hypot(f["a"][0] - f["b"][0], f["a"][1] - f["b"][1]) < .95]
steps = [[*f["a"], *f["b"], f["high"], f["low"], f["wide"]] for f in flights if to_hall((f["a"][0] + f["b"][0]) / 2, (f["a"][1] + f["b"][1]) / 2) > .6]
print(len(walls), "walls", round(sum(np.hypot(w[0] - w[2], w[1] - w[3]) for w in walls)), "m,", len(shrubs), "shrubs and", len(hedges), "in hedges, kept", len(kept), ",", len(steps), "flights")
# Traced by eye, measured by measure_traced.py. They count even where they touch a hall.
lines = [[*p["a"], *p["b"], p["top"], p["top"], p["foot"], 0, l["wide"]] for l in traced if l["kind"] == "wall" for p in l["pieces"]]
for l in traced:
    if l["kind"] != "hedge": continue
    for p in l["pieces"]:
        (ax, az), (bx, bz) = p["a"], p["b"]; n = max(2, round(np.hypot(bx - ax, bz - az) / (.6 * l["wide"])))
        lines_h = [[ax + (bx - ax) * k / (n - 1), az + (bz - az) * k / (n - 1), p["top"] - p["foot"], l["wide"] * .55] for k in range(n)]
        kept = [s for s in kept if all(np.hypot(s[0] - q[0], s[1] - q[1]) > .8 for q in lines_h)] + lines_h
def off(s):
    for w in lines:
        a, d = np.array(w[:2]), np.array(w[2:4]) - w[:2]; t = np.clip(np.dot(np.array(s[:2]) - a, d) / np.dot(d, d), 0, 1)
        if np.hypot(*(a + d * t - s[:2])) < .6: return False
    return True
kept = [s for s in kept if off(s)]
only = lambda d, keys: {k: d[k] for k in keys}
out = {"about": "Measured by scripts/ground/measure_paving.py, measure_marks.py and measure_low.py from the laser scan of 29 May 2020. Scene metres.",
    "ways": [only(w, ("id", "line", "half", "seen")) for w in paving["ways"]], **only(paving, ("bands", "added", "lawn")), "bars": marks["bars"],
    "lanes": [only(l, ("line", "share", "yellow", "off", "half", "name")) for l in marks["lanes"]], "stalls": [r["lines"] for r in marks["stalls"]], "walls": walls, "traced": lines, "steps": steps, "shrubs": [[round(float(v), 2) for v in s] for s in kept]}
Path(__file__).with_name("measured.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
