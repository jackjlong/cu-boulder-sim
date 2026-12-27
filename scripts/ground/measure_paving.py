"""Paving of Main Campus as the laser scan saw it on 29 May 2020, from the brightness of its ground returns.

Asphalt is dark, concrete is in the middle, grass is bright. Every mapped walk and street is moved sideways and widened to
the edges the scan shows. Paving that no map has is added as outlines, and mapped paving that is lawn is taken away.
Under trees and parked cars the scan sees nothing and the map stays.

  python3 scripts/ground/measure_paving.py <survey.json> <light25.npy> <rasters.npz> <out.json>

The inputs are made on this Mac from the public USGS points (see data/processed/boulder/main-campus/scan/README.md)."""
import json, sys
import numpy as np
from shapes import X0, Z0, W, H, STEP, blur, contours, coverage, dilate, erode, label, median3, resample, simplify

survey = json.load(open(sys.argv[1]))
light = median3(np.load(sys.argv[2]))
rasters = np.load(sys.argv[3])

# The rasters have 0.5 m cells from (-450, -360).
def grid(a):
    c0, r0 = int((X0 + 450) * 2), int((Z0 + 360) * 2)
    out = np.full((H // 2, W // 2), np.nan, "f4")
    part = a[r0:r0 + H // 2, c0:c0 + W // 2]
    out[: part.shape[0], : part.shape[1]] = part
    return np.repeat(np.repeat(out, 2, 0), 2, 1)
above = grid(rasters["top"]) - grid(rasters["ground"])
halls = coverage([np.array(r) for r in survey["halls"]], [])
tall = dilate(np.nan_to_num(above, nan=0) > 1.6, 3)
sure = ~np.isnan(light) & ~tall & ~halls

ASPHALT, PAVED, GRASS = 1230, 2250, 2500

def profile(line, reach):
    pts = resample(line, 1.0)
    d = np.gradient(pts, axis=0) if len(pts) > 1 else np.array([[1, 0]])
    d /= np.maximum(np.hypot(d[:, 0], d[:, 1]), 1e-6)[:, None]
    n = np.stack([-d[:, 1], d[:, 0]], 1)
    off = np.arange(-reach, reach + 0.01, 0.25)
    x = pts[:, None, 0] + n[:, None, 0] * off
    z = pts[:, None, 1] + n[:, None, 1] * off
    c = np.clip(((x - X0) / STEP).astype(int), 0, W - 1)
    r = np.clip(((z - Z0) / STEP).astype(int), 0, H - 1)
    return pts, n, off, np.where(sure[r, c], light[r, c], np.nan)

def edges(values, off, inside, outside, long):
    """Where paving ends on each side, for each row, or nan."""
    out = np.full((len(values), 2), np.nan)
    mid = len(off) // 2
    for i, row in enumerate(values):
        paved = row < inside
        beyond = row > outside
        near = [k for k in range(max(0, mid - 4), min(len(off), mid + 5)) if paved[k]]
        if not near: continue
        start = min(near, key=lambda k: abs(k - mid))
        for s, way in ((0, -1), (1, 1)):
            k = start
            # Past `long` bright cells in a row the paving has ended. Fewer are a painted line.
            while 0 <= k + way < len(off) and not all(0 <= k + way * j < len(off) and beyond[k + way * j] for j in range(1, long + 1)): k += way
            if not 0 <= k + way < len(off): continue
            # Step back over cells without a return.
            gap = k
            while gap != start and np.isnan(row[gap]): gap -= way
            if abs(k - gap) > 3: continue
            out[i, s] = (off[gap] + off[k + way]) / 2
    return out

def smooth(a, reach):
    """Running median that needs a few good values, with the gaps bridged."""
    out = np.full(len(a), np.nan)
    for i in range(len(a)):
        w = a[max(0, i - reach): i + reach + 1]
        w = w[~np.isnan(w)]
        if len(w) >= 3: out[i] = np.median(w)
    return out

ways, moved, widths = [], [], []
for w in survey["ways"]:
    line = np.array(w["line"], float)
    if not ((line[:, 0] > X0 + 8) & (line[:, 0] < X0 + W * STEP - 8) & (line[:, 1] > Z0 + 8) & (line[:, 1] < Z0 + H * STEP - 8)).any(): continue
    if w["tunnel"] or w["bridge"]: continue
    half, street = w["width"] / 2, w["kind"] == "street"
    entry = {"id": w["id"], "kind": w["kind"], "surface": w["surface"], "name": w["name"], "cls": w["cls"]}
    if w["kind"] == "crossing" or len(resample(line, 1.0)) < 3:
        ways.append({**entry, "line": np.round(line, 2).tolist(), "half": round(half, 2), "seen": 0}); continue
    pts, n, off, v = profile(line, half + (5 if street else 3))
    dark = street and np.nanmedian(np.where(np.abs(off) < 1.5, v, np.nan)) < ASPHALT if np.isfinite(np.where(np.abs(off) < 1.5, v, np.nan)).any() else street
    e = edges(v, off, ASPHALT if dark else PAVED, (ASPHALT + 120) if dark else GRASS, 4 if dark else 2)
    seen = int((~np.isnan(e).any(1)).sum())
    typical = [np.nanmedian(e[:, s]) if (~np.isnan(e[:, s])).sum() >= 4 else np.nan for s in (0, 1)]
    if np.isnan(typical).all(): sides = np.tile([-half, half], (len(pts), 1))
    else:
        if np.isnan(typical[0]): typical[0] = typical[1] - 2 * half
        if np.isnan(typical[1]): typical[1] = typical[0] + 2 * half
        sides = np.stack([smooth(e[:, s], 8) for s in (0, 1)], 1)
        for s in (0, 1):
            col = sides[:, s]
            col = np.where(np.abs(col - typical[s]) > 1.6, np.nan, col)
            ok = ~np.isnan(col)
            sides[:, s] = np.interp(np.arange(len(col)), np.flatnonzero(ok), col[ok]) if ok.any() else typical[s]
    middle, width = sides.mean(1), sides[:, 1] - sides[:, 0]
    ends = np.clip(np.minimum(np.arange(len(pts)), np.arange(len(pts))[::-1]) / 4, 0.0, 1)
    if len(pts) > 6: middle = np.convolve(np.pad(middle, 3, mode="edge"), np.ones(7) / 7, "valid")
    line2 = pts + n * middle[:, None]
    ways.append({**entry, "line": np.round(simplify(line2, 0.06), 2).tolist(), "half": round(float(np.median(width)) / 2, 2), "seen": seen})
    if seen > 5: moved.append(abs(np.median(middle))); widths.append((np.median(width), 2 * half))
print(len(ways), "ways,", len(moved), "measured; moved by median", np.round(np.median(moved), 2), "most", np.round(np.max(moved), 2))

# ---- What the map does not have ------------------------------------------------
asphalt_lines = [w for w in ways if w["kind"] == "street"]
shapes = [np.array(p["ring"], float)[:, :2] for p in survey["plazas"]] + [np.array(r, float) for r in survey["parking"]]
mapped = coverage(shapes, [(np.array(w["line"]), w["half"]) for w in ways])
paved = sure & (light < 2100)
grass = sure & (light > 2700)
# Cars, lamps and noise leave small holes.
solid = erode(dilate(paved, 5), 5) & ~halls & ~grass
solid = dilate(erode(solid, 3), 3) & solid
extra = solid & ~dilate(mapped, 2)
extra = dilate(erode(extra, 2), 2) & extra
ids, sizes = label(extra)
# A patch counts if the scan saw most of it, and a dark one only where it touches a street: soil under trees is dark too.
real = np.bincount(ids[paved], minlength=len(sizes)) / np.maximum(sizes, 1)
dark_part = np.bincount(ids[paved & (light < ASPHALT)], minlength=len(sizes)) / np.maximum(sizes, 1)
by_street = np.zeros(len(sizes), bool)
by_street[np.unique(ids[dilate(coverage([np.array(r) for r in survey["parking"]], [(np.array(w["line"]), w["half"]) for w in asphalt_lines]), 5)])] = True
keep = np.isin(ids, [i for i in range(1, len(sizes)) if sizes[i] * STEP * STEP >= 14 and real[i] > 0.6 and (dark_part[i] < 0.4 or by_street[i])])
# Reach a little under the mapped paving, so no seam is left.
grown = dilate(keep, 4) & (mapped | keep)
extra_rings = []
for ring in contours(blur(grown.astype("f4"), 2), 0.5):
    if len(ring) < 8: continue
    a = 0.5 * np.sum(ring[:, 0] * np.roll(ring[:, 1], -1) - np.roll(ring[:, 0], -1) * ring[:, 1])
    if abs(a) < 6: continue
    c = ((ring[:, 0] - X0) / STEP).astype(int).clip(0, W - 1); r = ((ring[:, 1] - Z0) / STEP).astype(int).clip(0, H - 1)
    extra_rings.append((a, simplify(ring, 0.33)))
def tone(ring):
    m = ring.min(0), ring.max(0)
    lo = ((m[0] - [X0, Z0]) / STEP).astype(int).clip(0); hi = ((m[1] - [X0, Z0]) / STEP).astype(int)
    k = np.s_[lo[1]:hi[1] + 1, lo[0]:hi[0] + 1]
    part = light[k][keep[k] & sure[k]]
    return float(np.median(part)) if len(part) else 1500.0
# How brown the aerial of 2019 has each patch: concrete is grey, mulch and soil are not. Shadows are left out.
colour = np.repeat(np.repeat(np.load(sys.argv[2].replace("light25.npy", "grids.npz"))["rgb"], 2, 0), 2, 1)[:H, :W].astype("f4")
lit = keep & (colour.sum(2) > 230)
count = np.bincount(ids[lit], minlength=len(sizes)); red, blue = (np.bincount(ids[lit], colour[..., k][lit], len(sizes)) for k in (0, 2))
def brown(ring):
    c = ((ring[:, 0] - X0) / STEP).astype(int).clip(3, W - 4); r = ((ring[:, 1] - Z0) / STEP).astype(int).clip(3, H - 4)
    near = np.concatenate([ids[r + j, c + i] for j in (-3, 0, 3) for i in (-3, 0, 3)]); near = near[near > 0]
    if not len(near): return 0
    i = np.bincount(near).argmax()
    return round(float((red[i] - blue[i]) / max(red[i], 1)), 2) if count[i] > 40 else 0
out_rings = [{"ring": np.round(r, 2).tolist(), "light": round(tone(r)), "hole": bool(a < 0), "brown": brown(r)} for a, r in extra_rings]
lost = grass & mapped & ~dilate(coverage([], [(np.array(w["line"]), w["half"] + 0.3) for w in ways]), 1)
lost = dilate(erode(erode(dilate(lost, 1), 1), 3), 3)
lids, lsizes = label(lost)
lost = np.isin(lids, [i for i in np.flatnonzero(lsizes * STEP * STEP >= 10) if i])
lost_rings = [np.round(simplify(r, 0.3), 2).tolist() for r in contours(blur(lost.astype("f4"), 1), 0.5) if len(r) > 8]
# ---- Concrete bands where a walk crosses a street, and how bright the paving is ---
road = coverage([], [(np.array(w["line"]), w["half"]) for w in asphalt_lines])
bands = []
for w in ways:
    if w["kind"] == "street": continue
    pts = resample(np.array(w["line"]), 0.5)
    c = ((pts[:, 0] - X0) / STEP).astype(int).clip(0, W - 1); r = ((pts[:, 1] - Z0) / STEP).astype(int).clip(0, H - 1)
    on = road[r, c]
    for piece in np.split(np.arange(len(pts)), np.flatnonzero(np.diff(on.astype(int))) + 1):
        if not on[piece[0]] or not 7 <= len(piece) <= 48: continue
        q = pts[piece]; d = q[-1] - q[0]; d /= max(np.hypot(*d), 1e-6)
        o = np.arange(-1, 1.01, 0.25)
        x = q[:, None, 0] - d[1] * o; z = q[:, None, 1] + d[0] * o
        v = light[((z - Z0) / STEP).astype(int).clip(0, H - 1), ((x - X0) / STEP).astype(int).clip(0, W - 1)]; v = v[~np.isnan(v)]
        if len(v) > 30 and np.median(v) > 1330 and (v > 2500).mean() < 0.12: bands.append({"line": np.round([q[0], q[-1]], 2).tolist(), "half": round(max(1.2, w["half"]), 2)})
import gzip
ok = sure & (light < 2300)
part = lambda a: a.reshape(H // 4, 4, W // 4, 4).sum((1, 3))
n = part(ok.astype("f4")); one = np.where(n > 5, part(np.where(ok, light, 0)) / np.maximum(n, 1), 0)
with open(sys.argv[4].replace(".json", "-light.bin.gz"), "wb") as f: f.write(gzip.compress(np.clip(one / 9, 0, 255).astype("u1").tobytes(), 9, mtime=0))
json.dump({"ways": ways, "bands": bands, "added": out_rings, "lawn": lost_rings}, open(sys.argv[4], "w"), separators=(",", ":"))
print(len(bands), "concrete bands")
print("added", len(out_rings), "outlines,", round(keep.sum() * STEP * STEP), "m2; back to lawn", len(lost_rings), round(lost.sum() * STEP * STEP), "m2")
w = np.array(widths); print("width change: median", np.round(np.median(w[:, 0] - w[:, 1]), 2))
