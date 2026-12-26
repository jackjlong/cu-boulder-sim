"""Half-metre working rasters from the points. Writes $SCAN_WORK/rasters.npz.

top      highest return per cell, with returns that sit alone in the air removed
low      lowest last return per cell
ground   bare earth: mean of class 2, holes filled from their rims
seen     cells whose ground was measured, not filled
multi    share of returns that came from pulses with several returns (leaves)
"""
import numpy as np

from common import AREA, WORK, Raster, box_filter, fill_holes, grid_reduce, load_points

STEP = 0.5


def main():
    x, z, y, cls, last, many = load_points(("x", "z", "y", "cls", "last", "many"))
    make = lambda: Raster(AREA, STEP)
    top = grid_reduce(make(), x, z, y, "max")
    low = grid_reduce(make(), x[last], z[last], y[last], "min")
    r, c, ok = top.index(x, z)
    k = (r * top.shape[1] + c)[ok]
    n = np.bincount(k, minlength=top.v.size)
    multi = np.bincount(k, many[ok], top.v.size) / np.maximum(n, 1)
    g = cls == 2
    ground = grid_reduce(make(), x[g], z[g], y[g], "mean")
    seen = ~np.isnan(ground.v)
    filled = fill_holes(ground.v)
    # A lone wire or bird: the cell stands far above every neighbour's top.
    v = top.v.copy()
    around = np.full_like(v, np.nan)
    for dr in (-1, 0, 1):
        for dc in (-1, 0, 1):
            if dr or dc:
                around = np.fmax(around, np.roll(v, (dr, dc), (0, 1)))
    lone = v > around + 3
    v[lone] = around[lone]
    np.savez(
        WORK / "rasters.npz",
        top=v,
        low=low.v,
        ground=filled.astype(np.float32),
        seen=seen,
        multi=multi.reshape(top.shape).astype(np.float32),
        count=n.reshape(top.shape).astype(np.uint16),
    )
    print("cells", top.shape, "with points", (n > 0).mean().round(3), "ground seen", seen.mean().round(3))


if __name__ == "__main__":
    main()
