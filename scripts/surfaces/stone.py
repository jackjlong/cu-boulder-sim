"""CU's Lyons sandstone: split-face slabs laid in random courses.

Sizes measured on the 2025 south front and the 2013 west entry of Koelbel: stones 4 to 20 cm high and 20 to 90 cm long,
joints 6 to 14 mm, faces standing 0 to 3 cm proud of each other.

The tile is 8 m by 4 m in four bands of 1 m. A band starts and ends on a level joint, so the shader can pick and slide
bands at random and no wall repeats.

stone-c.jpg: red = how buff the stone is (0 rose, 1 gold), green = brightness, blue = how grey it is.
stone-n.jpg: normal x and y, and height."""
import numpy as np
from common import blur, cavity, noise, relief, save, smooth

PX = 512  # pixels per metre
W, H, BANDS = 8, 4, 4


def pack(rng, width, height):
    """Lay stones on the lowest part of the skyline until the band is full. Returns x, y, w, h in metres."""
    step = 0.02
    n = round(width / step)
    sky = np.zeros(n)
    stones = []
    heights = np.array([0.055, 0.075, 0.095, 0.115, 0.14, 0.165, 0.20, 0.24])
    odds = np.array([0.09, 0.15, 0.19, 0.20, 0.16, 0.11, 0.07, 0.03])
    while sky.min() < height - 1e-6:
        low = sky.min()
        i = int(np.argmin(sky))
        # The run of equal height around the lowest place, allowed to wrap.
        a = i
        while np.isclose(sky[(a - 1) % n], low) and i - a < n - 1:
            a -= 1
        b = i
        while np.isclose(sky[(b + 1) % n], low) and b - a < n - 1:
            b += 1
        run = b - a + 1
        h = rng.choice(heights, p=odds)
        # Meet a neighbour's top when close, which is what gives real walls their broken level lines.
        for side in (sky[(a - 1) % n], sky[(b + 1) % n]):
            if 0.045 < side - low < 0.22 and rng.random() < 0.6:
                h = side - low
        left = height - low
        if left - h < 0.045:
            h = left if left < 0.2 else left / 2
        ratio = rng.uniform(1.9, 6.2)
        w = int(np.clip(h * ratio, 0.17, 0.95) / step)
        if run - w < 7:
            w = run if run * step < 1.0 else run // 2
        start = a if rng.random() < 0.5 else b - w + 1
        cells = np.arange(start, start + w) % n
        stones.append((start * step, low, w * step, h))
        sky[cells] = low + h
    return stones


def build(seed=7):
    rng = np.random.default_rng(seed)
    shape = (H * PX, W * PX)
    warp = [noise(shape, rng, s, 0.9) for s in (70, 70)]
    fine = noise(shape, rng, 22, 0.3)
    # Split sandstone breaks in low steps along its bedding, so the roughness is drawn out sideways.
    split = noise(shape, rng, 90, 0.75, (1.0, 3.2))
    lumps = noise(shape, rng, 130, 1.2)
    bedding = noise(shape, rng, 40, 0.5, (1.0, 18.0))
    height = np.zeros(shape, np.float32)
    buff = np.full(shape, 0.45, np.float32)
    value = np.full(shape, 0.5, np.float32)
    grey = np.full(shape, 0.6, np.float32)

    for band in range(BANDS):
        for x, y, w, h in pack(rng, W, 1.0):
            y0 = band + y
            pad = 0.02
            cols = np.arange(int((x - pad) * PX), int((x + w + pad) * PX))
            rows = np.arange(int((y0 - pad) * PX), int((y0 + h + pad) * PX))
            u = (cols + 0.5) / PX
            v = (rows + 0.5) / PX
            at = np.ix_((-1 - rows) % shape[0], cols % shape[1])
            wobble = 0.0042 + 0.02 * h
            uu = u[None] + warp[0][at] * wobble + fine[at] * 0.0012
            vv = v[:, None] + warp[1][at] * wobble * 0.55 + fine[at] * 0.001
            joint = rng.uniform(0.003, 0.0065)
            # Distance in from the edge. Ends are cut at a slight angle.
            lean = rng.normal(0, 0.1) * (vv - y0 - h / 2)
            ex = np.minimum(uu - x + lean, x + w - uu - lean) - joint
            ey = np.minimum(vv - y0, y0 + h - vv) - joint
            edge = np.minimum(ex, ey)
            inside = smooth(-0.001, 0.0018, edge)
            # Broken arris: the face rounds back near its edge, more in some places than others.
            chip = np.clip(0.011 + 0.006 * lumps[at], 0.003, 0.03)
            shoulder = np.sqrt(np.clip(edge / chip, 0, 1))
            proud = rng.uniform(0.004, 0.036)
            tilt = rng.normal(0, 0.045) * (uu - x - w / 2) + rng.normal(0.02, 0.17) * (vv - y0 - h / 2)
            rough = rng.uniform(0.6, 1.5)
            face = proud + tilt + rough * (0.0040 * split[at] + 0.0022 * lumps[at] + 0.0005 * fine[at])
            face = 0.012 + np.clip(face, 0.0015 + 0.0006 * fine[at], 0.046) * (0.35 + 0.65 * shoulder)
            height[at] = height[at] * (1 - inside) + face * inside

            # Colour. Most stones are rose, some tan, a few gold, grey or iron red.
            kind = rng.random()
            if kind < 0.69:
                b, g, s = rng.normal(0.14, 0.08), rng.normal(0.54, 0.09), rng.normal(0.24, 0.14)
            elif kind < 0.84:
                b, g, s = rng.normal(0.46, 0.10), rng.normal(0.60, 0.08), rng.normal(0.32, 0.14)
            elif kind < 0.90:
                b, g, s = rng.normal(0.80, 0.09), rng.normal(0.60, 0.08), rng.normal(0.22, 0.10)
            elif kind < 0.96:
                b, g, s = rng.normal(0.42, 0.12), rng.normal(0.72, 0.07), rng.normal(0.74, 0.12)
            else:
                b, g, s = rng.normal(0.08, 0.05), rng.normal(0.36, 0.05), rng.normal(0.10, 0.06)
            stripes = rng.uniform(0.0, 0.06)
            cloud = lumps[at] * rng.uniform(0.02, 0.05)
            buff[at] = buff[at] * (1 - inside) + (b + stripes * bedding[at] + 1.4 * cloud) * inside
            value[at] = value[at] * (1 - inside) + (g + 0.6 * stripes * bedding[at] + cloud + 0.016 * fine[at]) * inside
            grey[at] = grey[at] * (1 - inside) + (s + cloud) * inside

    # Mortar lies at the bottom, raked back and sandy.
    mortar = height < 0.0095
    height = np.maximum(height, 0.004 + 0.0011 * fine)
    value = np.where(mortar, 0.50 + 0.03 * fine, value)
    value *= 0.42 + 0.58 * cavity(height, (5, 14, 34), 135)
    save("stone-c.jpg", np.stack([buff, value, grey], -1), 80)
    save("stone-n.jpg", relief(np.minimum(height, 0.06), 1 / PX, 0.06), 78)
    return height


if __name__ == "__main__":
    build()
