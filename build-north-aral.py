"""Trace approximately aligned August shorelines of the Small Aral Sea.
Requires Python 3, NumPy, SciPy, Pillow, and ContourPy.
Usage: python build-north-aral.py path/to/scene/folder

From NASA Earth Observatory, World of Change: Shrinking Aral Sea, 2000–2014.
https://science.nasa.gov/earth/earth-observatory/world-of-change/aral-sea/all-images/
Use the original 720 x 720 px August JPEGs archived at
https://assets.science.nasa.gov/content/dam/science/esd/eo/woc/images/aral/
with the filenames listed below. The script reads local imagery and exports
only simplified vector shorelines. Visible-band color thresholds approximate
the water boundary. Turbid water, wet sediment and narrow channels are the
largest uncertainties. Water areas from separately published annual figures
are independent of these summer snapshots.

Map registration is an approximate local fit to the public-domain Natural
Earth 1:10m North Aral Sea polygon. Dam marker near 46.10 N, 60.79 E and
Syr Darya mouth near 46.15 N, 60.87 E are provided for orientation.
"""
import sys
import hashlib
from PIL import Image
from pathlib import Path
import numpy as np
from scipy import ndimage as ndi
import contourpy,json,datetime
x0,y0,x1,y1=300,10,580,200
def rdp(poly,tol=.48):
 if len(poly)<3:return poly
 dx=poly[-1]-poly[0]
 w=poly-poly[0]
 u=np.clip(w@dx/max(1e-10,dx@dx),0,1)[:,None]*dx
 d=np.sum((w-u)**2,axis=1)
 i=np.argmax(d)
 if d[i] < tol**2:return poly[[0,-1]]
 return np.vstack((rdp(poly[:i+1],tol)[:-1],rdp(poly[i:],tol)))
def outline(mask):
 paths=contourpy.contour_generator(z=ndi.gaussian_filter(mask.astype(float),.82)).lines(.5)
 d=''
 for pts in paths:
  if len(pts)<24:continue
  simplified=rdp(pts[:-1]+[x0+.5,y0+.5])
  d+='M'+' '.join(f'{x:.1f},{y:.1f}' for x,y in simplified)+'Z'
 return d
def get(fn):
 R,G,B=np.array(Image.open(fn).crop((x0,y0,x1,y1))).astype(float).transpose(2,0,1)
 y,x=np.indices(R.shape);y+=y0;x+=x0
 # Retain dark, greenish water and sediment-rich water within likely delta reach
 water=((G-R>-2.5)&(R<141)&(G<154))|((R<67)&(G-R>-7))
 if '2005' in fn.name or '2006' in fn.name or '2002' in fn.name:
  bay=(x>432)&(x<504)&(y>105)&(y<176)&(y<163+(470-x)*.45)
  water|=bay&(R<148)&(G>R-14)&(B<109)
 labels,n=ndi.label(ndi.binary_closing(water,iterations=1),np.ones((3,3)))
 seeds=labels[np.array([117,54,99])-y0,np.array([468,422,358])-x0]
 mask=np.isin(labels,seeds[seeds!=0])
 mask=ndi.binary_fill_holes(mask)
 yy,xx=np.where(mask)
 d=outline(mask)
 area=mask.sum()*.36
 print(fn.name[12:16], 'bbox',x0+min(xx),x0+max(xx),y0+min(yy),y0+max(yy), 'km2',round(area),'paths',d.count('M'))
 return d
scenes={
    'aralsea_tmo_2000238.jpg': '6f6576c802f0397c8c10350fc899ed701c0dd1d135f27e9160352ef1ba275355',
    'aralsea_tmo_2001227.jpg': 'b0e5f03d7475d7f4b047ab4486aac20ffe97621722f3adcd7187edd3f25264a5',
    'aralsea_tmo_2002232.jpg': '0d76571d1477a18833229557cece79726300730834ba22e3cc81cf4e08c61e4d',
    'aralsea_tmo_2003224.jpg': '3266c8fd48f2551b4ee1c03adab40571f391481418c3a98a9229cc908284b8a9',
    'aralsea_tmo_2004229.jpg': '8c12aca43fa0965af8a7e4b8b537636bb16739cc73a9722faf6887cd76deb4de',
    'aralsea_tmo_2005224.jpg': '3471a17730a55ee05837de2e97f582e4422ae9b4f8f7677f9bc13e3867d37133',
    'aralsea_tmo_2006227.jpg': '40a6f6f5b25e0d59898a1435b256b42a97b5e80d089043b2601b7c48a12dfe04',
    'aralsea_tmo_2007228.jpg': '1559236b7489ffcf48d67cd7a349d158ebe90f2b15b84d5579bd0f810ea385f2',
    'aralsea_tmo_2008231.jpg': 'f5bbbf4a56fc451a3d54dbd38a5060efe47c6fd316f5da68733f617f171ac8b5',
    'aralsea_tmo_2009228.jpg': 'd9ee37cc83ea53ae53ffe6a5b4cca97cbd7b38afcef2fa378607435ece41c7a7',
    'aralsea_tmo_2010238.jpg': '391f8cc8f5144e8b4e4dd7be95dcf3bcbee19e0e5f523f8535ecd2c9c5ea0741',
    'aralsea_tmo_2011227.jpg': 'b2514e31dd3b42ef4efadccd71cd037d29b26b0ca42d91154e5a733f1330b730',
    'aralsea_tmo_2012232.jpg': 'f738a9b44c2d8519ecfd3e6e5a395a0ea58a97165b0c665733c782f96ded429f',
    'aralsea_tmo_2013237.jpg': '002e9db7a1a7b947e069350abd325eb674ae63d8e3971ac28db2b1b7f80c4f55',
    'aralsea_tmo_2014231.jpg': 'f2cb300c2ffa05ba7fe19c950aee9c007742b751db1b5c4ce1d0ca32069c25ea',
 }
folder=Path(sys.argv[1] if len(sys.argv)>1 else ".")
Y=[folder/f if (folder/f).exists() else folder/(f.split('_')[-1][:4]+'.jpg') for f in scenes]
for name,f in zip(scenes,Y):
 if hashlib.sha256(f.read_bytes()).hexdigest()!=scenes[name]: 
  print('Warning: source image SHA-256 differs from reference for',f,file=sys.stderr)

paths=[get(f) for f in Y]
dates=[datetime.datetime.strptime(f.stem[-7:],'%Y%j').date().isoformat() for f in map(Path,scenes)]
m={'source':'NASA Earth Observatory, World of Change: Shrinking Aral Sea, Terra/MODIS August scenes 2000–2014.','url':'https://science.nasa.gov/earth/earth-observatory/world-of-change/aral-sea/all-images/','method':'Approximate August water edges traced from visible color, smoothed and simplified. Turbid shallow channels and marginal wetlands are uncertain. Single-date image areas can differ from reported annual figures.','viewBox':[300,10,280,190],'dam':[444,171],'river':[455,159],'dates':dates,'paths':paths,'registration':'NASA 720px scene coordinates, x east and y south, north tilted about 3 degrees west. A local fit to Natural Earth North Aral suggests x ≈ 342.67 + 128.74(lon−60) − 9.17(lat−46), y ≈ 192.86 − 5.46(lon−60) − 183.92(lat−46). Dam and river markers approximate.'}
Path('north-aral.json').write_text(json.dumps(m,separators=(',',':'),ensure_ascii=False)+'\n')
