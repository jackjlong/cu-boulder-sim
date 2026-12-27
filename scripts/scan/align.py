"""Prove the scan frame against the mapped footprints.

For each big footprint, slide it over the scan's "standing" mask (cells over
2.5 m above ground that are not leaves) and find the offset with the best
overlap. That is scan minus footprint, so the frame shift is its median, negated.
"""
import numpy as np

from concurrent.futures import ProcessPoolExecutor

from common import AREA, WORK, Raster, edge_distance, inside
from sites import footprints


def standing():
    d = np.load(WORK / "rasters.npz")
    r = Raster(AREA, 0.5)
    r.v = ((d["top"] - d["ground"] > 2.5) & (d["low"] - d["ground"] > 2.0) & (d["multi"] < 0.35)).astype(float)
    return r, d["count"] > 0


def offset(ring, mask, reach=4.0):
    xs, zs = np.array(ring).T
    w = mask.window(xs.min() - 6, zs.min() - 6, xs.max() + 6, zs.max() + 6)
    m = mask.v[w]
    x, z = mask.centres()
    x, z = x[w], z[w]
    best = {}

    def score(dx, dz):
        key = (round(dx, 3), round(dz, 3))
        if key not in best:
            ix = inside(x - dx, z - dz, ring)
            d = edge_distance(x - dx, z - dz, ring)
            cover = np.where(ix, np.minimum(1, 0.5 + d), np.maximum(0, 0.5 - d))  # soft edge, half a metre
            near = ix | (d < 6)
            both = (cover * m)[near].sum()
            best[key] = both / (cover[near].sum() + m[near].sum() - both)
        return best[key]

    at = (0.0, 0.0)
    for step in (1.0, 0.5, 0.25, 0.1):
        while True:
            around = [(at[0] + i * step, at[1] + j * step) for i in (-1, 0, 1) for j in (-1, 0, 1)]
            around = [p for p in around if max(map(abs, p)) <= reach]
            top = max(around, key=lambda p: score(*p))
            if score(*top) <= score(*at):
                break
            at = top
    return at, score(*at), score(0.0, 0.0)


def measure(b):
    return (*offset(b["ring"], MASK), b["name"], b["id"], *np.array(b["ring"]).mean(0))


def start():
    global MASK
    MASK, _ = standing()


def main():
    mask, has = standing()
    jobs = []
    for b in footprints():
        if b["area"] < 400 or b.get("district", 1) in (0, -1):
            continue
        r, c, ok = mask.index(*np.array(b["ring"]).mean(0))
        if ok and has[max(0, r - 20) : r + 20, max(0, c - 20) : c + 20].mean() > 0.9:
            jobs.append(b)
    with ProcessPoolExecutor(5, initializer=start) as pool:
        rows = list(pool.map(measure, jobs))
    rows.sort(key=lambda r: -r[1])
    for (dx, dz), hit, before, name, *_ in rows:
        print(f"{dx:6.2f} {dz:6.2f}  overlap {before:.3f} -> {hit:.3f}  {name}")
    good = [r for r in rows if r[1] > 0.7]
    a = np.array([r[0] for r in good])
    mid = np.median(a, 0)
    near = np.hypot(*(a - mid).T) < 1.5
    print(len(good), "good of", len(rows), "median scan minus footprint", mid.round(2), "robust spread", (1.48 * np.median(abs(a - mid), 0)).round(2))
    print("standard error of the median about", (1.25 * a[near].std(0) / np.sqrt(near.sum())).round(3), "from", near.sum())
    at = np.array([r[5:7] for r in good])[near] / 1000
    fit, *_ = np.linalg.lstsq(np.c_[np.ones(len(at)), at], a[near], rcond=None)
    print("drift in m per km, rows x and z, columns dx and dz:", fit[1:].round(2).tolist())


if __name__ == "__main__":
    main()
