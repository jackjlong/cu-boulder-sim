"""Downloads what country.ts reads: bare-earth heights (USGS 3D Elevation Program) and the NAIP aerial, both public domain.
    python3 country.py <folder>      About 180 MB, a few minutes. Files that are already there are kept.
Each file is raw rows of numbers. Pixels keep square degrees, because the servers stretch anything else."""
import os, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

LX, LZ = 85383.013, 111034.772  # metres per degree, east and south
LON, LAT = -105.27086, 40.00868
K = LZ / LX
HEIGHTS = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?"
AERIAL = "https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage?"

def fetch(url, x0, z0, w, h, step, **more):
    d = step / LZ
    lon, lat = LON + x0 / LX, LAT - z0 / LZ
    q = dict(bbox=f"{lon:.9f},{lat - h * d:.9f},{lon + w * d:.9f},{lat:.9f}", bboxSR=4326, imageSR=4326, size=f"{w},{h}",
             format="bsq", interpolation="RSP_BilinearInterpolation", f="image", **more)
    size = w * h * 4
    for _ in range(5):
        try:
            ask = urllib.request.Request(url + urllib.parse.urlencode(q), headers={"User-Agent": "photo-measure/1.0"})
            data = urllib.request.urlopen(ask, timeout=100).read()
            if len(data) >= size: return data[:size]
        except OSError: pass
    raise SystemExit(f"No answer for {x0}, {z0}")

def heights(job):
    name, x0, z0, w, h, step = job
    file = f"{folder}/dem/{name}.f32"
    if not os.path.exists(file):
        data = fetch(HEIGHTS, x0, z0, w, h, step, pixelType="F32")
        with open(file, "wb") as out: out.write(data)

def aerial(job):
    """One tile of 1300 x 1000 pixels in eight pieces. The server often gives up on a whole one."""
    r, c = job
    file = f"{folder}/hill/p_{r}_{c}.raw"
    if os.path.exists(file): return
    W, H, w, h, step = 1300, 1000, 650, 250, 3
    tile = bytearray(W * H * 4)
    for j in range(4):
        for i in range(2):
            part = fetch(AERIAL, -6000 + (c * W + i * w) * step / K, -3000 + (r * H + j * h) * step, w, h, step, pixelType="U8", bandIds="0,1,2,3")
            for band in range(4):
                for row in range(h):
                    at = (band * H + j * h + row) * W + i * w
                    tile[at:at + w] = part[(band * h + row) * w:(band * h + row + 1) * w]
    with open(file, "wb") as out: out.write(tile)

folder = sys.argv[1]
for sub in ("dem", "hill"): os.makedirs(f"{folder}/{sub}", exist_ok=True)
jobs = [(f"near_{r}_{c}", -8800 + c * 1360 * 4 / K, -9240 + r * 1160 * 4, 1360, 1160, 4) for r in range(4) for c in range(2)]
jobs += [("east", -800, -9300, 1000, 930, 20), ("south", -9000, 9000, int(12000 / 12 * K), 700, 12), ("north", -9000, -20000, int(8600 / 12 * K), 920, 12), ("eastwide", -800, -20000, int(14000 / 40 * K) + 1, 1000, 40)]
jobs += [(f"far_{r}_{c}", -45000 + c * 20000, -30000 + r * 20000, int(20000 * K / 40) + 2, 500, 40) for r in range(3) for c in range(2)]
with ThreadPoolExecutor(3) as pool:
    list(pool.map(heights, jobs))
    if "--heights-only" not in sys.argv:
        list(pool.map(aerial, [(r, c) for r in range(4) for c in range(2)]))
