"""Measure plain roofs on the Hill from the 2020 USGS 3DEP laser scan.
   python scripts/scan/hillRoofs.py CLOUD.npy [OUT.json]

CLOUD holds x, z, y, intensity and class in game metres. Each surveyed plan is
tried with a flat roof, a gable along either axis and a hip. Only a clear winner
that explains most of the plan is written, by building id, as
  [top]                                   flat
  [top, pitch, bearing, x, z]             gable
  [top, pitch, bearing, x, z, half]       hip, whose ridge is 2 * half long
`top` is the game elevation of the ridge, `pitch` is rise over run and (x, z) is
the middle of the ridge. `bearing` is the ridge in degrees from +x to +z. So
  y = top - pitch * max(across, along - half)
where across and along are the distances from (x, z) square to the ridge and
along it. A gable has no `along` term.
"""
import gzip
import json
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np

DATA = Path(__file__).resolve().parents[2] / "data/processed/boulder/districts"
NEAR = 0.2  # A return this close to the model, up or down, supports it.
COVER = 0.55  # Share of the plan that has to be supported.
MARGIN = 0.05  # Lead over the next kind of roof.
SLIGHT = 0.12  # A shallower slope is more likely two flat roofs at different heights.
LOW = 1.6  # Lowest believable roof above the ground.
AGREE = 2.5  # Furthest the top may be from the City's own height for the building.
CELL = 0.5


def load_ground():
    """The two-metre ground baked by hill.py."""
    raw = np.frombuffer(gzip.decompress((DATA / "hill.bin.gz").read_bytes()), "<i2")
    grid = np.cumsum(raw.reshape(1537, 441), axis=1) / 100

    def at(x, z):
        u = np.clip((x + 1280) / 2, 0, 439.999)
        v = np.clip((z + 1216) / 2, 0, 1535.999)
        i, j = u.astype(int), v.astype(int)
        f, g = u - i, v - j
        return (grid[j, i] * (1 - f) + grid[j, i + 1] * f) * (1 - g) + (grid[j + 1, i] * (1 - f) + grid[j + 1, i + 1] * f) * g

    return at


def within(ring, p, inset=0.3):
    """Points inside the plan and clear of its walls."""
    odd, clear = np.zeros(len(p), bool), np.ones(len(p), bool)
    for a, b in zip(ring, np.roll(ring, -1, axis=0)):
        d, q = b - a, p - a
        t = np.clip(q @ d / max(d @ d, 1e-9), 0, 1)
        clear &= np.hypot(*(q - t[:, None] * d).T) > inset
        if a[1] != b[1]:
            odd ^= ((a[1] > p[:, 1]) != (b[1] > p[:, 1])) & (q[:, 0] < d[0] * q[:, 1] / d[1])
    return odd & clear


def box(ring):
    """Middle, axes and spans of the plan's box, narrow side first, as in hillHomes.ts."""
    x, z = ring.T
    if x @ np.roll(z, -1) < z @ np.roll(x, -1):
        ring = ring[::-1]
    edges = np.roll(ring, -1, axis=0) - ring
    a = edges[np.argmax(np.hypot(*edges.T))]
    a = a / np.hypot(*a)
    axes = np.array([a, [-a[1], a[0]]])
    low, high = (ring @ axes.T).min(0), (ring @ axes.T).max(0)
    order = np.argsort(high - low, kind="stable")
    return ((low + high) / 2)[order], axes[order], (high - low)[order]


def drop(p, roof):
    """How far the slope has fallen below the ridge, per unit of pitch, and which end it faces."""
    across, along = np.abs(p[:, 0] - roof[2]), np.abs(p[:, 1] - roof[3]) - roof[4]
    return np.maximum(across, along), along > across


def vote(p, y, w, roof, pitches):
    """The pitch and top that the most returns agree on. Trees and porches lose
    the vote instead of dragging an average."""
    d, best = drop(p, roof)[0], (0, 0, 0)
    for pitch in pitches:
        top = y + pitch * d
        floor = top.min()
        votes = np.bincount(((top - floor) / 0.1).astype(int), w, minlength=4)
        band = np.convolve(votes, np.ones(4), "valid")
        k = band.argmax()
        best = max(best, (band[k], floor + k * 0.1 + 0.2, pitch))
    return best[0], (best[1], best[2], *roof[2:])


def settle(p, y, w, roof):
    """Least squares on the returns near the roof, sliding the ridge as well."""
    for _ in range(6):
        d, end = drop(p, roof)
        near = np.abs(y - roof[0] + roof[1] * d) < NEAR
        side = np.sign(p - roof[2:4])
        # Unknowns: top, pitch, then pitch times the ridge's place and half length.
        a = np.stack([end * 0 + 1, -np.where(end, side[:, 1] * p[:, 1], side[:, 0] * p[:, 0]),
                      side[:, 0] * ~end, side[:, 1] * end, end * 1], 1)[near]
        use = [0, 1, 2] + ([3, 4] if end[near].any() else [])
        root = np.sqrt(w[near])[:, None]
        if near.sum() < 20 or roof[1] == 0:
            return (np.average(y[near], weights=w[near]), 0, *roof[2:]) if near.any() else roof
        got = np.zeros(5)
        got[use] = np.linalg.lstsq(a[:, use] * root, y[near] * root[:, 0], rcond=None)[0]
        if got[1] < 0.05:
            return roof
        middle, half = got[2:4] / got[1], got[4] / got[1]
        roof = (got[0], got[1], middle[0], *((middle[1], max(0, half)) if len(use) > 3 else roof[3:]))
    return roof


def measure(ring, points, grade, height):
    """The packed roof, or None, with the kind tried and its cover, lead and spread."""
    points = points[within(ring, points[:, :2])]
    middle, axes, span = box(ring)
    lo, hi = ring.min(0), ring.max(0)
    grid = np.stack(np.meshgrid(*(np.arange(a, b, CELL) + CELL / 2 for a, b in zip(lo, hi))), -1).reshape(-1, 2)
    base = grade + LOW
    up = points[:, 2] > base
    if up.sum() < 60 or span[0] < 2.5:
        return None, "sparse", 0, 0, 0
    # Each half-metre cell has one vote, however many passes crossed it.
    key = ((points[:, :2] - lo) / CELL).astype(int) @ [1, 100000]
    _, back, count = np.unique(key, return_inverse=True, return_counts=True)
    cells = max(count.size, within(ring, grid).sum())
    w, y = 1 / count[back][up], points[up, 2]
    pitches = np.arange(0.1, 1.3, 0.04)
    place = points[up, :2] @ axes.T - middle
    tries = []
    for kind, turn in ("flat", 1), ("gable", 1), ("cross", -1), ("hip", 1), ("cross hip", -1):
        p, wide, long = place[:, ::turn], *(span[::turn] / 2)
        if kind == "flat":
            roof = vote(p, y, w, (0, 0, 0, 0, 99), [0])[1]
        elif "hip" not in kind:
            roof = max(vote(p, y, w, (0, 0, c, 0, 99), pitches) for c in np.arange(-0.4, 0.41, 0.1) * wide)[1]
        else:
            start = tries[-2][1]
            roof = max(vote(p, y, w, (0, 0, start[2], 0, half), pitches) for half in np.arange(0, long, 1))[1]
        roof = settle(p, y, w, roof)
        miss = y - roof[0] + roof[1] * drop(p, roof)[0]
        near = np.abs(miss) < NEAR
        spread = np.sqrt(np.average(miss[near] ** 2, weights=w[near])) if near.any() else 1
        crest = drop(p, roof)[0] < 1
        ridge = w[near & crest].sum() / max(w[crest].sum(), 1)
        tries.append((w[near].sum() / cells, roof, kind, turn, spread, ridge))
    # A richer shape has to earn its place, and the two gables must not tie.
    best = max(t[0] for t in tries)
    cover, roof, kind, turn, spread, ridge = next(t for t in tries if t[0] > best - MARGIN)
    lead = cover - max([t[0] for t in tries if t[3] != turn and t[2] != "cross hip"] + [0]) if roof[1] else cover
    corners = (ring @ axes.T - middle)[:, ::turn]
    eaves = roof[0] - roof[1] * drop(corners, roof)[0]
    inside = abs(roof[2]) < span[::turn][0] / 2 and abs(roof[3]) < span[::turn][1] / 2
    # The ridge itself has to be seen, and an L or a stepped block is no plain roof.
    if ridge < 0.5 or abs(roof[0] - grade - height) > AGREE:
        return None, kind, cover, lead, spread
    if cover < COVER or lead < MARGIN or eaves.min() < base or 0 < roof[1] < SLIGHT or not inside:
        return None, kind, cover, lead, spread
    if not roof[1]:
        return [round(float(roof[0]), 2)], kind, cover, lead, spread
    ridge = axes[::turn][1]
    x, z = (middle + np.array(roof[2:4])[::turn]) @ axes
    bearing = round(float(np.degrees(np.arctan2(ridge[1], ridge[0]))), 1) % 180
    packed = [round(float(v), 2) for v in (roof[0], roof[1], bearing, x, z, roof[4])]
    return packed if "hip" in kind else packed[:5], kind, cover, lead, spread


def survey(cloud):
    """Every Hill building as measure() wants it, with noise left out."""
    cloud, ground = np.load(cloud, mmap_mode="r"), load_ground()
    cloud = np.asarray(cloud[np.argsort(cloud[:, 0])][:, [0, 1, 2, 4]])
    cloud = cloud[~np.isin(cloud[:, 3], (7, 18))]
    for site in json.loads((DATA / "hill.json").read_text()):
        ring = np.array(site["ring"], float)
        (x0, z0), (x1, z1) = ring.min(0), ring.max(0)
        part = cloud[slice(*np.searchsorted(cloud[:, 0], (x0, x1)))]
        part = part[(part[:, 1] > z0) & (part[:, 1] < z1), :3].astype(float)
        yield site["id"], (ring, part, float(np.median(ground(*ring.T))), site["height"])


if __name__ == "__main__":
    ids, plans = zip(*survey(sys.argv[1]))
    with Pool(4) as pool:
        found = pool.starmap(measure, plans, 16)
    roofs = {str(i): f[0] for i, f in zip(ids, found) if f[0]}
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else DATA / "hillRoofs.json"
    out.write_text("{\n" + ",\n".join(f"{json.dumps(k)}:{json.dumps(v, separators=(',', ':'))}" for k, v in roofs.items()) + "\n}\n")
    kinds = [{1: "flat", 5: "gable", 6: "hip"}[len(r)] for r in roofs.values()]
    print(f"{len(roofs)} of {len(ids)} roofs:", {k: kinds.count(k) for k in sorted(set(kinds))})
