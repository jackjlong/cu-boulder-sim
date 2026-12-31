"""Heights and plain roofs for the older outlines between campus, Boulder Creek and Baseline Road.
   python scripts/scan/hillHeights.py [OUT.json]

scripts/districts.py took these outlines from OpenStreetMap without a height. This
reads the raw 2020 tiles, as points.py does, and writes hillHeights.json by id:
  [height]                                only the height was clear
  [height, 0]                             flat
  [height, pitch, bearing, x, z]          gable
  [height, pitch, bearing, x, z, half]    hip
The numbers are those of hillRoofs.py, except that the height of the roof counts
from the ground at the walls. A building that is newer than the scan gets a height
from its floors.
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

from common import DATUM, WORK, utm_to_scene
from hillRoofs import DATA, LOW, measure, within

X0, Z0, SHAPE = -680, -700, (1760, 1720)  # A square metre each, z then x.


def corners(b):
    return np.array(b["ring"], float)


def home(b):
    ring = corners(b)
    (x0, z0), (x1, z1) = ring.min(0), ring.max(0)
    x, z = (x0 + x1) / 2, (z0 + z1) / 2
    # South of Colorado Avenue the houses end at 20th Street. Along Baseline Road the nearest rows go on.
    near = -650 < z < 1010 and (x < 460 or z > 880 and x < 1000)
    return near and not b["district"] and not b["name"]


def cut(job):
    """The returns of one tile within three metres of a plan's box, without noise."""
    import laspy

    path, boxes = job
    keep, parts = np.zeros(SHAPE, bool), []
    for x0, z0, x1, z1 in boxes:
        keep[int(z0 - Z0) - 3:int(z1 - Z0) + 4, int(x0 - X0) - 3:int(x1 - X0) + 4] = True
    with laspy.open(path) as tile:
        for c in tile.chunk_iterator(3_000_000):
            x, z = utm_to_scene(np.asarray(c.x), np.asarray(c.y))
            i, j, kind = (z - Z0).astype(int), (x - X0).astype(int), np.asarray(c.classification)
            ok = (i >= 0) & (j >= 0) & (i < SHAPE[0]) & (j < SHAPE[1]) & ~np.isin(kind, (7, 18))
            ok[ok] = keep[i[ok], j[ok]]
            parts.append(np.stack((x, z, np.asarray(c.z) - DATUM, kind), 1)[ok].astype("f4"))
    return np.concatenate(parts)


def smooth(p):
    """Heights of the square metres whose returns lie in one plane, as a roof's do. Those of a crown spread out."""
    cell = np.floor(p[:, 0]) * 1e5 + np.floor(p[:, 1])
    p = p[np.argsort(cell, kind="stable")]
    tops = []
    for q in np.split(p, np.flatnonzero(np.diff(np.sort(cell))) + 1):
        if len(q) < 5:
            continue
        a = np.c_[q[:, :2] - q[:, :2].mean(0), np.ones(len(q))]
        c = np.linalg.lstsq(a, q[:, 2], rcond=None)[0]
        if np.abs(q[:, 2] - a @ c).mean() < 0.09 and np.hypot(*c[:2]) < 1.4:
            tops.append(c[2])
    return np.array(tops)


def roof(job):
    b, p = job
    ring, guess = corners(b), [round(b["levels"] * 3.1 + 2, 2)]
    low = p[p[:, 3] == 2]
    if len(low) < 20:
        return guess
    # The ground at each corner, then the grade as in hillHomes.ts.
    y = [np.median(low[np.argsort(np.hypot(*(low[:, :2] - c).T))[:12], 2]) for c in ring]
    grade = max((min(y) + max(y)) / 2, max(y) - 0.85)
    p = p[within(ring, p[:, :2]), :3]
    high = p[p[:, 2] > grade + LOW]
    tops = smooth(high) - grade
    # An outline that is partly open ground is newer than the scan, which saw what stood there before.
    seen, all_ = (len(np.unique(np.floor(q[:, :2]), axis=0)) for q in (high, p))
    if seen < 0.88 * all_ or len(tops) < 12 or np.percentile(tops, 97) < 3:
        return guess
    # A plain roof may carry a taller stair or chimney, so it is held against the middle as well.
    for height in np.percentile(tops, (97, 50)):
        fit = measure(ring, p, grade, height)[0]
        if fit:
            return [round(fit[0] - grade, 2), *(fit[1:] or [0])]
    return [round(float(np.percentile(tops, 97)), 2)]


if __name__ == "__main__":
    plans = [b for b in json.loads((DATA / "sites.json").read_text()) if home(b)]
    boxes = [(*corners(b).min(0), *corners(b).max(0)) for b in plans]
    with ProcessPoolExecutor(4) as pool:
        cloud = np.concatenate(list(pool.map(cut, [(p, boxes) for p in sorted((WORK / "raw").glob("w*.laz"))])))
        cloud = cloud[np.argsort(cloud[:, 0])].astype(float)
        jobs = []
        for b, (x0, z0, x1, z1) in zip(plans, boxes):
            p = cloud[slice(*np.searchsorted(cloud[:, 0], (x0 - 3, x1 + 3)))]
            jobs.append((b, p[(p[:, 1] > z0 - 3) & (p[:, 1] < z1 + 3)]))
        roofs = dict(zip([str(b["id"]) for b in plans], pool.map(roof, jobs, chunksize=8)))
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else DATA / "hillHeights.json"
    out.write_text("{\n" + ",\n".join(f"{json.dumps(k)}:{json.dumps(v, separators=(',', ':'))}" for k, v in roofs.items()) + "\n}\n")
    kinds = [{1: "height only", 2: "flat", 5: "gable", 6: "hip"}[len(r)] for r in roofs.values()]
    print(len(roofs), "homes:", {k: kinds.count(k) for k in sorted(set(kinds))})
