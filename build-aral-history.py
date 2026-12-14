"""Rebuild the annual Aral Sea reference series and the pre-MODIS estimates.

Python 3 with numpy, scipy, Pillow and contourpy, plus gdal_translate.
Run in the atlas root with the two source tiles in a separate directory:
  python build-aral-history.py /path/to/tiles
Tiles N30E030 and N30E060 (.earth_gebco_01m_p.jp2), GEBCO Compilation Group
(2025), https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29
via https://oceania.generic-mapping-tools.org/server/earth/earth_gebco/earth_gebco_01m_p/
The relative elevation ranking uses modern relief as a spatial guide only.
Data points and derived early shorelines should not be used for navigation.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import json,runpy,subprocess,sys
import numpy as np
from scipy import ndimage as nd
from PIL import Image

# Water surface area from UNESCO, Aral Sea and the Aral Region (2020),
# SIC ICWC, Table 2.1 pp. 16–17. Multiply published thousands of km² by 1000.
# https://www.cawater-info.net/library/eng/aral-sic-icwc-2020-e.pdf#page=16
early={1960:68900,1961:68500,1962:65900,1963:64300,1964:64800,1965:62380,
       1970:58920,1971:57730,1972:56850,1973:56170,1974:56010,1975:54670,
       1980:49210,1981:48630,1982:47130,1983:46070,1984:44920,1985:43080}
large=[38560,37130,36180,35300,33670,32020,31830,31420,31310,30040,28540,26910,
       25750,24120,22930,21000,18700,17300,16400,15770,13470]
north=[2830,2810,2750,2710,2750,2730,2710,2570,2690,2750,2750,2910,3240,2090,
       2620,2550,2580,2650,2810,2860,2990,3280,3270,3290,3410,3270,3380,3420,3430,3070,3050,3130,3030]
west=[4450,4140,3960,3870,3870,3690,3670,3270,3010,2920,2710,2680]
east=[7030,4110,2780,4410,2120,2150,1510,960,3130,1250,2510,1280]
def annual(t):
    if t<1986:
        a=round(np.interp(t,list(early),list(early.values())))
        return dict(t=t,total=a,interpolated=t not in early)
    n=north[t-1986]
    s=large[t-1986] if t<2007 else west[t-2007]+east[t-2007]
    d=dict(t=t,total=s+n,north=n,south=s)
    if t>=2007: d.update(west=west[t-2007],east=east[t-2007])
    return d

def terrain(folder):
    parts=[]
    with TemporaryDirectory() as tmp:
        for x in ('030','060'):
            src=folder/('N30E'+x+'.earth_gebco_01m_p.jp2')
            dst=Path(tmp)/(x+'.bin')
            subprocess.run(['gdal_translate','-q','-of','ENVI','-ot','Int16',str(src),str(dst)],check=True)
            parts.append(np.fromfile(dst,'<i2').reshape(1800,1800))
    bed=np.hstack(parts)[720:1080,1560:2040].astype(float)
    # Local affine registration. Start with the North Aral fit, then minimize
    # clipped elevation error at the old 53.4 m perimeter across the full scene.
    y,x=np.indices((720,720))
    u=x+.5-342.13488;v=y+.5-192.55402
    sx,sy,rx,ry=130.44883,187.54071,6.27599,-4.46371
    den=sx*sy-rx*ry
    dx=(sy*u-rx*v)/den
    dy=(sx*v-ry*u)/den
    return nd.map_coordinates(bed,[119.5+60*dy,239.5+60*dx],order=1,cval=90)

def reconstruct(folder):
    helpers=runpy.run_path('build-whole-aral.py')
    stack=[np.asarray(Image.open('aral/'+str(t)+'.jpg')) for t in range(2000,2019)]
    extent=helpers['baseline'](stack)
    # Break ties in flat GEBCO cells in favor of proximity to remaining water.
    # Use observed 2000 remnants to anchor both basins in their modern hollows.
    remnant,north2000=helpers['classify'](stack[0],2000)
    y,x=np.indices(extent.shape)
    # Approximate split at the former Berg Strait.
    side=(x>318)&(y<np.interp(x,[318,351,392,429,447,478],[142,148,147,158,175,171]))
    d=nd.distance_transform_edt(~(remnant|north2000))
    rank=nd.gaussian_filter(terrain(folder),2.5)+.017*d
    rank-=np.minimum(6,nd.distance_transform_edt(extent))*.17
    rank-=nd.gaussian_filter((remnant|north2000).astype(float),4)*2.4
    rank+=np.random.default_rng(42).uniform(0,.00005,rank.shape)
    def lowest(m,km2):
        order=np.flatnonzero(m)
        n=round(km2*extent.sum()/early[1960])
        assert 0<n<=len(order)
        mask=np.zeros_like(extent)
        mask.flat[order[np.argsort(rank.flat[order])[:n]]]=True
        # Smooth small inland patches and noisy single-cell features.
        labels,count=nd.label(mask,np.ones((3,3)))
        mask &= np.bincount(labels.ravel())[labels]>=90
        return mask
    result=[]
    for t in range(1960,2019):
        row=annual(t)
        if t<2000:
            if t<1986:
                m=lowest(extent,row['total'])
            else:
                m=lowest(extent&side,row['north']) | lowest(extent&~side,row['south'])
            assert abs(m.sum()/extent.sum()*early[1960]-row['total'])<.025*row['total']
            row['path']=helpers['outline'](m)
        result.append(row)
    return result
if __name__=='__main__':
    data=reconstruct(Path(sys.argv[1]))
    Path('aral-history.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
