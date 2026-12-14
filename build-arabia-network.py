#!/usr/bin/env python3
"""Calculate an illustrative drainage network for Tide Atlas.

Run from the site root with Python 3, NumPy, SciPy, Pillow and GDAL with JP2:
  python build-arabia-network.py DIRECTORY_WITH_GMT_TILES
Supply N00E030, N00E060, N30E030 and N30E060 followed by
.earth_gebco_01m_p.jp2 from GMT's earth/earth_gebco/earth_gebco_01m_p/.
Input: GEBCO Compilation Group (2025) GEBCO 2025 Grid, via GMT,
https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29
The repository's maps/*d.webp tiles supply its modern shore mask.

Modern one-minute relief suggests regional drainage directions. No channels
are copied from any figure. This experiment cannot date valleys, reconstruct
buried channels, or establish actual flow. Dunes, lakes, very low relief, the
edge of the grid and the chosen fill limit can alter the result substantially.
For instance, pits in the gridded relief interrupt the model path along the
Hadramawt. A gap here cannot establish that the real channel was blocked.
"""
import heapq
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

WEST, NORTH, W, H = 31, 43, 33*60, 33*60
LIMIT = 15  # m. Illustrative allowance for local sinks and grid roughness.
KM = math.pi*6371/10800
DX = np.cos(np.deg2rad(NORTH - (np.arange(H)+.5)/60))


def read_grid(folder):
    from osgeo import gdal
    gdal.UseExceptions()
    grid = np.empty((H, W), dtype=np.int16)
    sea = np.empty((H, W), dtype=bool)
    for lat in (0, 30):
        for lon in (30, 60):
            tile = gdal.Open(str(folder / f'N{lat:02d}E{lon:03d}.earth_gebco_01m_p.jp2'))
            assert tile.RasterXSize == tile.RasterYSize == 1800
            number = (2 - lat//30)*12 + (180+lon)//30
            x, y = (lon-WEST)*60, (NORTH-lat-30)*60
            l, t, r, b = max(0,x), max(0,y), min(W,x+1800), min(H,y+1800)
            grid[t:b,l:r] = tile.ReadAsArray(l-x, t-y, r-l, b-t)
            mask = np.asarray(Image.open(f'maps/{number}d.webp'))[...,1]
            sea[t:b,l:r] = mask[t-y:b-y,l-x:r-x] <= 181
    return grid, sea


def route(grid, sea):
    # Each local minimum is a potential inland outlet. Priority flooding
    # starts from these at floor + LIMIT, and from the sea and grid edges.
    # Shallow pits can drain onward, but a competing interior outlet will
    # intercept a path that would need a higher fill. A very small synthetic
    # slope resolves flats. Deep catchments remain internally drained.
    edge = np.zeros_like(sea)
    edge[[0,-1],:] = edge[:,[0,-1]] = True
    sinks = (grid == ndi.minimum_filter(grid, 3)) & ~sea & ~edge
    z = np.where(sea, -10000, grid).astype(int)
    f = np.where(sea|edge, z, np.where(sinks, z+LIMIT, np.inf))
    beach = sea & ndi.binary_dilation(~sea, np.ones((3,3)))
    queue = [(float(f.ravel()[p]), int(p)) for p in np.flatnonzero(beach|edge|sinks)]
    heapq.heapify(queue)
    native, filled = z.ravel().tolist(), f.ravel().tolist()
    neighbours = [[(dy*W+dx, math.hypot(dy, dx*coslat))
                   for dx,dy in [(0,-1),(1,0),(0,1),(-1,0),(1,1),(1,-1),(-1,1),(-1,-1)]]
                  for coslat in DX.tolist()]
    next_cell = [-1]*(H*W)
    order = []
    while queue:
        v,p = heapq.heappop(queue)
        if filled[p] < v:
            continue
        row,col = divmod(p,W)
        boundary = row==0 or col==0 or row==H-1 or col==W-1
        slope = 0.
        for d,dist in neighbours[row]:
            q = p+d
            if boundary and (q<W or q>=(H-1)*W or q%W in (0,W-1)):
                continue
            if filled[q] < v:
                grade = (v-filled[q])/dist
                if grade > slope:
                    slope = grade
                    next_cell[p] = q
            elif filled[q] > v:
                proposal = max(native[q], v + 0.0001*dist)
                if proposal < filled[q]:
                    filled[q] = proposal
                    heapq.heappush(queue, (proposal, q))
        if not boundary and v > -10000:
            order.append(p)
    assert len(order) == int(np.sum(~sea & ~edge))
    assert np.max(np.asarray(filled)-z.ravel()) < LIMIT+0.2
    # Drop the ocean cell. Compute upstream terrain area, not discharge.
    area = np.repeat(DX*KM**2, W).tolist()
    for p in reversed(order):
        q = next_cell[p]
        if q >= 0 and native[q] != -10000:
            area[q] += area[p]
        else:
            next_cell[p] = -1
    return np.asarray(next_cell), np.asarray(area)


def trim(xy, tolerance=.35):
    # Douglas-Peucker simplification measured in grid intervals. Gaussian
    # smoothing and simplification preserve every confluence endpoint.
    if len(xy) < 3:
        return [xy[0].tolist()]
    u, v = xy[0], xy[-1]
    delta = v-u
    t = np.clip(((xy-u)@delta) / max(1., delta@delta),0,1)
    err = np.sum((xy - u - t[:,None]*delta)**2, axis=1)
    pivot = np.argmax(err)
    if err[pivot] <= tolerance**2:
        return [u.tolist()]
    return trim(xy[:pivot+1],tolerance) + trim(xy[pivot:],tolerance)


def polyline(path):
    rows, cols = np.divmod(path,W)
    xy = np.column_stack((cols,rows)).astype(float)
    if len(path)>4:
        xy[1:-1] = ndi.gaussian_filter1d(xy,1.3,axis=0,mode='nearest')[1:-1]
    vertices = trim(xy)+[xy[-1].tolist()]
    return [[round(WEST+(x+.5)/60,3),round(NORTH-(y+.5)/60,3)] for x,y in vertices]


def extract(sea, nxt, area):
    # Clip to the peninsular map after routing on a wider domain. Use
    # connected land to avoid drawing eastern Africa across the Red Sea.
    y = NORTH-(np.arange(H)+.5)/60
    x = WEST+(np.arange(W)+.5)/60
    bounds = (x>=33)&(x<61.5)&(y[:,None]>=12)&(y[:,None]<37.5)
    labels, _ = ndi.label(bounds & ~sea)
    land = (labels == labels[(NORTH-24)*60,(46-WEST)*60]).ravel()
    # Cartographic detail only. Retain smaller coastal branches in
    # western Arabia and Oman. Thin repetitive inter-dune alignments.
    coast = (((x<42) & (y[:,None]<27)) | ((x>55)&(y[:,None]<25)) |
             ((y[:,None]<17.5)&(x<54)))
    dunes = ((x>46)&(x<54)&(y[:,None]>17.5)&(y[:,None]<23.5))
    threshold = np.where(coast,500,np.where(dunes,4800,1000))
    # Keep downstream reaches continuous across the display thresholds.
    mask = land & (area >= threshold.ravel())
    for p in np.flatnonzero(mask):
        q = nxt[p]
        while q>=0 and land[q] and not mask[q]:
            mask[q] = True
            q = nxt[q]
    down = np.where(mask & (nxt>=0) & mask[nxt], nxt,-1)
    sources = mask.copy()
    sources[down[down>=0]] = False
    # Omit short headwater spurs and isolated fragments, preserving
    # uninterrupted trunk courses. The largest headwater goes first.
    seen = np.zeros_like(mask)
    paths = []
    for p in np.flatnonzero(sources):
        cells = []
        while p >= 0:
            cells.append(p)
            p = down[p]
        paths.append(cells)
    for path in sorted(paths,key=len,reverse=True):
        length = next((i for i,p in enumerate(path) if seen[p]),len(path))
        required = (14 if length < len(path) else 23) if coast.ravel()[path[0]] else (20 if length < len(path) else 31)
        if length >= required:
            seen[path[:length]] = True
    # Split at confluences and the switch to the higher area class.
    out = dict(major=[],minor=[])
    for key, used in [('major',seen&(area>=8000)),('minor',seen&(area<8000))]:
        src = np.flatnonzero(used & (down>=0))
        indegree = np.bincount(down[seen&(down>=0)],minlength=H*W)
        same = np.bincount(down[src], minlength=H*W)
        for p in src:
            if indegree[p] == same[p] == 1:
                continue
            path = [p]
            while down[p]>=0 and used[p]:
                p = down[p]
                path.append(p)
                if indegree[p] != 1:
                    break
            out[key].append(polyline(path))
    assert sum(len(line) for lines in out.values() for line in lines)>100
    return out


def save(geo):
    data = json.dumps(geo,separators=(',',':'))+'\n'
    Path('arabia-network.json').write_text(data)
    for key, lines in geo.items():
        print(key, len(lines), 'segments,', sum(map(len,lines)), 'vertices')
    print(len(data),'bytes')


if __name__ == '__main__':
    heights, ocean = read_grid(Path(sys.argv[1]))
    downstream, upstream = route(heights,ocean)
    save(extract(ocean,downstream,upstream))
