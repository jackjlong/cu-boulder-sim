"""Measure where the crown of each tree begins, from the 2020 laser scan.
   python scripts/scan/treeBases.py hill/cloud.npy campus/*.npz

Points are those of hillCloud.py and points.py. Trees are the drawn ones, src/ground/trees.json and then
hillCanopy.json, and none is moved. Writes src/ground/treeBases.json: one number for each tree in that order,
the height in decimetres below which a twentieth of its leaves hang, or 0 where the scan does not say. Run it again
after the trees change.

The laser comes from above and the upper leaves hide the lower ones. So a layer is judged by the share of the pulses
that got down to it and stopped there, not by its number of returns. A crown begins above the lowest metre that lets
nearly all of them through.
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[2]
STEP = 0.5  # Height of a layer.
TRUNK = 0.55  # Closer returns are the trunk.
WIDEST = 4.5
CLEAR = 0.22  # A layer this much thinner than the crown is open air under it.
LEAST = 100  # Returns from the tree.


def trees():
    packed = json.loads((ROOT / "src/ground/trees.json").read_text()) + json.loads(
        (ROOT / "data/processed/boulder/districts/hillCanopy.json").read_text())
    return np.array(packed, float).reshape(-1, 5)


def clouds(paths):
    """Returns as x, z, height and whether it is ground."""
    for path in paths:
        if path.endswith(".npy"):
            c = np.load(path)
            keep = np.isin(c[:, 4], (1, 2))
            yield c[keep][:, :3].astype(np.float32), c[keep, 4] == 2
        else:
            c = np.load(path)
            keep = np.isin(c["cls"], (1, 2))
            yield np.stack([c["x"][keep], c["z"][keep], c["y"][keep]], 1), c["cls"][keep] == 2


def near(paths, at, radius):
    """The returns that belong to each tree: those closer to it than to any other, for the size of its crown."""
    index = cKDTree(at)
    rows, points, floor = [], [], []
    # A coarse look first, in squares of 2 m. Most of a campus is not under a tree.
    x, z = np.mgrid[-1200:1100:2, -800:1200:2] + 1
    close = index.query(np.stack([x.ravel(), z.ravel()], 1), distance_upper_bound=WIDEST + 1.5, workers=2)[0].reshape(x.shape) < np.inf
    for p, low in clouds(paths):
        p_near = close[((p[:, 0] + 1200) / 2).astype(int), ((p[:, 1] + 800) / 2).astype(int)]
        p, low = p[p_near], low[p_near]
        d, k = index.query(p[:, :2], k=4, distance_upper_bound=WIDEST, workers=2)
        share = np.where(np.isfinite(d), d / radius[np.minimum(k, len(at) - 1)], np.inf)
        best = share.argmin(1)
        row = np.arange(len(p))
        ok = (share[row, best] < 0.95) & ((d[row, best] > TRUNK) | low)
        rows.append(k[row, best][ok]), points.append(p[ok]), floor.append(low[ok])
    rows, points, floor = map(np.concatenate, (rows, points, floor))
    order = np.argsort(rows, kind="stable")
    ends = np.searchsorted(rows[order], np.arange(len(at) + 1))
    return points[order], floor[order], ends


def base(at, height, p, low):
    """Height of the crown's foot over the ground at the trunk, or why there is none."""
    ground = p[low]
    if len(ground) < 12:
        return "no ground"
    # A plane, because many trees stand on a bank.
    flat = np.c_[ground[:, :2] - at, np.ones(len(ground))]
    plane = np.linalg.lstsq(flat, ground[:, 2], rcond=None)[0]
    if np.hypot(*plane[:2]) > 0.6:
        return "no ground"
    y = p[~low]
    y = y[:, 2] - np.c_[y[:, :2] - at, np.ones(len(y))] @ plane
    y = y[(y > 0.3) & (y < 34)]
    if (y > 1).sum() < LEAST:
        return "few returns"
    top, high, foot = np.percentile(y[y > 1], (99, 90, 10))
    if not 0.7 * height < top < 1.3 * height:
        return "other height"
    if high - foot < 0.2 * top:
        return "a sheet"
    count = np.histogram(y, np.arange(0, 36, STEP))[0].astype(float)
    reached = len(ground) + np.cumsum(count)
    leaves = -np.log(np.maximum(1 - count / reached, 1e-3)) / STEP
    leaves = np.convolve(leaves, [0.25, 0.5, 0.25], "same")
    middle, upper = int(np.percentile(y[y > 1], 35) / STEP), int(np.percentile(y[y > 1], 85) / STEP)
    if upper <= middle:
        return "a sheet"
    thin = leaves < CLEAR * leaves[middle : upper + 1].mean()
    foot = next((k for k in range(middle, 1, -1) if thin[k] and thin[k - 1]), None)
    if foot is None:
        return "leaves to the ground"
    crown = leaves[foot + 1 : int(top / STEP) + 1]
    share = np.cumsum(crown) / crown.sum()
    at5 = np.interp(0.05, np.r_[0, share], np.arange(len(share) + 1))
    return (foot + 1 + at5) * STEP


if __name__ == "__main__":
    t = trees()
    at, height, radius = t[:, :2] / 10, t[:, 2] / 10, np.maximum(t[:, 3] / 10, 1)
    points, low, ends = near(sys.argv[1:], at, radius)
    out, why = [], {}
    for i in range(len(t)):
        a, b = ends[i], ends[i + 1]
        found = base(at[i], height[i], points[a:b], low[a:b]) if b - a > LEAST and height[i] >= 5 else "small or unseen"
        name = found if isinstance(found, str) else "measured"
        why[name] = why.get(name, 0) + 1
        out.append(0 if isinstance(found, str) else round(float(found) * 10))
    # The sums of the places show whether the trees have changed since.
    data = {"sums": [int(t[:, 0].sum()), int(t[:, 1].sum())], "bases": out}
    (ROOT / "src/ground/treeBases.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(why)
