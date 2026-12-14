"""Build the close-up modern coastline with Python 3 and GDAL.

python3 build-shore.py /path/to/ne_10m_coastline.shp
Natural Earth, public domain, 1:10m Physical Vectors (coastline).
https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_coastline.zip
Input .shp SHA-256: 459a4a97c09db19aadf5244026612de9d43748be27f83a360242b99f7fabb3c1
"""
import argparse
import gzip
import struct
from pathlib import Path

from osgeo import ogr

SCALE = 16384
EDGES = 128


def encode(source):
    ogr.UseExceptions()
    ds = ogr.Open(str(source))
    # TAS1: count of segments (uint32), then one record per segment.
    result = bytearray(b'TAS1' + bytes(4))
    count = 0
    for feature in ds.GetLayer():
        line = feature.GetGeometryRef()
        if line.GetGeometryName() != 'LINESTRING' or line.GetPointCount() < 2:
            raise ValueError('Expected coastline LineStrings')
        points = [(round(x * SCALE), round(y * SCALE)) for x, y in line.GetPoints()]
        # Retain all vertices and islands. Adjacent records share an endpoint
        # so the viewer can cull short runs without breaking the line.
        for i in range(0, len(points) - 1, EDGES):
            part = points[i:i + EDGES + 1]
            x, y = part[0]
            result.extend(struct.pack('<Bii', len(part) - 1, x, y))
            for u, v in part[1:]:
                # Natural Earth splits at the date line. Reject any uncut
                # jumps or segments too long for this delta format.
                if abs(u - x) >= 32768 or abs(v - y) >= 32768:
                    raise ValueError(f'Unexpected long edge on feature {feature.GetFID()}')
                result.extend(struct.pack('<hh', u - x, v - y))
                x, y = u, v
            count += 1
    struct.pack_into('<I', result, 4, count)
    return result


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path, nargs='?', default=Path('shore.bin.gz'))
    args = cli.parse_args()
    data = encode(args.source)
    with args.output.open('wb') as out:
        with gzip.GzipFile(filename='', fileobj=out, mode='wb', mtime=0, compresslevel=9) as gz:
            gz.write(data)
