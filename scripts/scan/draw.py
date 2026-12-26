"""Small numpy canvas for check pictures: shaded heights, outlines, graphs, labels."""
import struct
import zlib

import numpy as np

# 5x7 letters, one string of seven hex pairs per character.
_FONT = {
    c: [int(h[i : i + 2], 16) for i in range(0, 14, 2)]
    for c, h in zip(
        "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ.-+/:()%,=",
        "0E11131519110E 040C040404040E 0E11010204081F 1F02040201110E 02060A121F0202 1F101E0101110E 0608101E11110E 1F010204080808 0E11110E11110E 0E11110F01020C "
        "0E11111F111111 1E11111E11111E 0E11101010110E 1C12111111121C 1F10101E10101F 1F10101E101010 0E11101711110F 1111111F111111 0E04040404040E 0702020202120C "
        "11121418141211 1010101010101F 111B1515111111 11111915131111 0E11111111110E 1E11111E101010 0E11111115120D 1E11111E141211 0F10100E01011E 1F040404040404 "
        "1111111111110E 11111111110A04 11111115151B11 11110A040A1111 11110A04040404 1F01020408101F 00000000000C0C 0000001F000000 0004041F040400 01020204080810 "
        "000C0C000C0C00 02040808080402 08040202020408 18190204081303 000000000C0408 00001F001F0000".split(),
    )
}


def png(path, rgb):
    a = np.clip(rgb, 0, 255).astype(np.uint8)
    raw = np.concatenate([np.zeros((a.shape[0], 1), np.uint8), a.reshape(a.shape[0], -1)], 1).tobytes()
    chunk = lambda k, d: struct.pack(">I", len(d)) + k + d + struct.pack(">I", zlib.crc32(k + d))
    head = struct.pack(">IIBBBBB", a.shape[1], a.shape[0], 8, 2, 0, 0, 0)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", head) + chunk(b"IDAT", zlib.compress(raw, 6)) + chunk(b"IEND", b""))
    print(path)


def ramp(v, lo, hi, stops):
    t = np.clip((np.nan_to_num(v, nan=lo) - lo) / (hi - lo), 0, 1) * (len(stops) - 1)
    s = np.array(stops, float)
    i = np.minimum(t.astype(int), len(stops) - 2)
    return s[i] + (s[i + 1] - s[i]) * (t - i)[..., None]


HEIGHT = [(38, 52, 88), (43, 110, 142), (78, 164, 130), (190, 200, 98), (238, 160, 72), (196, 66, 58), (250, 232, 232)]
CHANGE = [(40, 80, 170), (130, 170, 220), (240, 240, 240), (230, 160, 120), (170, 40, 40)]


def shade(v, step):
    """Light from the north-west, above."""
    gz, gx = np.gradient(np.nan_to_num(v, nan=np.nanmin(v)), step)
    n = np.sqrt(gx * gx + gz * gz + 1)
    return np.clip((gx * 0.5 + gz * 0.5 + 0.75) / n, 0.15, 1.25)


class Canvas:
    def __init__(self, w, h, colour=(255, 255, 255)):
        self.a = np.full((h, w, 3), colour, float)

    def line(self, pts, colour, wide=1, closed=False):
        p = np.asarray(pts, float)
        if closed:
            p = np.vstack([p, p[:1]])
        for a, b in zip(p[:-1], p[1:]):
            n = int(max(abs(b - a).max(), 1) * 1.5) + 1
            t = np.linspace(0, 1, n)[:, None]
            q = a + (b - a) * t
            for i in range(wide):
                for j in range(wide):
                    c, r = np.round(q[:, 0] + i - wide // 2).astype(int), np.round(q[:, 1] + j - wide // 2).astype(int)
                    ok = (c >= 0) & (r >= 0) & (c < self.a.shape[1]) & (r < self.a.shape[0])
                    self.a[r[ok], c[ok]] = colour

    def dots(self, x, y, colour, size=1):
        for i in range(size):
            for j in range(size):
                c, r = np.round(np.asarray(x) + i).astype(int), np.round(np.asarray(y) + j).astype(int)
                ok = (c >= 0) & (r >= 0) & (c < self.a.shape[1]) & (r < self.a.shape[0])
                self.a[r[ok], c[ok]] = np.asarray(colour)[ok] if np.ndim(colour) == 2 else colour

    def text(self, x, y, words, colour=(0, 0, 0), size=2, back=None):
        x, y = int(x), int(y)
        words = str(words).upper()
        if back is not None:
            self.a[max(0, y - 2) : max(0, y + 7 * size + 2), max(0, x - 2) : max(0, x + 6 * size * len(words))] = back
        for ch in words:
            for r, bits in enumerate(_FONT.get(ch, [0] * 7)):
                for c in range(5):
                    if bits >> (4 - c) & 1:
                        self.a[max(0, y + r * size) : max(0, y + (r + 1) * size), max(0, x + c * size) : max(0, x + (c + 1) * size)] = colour
            x += 6 * size


def scene_map(raster, box, scale, colours):
    """Canvas showing a box of a raster (colours per cell) with a scene to pixel function."""
    x0, z0, x1, z1 = box
    w, h = int((x1 - x0) * scale), int((z1 - z0) * scale)
    px, pz = np.meshgrid(x0 + (np.arange(w) + 0.5) / scale, z0 + (np.arange(h) + 0.5) / scale)
    r, c, ok = raster.index(px, pz)
    canvas = Canvas(w, h)
    canvas.a = np.where(ok[..., None], colours[np.clip(r, 0, raster.shape[0] - 1), np.clip(c, 0, raster.shape[1] - 1)], 255.0)
    to = lambda pts: (np.asarray(pts, float) - [x0, z0]) * scale
    return canvas, to
