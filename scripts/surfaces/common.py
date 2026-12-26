"""Shared helpers for the texture generators. Everything here is drawn from random numbers and measured sizes.
No photograph is read by any generator. Run `python3 scripts/surfaces/build.py` to make every texture."""
import os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/surfaces/tex")


def noise(shape, rng, size, beta=1.0, stretch=(1.0, 1.0)):
    """Tiling noise, mean 0 and deviation 1. `size` is the largest feature in pixels, higher `beta` is smoother.
    `stretch` (y, x) above 1 draws the features out along that axis."""
    fy = np.fft.fftfreq(shape[0])[:, None] * stretch[0]
    fx = np.fft.rfftfreq(shape[1])[None] * stretch[1]
    f = np.sqrt(fx * fx + fy * fy)
    low = 1.0 / size
    gain = np.where(f < low * 0.5, 0, 1.0 / np.maximum(f, low) ** (beta + 1))
    spectrum = np.fft.rfft2(rng.standard_normal(shape).astype(np.float32)) * gain
    field = np.fft.irfft2(spectrum, s=shape).astype(np.float32)
    field -= field.mean()
    return field / (field.std() + 1e-9)


def blur(field, sigma):
    """Tiling gaussian blur. `sigma` in pixels, or (y, x)."""
    sy, sx = sigma if isinstance(sigma, tuple) else (sigma, sigma)
    fy = np.fft.fftfreq(field.shape[0])[:, None]
    fx = np.fft.rfftfreq(field.shape[1])[None]
    gain = np.exp(-2 * np.pi**2 * ((fx * sx) ** 2 + (fy * sy) ** 2))
    return np.fft.irfft2(np.fft.rfft2(field) * gain, s=field.shape).astype(np.float32)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def slopes(height, metres_per_pixel):
    """Rise per metre toward +u (right) and +v (up the picture). `height` in metres, rows run downward."""
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / (2 * metres_per_pixel)
    dy = (np.roll(height, 1, 0) - np.roll(height, -1, 0)) / (2 * metres_per_pixel)
    return dx, dy


def cavity(height, sigmas, gain):
    """Shade in cracks: how far a point lies below its surroundings, in several sizes."""
    dark = sum(np.maximum(blur(height, s) - height, 0) for s in sigmas) / len(sigmas)
    return np.exp(-dark * gain)


def relief(height, metres_per_pixel, depth):
    """Normal x and y in red and green, height in blue. `depth` metres is the full height range from 0."""
    dx, dy = slopes(height, metres_per_pixel)
    length = np.sqrt(dx * dx + dy * dy + 1)
    h = height / depth
    return np.stack([0.5 - 0.5 * dx / length, 0.5 - 0.5 * dy / length, np.clip(h, 0, 1)], -1)


def save(name, picture, quality=86):
    os.makedirs(OUT, exist_ok=True)
    data = (np.clip(picture, 0, 1) * 255 + 0.5).astype(np.uint8)
    path = os.path.join(OUT, name)
    image = Image.fromarray(data)
    if name.endswith(".jpg"):
        # Full colour resolution. These channels hold numbers, not a picture.
        image.save(path, quality=quality, subsampling=0, optimize=True)
    else:
        image.save(path, optimize=True)
    print(f"{name} {image.size[0]}x{image.size[1]} {os.path.getsize(path) / 1024:.0f} KB")


def srgb(linear):
    linear = np.clip(linear, 0, 1)
    return np.where(linear < 0.0031308, linear * 12.92, 1.055 * linear ** (1 / 2.4) - 0.055)
