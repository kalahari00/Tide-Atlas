"""Build both LC6k land-use slices from the author's published geodatabase.

Requires Python 3, NumPy, GDAL >=3.6 with OpenFileGDB and PROJ. Use
    python build-indus-land.py Southasia_6k_and_12k.gdb.zip
or omit the argument to download the original. Output: indus-land.json.

Source: Austin Hill (2025), Landcover6k South Asia dataset for 6kya and
12kya, Figshare v1. https://doi.org/10.6084/m9.figshare.24356209.v1
CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
Study: Bates et al. (2025) https://doi.org/10.1371/journal.pone.0313409
§§3.1–3.2 define the classes and 500-year windows around 6000 and 12000.
Tide Atlas selects LU1, dissolves contiguous cells and reprojects outlines.
One even-odd fill per class preserves interior holes and disconnected areas.

Cells model predominant land use on an 8 km grid. They are not excavations,
field boundaries, population estimates, or observed routes. Classification at
one date gives no direct information about the period between snapshots.
"""
from collections import Counter
from pathlib import Path
import hashlib
import json
import sys
import tempfile
from urllib.request import urlopen

from osgeo import gdal, ogr, osr
import numpy as np

gdal.UseExceptions()
ogr.UseExceptions()
osr.UseExceptions()
URL = 'https://ndownloader.figshare.com/files/42772972'
SHA = '496925d3dd56e580edab26f04ad58fb3b5b20b603c494e43bfcd8b918b60ab97'
# Numeric codes from the LU1 domain of the original geodatabase. Leave NULL
# and class 1 ("No evidence") transparent. Only 6k has agriculture cells.
CLASSES = {6: ('light', 'Extensive or minimal use'),
           2: ('foraging', 'Hunting, gathering, fishing and foraging'),
           3: ('farming', 'Agriculture')}
EXPECTED = {12000: {6:30278, 2:57714}, 6000: {6:45090, 2:55940, 3:471}}
CELL = 8000


def outline(layer, age):
    layer.SetAttributeFilter('LU1 IN (2,3,6)')
    fields = layer.GetLayerDefn()
    use = fields.GetFieldIndex('LU1')
    quality = fields.GetFieldIndex('Data_Quality')
    cells, counts, low = [], Counter(), Counter()
    for row in layer:
        geom = row.GetGeometryRef()
        left, right, bottom, top = geom.GetEnvelope()
        # Verify each feature is one whole square in the original Eckert IV grid.
        assert abs(right-left-CELL) < .001 and abs(top-bottom-CELL) < .001
        assert abs(geom.GetArea() - CELL**2) < .01
        value = row.GetField(use)
        cells.append((left,top,value))
        counts[value] += 1
        low[value] += row.GetField(quality)==3
    assert counts == EXPECTED[age]
    x0, y0 = min(p[0] for p in cells), max(p[1] for p in cells)
    width = 1+round((max(p[0] for p in cells)-x0)/CELL)
    height = 1+round((y0-min(p[1] for p in cells))/CELL)
    grid = np.zeros((height,width), dtype=np.uint8)
    for x,y,value in cells:
        i, j = round((x-x0)/CELL), round((y0-y)/CELL)
        assert abs(x0 + i*CELL - x) < .001 and abs(y0 - j*CELL - y) < .001
        assert not grid[j,i]
        grid[j,i] = value
    src = layer.GetSpatialRef()
    wgs = osr.SpatialReference()
    wgs.ImportFromEPSG(4326)
    wgs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    transform = osr.CoordinateTransformation(src, wgs)
    raster = gdal.GetDriverByName('MEM').Create('',width,height,1,gdal.GDT_Byte)
    raster.SetGeoTransform((x0,CELL,0,y0,0,-CELL))
    raster.SetSpatialRef(src)
    band = raster.GetRasterBand(1)
    band.WriteArray(grid)
    memory = ogr.GetDriverByName('Memory').CreateDataSource('mem')
    shapes = memory.CreateLayer('regions',src,ogr.wkbPolygon)
    shapes.CreateField(ogr.FieldDefn('LU1',ogr.OFTInteger))
    # Polygonize both dissolves shared edges and simplifies collinear points.
    # Retain every corner. Reinsert grid vertices at class junctions and every
    # eighth pixel to keep adjacent boundaries coincident after reprojection.
    gdal.Polygonize(band,band,shapes,0)
    rings = {k:[] for k in CLASSES}
    areas = Counter()
    padded = np.pad(grid,1)
    def project(ring):
        ends = [(round((x-x0)/CELL),round((y0-y)/CELL))
                for x,y in ring.GetPoints()]
        points = []
        for (i,j),(x,y) in zip(ends,ends[1:]):
            dx,dy = x-i,y-j
            length = abs(dx)+abs(dy)
            assert dx*dy == 0
            for t in range(length):
                a,b = i+t*dx//length,j+t*dy//length
                if not t or not (a if dx else b)%8 or len(set(padded[b:b+2,a:a+2].flat))>2:
                    points.append((x0+a*CELL,y0-b*CELL))
        points.append(points[0])
        return [[round(x,3),round(y,3)] for x,y,_ in transform.TransformPoints(points)]
    for shape in shapes:
        key = shape.GetField('LU1')
        geom = shape.GetGeometryRef()
        areas[key] += round(geom.GetArea()/CELL**2)
        for ring in geom:
            rings[key].append(project(ring))
    assert areas == counts
    return [dict(id=key,name=label,cells=counts[n],lowQuality=low[n],rings=rings[n])
            for n,(key,label) in CLASSES.items() if counts[n]]


def build(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA:
        raise ValueError('Expected the original Figshare v1 ZIP. See ' + URL)
    dataset = gdal.OpenEx('/vsizip/' + str(path.resolve()) +
                          '/Southasia_6k_and_12k.gdb',gdal.OF_VECTOR)
    # The Timeslice field is blank. The two layer names identify the windows.
    slices = {str(age):outline(dataset.GetLayerByName(
              f'southasia_{age//1000}kbp_Final'),age) for age in (6000,12000)}
    out = dict(source='https://doi.org/10.6084/m9.figshare.24356209.v1',
               study='https://doi.org/10.1371/journal.pone.0313409',
               credit='Austin Hill (2025), Landcover6k South Asia v1. LU1 selection, merged outlines and WGS84 conversion by Tide Atlas.',
               license='https://creativecommons.org/licenses/by/4.0/',
               units='Dominant modeled use by 8 km square, ±250 years. Low quality counts refer to Data_Quality code 3. No evidence and unclassified cells are transparent.',
               slices=slices)
    Path('indus-land.json').write_text(
        json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')


if __name__ == '__main__':
    if len(sys.argv)>1:
        build(Path(sys.argv[1]))
    else:
        with tempfile.TemporaryDirectory() as temp:
            archive = Path(temp)/'source.zip'
            with urlopen(URL, timeout=120) as stream:
                archive.write_bytes(stream.read())
            build(archive)
