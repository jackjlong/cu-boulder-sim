"""Check pictures: height maps with footprints, and cuts through scan and game.

Writes PNG files into $SCAN_WORK/out. Run game-surface.ts first.
"""
import numpy as np

from common import AREA, WORK, Raster
from draw import CHANGE, HEIGHT, Canvas, png, ramp, scene_map, shade
from sites import footprints

SCAN, BARE, GAME, GAME_GROUND = (180, 40, 40), (225, 160, 120), (30, 90, 190), (140, 180, 225)

MAPS = {  # box, pixels per metre, low, high
    "leeds": ((540, 220, 700, 420), 5, -12, 20),
    "folsom": ((220, -225, 480, 60), 3, -25, 35),
    "quad": ((-260, -160, 80, 130), 2.6, -8, 40),
    "campus": ((-420, -330, 1000, 950), 0.8, -35, 50),
}
CUTS = {  # name: from, to, title
    "leeds": [
        ((632.5, 225), (632.5, 420), "x 632.5 north to south: Rustandy, 1970 wing, dome, entry, lawn"),
        ((590, 312), (675, 312), "z 312 west to east: 1970 wing across the sunken court"),
        ((590, 361.5), (675, 361.5), "z 361.5 west to east: terraces, lanterns, main hall"),
        ((590, 271), (675, 271), "z 271 west to east: Rustandy tower"),
    ],
    "folsom": [
        ((338, -225), (338, 60), "x 338 north to south: street, Dal Ward, seats, field, south end"),
        ((290, -185), (470, -185), "z -185 west to east: Dal Ward gables, Champions"),
        ((225, -80), (470, -80), "z -80 west to east: west stand, field, east stand"),
    ],
    "quad": [
        ((-110, -160), (-110, 130), "x -110 north to south across the quad"),
        ((-260, 0), (80, 0), "z 0 west to east: to Norlin"),
        ((-260, -70), (80, -70), "z -70 west to east"),
    ],
}


def load():
    d = np.load(WORK / "rasters.npz")
    r = Raster(AREA, 0.5)
    grid = lambda name: np.fromfile(WORK / name, "<f4").reshape(r.shape)
    bare = grid("game-ground.f32")
    return r, np.where(np.isnan(d["top"]), d["ground"], d["top"]), d["ground"], np.fmax(grid("game-top.f32"), bare), bare


def maps(r, scan, game, outlines):
    for name, (box, scale, lo, hi) in MAPS.items():
        parts = []
        for words, v in (("scan", scan), ("game", game), ("game minus scan", None)):
            if v is None:
                colours = ramp(np.nan_to_num(game - scan), -6, 6, CHANGE)
            else:
                colours = ramp(v, lo, hi, HEIGHT) * shade(v, r.step)[..., None]
            c, to = scene_map(r, box, scale, colours)
            for b in outlines:
                c.line(to(b["ring"]), (20, 20, 20) if v is None else (255, 255, 255), 1, True)
            grid = 200 if name == "campus" else 40
            for x in range(int(np.ceil(box[0] / grid)) * grid, int(box[2]), grid):
                c.text(*to([x, box[1]]) + [2, 14], x, (255, 255, 255), 1, (0, 0, 0))
            for z in range(int(np.ceil(box[1] / grid)) * grid, int(box[3]), grid):
                c.text(*to([box[0], z]) + [2, 0], z, (255, 255, 255), 1, (0, 0, 0))
            c.text(4, 2, words, (255, 255, 255), 1, (0, 0, 0))
            parts += [c.a, np.full((c.a.shape[0], 4, 3), 255.0)]
        png(WORK / "out" / f"{name}-map.png", np.concatenate(parts[:-1], 1))


def cuts(r, layers, outlines):
    for name, rows in CUTS.items():
        sheets = []
        for a, b, title in rows:
            a, b = np.array(a, float), np.array(b, float)
            size = np.hypot(*(b - a))
            t = np.arange(0, size, 0.25)
            x, z = a[0] + (b - a)[0] * t / size, a[1] + (b - a)[1] * t / size
            row, col, _ = r.index(x, z)
            lines = [v[row, col] for v in layers]
            lo = np.floor(np.nanmin(lines) / 5) * 5 - 1
            hi = np.ceil(np.nanmax(lines) / 5) * 5 + 1
            sx = 1240 / size
            sy = min(sx * 1.5, 420 / (hi - lo))  # heights drawn up to 1.5 times wider
            c = Canvas(1320, int((hi - lo) * sy) + 60)
            px, py = lambda v: 60 + np.asarray(v) * sx, lambda v: 30 + (hi - np.asarray(v)) * sy
            for y in range(int(lo // 5 * 5) + 5, int(hi) + 1, 5):
                c.line([[60, py(y)], [1300, py(y)]], (225, 225, 225))
                c.text(8, py(y) - 6, y, (90, 90, 90))
            for s in range(0, int(size), 20):
                along = a + (b - a) * s / size
                c.text(px(s), c.a.shape[0] - 18, f"{along[0] if abs((b - a)[0]) > 1 else along[1]:.0f}", (90, 90, 90))
            for o in outlines:
                ring = np.array(o["ring"], float)
                p, q = ring, np.roll(ring, -1, 0)
                n = np.array([-(b - a)[1], (b - a)[0]]) / size
                dp, dq = (p - a) @ n, (q - a) @ n
                hit = dp * dq < 0
                f = dp[hit] / (dp[hit] - dq[hit])
                along = ((p[hit] + (q - p)[hit] * f[:, None] - a) @ (b - a)) / size
                for s in along[(along > 0) & (along < size)]:
                    c.line([[px(s), 30], [px(s), c.a.shape[0] - 24]], (205, 205, 205))
            for v, colour, wide in ((lines[3], GAME_GROUND, 1), (lines[1], BARE, 1), (lines[2], GAME, 2), (lines[0], SCAN, 2)):
                ok = ~np.isnan(v)
                c.line(np.c_[px(t[ok]), py(v[ok])], colour, wide)
            c.text(60, 6, title)
            sheets.append(c.a)
        key = Canvas(1320, 24)
        for x, words, colour in ((60, "scan", SCAN), (180, "scan ground", BARE), (420, "game", GAME), (540, "game ground", GAME_GROUND), (780, "grey: footprint edges", (150, 150, 150))):
            key.text(x, 5, words, colour)
        png(WORK / "out" / f"{name}-cuts.png", np.concatenate([key.a, *sheets], 0))


if __name__ == "__main__":
    r, scan, ground, game, bare = load()
    outlines = [b for b in footprints() if b.get("district") != 0]
    maps(r, scan, game, outlines)
    cuts(r, (scan, ground, game, bare), outlines)
