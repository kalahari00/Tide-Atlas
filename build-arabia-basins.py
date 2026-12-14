#!/usr/bin/env python3
"""Rebuild the Tide Atlas Arabian basin layer from two original GMT tiles.

Usage: python3 build-arabia-basins.py MINUTE_FOLDER FIFTEEN_SECOND_FOLDER
The output is arabia-basins.json in the current directory.
Dependencies: NumPy, SciPy, contourpy and GDAL with the JP2OpenJPEG driver.

GEBCO Compilation Group (2025), GEBCO 2025 Grid, via GMT earth_gebco.
https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29
The grids represent today's topography. No figure was traced. Latitude and
longitude below identify working cells in the model, not research stations.

Only the Athelah levels represent possible water surfaces. Zaki et al.
(2025), https://doi.org/10.1038/s43247-025-02224-1, give three candidate
levels. These are separate tests on a different DEM and have no assigned
dates. The model measures storage below each level without reconstructing
a dam, erosion, windblown sand, a water supply or an outlet discharge.

The remaining contours are descriptive selections of low terrain. Their
thresholds and limits are atlas choices, not measured geological boundaries
or lake levels. The large Samim lowland includes other salt flats and dunes.
"""
import argparse
import json
from pathlib import Path

import contourpy
import numpy as np
from osgeo import gdal
from scipy.ndimage import gaussian_filter, label

RADIUS_KM = 6371.0088
NEIGHBOURS = np.ones((3, 3), dtype=bool)


def tile(path, west, ppd, width):
    """Return signed grid heights and pixel-centre axes in degrees."""
    ds = gdal.Open(str(path))
    assert ds.RasterXSize == ds.RasterYSize == width
    assert np.allclose(ds.GetGeoTransform(), [west, 1/ppd, 0, 30, 0, -1/ppd])
    z = ds.GetRasterBand(1).ReadAsArray()
    centres = (np.arange(width) + 0.5) / ppd
    return z, west + centres, 30 - centres


def rings(mask, x, y):
    """Smooth only the drawing. Interior rings require even-odd filling."""
    dx = x[1] - x[0]
    ii, jj = np.nonzero(mask)
    a, b = ii.min(), ii.max()+1
    c, d = jj.min(), jj.max()+1
    # Padding keeps the edge of a clipped valley closed.
    pixels = np.pad(mask[a:b, c:d].astype(float), 3)
    smooth = gaussian_filter(pixels, 0.55)
    edges = contourpy.contour_generator(
        x=x[c] + dx * (np.arange(smooth.shape[1])-3),
        y=y[a] - dx * (np.arange(smooth.shape[0])-3),
        z=smooth, name='serial').lines(0.48)
    polygons = []
    for ring in edges:
        # Do not label tiny raster specks or publish unnecessary vertices.
        u, v = ((ring - ring[0]) / dx).T
        if abs(u[:-1] @ v[1:] - v[:-1] @ u[1:]) < 3:
            continue
        assert np.allclose(ring[0], ring[-1])
        rounded = np.round(ring, 4)
        keep = np.r_[True, (np.diff(rounded, axis=0) != 0).any(axis=1)]
        polygons.append(rounded[keep].tolist())
    assert polygons
    return polygons


def measure(grid, mask, height, water=False):
    """Statistics use the cells, including minor features omitted in drawing."""
    z, x, y = grid
    half = np.radians(x[1]-x[0]) / 2
    # Spherical cell areas between the two bounding parallels, not a
    # constant equatorial area. At Athelah the volume sums water columns.
    lat = np.radians(y)
    area = RADIUS_KM**2 * (2*half) * (np.sin(lat+half) - np.sin(lat-half))
    result = dict(height=height, km2=round(float(area @ mask.sum(axis=1))),
                  rings=rings(mask, x, y))
    if water:
        depth = np.where(mask, height-z, 0)
        assert depth.min() >= 0
        result['km3'] = round(float(area @ depth.sum(axis=1)) / 1000, 2)
    return result


def basin(grid, name, lon, lat, heights, water=False):
    """Take only the 8-connected component including the specified seed."""
    z, x, y = grid
    i, j = np.abs(y-lat).argmin(), np.abs(x-lon).argmin()
    levels = []
    previous = None
    for height in heights:
        codes, _ = label(z <= height, NEIGHBOURS)
        k = codes[i, j]
        assert k > 0, (name, height, z[i, j])
        active = codes == k
        # No outline should be cut off by a source-tile boundary.
        assert not (active[[0, -1], :].any() or active[:, [0, -1]].any())
        if previous is not None:
            smaller, larger = (previous, active) if water else (active, previous)
            assert np.all(~smaller | larger)
        levels.append(measure(grid, active, height, water))
        previous = active
    return dict(name=name, lon=lon, lat=lat, levels=levels)


def matti(grid):
    """The Matti salt plain slopes inland, so a single contour cannot fit it.

    Work within a north-south strip. Use the largest continuous low strip
    within 3 m of each cross-section's minimum after 0.9-cell Gaussian
    noise reduction on this grid. This is a corridor, not an inundation.
    """
    z, x, y = grid
    cols = (x >= 51.62) & (x <= 52.25)
    rows = (y >= 22.68) & (y <= 24.02)
    z, x, y = z[np.ix_(rows, cols)], x[cols], y[rows]
    reduced = gaussian_filter(z.astype(float), 0.9)
    codes, _ = label(reduced <= reduced.min(axis=1, keepdims=True)+3, NEIGHBOURS)
    mask = codes == 1 + np.argmax(np.bincount(codes.ravel())[1:])
    level = measure((z, x, y), mask, None)
    return dict(name='Sabkhat Matti', lon=51.8, lat=23.31, levels=[level])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('minutes', type=Path)
    parser.add_argument('seconds', type=Path)
    args = parser.parse_args()
    gdal.UseExceptions()
    coarse = tile(args.minutes / 'N00E030.earth_gebco_01m_p.jp2', 30, 60, 1800)
    fine = tile(args.seconds / 'N20E040.earth_gebco_15s_p.jp2', 40, 240, 2400)
    places = {
        'samim': basin(coarse, 'Eastern Rub’ al Khali lowlands',
                       55.9, 21.65, [90, 58]),
        'huqf': basin(coarse, 'Northern Huqf depression', 57.85, 20.75, [40]),
        'matti': matti(coarse),
        'mundafan': basin(coarse, 'Mundafan basin', 45.32, 18.57, [885]),
        'athelah': basin(fine, 'Umm Athelah', 49.275, 23.21, [128, 141, 148],
                         water=True),
    }
    for key, place in places.items():
        for item in place['levels']:
            print(key, item['height'], item['km2'], item.get('km3', '-'),
                  len(item['rings']), sum(map(len, item['rings'])))
    Path('arabia-basins.json').write_text(
        json.dumps(places, ensure_ascii=False, separators=(',', ':'))+'\n',
        encoding='utf-8')


if __name__ == '__main__':
    main()
