"""Generate the optional Gulf drainage illustration from atlas tiles.
Run python build-gulf-river.py PATH_TO_ne_10m_rivers_lake_centerlines.shp
Requires GDAL ogr2ogr, numpy, scipy, Pillow. Modern lines from Natural Earth v5.0.0.
See sources.html#oasis for attribution and limitations.
"""
import heapq
import json
import math
from pathlib import Path
import subprocess
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import label


def modern_lines(source):
    geo = subprocess.check_output(['ogr2ogr', '-f', 'GeoJSON', '/vsistdout/', source,
                                   '-select', 'name_en,rivernum', '-clipsrc', '43', '22', '60', '34',
                                   '-simplify', '.01'])
    result = {}
    for f in json.loads(geo)['features']:
        name = f['properties']['name_en']
        if name not in ['Tigris', 'Euphrates', 'Shatt al-Arab']:
            continue
        g = f['geometry']
        lines = [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']
        for line in lines:
            result.setdefault(name, []).append([[round(x, 4), round(y, 4)] for x, y in line])
    return result


def route(lon, lat):
    # Restrict the experiment to the present seabed, from 47–58 E and 23–31 N.
    height, width = 480, 660
    grid = np.vstack([np.asarray(Image.open('maps/%dd.webp' % k))[..., :2]
                      for k in (12 + 7, 24 + 7)])[-1860:-1380, 1020:1680]
    assert grid.shape == (height, width, 2)
    z = grid[..., 0].astype(int) - 181
    spill = grid[..., 1].astype(int) - 181
    wet = (z < 0) & (spill <= 0)
    yy, xx = np.where(wet)
    dsq = (yy + .5 - (31 - lat)*60)**2 + (.87*(xx + .5 - (lon - 47)*60))**2
    near = dsq.argmin()
    start = (int(yy[near]), int(xx[near]))
    # Priority flood from open water at −130 m. The ε slope resolves flats.
    distance = np.full(z.shape, np.inf)
    q = []
    for i, j in zip(*np.where(wet & (spill <= -130))):
        q.append((-130., int(i), int(j)))
        distance[i, j] = -130.
    heapq.heapify(q)
    def neighbours(i, j):
        scale = math.cos(math.radians(31-(i+.5)/60))
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                a, b = i+di, j+dj
                if (di or dj) and 0 <= a < height and 0 <= b < width and wet[a, b]:
                    yield a, b, math.hypot(di, scale*dj)
    while q:
        value, i, j = heapq.heappop(q)
        if value > distance[i, j]:
            continue
        if (i, j) == start:
            break
        for a, b, length in neighbours(i, j):
            cost = max(z[a, b], value + .0001*length)
            if cost < distance[a, b]:
                distance[a, b] = cost
                heapq.heappush(q, (cost, a, b))
    # Follow steepest descent on the filled surface. Preserve each cell's
    # threshold so the trace can be cut at its first ocean connection.
    i, j = start
    result = []
    while True:
        result.append([j, i, int(spill[i, j])])
        if spill[i, j] <= -130:
            break
        drop, i, j = max(((distance[i, j]-distance[a, b])/length, a, b)
                         for a, b, length in neighbours(i, j))
        assert drop > 0
    # Potential storage west of the Hormuz gate. A connected depression
    # needs at least 40 cells (~120 km²) to be shown at this scale.
    pockets = wet & (z < spill) & (spill < 0)
    pockets[:,510:] = False
    components, n = label(pockets, np.ones((3, 3)))
    keep = np.bincount(components.ravel()) >= 40
    keep[0] = False
    features = []
    for y, x in zip(*np.where(keep[components])):
        features.append([int(x), int(y), int(spill[y, x]), int(spill[y, x]-z[y, x])])
    return result, features


if __name__ == '__main__':
    lines = modern_lines(sys.argv[1])
    mouth = min(lines['Shatt al-Arab'][0], key=lambda p: p[1])
    cells, pools = route(*mouth)
    print('Start and end cells', cells[0], cells[-1], 'length', len(cells))
    assert cells[-1][0] > 540
    Path('gulf-river.json').write_text(json.dumps({'modern': lines, 'shelf': cells, 'pools': pools},
                                                 separators=(',', ':'))+'\n')
