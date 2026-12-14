"""Build a half-degree map of NERD catalogue coverage for Türkiye.

Python 3, no dependencies. From the Tide Atlas directory, run
    python build-anatolia-dates.py path/to/nerd.csv
Without a path the script downloads the pinned v6.0 UTF-8 CSV.

Data adapted from A. Palmisano, A. Bevan, D. Lawrence & S. Shennan
(2022), NERD (Near East Radiocarbon Dates), v6.0 (23 September).
https://doi.org/10.5281/zenodo.7107507 · https://doi.org/10.5334/joad.90
Creative Commons Attribution 4.0 · https://creativecommons.org/licenses/by/4.0/
Country selection, 0.5-degree cell counts and raw age bins by Tide Atlas.
No individual site coordinates, dates, names or identifiers are exported.

Conventional radiocarbon ages (CRA) are NOT calibrated calendar years.
These bins summarize the reported central laboratory ages only. They do
not propagate laboratory errors or model calendar occupation intervals.
Retain every row for coverage, including catalogue warning flags. Some
rows can describe duplicate determinations. SiteIDs can occur in several
age bins, so site counts are not additive across age bins.
"""
import csv
import hashlib
import io
import json
import math
from collections import defaultdict
from pathlib import Path
import sys
from urllib.request import urlopen

URL = 'https://raw.githubusercontent.com/apalmisano82/NERD/v6.0/nerd.csv'
SHA = '542ebb707b794c3da36450ea7741606063130394e57782ef3f5ea8f0667ff20c'


def aggregate(data):
    if hashlib.sha256(data).hexdigest() != SHA:
        raise ValueError('Expected the unmodified v6.0 nerd.csv. See ' + URL)
    source = csv.DictReader(io.StringIO(data.decode('utf-8-sig')))
    rows = [r for r in source if r['Country'] == 'TR']
    def counts(records):
        return dict(sites=len({r['SiteID'] for r in records}),
                    dates=len(records),
                    flagged=sum(bool(r['Problems'].strip()) for r in records))

    def center(degrees):
        return math.floor(2 * float(degrees)) / 2 + 0.25

    groups = defaultdict(list)
    for r in rows:
        assert r['SiteID'] and r['DateID']
        groups[center(r['Longitude']), center(r['Latitude'])].append(r)
    cells = []
    for (x, y), block in sorted(groups.items()):
        bins = defaultdict(list)
        for r in block:
            bins[math.floor(float(r['CRA']) / 1000) * 1000].append(r)
        ages = [[start, counts(group)['sites'], len(group)]
                for start, group in sorted(bins.items())]
        cells.append(dict(lon=x, lat=y, **counts(block), bins=ages))
    result = dict(source='https://doi.org/10.5281/zenodo.7107507',
                  license='https://creativecommons.org/licenses/by/4.0/',
                  credit='Palmisano, Bevan, Lawrence & Shennan (2022), NERD v6.0. Türkiye subset and grid by Tide Atlas.',
                  units='Uncalibrated radiocarbon BP. Each nonempty bin gives [inclusive lower age, distinct site IDs, catalogue rows] for 1000 years. Includes flagged rows. A site may occur in multiple bins.',
                  degrees=0.5, **counts(rows), cells=cells)
    assert counts(rows) == dict(sites=144, dates=2902, flagged=134)
    assert len(cells) == 80
    for key in ('sites', 'dates', 'flagged'):
        assert sum(cell[key] for cell in cells) == result[key]
    assert all(sum(n for _, _, n in c['bins']) == c['dates'] for c in cells)
    return result


if __name__ == '__main__':
    if len(sys.argv) > 1:
        payload = Path(sys.argv[1]).read_bytes()
    else:
        with urlopen(URL, timeout=60) as stream:
            payload = stream.read()
    out = aggregate(payload)
    Path('anatolia-dates.json').write_text(
        json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n',
        encoding='utf-8')
