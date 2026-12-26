"""cracks.jpg: 16 m of old street asphalt, tiling. Red = open cracks, green = brushed tar seals.

Cracks wander in short straight runs with sharp turns, split now and then, and open and close along their length."""
import numpy as np
from PIL import Image, ImageDraw
from common import save

N, METRES, FINE = 1024, 16, 3
PX = N / METRES


def draw(image, points, width):
    pen = ImageDraw.Draw(image)
    size = N * FINE
    for (ax, ay, aw), (bx, by, bw) in zip(points, points[1:]):
        w = max(1, round((aw + bw) / 2 * width * PX * FINE))
        for ox in (-size, 0, size):
            for oy in (-size, 0, size):
                a, b = (ax * PX * FINE + ox, ay * PX * FINE + oy), (bx * PX * FINE + ox, by * PX * FINE + oy)
                pen.line([a, b], fill=255, width=w)
                r = w / 2
                pen.ellipse([b[0] - r, b[1] - r, b[0] + r, b[1] + r], fill=255)


def crack(rng, x, y, heading, length, depth=0):
    """Points of one crack and of the ones that split from it."""
    points, found, bias = [(x % METRES, y % METRES, 0.3)], [], heading
    px, py, gone, open_ = x % METRES, y % METRES, 0.0, 0.7
    while gone < length:
        step = rng.exponential(0.11) + 0.03
        heading = bias + rng.normal(0, 0.62)
        bias += rng.normal(0, 0.07)
        px, py, gone = px + np.cos(heading) * step, py + np.sin(heading) * step, gone + step
        open_ = np.clip(open_ + rng.normal(0, 0.16), 0.25, 1.25)
        points.append((px, py, open_ * min(1, (length - gone) / 0.8 + 0.2)))
        if depth < 2 and rng.random() < 0.035:
            found += crack(rng, px, py, bias + rng.choice([-1, 1]) * rng.uniform(0.6, 1.4), length * rng.uniform(0.12, 0.4), depth + 1)
    return [points] + found


if __name__ == "__main__":
    rng = np.random.default_rng(41)
    layers = [Image.new("L", (N * FINE, N * FINE)) for _ in range(2)]
    for _ in range(9):
        along = rng.choice([0, np.pi / 2]) + rng.normal(0, 0.25)
        for line in crack(rng, *rng.uniform(0, METRES, 2), along, rng.uniform(3, 11)):
            draw(layers[0], line, 0.016)
    for _ in range(3):
        along = rng.choice([0, np.pi / 2]) + rng.normal(0, 0.2)
        for line in crack(rng, *rng.uniform(0, METRES, 2), along, rng.uniform(3, 7), 1):
            draw(layers[1], [(x, y, 0.75 + 0.25 * w) for x, y, w in line], 0.06)
    small = [np.asarray(layer.resize((N, N), Image.BOX), np.float32) / 255 for layer in layers]
    save("cracks.jpg", np.stack([small[0], small[1], small[0] * 0], -1), 80)
