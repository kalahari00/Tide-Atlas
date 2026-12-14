#!/usr/bin/env python3
"""Build Gulf tributary hypotheses on the Tide Atlas grid.

Run from the repository root with Python 3, NumPy, GDAL (JP2) and Pillow (WebP).
python build-gulf-feeders.py DIRECTORY_WITH_GMT_TILES
Supply N00E030, N00E060, N30E030 and N30E060 with suffix
.earth_gebco_01m_p.jp2 from GMT's earth/earth_gebco/earth_gebco_01m_p/.
Source: GEBCO Compilation Group (2025), GEBCO 2025 Grid, via GMT.
https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29

Outputs original experimental paths based on modern topography. No art or
polylines from Rose (2010). Sampling locations below are illustrative starts
on lower drainage corridors, not ancient sources. The river names refer to
regions only. Priority filling assumes sufficient runoff for all intermediate
hollows to spill. The procedure does not establish discharge, channel ages
or whether a desert route ever carried continuous flow to the shelf.
"""
import heapq
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

# Start cells from a reconnaissance of upslope drainage area on this grid.
# Keep land segments requiring at most 15 m of local depression filling.
# Companion paths stop at their first junction with a previously drawn line.
STARTS = [
    ('batin', 'Wadi al-Batin region', 45.325, 27.908),
    ('karun', 'Karun lowlands', 48.858, 31.675),
    ('zagros1', 'Western Zagros', 50.108, 30.658),
    ('zagros2', 'Western Zagros', 51.375, 29.458),
    ('zagros3', 'Southern Zagros', 51.892, 28.292),
    ('zagros4', 'Northern Hormuz approach', 56.042, 27.258),
    ('zagros6', 'Southern Zagros', 54.758, 27.042),
    ('zagros8', 'Iranian coastal plain', 53.125, 27.175),
    ('kuwait', 'Kuwait hinterland', 46.925, 28.975),
    ('arabia1', 'Eastern Arabia', 45.875, 27.508),
    ('arabia2', 'Eastern Arabia', 46.758, 27.158),
    ('arabia3', 'Eastern Arabia', 48.892, 25.725),
    ('arabia4', 'Al-Ahsa region', 49.875, 25.442),
    ('southwest', 'Southwest Gulf', 51.575, 23.958),
    ('dawasir', 'Wadi ad-Dawasir region', 46.025, 20.375),
    ('se1', 'Southeast Arabia', 54.958, 24.058),
    ('se2', 'Hajar foothills', 55.808, 24.808),
    ('se4', 'Southeast Arabia', 53.225, 23.592),
    ('se5', 'Southeast Arabia', 54.542, 23.875),
]

WEST, NORTH = 36, 40
W, H = 27*60, 25*60


def read_grid(folder):
    # Decode signed heights with GDAL. The atlas WebP green channel gives
    # the threshold for ocean access (signed metres plus 181).
    from osgeo import gdal
    gdal.UseExceptions()
    height = np.empty((H, W), dtype=np.int16)
    access = np.empty((H, W), dtype=np.int16)
    for lat in (0, 30):
        for lon in (30, 60):
            path = folder / f'N{lat:02d}E{lon:03d}.earth_gebco_01m_p.jp2'
            tile = gdal.Open(str(path))
            assert tile.RasterXSize == tile.RasterYSize == 1800
            number = (2 - lat//30)*12 + (180+lon)//30
            x, y = (lon-WEST)*60, (NORTH-lat-30)*60
            l, t, r, u = max(0, x), max(0, y), min(W, x+1800), min(H, y+1800)
            height[t:u, l:r] = tile.ReadAsArray(l-x, t-y, r-l, u-t)
            spill = np.asarray(Image.open(f'maps/{number}d.webp'))[..., 1]
            access[t:u, l:r] = spill[t-y:u-y, l-x:r-x].astype(np.int16) - 181
    # Match today's land/sea boundary used by the atlas.
    z = np.where(access <= 0, np.minimum(-1, height), np.maximum(1, height))
    return z.ravel(), access.ravel()


def directions(row):
    scale = math.cos(math.radians(NORTH - (row+.5)/60))
    return [(dy*W + dx, math.hypot(dy, dx*scale))
            for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1),
                           (1, 1), (-1, -1), (1, -1), (-1, 1)]]


def fill(z, access, starts):
    # Open boundaries allow non-Gulf catchments to drain away from the Gulf.
    edge = np.zeros((H, W), dtype=bool)
    edge[[0, -1], :] = True
    edge[:, [0, -1]] = True
    height = np.where(access <= -130, -130., np.where(edge.ravel(), z, np.inf))
    queue = [(height[p].item(), int(p)) for p in np.flatnonzero(np.isfinite(height))]
    heapq.heapify(queue)
    height = height.tolist()
    native = z.tolist()
    neighbours = [directions(row) for row in range(H)]
    pending = set(starts)
    while queue and pending:
        level, p = heapq.heappop(queue)
        if level != height[p]:
            continue
        pending.discard(p)
        row, col = divmod(p, W)
        for delta, length in neighbours[row]:
            other = p + delta
            if row in (0, H-1) or col in (0, W-1):
                if other < W or other >= (H-1)*W or other % W in (0, W-1):
                    continue
            if height[other] <= level:
                continue
            # Small gradient across filled flats. The height used for picking
            # a drainage route is separate from the ocean-access threshold.
            proposal = max(native[other], level + .0001*length)
            if proposal < height[other]:
                height[other] = proposal
                heapq.heappush(queue, (proposal, other))
    assert not pending
    return height


def trace(folder):
    z, spill = read_grid(folder)
    starts = [int((NORTH-y)*60)*W + int((x-WEST)*60) for _, _, x, y in STARTS]
    filled = fill(z, spill, starts)
    gulf = json.loads(Path('gulf-river.json').read_text())
    drawn = {((NORTH-31)*60+i)*W + (47-WEST)*60+j for j, i, _ in gulf['shelf']}
    results = []
    for (key, name, _, _), p in zip(STARTS, starts):
        assert spill[p] > 0
        path = []
        previous = 0
        while True:
            i, j = divmod(p, W)
            assert 0 < i < H-1 and 0 < j < W-1
            lon, lat = WEST + (j+.5)/60, NORTH - (i+.5)/60
            opening = min(0, int(spill[p]))
            assert opening <= previous
            previous = opening
            if opening == 0:
                assert filled[p]-z[p] < 15.5
            path.append([round(lon, 4), round(lat, 4), opening])
            if p in drawn:
                break
            drawn.add(p)
            delta, length = max(directions(i), key=lambda a: (filled[p]-filled[p+a[0]])/a[1])
            assert filled[p+delta] < filled[p]
            p += delta
        assert len(path) > 20
        results.append(dict(id=key, name=name, path=path))
    return results


if __name__ == '__main__':
    rows = trace(Path(sys.argv[1]))
    Path('gulf-feeders.json').write_text(json.dumps(rows, separators=(',', ':'))+'\n')
    print(len(rows), 'model paths with', sum(len(r['path']) for r in rows), 'vertices')
