"""Rebuild a quarter-degree grid from the 2025 LuwianSiteAtlas archive.

Run with Python 3 in the website directory:
    python build-anatolia-bronze.py
or pass the directory containing the original sites.csv and site_period.csv:
    python build-anatolia-bronze.py /path/to/records

Source data under Creative Commons Attribution 4.0 International:
Zangger, E. & Aşınmaz, A. (2025). LuwianSiteAtlas: A Spatial and
Interoperable Dataset of Bronze Age Settlements in Western Anatolia.
Zenodo. https://doi.org/10.5281/zenodo.17128262
https://creativecommons.org/licenses/by/4.0/

Cite also Aşınmaz, A., Mutlu, S. & Zangger, E. (2025). An interoperable
catalogue of Middle and Late Bronze Age settlements in western Anatolia
(c. 2000–1200 BCE). Scientific Data 12, 1804.
https://doi.org/10.1038/s41597-025-06241-9
The article is a reference only. All input data come from Zenodo.

Tide Atlas grouped WGS 84 points, standardized unambiguous phase labels,
and counted distinct site IDs. The grid keeps the full catalogue footprint,
including parts of Thrace and the eastern Aegean islands. Phase labels
summarize reported evidence at a site. A site in both phases need not have
been continuously occupied. No site names, coordinates or IDs are exported.
"""
from collections import defaultdict
import csv
import hashlib
import io
import json
import math
from pathlib import Path
import sys
from urllib.request import urlopen

BASE = 'https://zenodo.org/api/records/17128262/files/{}/content'
SHA256 = {
    'sites.csv': 'fcca0c20ed1860a0fc11d5560163942a9f15830dcc8cde702f970225774fb336',
    'site_period.csv': 'fe2daf03efaa4079745fe9c5e8cfd5ef98a41603e5ba3ed93d2a5e155e69e7de',
}


def read_csv(name, directory):
    if directory is None:
        with urlopen(BASE.format(name), timeout=90) as stream:
            data = stream.read()
    else:
        data = (Path(directory) / name).read_bytes()
    if hashlib.sha256(data).hexdigest() != SHA256[name]:
        raise ValueError('Unexpected ' + name + '. Use Zenodo record 17128262.')
    return csv.DictReader(io.StringIO(data.decode('utf-8-sig')))


def center(degrees):
    return math.floor(4 * float(degrees)) / 4 + 0.125


def aggregate(directory=None):
    groups = defaultdict(set)
    sites = set()
    for row in read_csv('sites.csv', directory):
        sid = row['id']
        assert sid and sid not in sites
        sites.add(sid)
        cell = center(row['longitude']), center(row['latitude'])
        groups[cell].add(sid)

    mba, lba, blank = set(), set(), set()
    for row in read_csv('site_period.csv', directory):
        sid = row['site_number']
        assert sid in sites
        # Some rows have no period_id. Parse explicit tokens, including
        # 'MBA LBA', 'LBA Byz', 'EBA LBA', 'LBA;', 'MBA.' and 'LBA.'.
        # Exclude 'MBA(?)'. An empty label leaves the site unassigned.
        tags = row['period_name'].strip().rstrip('.;').split()
        if 'MBA' in tags:
            mba.add(sid)
        if 'LBA' in tags:
            lba.add(sid)
        if not tags:
            blank.add(sid)
    assert sites - mba - lba == blank

    def counts(ids):
        return dict(sites=len(ids), mba=len(ids & mba), lba=len(ids & lba),
                    both=len(ids & mba & lba), unassigned=len(ids - mba - lba))

    cells = [dict(lon=x, lat=y, **counts(block))
             for (x, y), block in sorted(groups.items())]
    totals = counts(sites)
    assert totals == dict(sites=483, mba=371, lba=440, both=332, unassigned=4)
    assert len(cells) == 172
    for key, value in totals.items():
        assert sum(cell[key] for cell in cells) == value
    for cell in cells:
        assert cell['sites'] == cell['mba'] + cell['lba'] - cell['both'] + cell['unassigned']

    return dict(
        source='https://doi.org/10.5281/zenodo.17128262',
        license='https://creativecommons.org/licenses/by/4.0/',
        paper='https://doi.org/10.1038/s41597-025-06241-9',
        credit='Zangger & Aşınmaz (2025), LuwianSiteAtlas. Data descriptor by Aşınmaz, Mutlu & Zangger (2025). Phase label cleanup and grid by Tide Atlas.',
        units='Distinct catalogue site IDs per 0.25° cell. Middle (mba) and Late (lba) Bronze Age counts overlap (both). Unassigned sites lack a period label. Includes Thrace and eastern Aegean islands. Phase labels give no exact occupation dates.',
        degrees=0.25, **totals, cells=cells)


if __name__ == '__main__':
    result = aggregate(sys.argv[1] if len(sys.argv) > 1 else None)
    Path('anatolia-bronze.json').write_text(
        json.dumps(result, ensure_ascii=False, separators=(',', ':')) + '\n',
        encoding='utf-8')
