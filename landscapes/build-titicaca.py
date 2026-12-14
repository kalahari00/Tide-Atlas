#!/usr/bin/env python3
"""Reproduce the Lake Titicaca data table with the Python 3 standard library.

The source is Stéphane Guédron (2023), Data base Lake Titicaca lake level,
Mendeley Data version 1, https://doi.org/10.17632/9fkdt5j35v.1, CC BY 4.0
(https://creativecommons.org/licenses/by/4.0/). See TITICACA.md for changes.
Run python3 build-titicaca.py or supply a local Mendeley .zip or .xlsx file.
"""
import argparse
import csv
import hashlib
from io import BytesIO
import json
from pathlib import Path
from urllib.error import URLError
from urllib.request import urlopen
import shutil
import subprocess
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ARCHIVE = 'https://data.mendeley.com/public-api/zip/9fkdt5j35v/download/1'
SHA256 = '8d68ed0f372780dc48856111aca8292081f34cafc59538c681eaf689490c9fa3'
NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'


def workbook(path):
    if path:
        raw = path.read_bytes()
    else:
        try:
            with urlopen(ARCHIVE, timeout=60) as response:
                raw = response.read()
        except URLError:
            # Some installations require the system HTTP client for redirects.
            curl = shutil.which('curl')
            if not curl:
                raise SystemExit('Download the Mendeley archive and pass its path as an argument.')
            raw = subprocess.check_output([curl, '-fsSL', '--max-time', '60', ARCHIVE])
    with ZipFile(BytesIO(raw)) as archive:
        candidates = [n for n in archive.namelist() if n.lower().endswith('.xlsx')]
        if candidates:
            if len(candidates) != 1:
                raise ValueError('Expected a single source workbook')
            raw = archive.read(candidates[0])
    if hashlib.sha256(raw).hexdigest() != SHA256:
        raise ValueError('Source differs from the published version 1 workbook')
    return raw


def rows(raw):
    # The verified workbook uses sheet2 for "Lake Titicaca water level".
    with ZipFile(BytesIO(raw)) as book:
        sheet = ET.fromstring(book.read('xl/worksheets/sheet2.xml'))
    points = []
    for row in sheet.iter(NS + 'row'):
        index = int(row.get('r'))
        if index < 9:
            continue
        values = {cell.get('r')[0]: cell.findtext(NS + 'v')
                  for cell in row.findall(NS + 'c')}
        if not values.get('A'):
            continue
        year = int(values['A'])
        # B is the combined model, D/E its published upper/lower envelope.
        mean, low, high = [float(values[col]) for col in 'BED']
        age = 1950 - year
        if not (low <= mean <= high) or (points and age <= points[-1][0]):
            raise ValueError('Invalid source row %s' % index)
        points.append([age, round(mean, 2), round(low, 2), round(high, 2), year])
    if len(points) != 78 or points[0][0] != 50 or points[-1][0] != 7950:
        raise ValueError('Unexpected chronology')
    # Preserve the core hiatus without generating any intermediate values.
    if not any(a[0] == 4350 and b[0] == 5950 for a, b in zip(points, points[1:])):
        raise ValueError('Expected the 2400–4000 BCE gap')
    return points


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', nargs='?', type=Path, help='Mendeley ZIP or XLSX')
    parser.add_argument('--out', type=Path, default=Path('.'), help='Output directory')
    parser.add_argument('--json-only', action='store_true', help='Skip the CSV copy')
    args = parser.parse_args()
    points = rows(workbook(args.source))
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / 'titicaca-data.json').write_text(json.dumps(points), encoding='utf-8')
    if not args.json_only:
        with (args.out / 'titicaca-data.csv').open('w', newline='', encoding='utf-8') as stream:
            writer = csv.writer(stream)
            writer.writerow(['ageBP_approx', 'average_m', 'low_m', 'high_m', 'year_signed'])
            writer.writerows(points)
    print('Verified the source workbook and saved 78 Titicaca lake-level estimates.')


if __name__ == '__main__':
    main()
