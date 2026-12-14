#!/usr/bin/env python3
"""Rebuild Tide Atlas comparisons of inland lake levels in North Africa.

Run: python build-sahara-lakes.py DIRECTORY_WITH_GMT_TILES
Requires Python 3, NumPy, SciPy, contourpy and GDAL with OpenJPEG and GEOS.
Supply N00E000, N00E030, N30E000 and N30E030 with suffix
.earth_gebco_01m_p.jp2 from GMT's earth/earth_gebco/earth_gebco_01m_p/.
Source: GEBCO Compilation Group (2025) GEBCO 2025 Grid, via GMT,
https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29

Sensitivity tests on modern, one-minute terrain. Heights in metres above
present sea level are local water surfaces, independent of the global ocean.
Each mask is the eight-neighbour connected set at or below a test elevation,
starting in the named basin. We reject masks cut by the calculation window.
Areas use unsmoothed grid cells on a sphere. Display rings are generalized,
including omission of small islands. Use even-odd fill for nested rings.
This is not a reconstruction of annual water levels, rainfall or discharge.
No published shoreline or map image has been digitized.
"""
import json
import math
import sys
from pathlib import Path

import contourpy
import numpy as np
from osgeo import gdal, ogr
from scipy.ndimage import label

# id: name, seed lon/lat, calculation window W/E/S/N, water levels, source.
# The chosen seeds, windows and all display thresholds are atlas decisions.
BASINS = {
    # 285 m tests an isolated southern lake. The Ngelewa ridge is reported
    # at ~290–295 m. For high water use the 325 m Mayo Kebbi outlet, not
    # the 329 m beach ridge, which connects this DEM to the Benue valley.
    'chad': ('Lake Mega-Chad', 14.30, 13.20, (8, 24, 7, 22), (285, 290, 325),
             '10.1073/pnas.1417655112'),
    # Hoelzmann et al. (2001) infer 540–550 m for a connected freshwater
    # lake with episodic peaks up to 555 m. Grid areas exceed their survey.
    'nubia': ('West Nubian palaeolake', 25.40, 18.54, (24, 28, 17, 20),
              (540, 550, 555), '10.1016/S0031-0182(01)00211-5'),
    # Marks et al. discuss a high near 20 m, a 12 m rise and drawdown
    # to around -20 m. Published reconstructions differ on the maximum.
    'faiyum': ('Faiyum', 30.60, 29.45, (29, 32, 28, 31), (-20, 12, 20),
               '10.1111/bor.12251'),
    # These are illustrative tests, not heights published by Drake et al.
    # 291 m approximates the scale of their 210 km² Holocene playa.
    # A playa records deposits. Its area need not equal a lake's footprint.
    'shati': ('Wadi ash Shati', 13.90, 27.40, (12, 16, 26, 29), (287, 290, 291),
              '10.1016/j.quascirev.2018.09.042')
}
R = 6371.0088
STEP = math.pi / 10800


def read_grid(directory, bounds):
    w, e, s, n = bounds
    arr = np.empty(((n-s)*60, (e-w)*60), dtype=np.int16)
    for south in range(s//30*30, n, 30):
        for west in range(w//30*30, e, 30):
            file = directory / f'N{south:02d}E{west:03d}.earth_gebco_01m_p.jp2'
            tile = gdal.Open(str(file))
            assert tile.RasterXSize == tile.RasterYSize == 1800
            left, right = max(w, west), min(e, west+30)
            bottom, top = max(s, south), min(n, south+30)
            arr[(n-top)*60:(n-bottom)*60, (left-w)*60:(right-w)*60] = \
                tile.ReadAsArray((left-west)*60, (south+30-top)*60,
                                 (right-left)*60, (top-bottom)*60)
    return arr


def contours(mask, w, n, large):
    # Contour at half a pixel value. Coordinates refer to cell centres.
    # Use lighter generalization on smaller basins.
    generator = contourpy.contour_generator(z=mask.astype(float))
    rings = []
    for ring in generator.lines(0.5):
        assert np.allclose(ring[0], ring[-1])
        xx, yy = ring.T
        size = abs(np.dot(xx[1:], yy[:-1]) - np.dot(yy[1:], xx[:-1])) / 2
        if size < (6 if large else 0.4):
            continue
        path = ogr.Geometry(ogr.wkbLineString)
        for x, y in ring:
            path.AddPoint_2D(float(x), float(y))
        xy = np.array(path.SimplifyPreserveTopology(0.65 if large else 0.0).GetPoints())
        xy[:, 0] = w + (xy[:, 0] + 0.5) / 60
        xy[:, 1] = n - (xy[:, 1] + 0.5) / 60
        rings.append(np.round(xy, 4 if large else 6).tolist())
    assert rings
    return rings


def build(directory):
    result = {}
    for key, (name, lon, lat, bounds, heights, doi) in BASINS.items():
        grid = read_grid(directory, bounds)
        w, _, _, n = bounds
        seed = int((n-lat)*60), int((lon-w)*60)
        phi = np.radians(n) - np.arange(grid.shape[0]+1) * STEP
        areas = R**2 * STEP * (np.sin(phi[:-1])-np.sin(phi[1:]))
        previous = np.zeros(grid.shape, bool)
        levels = []
        for h in heights:
            labels, _ = label(grid <= h, structure=np.ones((3, 3)))
            assert labels[seed]
            mask = labels == labels[seed]
            assert not mask[[0,-1]].any() and not mask[:,[0,-1]].any()
            assert mask[previous].all()
            previous = mask
            km2 = round(float(mask.sum(axis=1) @ areas))
            rings = contours(mask, w, n, key == 'chad')
            levels.append(dict(height=h, km2=km2, rings=rings))
            print(key, h, km2, len(rings), sum(map(len, rings)))
        result[key] = dict(name=name, lon=lon, lat=lat, doi=doi, levels=levels)
    return result


if __name__ == '__main__':
    gdal.UseExceptions()
    ogr.UseExceptions()
    data = build(Path(sys.argv[1]))
    Path('sahara-lakes.json').write_text(json.dumps(data, separators=(',', ':'),
                                                    ensure_ascii=False) + '\n')
