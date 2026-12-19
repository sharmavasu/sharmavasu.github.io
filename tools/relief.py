"""Bake the trail's mountain mesh and fine relief. Run from the repo root with numpy and scipy."""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter as blur, map_coordinates

root = Path('forest')
dem = np.fromfile(root / 'manali.dem', '<u2').reshape(768, 768).astype('f')
rng = np.random.default_rng(921)
# Three detail samples per source interval, centred on Manali.
size = 1531
spacing = 2 / 3
z, x = np.indices((size, size), dtype='f')


def noise(period):
    width = int(size / period) + 5
    samples = rng.standard_normal((width, width), dtype='f')
    return map_coordinates(samples, (z / period + 2, x / period + 2))


def fracture():
    return 2.6 * noise(27) + .94 * noise(10) + .34 * noise(4)


h = map_coordinates(dem, (18 + (z + fracture()) / 3, 33 + (x + fracture()) / 3))
h = (h - 2140) / 18.65
# Sharpen divides removed by the survey's filtering. Preserve long ridgelines.
h += .42 * (h - blur(h, 10)) + .26 * (h - blur(h, 3))
h += 1.58 * noise(12) + .63 * noise(5) + .27 * noise(2.5)

# Route runoff to the steepest downslope neighbour. Prefer snow in the
# channels where the surface is sheltered and erode their centre lines.
indices = np.arange(size * size, dtype='i').reshape(h.shape)
dest = indices.copy()
best = np.zeros_like(h)
for i, j in [(0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)]:
    fall = (h - np.roll(h, (i, j), (0, 1))) / (i*i + j*j)**.5
    mask = fall > best
    dest[mask] = indices[mask] - (i * size + j)
    np.maximum(fall, best, out=best)
dest[[0, -1], :] = indices[[0, -1], :]
dest[:, [0, -1]] = indices[:, [0, -1]]
flow = np.ones(h.size)
for _ in range(28):
    flow = 1 + .96 * np.bincount(dest.ravel(), flow, minlength=h.size)
channels = np.log1p(flow.reshape(h.shape)).astype('f')
h -= 1.4 * (blur(channels, 1.2) - 1.6) + .3 * (channels - 1.6)
h += .12 * noise(1.5)
dz, dx = np.gradient(h, spacing)
scale = 1 / np.sqrt(1 + dx*dx + dz*dz)
shelter = .47 + .1 * (channels - 1.6) + .17 * (blur(h, 3) - h) + .044 * (blur(h, 15) - h)

# Scan toward the same sun as valley.js in the terrain's local coordinates.
rotation = -1.29
sx = -.165 * np.cos(rotation) + 1.12 * np.sin(rotation)
sz = -.165 * np.sin(rotation) - 1.12 * np.cos(rotation)
horizon = np.full_like(h, -1)
for distance in np.geomspace(2, 180, 64):
    i, j = round(-distance * sz), round(-distance * sx)
    slope = (np.roll(h, (i, j), (0, 1)) - h) / (spacing * distance)
    np.maximum(horizon[i:, j:], slope[i:, j:], out=horizon[i:, j:])
sun = np.clip((.95 - horizon) / .18, 0, 1)
data = np.stack((.5 - dx*scale*.5, .5 - dz*scale*.5, shelter, sun), axis=-1)
with (root / 'manali.relief').open('wb') as file:
    np.rint(h[::3, ::3] * 100).astype('<i2').tofile(file)
    np.rint(np.clip(data, 0, 1) * 255).astype('u1').tofile(file)
print(h.min(), h.max(), data.shape)
