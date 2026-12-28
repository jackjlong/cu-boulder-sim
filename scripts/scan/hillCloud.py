"""Collect the Hill from the 2020 USGS Denver lidar survey. Requires laspy[lazrs] and NumPy."""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from math import log, pi, radians, tan
from pathlib import Path
from subprocess import run

import laspy
import numpy as np

URL = "https://usgs-lidar-public.s3.amazonaws.com/CO_DRCOG_1_2020/"
LON, LAT = -105.27086, 40.00868
R = 6378137
cache = Path(sys.argv[1])
cache.mkdir(parents=True, exist_ok=True)


def get(name, part=""):
    file = cache / name
    if not file.exists():
        temp = file.with_name(file.name + ".part")
        run(["curl", "-fsSL", "--retry", "3", "--max-time", "60", URL + part + name, "-o", temp], check=True)
        temp.replace(file)
    return file


def mercator(x, z, y):
    lon = radians(LON + (x + 0.85) / 85383.013)
    lat = radians(LAT - (z + 0.50) / 111034.772)
    return np.array([R * lon, R * log(tan(pi / 4 + lat / 2)), 1646.9 + y])


lower, upper = mercator(-1144, 1028, -60), mercator(-501, -708, 135)
bounds = np.array(json.loads(get("ept.json").read_text())["bounds"])


def tiles(index):
    for key, count in json.loads(get(index + ".json", "ept-hierarchy/").read_text()).items():
        depth, x, y, z = map(int, key.split("-"))
        size = (bounds[3] - bounds[0]) / 2**depth
        corner = bounds[:3] + np.array([x, y, z]) * size
        if (corner + size < lower).any() or (corner > upper).any():
            continue
        if count < 0:
            yield from tiles(key)
        else:
            yield key


def points(key):
    cloud = laspy.read(get(key + ".laz", "ept-data/"))
    e, n, h = map(np.asarray, (cloud.x, cloud.y, cloud.z))
    keep = (e > lower[0]) & (e < upper[0]) & (n > lower[1]) & (n < upper[1])
    x = (np.degrees(e[keep] / R) - LON) * 85383.013 - 0.85
    z = (LAT - np.degrees(2 * np.arctan(np.exp(n[keep] / R)) - pi / 2)) * 111034.772 - 0.5
    return np.stack((x, z, h[keep] - 1646.9, cloud.intensity[keep], cloud.classification[keep]), axis=1).astype("f4")


with ThreadPoolExecutor(5) as pool:
    data = np.concatenate(list(pool.map(points, tiles("0-0-0-0"))))
print(len(data), "returns on the Hill")
np.save(cache / "new.npy", data)
(cache / "new.npy").replace(cache / "cloud.npy")
