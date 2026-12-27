"""Find single trees in the scan. Writes scan/trees.json.

1. Canopy height over bare ground on the half-metre grid, without buildings.
2. Every cell climbs to its local peak. Shallow neighbouring peaks are joined.
3. Poles, wires, vehicles and roofs go out by width, height and how pulses split.
4. Broadleaf or conifer comes from a small model trained on trees tagged in OSM.
"""
import json

import numpy as np

from common import ORIGIN_LAT, ORIGIN_LON, PER_LAT, PER_LON, AREA, CLIP, DATA, OUT, WORK, Raster, box_filter, edge_distance, inside, label as regions, load_points, read_json
from sites import CORE, footprints

STEP = 0.5
LOW = 2.0  # canopy starts here
TALL = 3.0  # shortest tree kept
CRANE = 35.0  # real trees here stop near 30 m. A crane stood by Imig Music.
CONIFER, BROADLEAF = 0.45, 0.12  # chance of a conifer above or below which a crown is named
# The city's tree points sit this far east and south of the crowns in the scene frame.
CITY = (1.5, 1.5)
LOG_HEIGHT = 14  # column of the height feature


def blur(a, passes):
    for _ in range(passes):
        for axis in (0, 1):
            a = (np.roll(a, 1, axis) + 2 * a + np.roll(a, -1, axis)) / 4
    return a


def building_mask(r):
    out = np.zeros(r.shape, bool)
    X, Z = r.centres()
    for b in footprints():
        ring = np.array(b["ring"])
        w = r.window(*(ring.min(0) - 2), *(ring.max(0) + 2))
        hit = inside(X[w], Z[w], ring)
        for hole in b.get("holes") or []:
            hit &= ~inside(X[w], Z[w], hole)
        out[w] |= hit | (edge_distance(X[w], Z[w], ring) < 0.9)
    return out


def smooth_roofs(tall, multi, known):
    """Standing planes of 40 m2 or more on no mapped footprint: halls and sheds the map lacks."""
    v = np.where(tall > 2.5, tall, 0)
    def mean(a):
        for axis in (0, 1):
            a = sum(np.roll(a, k, axis) for k in range(-2, 3)) / 5
        return a

    i = np.arange(-2, 3) * 1.0
    spread_i = (i**2).mean()
    Z, X = np.meshgrid(np.arange(v.shape[0]) * 1.0, np.arange(v.shape[1]) * 1.0, indexing="ij")
    m = mean(v)
    sx, sz = (mean(v * X) - m * X) / spread_i, (mean(v * Z) - m * Z) / spread_i
    rest = np.sqrt(np.maximum(0, mean(v * v) - m * m - (sx**2 + sz**2) * spread_i))
    flat = (rest < 0.12) & (box_filter(v, 2, "min") > 2.5) & (mean(multi) < 0.25) & ~known
    parts, n = regions(flat)
    size = np.bincount(parts.ravel(), minlength=n + 1) * STEP**2
    size[0] = 0
    return box_filter((size > 40)[parts].astype(float), 5, "max") > 0


def climb(s, ok):
    """Label each cell with the peak it reaches by always stepping to its highest neighbour."""
    h, w = s.shape
    best, to = np.where(ok, s, -1.0), np.arange(h * w).reshape(h, w)
    base = to.copy()
    for dr in (-1, 0, 1):
        for dc in (-1, 0, 1):
            v = np.roll(np.where(ok, s, -1.0), (-dr, -dc), (0, 1))
            i = np.roll(base, (-dr, -dc), (0, 1))
            up = v > best
            best[up], to[up] = v[up], i[up]
    to = to.ravel()
    while True:
        far = to[to]
        if (far == to).all():
            return far.reshape(h, w)
        to = far


def join(s, peak, ok):
    """Merge a peak into its neighbour when the dip between them is shallow."""
    a, b, saddle = [], [], []
    for axis in (0, 1):
        p, q = [slice(None)] * 2, [slice(None)] * 2
        p[axis], q[axis] = slice(0, -1), slice(1, None)
        p, q = tuple(p), tuple(q)
        m = ok[p] & ok[q] & (peak[p] != peak[q])
        a.append(peak[p][m]); b.append(peak[q][m]); saddle.append(np.minimum(s[p][m], s[q][m]))
    a, b, saddle = map(np.concatenate, (a, b, saddle))
    lo, hi = np.minimum(a, b), np.maximum(a, b)
    order = np.lexsort((-saddle, hi, lo))
    lo, hi, saddle = lo[order], hi[order], saddle[order]
    first = np.r_[True, (lo[1:] != lo[:-1]) | (hi[1:] != hi[:-1])]
    edges = sorted(zip(saddle[first].tolist(), lo[first].tolist(), hi[first].tolist()), reverse=True)
    flat = s.ravel()
    root = {}

    def find(i):
        while root.get(i, i) != i:
            root[i] = root.get(root[i], root[i])
            i = root[i]
        return i

    width = s.shape[1]
    for level, i, j in edges:
        i, j = find(i), find(j)
        if i == j:
            continue
        if flat[i] > flat[j]:
            i, j = j, i
        dip = flat[i] - level
        away = np.hypot(i // width - j // width, i % width - j % width) * STEP
        if dip < max(0.5, 0.07 * flat[i]) and away < 1.5 + 0.28 * flat[j]:
            root[i] = j
    keys = np.unique(peak[ok])
    table = np.arange(s.size)
    table[keys] = [find(k) for k in keys.tolist()]
    return table[peak]


def spread(k, v, n, count):
    mean = np.bincount(k, v, n) / count
    return mean, np.sqrt(np.maximum(0, np.bincount(k, v * v, n) / count - mean**2))


def main():
    d = np.load(WORK / "rasters.npz")
    r = Raster(AREA, STEP)
    ground = d["ground"]
    tall = np.nan_to_num(d["top"] - ground, nan=0.0)
    roofs = building_mask(r)
    extra = smooth_roofs(tall.astype(np.float64), np.nan_to_num(d["multi"]).astype(np.float64), roofs)
    print("unmapped roofs", int(extra.sum() * STEP**2), "m2")
    roofs |= extra
    canopy = np.where(roofs, 0, np.clip(tall, 0, 45))
    s = blur(canopy, 3)
    ok = (canopy > LOW) | ((s > LOW) & ~roofs)
    ok[[0, 1, -2, -1]] = ok[:, [0, 1, -2, -1]] = False  # np.roll wraps at the rim
    crown = join(s, climb(s, ok), ok)
    ids, seg = np.unique(crown[ok], return_inverse=True)
    label = np.zeros(r.shape, np.int32) - 1
    label[ok] = seg
    n = len(ids)
    X, Z = r.centres()
    cells = np.bincount(seg, minlength=n)
    # Points in each crown.
    x, z, y, many, light, first = load_points(("x", "z", "y", "many", "light", "first"))
    ri, ci, inb = r.index(x, z)
    k = np.where(inb, label[np.clip(ri, 0, r.shape[0] - 1), np.clip(ci, 0, r.shape[1] - 1)], -1)
    up = y - ground[np.clip(ri, 0, r.shape[0] - 1), np.clip(ci, 0, r.shape[1] - 1)]
    m = (k >= 0) & (up > 1.0) & (up < 45)
    k, x, z, up, many, light, first = k[m], x[m], z[m], up[m], many[m], light[m].astype(float), first[m]
    pts = np.maximum(1, np.bincount(k, minlength=n))
    order = np.lexsort((up, k))
    ends = np.cumsum(np.bincount(k, minlength=n))
    starts = ends - np.bincount(k, minlength=n)
    pick = lambda q: up[order[np.clip(starts + ((ends - starts - 1) * q).astype(int), 0, len(order) - 1)]]
    height = pick(1.0)
    # A single stray return above the crown is a wire or bird.
    near_top = pick(0.997)
    height = np.where(height - near_top > 2.5, near_top, height)
    split = np.bincount(k, many, n) / pts
    # First returns from the upper crown carry the leaf brightness.
    high = first & (up > 0.5 * height[k])
    hn = np.maximum(1, np.bincount(k[high], minlength=n))
    bright, bright_sd = spread(k[high], light[high], n, hn)
    mean_up, sd_up = spread(k, up, n, pts)
    area = np.bincount(seg, (canopy[ok] > np.maximum(LOW, 0.25 * height[seg])).astype(float), n) * STEP**2
    top_area = np.bincount(seg, (canopy[ok] > 0.75 * height[seg]).astype(float), n) * STEP**2
    radius = np.sqrt(area / np.pi)
    weight = np.maximum(canopy[ok] - LOW, 0) + 1e-6
    wsum = np.bincount(seg, weight, n)
    cx, cz = np.bincount(seg, X[ok] * weight, n) / wsum, np.bincount(seg, Z[ok] * weight, n) / wsum
    apex = np.lexsort((canopy[ok], seg))[np.cumsum(cells) - 1]
    ax, az = X[ok][apex], Z[ok][apex]

    # What is not a tree.
    # Slivers along a wall are overhanging eaves.
    skirt = box_filter(roofs.astype(float), 3) > 0
    hugging = np.bincount(seg, skirt[ok], n) / cells > 0.5
    pole = (area < 2.5) | (radius < 0.075 * height)
    hard = split < 0.22  # roofs, vehicles and stands return whole pulses
    flat = (height < 6) & (sd_up < 0.8) & (split < 0.4)
    stadium = inside(cx, cz, read_json(CORE / "folsom.json")["outline"])
    field = inside(cx, cz, [[300, -150], [373, -150], [373, -20], [300, -20]])
    keep = (height >= TALL) & (height < CRANE) & ~pole & ~hard & ~flat & ~stadium & ~field & ~hugging & (area >= 2.5)
    in_clip = (cx > CLIP[0]) & (cx < CLIP[2]) & (cz > CLIP[1]) & (cz < CLIP[3])
    keep &= in_clip
    print("segments", int(in_clip.sum()), "poles", int((pole & (height >= TALL) & in_clip).sum()), "hard", int((hard & ~pole & (height >= TALL) & in_clip).sum()), "trees", int(keep.sum()))

    # Height profile of the crown, darkness by return type and how wide it is up high.
    half_area = np.bincount(seg, (canopy[ok] > 0.5 * height[seg]).astype(float), n) * STEP**2
    q25, q50, q75 = (pick(q) / height for q in (0.25, 0.5, 0.75))
    single = first & ~many & (up > 0.5 * height[k])
    sn = np.maximum(1, np.bincount(k[single], minlength=n))
    lone, _ = spread(k[single], light[single], n, sn)
    # How the canopy falls away from its tip: conifers fall straight, broad crowns stay domed.
    away = np.hypot(X[ok] - ax[seg], Z[ok] - az[seg])
    out = away / np.maximum(radius[seg], 0.5)
    share = canopy[ok] / height[seg]
    ring = lambda m: np.bincount(seg[m], share[m], n) / np.maximum(1, np.bincount(seg[m], minlength=n))
    near, mid, far = ring(out < 0.35), ring((out >= 0.35) & (out < 0.7)), ring((out >= 0.7) & (out < 1.05))
    centred = np.hypot(ax - cx, az - cz) / np.maximum(radius, 0.5)
    crest = np.bincount(k[up > 0.8 * height[k]], minlength=n) / pts
    f = np.c_[
        near, mid, far, near - mid, mid - far, centred, crest,
        q25, q50, q75, np.sqrt(half_area / np.maximum(area, 1)), np.log(np.maximum(lone, 1)), sn / hn, up_first(k, up, first, n) / height,
        np.log(height), np.log(np.maximum(radius, 0.3) / height), np.log(np.maximum(bright, 1)), bright_sd / np.maximum(bright, 1),
        mean_up / height, sd_up / height, split, np.sqrt(top_area / np.maximum(area, 1)),
    ]
    np.savez(WORK / "tree-features.npz", f=f, ax=ax, az=az, cx=cx, cz=cz, keep=keep, area=area, split=split, sd_up=sd_up, height=height, radius=radius, hugging=hugging)
    conifer, report = kinds(f, ax, az, cx, cz, radius, keep)
    rows = []
    for i in np.flatnonzero(keep):
        p = conifer[i]
        kind = "conifer" if p > CONIFER else "broadleaf" if p < BROADLEAF else "unknown"
        # A conifer's trunk is under its tip. A broad crown is centred on its trunk.
        tx, tz = (ax[i], az[i]) if kind == "conifer" or np.hypot(ax[i] - cx[i], az[i] - cz[i]) > radius[i] else (0.35 * ax[i] + 0.65 * cx[i], 0.35 * az[i] + 0.65 * cz[i])
        gy = float(r_sample(r, ground, tx, tz))
        rows.append([round(float(tx), 1), round(float(tz), 1), round(gy, 1), round(float(height[i]), 1), round(float(radius[i]), 1), kind[0], round(float(p), 2)])
    rows.sort(key=lambda t: (t[1], t[0]))
    names = [t[5] for t in rows]
    summary = dict(count=len(rows), broadleaf=names.count("b"), conifer=names.count("c"), unknown=names.count("u"), **report)
    text = json.dumps(dict(
        frame="scene metres, x east, y up, z south", scan="USGS CO_DRCOG_2020_B20, flown 2020-05-29, leaves on",
        columns=["x", "z", "ground", "height", "crown_radius", "kind: b broadleaf, c conifer, u unknown", "chance_conifer"], summary=summary), indent=1)
    (OUT / "trees.json").write_text(text[:-2] + ',\n "trees":[\n' + ",\n".join(json.dumps(t, separators=(",", ":")) for t in rows) + "\n]}\n")
    np.savez(WORK / "tree-labels.npz", label=np.where(ok, keep[np.maximum(label, 0)] * (label + 1), 0).astype(np.int32))
    print(json.dumps(summary, indent=1))


def r_sample(r, v, x, z):
    q = Raster.__new__(Raster)
    q.x0, q.z0, q.step, q.shape, q.v = r.x0, r.z0, r.step, r.shape, v
    return q.sample(x, z)


def up_first(k, up, first, n):
    return np.bincount(k[first], up[first], n) / np.maximum(1, np.bincount(k[first], minlength=n))


def kinds(f, ax, az, cx, cz, radius, keep):
    """Chance that each crown is a conifer, from trees whose kind people have recorded.

    City of Boulder tree inventory (CC0, $SCAN_WORK/raw/city) and OSM trees with a leaf tag."""
    tags = [(t["geometry"]["coordinates"], t["properties"]["leaf"]) for t in read_json(DATA / "main-campus/landscape/mapped-trees.json")["features"]]
    tags = [(c, leaf == "needleleaved") for c, leaf in tags if leaf in ("needleleaved", "broadleaved")]
    osm = len(tags)
    for path in sorted((WORK / "raw/city").glob("trees-*.json")):
        for t in read_json(path)["features"]:
            q = t["properties"]
            # Slim trunks may have been planted after the flight.
            if (q["DBHINT"] or 0) >= 6:
                lon, lat = t["geometry"]["coordinates"]
                tags.append((((lon - ORIGIN_LON) * PER_LON - CITY[0], (ORIGIN_LAT - lat) * PER_LAT - CITY[1]), q["LEAFTYPE"] == "Needleleaved"))
    idx, truth, seen = [], [], set()
    pool = np.flatnonzero(keep)
    for (x, z), needle in tags:
        d = np.minimum(np.hypot(ax[pool] - x, az[pool] - z), np.hypot(cx[pool] - x, cz[pool] - z))
        j = int(np.argmin(d))
        if d[j] < min(2.2, 0.7 * radius[pool[j]] + 0.4) and pool[j] not in seen and np.exp(f[pool[j], LOG_HEIGHT]) > 5:
            seen.add(pool[j])
            idx.append(pool[j])
            truth.append(needle)
    idx, truth = np.array(idx), np.array(truth, float)
    mean, sd = f[pool].mean(0), f[pool].std(0) + 1e-9
    g = lambda a: np.c_[np.ones(len(a)), np.clip((a - mean) / sd, -3, 3)]

    def train(a, t):
        """Ridge logistic fit at the true odds, so the chances mean what they say."""
        b = g(a)
        k = np.zeros(b.shape[1])
        ridge = np.eye(len(k)) * 2.0
        ridge[0, 0] = 1e-6
        for _ in range(40):
            p = 1 / (1 + np.exp(-np.clip(b @ k, -30, 30)))
            k = k + np.linalg.solve((b * (p * (1 - p))[:, None]).T @ b + ridge, b.T @ (t - p) - ridge @ k)
        return k

    use = lambda k, a: 1 / (1 + np.exp(-np.clip(g(a) @ k, -30, 30)))
    held = np.zeros(len(idx))
    rng = np.random.default_rng(1)
    for _ in range(5):
        fold = rng.permutation(len(idx)) % 10
        for q in range(10):
            held[fold == q] += use(train(f[idx[fold != q]], truth[fold != q]), f[idx[fold == q]]) / 5
    c, b = held > CONIFER, held < BROADLEAF
    report = dict(
        known_trees=len(tags), of_them_osm=osm, matched=len(idx), matched_conifers=int(truth.sum()),
        held_out=dict(
            conifer_label_right=round(float(truth[c].mean()), 3),
            conifers_found=round(float(c[truth == 1].mean()), 3),
            broadleaf_label_right=round(float(1 - truth[b].mean()), 3),
            left_unknown=round(float((~c & ~b).mean()), 3),
        ),
    )
    return use(train(f[idx], truth), f), report


if __name__ == "__main__":
    main()
