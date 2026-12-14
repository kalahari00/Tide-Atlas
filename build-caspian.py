"""Build 30-arcsecond, north-up grayscale stage rasters, [45,35,57,49].

Source: EC JRC/Google. Global Surface Water v1.5, Landsat occurrence 1984–2024.
https://global-surface-water.appspot.com/download
Pekel et al. (2016), Nature 540, 418–422. https://doi.org/10.1038/nature20584
Main-sea target areas based on Akbari et al. (2020), Environ. Res. Lett. 15,
115002, https://doi.org/10.1088/1748-9326/abaad8 (CC BY 4.0). The same area
convention as Tide Atlas is used, A = 380000 + 7684 * (h + 26) square km.

Requirements: Python with NumPy, SciPy, Pillow, plus curl and GDAL CLI tools.
Run in a new directory. Downloaded tiles need about 400 MB.

These are connected illustrative extents, not historical shoreline surveys.
Water occurrence also varies with seasonal floods, ice cover and visibility.
No bed depths are inferred. The lagoon has a separate area scale and is
omitted from the main-sea water budget.
"""
from pathlib import Path
from heapq import heappop, heappush
import subprocess
import xml.etree.ElementTree as ET
import numpy as np
from scipy import ndimage as ndi
from PIL import Image

PPD=120
SHAPE=(14*PPD,12*PPD)
URL=('https://s3.waw4-1.cloudferro.com/swift/v1/global-surface-water/'
     'download2024/Aggregated/VER1-5/occurrence/')
def prepare():
    paths=[]
    for x in (40,50):
        for y in (40,50):
            name=f'occurrence_{x}E_{y}N_v1_5_2024.tif'
            if not Path(name).exists():
                subprocess.run(['curl','-fLsS',URL+name,'-o',name],check=True)
            paths.append(name)
    subprocess.run(['gdalbuildvrt','-overwrite','-q','-srcnodata','255','-vrtnodata','0',
                    'source.vrt',*paths],check=True)
    # Drop the display color table before float resampling.
    vrt=ET.parse('source.vrt')
    band=vrt.find('VRTRasterBand')
    if band.find('ColorTable') is not None:
        band.remove(band.find('ColorTable'))
    band.find('ColorInterp').text='Gray'
    vrt.write('gray.vrt')
    subprocess.run(['gdalwarp','-q','-overwrite','-ovr','NONE','-te','45','35','57','49',
                    '-ts','1440','1680','-srcnodata','255','-dstnodata','0','-ot',
                    'Float32','-r','average','gray.vrt','jrc.tif'],check=True)
    subprocess.run(['gdal_translate','-q','-of','ENVI','jrc.tif','jrc.bin'],check=True)

R=6371.0088
d=np.pi/180/PPD
edge=np.deg2rad(49-np.arange(SHAPE[0]+1)/PPD)
areas=R**2*d*(np.sin(edge[:-1])-np.sin(edge[1:]))
def area(m):
    return areas @ m.sum(axis=1)
def component(m,lon,lat):
    labels,count=ndi.label(m,np.ones((3,3),bool))
    key=labels[round((49-lat)*PPD),round((lon-45)*PPD)]
    assert key
    return labels==key

def grow(seed,allowed,score,first,target):
    # Expand the connected outline one cell at a time by water frequency.
    # Deep offshore water is seeded in bulk to avoid false holes from ice.
    out=np.zeros(SHAPE,'uint8')
    out[seed]=255
    h,w=SHAPE
    fringe=ndi.binary_dilation(seed,np.ones((3,3),bool)) & allowed & ~seed
    unseen=(allowed & ~seed & ~fringe).ravel()
    unseen[:w]=unseen[-w:]=False
    unseen[::w]=unseen[w-1::w]=False
    q=[]
    values=score.ravel()
    for i in np.flatnonzero(fringe):
        heappush(q,(-float(values[i]),int(i)))
    cursor=area(seed)
    for code,t in enumerate(np.linspace(first,target,255),start=1):
        while cursor<t:
            priority,k=heappop(q)
            out.flat[k]=256-code
            cursor+=areas[k//w]
            for j in (k-1,k+1,k-w,k+w,k-w-1,k-w+1,k+w-1,k+w+1):
                if unseen[j]:
                    unseen[j]=False
                    heappush(q,(-float(values[j]),j))
    return out

def build():
    occ=np.fromfile('jrc.bin','<f4').reshape(SHAPE)
    # Mark one dividing transect across the narrow strait near 52.917 E,
    # 41.07 N so the two hydrological basins are treated independently.
    occ[948:955,949:951]=0
    # Reduce the influence of small, short-lived features or bad pixels.
    score=ndi.gaussian_filter(occ,.85)
    coastdist=ndi.distance_transform_edt(occ>=15)
    score+=np.minimum(coastdist,15)*.55
    lagoon=component(occ>=50,54,41)
    lagoon_area=area(lagoon)
    print('Lagoon outline (km²)',lagoon_area)
    lag_seed=np.zeros(SHAPE,bool)
    lag_seed[np.unravel_index(np.argmax(score*lagoon),SHAPE)]=True
    lag=grow(lag_seed,lagoon,score,lagoon_area/255,lagoon_area-1e-5)
    # Keep the broader possible lagoon extent out of the main sea.
    # The thin coastal strip around the inlet is explicitly separated.
    allowed=occ>=15
    allowed[894:981,910:990]=occ[894:981,910:990]>=45
    main=component(allowed,51,42)
    assert not np.any(main & lagoon)
    # Prevent false offshore islands where visibility affected deep-water data.
    score=np.maximum(score,np.minimum(coastdist*4,100))
    seed=component((score>=99)&main,51,42)
    print('Main seed and available extent',area(seed),area(main))
    assert area(seed)<356948<380000<area(main)
    mask=grow(seed,main,score,356948,380000)
    for code in [255,192,128,64,1]:
        print('Stage',code,'main',area(mask>=code),'lagoon',area(lag>=code))
    Image.fromarray(mask).save('caspian-mask.png',optimize=True)
    Image.fromarray(lag).save('caspian-lagoon.png',optimize=True)
if __name__=='__main__':
    if not Path('jrc.bin').exists():
        prepare()
    build()
