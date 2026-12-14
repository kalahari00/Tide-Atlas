"""Build the South Asia and Anatolia layers. Run from the Tide Atlas root:
python build-regional-rivers.py indus TILE_DIR ne_10m_rivers_lake_centerlines.shp
python build-regional-rivers.py anatolia TILE_DIR ne_10m_rivers_lake_centerlines.shp

Dependencies and source terms as for build-sahara-network.py. Input tiles
are GEBCO 2025 via GMT earth_gebco_01m_p. South Asia uses N00/N30 E060/E090,
Anatolia uses N30 E000/E030. Modern reference layer from Natural Earth
1:10m Rivers and Lake Centerlines v5.0.0 (public domain). The relief paths
are an exercise in flow accumulation. They do not date subsurface channels,
predict discharge, locate ancient river mouths, or correct modern dams.
"""
import importlib.util
import json
import sys
from pathlib import Path
import numpy as np
from osgeo import ogr, gdal
from PIL import Image

spec=importlib.util.spec_from_file_location('runoff','build-sahara-network.py')
model=importlib.util.module_from_spec(spec)
spec.loader.exec_module(model)
gdal.UseExceptions()
ogr.UseExceptions()

def region(key):
    global W,H,X,Y,limit,main
    X,Y,right,bottom,limit,main={
        'indus':(61,39,98,4,1600,14000),
        'anatolia':(24,44,47,34,600,5200)
    }[key]
    W,H=(right-X)*60,(Y-bottom)*60
    model.W,model.H,model.WEST,model.NORTH=W,H,X,Y
    model.DX=np.cos(np.deg2rad(Y-(np.arange(H)+.5)/60))

def heights(folder):
    z=np.empty((H,W),np.int16)
    sea=np.empty((H,W),bool)
    for j in range((Y-H//60)//30,(Y-1)//30+1):
        for i in range(X//30,(X+W//60-1)//30+1):
            tile=gdal.Open(str(folder/f'N{j*30:02d}E{i*30:03d}.earth_gebco_01m_p.jp2'))
            x,y=(i*30-X)*60,(Y-j*30-30)*60
            l,t,r,b=max(x,0),max(y,0),min(x+1800,W),min(y+1800,H)
            z[t:b,l:r]=tile.ReadAsArray(l-x,t-y,r-l,b-t)
            num=(2-j)*12+6+i
            mask=np.asarray(Image.open(f'maps/{num}d.webp'))[...,1]
            sea[t:b,l:r]=mask[t-y:b-y,l-x:r-x]<=181
    return z,sea

def drainage(z,sea):
    nxt,area=model.route(z,sea)
    ok=((area>=limit)&~sea.ravel()&(nxt>=0))
    nxt=np.where(ok,nxt,-1)
    # Discard tiny initial spurs before splitting trunks at confluences.
    degree=np.bincount(nxt[ok],minlength=len(nxt))
    for p in np.flatnonzero(ok & (degree==0)):
        path=[]
        while ok[p] and degree[p]<2:
            path.append(p)
            p=nxt[p]
        if len(path)<(12 if ok[p] else 20):
            ok[path]=False
    output={}
    degree=np.bincount(nxt[ok],minlength=len(nxt))
    for key,mask in [('major',ok&(area>=main)),('minor',ok&(area<main))]:
        lines=output[key]=[]
        incoming=np.bincount(nxt[mask],minlength=len(nxt))
        for p in np.flatnonzero(mask&((degree!=1)|(incoming!=1))):
            path=[p]
            while mask[p]:
                p=nxt[p]
                path.append(p)
                if degree[p]!=1: break
            lines.append(model.polyline(path))
    return output

def reference(path):
    data=ogr.Open(path)
    layer=data.GetLayer(0)
    a,b,c,d=X,Y-H/60,X+W/60,Y
    layer.SetSpatialFilterRect(a,b,c,d)
    box=ogr.CreateGeometryFromWkt(f'POLYGON (({a} {b},{c} {b},{c} {d},{a} {d},{a} {b}))')
    records=[]
    def save(geom):
        if geom.IsEmpty():return
        if geom.GetGeometryName()=='LINESTRING':
            xy=[[round(x,3),round(y,3)] for x,y,*_ in geom.Simplify(.006).GetPoints()]
            if len(xy)>1:records.append(xy)
        else:
            for i in range(geom.GetGeometryCount()):save(geom.GetGeometryRef(i))
    for feature in layer:
        save(feature.GetGeometryRef().Intersection(box))
    return records

if __name__=='__main__':
    key,folder,shape=sys.argv[1:]
    region(key)
    output=drainage(*heights(Path(folder)))
    output['modern']=reference(shape)
    Path(key+'-network.json').write_text(json.dumps(output,separators=(',',':'))+'\n')
    print(key,{k:len(v) for k,v in output.items()})
