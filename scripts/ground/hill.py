"""Downloads what hill.ts reads: OpenStreetMap, bare-earth heights (USGS 3D Elevation Program, public domain) and the
City of Boulder's tree inventory (CC0).
    python3 hill.py <folder>      A minute. Files that are already there are kept.
The height tiles keep square degrees, because the server stretches anything else."""
import os, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

LX, LZ = 85383.013, 111034.772  # metres per degree, east and south
LON, LAT = -105.27086, 40.00868
COLUMNS, ROWS = 156, 144
folder = sys.argv[1]
os.makedirs(folder + "/dem", exist_ok=True)

def fetch(name, url, least, size=None):
    if os.path.exists(f"{folder}/{name}"): return
    for _ in range(5):
        try:
            data = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "photo-measure/1.0"}), timeout=40).read()
            if len(data) >= least:
                with open(f"{folder}/{name}", "wb") as out: out.write(data[:size])
                return
        except OSError: pass
    raise SystemExit("No answer for " + name)

def heights(job):
    r, c = job
    d = 1 / LZ
    lon, lat = LON - 920 / LX + c * COLUMNS * d, LAT + 340 / LZ - r * ROWS * d
    q = dict(bbox=f"{lon:.9f},{lat - ROWS * d:.9f},{lon + COLUMNS * d:.9f},{lat:.9f}", bboxSR=4326, imageSR=4326, size=f"{COLUMNS},{ROWS}",
             format="bsq", interpolation="RSP_BilinearInterpolation", pixelType="F32", f="image")
    size = COLUMNS * ROWS * 4
    fetch(f"dem/hill_{r}_{c}.f32", "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?" + urllib.parse.urlencode(q), size, size)

fetch("hill.osm", "https://api.openstreetmap.org/api/0.6/map?bbox=-105.2830,40.0060,-105.2745,40.0125", 1000)
q = dict(geometry="-105.2815,40.0068,-105.2758,40.0117", geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, outFields="GENUS,DBHINT", f="json")
fetch("trees.json", "https://gis.bouldercolorado.gov/ags_svr2/rest/services/parks/TreesOpenData/MapServer/0/query?" + urllib.parse.urlencode(q), 1000)
with ThreadPoolExecutor(8) as pool: list(pool.map(heights, [(r, c) for r in range(4) for c in range(4)]))
