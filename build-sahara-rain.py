"""Create sahara-rain.json from the four Tierney et al. (2017) files.

Download tierney2017gc27.txt, tierney2017gc37.txt, tierney2017gc49.txt
and tierney2017gc68.txt to one folder from NOAA/WDS collection 21091:
https://www.ncei.noaa.gov/pub/data/paleo/contributions_by_author/tierney2017/
Pass that folder as the only argument. No curve fitting or interpolation.
Original data DOI 10.25921/fk1z-zv66. Citations and use terms in sources.html.
"""
import csv
import json
import sys
from pathlib import Path

records = []
for n in (27, 37, 49, 68):
    src = Path(sys.argv[1])/f'tierney2017gc{n}.txt'
    lines = src.read_text(encoding='latin1').splitlines()
    meta = dict(line[2:].split(': ', 1) for line in lines
                if line.startswith('# ') and ': ' in line)
    rows = csv.DictReader((s for s in lines if s and not s.startswith('#')), delimiter='\t')
    points = [[int(row[k]) for k in ('age_BP','precip','precip_1s_lower','precip_1s_upper')]
              for row in rows if int(row['age_BP']) <= 21000]
    assert all(lo <= rate <= hi for age, rate, lo, hi in points)
    records.append(dict(id=f'GC{n}', lat=float(meta['Northernmost_Latitude']),
                        lon=float(meta['Westernmost_Longitude']), samples=points))
Path('sahara-rain.json').write_text(json.dumps(records,separators=(',',':'))+'\n')
print(len(records), 'cores,', sum(len(r['samples']) for r in records), 'rainfall estimates')
