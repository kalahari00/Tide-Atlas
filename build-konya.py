#!/usr/bin/env python3
"""Build the three Tide Atlas lake tests for the Konya Basin in Türkiye.

Requires NumPy, SciPy, contourpy and GDAL with JP2OpenJPEG and GEOS.
Run python build-konya.py DIRECTORY_WITH_GMT_TILE
Supply N30E030.earth_gebco_15s_p.jp2 from GMT earth_gebco_15s_p.
GEBCO Compilation Group (2025), GEBCO 2025 Grid, via GMT,
https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29

These illustrative scenarios test the sensitivity of connected area to local
water height above modern sea level. Melnick et al. (2017), §§5.1–5.2 and Fig. 3,
https://doi.org/10.1093/gji/ggx074, measured 24 maximum highstand shoreline
markers from 1,005.2 to 1,015.8 m averaging 1,009.6 m. Fault displacement
helped create this spread. Tide Atlas rounds these values to choose three
terrain tests. They are not three successive shorelines or dated estimates.
No correction for sediment, tectonics, leakage or hydrologic supply is made.
"""
import json
import sys
from pathlib import Path

import contourpy
import numpy as np
from osgeo import gdal, ogr
from scipy.ndimage import label

WEST, NORTH, PPD = 31, 39, 240
SEED_LON, SEED_LAT = 32.86, 37.84
RADIUS = 6371.0088


def contours(mask):
    # Generalize the displayed rings only. Use even-odd fill for islands.
    rings = []
    for ring in contourpy.contour_generator(z=mask.astype(float)).lines(0.5):
        assert np.allclose(ring[0], ring[-1])
        x, y = (ring - ring[0]).T
        if abs(x[:-1] @ y[1:] - y[:-1] @ x[1:]) < 8:
            continue  # omit islands smaller than four cells
        path = ogr.Geometry(ogr.wkbLineString)
        for a, b in ring:
            path.AddPoint_2D(float(a), float(b))
        xy = np.asarray(path.SimplifyPreserveTopology(0.66).GetPoints())
        xy[:, 0] = WEST + (xy[:, 0] + 0.5) / PPD
        xy[:, 1] = NORTH - (xy[:, 1] + 0.5) / PPD
        rings.append(xy.round(5).tolist())
    assert rings
    return rings


def build(directory):
    ds = gdal.Open(str(directory / 'N30E030.earth_gebco_15s_p.jp2'))
    assert ds.RasterXSize == ds.RasterYSize == 2400
    assert np.allclose(ds.GetGeoTransform(), [30, 1/PPD, 0, 40, 0, -1/PPD])
    z = ds.ReadAsArray(PPD, PPD, 4 * PPD, 5 * PPD // 2)
    seed = int((NORTH-SEED_LAT)*PPD), int((SEED_LON-WEST)*PPD)
    dlat = np.radians(1 / PPD)
    phi = np.radians(NORTH) - np.arange(z.shape[0]+1) * dlat
    area = RADIUS**2 * dlat * (np.sin(phi[:-1])-np.sin(phi[1:]))
    levels = []
    previous = np.zeros(z.shape, bool)
    for height in (1005, 1010, 1015):
        labels, _ = label(z <= height, np.ones((3,3)))
        assert labels[seed]
        mask = labels == labels[seed]
        assert not (mask[[0,-1],:].any() or mask[:,[0,-1]].any())
        assert mask[previous].all()
        previous = mask
        km2 = round(float(area @ mask.sum(axis=1)))
        levels.append(dict(height=height, km2=km2, rings=contours(mask)))
    return {'konya': dict(name='Lake Konya', lon=SEED_LON, lat=SEED_LAT,
                          doi='10.1093/gji/ggx074', levels=levels)}


if __name__ == '__main__':
    gdal.UseExceptions()
    ogr.UseExceptions()
    out = build(Path(sys.argv[1]))
    Path('konya.json').write_text(json.dumps(out, separators=(',', ':'))+'\n')
