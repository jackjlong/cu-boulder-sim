"""Heights of the walls, seats and hedges that were traced by eye over the picture of the scan, where the search for
straight lines in measure_low.py cannot see them: curves, and pieces beside a hall.
    python3 measure_traced.py low.npz ground.f32 out.json
Each line is moved sideways up to 0.4 m onto the highest returns. Top: the middle of the highest returns along each piece. Foot: the
lowest ground beside it. `soft` is the share of split returns, which is high for leaves."""
import json, sys
import numpy as np

def arc(x, z, r, a, b, step=1.4):
    """Points round a middle, degrees from east to south."""
    n = max(2, round(abs(b - a) * np.pi / 180 * r / step) + 1)
    return [[x + r * np.cos(np.radians(t)), z + r * np.sin(np.radians(t))] for t in np.linspace(a, b, n)]
LINES = json.loads(open(__file__.replace("measure_traced.py", "traced.json")).read())["lines"]
low = np.load(sys.argv[1]); top, soft = low["top"], low["soft"]
ground = np.fromfile(sys.argv[2], "f4").reshape(2721, 2961)
def base(x, z):
    u, v = (x + 440) * 2, (z + 400) * 2; i, j = int(u), int(v); a, b = u - i, v - j
    return float((ground[j, i] * (1 - a) + ground[j, i + 1] * a) * (1 - b) + (ground[j + 1, i] * (1 - a) + ground[j + 1, i + 1] * a) * b)
out = []
for line in LINES:
    pts = arc(*line["arc"]) if "arc" in line else line["line"]
    pieces = []
    for (ax, az), (bx, bz) in zip(pts, pts[1:]):
        long = np.hypot(bx - ax, bz - az); dx, dz = (bx - ax) / long, (bz - az) / long
        t = np.arange(.12, long, .25); best = None
        for off in np.arange(-.4, .45, .1):
            x, z = ax + dx * t - dz * off, az + dz * t + dx * off
            i, j = ((x + 440) * 4).astype(int), ((z + 360) * 4).astype(int); h = top[j, i]; seen = h > -1
            if seen.sum() < 2: continue
            score = np.median(h[seen]) - abs(off) * .1
            if best is None or score > best[0]: best = (score, off, h, seen, soft[j, i], x, z)
        if best is None: continue
        _, off, h, seen, s, x, z = best
        g = np.array([base(p, q) for p, q in zip(x, z)])
        y = float(np.median((h + g)[seen])); foot = min(min(base(ax - dz * k, az + dx * k), base(bx - dz * k, bz + dx * k)) for k in (-.7, .7))
        pieces.append(dict(a=[round(ax - dz * off, 2), round(az + dx * off, 2)], b=[round(bx - dz * off, 2), round(bz + dx * off, 2)], top=round(y, 2), foot=round(foot, 2), high=round(float(np.percentile(h[seen], 70)), 2), even=round(float(h[seen].std()), 2), soft=round(float(s[seen].mean()), 2)))
    out.append(dict({k: v for k, v in line.items() if k not in ("line", "arc")}, pieces=pieces))
    if pieces: print(line["name"], "top %.2f to %.2f" % (min(p["top"] for p in pieces), max(p["top"] for p in pieces)), "high %.2f" % np.median([p["high"] for p in pieces]), "uneven %.2f" % np.median([p["even"] for p in pieces]), "soft %.2f" % np.median([p["soft"] for p in pieces]), len(pieces), "pieces")
    else: print(line["name"], "nothing seen")
json.dump(out, open(sys.argv[3], "w"))
