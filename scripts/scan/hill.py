"""Extend the ground survey west to 9th Street. Run with numpy and scipy.
   SCAN_WORK=checks.local/hill python3 scripts/scan/hill.py
"""
import gzip
import subprocess
import numpy as np
from scipy.ndimage import gaussian_filter
from common import DATA, WORK
from dem import dem_height

# USGS 3DEP bare earth, one metre in the same UTM frame as the campus scan.
raw = WORK / "raw/dem_clip.tif"
raw.parent.mkdir(parents=True, exist_ok=True)
if not raw.exists():
    url = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage"
    subprocess.run(["curl", "-fsSL", "--retry", "3", url +
                    "?bbox=475590,4426880,476660,4429990&imageSR=6342&bboxSR=6342&size=1070,3110"
                    "&format=tiff&pixelType=F32&compression=none&interpolation=RSP_BilinearInterpolation&f=image",
                    "-o", raw], check=True)

# Keep the slope but smooth single-pixel steps from parked cars and curbs.
z, x = np.mgrid[-1216:1857, -1280:-399]
y = dem_height(x, z)
assert np.isfinite(y).all() and y.min() > -100 and y.max() < 300
samples = np.rint(gaussian_filter(y, 1.5)[::2, ::2] * 100).astype("<i2")
samples[:, 1:] -= samples[:, :-1]
path = DATA / "districts/hill.bin.gz"
path.write_bytes(gzip.compress(samples.tobytes(), mtime=0))
print(path.name, samples.shape, round(y.min(), 2), round(y.max(), 2))
