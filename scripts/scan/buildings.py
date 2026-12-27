"""Measure every CU building footprint: ground, eaves, ridge, top and roof planes.

python buildings.py [name part ...]   writes scan/buildings.json (or prints the picked ones)

Heights are scene y in metres. A roof plane is y = level + east * (x - cx) + south * (z - cz).
`fall` is the compass bearing the roof falls toward, 0 north and 90 east.
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

from common import AREA, OUT, WORK, Raster, box_filter, edge_distance, inside, label, load_points, ring_area
from sites import cu_buildings, footprints

STEP = 0.5
STAND = 1.8  # a roof stands at least this far above the ground


def smooth3(a):
    p = np.pad(a, 1, mode="edge")
    return sum(p[1 + i : p.shape[0] - 1 + i, 1 + j : p.shape[1] - 1 + j] for i in (-1, 0, 1) for j in (-1, 0, 1))


def local_planes(h):
    """Slope east, slope south and misfit of the best plane through each 3 by 3 block."""
    p = np.pad(h, 1, constant_values=np.nan)
    s = lambda i, j: p[1 + i : p.shape[0] - 1 + i, 1 + j : p.shape[1] - 1 + j]
    block = {(i, j): s(i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)}
    mean = sum(block.values()) / 9
    gx = sum(j * v for (i, j), v in block.items()) / 6
    gz = sum(i * v for (i, j), v in block.items()) / 6
    miss = np.sqrt(sum((v - mean - j * gx - i * gz) ** 2 for (i, j), v in block.items()) / 9)
    return gx / STEP, gz / STEP, miss


def fit(x, z, y):
    a = np.c_[np.ones(len(x)), x, z]
    keep = np.ones(len(x), bool)
    for _ in range(4):
        k, *_ = np.linalg.lstsq(a[keep], y[keep], rcond=None)
        e = y - a @ k
        spread = max(0.03, 1.48 * np.median(abs(e[keep])))
        keep = abs(e) < 2.5 * spread
    return k, float(np.sqrt(np.mean(e[keep] ** 2)))


def outline(mask):
    """Outer edge of a region as cell-corner points, thinned to about half a cell."""
    m = np.pad(mask, 1)
    nxt = {}
    for dr, dc, a, b in ((-1, 0, (0, 0), (0, 1)), (0, 1, (0, 1), (1, 1)), (1, 0, (1, 1), (1, 0)), (0, -1, (1, 0), (0, 0))):
        for r, c in zip(*np.nonzero(m & ~np.roll(m, (-dr, -dc), (0, 1)))):
            nxt.setdefault((r + a[0], c + a[1]), []).append((r + b[0], c + b[1]))
    loops = []
    while nxt:
        start = at = next(iter(nxt))
        loop, came = [], None
        while True:
            ways = nxt[at]
            # At a pinch point turn right, which keeps to the outside.
            if len(ways) > 1 and came:
                turn = lambda w: (came[1] * (w[0] - at[0]) - came[0] * (w[1] - at[1]))
                ways.sort(key=turn)
            to = ways.pop()
            if not ways:
                del nxt[at]
            loop.append(at)
            came = (to[0] - at[0], to[1] - at[1])
            at = to
            if at == start:
                break
        loops.append(np.array(loop, float) - 1.5)
    big = max(loops, key=lambda l: ring_area(l[:, ::-1]))
    return thin(big[:, ::-1], 1.15)


def thin(p, tol):
    """Douglas-Peucker on a closed ring, in cells."""
    far = int(np.argmax(((p - p[0]) ** 2).sum(1)))
    keep = {0, far}
    stack = [(0, far), (far, len(p))]
    q = np.vstack([p, p[:1]])
    while stack:
        a, b = stack.pop()
        if b - a < 2:
            continue
        d = q[b] - q[a]
        n = np.hypot(*d) or 1
        off = abs((q[a + 1 : b, 0] - q[a, 0]) * d[1] - (q[a + 1 : b, 1] - q[a, 1]) * d[0]) / n
        k = int(np.argmax(off))
        if off[k] > tol:
            m = a + 1 + k
            keep.add(m)
            stack += [(a, m), (m, b)]
    return p[sorted(keep)]


def grow(h, ok):
    """Split the roof cells into flat facets. Returns a label image."""
    gx, gz, miss = local_planes(np.where(ok, h, np.nan))
    X, Z = np.meshgrid(np.arange(h.shape[1]) * STEP, np.arange(h.shape[0]) * STEP)
    out = np.zeros(h.shape, int)
    free = ok.copy()
    seeds = np.argwhere(miss < 0.09)
    order = seeds[np.argsort(miss[tuple(seeds.T)])]
    tried = np.zeros(h.shape, bool)
    n = 0
    for r, c in order:
        if not free[r, c] or tried[r, c]:
            continue
        k = np.array([h[r, c] - gx[r, c] * X[r, c] - gz[r, c] * Z[r, c], gx[r, c], gz[r, c]])
        region = None
        for turn in range(7):
            near = free & (abs(h - k[0] - k[1] * X - k[2] * Z) < 0.16)
            if turn < 5:
                near &= ~(np.hypot(gx - k[1], gz - k[2]) > 0.16)
            lab, _ = label(near)
            if not lab[r, c]:
                break
            now = lab == lab[r, c]
            if now.sum() < 12:
                region = None
                break
            if region is not None and (now == region).all() and turn >= 5:
                break
            region = now
            k = np.linalg.lstsq(np.c_[np.ones(now.sum()), X[now], Z[now]], h[now], rcond=None)[0]
        tried[max(0, r - 1) : r + 2, max(0, c - 1) : c + 2] = True
        if region is None:
            continue
        # A one-cell-wide thread is an edge, not a facet.
        core = smooth3(region.astype(int)) >= 8
        if core.sum() < 5:
            tried |= region
            continue
        n += 1
        out[region] = n
        free &= ~region
    return out


def bearing(gx, gz):
    return round(float(np.degrees(np.arctan2(-gx, gz)) % 360), 1)  # downhill, z points south


def cluster(values, weights, gap=0.6):
    """Group nearby heights. Returns (median, weight) from the longest group down."""
    order = np.argsort(values)
    v, w = np.asarray(values)[order], np.asarray(weights)[order]
    cuts = np.flatnonzero(np.diff(v) > gap / 2) + 1
    groups = []
    for a in np.split(np.arange(len(v)), cuts):
        while len(a):  # a long smooth climb still splits every `gap`
            b = a[v[a] <= v[a[0]] + gap * 1.5]
            groups.append((float(np.median(v[b])), float(w[b].sum())))
            a = a[len(b) :]
    return sorted(groups, key=lambda g: -g[1])


def measure(job):
    b, grid, pts = job
    ring, others = b["ring"], b["others"]
    x0, z0 = grid["x0"], grid["z0"]
    ground, seen, multi = grid["ground"], grid["seen"], grid["multi"]
    shape = ground.shape
    X, Z = np.meshgrid(x0 + np.arange(shape[1]) * STEP, z0 + np.arange(shape[0]) * STEP)
    x, z, y, first = pts
    # Roof height per cell: the mean of the returns within a quarter metre of the highest.
    r = np.clip(np.floor((z - z0) / STEP + 0.5).astype(int), 0, shape[0] - 1)
    c = np.clip(np.floor((x - x0) / STEP + 0.5).astype(int), 0, shape[1] - 1)
    k = r * shape[1] + c
    hi = np.full(ground.size, -np.inf)
    np.maximum.at(hi, k, y)
    near = y > hi[k] - 0.25
    n = np.bincount(k[near], minlength=ground.size)
    with np.errstate(invalid="ignore", divide="ignore"):
        h = (np.bincount(k[near], y[near], ground.size) / n).reshape(shape)
    hi = np.where(np.isfinite(hi), hi, np.nan).reshape(shape)
    # Single empty cells (dark glass, wet tile) take their neighbours' middle height.
    gap = np.isnan(h)
    p = np.pad(h, 1, constant_values=np.nan)
    stack = np.stack([p[1 + i : p.shape[0] - 1 + i, 1 + j : p.shape[1] - 1 + j] for i in (-1, 0, 1) for j in (-1, 0, 1)])
    with np.errstate(all="ignore"):
        import warnings

        warnings.simplefilter("ignore")
        h = np.where(gap & ((~np.isnan(stack)).sum(0) >= 4), np.nanmedian(stack, 0), h)
    within = inside(X, Z, ring)
    for hole in b.get("holes") or []:
        within &= ~inside(X, Z, hole)
    edge = edge_distance(X, Z, ring)
    taken = np.zeros(shape, bool)
    for o in others:
        taken |= inside(X, Z, o)
    allowed = within | ((edge < 1.6) & ~taken)
    up = h - ground > STAND
    # Leaves: many returns per pulse and a ragged surface over a couple of metres.
    _, _, miss = local_planes(h)
    rough = smooth3(np.nan_to_num(miss, nan=0.8)) / 9
    leafy = (smooth3(multi) / 9 > 0.33) & (rough > 0.33)
    # Roof edges split pulses too, but only in a thin line. Keep leafy patches 2.5 m and wider.
    leafy = box_filter(box_filter(leafy.astype(float), 2, "min"), 3) > 0
    ok = allowed & up & ~leafy & ~np.isnan(h)
    facets = grow(h, ok)
    planes = []
    for i in range(1, facets.max() + 1):
        m = facets == i
        inner = m & (smooth3(m.astype(int)) == 9)
        use = near & (inner if inner.sum() > 12 else m).ravel()[k]
        if use.sum() < 12:
            continue
        cx, cz = X[m].mean(), Z[m].mean()
        (level, gx, gz), rms = fit(x[use] - cx, z[use] - cz, y[use])
        slope = float(np.degrees(np.arctan(np.hypot(gx, gz))))
        at = level + gx * (X[m] - cx) + gz * (Z[m] - cz)
        plane = dict(
            area=round(float(m.sum()) * STEP**2, 1),
            slope=round(slope, 1),
            fall=bearing(gx, gz) if slope > 1.5 else None,
            low=round(float(np.percentile(at, 1)), 2),
            high=round(float(np.percentile(at, 99)), 2),
            centre=[round(float(cx), 2), round(float(cz), 2)],
            plane=[round(float(level), 3), round(float(gx), 4), round(float(gz), 4)],
            rms=round(rms, 3),
            outline=[[round(float(x0 + u * STEP), 1), round(float(z0 + v * STEP), 1)] for u, v in outline(m)],
        )
        planes.append((i, plane))
    planes.sort(key=lambda p: -p[1]["area"])
    by_label = dict(planes)
    # Walk the outline a metre at a time and read the roof just inside it.
    walls, weights, lips = [], [], []
    ring_a = np.array(ring, float)
    outer = rakes = 0.0
    area_sign = np.sign(((ring_a[:, 0] * np.roll(ring_a[:, 1], -1)) - (np.roll(ring_a[:, 0], -1) * ring_a[:, 1])).sum())
    cell = lambda px, pz: (int(np.clip(round((pz - z0) / STEP), 0, shape[0] - 1)), int(np.clip(round((px - x0) / STEP), 0, shape[1] - 1)))
    for a, q in zip(ring_a, np.roll(ring_a, -1, 0)):
        d = q - a
        length = float(np.hypot(*d))
        if length < 0.8:
            continue
        d /= length
        inward = np.array([-d[1], d[0]]) * area_sign
        steps = max(1, int(length))
        for t in (np.arange(steps) + 0.5) * length / steps:
            at = a + d * t
            out = cell(*(at - inward * 1.5))
            if taken[out] and up[out]:
                continue
            outer += length / steps
            for reach in (1.0, 1.5, 2.0):
                i = cell(*(at + inward * reach))
                if ok[i]:
                    break
            else:
                continue
            rim = [hi[cell(*(at + inward * s))] for s in (-0.5, 0.0, 0.5)]
            rim = np.nanmax(rim) if not np.all(np.isnan(rim)) else np.nan
            f = by_label.get(facets[i])
            if f:
                level = f["plane"][0] + f["plane"][1] * (at[0] - f["centre"][0]) + f["plane"][2] * (at[1] - f["centre"][1])
                if f["slope"] > 50:
                    continue
                # A gable end climbs along the wall. Only the wall the roof falls to has an eave.
                if f["slope"] > 8 and -(np.dot(f["plane"][1:], -inward)) < 0.64 * np.tan(np.radians(f["slope"])):
                    rakes += length / steps
                    continue
            else:
                level = h[i]
            walls.append(level)
            weights.append(length / steps)
            lips.append(rim - level)
    walls, weights, lips = map(np.array, (walls, weights, lips))
    eaves = []
    if len(walls):
        for level, length in cluster(walls, weights):
            if length < max(3, 0.04 * outer):
                continue
            mine = abs(walls - level) < 0.45
            lip = float(np.nanmedian(lips[mine]))
            eaves.append(dict(y=round(level, 2), length=round(length), parapet=round(lip, 2) if 0.2 < lip < 3 else 0))
    around = (edge > 1) & (edge < 3.5) & ~within & ~taken & seen
    roof = ok & within
    solid = [p for _, p in planes if p["area"] >= 8]
    pitched = [p for p in solid if p["slope"] > 8]
    covered = float((facets > 0)[roof].sum() / max(1, roof.sum()))
    standing = float(roof.sum() / max(1, (within & ~np.isnan(h)).sum()))
    trees = float((leafy & within & up).sum() / max(1, within.sum()))
    # The top must be built: next to roof cells, not leaves.
    built = roof & (box_filter((facets > 0).astype(float), 4) > 0)
    top = np.nanmax(np.where(built, hi, np.nan)) if built.any() else np.nan
    main_eave = eaves[0]["y"] if eaves else None
    base = np.percentile(ground[around], [2, 50, 98]) if around.sum() > 10 else [np.nan] * 3
    clean = lambda v: None if v is None or not np.isfinite(v) else round(float(v), 2)
    where = np.unravel_index(np.nanargmax(np.where(built, hi, np.nan)), shape) if built.any() else None
    # A mast, flagpole or lamp has almost nothing else near its height.
    thin_top = bool(where is not None and (built & (hi > top - 1.5)).sum() <= 6)
    score = "high" if covered > 0.75 and trees < 0.08 and standing > 0.85 else "medium" if covered > 0.5 and standing > 0.6 else "low"
    return dict(
        id=b["id"],
        code=b["code"],
        name=b["name"],
        part=b["part"],
        ground=dict(low=clean(base[0]), middle=clean(base[1]), high=clean(base[2])),
        eaves=eaves,
        eave=main_eave,
        gable_walls=round(rakes),
        ridge=clean(max((p["high"] for p in pitched), default=None)) if pitched else None,
        roof=clean(max((p["high"] for p in solid), default=np.nan)),
        top=clean(top),
        top_is_thin=thin_top,
        top_at=[round(float(X[where]), 1), round(float(Z[where]), 1)] if where else None,
        confidence=score,
        checks=dict(planes_cover=round(covered, 2), standing=round(standing, 2), leaves=round(trees, 2), points_per_m2=round(float(inside(x, z, ring).sum() / ring_area(ring)), 1)),
        note=b.get("note", ""),
        planes=[p for _, p in planes if p["area"] >= 3],
    )


def jobs(picked):
    d = np.load(WORK / "rasters.npz")
    base = Raster(AREA, STEP)
    x, z, y, first, cls = load_points(("x", "z", "y", "first", "cls"))
    keep = cls != 2
    x, z, y, first = x[keep], z[keep], y[keep], first[keep]
    order = np.argsort(z, kind="stable")
    x, z, y, first = x[order], z[order], y[order], first[order]
    every = footprints()
    for b in picked:
        xs, zs = np.array(b["ring"]).T
        box = (max(AREA[0], xs.min() - 5), max(AREA[1], zs.min() - 5), min(AREA[2], xs.max() + 5), min(AREA[3], zs.max() + 5))
        w = base.window(*box)
        a, e = np.searchsorted(z, [box[1], box[3]])
        s = slice(a, e)
        m = (x[s] >= box[0]) & (x[s] <= box[2])
        grid = {n: d[n][w] if n in ("seen",) else CACHE.setdefault(n, d[n])[w] for n in ("ground", "seen", "multi")}
        grid.update(x0=AREA[0] + w[1].start * STEP, z0=AREA[1] + w[0].start * STEP)
        near = [
            o["ring"]
            for o in every
            if o["ring"] is not b["ring"] and o["ring"] != b["ring"]
            and max(p[0] for p in o["ring"]) > box[0] and min(p[0] for p in o["ring"]) < box[2]
            and max(p[1] for p in o["ring"]) > box[1] and min(p[1] for p in o["ring"]) < box[3]
        ]
        yield dict(b, others=near), grid, (x[s][m].astype(float), z[s][m].astype(float), y[s][m].astype(float), first[s][m])


CACHE = {}


def main():
    words = [w.lower() for w in sys.argv[1:]]
    picked = [b for b in cu_buildings() if not words or any(w in b["name"].lower() for w in words)]
    with ProcessPoolExecutor(6) as pool:
        rows = list(pool.map(measure, jobs(picked)))
    for r in rows:
        eaves = " ".join(f"{e['y']}({e['length']}m,+{e['parapet']})" for e in r["eaves"][:4])
        print(f"{r['code'] or '-':6} {r['name'][:30]:30} {r['part'] or '':2} g {r['ground']['middle']} eaves {eaves} ridge {r['ridge']} roof {r['roof']} top {r['top']} planes {len(r['planes'])} {r['confidence']} {r['checks']}")
    if not words:
        (OUT / "buildings.json").write_text(dump(rows))


def dump(rows):
    """One building head per block, one roof plane per line."""
    parts = []
    for r in rows:
        planes = ",\n".join("   " + json.dumps(p, separators=(",", ":")) for p in r["planes"])
        head = json.dumps({k: v for k, v in r.items() if k != "planes"}, ensure_ascii=False, separators=(",", ":"))
        parts.append(f' {head[:-1]},"planes":[\n{planes}\n ]}}')
    return '{"frame":"scene metres, x east, y up, z south","scan":"USGS CO_DRCOG_2020_B20, flown 2020-05-29","buildings":[\n' + ",\n".join(parts) + "\n]}\n"


if __name__ == "__main__":
    main()
