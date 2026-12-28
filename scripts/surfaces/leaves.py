"""Twig cards for every tree and shrub, drawn leaf by leaf. One 2048 atlas of 4 by 4 cells, stems rise from the bottom centre.

leaves.webp: red = brightness, green and blue = which way the leaf faces, alpha = leaf. Season and species colours are
added in the shader, so one picture serves summer and autumn.

Row 0: ash, ash (leaflets 6 to 9 cm), elm, oak. Row 1: maple, maple, honey locust, honey locust. Row 2: ponderosa tuft x2, blue spruce x2.
Row 3: lilac x2 (linden wears it larger), broadleaf mass and conifer mass for far trees."""
import os
import numpy as np
from PIL import Image, ImageDraw
from common import OUT

CELL = 512
SS = 2  # drawn at twice the size
N = CELL * SS


class Card:
    def __init__(self):
        self.image = Image.new("RGBA", (N, N), (0, 0, 0, 0))
        self.draw = ImageDraw.Draw(self.image)

    def poly(self, points, value, nx=0.0, ny=0.0):
        c = lambda v: int(np.clip(v, 0, 1) * 255)
        pts = [(p[0] * N, (1 - p[1]) * N) for p in points]
        self.draw.polygon(pts, fill=(c(value), c(0.5 + 0.5 * nx), c(0.5 + 0.5 * ny), 255))

    def line(self, points, width, value, nx=0.0, ny=0.0):
        """A tapering strip through the points. `width` is a fraction of the cell."""
        p = np.array(points)
        d = np.gradient(p, axis=0)
        d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9
        side = np.stack([-d[:, 1], d[:, 0]], 1) * (width / 2 * np.linspace(1, 0.45, len(p)))[:, None]
        self.poly(np.concatenate([p + side, (p - side)[::-1]]), value, nx, ny)


def turn(points, angle):
    c, s = np.cos(angle), np.sin(angle)
    return points @ np.array([[c, s], [-s, c]])


def leaf(card, rng, at, angle, length, width, value, shape="ovate"):
    """One leaf folded along its midrib, each half facing its own way."""
    t = np.linspace(0, 1, 13)
    if shape == "ovate":
        half = np.sin(np.pi * t**0.8) ** 0.85 * (1 - 0.25 * t)
        half = half * (1 + 0.05 * np.sin(t * 40))
    elif shape == "heart":
        half = np.sin(np.pi * t**0.55) ** 0.8 * (1 - 0.15 * t) * 1.15
    elif shape == "maple":
        # Five pointed lobes, as half widths along the leaf.
        t = np.array([0, 0.06, 0.02, 0.16, 0.25, 0.30, 0.42, 0.58, 0.62, 0.55, 0.70, 0.72, 0.86, 1.0])
        half = np.array([0, 0.30, 0.62, 0.55, 0.60, 0.46, 0.80, 1.0, 0.74, 0.36, 0.42, 0.26, 0.14, 0])
    elif shape == "oak":
        # Round lobes with bays between them, widest past the middle.
        t = np.linspace(0, 1, 25)
        half = np.sin(np.pi * t**1.25) ** 0.7 * (0.78 + 0.24 * np.sin(t * 6.28 * 3.6 - 1.2))
    else:
        half = np.sin(np.pi * t) ** 0.6
    curl = rng.normal(0, 0.10)
    foreshorten = rng.uniform(0.62, 1.0)
    tip = rng.uniform(-0.55, 0.55)
    axis = np.stack([curl * t * t * length, t * length], 1)
    left = axis + np.stack([-half * width / 2 * foreshorten, 0 * t], 1)
    right = axis + np.stack([half * width / 2 * foreshorten, 0 * t], 1)
    fold = rng.uniform(0.2, 0.55)
    for side, sign in ((left, -1), (right, 1)):
        shape_points = turn(np.concatenate([axis, side[::-1]]), angle) + at
        n = turn(np.array([[sign * fold + rng.normal(0, 0.15), tip]]), angle)[0]
        card.poly(shape_points, value * (1.04 if sign < 0 else 0.95), n[0], n[1])
    rib = turn(axis, angle) + at
    card.line(rib, 0.0022, value * 1.22, 0, 0)


def curve(start, angle, length, bend, n=14):
    t = np.linspace(0, 1, n)
    a = angle + bend * t
    # Angle 0 points up the card.
    step = np.stack([-np.sin(a), np.cos(a)], 1) * (length / n)
    return np.array(start) + np.cumsum(step, 0) - step[0]


def ash(rng):
    """Green ash: compound leaves of five to seven narrow leaflets, hung on a loose fan of twigs."""
    card = Card()
    parts = []
    for i in range(6):
        spread = (i - 2.5) * 0.36 + rng.normal(0, 0.12)
        parts.append((rng.random(), spread, rng.uniform(0.50, 0.80) * (1 - 0.07 * abs(i - 2.5))))
    for layer, spread, reach in sorted(parts):
        twig = curve((0.5, 0), spread, reach, rng.normal(0, 0.35), 24)
        card.line(twig, 0.007, 0.28)
        for p in (8, 12, 16, 20, 23):
            side = rng.choice((-1, 1))
            hang = spread + side * rng.uniform(0.4, 1.5)
            spine = curve(twig[p], hang, rng.uniform(0.13, 0.19), rng.normal(0, 0.5), 10)
            card.line(spine, 0.0035, 0.38)
            shade = np.clip(0.36 + 0.36 * layer + rng.normal(0, 0.14), 0.15, 0.95)
            for q in (3, 6, 9):
                for s in ((-1, 1) if q < 9 else (0,)):
                    if rng.random() < 0.08:
                        continue
                    leaf(card, rng, spine[q], hang + s * rng.uniform(0.7, 1.1), 0.088 * rng.uniform(0.8, 1.15), 0.036 * rng.uniform(0.85, 1.2),
                         np.clip(shade + rng.normal(0, 0.09), 0.12, 0.98), "ovate")
    return card


def shrub(rng, shape="heart", long=0.082, wide=0.060, gap=0.25):
    """Lilac, or maple with its own leaf: small leaves scattered along thin forking twigs, with plenty of sky between them."""
    card = Card()
    parts = []
    for i in range(7):
        spread = (i - 3) * 0.27 + rng.normal(0, 0.08)
        parts.append((rng.random(), spread, rng.uniform(0.58, 0.92) * (1 - 0.10 * abs(i - 3))))
    for layer, spread, reach in sorted(parts):
        twig = curve((0.5, 0), spread, reach, rng.normal(0, 0.3), 24)
        card.line(twig, 0.007, 0.28)
        for p in range(5, 24, 2):
            for s in (-1, 1):
                if rng.random() < gap:
                    continue
                at = twig[p] + rng.normal(0, 0.018, 2)
                leaf(card, rng, at, spread + s * rng.uniform(0.5, 1.4), long * rng.uniform(0.7, 1.15), wide * rng.uniform(0.8, 1.15),
                     np.clip(0.34 + 0.40 * layer + rng.normal(0, 0.17), 0.12, 0.98), shape)
    return card


def elm(rng):
    """Elm and hackberry: small toothed leaves in two flat rows along fine twigs that fork like a fishbone."""
    card = Card()
    parts = []
    for i in range(6):
        spread = (i - 2.5) * 0.33 + rng.normal(0, 0.10)
        parts.append((rng.random(), spread, rng.uniform(0.56, 0.90) * (1 - 0.09 * abs(i - 2.5))))
    for layer, spread, reach in sorted(parts):
        twig = curve((0.5, 0), spread, reach, rng.normal(0, 0.45), 28)
        card.line(twig, 0.006, 0.28)
        rows = [(twig[6:], spread)]
        for p in (9, 15, 21):
            side = spread + rng.choice((-1, 1)) * rng.uniform(0.6, 1.0)
            fork = curve(twig[p], side, rng.uniform(0.14, 0.24), rng.normal(0, 0.4), 12)
            card.line(fork, 0.0035, 0.32)
            rows.append((fork, side))
        for row, lean in rows:
            shade = np.clip(0.36 + 0.38 * layer + rng.normal(0, 0.10), 0.15, 0.95)
            for q in range(1, len(row), 2):
                if rng.random() < 0.14:
                    continue
                side = 1 if q % 4 == 1 else -1
                leaf(card, rng, row[q], lean + side * rng.uniform(0.7, 1.15), 0.074 * rng.uniform(0.75, 1.15), 0.040 * rng.uniform(0.85, 1.15),
                     np.clip(shade + rng.normal(0, 0.11), 0.12, 0.98), "ovate")
    return card


def oak(rng):
    """Oak: long lobed leaves in bunches at the ends of stout twigs, with bare wood between the bunches."""
    card = Card()
    parts = []
    for i in range(6):
        spread = (i - 2.5) * 0.35 + rng.normal(0, 0.10)
        parts.append((rng.random(), spread, rng.uniform(0.44, 0.78) * (1 - 0.06 * abs(i - 2.5))))
    for layer, spread, reach in sorted(parts):
        twig = curve((0.5, 0), spread, reach, rng.normal(0, 0.35), 24)
        card.line(twig, 0.010, 0.28)
        for p in (11, 17, 23):
            shade = np.clip(0.36 + 0.38 * layer + rng.normal(0, 0.12), 0.15, 0.95)
            for q in range(5 if p < 23 else 7):
                turned = spread + (rng.uniform(-1.5, 1.5) if p < 23 else (q - 3) * 0.42 + rng.normal(0, 0.12))
                leaf(card, rng, twig[p] + rng.normal(0, 0.008, 2), turned, 0.142 * rng.uniform(0.75, 1.12), 0.076 * rng.uniform(0.85, 1.12),
                     np.clip(shade + rng.normal(0, 0.10), 0.12, 0.98), "oak")
    return card


def locust(rng):
    """Honey locust: a loose fan of twigs hung with fronds of tiny leaflets, light and airy."""
    card = Card()
    parts = []
    for i in range(6):
        spread = (i - 2.5) * 0.36 + rng.normal(0, 0.12)
        parts.append((rng.random(), spread, rng.uniform(0.48, 0.78) * (1 - 0.07 * abs(i - 2.5))))
    for layer, spread, reach in sorted(parts):
        twig = curve((0.5, 0), spread, reach, rng.normal(0, 0.4), 24)
        card.line(twig, 0.006, 0.28)
        for p in (8, 13, 18, 23):
            hang = spread + rng.choice((-1, 1)) * rng.uniform(0.3, 1.6)
            spine = curve(twig[p], hang, rng.uniform(0.15, 0.23), rng.normal(0, 0.7), 16)
            card.line(spine, 0.003, 0.40)
            shade = np.clip(0.38 + 0.36 * layer + rng.normal(0, 0.14), 0.15, 0.95)
            for q in range(2, 16):
                for side in (-1, 1):
                    if rng.random() < 0.12:
                        continue
                    leaf(card, rng, spine[q], hang + side * rng.uniform(0.9, 1.35), 0.034 * rng.uniform(0.8, 1.15), 0.0150,
                         np.clip(shade + rng.normal(0, 0.08), 0.12, 0.98), "oval")
    return card


def needles(card, rng, spine, length, lean, count, width, light, droop=0.0):
    d = np.gradient(spine, axis=0)
    a = np.arctan2(-d[:, 0], d[:, 1])
    order = np.sort(rng.random(count))
    for level in order:
        k = rng.random() ** 0.85 * (len(spine) - 1)
        i = int(k)
        s = rng.choice((-1, 1)) * abs(rng.normal(lean, 0.28)) * (1 - 0.75 * (k / len(spine)) ** 3)
        # Needles that point at the viewer look short.
        reach = length * rng.uniform(0.55, 1.05)
        root = spine[i] + (spine[min(i + 1, len(spine) - 1)] - spine[i]) * (k - i)
        line = curve(root, a[i] + s, reach, rng.normal(0, 0.18) + droop * np.sign(s), 5)
        value = np.clip(light * (0.42 + 0.62 * level) + rng.normal(0, 0.05), 0.1, 1)
        nx, ny = np.clip(-np.sin(s) * 0.7, -1, 1), rng.normal(0.1, 0.25)
        card.line(line[:3], width, value * 0.62, nx, ny)
        card.line(line[2:], width, value, nx, ny)


def burst(card, rng, at, angle, size, count, light, width=0.0042):
    """Long needles in bundles of three, opening like a brush around the end of a twig. Back needles go on first."""
    for level in np.sort(rng.random(count // 3)):
        k = rng.random() ** 0.7
        base = np.array(at) + size * 0.42 * (k - 1) * np.array([-np.sin(angle), np.cos(angle)])
        s = rng.normal(0, 0.50) + rng.choice((-1, 1)) * 0.62 * (1 - k * 0.75)
        reach = size * rng.uniform(0.55, 1.0) * (1 - 0.16 * abs(s))
        value = light * (0.40 + 0.62 * level) + rng.normal(0, 0.06)
        for j in range(3):
            line = curve(base, angle + s + rng.normal(0, 0.055), reach * rng.uniform(0.9, 1.05), rng.normal(0, 0.16), 6)
            nx, ny = np.clip(-np.sin(angle + s) * 0.8, -1, 1), rng.normal(0.1, 0.25)
            v = np.clip(value + rng.normal(0, 0.05), 0.08, 1)
            card.line(line[:3], width, v * 0.6, nx, ny)
            card.line(line[2:], width, v, nx, ny)


def ponderosa(rng, single=True):
    """One brush of needles on a bare twig, a card about 0.45 m wide, or a whole bough of them, about 1 m."""
    card = Card()
    if single:
        stem = curve((0.5, 0), 0, 0.42, rng.normal(0, 0.12), 20)
        card.line(stem, 0.024, 0.28)
        burst(card, rng, stem[-1], rng.normal(0, 0.1), 0.58, 210, 0.92, 0.0056)
        return card
    stem = curve((0.5, 0), 0, 0.72, rng.normal(0, 0.2), 20)
    card.line(stem, 0.014, 0.28)
    twigs = [(rng.random(), i, s * rng.uniform(0.6, 1.0), rng.uniform(0.16, 0.27)) for i in (5, 9, 13) for s in (-1, 1)]
    for layer, i, spread, reach in sorted(twigs) + [(1, 17, 0, 0.05)]:
        twig = curve(stem[i], spread, reach, -spread * 0.6, 10)
        card.line(twig, 0.008, 0.28)
        burst(card, rng, twig[-1], spread * 0.6, 0.21, 110, 0.70 + 0.25 * layer, 0.0036)
    return card


def spruce(rng):
    """A flat spray of stiff shoots set with short needles, with clear gaps between shoots. The card is about 0.6 m."""
    card = Card()
    stem = curve((0.5, 0), 0, 0.90, rng.normal(0, 0.12), 30)
    card.line(stem, 0.014, 0.28)
    shoots = []
    for n, k in enumerate(np.linspace(2, 25, 8)):
        for s in (-1, 1):
            reach = (0.44 - 0.30 * k / 29) * rng.uniform(0.6, 1.15)
            shoots.append((rng.random(), stem[min(int(k + rng.uniform(0, 2)), 29)], s * rng.uniform(0.7, 0.98), reach))
    for layer, base, spread, reach in sorted(shoots, key=lambda q: q[0]):
        spine = curve(base, spread, reach, -spread * rng.uniform(0.2, 0.5), 18)
        card.line(spine, 0.007, 0.30)
        needles(card, rng, spine[2:], 0.034, 0.95, int(430 * reach / 0.35), 0.0050, 0.55 + 0.4 * layer)
        for q in (7, 12):
            if reach > 0.2 and rng.random() < 0.8:
                sub = curve(spine[q], spread + rng.choice((-1, 1)) * 0.75, reach * rng.uniform(0.25, 0.42), 0, 10)
                needles(card, rng, sub, 0.032, 0.95, 130, 0.0048, 0.62 + 0.36 * layer)
    needles(card, rng, stem[14:], 0.034, 0.9, 330, 0.0050, 0.95)
    return card


def mass(rng, conifer):
    """A whole leafy branch end for far trees, 1.5 to 2 m across."""
    card = Card()
    for level in np.sort(rng.random(600 if not conifer else 700)):
        r = 0.46 * rng.random() ** 0.62 * (0.78 + 0.22 * np.sin(5 * rng.uniform(0, 6.28)))
        a = rng.uniform(0, 2 * np.pi)
        at = np.array([0.5 + r * np.cos(a), 0.5 + r * np.sin(a) * (0.95 if not conifer else 0.8)])
        value = np.clip(0.36 + 0.5 * level + rng.normal(0, 0.08), 0.15, 1)
        if conifer:
            line = curve(at, rng.uniform(-1.4, 1.4), rng.uniform(0.07, 0.12), 0, 4)
            card.line(line, 0.012, value, rng.normal(0, 0.4), rng.normal(0.2, 0.3))
        else:
            leaf(card, rng, at, rng.uniform(0, 6.28), 0.052, 0.032, value)
    return card


def finish(card):
    """Shrink with the alpha taken into account, then spread leaf colour under the clear parts."""
    a = np.asarray(card.image).astype(np.float32) / 255
    rgb, alpha = a[..., :3] * a[..., 3:], a[..., 3]
    box = lambda x: x.reshape(CELL, SS, CELL, SS, -1).mean((1, 3))
    rgb, alpha = box(rgb), box(alpha[..., None])
    # No leaf touches the border, so cells never bleed into each other.
    edge = np.minimum.reduce(np.meshgrid(*[np.minimum(np.arange(CELL), np.arange(CELL)[::-1])] * 2))
    alpha *= (edge > 3)[..., None]
    rgb *= (edge > 3)[..., None]
    out, weight = rgb.copy(), alpha.copy()
    level_rgb, level_a = rgb, alpha
    fills = []
    while level_rgb.shape[0] > 1:
        half = lambda x: x.reshape(x.shape[0] // 2, 2, x.shape[1] // 2, 2, -1).mean((1, 3))
        level_rgb, level_a = half(level_rgb), half(level_a)
        fills.append((level_rgb, level_a))
    colour = fills[-1][0] / np.maximum(fills[-1][1], 1e-5)
    for c, w in fills[-2::-1]:
        colour = colour.repeat(2, 0).repeat(2, 1)
        colour = np.where(w > 0.002, c / np.maximum(w, 1e-5), colour)
    colour = colour.repeat(2, 0).repeat(2, 1)
    colour = np.where(weight > 0.02, out / np.maximum(weight, 1e-5), colour)
    return np.concatenate([colour, alpha], -1)


def build(seed=11):
    rng = np.random.default_rng(seed)
    cells = [ash(rng) for _ in range(4)]
    # Drawn with numbers of their own, so that every other cell stays as it was.
    cells[2:] = [elm(np.random.default_rng(seed + 1)), oak(np.random.default_rng(seed + 2))]
    cells += [shrub(rng, "maple", 0.100, 0.108, 0.3) for _ in range(2)]
    cells += [locust(rng) for _ in range(2)]
    cells += [ponderosa(rng), ponderosa(rng, False)] + [spruce(rng) for _ in range(2)]
    cells += [shrub(rng) for _ in range(2)]
    cells += [mass(rng, False), mass(rng, True)]
    done = [finish(c) for c in cells]
    atlas = np.concatenate([np.concatenate(done[r * 4 : r * 4 + 4], 1) for r in range(4)], 0)
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, "leaves.webp")
    Image.fromarray((np.clip(atlas, 0, 1) * 255 + 0.5).astype(np.uint8)).save(
        path, quality=82, alpha_quality=80, method=4, exact=True)
    print(f"leaves.webp {atlas.shape[1]}x{atlas.shape[0]} {os.path.getsize(path) / 1024:.0f} KB",
          "cover", [round(float(d[..., 3].mean()), 2) for d in done])


if __name__ == "__main__":
    build()
