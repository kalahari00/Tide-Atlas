#!/usr/bin/env python3
"""Extract the four Turkish ISOMED lake records from NOAA/WDS study 24450.

Run python build-anatolia-water.py [directory-containing-NOAA-text-files]
The optional directory allows offline reproduction. Without it, the script
downloads the four originals. The result is written to the current directory.

Source: Roberts, C.N. et al. (2013-07-08), NOAA/WDS Paleoclimatology,
ISOMED Mediterranean Lakes Late Quaternary Oxygen Isotope Data (Türkiye).
NOAA NCEI https://doi.org/10.25921/tqev-zn70, accessed 2026-12-13.
Synthesis: Roberts et al. (2008) https://doi.org/10.1016/j.quascirev.2008.09.005
Original studies:
  Van: Wick et al. (2003) https://doi.org/10.1191/0959683603hl653rp
  Adjusted ages: Litt et al. (2009) https://doi.org/10.1016/j.quascirev.2009.03.002
  Eski Acıgöl: Roberts et al. (2001) https://doi.org/10.1191/09596830195744
  Akgöl: Leng et al. (1999) https://doi.org/10.1023/A:1008024127346
  Gölhisar: Eastwood et al. (2007) https://doi.org/10.1002/jqs.1062

Each [age, value] is a calendar year BP and the published three-point
running mean of lake carbonate δ18O in per mil. No further smoothing,
interpolation or conversion to lake elevation or rainfall is performed.
Van uses digitized values and the preferred adjusted ages. Eski Acıgöl's
oldest ages are provisional. Akgöl has no rows between 6,381 and 9,032 BP.
"""
import json
from pathlib import Path
import sys
from urllib.request import urlopen

BASE = "https://www.ncei.noaa.gov/pub/data/paleo/paleolimnology/asia/turkey/"
FILES = {
    'van': ('van2008d18o.txt', 'age_adj', 113),
    'eski': ('eski-acigol2008d18o.txt', 'age_calBP', 167),
    'akgol': ('akgol2008d18o.txt', 'age_calBP', 77),
    'golhisar': ('golhisar2008d18o.txt', 'age_calBP', 108),
}


def extract(filename, age_column, expected):
    if len(sys.argv) > 1:
        raw = (Path(sys.argv[1]) / filename).read_bytes()
    else:
        with urlopen(BASE + filename, timeout=45) as stream:
            raw = stream.read()
    lines = [line.split() for line in raw.decode('utf-8-sig').splitlines()
             if line.strip() and not line.startswith('#')]
    header = lines.pop(0)
    age, isotope = header.index(age_column), header.index('d18O')
    pairs = [[int(row[age]), float(row[isotope])] for row in lines]
    if (len(pairs) != expected or not all(0 <= t <= 21000 and -20 < v < 20 for t, v in pairs)
            or any(b[0] <= a[0] for a, b in zip(pairs, pairs[1:]))):
        raise ValueError(f"Check source format, order and coverage for {filename}")
    return pairs


if __name__ == "__main__":
    data = {key: extract(*params) for key, params in FILES.items()}
    Path('anatolia-water.json').write_text(json.dumps(data, separators=(',', ':')) + '\n', encoding='utf-8')
