"""Rebuild Tide Atlas regional illustrations from the published atlas tiles.
Run from the repository root with numpy, scipy, Pillow and contourpy.
Input terrain: GEBCO Compilation Group, GEBCO 2025 Grid, via GMT,
doi:10.5285/37c52e96-24ea-67ce-e063-7086abc05f29. Modern land mask:
Natural Earth. All illustration choices below are Tide Atlas assumptions.
No pixels, traced outlines or inferred excavation limits from Rose are used.
"""
import json
from pathlib import Path

import contourpy
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, label, distance_transform_edt


def smooth(data, km):
    return gaussian_filter(data.astype(float), (km / 1.85, km / 1.65))


def rings(mask, softness=6, cutoff=0.47, minimum=0.035):
    # Smooth boundaries, sample every second vertex and discard tiny loops.
    # Even-odd filling preserves large islands within an outer contour.
    z = smooth(mask, softness)
    z[[0, -1], :] = z[:, [0, -1]] = 0
    contours = contourpy.contour_generator(x=x, y=y, z=z)
    out = []
    for ring in contours.lines(cutoff):
        u, v = ring.T
        if abs(np.dot(u, np.roll(v, 1))-np.dot(v, np.roll(u, 1))) / 2 < minimum:
            continue
        out.append(np.round(ring[::2], 3).tolist())
    return out


def connected(mask, lon, lat):
    ids, _ = label(mask, np.ones((3, 3)))
    seed = ids[np.abs(y-lat).argmin(), np.abs(x-lon).argmin()]
    assert seed
    return ids == seed


# One-minute tiles. Domain 44–58 E, 23–32 N.
grid = np.vstack([np.asarray(Image.open('maps/%dd.webp' % k))[..., :2]
                  for k in (19, 31)])[1680:2220, 840:1680].astype(int) - 181
z, spill = grid[..., 0], grid[..., 1]
x, y = 44+(np.arange(840)+.5)/60, 32-(np.arange(540)+.5)/60
X, Y = np.meshgrid(x, y)
floor = (z < 0) & (spill < 0)
gulf = connected(floor & ((X < 56.65) | (Y > 26.05)) & (X < 57.12)
                 & ((X < 56.1) | (Y > 25.65)), 51.3, 27.2)
# These five overlapping study areas are visual aids. Compass cuts group
# the low shelf by locality. Depth cutoffs separate the two broad troughs.
deep = smooth(np.where(gulf, z, 0), 8)
plain = (X < 50.65) & (Y+0.6*(X-49) > 28.12) & (Y < 31.48)
north = connected(plain & (z <= 8) & (z > -50), 48.65, 29.7)
west = connected((deep < -44) & (X < 52.45), 51.3, 27.2)
central = connected((deep < -57) & (X > 52.45), 54.1, 26.25)
bahrain = gulf & (z > -40) & (X < 51.45) & (Y+0.6*(X-49) < 28.12)
banks = gulf & (z > -45) & (X >= 51.45) & (Y < 25.7) & (X < 55.6)
regions = dict(plain=rings(north, 10), bahrain=rings(bahrain, 7),
               western=rings(west), central=rings(central), banks=rings(banks, 6))

# Make one spatial comparison for each broad time panel. A marker year
# defines each reference, while the interactive shoreline can continue moving.
series = np.array([p[:2] for p in json.loads(Path('record.json').read_text())])
data = json.loads(Path('gulf-river.json').read_text())
river = np.zeros_like(gulf)
for j, i, _ in data['shelf']:
    river[i+60, j+180] = True
distance = distance_transform_edt(~river, sampling=(1.85, 1.65))
bands = []
for age in [50000, 18000, 11000, 7500]:
    level = np.interp(age, *series.T)
    land = gulf & (level < spill)
    if age == 18000:
        # Broad low-valley search belt. Do not paint probable lake beds
        # as confirmed areas of human occupation.
        band = land & (distance <= 36)
    elif age == 7500:
        # The shallow southern and western coast, not a settlement census.
        band = land & (z <= 0) & (z > level) & (z-level <= 9)
    else:
        band = land & (((z >= level) & (z-level <= 12)) |
                       ((distance < 18) & (z > level)))
    bands.append(dict(age=age, level=round(level, 1), rings=rings(band, 5, .40, .018)))
for name, shape in list(regions.items())+[(b['age'], b['rings']) for b in bands]:
    assert shape, name
    print(name, len(shape), sum(map(len, shape)), 'vertices')
Path('gulf-zones.json').write_text(json.dumps(
    dict(regions=regions, bands=bands), separators=(',', ':'))+'\n')
