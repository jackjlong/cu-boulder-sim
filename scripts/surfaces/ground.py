"""Walk concrete, asphalt, board-formed concrete, lawn, bark chips and a fine mineral grain.

Each surface makes one packed picture: normal x, normal y and brightness. Lawn also has a colour picture."""
import numpy as np
from common import blur, cavity, noise, save, slopes, smooth, srgb


def packed(name, height, value, metres_per_pixel, quality=84):
    dx, dy = slopes(height, metres_per_pixel)
    length = np.sqrt(dx * dx + dy * dy + 1)
    save(name, np.stack([0.5 - 0.5 * dx / length, 0.5 - 0.5 * dy / length, value], -1), quality)


def grain(rng, n=512, size=0.5):
    """Sand grains and small pits for stone, limestone and concrete within arm's reach."""
    m = size / n
    sand = noise((n, n), rng, 5, 0.1)
    lumps = noise((n, n), rng, 60, 0.9)
    pits = smooth(1.9, 2.9, noise((n, n), rng, 9, 0.6) + 0.35 * lumps)
    height = 0.00028 * sand + 0.0006 * lumps - 0.0011 * pits
    value = 0.5 + 0.055 * sand + 0.035 * lumps - 0.22 * pits
    packed("grain.jpg", height, value, m, 82)


def walk(rng, n=1024, size=2.0):
    """Broom finish: fine lines across the walk, with trowel waves and a few air holes."""
    m = size / n
    broom = noise((n, n), rng, 60, 0.25, (1.0, 30.0))
    gaps = noise((n, n), rng, 90, 1.0)
    sand = noise((n, n), rng, 5, 0.1)
    waves = noise((n, n), rng, 380, 1.3)
    holes = smooth(2.5, 3.2, noise((n, n), rng, 9, 0.7))
    worn = smooth(-1.2, 1.2, gaps)
    height = 0.00042 * broom * (0.35 + 0.65 * worn) + 0.00016 * sand + 0.0012 * waves - 0.0014 * holes
    value = 0.5 + 0.022 * broom * worn + 0.034 * sand + 0.035 * waves + 0.03 * gaps - 0.2 * holes
    value = 0.5 + (value - blur(value, 26)) + 0.3 * (blur(value, 26) - value.mean())
    packed("walk.jpg", height, value, m)


def asphalt(rng, n=1024, size=2.0):
    """Worn asphalt: pale stones 4 to 12 mm standing out of dark binder."""
    m = size / n
    value = np.full((n, n), 0.36, np.float32)
    height = np.zeros((n, n), np.float32)
    count = 21000
    xs, ys = rng.integers(0, n, count), rng.integers(0, n, count)
    radii = np.clip(rng.lognormal(0.62, 0.36, count), 1.1, 5.5)
    tone = np.clip(rng.normal(0.60, 0.13, count), 0.25, 1)
    for x, y, r, t in zip(xs, ys, radii, tone):
        k = int(r + 2)
        d = np.arange(-k, k + 1)
        a, s = rng.uniform(0, np.pi), rng.uniform(0.65, 1)
        gx = d[None] * np.cos(a) + d[:, None] * np.sin(a)
        gy = (d[:, None] * np.cos(a) - d[None] * np.sin(a)) / s
        dist = np.maximum(np.abs(gx) * 0.9 + np.abs(gy) * 0.35, np.abs(gy) * 0.95) / r
        on = np.clip((1.05 - dist) * r, 0, 1)
        at = np.ix_((y + d) % n, (x + d) % n)
        value[at] = value[at] * (1 - on) + t * on
        height[at] = np.maximum(height[at], on * (0.0009 + 0.0004 * r * t))
    waves = noise((n, n), rng, 300, 1.2)
    sand = noise((n, n), rng, 4, 0.0)
    height = blur(height, 0.6) + 0.0003 * waves + 0.00012 * sand
    value = value * (0.8 + 0.2 * cavity(height, (3, 7), 700)) + 0.028 * sand 
    # Take out the slow drift, which would show as a pattern of tiles across a wide street.
    value += 0.42 - blur(value, 24)
    packed("asphalt.jpg", height, value, m, 82)


def boards(rng, w=1024, h=1024, size=2.432, count=16):
    """Concrete cast against upright sawn boards. Measured on the Engineering Center, 2025: boards 15.2 cm wide, thin dark
    seams that come and go, now and then a second line inside a board, and air holes. Every board here stands alone, because
    the shader lays them in random order and slides each one up or down."""
    m = size / w
    n = w // count
    x = (np.arange(n) + 0.5) * m
    height, value = np.zeros((h, w), np.float32), np.zeros((h, w), np.float32)
    fibre = noise((h, w), rng, 36, 0.2, (26.0, 1.0))
    sand = noise((h, w), rng, 5, 0.1)
    pores = noise((h, w), rng, 12, 0.6)
    y = np.arange(h)[:, None]

    def line(at, wide, some):
        """One upright line that fades in and out along its length and wanders by a few millimetres."""
        fade = smooth(-1.0 - some, 0.9 - some, noise((h, 1), rng, 260, 0.5)[:, 0])[:, None]
        rough = 1 + 0.35 * noise((h, 1), rng, 18, 0.2)[:, 0][:, None]
        drift = 0.0012 * noise((h, 1), rng, 300, 1.2)[:, 0][:, None]
        return fade * np.clip(rough, 0.2, 1.8) * np.exp(-(((x[None] - at - drift) / wide) ** 2))

    for i in range(count):
        # Half of every seam belongs to each neighbour.
        seam = line(0, rng.uniform(0.003, 0.006), rng.normal(0.35, 0.5)) + line(n * m, rng.uniform(0.003, 0.006), rng.normal(0.35, 0.5))
        inner = line(rng.uniform(0.04, 0.112), rng.uniform(0.002, 0.004), -0.3) if rng.random() < 0.45 else 0 * y
        at = slice(i * n, (i + 1) * n)
        height[:, at] = -0.0022 * seam - 0.0010 * inner
        value[:, at] = 0.5 + rng.normal(0, 0.012) - 0.24 * np.minimum(seam, 1.3) - 0.13 * inner
    holes = smooth(2.3, 3.0, pores)
    height += 0.0004 * fibre + 0.0001 * sand - 0.0028 * holes
    value += 0.022 * fibre + 0.024 * sand - 0.24 * holes
    packed("boards.jpg", blur(height, 0.5), value, m)


def chips(rng, n=1024, size=1.5):
    """Shredded bark: slivers 2 to 9 cm long lying every way over each other. Sizes are a guess, no photo shows them close."""
    m = size / n
    value = np.full((n, n), 0.12, np.float32)
    height = np.zeros((n, n), np.float32)
    for level in np.sort(rng.random(9000)):
        long, wide = rng.uniform(0.010, 0.042) / m, rng.uniform(0.0025, 0.0085) / m
        k = int(long + 2)
        d = np.arange(-k, k + 1)
        a = rng.uniform(0, np.pi)
        along = d[None] * np.cos(a) + d[:, None] * np.sin(a)
        side = d[:, None] * np.cos(a) - d[None] * np.sin(a) + rng.normal(0, 0.12) * along**2 / long
        taper = wide * np.clip(1.15 - (np.abs(along) / long) ** 3, 0, 1)
        on = np.clip(taper - np.abs(side), 0, 1) * (np.abs(along) < long)
        at = np.ix_((rng.integers(n) + d) % n, (rng.integers(n) + d) % n)
        grain = 0.05 * np.sin(side * rng.uniform(1.2, 2.4) + rng.uniform(0, 6))
        tone = np.clip(0.22 + 0.42 * level + rng.normal(0, 0.11), 0.1, 0.95)
        value[at] = value[at] * (1 - on) + (tone + grain) * on
        top = 0.004 + 0.010 * level + rng.normal(0, 0.12) * along * m + 0.0015 * np.clip(1 - (side / (wide + 0.1)) ** 2, 0, 1)
        height[at] = height[at] * (1 - on) + top * on
    packed("chips.jpg", blur(height, 0.7), value * (0.45 + 0.55 * cavity(height, (4, 10), 220)), m, 82)


def lawn(rng, n=1024, size=1.6):
    """Kentucky bluegrass cut at 7 cm, seen from above: blades leaning every way over dark thatch."""
    m = size / n
    colour = np.zeros((n, n, 3), np.float32)
    colour[:] = (0.022, 0.030, 0.010)
    height = np.zeros((n, n), np.float32)
    count = 46000
    order = np.sort(rng.uniform(0, 1, count))
    clump = noise((n, n), rng, 200, 1.0)
    for level in order:
        x, y = rng.uniform(0, n, 2)
        c = clump[int(y), int(x)]
        length = rng.uniform(18, 46) * (0.6 + 0.5 * level)
        width = rng.uniform(0.9, 1.9)
        angle = rng.uniform(0, 2 * np.pi)
        bend = rng.normal(0, 0.6)
        steps = int(length)
        t = np.arange(steps) / steps
        direction = angle + bend * t
        px = x + np.cumsum(np.cos(direction))
        py = y + np.cumsum(np.sin(direction))
        dry = rng.random()
        if dry < 0.018:
            tint = np.array([0.34, 0.27, 0.13]) * rng.uniform(0.6, 1.1)
        else:
            yellow = np.clip(rng.normal(0.35 + 0.08 * c, 0.22), 0, 1)
            tint = np.array([0.052, 0.092, 0.026]) * (1 - yellow) + np.array([0.112, 0.146, 0.045]) * yellow
        light = (0.35 + 0.75 * level) * (0.62 + 0.55 * t)
        for off in np.arange(-width / 2, width / 2 + 0.3, 0.6):
            ix = np.round(px - off * np.sin(direction)).astype(int) % n
            iy = np.round(py + off * np.cos(direction)).astype(int) % n
            colour[iy, ix] = tint * light[:, None] * (1 - 0.18 * abs(off) / width)
            height[iy, ix] = 0.03 * level + 0.012 * t
    height = blur(height, 0.8)
    colour = np.stack([blur(colour[..., k], 0.45) for k in range(3)], -1)
    dark = cavity(height, (3, 9), 60)[..., None]
    save("lawn-c.jpg", srgb(colour * (0.55 + 0.45 * dark) * 1.3), 84)
    packed("lawn-n.jpg", height * 0.35, height / height.max(), m, 74)


MAKERS = {"grain": (grain, 1), "walk": (walk, 2), "asphalt": (asphalt, 3), "boards": (boards, 4), "lawn": (lawn, 5), "chips": (chips, 6)}

if __name__ == "__main__":
    import sys

    for name in sys.argv[1:] or MAKERS:
        make, seed = MAKERS[name]
        make(np.random.default_rng(seed))
