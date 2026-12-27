"""Two barks, each 512 by 1024 for 0.6 m by 1.2 m: normal x, normal y and brightness.

They come from two Poly Haven scans, both CC0 and listed in THIRD_PARTY.md. Download the 1K JPGs named
<name>_diff_1k.jpg and <name>_nor_gl_1k.jpg from https://polyhaven.com/a/<name> into one folder, then run
`python3 scripts/surfaces/bark.py <folder>`. build.py leaves these two alone, because it makes everything from numbers.

Only a clean strip of each scan is used: the rest of the pine has resin streaks and the rest of the other one has moss.
The hue is dropped as well. The game colors each species itself."""
import os
import sys
import numpy as np
from PIL import Image
from common import blur, save

WIDE, TALL, SEAM = 512, 1024, 72


def linear(path):
    s = np.asarray(Image.open(path).convert("RGB"), np.float32) / 255
    return np.where(s < 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)


def strip(picture, left):
    """`WIDE` columns that tile sideways: the columns just past the right edge fade in over the left one."""
    cut = picture[:, left : left + WIDE].copy()
    extra = picture[:, left + WIDE : left + WIDE + SEAM]
    t = np.linspace(0, 1, SEAM, dtype=np.float32)[None, :, None]
    t = t * t * (3 - 2 * t)
    cut[:, :SEAM] = extra * (1 - t) + cut[:, :SEAM] * t
    return cut


def pack(folder, source, left, name):
    tone = strip(linear(f"{folder}/{source}_diff_1k.jpg"), left) @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    facing = strip(np.asarray(Image.open(f"{folder}/{source}_nor_gl_1k.jpg").convert("RGB"), np.float32) / 255, left)
    # Even out broad stains, which would repeat up the trunk, and centre the brightness on one half.
    tone = tone / (blur(tone, 90) + 0.02)
    tone = 0.5 * tone / tone.mean()
    assert facing.shape == (TALL, WIDE, 3)
    save(name, np.dstack([facing[..., 0], facing[..., 1], tone]), 82)


if __name__ == "__main__":
    folder = os.path.abspath(sys.argv[1])
    pack(folder, "pine_bark", 0, "bark-pine.jpg")
    pack(folder, "tree_bark_03", 236, "bark-ash.jpg")
