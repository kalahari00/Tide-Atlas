#!/usr/bin/env python3
"""Extract section 2 of Sinha et al.'s archived Timta Cave T1 oxygen isotope data.

Run python build-timta.py [timta2005.txt] to write timta.json here.
Source: Sinha, A., K. G. Cannariato, L. D. Stott, H.-C. Li, C.-F. You,
H. Cheng, R. L. Edwards and I. B. Singh (2011-06-23). NOAA/WDS
Paleoclimatology – Timta Cave, India Stalagmite Oxygen Isotope Data.
Stalagmite T1, section 2. NOAA NCEI https://doi.org/10.25921/bpbp-q022
Accessed 13 December 2026. Paper https://doi.org/10.1130/G21498.1

Keep every [modeled age in years BP, δ18O in ‰ VPDB] pair as reported.
The site's chart rounds ages to the nearest year for map selection.
"""
import json
from pathlib import Path
import sys
from urllib.request import urlopen

SOURCE = 'https://www.ncei.noaa.gov/pub/data/paleo/speleothem/asia/india/timta2005.txt'
if len(sys.argv) > 1:
    raw = Path(sys.argv[1]).read_bytes()
else:
    with urlopen(SOURCE, timeout=45) as stream:
        raw = stream.read()
lines = raw.decode('latin-1').splitlines()
start = next(i for i, line in enumerate(lines) if line.split() == ['Age(yrBP)', 'd18O(VPDB)'])
rows = [[float(age), float(v)] for age, v in (s.split() for s in lines[start+1:] if s.strip())]
assert len(rows) == 362 and all(11664 < a < 15216 and -10 < v < -4 for a, v in rows)
assert all(int(a[0]+0.5) < int(b[0]+0.5) for a, b in zip(rows, rows[1:]))
Path('timta.json').write_text(json.dumps(rows, separators=(',', ':'))+'\n', encoding='utf-8')
