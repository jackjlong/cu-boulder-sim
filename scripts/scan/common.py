"""Shared frame, file and raster helpers for the 2020 laser scan of Main Campus.

Scene metres: x east, z south, y up, as in grounds/coordinates.ts. The scan is
NAD83(2011) / UTM 13N (EPSG:6342) with NAVD88 (Geoid18) heights in metres.
Needs numpy. Reading the raw tiles also needs laspy and lazrs.
"""
import json
import os
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[2]
DATA = REPO / "data/processed/boulder"
OUT = DATA / "main-campus/scan"
WORK = Path(os.environ.get("SCAN_WORK", REPO / "checks.local/work/scan"))

ORIGIN_LAT, ORIGIN_LON = 40.00868, -105.27086
LAT = np.radians(ORIGIN_LAT)
PER_LAT = 111132.92 - 559.82 * np.cos(2 * LAT) + 1.175 * np.cos(4 * LAT) - 0.0023 * np.cos(6 * LAT)
PER_LON = 111412.84 * np.cos(LAT) - 93.5 * np.cos(3 * LAT) + 0.118 * np.cos(5 * LAT)
# Scene height 0 is this NAVD88 elevation (grounds/sources.json).
DATUM = 1646.9
# Added to scan positions so roof edges meet the mapped footprints, which sit
# 0.85 m west and 0.50 m north of the scan. See align.py: its residual must be near 0.
SHIFT_X, SHIFT_Z = -0.85, -0.50

# Working area with a margin, and the part that is delivered.
AREA = (-450.0, -360.0, 1030.0, 980.0)
CLIP = (-420.0, -330.0, 1000.0, 950.0)

# Krueger series for GRS80, good to well under a millimetre here.
_A, _F = 6378137.0, 1 / 298.257222101
_N = _F / (2 - _F)
_RADIUS = _A / (1 + _N) * (1 + _N**2 / 4 + _N**4 / 64)
_E = np.sqrt(_F * (2 - _F))
_ALPHA = [_N / 2 - 2 * _N**2 / 3 + 5 * _N**3 / 16, 13 * _N**2 / 48 - 3 * _N**3 / 5, 61 * _N**3 / 240]
_BETA = [_N / 2 - 2 * _N**2 / 3 + 37 * _N**3 / 96, _N**2 / 48 + _N**3 / 15, 17 * _N**3 / 480]
_DELTA = [2 * _N - 2 * _N**2 / 3 - 2 * _N**3, 7 * _N**2 / 3 - 8 * _N**3 / 5, 56 * _N**3 / 15]


def utm_to_lonlat(east, north):
    xi, eta = np.asarray(north) / (0.9996 * _RADIUS), (np.asarray(east) - 500000.0) / (0.9996 * _RADIUS)
    a, b = xi, eta
    for j, k in enumerate(_BETA, 1):
        a = a - k * np.sin(2 * j * xi) * np.cosh(2 * j * eta)
        b = b - k * np.cos(2 * j * xi) * np.sinh(2 * j * eta)
    chi = np.arcsin(np.sin(a) / np.cosh(b))
    lat = chi + sum(k * np.sin(2 * j * chi) for j, k in enumerate(_DELTA, 1))
    return -105.0 + np.degrees(np.arctan2(np.sinh(b), np.cos(a))), np.degrees(lat)


def lonlat_to_utm(lon, lat):
    phi, lam = np.radians(lat), np.radians(np.asarray(lon) + 105.0)
    t = np.sinh(np.arctanh(np.sin(phi)) - _E * np.arctanh(_E * np.sin(phi)))
    xi, eta = np.arctan2(t, np.cos(lam)), np.arctanh(np.sin(lam) / np.sqrt(1 + t * t))
    n, e = xi, eta
    for j, k in enumerate(_ALPHA, 1):
        n = n + k * np.sin(2 * j * xi) * np.cosh(2 * j * eta)
        e = e + k * np.cos(2 * j * xi) * np.sinh(2 * j * eta)
    return 500000.0 + 0.9996 * _RADIUS * e, 0.9996 * _RADIUS * n


def utm_to_scene(east, north):
    lon, lat = utm_to_lonlat(east, north)
    return (lon - ORIGIN_LON) * PER_LON + SHIFT_X, (ORIGIN_LAT - lat) * PER_LAT + SHIFT_Z


def scene_to_utm(x, z):
    return lonlat_to_utm(ORIGIN_LON + (np.asarray(x) - SHIFT_X) / PER_LON, ORIGIN_LAT - (np.asarray(z) - SHIFT_Z) / PER_LAT)


def read_json(path):
    return json.loads(Path(path).read_text())


def inside(x, z, ring):
    """Which points lie inside a closed ring of [x, z]."""
    x, z = np.asarray(x), np.asarray(z)
    hit = np.zeros(x.shape, bool)
    r = np.asarray(ring, float)
    for (ax, az), (bx, bz) in zip(r, np.roll(r, 1, axis=0)):
        if az == bz:
            continue
        hit ^= ((az > z) != (bz > z)) & (x < (bx - ax) * (z - az) / (bz - az) + ax)
    return hit


def edge_distance(x, z, ring):
    """Distance from points to the ring's outline."""
    x, z = np.asarray(x, float), np.asarray(z, float)
    best = np.full(x.shape, np.inf)
    r = np.asarray(ring, float)
    for (ax, az), (bx, bz) in zip(r, np.roll(r, -1, axis=0)):
        dx, dz = bx - ax, bz - az
        n = dx * dx + dz * dz
        t = np.clip(((x - ax) * dx + (z - az) * dz) / n, 0, 1) if n else 0.0
        best = np.minimum(best, (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2)
    return np.sqrt(best)


def ring_area(ring):
    r = np.asarray(ring, float)
    n = np.roll(r, -1, axis=0)
    return abs((r[:, 0] * n[:, 1] - n[:, 0] * r[:, 1]).sum()) / 2


class Raster:
    """A north-up grid. Cell [row, col] is centred at x0 + col * step, z0 + row * step."""

    def __init__(self, area, step, fill=np.nan, dtype=np.float32):
        self.x0, self.z0, x1, z1 = area
        self.step = step
        self.shape = (int(round((z1 - self.z0) / step)) + 1, int(round((x1 - self.x0) / step)) + 1)
        self.v = np.full(self.shape, fill, dtype)

    def index(self, x, z):
        c = np.floor((np.asarray(x) - self.x0) / self.step + 0.5).astype(np.int64)
        r = np.floor((np.asarray(z) - self.z0) / self.step + 0.5).astype(np.int64)
        ok = (c >= 0) & (r >= 0) & (c < self.shape[1]) & (r < self.shape[0])
        return r, c, ok

    def centres(self):
        x = self.x0 + np.arange(self.shape[1]) * self.step
        z = self.z0 + np.arange(self.shape[0]) * self.step
        return np.meshgrid(x, z)

    def window(self, x0, z0, x1, z1):
        r0, c0, _ = self.index(x0, z0)
        r1, c1, _ = self.index(x1, z1)
        return (
            slice(max(0, int(r0)), min(self.shape[0], int(r1) + 1)),
            slice(max(0, int(c0)), min(self.shape[1], int(c1) + 1)),
        )

    def sample(self, x, z):
        """Bilinear height at any point inside the grid."""
        u = np.clip((np.asarray(x, float) - self.x0) / self.step, 0, self.shape[1] - 1.001)
        v = np.clip((np.asarray(z, float) - self.z0) / self.step, 0, self.shape[0] - 1.001)
        i, j = u.astype(int), v.astype(int)
        f, g = u - i, v - j
        a = self.v
        return (a[j, i] * (1 - f) + a[j, i + 1] * f) * (1 - g) + (a[j + 1, i] * (1 - f) + a[j + 1, i + 1] * f) * g


def grid_reduce(raster, x, z, y, how):
    """Highest, lowest or mean y per cell."""
    r, c, ok = raster.index(x, z)
    k = (r * raster.shape[1] + c)[ok]
    y = np.asarray(y)[ok]
    n = raster.v.size
    if how == "mean":
        count = np.bincount(k, minlength=n)
        with np.errstate(invalid="ignore", divide="ignore"):
            flat = np.bincount(k, y, n) / count
        flat[count == 0] = np.nan
    else:
        flat = np.full(n, -np.inf if how == "max" else np.inf)
        (np.maximum if how == "max" else np.minimum).at(flat, k, y)
        flat[~np.isfinite(flat)] = np.nan
    raster.v = flat.reshape(raster.shape).astype(np.float32)
    return raster


def fill_holes(a):
    """Fill NaN cells smoothly from their rims: coarse to fine averages, then relax."""
    a = a.astype(np.float64)
    hole = np.isnan(a)
    if not hole.any():
        return a
    levels = [(np.where(hole, 0, a), (~hole).astype(float))]
    while min(levels[-1][0].shape) > 2 and (levels[-1][1] == 0).any():
        s, w = levels[-1]
        s = np.pad(s, ((0, s.shape[0] % 2), (0, s.shape[1] % 2)))
        w = np.pad(w, ((0, w.shape[0] % 2), (0, w.shape[1] % 2)))
        add = lambda m: m[::2, ::2] + m[1::2, ::2] + m[::2, 1::2] + m[1::2, 1::2]
        levels.append((add(s), add(w)))
    s, w = levels[-1]
    guess = s / np.maximum(w, 1e-9)
    for s, w in reversed(levels[:-1]):
        up = np.repeat(np.repeat(guess, 2, 0), 2, 1)[: s.shape[0], : s.shape[1]]
        guess = np.where(w > 0, s / np.maximum(w, 1e-9), up)
        blank = w == 0
        for _ in range(60):
            p = np.pad(guess, 1, mode="edge")
            mean = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4
            guess[blank] = mean[blank]
    return np.where(hole, guess, a)


def box_filter(a, r, how="max"):
    """Square running max or min with radius r cells."""
    pick = np.fmax if how == "max" else np.fmin
    for axis in (0, 1):
        out = a.copy()
        for d in range(1, r + 1):
            for sign in (d, -d):
                moved = np.full_like(a, np.nan)
                src = [slice(None)] * 2
                dst = [slice(None)] * 2
                src[axis] = slice(max(0, sign), a.shape[axis] + min(0, sign))
                dst[axis] = slice(max(0, -sign), a.shape[axis] + min(0, -sign))
                moved[tuple(dst)] = a[tuple(src)]
                out = pick(out, moved)
        a = out
    return a


def label(mask):
    """Connected regions, 8-way. Returns labels from 1 and the count."""
    h, w = mask.shape
    ids = np.arange(h * w).reshape(h, w)
    ids[~mask] = -1
    parent = np.arange(h * w)
    pairs = []
    for dr, dc in ((0, 1), (1, 0), (1, 1), (1, -1)):
        a = ids[: h - dr, max(0, -dc) : w - max(0, dc)]
        b = ids[dr:, max(0, dc) : w - max(0, -dc)]
        ok = (a >= 0) & (b >= 0)
        pairs.append(np.stack([a[ok], b[ok]], 1))
    pairs = np.concatenate(pairs)
    while len(pairs):
        a, b = parent[pairs[:, 0]], parent[pairs[:, 1]]
        np.minimum.at(parent, np.maximum(a, b), np.minimum(a, b))
        while True:
            up = parent[parent]
            if (up == parent).all():
                break
            parent = up
        pairs = pairs[parent[pairs[:, 0]] != parent[pairs[:, 1]]]
    out = np.zeros(h * w, int)
    m = mask.ravel()
    keys, inv = np.unique(parent[m], return_inverse=True)
    out[m] = inv + 1
    return out.reshape(h, w), len(keys)


def load_points(columns=("x", "z", "y", "cls", "first", "last"), area=None):
    """Points saved by points.py, all tiles joined, optionally cut to a box."""
    parts = {c: [] for c in columns}
    for path in sorted((WORK / "points").glob("*.npz")):
        with np.load(path) as f:
            keep = slice(None)
            if area:
                b = f["box"]
                if b[0] > area[2] or b[2] < area[0] or b[1] > area[3] or b[3] < area[1]:
                    continue
                x, z = f["x"], f["z"]
                keep = (x >= area[0]) & (x <= area[2]) & (z >= area[1]) & (z <= area[3])
            for c in columns:
                parts[c].append(f[c][keep])
    return [np.concatenate(parts[c]) for c in columns]
