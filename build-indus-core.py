"""Extract the published Arabian Sea oxygen isotope record for the Indus map.

Run python build-indus-core.py staubwasser2003-noaa.txt in the output directory.
Obtain the NOAA file from
https://www.ncei.noaa.gov/pub/data/paleo/contributions_by_author/staubwasser2003/staubwasser2003-noaa.txt
Staubwasser et al. (2003), NOAA/WDS study 2606, doi:10.25921/s962-f780.
Ages and 210-year averages follow the original archive. No recalibration.
"""
import csv
import json
import sys
from pathlib import Path

lines = Path(sys.argv[1]).read_text(encoding="utf8").splitlines()
meta = dict(s[2:].strip().split(": ", 1) for s in lines if s.startswith("# ") and ": " in s.strip())
assert meta["Dataset_DOI"] == "10.25921/s962-f780"
rows = csv.DictReader((s for s in lines if s and not s.startswith("#")), delimiter="\t")
samples = []
average = []
for row in rows:
    age = int(row["age_calBP"])
    # The atlas stops at 0 BP. Retain all measured samples in the plotted range.
    if age < 0:
        continue
    if row["d18O-g.ruber"] not in ("", "NA", "-9999"):
        samples.append([age, float(row["d18O-g.ruber"])])
    if row["d18O-210yr"] not in ("", "NA", "-9999"):
        point = [age, float(row["d18O-210yr"]), int(row["num.samples"])]
        # Some identical running means occur more than once at the same modeled age.
        if not average or point != average[-1]:
            average.append(point)

assert all(a[0] <= b[0] for a, b in zip(samples, samples[1:]))
assert all(a[0] < b[0] for a, b in zip(average, average[1:]))
data = dict(id=meta["Site_Name"], lat=float(meta["Northernmost_Latitude"]),
            lon=float(meta["Easternmost_Longitude"]), doi=meta["Dataset_DOI"],
            samples=samples, average=average)
Path("indus-core.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
print(len(samples), "measurements,", len(average), "published running means")
