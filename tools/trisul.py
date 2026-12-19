"""Build a curved 3D terrain grid for the distant range. Requires numpy, scipy, Pillow.
Run python tools/trisul.py <cache> to download the z12 Terrarium source tiles.
"""
from pathlib import Path
import sys
from urllib.request import urlretrieve

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, map_coordinates

cache = Path(sys.argv[1])
cache.mkdir(parents=True, exist_ok=True)


def tile(x, y):
    path = cache / f'{x}-{y}.png'
    if not path.exists():
        urlretrieve(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png', path)
    rgb = np.asarray(Image.open(path), dtype='f')
    return rgb[:, :, 0] * 256 + rgb[:, :, 1] + rgb[:, :, 2] / 256 - 32768


dem = np.block([[tile(x, y) for x in range(2952, 2960)] for y in range(1683, 1688)])
# The survey rounds off knife edges. Sharpen convex divides at two scales,
# then carve branching chutes by routing runoff over the metre grid.
rng = np.random.default_rng(107)
z, u = np.indices(dem.shape, dtype='f')


def fracture(period):
    shape = tuple(int(k / period) + 5 for k in dem.shape)
    samples = rng.standard_normal(shape, dtype='f')
    return map_coordinates(samples, (z / period + 2, u / period + 2))


ridge = dem - blur(dem, 8)
h = dem + .38*ridge + .32*(dem - blur(dem, 2.8))
h += 17*fracture(7) + 8*fracture(2.8) + 4*fracture(1.4)
paths = np.arange(h.size, dtype='i').reshape(h.shape)
dest = paths.copy()
drop = np.zeros_like(h)
for i, j in [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)]:
    descent = (h - np.roll(h, (i, j), axis=(0, 1))) / np.hypot(i, j)
    downhill = descent > drop
    dest[downhill] = paths[downhill] - (i*h.shape[1] + j)
    np.maximum(drop, descent, out=drop)
dest[[0, -1], :] = paths[[0, -1], :]
dest[:, [0, -1]] = paths[:, [0, -1]]
flow = np.ones(h.size)
for _ in range(34):
    flow = 1 + .94*np.bincount(dest.ravel(), flow, minlength=h.size)
gully = np.log1p(flow.reshape(h.shape)).astype('f') - 1.63
h -= 9*gully + 19*blur(gully, 1.6)
south, east = np.gradient(h, 33)
length = np.sqrt(1 + south**2 + east**2)
heading = np.arctan2(944 - 460, 1270 - 711)
nx = -(east*np.cos(heading) + south*np.sin(heading))/length
nz = (east*np.sin(heading) - south*np.cos(heading))/length
shelter = .5 + .004 * (blur(h, 3) - h) - .001 * ridge + .06*gully
# West-northwest light. Trace across the original metre grid, not the
# foreshortened in-game distances, to preserve the deep shadows of the cols.
horizon = np.zeros_like(h)
for step in np.unique(np.rint(np.geomspace(2, 260, 86)).astype(int)):
    i, j = round(.829 * step), round(.56 * step)
    gradient = (h[:-i, :-j] - h[i:, j:]) / (33 * step)
    np.maximum(horizon[i:, j:], gradient, out=horizon[i:, j:])
exposure = blur(np.clip((.86 - horizon) * 8, 0, 1), .34)

# Polar sampling concentrates detail on the visible sides of the mountains.
# Expand the field like a long lens while keeping separate depth for each row.
rows, cols = 1537, 2561
range_px = np.linspace(285, 1585, rows, dtype='f')[:, None]
azimuth = np.linspace(-1.84, 1.84, cols, dtype='f') / 3 + heading
x = 460 + range_px * np.sin(azimuth)
y = 1270 - range_px * np.cos(azimuth)


def sample(field):
    return map_coordinates(field, (y, x), mode='nearest')


# Roll the outer and near boundaries down behind the forested foothills.
edge = np.minimum.reduce([x, 2047 - x, y, 1279 - y])
edge = np.minimum(edge, np.minimum(range_px - 285, 1585 - range_px))
falloff = np.clip(edge / 85, 0, 1)
falloff = falloff**2 * (3 - 2*falloff)
heights = 3000 + (sample(h) - 3000) * falloff
with open('forest/trisul.bin', 'wb') as file:
    np.rint(heights[::2, :]).astype('<u2').tofile(file)
    slopes = np.stack([.5 + .5*sample(nx), .5 + .5*sample(nz), sample(shelter), sample(exposure)], axis=-1)
    np.rint(np.clip(slopes, 0, 1) * 255).astype('u1').tofile(file)
print('Summit elevations sampled', heights.max(), 'm')
