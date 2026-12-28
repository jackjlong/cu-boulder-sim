"""Find the yard trees of the Hill that the City's street inventory leaves out.
   python scripts/scan/hillCanopy.py checks.local/hill/blocks/cloud.npy

CLOUD holds x, z, y, intensity and class in game metres, from the 2020 USGS 3DEP
scan. A tree is a peak of the half-metre canopy whose returns fill its crown and
are spread through its depth. The laser also has to reach the ground, unless the
returns run very deep. Roofs, sheds, wires and cars fail one of the three. Run it after paint.ts, since trees already in
src/ground/trees.json keep their place.

Writes x, z, height and crown radius in decimetres, then 0 for a broadleaf or 1
for a conifer, the packing of trees.json. The places and sizes are measured. The
kind is a guess: a narrow, pointed crown is a conifer.
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree
from shapely import Polygon, box, contains_xy, distance, dwithin, points, prepare, union_all

from hillRoofs import DATA, load_ground

ROOT = DATA.parents[3]
sys.path.insert(0, str(ROOT / "scripts/ground"))
from boulder import HILL  # noqa: E402

CELL = 0.5
LOW, HIGH = 3, 30  # Shorter growth is a shrub, a fence or a car. Nothing here grows taller.
FULL = 0.6  # Share of the crown's cells with a return above LOW / 2.
DEEP = 0.22  # Middle 80% of the returns, as a share of the height. A roof is a thin sheet.
OPEN = 0.15  # Share of the crown's cells where the laser also reached the ground.
DENSE = 0.4  # A crown can hide the ground if its returns run this deep, which no roof does.
WALL, PAVED = 1.2, 0.6  # Clear ground between the trunk and a wall, or a street, walk, drive or lot.
OVERHANG = 0.15  # How far a crown may reach past a wall, as a share of its height. Tall crowns start above the eaves.
SLIM = 0.16  # A thinner crown is a pole, or a piece of the tree beside it.
SIGMA_NU = box(-768, -139, -673, -94)  # Modeled by hand with its courts and planting.


def shapes(rings):
    return [Polygon(outer, holes).buffer(0) for outer, *holes in rings]


def obstacles():
    """Everything a trunk keeps off: walls and paving."""
    homes = [Polygon(b["ring"]).buffer(0) for name in ("hill", "sites") for b in json.loads((DATA / f"{name}.json").read_text())]
    paving = json.loads((ROOT / "scripts/ground/hillPaving.json").read_text())
    streets = json.loads((ROOT / "src/ground/boulder.json").read_text())["asphalt"]
    near = HILL.buffer(20)
    walls = union_all([h for h in homes if h.intersects(near)])
    paved = union_all(shapes(streets + paving["walks"] + paving["drives"] + paving["parking"]))
    return walls, paved


def canopy(cloud, ground, walls):
    """Returns over open ground as x, z and height, the cells they fill and the cells where the ground shows."""
    x0, z0, x1, z1 = HILL.bounds
    shape = int((z1 - z0) / CELL) + 1, int((x1 - x0) / CELL) + 1
    # The class first, which leaves out the noise, then the place.
    cloud = cloud[np.isin(cloud[:, 4], (1, 2))][:, [0, 1, 2, 4]].astype(float)
    cloud = cloud[(cloud[:, 0] > x0) & (cloud[:, 0] < x1) & (cloud[:, 1] > z0) & (cloud[:, 1] < z1)]
    cell = lambda p: (((p[:, 1] - z0) / CELL).astype(int), ((p[:, 0] - x0) / CELL).astype(int))
    bare = np.zeros(shape, bool)
    bare[cell(cloud[cloud[:, 3] == 2])] = True
    p = cloud[cloud[:, 3] == 1, :3]
    p[:, 2] -= ground(p[:, 0], p[:, 1])
    p = p[(p[:, 2] > LOW / 2) & (p[:, 2] < HIGH)]
    # Leave out the houses with their eaves, or a ridge would be a peak.
    j, i = np.mgrid[: shape[0], : shape[1]]
    roof = contains_xy(walls.buffer(0.7), x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL)
    p = p[~roof[cell(p)]]
    top = np.zeros(shape)
    np.maximum.at(top, cell(p), p[:, 2])
    return p, top, bare, roof


def crowns(top):
    """Peaks, tallest first, and which peak each canopy cell climbs to."""
    smooth = ndimage.gaussian_filter(ndimage.median_filter(top, 3), 1.2)
    # A taller tree has a wider crown, so its bumps have to be farther apart to count twice.
    peak = np.zeros(top.shape, bool)
    for low, high, reach in (LOW, 7, 1.5), (7, 12, 2.5), (12, 16, 3.5), (16, HIGH, 4.5):
        r = int(reach / CELL)
        disc = np.hypot(*np.mgrid[-r : r + 1, -r : r + 1]) <= r
        peak |= (smooth == ndimage.maximum_filter(smooth, footprint=disc)) & (smooth >= low) & (smooth < high)
    at = np.argwhere(peak)
    at = at[np.argsort(-smooth[peak], kind="stable")]
    marks = np.zeros(top.shape, np.int32)
    marks[tuple(at.T)] = np.arange(1, len(at) + 1)
    down = (65535 * (1 - smooth / max(smooth.max(), 1))).astype(np.uint16)
    owner = ndimage.watershed_ift(down, marks)
    # The edge of a crown is where the canopy has dropped well below its peak.
    owner[(top < LOW / 2) | (smooth < 0.35 * np.append(0, smooth[tuple(at.T)])[owner])] = 0
    return at, owner


def stand(x, z, radius, walls, paved):
    """The clear place nearest the peak. A crown leans over a walk that its trunk does not stand on."""
    reach = np.append(0, np.arange(0.4, min(2.6, 0.8 + radius * 0.55) + 0.01, 0.3))
    ring = np.arange(16) * np.pi / 8
    spots = np.stack([x + np.outer(reach, np.cos(ring)).ravel(), z + np.outer(reach, np.sin(ring)).ravel()], 1)
    at = points(spots)
    good = np.flatnonzero(~dwithin(walls, at, WALL) & ~dwithin(paved, at, PAVED))
    return (*spots[good[0]], distance(at[good[0]], walls)) if len(good) else None


def survey(cloud):
    walls, paved = obstacles()
    p, top, bare, roof = canopy(cloud, load_ground(), walls)
    at, owner = crowns(top)
    x0, z0 = HILL.bounds[:2]
    old = np.array(json.loads((ROOT / "src/ground/trees.json").read_text())).reshape(-1, 5)[:, :4] / 10
    beside = cKDTree(old[:, :2])
    index = cKDTree(p[:, :2])
    prepare(walls), prepare(paved)
    area = HILL.difference(SIGMA_NU.buffer(3))
    size = np.bincount(owner.ravel(), minlength=len(at) + 1) * CELL**2
    count = dict.fromkeys(("peaks", "outside", "thin", "sheet", "solid", "known", "tight", "slim", "kept"), 0)
    count["peaks"] = len(at)
    found, places = [], []
    for n, (j, i) in enumerate(at, 1):
        x, z = x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL
        radius = np.sqrt(size[n] / np.pi)
        if not contains_xy(area, x, z):
            count["outside"] += 1
            continue
        r = max(1, min(radius, 3))
        k = int(np.ceil(r / CELL))
        window = np.s_[max(0, j - k) : min(top.shape[0], j + k + 1), max(0, i - k) : min(top.shape[1], i + k + 1)]
        b, a = np.mgrid[window]
        disc = (np.hypot(b - j, a - i) * CELL <= r) & ~roof[window]
        height = p[index.query_ball_point((x, z), r), 2]
        if radius < 0.9 or len(height) < 25 or (top[window] > LOW / 2)[disc].mean() < FULL:
            count["thin"] += 1
            continue
        tall = np.percentile(height, 99)
        low, high = np.percentile(height, (10, 90))
        if high - low < max(1, DEEP * tall):
            count["sheet"] += 1
            continue
        if bare[window][disc].mean() < OPEN and high - low < DENSE * tall:
            count["solid"] += 1
            continue
        # The street trees are placed by the City. Their crowns are estimates, so a peak well inside one is that tree.
        if any(np.hypot(*(old[t, :2] - (x, z))) < max(3, old[t, 3], 0.7 * (old[t, 3] + radius)) for t in beside.query_ball_point((x, z), 14)):
            count["known"] += 1
            continue
        place = stand(x, z, radius, walls, paved)
        # Moving off the paving must not land it on a neighbor.
        if not place or beside.query(place[:2])[0] < 2.5 or any(np.hypot(q[0] - place[0], q[1] - place[1]) < 1.5 for q in places):
            count["tight"] += 1
            continue
        crown = min(radius, place[2] + OVERHANG * tall, 0.6 * tall)
        if crown < SLIM * tall:
            count["slim"] += 1
            continue
        # A cone: the crown is slim and loses width steadily toward a point.
        upper = (top[window] > 0.75 * tall)[disc].mean()
        conifer = radius / tall < 0.24 and upper < 0.45
        places.append(place)
        found.append([*(round(float(v) * 10) for v in (*place[:2], tall, crown)), int(conifer)])
        count["kept"] += 1
    return sorted(found), count


if __name__ == "__main__":
    trees, count = survey(np.load(sys.argv[1], mmap_mode="r"))
    (DATA / "hillCanopy.json").write_text("[\n" + ",\n".join(json.dumps(t, separators=(",", ":"))[1:-1] for t in trees) + "\n]\n")
    print(count, sum(t[4] for t in trees), "conifers")
