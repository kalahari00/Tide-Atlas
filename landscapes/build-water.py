"""Build local lake experiments and generalised river lines, independent of sea level.
From landscapes/ run python build-water.py NAME SOURCE_DIR. Needs Pillow with
OpenJPEG, NumPy, SciPy, pyshp and shapely. Unzip Natural Earth 5.0.0
ne_10m_rivers_lake_centerlines and ne_10m_lakes in SOURCE_DIR (public domain).
GEBCO 2025, doi:10.5285/37c52e96-24ea-67ce-e063-7086abc05f29 via GMT
https://oceania.generic-mapping-tools.org/server/earth/earth_gebco/earth_gebco_15s_p/
Supply 10-degree pixel tiles SWcorner.earth_gebco_15s_p.jp2 for grid bounds.
Pillow shifts signed 16-bit JPEG 2000 to unsigned. Inputs are modern terrain,
including lake surfaces and modern infrastructure. The Titicaca experiment also uses measured lakebed data. Costs represent the lowest water surface giving connectivity
to the seed via eight neighbouring pixels. Inspect boundary warnings.
"""
from pathlib import Path
import sys,json,hashlib,heapq,gzip,base64
import numpy as np
from PIL import Image
import shapefile
from shapely.geometry import box,shape
name,folder=sys.argv[1],Path(sys.argv[2])
spec=json.loads(Path(name+'.json').read_text())
tiles={}
def grid(w,s,e,n):
    arr=np.empty((round((n-s)*240),round((e-w)*240)),dtype=np.int16)
    for y in range(int(s//10)*10,int(np.ceil(n)),10):
        for x in range(int(w//10)*10,int(np.ceil(e)),10):
            key=f"{'S' if y<0 else 'N'}{abs(y):02}{'W' if x<0 else 'E'}{abs(x):03}"
            src=folder/(key+'.earth_gebco_15s_p.jp2')
            tiles[key]=hashlib.sha256(src.read_bytes()).hexdigest()
            a=np.asarray(Image.open(src)).astype(np.int32)-32768
            assert a.shape==(2400,2400)
            i,j=round((x-w)*240),round((n-y-10)*240)
            x0,y0=max(i,0),max(j,0)
            x1,y1=min(i+2400,arr.shape[1]),min(j+2400,arr.shape[0])
            arr[y0:y1,x0:x1]=a[y0-j:y1-j,x0-i:x1-i]
    return arr

def flood(b):
    w,s,e,n=b['bounds']
    a=grid(w,s,e,n)
    if b.get('bathymetry'):
        # For Titicaca only, use the two Bess et al. CC0 depth rasters.
        # Run build-titicaca-bathy.py --out SOURCE_DIR/titicaca-bathy.npz.
        src=np.load(folder/b['bathymetry'])
        z=src['depth']
        assert a.shape==z.shape and abs(src['lon'][0]-w-1/480)<1e-5
        assert abs(src['lat'][0]-n+1/480)<1e-5
        wet=np.isfinite(z)
        a[wet]=np.rint(b['reference']+z[wet]).astype(np.int16)
    lo,hi=b['range']
    fill=np.full(a.shape,65535,dtype=np.uint16)
    queue=[]
    for lon,lat in b['seeds']:
        j,i=round((n-lat)*240),round((lon-w)*240)
        height=int(a[j,i])
        print(b['name'],'seed',height)
        fill[j,i]=height
        heapq.heappush(queue,(height,j,i))
    rows,cols=a.shape
    while queue:
        z,j,i=heapq.heappop(queue)
        for y in range(max(0,j-1),min(j+2,rows)):
            for x in range(max(0,i-1),min(i+2,cols)):
                if fill[y,x]!=65535: continue
                h=max(z,int(a[y,x]))
                if h<=hi:
                    fill[y,x]=h
                    heapq.heappush(queue,(h,y,x))
    wet=fill<=hi
    assert wet.any()
    edge=np.r_[fill[0],fill[-1],fill[:,0],fill[:,-1]]
    print('first edge',edge.min(),'max',hi)
    areas=np.cos(np.deg2rad(n-(np.arange(rows)+.5)/240))*(111.195/240)**2
    j,i=np.where(wet)
    top,left=j.min(),i.min()
    data=fill[top:j.max()+1,left:i.max()+1].copy()
    hist=np.bincount(fill[wet],weights=areas[j]).cumsum()
    area=np.rint(hist[np.minimum(np.arange(lo,hi+1),len(hist)-1)]).astype(int).tolist()
    print('Areas',[(v,area[v-lo]) for v in sorted(set([lo,*b['levels'],hi]))])
    data[data==65535]=0
    raw=gzip.compress(data.astype('<u2').tobytes(),compresslevel=9,mtime=0)
    print('grid KB',len(raw)//1024)
    return dict(west=w+left/240,north=n-top/240,width=data.shape[1],height=data.shape[0],
                area=area,edge=int(edge.min()),z=base64.b64encode(raw).decode())

def paths(kind,limit):
    clip=box(*spec['bounds'])
    shp=shapefile.Reader(str(folder/('ne_10m_'+kind+'.shp')))
    def parts(g):
        if g.is_empty:return
        if hasattr(g,'geoms'):
            for x in g.geoms:yield from parts(x)
        elif g.geom_type=='LineString' and g.length>limit:
            yield [[round(x,4),round(y,4)] for x,y in g.simplify(limit/12).coords]
    out=[]
    for rec in shp.iterShapeRecords(bbox=clip.bounds):
        geom=shape(rec.shape.__geo_interface__)
        if kind=='lakes':geom=geom.boundary
        out.extend(parts(clip.intersection(geom)))
    return out
step=spec.get('simplify',.06)
data=dict(basins=[flood(b) for b in spec['basins']],sourceSHA256=tiles,
          rivers=paths('rivers_lake_centerlines',step),shores=paths('lakes',step))
Path(name+'-water.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
