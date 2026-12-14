"""Rebuild five illustrative drainage layers from modern elevation.

Run python landscapes/build-drainage.py TILES [mongolia turkana ...].
Python 3, NumPy, SciPy, pyshp, Pillow with OpenJPEG. Supply unzipped Natural
Earth 5.0.0 ne_10m_lakes in TILES (public domain) and 30-degree JP2 tiles,
named for their SW corner, from GEBCO Compilation Group 2025 via GMT.
https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29
https://oceania.generic-mapping-tools.org/server/earth/earth_gebco/earth_gebco_01m_p/
N30E060 N30E090 N30E120 N00E030 S30E000 N30W150 N30W120 S30W090

Use Tide Atlas's Arabian drainage model. A path follows the steepest descent
after allowing shallow pits to fill by up to 15 m. Surface area upstream of a
cell determines the stroke, independent of rainfall or the year on the map.
Lines are in downstream order. Broad flat salt pans, lake beds, dunes, dams,
grid edges and buried channels make some paths particularly uncertain.
"""
from pathlib import Path
import hashlib
import json
import math
import runpy
import sys

import numpy as np
from PIL import Image, ImageDraw
import shapefile
from scipy import ndimage as ndi

HERE = Path(__file__).resolve().parent
ARABIA = runpy.run_path(str(HERE.parent / 'build-arabia-network.py'))
MAJOR = 2000  # km² of contributing ground within the calculation window
# Minimum drainage area in km² and shortest displayed tributary in grid cells.
# The small Dali study view has additional detail.
LIMITS = dict(mongolia=(980, 18), turkana=(100, 8), bonneville=(150, 9),
              altiplano=(140, 9), kalahari=(140, 9))


def terrain(folder, west, south, east, north):
    shape = (60*(north-south), 60*(east-west))
    z = np.empty(shape, dtype=np.int16)
    ocean = np.zeros(shape, dtype=bool)
    hashes = {}
    for lat in range(south//30*30, north, 30):
        for lon in range(west//30*30, east, 30):
            key = f'{"N" if lat >= 0 else "S"}{abs(lat):02}{"E" if lon >= 0 else "W"}{abs(lon):03}'
            path = folder/(key+'.earth_gebco_01m_p.jp2')
            hashes[key] = hashlib.sha256(path.read_bytes()).hexdigest()
            # Pillow adds an offset when decoding signed 16-bit JP2.
            tile = np.asarray(Image.open(path)).astype(np.int32)-32768
            index = (2-lat//30)*12 + (180+lon)//30
            sea = np.asarray(Image.open(HERE.parent / 'maps' / f'{index}d.webp'))[...,1] <= 181
            assert tile.shape == sea.shape == (1800, 1800)
            i, j = (lon-west)*60, (north-lat-30)*60
            l, t, r, b = max(0, i), max(0, j), min(shape[1], i+1800), min(shape[0], j+1800)
            z[t:b,l:r] = tile[t-j:b-j,l-i:r-i]
            ocean[t:b,l:r] = sea[t-j:b-j,l-i:r-i]
    # Stop lines at the modern lake margin. Keep these as a drawing mask,
    # so no false step to sea level is introduced into the routing grid.
    img = Image.new('1', (shape[1], shape[0]))
    draw = ImageDraw.Draw(img)
    lakes = shapefile.Reader(str(folder/'ne_10m_lakes.shp'))
    for lake in lakes.iterShapes(bbox=(west, south, east, north)):
        offsets = [*lake.parts, len(lake.points)]
        for part, stop in zip(offsets, offsets[1:]):
            draw.polygon([((x-west)*60, (north-y)*60) for x,y in lake.points[part:stop]], fill=1)
    return z, ocean, np.asarray(img), hashes


def network(key, cfg, folder):
    w, s, e, n = cfg['bounds']
    west, south, east, north = (math.floor(w)-1, math.floor(s)-1, math.ceil(e)+1, math.ceil(n)+1)
    if key == 'turkana':
        south, north = 0, 10
    z, sea, lakes, hashes = terrain(folder, west, south, east, north)
    h, width = z.shape
    x = west+(np.arange(width)+.5)/60
    y = north-(np.arange(h)+.5)/60
    # Reuse the exact flood, flow accumulation and line generalisation code.
    route = ARABIA['route']
    route.__globals__.update(WEST=west, NORTH=north, H=h, W=width, DX=np.cos(np.deg2rad(y)))
    down, area = route(z, sea)
    land = (x>=w)&(x<=e)&(y[:,None]>=s)&(y[:,None]<=n)&~sea&~lakes
    # Suppress artificial flow over broad, nearly level valley floors.
    if key in ('kalahari', 'altiplano', 'bonneville'):
        flat = ndi.maximum_filter(z, 5)-ndi.minimum_filter(z, 5) <= 1
        land &= ~flat
    # On flat or filled terrain, routing can follow a single lattice
    # direction unrealistically for tens of kilometres. Omit runs of ten
    # or more identical grid steps where they cross salt-pan lowlands.
    if key in ('kalahari', 'altiplano'):
        floor = np.zeros_like(land)
        for basin in cfg['basins']:
            left, bottom, right, top = basin['bounds']
            floor |= (z <= basin['range'][1]) & (x>left) & (x<right) & (y[:,None]>bottom) & (y[:,None]<top)
        if key == 'kalahari':
            floor &= z <= 920
        land &= ~floor if key=='kalahari' else ~((z<=3670) & floor)
        directions = (down - np.arange(down.size)).reshape(z.shape)
        for dy, dx in [(0,1), (1,0), (1,1), (-1,1)]:
            run = np.eye(10,dtype=bool)
            if dx==0:
                run = np.ones((10,1),dtype=bool)
            elif dy==0:
                run = np.ones((1,10),dtype=bool)
            elif dy<0:
                run = np.fliplr(run)
            straight = np.abs(directions)==abs(dy*width+dx)
            land &= ~ndi.binary_opening(straight,structure=run)
    minimum, cutoff = LIMITS[key]
    threshold = np.full(z.shape, minimum)
    if key == 'mongolia':
        detail = (x>114.8)&(x<118.8)&(y[:,None]>42)&(y[:,None]<45)
        threshold[detail] = 45
    mask = (land.ravel() & (area >= threshold.ravel()))
    down = np.where(mask & (down>=0) & mask[down], down, -1)
    sources = mask.copy()
    sources[down[down>=0]] = False
    paths = []
    for p in np.flatnonzero(sources):
        path = []
        while p>=0:
            path.append(p)
            p = down[p]
        paths.append(path)
    # Retain long reaches, then attach any remaining substantial branches.
    seen = np.zeros_like(mask)
    for path in sorted(paths, key=len, reverse=True):
        size = next((i for i,p in enumerate(path) if seen[p]),len(path))
        limit = 5 if threshold.ravel()[path[0]]==45 else cutoff
        if size >= limit+(limit//2 if size==len(path) else 0):
            seen[path[:size]] = True
    output = {'major':[], 'minor':[]}
    incoming = np.bincount(down[seen & (down>=0)], minlength=h*width)
    for name, keep in [('major',seen & (area>=MAJOR)),('minor',seen & (area<MAJOR))]:
        starts = np.flatnonzero(keep & (down>=0))
        same = np.bincount(down[starts], minlength=h*width)
        for p in starts:
            if incoming[p]==same[p]==1:
                continue
            path = [p]
            while down[p]>=0 and keep[p]:
                p = down[p]
                path.append(p)
                if incoming[p]!=1:
                    break
            output[name].append(ARABIA['polyline'](path))
    output['majorKm2'] = MAJOR
    output['minimumKm2'] = minimum
    if key=='mongolia':
        output['daliMinimumKm2'] = 45
    output['sourceSHA256'] = hashes
    return output


if __name__ == '__main__':
    for key in sys.argv[2:] or LIMITS:
        cfg = json.loads((HERE/(key+'.json')).read_text())
        out = network(key, cfg, Path(sys.argv[1]))
        text = json.dumps(out, separators=(',',':'))+'\n'
        print(key, len(text), 'bytes', len(out['major']), 'major', len(out['minor']), 'minor')
        (HERE/(key+'-rivers.json')).write_text(text)
