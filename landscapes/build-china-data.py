"""Rebuild Tide Atlas's northern China layers with Python 3 and curl.

Run python build-china-data.py to fetch the three PANGAEA tables or pass
--source DIR with the original 860072.tsv, 905823.tsv, 905824.tsv.
Only the filtered, grouped result is written. No archaeological coordinates
are exported. Source credits and licenses are included in the JSON.
"""
import argparse
import csv
from collections import Counter, defaultdict
from hashlib import sha256
import io
import json
from pathlib import Path
import subprocess

# Hash the TSV payload separately so changes to contact metadata do not affect it.
hashes = {
    860072: 'c78e434af41e4d334ab03b8d67fd58f6455c5b737350670d6ebd2ce3f8b6894c',
    905823: 'e06ed87f38d85744e1ad20cd1cdc75fe7da0a1124c326ae635c18cf57bf145cb',
    905824: '5c4a461d4eda994b2d2f44b0a55f9565c04f297794671c317ca210b517463d1b',
}
doi = 'https://doi.org/10.1594/PANGAEA.'
credits = [
    dict(citation='Hosner, Dominic; Wagner, Mayke; Tarasov, Pavel E; Chen, Xiaocheng; Leipe, Christian (2016): Archaeological sites in China during the Neolithic and Bronze Age [dataset]. PANGAEA.',
         url=doi+'860072', paper='https://doi.org/10.1177/0959683616641743',
         license='https://creativecommons.org/licenses/by/3.0/',
         changes='Northern China subset. Grouped published age ranges and counted site records per quarter-degree cell.'),
    dict(citation='Han, Zhiyong (2019): OSL dating of beach ridges of Dali Lake and reconstruction of hydrological parameters [dataset publication series]. PANGAEA.',
         url=doi+'905825', paper='https://doi.org/10.1002/jqs.3195',
         tables=[doi+'905823',doi+'905824'],
         license='https://creativecommons.org/licenses/by/4.0/',
         changes='Joined the two Han (2019) tables by ridge ID, converted ka to years and calculated heights above the study reference lake.'),
]

def table(key, source):
    if source:
        raw = (source / f'{key}.tsv').read_bytes()
    else:
        raw = subprocess.check_output([
            'curl','--fail','--silent','--show-error','--location','--retry','2',
            '--max-time','90', f'https://doi.pangaea.de/10.1594/PANGAEA.{key}?format=textfile'])
    meta, text = raw.decode('utf-8-sig').replace('\r\n','\n').split('*/\n',1)
    text = text.strip()
    if credits[0 if key==860072 else 1]['license'] not in meta:
        raise ValueError(f'Check license on {key}')
    if sha256(text.encode()).hexdigest()!=hashes[key]:
        raise ValueError(f'Review changed data for {key}')
    return csv.DictReader(io.StringIO(text),delimiter='\t',quoting=csv.QUOTE_NONE)

def years(ka):
    return round(float(ka) * 1000)

def sites(records):
    west, south, step, cols, rows = 110, 34, .25, 52, 48
    by_range = defaultdict(Counter)
    catalog = defaultdict(Counter)
    names, volumes = set(), set()
    for rec in records:
        lon, lat = float(rec['Longitude']), float(rec['Latitude'])
        if not (west<=lon<123 and south<=lat<46):
            continue
        i, j = int((lon-west)/step), int((lat-south)/step)
        older, younger = years(rec['Age max [ka]']), years(rec['Age dated min [ka]'])
        assert older>=younger and rec['Site'] not in names
        names.add(rec['Site'])
        volumes.add(rec['Volume'])
        by_range[older,younger][j*cols+i] += 1
        catalog[rec["Cult age"],older,younger,rec["Volume"],rec["Page(s)"]][j*cols+i] += 1
    groups = [[old,young,[n for pair in sorted(counts.items()) for n in pair]]
              for (old,young),counts in sorted(by_range.items(), reverse=True)]
    assert len(groups)==39 and len(names)==26674 and len(volumes)==12
    assert sum(sum(flat[1::2]) for _,_,flat in groups)==len(names)
    grid = dict(west=west, south=south, step=step, cols=cols, rows=rows, count=len(names),
                older=max(t[0] for t in groups), younger=min(t[1] for t in groups),
                volumes=sorted(volumes))
    details = [[name,old,young,volume,page,[n for pair in sorted(counts.items()) for n in pair]]
               for (name,old,young,volume,page),counts in sorted(catalog.items())]
    return grid,groups,details

def lake(levels,dates):
    heights = {rec['Site']:rec for rec in levels}
    dates = {rec['Site']:rec for rec in dates}
    assert len(dates)==13 and set(heights)-{'Modern Lake'}==set(dates)
    zero = float(heights['Modern Lake']['Elevation [m a.s.l.]'])
    out = []
    for name, rec in heights.items():
        d = dates.get(name)
        corrected = bool(d and d['Age dated [ka] (calibrated for inundation)'])
        method = '(calibrated for inundation)' if corrected else '(for measured water content)'
        age = years(d['Age dated [ka] '+method]) if d else 0
        err = years(d['Age e [±] '+method]) if d else None
        z = float(rec['Elevation [m a.s.l.]'])
        out.append(dict(lon=float(rec['Longitude']) if d else None,lat=float(rec['Latitude']) if d else None,
                        id=name if d else 'modern',age=age,error=err,
                        elevation=z,rise=round(z-zero,1),
                        area=float(rec['Lake area [km**2]']),areaError=float(rec['Lake area std dev [±]']),
                        volume=float(rec['Lake vol [km**3]']),volumeError=float(rec['Lake vol std dev [±]']),
                        corrected=corrected))
    return sorted(out,key=lambda r:-r['age'])

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--source',type=Path)
    p.add_argument('--out',type=Path,default=Path('china-data.json'))
    args=p.parse_args()
    grid,groups,details = sites(table(860072,args.source))
    dali = lake(table(905823,args.source),table(905824,args.source))
    notes = {
        'details':'[published cultural category, older BP, younger BP, atlas volume, pages, [cell, count, ...]]. Aggregated within cells. Source PANGAEA.860072.',
        'groups':'[older BP, younger BP, [cell, count, ...]]. Both limits included. South-west cell 0, eastward then northward. Counts are per cell, whose area varies with latitude.',
        'sites':'Published cultural ranges can span millennia. Counts indicate possible overlap, not simultaneous occupations, dated people, population size or routes. Coverage varies with surveys. Absence of records is inconclusive. Some IDs share mapped locations.',
        'dali':'OSL ages and reported age errors in years. Uses inundation-corrected ages where available, otherwise ages for measured water content. Elevations in metres above sea level, rise in metres above the 1,226 m modern study reference, area in km² and volume in km³ with respective standard deviations. Age 0 marks that reference. R10 and R12 share a central age. Use separate points.'
    }
    payload = json.dumps(dict(grid=grid,groups=groups,details=details,dali=dali,credits=credits,notes=notes),
                         ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n'
    assert len(payload.encode()) < 200000
    args.out.write_text(payload,encoding='utf-8')
    print(grid['count'],'regional records in',len(groups),'age ranges,',len(dali)-1,'dated beach ridges')

if __name__=='__main__':
    main()
