#!/usr/bin/env python3
"""Rebuild the Rajasthan salt-basin tests for Tide Atlas.

Run: python3 build-indus-lakes.py DIRECTORY_WITH_GMT_TILE
Outputs indus-lakes.json in the working directory.
Requires NumPy, SciPy, contourpy and GDAL with JP2OpenJPEG.
Use N20E070.earth_gebco_15s_p.jp2 from GMT earth/earth_gebco/earth_gebco_15s_p/.
GEBCO Compilation Group (2025), GEBCO 2025 Grid, via GMT.
https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29

All six elevations are illustrative thresholds chosen by Tide Atlas.
DOIs in the output identify research on sediment history only. These tests
have no age assignment. The basins lie on the margin of the Thar Desert,
independent of ocean height and the main stem of the Indus. Local runoff,
water supply, evaporation, salt workings and small dams are not modelled.
At ~0.4 km per cell, the modern surface and integer elevations cannot
resolve precise shorelines or one-metre changes in actual lake levels.
"""
import argparse
import json
from pathlib import Path

import contourpy
import numpy as np
from osgeo import gdal
from scipy.ndimage import label

PPD = 240
EARTH_KM = 6371.0088
FILE = 'N20E070.earth_gebco_15s_p.jp2'
# name, working point in the pan, levels (m above sea level), sediment paper
BASINS = {
    'sambhar': ('Sambhar', 75.031, 26.977, (361, 362, 363),
                '10.1016/j.palaeo.2005.09.012'),
    'didwana': ('Didwana', 74.576, 27.376, (330, 331, 333),
                '10.1016/0031-0182(84)90006-3')
}


def contours(mask, x, y):
    """Connect diagonal wet cells and retain holes for even-odd filling."""
    renderer = contourpy.contour_generator(
        x=x, y=y, z=mask.astype(float), name='serial')
    # 0.49 breaks ambiguous diagonal contacts in favour of wet cells.
    # Only the drawing is interpolated. Areas use the original grid.
    rings = []
    for path in renderer.lines(0.49):
        assert np.allclose(path[0], path[-1])
        rings.append(path.round(6).tolist())
    assert rings
    return rings


def build(directory):
    tile = gdal.Open(str(directory / FILE))
    assert tile.RasterXSize == tile.RasterYSize == 10 * PPD
    assert np.allclose(tile.GetGeoTransform(),
                       (70, 1/PPD, 0, 30, 0, -1/PPD))
    # Both basins fit inside this 2° window. Use pixel centres.
    w, n, count = 74, 28, 2 * PPD
    z = tile.ReadAsArray((w-70)*PPD, (30-n)*PPD, count, count)
    x = w + (np.arange(count)+0.5)/PPD
    y = n - (np.arange(count)+0.5)/PPD
    phi = np.radians(n - np.arange(count+1)/PPD)
    area = EARTH_KM**2 * np.radians(1/PPD) * (np.sin(phi[:-1])-np.sin(phi[1:]))
    result = {}
    for key, (name, lon, lat, heights, doi) in BASINS.items():
        seed = np.abs(y-lat).argmin(), np.abs(x-lon).argmin()
        levels = []
        previous = np.zeros(z.shape, dtype=bool)
        for h in heights:
            # Statistics include cells at exactly the threshold.
            groups, _ = label(z <= h, np.ones((3, 3), dtype=bool))
            assert groups[seed] != 0
            mask = groups == groups[seed]
            assert not mask[[0, -1], :].any() and not mask[:, [0, -1]].any()
            assert mask[previous].all() and mask.sum() > previous.sum()
            km2 = round(float(area @ mask.sum(axis=1)))
            levels.append(dict(height=h, km2=km2, rings=contours(mask, x, y)))
            print(name, h, 'm', mask.sum(), 'cells', km2, 'km²')
            previous = mask
        result[key] = dict(name=name, lon=lon, lat=lat, doi=doi, levels=levels)
    return result


if __name__ == '__main__':
    gdal.UseExceptions()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    data = build(parser.parse_args().directory)
    Path('indus-lakes.json').write_text(
        json.dumps(data, separators=(',', ':'), ensure_ascii=False)+'\n',
        encoding='utf-8')
