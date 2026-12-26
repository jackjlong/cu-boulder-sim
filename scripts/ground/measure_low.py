"""Finds the low things that stand on the ground in the laser scan: walls, hedges, rails and shrubs, and the flights of
the mapped outdoor steps.
    python3 measure_low.py survey.json low.npz campus.png trees.json steps.json out.json ground.f32
low.npz holds, on the 0.25 m grid of shapes.py: `top`, the highest return under 2.4 m over the ground, `low`, the lowest,
`light`, the mean brightness, `soft`, the share of split returns, and `n`, the number of returns."""
import json, sys
import numpy as np
from PIL import Image
from shapes import H, STEP, W, X0, Z0, dilate, erode, label

survey, low, campus, trees = json.load(open(sys.argv[1])), np.load(sys.argv[2]), sys.argv[3], json.load(open(sys.argv[4]))
Image.MAX_IMAGE_PIXELS = None
top, light, soft, count, floor = low["top"], low["light"], low["soft"], low["n"], low["low"]

def ring_mask(rings, grow=0):
    from PIL import ImageDraw
    im = Image.new("L", (W, H)); d = ImageDraw.Draw(im)
    for ring in rings:
        p = [((q[0] - X0) / STEP, (q[1] - Z0) / STEP) for q in ring]
        if len(p) > 2: d.polygon(p, fill=1)
    m = np.asarray(im) > 0
    return dilate(m, grow) if grow else m
halls = ring_mask(survey["halls"], 2)
paint = np.asarray(Image.open(campus).crop((0, 2988 + 16, 2880, 2988 + 16 + 2620)))
street = np.repeat(np.repeat(paint[..., 0] > 140, 2, 0), 2, 1)
walk = np.repeat(np.repeat(paint[..., 1] > 134, 2, 0), 2, 1)
zz, xx = np.mgrid[0:H, 0:W]
x_at, z_at = X0 + (xx + .5) * STEP, Z0 + (zz + .5) * STEP
# The woods by the creek and the gardens of the Hill are not campus.
outside = ((z_at < -232) & (x_at < 520)) | ((z_at > 158) & (x_at < np.minimum(40, z_at * .95 - 412))) | (x_at < -400) | (z_at > 935)
free = ~halls & ~outside
for i in range(0, len(trees), 5):
    x, z, h, r, _ = trees[i:i + 5]
    c, j, k = int((x / 10 - X0) / STEP), int((z / 10 - Z0) / STEP), 2 if h < 80 else 3
    if 4 < c < W - 4 and 4 < j < H - 4 and h > 45: free[j - k:j + k + 1, c - k:c + k + 1] = False
solid = (top > .25) & (top < 2.2) & (count > 0) & free
solid = erode(dilate(solid, 1), 1) & free

ground = np.fromfile(sys.argv[7], "f4").reshape(2721, 2961)  # what the game draws, 0.5 m from (-440, -400)
def sample(g, x, z, x0, z0, step):
    u, v = (np.asarray(x) - x0) / step, (np.asarray(z) - z0) / step
    i, j = np.clip(u.astype(int), 0, g.shape[1] - 2), np.clip(v.astype(int), 0, g.shape[0] - 2); a, b = u - i, v - j
    return (g[j, i] * (1 - a) + g[j, i + 1] * a) * (1 - b) + (g[j + 1, i] * (1 - a) + g[j + 1, i + 1] * a) * b

# ---- Lines: a narrow band that is high for three metres while the ground on both sides is not -------------------
ANGLES = 16
hit = (top > .22) & (top < 2.2) & (count > 0) & free
known = (count > 0) & free
def shift(a, dz, dx):
    out = np.zeros_like(a)
    h, w = a.shape
    out[max(0, -dz):h - max(0, dz), max(0, -dx):w - max(0, dx)] = a[max(0, dz):h - max(0, -dz), max(0, dx):w - max(0, -dx)]
    return out
def band(k):
    """Share of high cells along direction k, and the most of the two flanks."""
    t = np.pi * k / ANGLES; dx, dz = np.cos(t), np.sin(t)
    def along(a):
        out = np.zeros(a.shape, "u1")
        for i in range(-6, 7): out += shift(a, round(i * dz), round(i * dx))
        return out
    hs, ks = along(hit.view("u1")), along(known.view("u1"))
    def wide(a, off):
        return sum(shift(a, round(j * dx), round(-j * dz)).astype("i2") for j in off)
    mid, seen = wide(hs, (-1, 0, 1)), wide(ks, (-1, 0, 1))
    flank = np.zeros(hit.shape, "f4")
    for side in (-1, 1): flank = np.maximum(flank, wide(hs, (side * 4, side * 5)) / np.maximum(2, wide(ks, (side * 4, side * 5))))
    return np.where((seen >= 7) & (mid >= 7), mid / np.maximum(1, seen) - .8 * flank, 0).astype("f4")
def tile(job):
    k, r0, r1 = job
    global hit, known
    a, b = max(0, r0 - 12), min(H, r1 + 12)
    full = hit, known
    hit, known = hit[a:b], known[a:b]
    out = band(k)[r0 - a:r0 - a + r1 - r0]
    hit, known = full
    return k, r0, out
from multiprocessing import get_context
best, turn = np.zeros((H, W), "f4"), np.zeros((H, W), "i1")
with get_context("fork").Pool(5) as pool:
    for k, r0, out in pool.imap_unordered(tile, [(k, r, min(H, r + 1310)) for k in range(ANGLES) for r in range(0, H, 1310)]):
        b, t = best[r0:r0 + len(out)], turn[r0:r0 + len(out)]
        m = out > b; b[m] = out[m]; t[m] = k
print("bands", (best > .5).sum(), flush=True)
walls = []
taken = np.zeros((H, W), bool)
for k in range(ANGLES):
    # Neighbouring directions belong together.
    near = (np.abs((turn - k + ANGLES // 2) % ANGLES - ANGLES // 2) <= 1) & (best > .5) & ~taken
    ids, sizes = label(dilate(near, 1))
    big = np.nonzero(sizes >= 10)[0]
    order = np.argsort(ids, axis=None, kind="stable"); flat = ids.ravel()[order]
    for name in big[big > 0]:
        cells = order[np.searchsorted(flat, name):np.searchsorted(flat, name, "right")]
        cells = cells[near.ravel()[cells]]
        if len(cells) < 8 or (turn.ravel()[cells] == k).mean() < .34: continue
        j, i = np.divmod(cells, W); x, z = X0 + (i + .5) * STEP, Z0 + (j + .5) * STEP
        c = np.array([x.mean(), z.mean()]); v = np.linalg.eigh(np.cov(x, z))[1][:, 1]
        t = (x - c[0]) * v[0] + (z - c[1]) * v[1]
        # The returns of the thing itself, a little past both ends of the filter's answer.
        r = int((t.max() - t.min()) / 2 / STEP) + 8; ci, cj = int((c[0] - X0) / STEP), int((c[1] - Z0) / STEP)
        box = np.s_[max(0, cj - r):cj + r, max(0, ci - r):ci + r]
        X, Z, K, T = x_at[box], z_at[box], hit[box], top[box]
        tt = (X - c[0]) * v[0] + (Z - c[1]) * v[1]; off = (X - c[0]) * v[1] - (Z - c[1]) * v[0]
        m = K & (np.abs(off) < .5) & (tt > t.min() - 1.4) & (tt < t.max() + 1.4)
        if m.sum() < 8: continue
        a = np.sort(tt[m]); cut = np.concatenate([[0], np.nonzero(np.diff(a) > .9)[0] + 1, [len(a)]]); q = np.argmax(np.diff(cut)); t0, t1 = a[cut[q]], a[cut[q + 1] - 1]
        long = t1 - t0
        if long < 2.4: continue
        m &= (tt >= t0) & (tt <= t1)
        o = off[m]; mid = np.median(o); c = c + np.array([v[1], -v[0]]) * mid
        # Hits on the side of a wall lie lower, so its evenness is judged by the highest return in each half metre.
        bins = ((tt[m] - t0) / .5).astype(int); peak = np.full(bins.max() + 1, -99.); np.maximum.at(peak, bins, T[m] + sample(ground, X[m], Z[m], -440, -400, .5)); where = np.nonzero(peak > -98)[0]
        crest = np.polyfit(where * .5 + t0, peak[where], 1); even = float(np.median(np.abs(peak[where] - np.polyval(crest, where * .5 + t0))))
        h = T[m][np.argsort(tt[m])]; trend = np.polyval(np.polyfit(np.arange(len(h)), h, 1), np.arange(len(h)))
        all_m = known[box] & (np.abs(off - mid) < .4) & (tt >= t0) & (tt <= t1)
        taken[box] |= (np.abs(off - mid) < .6) & (tt > t0 - .3) & (tt < t1 + .3)
        aa, bb = c + v * t0, c + v * t1
        sides = [sample(ground, c[0] + v[0] * q - v[1] * e, c[1] + v[1] * q + v[0] * e, -440, -400, .5) for q in (t0, 0, t1) for e in (-.7, .7)]
        walls.append(dict(even=round(even, 3), bins=len(where), ya=round(float(np.polyval(crest, t0)), 2), yb=round(float(np.polyval(crest, t1)), 2), foot=round(float(min(sides)), 2), a=aa.round(2).tolist(), b=bb.round(2).tolist(), long=round(float(long), 1), wide=round(float(np.percentile(np.abs(o - mid), 80) * 2), 2),
            high=[round(float(g), 2) for g in np.percentile(h, [15, 50, 85])], rough=round(float(np.std(h - trend)), 2), light=int(np.median(light[box][m])), soft=round(float(soft[box][m].mean()), 2),
            full=round(float(m.sum() / max(1, all_m.sum())), 2), street=round(float(street[box][m].mean()), 2), walk=round(float(walk[box][m].mean()), 2)))
# ---- Shrubs: round patches, not on asphalt, and not part of a line ----------------------------------------------
solid &= ~taken & ~street
ids, sizes = label(solid)
order = np.argsort(ids, axis=None, kind="stable"); flat = ids.ravel()[order]
starts = np.searchsorted(flat, np.arange(len(sizes) + 1))
shrubs = []
for name in np.nonzero(sizes >= 8)[0]:
    if name == 0: continue
    cells = order[starts[name]:starts[name + 1]]
    j, i = np.divmod(cells, W)
    X, Z, T, S, L = X0 + (i + .5) * STEP, Z0 + (j + .5) * STEP, top.ravel()[cells], soft.ravel()[cells], light.ravel()[cells]
    todo = np.ones(len(cells), bool)
    while todo.sum() >= 8:
        q = np.nonzero(todo)[0]; s = q[np.argmax(T[q])]
        r = float(np.clip(T[s] * .75, .4, 1.3))
        d = np.hypot(X[q] - X[s], Z[q] - Z[s]); m = q[(d < r)]
        fill = len(m) * STEP * STEP / (np.pi * r * r)
        real = m[T[m] > 0]
        if fill > .42 and len(real) > 5:
            shrubs.append([round(float(X[m].mean()), 2), round(float(Z[m].mean()), 2), round(float(np.percentile(T[real], 90)), 2), round(r * float(np.sqrt(min(1, fill))), 2), int(np.median(L[real])), round(float(S[real].mean()), 2)])
        todo[q[d < r * 1.25]] = False

# ---- Steps: where a mapped flight falls more than a ramp would -------------------------------------------------------
flights = []
for way in json.load(open(sys.argv[5])):
    p = np.array(way["line"], float)
    d = np.hypot(*np.diff(p, axis=0).T); s = np.concatenate([[0], np.cumsum(d)])
    if len(p) < 2 or s[-1] < 1.2: continue
    # The mapped line often stops short of the first or last step.
    ends = [p[0] - (p[1] - p[0]) / max(d[0], .01) * 1.5, p[-1] + (p[-1] - p[-2]) / max(d[-1], .01) * 1.5]
    p = np.vstack([ends[0], p, ends[1]]); d = np.hypot(*np.diff(p, axis=0).T); s = np.concatenate([[0], np.cumsum(d)])
    t = np.arange(0, s[-1], .25); x, z = np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])
    if x.min() < X0 + 4 or x.max() > X0 + W * STEP - 4 or z.min() < Z0 + 4 or z.max() > Z0 + H * STEP - 4: continue
    k = np.clip(np.searchsorted(s, t, "right") - 1, 0, len(d) - 1); v = (p[k + 1] - p[k]) / d[k][:, None]
    rows = []
    for off in np.arange(-.75, .76, .25):
        a, b = x - v[:, 1] * off, z + v[:, 0] * off
        i, j = ((a - X0) / STEP).astype(int), ((b - Z0) / STEP).astype(int)
        q = np.where((count[j, i] > 0) & (np.abs(floor[j, i]) < 1.2), floor[j, i], np.nan)
        rows.append(sample(ground, a, b, -440, -400, .5) + q)
    y = np.nanmedian(np.array(rows), 0) if len(rows) else None
    good = ~np.isnan(y)
    if good.sum() < 5: continue
    y = np.interp(t, t[good], y[good])
    y = np.convolve(np.pad(y, 1, "edge"), [.25, .5, .25], "valid")
    slope = np.abs(np.convolve(np.pad(np.gradient(y, .25), 1, "edge"), [1 / 3] * 3, "valid"))
    on = np.concatenate([[False], slope > .24, [False]]); starts = np.nonzero(on[1:] & ~on[:-1])[0]; stops = np.nonzero(~on[1:] & on[:-1])[0]
    for a, b in zip(starts, stops):
        b = min(b, len(t) - 1); rise = abs(y[a] - y[b]); run = t[b] - t[a]
        if rise < .38 or run < .7: continue
        flights.append(dict(a=[round(float(x[a]), 2), round(float(z[a]), 2)], b=[round(float(x[b]), 2), round(float(z[b]), 2)], high=round(float(y[a]), 2), low=round(float(y[b]), 2), wide=way["width"], hall=bool(halls[int((z[a:b].mean() - Z0) / STEP), int((x[a:b].mean() - X0) / STEP)]), way=way["id"]))
print(len(walls), "lines", len(shrubs), "shrubs", len(flights), "flights", flush=True)
json.dump(dict(lines=walls, shrubs=shrubs, flights=flights), open(sys.argv[6], "w"))
