"""Small raster tools on one 0.25 m grid. Only numpy."""
import numpy as np

X0, Z0, STEP = -440, -360, 0.25
W, H = 5760, 5240

def _sum(a, r, axis):
    c = np.cumsum(np.pad(a.astype("f4"), [(r + 1, r) if k == axis else (0, 0) for k in (0, 1)], mode="edge"), axis=axis, dtype="f8")
    n = a.shape[axis]
    hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
    return (hi - np.take(c, np.arange(0, n), axis=axis)).astype("f4")
def blur(a, r):
    for _ in range(2): a = _sum(_sum(a, r, 0), r, 1) / (2 * r + 1) ** 2
    return a

def _shift(a, dz, dx, fill):
    out = np.full_like(a, fill)
    h, w = a.shape
    out[max(0, dz):h + min(0, dz), max(0, dx):w + min(0, dx)] = a[max(0, -dz):h + min(0, -dz), max(0, -dx):w + min(0, -dx)]
    return out
def dilate(m, r):
    """Round, by r cells."""
    out = m.copy()
    done = 0
    while done < r:
        near = out | _shift(out, 1, 0, False) | _shift(out, -1, 0, False) | _shift(out, 0, 1, False) | _shift(out, 0, -1, False)
        if done % 2: near |= _shift(out, 1, 1, False) | _shift(out, -1, -1, False) | _shift(out, 1, -1, False) | _shift(out, -1, 1, False)
        out = near
        done += 1
    return out
erode = lambda m, r: ~dilate(~m, r)

def median3(a):
    stack = np.stack([_shift(a, j, i, np.nan) for j in (-1, 0, 1) for i in (-1, 0, 1)])
    stack.sort(axis=0)  # nan goes last
    count = (~np.isnan(stack)).sum(0)
    out = np.take_along_axis(stack, np.maximum(0, (count - 1) // 2)[None], 0)[0]
    out[np.isnan(a) & (count < 4)] = np.nan
    return out

def label(m):
    """Connected patches by runs. Returns ids and the size of each, 0 being the background."""
    h, w = m.shape
    d = np.diff(np.pad(m.astype("i1"), ((0, 0), (1, 1))), axis=1)
    rows, starts = np.nonzero(d == 1)
    _, stops = np.nonzero(d == -1)
    n = len(rows)
    parent = list(range(n))
    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]; i = parent[i]
        return i
    first = np.searchsorted(rows, np.arange(h + 1))
    s, e = starts.tolist(), stops.tolist()
    for r in range(1, h):
        a, a1, b, b1 = first[r - 1], first[r], first[r], first[r + 1]
        while a < a1 and b < b1:
            if s[a] < e[b] and s[b] < e[a]:
                p, q = find(a), find(b)
                if p != q: parent[q] = p
            if e[a] < e[b]: a += 1
            else: b += 1
    roots = np.array([find(i) for i in range(n)]) if n else np.zeros(0, int)
    names, back = np.unique(roots, return_inverse=True)
    ids = np.zeros(h * w + 1, "i4")
    at = rows * w
    np.add.at(ids, at + starts, back + 1); np.add.at(ids, at + stops, -(back + 1))
    ids = np.cumsum(ids)[:-1].reshape(h, w)
    sizes = np.bincount(back + 1, (stops - starts), len(names) + 1).astype(int) if n else np.zeros(1, int)
    return ids, sizes

def resample(line, step):
    line = np.asarray(line, float)
    d = np.hypot(*np.diff(line, axis=0).T)
    line = np.concatenate([line[:1], line[1:][d > 1e-6]]); d = d[d > 1e-6]
    if not len(d): return line
    s = np.concatenate([[0], np.cumsum(d)])
    t = np.linspace(0, s[-1], max(2, int(round(s[-1] / step)) + 1))
    return np.stack([np.interp(t, s, line[:, k]) for k in (0, 1)], 1)

def simplify(line, tolerance):
    line = np.asarray(line, float)
    keep = np.zeros(len(line), bool); keep[[0, -1]] = True
    if len(line) > 3 and np.hypot(*(line[0] - line[-1])) < 1e-6:
        far = int(np.argmax(np.hypot(*(line - line[0]).T))); keep[far] = True; stack = [(0, far), (far, len(line) - 1)]
    else: stack = [(0, len(line) - 1)]
    while stack:
        a, b = stack.pop()
        if b - a < 2: continue
        d = line[b] - line[a]; l = np.hypot(*d) or 1e-9
        off = np.abs((line[a + 1:b, 0] - line[a, 0]) * d[1] - (line[a + 1:b, 1] - line[a, 1]) * d[0]) / l
        k = int(np.argmax(off))
        if off[k] > tolerance: keep[a + 1 + k] = True; stack += [(a, a + 1 + k), (a + 1 + k, b)]
    return line[keep]

def coverage(rings, lines):
    """Cells whose middle lies in a ring or within half a width of a line."""
    out = np.zeros((H, W), bool)
    for ring in rings:
        ring = np.asarray(ring, float)[:, :2]
        c0, c1 = [int(np.clip(np.floor((v - X0) / STEP), 0, W)) for v in (ring[:, 0].min(), ring[:, 0].max() + STEP)]
        r0, r1 = [int(np.clip(np.floor((v - Z0) / STEP), 0, H)) for v in (ring[:, 1].min(), ring[:, 1].max() + STEP)]
        if c1 <= c0 or r1 <= r0: continue
        x = X0 + (np.arange(c0, c1) + 0.5) * STEP; z = Z0 + (np.arange(r0, r1) + 0.5) * STEP
        odd = np.zeros((r1 - r0, c1 - c0), bool)
        for (ax, az), (bx, bz) in zip(ring, np.roll(ring, -1, 0)):
            if az == bz: continue
            hit = (az > z) != (bz > z)
            odd ^= hit[:, None] & (x[None] < (bx - ax) * (z - az)[:, None] / (bz - az) + ax)
        out[r0:r1, c0:c1] |= odd
    for line, half in lines:
        for (ax, az), (bx, bz) in zip(line[:-1], line[1:]):
            c0, c1 = [int(np.clip(np.floor((v - X0) / STEP), 0, W)) for v in (min(ax, bx) - half, max(ax, bx) + half + STEP)]
            r0, r1 = [int(np.clip(np.floor((v - Z0) / STEP), 0, H)) for v in (min(az, bz) - half, max(az, bz) + half + STEP)]
            if c1 <= c0 or r1 <= r0: continue
            x = X0 + (np.arange(c0, c1) + 0.5) * STEP - ax; z = (Z0 + (np.arange(r0, r1) + 0.5) * STEP - az)[:, None]
            dx, dz = bx - ax, bz - az
            t = np.clip((x * dx + z * dz) / (dx * dx + dz * dz or 1), 0, 1)
            out[r0:r1, c0:c1] |= (x - t * dx) ** 2 + (z - t * dz) ** 2 <= half * half
    return out

def contours(a, level):
    """Closed outlines of a > level, in metres. The higher side is on the left when z points down."""
    a = np.pad(a, 1, constant_values=0) - level
    h, w = a.shape
    up = a > 0
    code = up[:-1, :-1] * 1 + up[:-1, 1:] * 2 + up[1:, 1:] * 4 + up[1:, :-1] * 8
    rows, cols = np.nonzero((code > 0) & (code < 15))
    # Edges: 0 top, 1 right, 2 bottom, 3 left. Each case joins one edge to another.
    table = {1: [(3, 0)], 2: [(0, 1)], 3: [(3, 1)], 4: [(1, 2)], 5: [(3, 0), (1, 2)], 6: [(0, 2)], 7: [(3, 2)], 8: [(2, 3)], 9: [(2, 0)], 10: [(0, 1), (2, 3)], 11: [(2, 1)], 12: [(1, 3)], 13: [(1, 0)], 14: [(0, 3)]}
    def name(r, c, e): return (r, c, 0) if e == 0 else (r, c + 1, 1) if e == 1 else (r + 1, c, 0) if e == 2 else (r, c, 1)
    after = {}
    for r, c in zip(rows.tolist(), cols.tolist()):
        for p, q in table[int(code[r, c])]: after[name(r, c, p)] = name(r, c, q)
    def place(key):
        r, c, down = key
        p, q = a[r, c], a[r + down, c + 1 - down]
        t = p / (p - q)
        return (X0 + (c - 0.5 + (0 if down else t)) * STEP, Z0 + (r - 0.5 + (t if down else 0)) * STEP)
    out = []
    while after:
        first, key = after.popitem(); ring = [first]
        while key != first and key in after: ring.append(key); key = after.pop(key)
        out.append(np.array([place(k) for k in ring]))
    return out
