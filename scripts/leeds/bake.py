"""Bakes the measured ground and trees around Leeds into one small file that the game imports.

python3 scripts/leeds/bake.py

Reads data/processed/boulder/main-campus/scan/ and writes .../leeds/site.json. Heights are whole centimetres on a
1 m grid, each row as steps from the point to its west. The scan was flown in May 2020 while Rustandy was being built,
so three dug-out places west of Koelbel are filled here. Everything else is as measured."""
import gzip
import json
import os
import numpy as np

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../data/processed/boulder/main-campus/")
X0, Z0, X1, Z1 = 540, 243, 729, 441

grid = next(g for g in json.load(open(root + "scan/ground.json"))["grids"] if g["file"] == "ground-leeds.bin.gz")
steps = np.frombuffer(gzip.decompress(open(root + "scan/ground-leeds.bin.gz", "rb").read()), "<i2").astype(np.int64)
steps = steps.reshape(grid["rows"], grid["columns"]).copy()
steps[:, 0] = np.cumsum(steps[:, 0])
fine = np.cumsum(steps, axis=1) / 100.0
xs = grid["x0"] + np.arange(grid["columns"]) * grid["step"]
zs = grid["z0"] + np.arange(grid["rows"]) * grid["step"]


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def column(x):
    return int(round((x - grid["x0"]) / grid["step"]))


def row(z):
    return int(round((z - grid["z0"]) / grid["step"]))


# A square ramp dug into the lawn: carry the lawn across it from north to south.
a, b = row(291), row(305)
t = np.linspace(0, 1, b - a + 1)[:, None]
part = slice(column(569), column(590) + 1)
fine[a : b + 1, part] = fine[a, part] * (1 - t) + fine[b, part] * t
# The footing trench: the lawn runs down to the walk, which lies level with the court beside it.
for r in range(row(284), row(337) + 1):
    top, court = fine[r, column(579)], np.median(fine[r, column(597) : column(607)])
    x = xs[column(579) : column(597) + 1]
    fade = min(1.0, (zs[r] - 284) / 3, (337 - zs[r]) / 3)
    made = top + (court - top) * smooth((x - 579) / 11)
    part = slice(column(579), column(597) + 1)
    fine[r, part] = fine[r, part] * (1 - fade) + made * fade

# Half-metre cells to whole metres, weighing the neighbours by half.
w = np.array([0.25, 0.5, 0.25])
soft = fine.copy()
soft[1:-1] = w[0] * fine[:-2] + w[1] * fine[1:-1] + w[2] * fine[2:]
wide = soft.copy()
wide[:, 1:-1] = w[0] * soft[:, :-2] + w[1] * soft[:, 1:-1] + w[2] * soft[:, 2:]
metre = wide[row(Z0) : row(Z1) + 1 : 2, column(X0) : column(X1) + 1 : 2]
whole = np.round(metre * 100).astype(int)
delta = whole.copy()
delta[1:, 0] = np.diff(whole[:, 0])
delta[:, 1:] = np.diff(whole, axis=1)

trees = [
    [r[0], r[1], r[3], r[4], r[5], r[6]]
    for r in json.load(open(root + "scan/trees.json"))["trees"]
    if X0 < r[0] < X1 and Z0 < r[1] < Z1
]
os.makedirs(root + "leeds", exist_ok=True)
with open(root + "leeds/site.json", "w") as f:
    head = {"x0": X0, "z0": Z0, "step": 1, "columns": metre.shape[1], "rows": metre.shape[0]}
    f.write(json.dumps(head)[:-1] + ',\n"heights": [\n')
    f.write(",\n".join(",".join(map(str, r)) for r in delta))
    f.write('\n],\n"trees": [\n' + ",\n".join(json.dumps(t) for t in trees) + "\n]}\n")
print(metre.shape, len(trees), "trees", os.path.getsize(root + "leeds/site.json") // 1024, "KB")
