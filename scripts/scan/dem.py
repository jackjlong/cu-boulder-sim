"""Read the USGS 1 m ground model export (float TIFF, one strip or tiles)."""
import struct

import numpy as np

from common import DATUM, WORK, scene_to_utm


def read_tiff(path):
    b = path.read_bytes()
    assert b[:4] == b"II*\0"
    at = struct.unpack_from("<I", b, 4)[0]
    tags = {}
    size = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 12: 8, 16: 8}
    code = {1: "B", 2: "c", 3: "H", 4: "I", 12: "d", 16: "Q"}
    for i in range(struct.unpack_from("<H", b, at)[0]):
        tag, kind, n, off = struct.unpack_from("<HHII", b, at + 2 + 12 * i)
        if kind not in code:
            continue
        where = at + 10 + 12 * i if size[kind] * n <= 4 else off
        tags[tag] = struct.unpack_from(f"<{n}{code[kind]}", b, where)
    w, h = tags[256][0], tags[257][0]
    assert tags[259][0] == 1 and tags[258][0] == 32
    out = np.zeros((h, w), np.float32)
    if 322 in tags:
        tw, th = tags[322][0], tags[323][0]
        across = -(-w // tw)
        for i, off in enumerate(tags[324]):
            t = np.frombuffer(b, "<f4", tw * th, off).reshape(th, tw)
            r, c = i // across * th, i % across * tw
            part = out[r : r + th, c : c + tw]
            part[:] = t[: part.shape[0], : part.shape[1]]
    else:
        rows = tags[278][0]
        for i, off in enumerate(tags[273]):
            part = out[i * rows : (i + 1) * rows]
            part[:] = np.frombuffer(b, "<f4", part.size, off).reshape(part.shape)
    return out, tags[33550], tags[33922]


def dem_height(x, z):
    """Scene height of the USGS ground model, bilinear between cell centres."""
    a, scale, tie = read_tiff(WORK / "raw/dem_clip.tif")
    e, n = scene_to_utm(x, z)
    u, v = (e - tie[3]) / scale[0] - 0.5, (tie[4] - n) / scale[1] - 0.5
    u, v = np.clip(u, 0, a.shape[1] - 1.001), np.clip(v, 0, a.shape[0] - 1.001)
    i, j = u.astype(int), v.astype(int)
    f, g = u - i, v - j
    y = (a[j, i] * (1 - f) + a[j, i + 1] * f) * (1 - g) + (a[j + 1, i] * (1 - f) + a[j + 1, i + 1] * f) * g
    return np.where(y < -1000, np.nan, y - DATUM)
