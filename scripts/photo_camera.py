#!/usr/bin/env python3
"""Work out where a photograph was taken, from a few points you can place in 3D.

How to use
  1. Note the picture size in pixels. Click a few points whose campus metres you know:
     roof peaks, wall corners, door heads. x is east, y is up, z is south.
  2. Write a JSON file:
       {
         "size": [1500, 996],
         "kind": "flat",
         "start": [x, y, z, yaw, hfov],
         "eye": [y, spread],
         "points": [[px, py, x, y, z, "note"], ...],
         "measure": [[px, py, "z", -66.2, "sill"], ...]
       }
     kind is "flat", or "round" for a stitched panorama that keeps verticals straight.
     npm run look draws flat pictures only. For a round one, use measure.
     start is a rough guess: yaw in radians, hfov in degrees. yaw 0 looks north.
     eye is optional: expected camera height, and how sure you are in metres.
     A coordinate may be null when you do not know it.
     measure asks where a pixel ray meets a plane x, y or z = value, or
       [px, py, "wall", [x0, z0, x1, z1], "sill"] for metres along that wall.
  3. Run: python3 scripts/photo_camera.py <file.json>
     It prints a view row: x, y, z, yaw, pitch, hfov, roll.
     Then: npm run look -- hale --photo <picture> --view "x,y,z,yaw,pitch,hfov,roll"

Needs numpy, like the other measuring scripts here.
"""
import json
import sys

import numpy as np

D = json.load(open(sys.argv[1]))
W, H = D["size"]
round_ = D.get("kind") == "round"


def basis(yaw, pitch, roll):
    f = np.array([-np.sin(yaw) * np.cos(pitch), np.sin(pitch), -np.cos(yaw) * np.cos(pitch)])
    r = np.array([np.cos(yaw), 0.0, -np.sin(yaw)])
    u = np.cross(r, f)
    return r * np.cos(roll) + u * np.sin(roll), u * np.cos(roll) - r * np.sin(roll), f


def project(p, q):
    x, y, z, yaw, pitch, roll, F = p
    d = np.array(q) - [x, y, z]
    f = np.exp(F)
    if round_:
        a = np.arctan2(d[0], -d[2]) + yaw
        a = (a + np.pi) % (2 * np.pi) - np.pi
        return W / 2 + f * a, H / 2 + pitch * f - f * d[1] / np.hypot(d[0], d[2])
    r, u, w = basis(yaw, pitch, roll)
    depth = max(d @ w, 1e-3)
    return W / 2 + f * (d @ r) / depth, H / 2 - f * (d @ u) / depth


def ray(p, px, py):
    x, y, z, yaw, pitch, roll, F = p
    f = np.exp(F)
    if round_:
        a = (px - W / 2) / f - yaw
        return np.array([np.sin(a), (H / 2 + pitch * f - py) / f, -np.cos(a)])
    r, u, w = basis(yaw, pitch, roll)
    return w + r * (px - W / 2) / f + u * (H / 2 - py) / f


pts = D["points"]


def err(p):
    e = []
    for q in pts:
        px, py, *c = q[:5]
        free = [i for i, v in enumerate(c) if v is None]
        if free:
            d = ray(p, px, py)
            o = np.array(p[:3])
            known = [i for i in range(3) if i not in free]
            t = sum((c[i] - o[i]) * d[i] for i in known) / sum(d[i] ** 2 for i in known)
            at = o + d * t
            c = [at[i] if v is None else v for i, v in enumerate(c)]
        a, b = project(p, c)
        e += [a - px, b - py]
    s = W / 400
    if "eye" in D:
        e.append((p[1] - D["eye"][0]) / D["eye"][1] * s * 3)
    e.append(p[5] * 200 * s)
    if round_:
        e.append(p[4] * 1)
    return np.array(e)


x, y, z, yaw, hf = D["start"]
f0 = W / np.radians(hf) if round_ else W / 2 / np.tan(np.radians(hf) / 2)
p = np.array([x, y, z, yaw, 0.0, 0.0, np.log(f0)])
lam = 1e-2
step = np.array([0.01, 0.01, 0.01, 1e-4, 1e-4, 1e-4, 1e-4])
e = err(p)
for _ in range(400):
    J = np.stack([(err(p + np.eye(7)[i] * step[i]) - e) / step[i] for i in range(7)], 1)
    A = J.T @ J
    d = np.linalg.solve(A + lam * np.diag(np.diag(A) + 1e-9), -J.T @ e)
    n = err(p + d)
    if n @ n < e @ e:
        p, e, lam = p + d, n, lam / 3
    else:
        lam *= 3
    if lam > 1e12:
        break

f = np.exp(p[6])
hfov = np.degrees(W / f) if round_ else np.degrees(2 * np.arctan(W / 2 / f))
print("view: [%.2f, %.2f, %.2f, %.4f, %.4f, %.1f] roll %.4f" % (*p[:5], hfov, p[5]))
if round_:
    print("  This is a panorama, so npm run look can't draw over it. Use measure.")
k = 0
for q in pts:
    print("  off by %6.1f %6.1f px  %s" % (e[k], e[k + 1], q[5] if len(q) > 5 else ""))
    k += 2
for px, py, axis, at, *note in D.get("measure", []):
    if axis == "wall":
        a, b = np.array(at[:2]), np.array(at[2:])
        r = (b - a) / np.hypot(*(b - a))
        nx, nz = -r[1], r[0]
        d = ray(p, px, py)
        t = ((a[0] - p[0]) * nx + (a[1] - p[2]) * nz) / (d[0] * nx + d[2] * nz)
        c = p[:3] + d * t
        along = (c[0] - a[0]) * r[0] + (c[2] - a[1]) * r[1]
        print("  %-28s along %.2f  y %.2f  (%.2f, %.2f)" % (note[0] if note else "", along, c[1], c[0], c[2]))
        continue
    i = "xyz".index(axis)
    d = ray(p, px, py)
    t = (at - p[i]) / d[i]
    c = p[:3] + d * t
    print("  %-28s x %.2f  y %.2f  z %.2f" % (note[0] if note else "", *c))
