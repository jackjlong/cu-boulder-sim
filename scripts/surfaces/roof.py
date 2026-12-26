"""Clay barrel tile, seen square on. Measured on the 2013 west entry: covers 23 cm apart, 36 cm showing per course.

roof-n.jpg: normal x and y, and height. 8 covers by 5 courses. The shader gives every tile its own colour."""
import numpy as np
from common import noise, relief, save, smooth, blur

COVER, COURSE = 0.23, 0.36
COLS, ROWS = 8, 5
W, H = 1024, 1000


def build(seed=3):
    rng = np.random.default_rng(seed)
    u = (np.arange(W) + 0.5) / W * COLS
    v = (1 - (np.arange(H) + 0.5) / H) * ROWS
    lumps = noise((H, W), rng, 60, 1.1)
    fine = noise((H, W), rng, 10, 0.4)
    height = np.zeros((H, W), np.float32)
    for r in range(ROWS):
        for c in range(COLS):
            # Hand-laid tiles sit a little askew. Neighbours are drawn too, so covers can overlap their pans.
            shift, turn, lift = rng.normal(0, 0.02), rng.normal(0, 0.018), rng.uniform(0, 0.005)
            nose = rng.normal(0, 0.03)
            for wrap_c in (-COLS, 0, COLS):
                for wrap_r in (-ROWS, 0, ROWS):
                    du = u[None] - (c + 0.5 + wrap_c + shift)
                    dv = v[:, None] - (r + wrap_r + nose)
                    du = du - turn * (dv - 0.5)
                    if np.abs(du).min() > 1 or np.abs(dv).min() > 1.2:
                        continue
                    # A cover is a tapered half pipe. Its lower end rides over the tile below.
                    wide = 0.345 - 0.03 * dv
                    pipe = np.sqrt(np.clip(1 - (du / wide) ** 2, 0, 1))
                    on = (np.abs(du) < wide) & (dv > 0) & (dv < 1.12)
                    top = 0.012 + lift + 0.058 * pipe + 0.017 * (1 - dv)
                    height = np.where(on, np.maximum(height, top), height)
                    # The pan between covers curves the other way.
                    du2 = du - 0.5
                    pan = 0.002 + 0.03 * np.clip(du2 / 0.3, -1, 1) ** 2 + 0.012 * (1 - dv)
                    under = (np.abs(du2) < 0.3) & (dv > 0) & (dv < 1.0)
                    height = np.where(under, np.maximum(height, pan), height)
    height = height + 0.0007 * lumps + 0.00025 * fine
    height = blur(np.maximum(height, 0), 0.8)
    save("roof-n.jpg", relief(height, COLS * COVER / W, 0.1), 88)
    return height


if __name__ == "__main__":
    build()
