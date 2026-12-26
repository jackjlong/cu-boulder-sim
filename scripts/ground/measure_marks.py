"""Road paint as the laser scan saw it: crosswalk bars, stop bars, lane lines and parking stalls.

White paint is far brighter than asphalt in the scan, even a 10 cm line lifts a 25 cm cell.

  python3 scripts/ground/measure_marks.py <survey.json> <paving.json> <light25.npy> <out.json>"""
import json, sys
import numpy as np
from shapes import X0, Z0, W, H, STEP, blur, coverage, dilate, erode, label, resample, simplify

survey, paving = json.load(open(sys.argv[1])), json.load(open(sys.argv[2]))
light = np.load(sys.argv[3])
hole = np.isnan(light)
filled = np.where(hole, 0, light)
near = blur((~hole).astype("f4"), 4)
around = np.where(near > 0.05, blur(np.minimum(filled, 1300).astype("f4") * ~hole, 4) / np.maximum(near, 1e-3), 9999)
streets = [w for w in paving["ways"] if w["kind"] == "street"]
road = coverage([np.array(r) for r in survey["parking"]] + [np.array(r["ring"]) for r in paving["added"] if r["light"] < 1230 and not r["hole"]], [(np.array(w["line"]), w["half"] + 0.2) for w in streets])
dark = road & (around < 1210)

# ---- Bars -----------------------------------------------------------------
bright = dark & ~hole & (light > 2500)
ids, sizes = label(bright)
rows, cols = np.nonzero(ids)
order = np.argsort(ids[rows, cols], kind="stable")
rows, cols = rows[order], cols[order]
starts = np.searchsorted(ids[rows, cols], np.arange(1, len(sizes) + 1))
bars = []
for i in range(1, len(sizes)):
    if not 7 <= sizes[i] <= 100: continue
    r, c = rows[starts[i - 1]:starts[i]], cols[starts[i - 1]:starts[i]]
    p = np.stack([X0 + (c + 0.5) * STEP, Z0 + (r + 0.5) * STEP], 1)
    m = p.mean(0); q = p - m
    value, vector = np.linalg.eigh(q.T @ q / len(q))
    long, wide = q @ vector[:, 1], q @ vector[:, 0]
    l, w = [np.percentile(v, 96) - np.percentile(v, 4) + STEP for v in (long, wide)]
    full = len(p) * STEP * STEP / (l * w)
    if full < 0.6 or not 1.0 <= l <= 9 or not 0.3 <= w <= 1.1: continue
    mid = m + vector[:, 1] * (np.percentile(long, 96) + np.percentile(long, 4)) / 2 + vector[:, 0] * (np.percentile(wide, 96) + np.percentile(wide, 4)) / 2
    bars.append([*np.round(mid, 2).tolist(), round(float(np.degrees(np.arctan2(vector[1, 1], vector[0, 1])) % 180), 1), round(float(l), 2), round(float(w), 2)])

# ---- Lines -----------------------------------------------------------------
lifted = np.where(hole | (light > 4200), np.nan, np.clip(light - around, -500, 900))
def look(x, z):
    c = np.floor((x - X0) / STEP).astype(int).clip(0, W - 1); r = np.floor((z - Z0) / STEP).astype(int).clip(0, H - 1)
    return np.where(dark[r, c], lifted[r, c], np.nan)
def frame(line, step):
    pts = resample(line, step)
    d = np.gradient(pts, axis=0); d /= np.maximum(np.hypot(d[:, 0], d[:, 1]), 1e-9)[:, None]
    if len(pts) > 8:
        k = np.ones(5) / 5
        d = np.stack([np.convolve(np.pad(d[:, j], 2, mode="edge"), k, "valid") for j in (0, 1)], 1); d /= np.hypot(d[:, 0], d[:, 1])[:, None]
    return pts, d, np.stack([-d[:, 1], d[:, 0]], 1)
mean = lambda a, axis: np.nansum(a, axis) / np.maximum(1, (~np.isnan(a)).sum(axis))

lanes = []
for w in streets:
    line = np.array(w["line"])
    if w["half"] < 2.6 or np.hypot(*np.diff(line, axis=0).T).sum() < 24: continue
    pts, d, n = frame(line, 1.0)
    off = np.arange(-w["half"] + 0.6, w["half"] - 0.59, 0.125)
    v = look(pts[:, None, 0] + n[:, None, 0] * off, pts[:, None, 1] + n[:, None, 1] * off)
    if (~np.isnan(v)).mean() < 0.2: continue
    reach, tracks = 8, []
    for i in range(0, len(pts), 4):
        part = v[max(0, i - reach): i + reach + 1]
        m = mean(part, 0); good = (~np.isnan(part)).mean(0) > 0.35
        m = np.where(good, m, 0); m = np.convolve(m, [0.25, 0.5, 0.25], "same")
        base = np.array([np.median(m[max(0, k - 8): k + 9]) for k in range(len(m))])
        lift = m - base
        peaks = [k for k in range(1, len(m) - 1) if lift[k] > 120 and lift[k] >= lift[k - 1] and lift[k] > lift[k + 1]]
        for k in peaks:
            best = min((t for t in tracks if i - t[-1][0] <= 12 and t[-1][0] < i), key=lambda t: abs(t[-1][1] - off[k]), default=None)
            if best is not None and abs(best[-1][1] - off[k]) < 0.45: best.append((i, off[k], lift[k]))
            else: tracks.append([(i, off[k], lift[k])])
    for t in tracks:
        if t[-1][0] - t[0][0] < 20: continue
        at = np.arange(t[0][0], t[-1][0] + 1); o = np.interp(at, [p[0] for p in t], [p[1] for p in t])
        if len(o) > 7: o = np.convolve(np.pad(o, 3, mode="edge"), np.ones(7) / 7, "valid")
        fine = np.nanmax(np.stack([look(pts[at, 0] + n[at, 0] * (o + e), pts[at, 1] + n[at, 1] * (o + e)) for e in (-0.2, 0, 0.2)] + [np.full(len(at), -999.0)]), 0)
        known = fine > -900
        if known.sum() < 10: continue
        share = float((fine[known] > 170).mean())
        lanes.append({"line": np.round(simplify(pts[at] + n[at] * o[:, None], 0.06), 2).tolist(), "share": round(share, 2), "lift": round(float(np.median([p[2] for p in t]))), "off": round(float(np.median(o)), 2), "half": w["half"], "id": w["id"], "name": w["name"]})

# ---- Stalls ----------------------------------------------------------------
SIZES = np.arange(2.4, 3.05, 0.05)
lot = coverage([np.array(r) for r in survey["parking"]], [])
halls = coverage([np.array(r) for r in survey["halls"]], [])
# Where a stall can be: asphalt, or a gap in it that a parked car left.
room = ~halls & (dark | (hole & dilate(dark, 6)))
def is_room(x, z):
    c = np.floor((x - X0) / STEP).astype(int).clip(0, W - 1); r = np.floor((z - Z0) / STEP).astype(int).clip(0, H - 1)
    return room[r, c], lot[r, c]
def rows_beside(w):
    out = []
    if w["cls"][0] != "service" and w["name"]: return out
    line = np.array(w["line"], float)
    if np.hypot(*np.diff(line, axis=0).T).sum() < 9: return out
    pts, d, n = frame(line, 0.125)
    L = len(pts)
    for side in (-1, 1):
        best = None
        for lean in (0, 30, -30, 45, -45, 18, -18):
            c, t = np.cos(np.radians(lean)), np.tan(np.radians(lean))
            for start in np.arange(1.4, 6.6, 0.6):
                deep = np.arange(0.3, 4.6, 0.25) * c
                x = pts[:, None, 0] + n[:, None, 0] * side * (start + deep) + d[:, None, 0] * t * deep
                z = pts[:, None, 1] + n[:, None, 1] * side * (start + deep) + d[:, None, 1] * t * deep
                v = look(x, z)
                seen = (~np.isnan(v)).mean(1)
                if seen.mean() < 0.15: continue
                m = np.where(seen > 0.25, mean(v, 1), 0)
                m = m - np.convolve(np.pad(m, 10, mode="edge"), np.ones(21) / 21, "valid")
                m = np.clip(np.convolve(m, [0.25, 0.5, 0.25], "same"), -200, 400)
                gain = np.append(np.where(seen > 0.25, m - 45, -8), -1e4)
                for size in SIZES / c:
                    count = int(L * 0.125 / size) + 1
                    if count < 3: continue
                    k = np.round((np.arange(0, size, 0.125)[:, None] + np.arange(count) * size) / 0.125).astype(int)
                    total = np.cumsum(np.concatenate([np.zeros((len(k), 1)), gain[np.minimum(k, L)]], 1), 1)
                    rise = total - np.minimum.accumulate(total, 1)
                    # The best run of stalls along this row.
                    for f in np.argsort(rise.max(1))[-2:]:
                        e = int(np.argmax(rise[f])); b = int(np.argmin(total[f, : e + 1]))
                        score = rise[f, e] / np.sqrt(max(3, e - b))
                        if e - b >= 4 and (best is None or score > best[0]): best = (score, lean, start, size, k[f, b:e], float(np.mean(m[k[f, b:e]])))
        if best and best[0] > 130 and best[5] > 70:
            score, lean, start, size, k, lift = best
            t, s = np.tan(np.radians(lean)), np.cos(np.radians(lean))
            # Carry the row on past parked cars, to the end of the asphalt.
            whole = np.round(np.arange(k[0] * 0.125 % size, (L - 1) * 0.125, size) / 0.125).astype(int); whole = whole[whole < L]
            deep = np.arange(0.4, 4.6, 0.3) * s
            px = pts[whole, 0][:, None] + n[whole, 0][:, None] * side * (start + deep) + d[whole, 0][:, None] * t * deep
            pz = pts[whole, 1][:, None] + n[whole, 1][:, None] * side * (start + deep) + d[whole, 1][:, None] * t * deep
            free, inside = is_room(px, pz)
            fine = free.mean(1) > 0.7
            i0 = int(np.argmin(np.abs(whole - k[0]))); i1 = int(np.argmin(np.abs(whole - k[-1])))
            while i0 > 0 and fine[i0 - 1]: i0 -= 1
            while i1 < len(whole) - 1 and fine[i1 + 1]: i1 += 1
            k = whole[i0: i1 + 1]
            if inside[i0: i1 + 1].mean() < 0.5 and (w["cls"][0] != "service" or score < 230): continue
            a = pts[k] + n[k] * side * start
            b = pts[k] + n[k] * side * (start + 4.9 * s) + d[k] * t * 4.9 * s
            out.append({"id": w["id"], "lines": np.round(np.concatenate([a, b], 1), 2).tolist(), "lean": lean, "size": round(float(size), 2), "score": round(float(score)), "lift": round(lift)})
    return out
extra = json.load(open(sys.argv[5])) if len(sys.argv) > 5 else []
if __name__ == "__main__":
    import multiprocessing as mp
    with mp.get_context("fork").Pool(5) as pool: stalls = [row for rows in pool.imap(rows_beside, [*streets, *extra], 4) for row in rows]
    # Two aisles can find the same row. Keep the clearer one.
    stalls.sort(key=lambda s: -s["score"])
    taken, kept = [], []
    for row in stalls:
        lines = np.array(row["lines"]); mid = (lines[:, :2] + lines[:, 2:]) / 2
        if taken:
            all_mid = np.concatenate(taken)
            clear = np.array([np.hypot(*(all_mid - m).T).min() > 2.2 for m in mid])
            lines, mid = lines[clear], mid[clear]
        if len(lines) < 3: continue
        taken.append(mid); kept.append({**row, "lines": lines.tolist()})
    stalls = kept
    # What each bright patch is: a bar of a crosswalk, a stop bar, or a sign painted on the lane.
    P = np.array([b[:2] for b in bars]); A = np.array([b[2] for b in bars])
    for b in bars:
        turn = np.abs((A - b[2] + 90) % 180 - 90); u = np.radians(b[2]); r = P - b[:2]
        across = np.abs(-np.sin(u) * r[:, 0] + np.cos(u) * r[:, 1]); along = np.abs(np.cos(u) * r[:, 0] + np.sin(u) * r[:, 1])
        ladder = ((turn < 25) & (across > 0.7) & (across < 3) & (along < 1.5)).any()
        b.append("bar" if ladder and b[3] < 5 else "stop" if b[3] > 2.7 else "disabled" if b[3] < 1.75 and b[4] > 0.7 and lot[int((b[1] - Z0) / STEP), int((b[0] - X0) / STEP)] else "sign")
    lanes_of = coverage([], [(np.array(w["line"]), w["half"] - 0.7) for w in streets if w["half"] > 2.8 and w["cls"][0] != "service"])
    bars = [b for b in bars if b[5] in ("bar", "disabled") or lanes_of[int((b[1] - Z0) / STEP), int((b[0] - X0) / STEP)] and b[3] > 1.4]
    colour = np.load(sys.argv[3].replace("light25.npy", "grids.npz"))["rgb"].astype("f4")
    def warm(x, z):
        c = ((x - X0) * 2).astype(int).clip(0, colour.shape[1] - 1); r = ((z - Z0) * 2).astype(int).clip(0, colour.shape[0] - 1)
        return colour[r, c, 0] - colour[r, c, 2]
    kept = []
    for t in lanes:
        if t["share"] < 0.28 or t["lift"] < 130: continue
        pts, d, n = frame(np.array(t["line"]), 1.0)
        at = [np.median(warm(pts[:, 0] + n[:, 0] * o, pts[:, 1] + n[:, 1] * o)) for o in (-1.5, 0, 1.5)]
        t["yellow"] = round(float(at[1] - (at[0] + at[2]) / 2), 1); kept.append(t)
    lanes = kept
    json.dump({"bars": bars, "lanes": lanes, "stalls": stalls}, open(sys.argv[4], "w"), separators=(",", ":"))
    print(len(bars), "bars,", len(lanes), "lane lines,", len(stalls), "rows of stalls,", sum(len(s["lines"]) for s in stalls), "stall lines", {k: sum(b[5] == k for b in bars) for k in ("bar", "stop", "sign", "disabled")})
