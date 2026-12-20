"""Run from the repo root with NumPy, Pillow (WebP), and SciPy.

Retain every summit column for a sharp skyline, sample every other
row, and sample every second vertex of the lower ridges. Keep signed
centimetres and unsigned metres exact via a 2D predictor and gzip.
Store each shading channel in its own grayscale quadrant so the normal
and shadow data don't share the chroma subsampling used for photographs.
"""
import gzip
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import maximum_filter

root = Path("forest")
out = root / "optimized"
out.mkdir(exist_ok=True)


def bake(name, source, mesh, relief, output):
    heights = np.fromfile(root / source, "<i2", count=mesh[0]*mesh[1]).reshape(mesh)
    field = np.fromfile(root / source, "u1", offset=heights.nbytes).reshape(*relief, 4)
    sampled = heights[::2, ::1 if name == "trisul" else 2].astype("<i2")
    delta = np.diff(sampled, axis=1, prepend=np.int16(0))
    delta = np.diff(delta, axis=0, prepend=np.int16(0))
    # The high byte of most differences is 0 or -1. Compress both
    # byte planes separately in the same stream for better locality.
    planes = delta.view("u1").reshape(-1, 2).T.tobytes()
    packed = gzip.compress(planes, compresslevel=9, mtime=0)
    (out / (name + ".heights.gz")).write_bytes(packed)

    h, w = output
    atlas = Image.new("L", (w*2, h*2))
    if name == "trisul":
        # Triangles entirely below 3500 m are discarded by highRange.
        # Leave a generous border around the visible faces for mipmapping.
        buried = maximum_filter(heights, size=49)[:, ::2] < 3500
    for i in range(4):
        layer = Image.fromarray(field[:, :, i]).resize((w, h), Image.Resampling.LANCZOS)
        if name == "trisul":
            layer.paste((128, 128, 128, 255)[i], mask=Image.fromarray(buried), box=(0, 0, w, h))
        atlas.paste(layer, (w*(i % 2), h*(i // 2)))
    path = out / (name + ".webp")
    atlas.save(path, quality=85, method=5)
    print(name, len(packed), "height bytes,", path.stat().st_size, "shading bytes")


bake("manali", "manali.relief", (511, 511), (1531, 1531), (511, 511))
bake("trisul", "trisul.bin", (769, 2561), (1537, 2561), (769, 1281))
