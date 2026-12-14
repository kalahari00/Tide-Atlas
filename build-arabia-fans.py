"""Arabian alluvial study areas. Pass a directory with N00E030 and
N30E030 .earth_gebco_01m_p.jp2 files, from GMT. Uses GDAL, NumPy,
SciPy and contourpy. GEBCO Compilation Group, GEBCO 2025 Grid.
https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29

These are visual search windows, NOT interpreted geological units or
traced borders. Tide Atlas chooses approximate axes (degrees), widths
(km), local relief cutoffs and smoothing. See sources.html#drylands.
"""
import sys
import json
from pathlib import Path
import numpy as np
from osgeo import gdal
from scipy import ndimage as ndi
import contourpy

gdal.UseExceptions()
folder = Path(sys.argv[1])
def tile(lat):
    return gdal.Open(str(folder / f'N{lat:02d}E030.earth_gebco_01m_p.jp2'))
z = np.vstack([tile(30).ReadAsArray(600,1680,1200,120),
               tile(0).ReadAsArray(600,0,1200,960)]).astype(float)
x = 40 + (np.arange(1200)+.5)/60
y = 32 - (np.arange(1080)+.5)/60
X, Y = np.meshgrid(x,y)
base = ndi.gaussian_filter(z, 1.6)
relief = ndi.maximum_filter(base,15)-ndi.minimum_filter(base,15)
out = {}
def zone(key, axes, limit, lo=5, hi=1500):
    mask = np.zeros_like(z, dtype=bool)
    for axis in axes:
        for (a,b,w),(c,d,r) in zip(axis, axis[1:]):
            u, v = 102*(X-a), 111*(Y-b)
            m,n = 102*(c-a),111*(d-b)
            t = np.clip((u*m+v*n)/(m*m+n*n),0,1)
            mask |= (u-t*m)**2 + (v-t*n)**2 <= (w+t*(r-w))**2
    if key=='hadramawt':
        # Valley floor relief relative to a local low point.
        mask &= z <= ndi.minimum_filter(z,9) + 42
    else:
        mask &= relief < limit
    mask &= (base>=lo)&(base<hi)&(z>0)
    f = ndi.gaussian_filter(mask.astype(float),2 if key=='hadramawt' else 4)
    f[[0,-1],:]=0
    f[:,[0,-1]]=0
    rings=[]
    for line in contourpy.contour_generator(x=x,y=y,z=f).lines(.22 if key=='hadramawt' else .45):
        a,b = line.T
        if abs(a@np.roll(b,1)-b@np.roll(a,1))<.012:continue
        rings.append(line[::2].round(3).tolist())
    assert rings
    out[key]=rings

# Cones widen down-gradient. Other windows follow approximate valley axes.
zone('batin', [[(45.94,28.42,6),(46.65,29.27,69),(47.26,29.86,79)]], 92, 7, 380)
zone('sahba', [[(47.0,24.1,8),(49.05,24.14,13),(50.32,24.14,78),(50.69,23.87,55)]], 99, 17, 590)
zone('dawasir', [[(43.6,20.5,10),(45.58,20.46,18),(46.87,20.63,21),
                   (47.74,21.34,41),(48.35,22.23,66),(49.37,22.68,78),(50.7,23.1,59)],
                 [(43.55,19.47,9),(43.66,20.02,14),(45.58,20.46,18)]], 145, 50, 1120)
zone('najran', [[(44.17,17.51,9),(44.76,17.62,29),(45.78,17.88,45),(46.27,18.37,27)]], 156, 470, 1440)
zone('nejd', [[(52.14,18.92,24),(53.36,19.09,56),(54.9,19.33,33)],
              [(52.8,18.15,11),(53.4,19.2,31)],[(54,18.1,10),(54.03,19.2,31)]], 134, 70, 500)
zone('hajar', [[(57.51,22.52,15),(57.49,21.68,76),(57.23,21.04,34)],
               [(56.6,23.5,18),(55.67,22.6,48)]], 119, 60, 380)
zone('hadramawt', [[(47.32,15.65,16),(48.6,15.95,18),(49.45,16.03,17),(50.2,15.4,18)],
                    [(48.39,16.52,12),(48.64,15.94,16)]], 0, 50, 930)
Path('arabia-fans.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
