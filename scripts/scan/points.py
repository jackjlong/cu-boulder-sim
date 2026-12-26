"""Read the raw LAZ tiles, move them to scene metres and keep the campus area.

python points.py [tile ...]   writes $SCAN_WORK/points/<tile>.npz
"""
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

from common import AREA, DATUM, WORK, utm_to_scene


def convert(path):
    import laspy

    las = laspy.read(path)
    east, north = np.asarray(las.x), np.asarray(las.y)
    # Classes 7 and 18 are noise. Withheld points were rejected by the vendor.
    cls = np.asarray(las.classification)
    keep = (cls != 7) & (cls != 18) & (np.asarray(las.withheld) == 0)
    x, z = utm_to_scene(east[keep], north[keep])
    box = (x >= AREA[0]) & (x <= AREA[2]) & (z >= AREA[1]) & (z <= AREA[3])
    take = np.flatnonzero(keep)[box]
    x, z = x[box], z[box]
    if not len(x):
        return path.stem, 0, {}, None
    number, count = np.asarray(las.return_number)[take], np.asarray(las.number_of_returns)[take]
    (WORK / "points").mkdir(parents=True, exist_ok=True)
    np.savez(
        WORK / "points" / (path.stem + ".npz"),
        x=x.astype(np.float32),
        z=z.astype(np.float32),
        y=(np.asarray(las.z)[take] - DATUM).astype(np.float32),
        cls=cls[take].astype(np.uint8),
        first=number == 1,
        last=number == count,
        many=count > 1,
        light=np.asarray(las.intensity)[take],
        box=np.array([x.min(), z.min(), x.max(), z.max()]),
    )
    when = np.asarray(las.gps_time)[take]
    kinds, n = np.unique(cls, return_counts=True)
    return path.stem, len(x), dict(zip(kinds.tolist(), n.tolist())), np.percentile(when, [0, 1, 25, 50, 75, 99, 100]).round().tolist()


if __name__ == "__main__":
    names = sys.argv[1:] or sorted(p.stem for p in (WORK / "raw").glob("w*.laz"))
    with ProcessPoolExecutor(3) as pool:
        for row in pool.map(convert, [WORK / "raw" / (n + ".laz") for n in names]):
            print(*row, flush=True)
