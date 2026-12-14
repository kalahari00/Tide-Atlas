"""Recreate whole-aral.json from the 19 August Terra/MODIS JPEGs.
Run with Python 3, Pillow, NumPy, SciPy and ContourPy in the site directory.
    python build-whole-aral.py aral
Source: NASA Earth Observatory, World of Change: Shrinking Aral Sea
https://science.nasa.gov/earth/earth-observatory/world-of-change/aral-sea/all-images/
These are approximate visible water masks for illustration, not reflectance
products. Shallow water, wet sediment and channels can be indistinguishable.
The area metric uses unsmoothed classified pixels, not the simplified paths.
"""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
import hashlib,sys,contourpy,datetime,json

def roi(poly):
    p=Image.new('1',(720,720))
    ImageDraw.Draw(p).polygon(poly,1)
    return np.array(p)

# Envelopes over the principal lake remnants, excluding the two river deltas.
southroi=roi([(89,509),(91,300),(174,189),(251,177),(253,132),(307,107),(345,160),(433,173),(433,222),(380,240),(414,318),(428,438),(380,534),(366,568),(219,575),(200,530),(114,530)])
northroi=roi([(328,138),(328,59),(388,25),(554,17),(527,98),(510,141),(492,168),(433,177),(428,146),(380,145)])
yy,xx=np.indices((720,720))
def clean(mask,n):
    # Connect one-pixel gaps, discard minor ponds and fill minor pinholes.
    mask=nd.binary_closing(mask,iterations=1)
    labels,_=nd.label(mask,np.ones((3,3)))
    sizes=np.bincount(labels.ravel()); sizes[0]=0
    large=sizes[labels]>=n
    holes,_=nd.label(~large)
    return large | (np.bincount(holes.ravel())[holes]<n)

def classify(rgb,year):
    r,g,b=rgb.astype(float).transpose(2,0,1)
    dark=((g-r>-2.5)&(r<141)&(g<154)) | ((r<67)&(g-r>-7))
    # Muddy inflow in the southeastern part of the Northern Aral.
    n=dark.copy()
    if year in (2002,2005,2006):
        delta=(xx>432)&(xx<504)&(yy>105)&(yy<176)&(yy<163+(470-xx)*.45)
        n |= delta&(r<148)&(g>r-14)&(b<109)
    north=clean(northroi&n,80)
    # The turbid East Aral can be light gray or ochre against white salt crust.
    east=(xx>259)&(yy>267)&(yy<564)
    gray=(r<178)&(g<183)&(g-r>-5)
    sediment=(r<147)&(g-r>-13)&(g-b>26)
    remnant=(xx>290)&(xx<332)&(yy<380)&(yy>291)&(r<190)&(g-r>-16)&(g-b>21)
    south=clean(southroi&(dark|(east&(gray|sediment|remnant))),180)
    return south,north

def baseline(stack):
    # Recover the 1960 reference line, which is static over the 19 frames.
    r,g,b=np.median(stack,axis=0).transpose((2,0,1))
    line=(r>217)&(g>180)&(b<190)&(r>g)&(g-b>27)&(xx>97)&(xx<625)&(yy<700)&(yy>16)
    parts,_=nd.label(~nd.binary_dilation(line,iterations=5))
    inside=(parts==parts[350,340]) | (parts==parts[95,370])
    return nd.binary_dilation(inside,iterations=5)

def simplify(poly,tol=.79):
    if len(poly)<3:return poly
    dx=poly[-1]-poly[0]
    w=poly-poly[0]
    u=np.clip(w@dx/max(1e-10,dx@dx),0,1)[:,None]*dx
    d=np.sum((w-u)**2,axis=1)
    i=np.argmax(d)
    if d[i] < tol**2:return poly[[0,-1]]
    return np.vstack((simplify(poly[:i+1],tol)[:-1],simplify(poly[i:],tol)))

def outline(mask):
    paths=contourpy.contour_generator(z=nd.gaussian_filter(mask.astype(float),.85)).lines(.5)
    return ''.join('M'+' '.join('%d,%d'%(round(x),round(y)) for x,y in simplify(pts[:-1]+.5))+'Z'
                   for pts in paths if len(pts)>=24)

scenes={
    'aralsea_tmo_2000238.jpg':'6f6576c802f0397c8c10350fc899ed701c0dd1d135f27e9160352ef1ba275355',
    'aralsea_tmo_2001227.jpg':'b0e5f03d7475d7f4b047ab4486aac20ffe97621722f3adcd7187edd3f25264a5',
    'aralsea_tmo_2002232.jpg':'0d76571d1477a18833229557cece79726300730834ba22e3cc81cf4e08c61e4d',
    'aralsea_tmo_2003224.jpg':'3266c8fd48f2551b4ee1c03adab40571f391481418c3a98a9229cc908284b8a9',
    'aralsea_tmo_2004229.jpg':'8c12aca43fa0965af8a7e4b8b537636bb16739cc73a9722faf6887cd76deb4de',
    'aralsea_tmo_2005224.jpg':'3471a17730a55ee05837de2e97f582e4422ae9b4f8f7677f9bc13e3867d37133',
    'aralsea_tmo_2006227.jpg':'40a6f6f5b25e0d59898a1435b256b42a97b5e80d089043b2601b7c48a12dfe04',
    'aralsea_tmo_2007228.jpg':'1559236b7489ffcf48d67cd7a349d158ebe90f2b15b84d5579bd0f810ea385f2',
    'aralsea_tmo_2008231.jpg':'f5bbbf4a56fc451a3d54dbd38a5060efe47c6fd316f5da68733f617f171ac8b5',
    'aralsea_tmo_2009228.jpg':'d9ee37cc83ea53ae53ffe6a5b4cca97cbd7b38afcef2fa378607435ece41c7a7',
    'aralsea_tmo_2010238.jpg':'391f8cc8f5144e8b4e4dd7be95dcf3bcbee19e0e5f523f8535ecd2c9c5ea0741',
    'aralsea_tmo_2011227.jpg':'b2514e31dd3b42ef4efadccd71cd037d29b26b0ca42d91154e5a733f1330b730',
    'aralsea_tmo_2012232.jpg':'f738a9b44c2d8519ecfd3e6e5a395a0ea58a97165b0c665733c782f96ded429f',
    'aralsea_tmo_2013237.jpg':'002e9db7a1a7b947e069350abd325eb674ae63d8e3971ac28db2b1b7f80c4f55',
    'aralsea_tmo_2014231.jpg':'f2cb300c2ffa05ba7fe19c950aee9c007742b751db1b5c4ce1d0ca32069c25ea',
    'aralsea_tmo_2015231.jpg':'4e18c81bf6a0048fe28579eb70a0aeb903742710c65b77f98544c8dfd38140dd',
    'aralsea_tmo_2016234.jpg':'27b30fcca27bf387cc6542bf5be238ccaf91adb84d4b4fd633c4de8610a26d2a',
    'aralsea_tmo_2017232.jpg':'e2924ee0c6202cfd3e6c3a50e8a6351e85eea6c058d58ad566b0eeae8f17d875',
    'aralsea_tmo_2018233.jpg':'d3bd8b72cfecacc8c6d27015eff7853a70b27673c018c2cb5ea9b418bf06ab3d',
}
def main():
    folder=Path(sys.argv[1] if len(sys.argv)>1 else 'aral')
    dates=[];stack=[]
    for name,digest in scenes.items():
        date=datetime.datetime.strptime(Path(name).stem[-7:],'%Y%j').date()
        f=folder/name
        if not f.is_file(): f=folder/(str(date.year)+'.jpg')
        assert hashlib.sha256(f.read_bytes()).hexdigest()==digest, f
        dates.append(date.isoformat())
        stack.append(np.array(Image.open(f)))
    shape=baseline(stack)
    Image.fromarray(np.uint8(shape)*255).save('1960.png')
    masks=[classify(arr,i+2000) for i,arr in enumerate(stack)]
    north=[n for s,n in masks]
    whole=[s|n for s,n in masks]
    pixels=[int(m.sum()) for m in whole]
    northPixels=[int(m.sum()) for m in north]
    scale=(50/88)**2
    data={
        'source':'NASA Earth Observatory, Terra/MODIS August images, 2000–2018',
        'url':'https://science.nasa.gov/earth/earth-observatory/world-of-change/aral-sea/all-images/',
        'method':'Approximate visible water masks from dark or green pixels and lighter turbid water in the main lake remnants. Excludes small isolated ponds. Color, wet mud and shallow water make exact limits uncertain. Areas use the 50 km / 88 px scale bar and are illustrative.',
        'dates':dates,'viewBox':[0,0,720,720],'dam':[444,171],'river':[455,159],
        'paths':[outline(m) for m in whole],
        'northPaths':[outline(m) for m in north],
        'baselinePath':outline(shape),'baselinePixels':int(shape.sum()),
        'pixels':pixels,'northPixels':northPixels,
        'areas':[round(n*scale) for n in pixels],
        'north':[round(n*scale) for n in northPixels],
    }
    print(data['areas'],data['north'])
    Path('whole-aral.json').write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False)+'\n')

if __name__=='__main__':main()
