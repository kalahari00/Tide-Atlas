"""Rebuild the Doggerland overlay from six public, attributed CC BY 4.0 sources.

Run python build-doggerland.py [--cache /path/to/downloads] [--output north-sea.json].
Tested with Python 3.12, pyshp 3.2.0, shapely 2.2.0, pyproj 3.8.0, openpyxl 3.1.5.
Inputs are checked by SHA-256. Without --cache, downloaded files are temporary.

University of Bradford (2024), digital objects in Digital Data from the Land Beneath
the Sea Palaeolandscapes Project (Unpath'd Waters), 2016–2024. Archaeology Data
Service, 2025. https://doi.org/10.5284/1126107
Metadata: https://archaeologydataservice.ac.uk/archives/collections/view/object.cfm?object_id=NUMBER
The landscape layer is a compilation from seismic interpretation and published
reports. Its shapes can refer to different periods. The channel and marsh
polygons should never be treated as surveyed contemporaneous shorelines.
Routes are Bradford's digitisation after Odé, Amkreutz, Cohen & Hijma (2022),
Mapping a drowning land. The source denotes a hypothesized ~11,000 BP drainage.
The finds polygon outlines a recovery area for material from seabed dredging.

Hijma et al. (2025), Global sea-level rise in the early Holocene revealed from
North Sea peats, supplementary data, https://doi.org/10.5281/zenodo.10801302
Paper: https://doi.org/10.1038/s41586-025-08769-7
Only accepted sea-level index points are retained. Uncertainty and sample
IDs remain available to look up each reference in the original workbook.
Relative sea levels are local estimates, separate from the global atlas curve.
"""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import json
import subprocess

import shapefile
from openpyxl import load_workbook
from pyproj import CRS, Transformer
from shapely import force_2d, make_valid, set_precision
from shapely.geometry import shape, Polygon
from shapely import transform

ADS = 'https://archaeologydataservice.ac.uk/catalogue/adsdata/arch-7678-1/dissemination/Shapefiles/'
ZENO = 'https://zenodo.org/api/records/10801302/files/'
SHEET = '01.2_Doggerland_EH_SLR_HOLSEA_database.xlsx'
SOURCES = {
    3022152: ('Academic_Palaeolandscapes_Source_Comparisons/Ode_Smoothed.zip',
              '01e67673fddef0d5493da243af10894c522cc7b11100b6652d483db148c6c0da'),
    3022154: ('Submerged_Landscapes_Archaeological_Finds_2019_to_2024.zip',
              '71aa0a4c3f8621a59cfe92f1a8075cc0a3c15f21beb5c01aae2bad1ef0a5209c'),
    3022155: ('Submerged_Landscapes_Research_Centre_Boreholes_2016_to_2019.zip',
              '4737be12c60353c6f4b494b7a6ece6e17b91bc85070dae20388663364fbcd719'),
    3022159: ('Unpathd_Waters_Palaeolandscape_Features.zip',
              '5fda17628def42b11cea3f6f4b793c1bbc8173c7fc9aa57a7108c47eae90a0a0'),
    3022161: ('Unpathd_Waters_Peat_Polygons.zip',
              '4d334c62674a289898df267ce36227d4824d69a49890c99960d7e1433052a711'),
    'slips': (SHEET, 'd1452e9491df02cd0a637283e637cfc33e3e8e8cacb068a3a5a00b7edbf287de')
}
project = Transformer.from_crs(32631, 4326, always_xy=True).transform

# Minimum area per source feature (km²), simplification tolerance (metres).
RULES = {'routes': (0, 350), 'channels': (5, 540), 'lakes': (0, 220),
         'marshes': (0, 170), 'deltas': (0, 470), 'peat': (0.5, 180), 'finds': (0, 0)}
FEATURES = {'Channel': 'channels', 'Channels': 'channels', 'Lake': 'lakes',
            'Salt Marsh': 'marshes', 'Delta': 'deltas'}


def get(cache, key):
    name, expected = SOURCES[key]
    path = cache / Path(name).name
    if not path.exists():
        url = ZENO + SHEET + '/content' if key == 'slips' else ADS + name
        subprocess.run(['curl', '--fail', '--location', '--retry', '2', '--max-time', '120',
                        '--remove-on-error', '--output', str(path), url], check=True)
    if sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f'Unexpected data in {path}. Check the original source.')
    return path


def polygons(geom):
    if geom.is_empty:
        return
    if geom.geom_type == 'Polygon':
        yield geom
    elif hasattr(geom, 'geoms'):
        for part in geom.geoms:
            yield from polygons(part)


def rings(geom):
    result = [[[round(x, 3), round(y, 3)] for x, y in ring.coords]
              for ring in [geom.exterior, *geom.interiors]]
    assert Polygon(result[0], result[1:]).is_valid
    assert all(-1.5 < x < 10 and 50 < y < 57 for ring in result for x, y in ring)
    return result


def layers(data, cache):
    # Skip null shapes. Separate polygon parts and keep holes with the exterior.
    for key in (3022152, 3022154, 3022155, 3022159, 3022161):
        path = get(cache, key)
        with ZipFile(path) as z:
            wkt = z.read(next(name for name in z.namelist() if name.endswith('.prj')))
            assert CRS.from_wkt(wkt.decode()).to_epsg() == 32631
        with shapefile.Reader(str(path), encoding='1252' if key == 3022155 else 'utf-8') as src:
            for item in src.iterShapeRecords():
                if item.shape.shapeType == 0:
                    continue
                rec = item.record
                if key == 3022155:
                    x, y = project(*item.shape.points[0][:2])
                    data['cores'].append([round(x, 4), round(y, 4), rec['Core Name']])
                    continue
                if key == 3022159:
                    layer = FEATURES.get(rec.Type)
                elif key == 3022161:
                    layer = 'peat' if rec.Type == 'Peat' else None
                else:
                    layer = {3022152: 'routes', 3022154: 'finds'}[key]
                if not layer:
                    continue
                minimum, tolerance = RULES[layer]
                geom = force_2d(shape(item.shape.__geo_interface__))
                if not geom.is_valid:
                    geom = make_valid(geom)
                if geom.area < minimum * 1e6:
                    continue
                for poly in polygons(geom):
                    # Work in UTM metres first. Round to ~0.1 km for the web map.
                    g = transform(poly.simplify(tolerance, preserve_topology=True), project, interleaved=False)
                    if not g.is_valid:
                        g = make_valid(g)
                    for p in polygons(set_precision(g, 0.001)):
                        data[layer].append(rings(p))


def samples(cache):
    workbook = load_workbook(get(cache, 'slips'), read_only=True, data_only=True)
    out = []
    try:
        for row in workbook['Long-form'].iter_rows(min_row=4, values_only=True):
            # HOLSEA fields 75 and 83. Do not plot upper/lower limiting data as levels.
            if row[79] != 0 or row[87] != 'SLIP':
                continue
            # Fields 10*, 11*, 12* are OxCal model ages and 2-sigma limits in cal BP.
            # Fields 71–73 are corrected local RSL and uncertainty magnitudes, metres.
            sample = [row[5], row[4], row[0], row[3].lstrip('1234 '), *row[12:15],
                      *[round(v, 2) for v in row[75:78]]]
            x, y, _, _, t, older, younger, h, up, down = sample
            assert 2 < x < 10 and 52 < y < 56 and older >= t >= younger
            assert h < 0 < min(up, down)
            out.append(sample)
    finally:
        workbook.close()
    assert len(out) == 59 and len({v[2] for v in out}) == 59
    return out


def build(cache, output):
    cache.mkdir(exist_ok=True, parents=True)
    data = {k: [] for k in [*RULES, 'cores']}
    layers(data, cache)
    data['slips'] = samples(cache)
    assert len(data['cores']) == 102 and len(data['finds']) == 1
    assert all(data.values())
    print({k: len(v) for k, v in data.items()})
    data['meta'] = {
        'credit': '© University of Bradford (2024), Unpath’d Waters, distributed by Archaeology Data Service (2025), doi:10.5284/1126107. Routes after Odé et al. (2022). Sea-level index points from Hijma et al. (2025), doi:10.5281/zenodo.10801302.',
        'license': 'https://creativecommons.org/licenses/by/4.0/',
        'ads': {'routes': 3022152, 'finds': 3022154, 'cores': 3022155,
                'channels/lakes/marshes/deltas': 3022159, 'peat': 3022161},
        'changes': 'Selected, repaired, simplified, reprojected to WGS84 and rounded. Polygon parts include holes. Ages vary across features. The finds area records dredging recoveries. Routes are a hypothesized drainage network around 11,000 BP.',
        'cores': 'lon,lat,Bradford borehole name',
        'slips': 'lon,lat,HOLSEA ID,subregion,OxCal age BP,older 2σ BP,younger 2σ BP,corrected local RSL m,plus m,minus m'
    }
    raw = (json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(',', ':')) + '\n').encode()
    print(len(raw), 'bytes')
    output.write_bytes(raw)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path)
    parser.add_argument('--output', type=Path, default=Path('north-sea.json'))
    args = parser.parse_args()
    with TemporaryDirectory() as temp:
        build(args.cache or Path(temp), args.output)
