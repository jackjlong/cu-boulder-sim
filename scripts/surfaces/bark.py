"""Two barks, each 512 by 1024 for 0.6 m by 1.2 m: normal x, normal y and brightness.

bark-ash.jpg: tight woven ridges, as on ash, elm and locust. bark-pine.jpg: ponderosa plates with dark furrows."""
import numpy as np
from common import blur, cavity, noise, smooth
from ground import packed

SHAPE = (1024, 512)
M = 0.6 / 512


def ash(rng):
    warp = noise(SHAPE, rng, 160, 1.3)
    a = noise(SHAPE, rng, 90, 1.3, (3.6, 1.0)) + 0.5 * warp
    b = noise(SHAPE, rng, 70, 1.3, (2.6, 1.0)) - 0.4 * warp
    # Ridges where the noise crosses zero, joined by slanting ones, make the diamond weave.
    ridge = np.exp(-np.abs(a) * 1.7) * 0.75 + np.exp(-np.abs(b) * 2.2) * 0.45
    fine = noise(SHAPE, rng, 24, 0.5, (3.0, 1.0))
    height = 0.013 * ridge + 0.0011 * fine
    value = 0.30 + 0.34 * ridge + 0.05 * fine + 0.03 * warp
    packed("bark-ash.jpg", blur(height, 0.8), value * (0.45 + 0.55 * cavity(height, (4, 10), 260)), M, 80)


def pine(rng):
    h, w = SHAPE
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    n1, n2 = noise(SHAPE, rng, 90, 1.0), noise(SHAPE, rng, 90, 1.0)
    # Plates are cells around scattered points, taller than wide.
    pts = np.stack([rng.uniform(0, w, 34), rng.uniform(0, h, 34)], 1)
    first, second = np.full(SHAPE, 1e9, np.float32), np.full(SHAPE, 1e9, np.float32)
    own = np.zeros(SHAPE, np.float32)
    for k, (px, py) in enumerate(pts):
        for ox in (-w, 0, w):
            for oy in (-h, 0, h):
                d = np.hypot(xs + 9 * n1 - px - ox, (ys + 12 * n2 - py - oy) * 0.42)
                closer = d < first
                second = np.where(closer, first, np.minimum(second, d))
                own = np.where(closer, k, own)
                first = np.where(closer, d, first)
    gap = second - first
    plate = smooth(1.5, 13, gap)
    flakes = noise(SHAPE, rng, 60, 0.6, (0.8, 1.0))
    steps = np.floor(flakes * 1.6) / 1.6
    fine = noise(SHAPE, rng, 16, 0.4)
    tone = rng.normal(0, 0.05, len(pts))[own.astype(int)]
    height = 0.016 * plate + 0.0017 * steps * plate + 0.0005 * fine
    value = 0.16 + (0.46 + tone + 0.05 * steps) * plate + 0.03 * fine
    packed("bark-pine.jpg", blur(height, 0.8), value * (0.6 + 0.4 * cavity(height, (4, 10), 200)), M, 80)


if __name__ == "__main__":
    ash(np.random.default_rng(21))
    pine(np.random.default_rng(22))
