"""Rebuild the data block of black-rivers.js from the existing atlas rasters.

python3 build-black-rivers.py /path/to/ne_10m_rivers_lake_centerlines.shp
Requires NumPy, Pillow and GDAL. Natural Earth 1:10m River + Lake Centerlines:
https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_rivers_lake_centerlines.zip
GEBCO 2025 via GMT, doi:10.5285/37c52e96-24ea-67ce-e063-7086abc05f29

Routes extend today's outlets on the exposed northwestern shelf. The model
ignores migrating mouths, changing sediments, discharge and vertical motion.
"""
from heapq import heappop, heappush
from pathlib import Path
from math import cos, hypot, radians
import json, re, sys
import numpy as np
from osgeo import ogr
from PIL import Image

ROOT = Path(__file__).resolve().parent
access = np.asarray(Image.open(ROOT / 'black-access.png'))
# Grid edges 26–43° E, 40–48° N. Elevations in metres, lowest bin −181.
h, w = access.shape
z = np.hstack([np.asarray(Image.open(ROOT / f'maps/{k}d.webp'))[720:1200,:,0]
               for k in (18, 19)])[:,1560:1560+w].astype(int)-181
assert (w,h) == (1020,480) and z.shape == access.shape
assert np.all(z[access > 0] < 0)
assert not any(a.any() for a in [access[0],access[-1],access[:,0],access[:,-1]])

def drainage():
    # Priority flood from the deepest connected water. Exclude dry land
    # and retain an epsilon slope across depressions to break ties.
    inf = float('inf')
    heights = [inf]*(h*w)
    downstream = [-1]*(h*w)
    bed = z.ravel().tolist()
    wet = access.ravel().tolist()
    queue = []
    offsets = []
    directions = [(i,j) for i in [-1,0,1] for j in [-1,0,1] if i or j]
    for y in range(h):
        scale = cos(radians(48-(y+.5)/60))
        offsets.append([(dy*w+dx,hypot(dy,dx*scale)) for dx,dy in directions])
    for i,d in enumerate(wet):
        if d == 181:
            heights[i] = -181
            if any(0 < wet[i+j] < 181 for j,_ in offsets[i//w]):
                heappush(queue,(-181,i))
    while queue:
        v,i = heappop(queue)
        if v > heights[i]:
            continue
        best = 0
        for off,distance in offsets[i//w]:
            j = i+off
            if not wet[j]:
                continue
            slope = (v-heights[j])/distance
            if slope > best:
                best,downstream[i] = slope,j
            candidate = max(bed[j],v+.0001*distance)
            if candidate < heights[j]:
                heights[j] = candidate
                heappush(queue,(candidate,j))
    return downstream

def center(i):
    y,x = divmod(i,w)
    return 26+(x+.5)/60,48-(y+.5)/60

def route(start,downstream):
    lon,lat = start
    yy,xx = np.where(access)
    deg = np.hypot((26+(xx+.5)/60-lon)*cos(radians(lat)),48-(yy+.5)/60-lat)
    k = deg.argmin()
    assert deg[k]*111.195 < 2
    i = int(yy[k]*w+xx[k])
    cells = []
    while i >= 0:
        assert i not in cells
        cells.append(i)
        i = downstream[i]
    assert access.flat[cells[-1]] == 181
    return [[i%w,i//w,int(access.flat[i])] for i in cells]

def lower_rivers(source):
    # Join mapped reaches at shared nodes. The Danube uses one distributary.
    ogr.UseExceptions()
    ds = ogr.Open(source)
    ids = {1159115307,1159121381,1159114451,1159114439,1159112001}
    lines = {}
    for feature in ds.GetLayer():
        code = feature.GetField('ne_id')
        if code in ids:
            geom = feature.GetGeometryRef()
            lines[code] = [line.GetPoints() for line in (geom if geom.GetGeometryCount() else [geom])]
    danube = lines[1159115307][0]
    branch = lines[1159121381][0]
    danube += branch[:branch.index(danube[-1])][::-1]
    mouth,river = sorted(lines[1159114451],key=len)
    lagoon = lines[1159114439][0]
    assert river[-1] == lagoon[0] and lagoon[-1] == mouth[-1]
    dniester = river+lagoon[1:]+mouth[-2::-1]
    dnieper = min(lines[1159112001],key=lambda line:line[-1][1])
    for name,points in [('Danube',danube), ('Dniester',dniester), ('Dnieper',dnieper)]:
        line = ogr.Geometry(ogr.wkbLineString)
        for x,y in points:
            if x>=26 and y<=48:
                line.AddPoint_2D(x,y)
        yield name, line.Simplify(.005).GetPoints()

if __name__=='__main__':
    flow = drainage()
    features = []
    for name,points in lower_rivers(sys.argv[1]):
        path = route(points[-1],flow)
        features.append(dict(name=name,river=[[round(x,4),round(y,4)] for x,y in points],path=path))
        print(name,points[-1],len(path),'cells')
        for cutoff in [37,70,107,120,181]:
            j = next(j for j,p in enumerate(path) if p[2]>=cutoff)
            print(-cutoff,center(path[j][1]*w+path[j][0]))
    file = ROOT / 'black-rivers.js'
    data = json.dumps(features,separators=(',',':'))
    result,count = re.subn('^const streams=.*$', 'const streams='+data,file.read_text(),flags=re.M)
    assert count==1
    file.write_text(result)
