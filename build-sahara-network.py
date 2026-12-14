#!/usr/bin/env python3
"""Calculate an illustrative drainage network for Tide Atlas.

Run from the site root with Python 3, NumPy, SciPy, Pillow and GDAL with JP2:
  python build-sahara-network.py DIRECTORY_WITH_GMT_TILES ne_10m_rivers_lake_centerlines.shp
Supply N00W030, N00E000, N00E030, N30W030, N30E000 and N30E030 followed by
.earth_gebco_01m_p.jp2 from GMT's earth/earth_gebco/earth_gebco_01m_p/.
Input: GEBCO Compilation Group (2025) GEBCO 2025 Grid, via GMT,
https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29
The repository's maps/*d.webp tiles supply its modern shore mask.
Optional second argument: Natural Earth 1:10m Rivers + Lake Centerlines v5.0.0
https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/
Modern reference lines are separate from
the major and minor terrain-derived courses. The provided publication data
include this layer. GEOS support in GDAL is needed to clip vector data.

Modern one-minute relief suggests regional drainage directions. No channels
are copied from any figure. This experiment cannot date valleys, reconstruct
buried channels, or establish actual flow. Dunes, lakes, very low relief, the
edge of the grid and the chosen fill limit can alter the result substantially.
Modern relief includes dams, dune fields and deposits that can block
modelled connections, as well as elevations smoothed across gorges.
Do not infer the presence, absence or permanence of water from this layer.
"""
from array import array
import heapq
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

WEST, NORTH, W, H = -18, 38, 57*60, 31*60
LIMIT = 15  # m. Illustrative allowance for local sinks and grid roughness.
KM = math.pi*6371/10800
DX = np.cos(np.deg2rad(NORTH - (np.arange(H)+.5)/60))


def read_grid(folder):
    from osgeo import gdal
    gdal.UseExceptions()
    grid = np.empty((H, W), dtype=np.int16)
    sea = np.empty((H, W), dtype=bool)
    for lat in (0, 30):
        for lon in (-30,0,30):
            east = "W" if lon < 0 else "E"
            tile = gdal.Open(str(folder / f'N{lat:02d}{east}{abs(lon):03d}.earth_gebco_01m_p.jp2'))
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
    # Memory views keep flat buffers compact on a regional grid.
    native = memoryview(z.ravel())
    filled = memoryview(f.ravel())
    neighbours = [[(dy*W+dx, math.hypot(dy, dx*coslat))
                   for dx,dy in [(0,-1),(1,0),(0,1),(-1,0),(1,1),(1,-1),(-1,1),(-1,-1)]]
                  for coslat in DX.tolist()]
    next_cell = array('i',[-1])*(H*W)
    order = array('i')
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
    area = memoryview(np.repeat(DX*KM**2, W))
    for p in reversed(order):
        q = next_cell[p]
        if q >= 0 and native[q] != -10000:
            area[q] += area[p]
        else:
            next_cell[p] = -1
    return np.asarray(next_cell), np.asarray(area)


def trim(xy, tolerance=.65):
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
    # Clip after routing on a wider grid, trim away most of Arabia.
    y = NORTH-(np.arange(H)+.5)/60
    x = WEST+(np.arange(W)+.5)/60
    bounds = (x>=-17.5)&(x<37)&(y[:,None]>=10)&(y[:,None]<37.5)
    bounds &= ~((x>34)&(y[:,None]>25))
    labels, _ = ndi.label(bounds & ~sea)
    land = (labels == labels[(NORTH-24)*60,(4-WEST)*60]).ravel()
    # Cartographic detail only. Retain smaller coastal branches in
    # northern Africa. Thin the densely dissected southern edge.
    coast = (y[:,None]>30) & (x<14)
    sahel = y[:,None]<14
    threshold = np.where(coast,1100,np.where(sahel,11000,2500))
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
        required = (17 if length < len(path) else 27) if coast.ravel()[path[0]] else (27 if length < len(path) else 44)
        if length >= required:
            seen[path[:length]] = True
    # Split at confluences and the switch to the higher area class.
    out = dict(major=[],minor=[])
    for key, used in [('major',seen&(area>=20000)),('minor',seen&(area<20000))]:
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


def modern(shape):
    from osgeo import ogr
    ogr.UseExceptions()
    # Nile system incl. White/Blue Nile, Rosetta and Damietta branches,
    # Atbara and Tekeze; Niger/Bani; Senegal/Bafing; Gambia; Chari/Logone;
    # Yobe/Hadejia; Moulouya, Sebou, Oum Er Rbia and Sous, respectively.
    selected = {4,17,19,20,67,73,85,260,340, 59,615, 132,118, 431, 225,588,
                935,982, 1049,817,984,983}
    shp = ogr.Open(str(shape))
    layer = shp.GetLayer(0)
    layer.SetSpatialFilterRect(-17.5,10,37,37.5)
    bounds = ogr.CreateGeometryFromWkt(
        'POLYGON ((-17.5 10,37 10,37 37.5,-17.5 37.5,-17.5 10))')
    records = []
    found = set()

    def lines(geom):
        if geom.GetGeometryName() == 'LINESTRING':
            # Preserve both endpoints of each line and simplify within
            # about 1 km. This layer never drives the modeled drainage.
            g = geom.Simplify(0.009)
            xy = [[round(x,3),round(y,3)] for x,y,*rest in g.GetPoints()]
            if len(xy)>=2 and xy[0]!=xy[-1]:
                records.append(xy)
        else:
            for j in range(geom.GetGeometryCount()):
                lines(geom.GetGeometryRef(j))

    for row in layer:
        rid = row.GetField('rivernum')
        if rid in selected:
            found.add(rid)
            lines(row.GetGeometryRef().Intersection(bounds))
    assert selected == found, "Check Natural Earth version and river IDs"
    return records


def save(geo):
    data = json.dumps(geo,separators=(',',':'))+'\n'
    Path('sahara-network.json').write_text(data)
    for key, lines in geo.items():
        print(key, len(lines), 'segments,', sum(map(len,lines)), 'vertices')
    print(len(data),'bytes')


if __name__ == '__main__':
    if len(sys.argv) not in (2,3):
        raise SystemExit("Usage: build-sahara-network.py GMT_TILE_DIR [RIVER_SHAPEFILE]")
    heights, ocean = read_grid(Path(sys.argv[1]))
    downstream, upstream = route(heights,ocean)
    layers = extract(ocean,downstream,upstream)
    if len(sys.argv)>2:
        layers['modern'] = modern(Path(sys.argv[2]))
    save(layers)
