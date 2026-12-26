"""Write the bare-earth grids and check them against the raw points and the USGS model.

ground.bin.gz        1 m over Main Campus
ground-leeds.bin.gz  0.5 m around Leeds
Each file is int16 little-endian: one height per cell in centimetres of scene y,
row by row from the north-west corner, each value stored as the change from the
cell to its west (the first in a row from the cell to its north). ground-filled
files hold one bit per cell, high bit first, set where no ground was measured.
"""
import gzip
import json

import numpy as np

from common import AREA, CLIP, OUT, WORK, Raster, fill_holes, grid_reduce, load_points
from dem import dem_height

LEEDS = (530.0, 200.0, 730.0, 440.0)


def pack(name, raster, seen):
    cm = np.round(raster.v * 100).astype(np.int32)
    delta = cm.copy()
    delta[:, 1:] -= cm[:, :-1]
    delta[1:, 0] -= cm[:-1, 0]
    assert abs(delta).max() < 32768
    OUT.mkdir(parents=True, exist_ok=True)
    for suffix, raw in (("", delta.astype("<i2").tobytes()), ("-filled", np.packbits(~seen, axis=None).tobytes())):
        (OUT / f"{name}{suffix}.bin.gz").write_bytes(gzip.compress(raw, 9, mtime=0))
    return dict(
        file=f"{name}.bin.gz",
        filled=f"{name}-filled.bin.gz",
        x0=raster.x0,
        z0=raster.z0,
        step=raster.step,
        columns=raster.shape[1],
        rows=raster.shape[0],
        min=round(float(cm.min()) / 100, 2),
        max=round(float(cm.max()) / 100, 2),
        measured=round(float(seen.mean()), 3),
    )


def build(area, step, pts):
    """Mean ground point per cell, on a grid with a margin so rims fill well."""
    x, z, y = pts
    pad = 24
    wide = Raster((area[0] - pad, area[1] - pad, area[2] + pad, area[3] + pad), step)
    grid_reduce(wide, x, z, y, "mean")
    seen = ~np.isnan(wide.v)
    wide.v = fill_holes(wide.v)
    k = int(pad / step)
    out = Raster(area, step)
    out.v = wide.v[k:-k, k:-k]
    return out, seen[k:-k, k:-k]


def main():
    x, z, y, cls = load_points(("x", "z", "y", "cls"))
    g = cls == 2
    x, z, y = x[g], z[g], y[g]
    grids = []
    report = {}
    # Hold back one point in 50 to test the 1 m surface honestly.
    held = np.arange(len(x)) % 50 == 0
    test, _ = build(CLIP, 1.0, (x[~held], z[~held], y[~held]))
    hx, hz, hy = x[held], z[held], y[held]
    ok = (hx > CLIP[0]) & (hx < CLIP[2]) & (hz > CLIP[1]) & (hz < CLIP[3])
    e = test.sample(hx[ok], hz[ok]) - hy[ok]
    report["held_back_points"] = dict(count=int(ok.sum()), median=round(float(np.median(e)), 3), p90_abs=round(float(np.percentile(abs(e), 90)), 3))
    for name, area, step in (("ground", CLIP, 1.0), ("ground-leeds", LEEDS, 0.5)):
        r, seen = build(area, step, (x, z, y))
        gx, gz = r.centres()
        d = (r.v - dem_height(gx, gz))
        report[name + "_minus_usgs_1m"] = {
            k: [round(float(v), 3) for v in np.nanpercentile(d[m], [5, 50, 95])] for k, m in (("measured", seen), ("filled", ~seen))
        }
        grids.append(pack(name, r, seen))
    (OUT / "ground.json").write_text(json.dumps(dict(encoding="int16le-cm-west-delta-gzip", grids=grids, checks=report), indent=1) + "\n")
    print(json.dumps(dict(grids=grids, checks=report), indent=1))


if __name__ == "__main__":
    main()
