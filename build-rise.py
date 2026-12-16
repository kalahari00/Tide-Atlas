"""Build the compact 0–3 m global coastal layer. See RISE.md for data and limits."""
import argparse, gzip, hashlib
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image
import rasterio

ROOT = Path(__file__).resolve().parent
W, H = 36000, 18000
SEA, WALL, SEEN, FALLBACK = 250, 255, 128, 32
HASH = 'b76fa43d97647b9046b55e5213cb11f8b7cb839dd4454c5dae8186511ace968d'


def terrain(path):
    """Use the same modern sea and inland-water masks as the existing atlas."""
    if hashlib.sha256(path.read_bytes()).hexdigest() != HASH:
        raise ValueError('Expected the original GLL_DTM_v2_220608.tif (see RISE.md)')
    world = np.full((H,W), WALL, dtype=np.uint8)
    # Centre of each 0.01-degree cell in the 1 arc minute grid.
    near = (np.arange(3000)*2+1)*3//10
    with rasterio.Env(GDAL_CACHEMAX=67000000), rasterio.open(path) as src:
        assert src.shape == (H,W) and src.nodata == -9999
        for i in range(72):
            top, left = i//12*3000, i%12*3000
            tile = np.asarray(Image.open(ROOT / 'maps' / f'{i}d.webp'))
            for dy in range(0,3000,300):
                y = top+dy
                s = world[y:y+300,left:left+3000]
                z, access = tile[near[dy:dy+300,None],near[None,:],:2].transpose(2,0,1)
                s[(access<=181)&(z!=233)] = SEA
                land = (access>181)&(z>181)&(z!=233)
                if not land.any():continue
                h = src.read(1, window=((y,y+300),(left,left+3000)))
                local = land & (h!=src.nodata) & np.isfinite(h)
                use = local & (h<=3)
                s[use] = np.ceil(np.maximum(0,h[use].astype('float64'))*10).astype('uint8')
                coarse = land & ~local & (z<=184)
                s[coarse] = FALLBACK+(z[coarse]-181)*10
            if i%12==11:print('Read through tile',i,flush=True)
    return world


def connect(world):
    """Flood from connected sea in order of increasing sill, keeping source flags."""
    height,width = world.shape
    todo = [deque() for _ in range(31)]
    a = memoryview(world.ravel())
    for start in range(0,height,200):
        rows = world[start:start+200]
        yy,xx = np.nonzero(rows < SEEN)
        yy += start
        if not len(yy):continue
        sea = np.zeros(len(yy),bool)
        for j in [-1,0,1]:
            for i in [-1,0,1]:
                if i or j:
                    sea |= world[np.clip(yy+j,0,height-1),(xx+i)%width]==SEA
        for k in (yy[sea]*width+xx[sea]).tolist():
            v=a[k]
            todo[v&31].append(k)
            a[k]=v|SEEN
    # A cell is first discovered from the smallest reachable threshold.
    # Cost of arrival is the larger of that threshold and its own elevation bin.
    for threshold,q in enumerate(todo):
        while q:
            k=q.popleft()
            x=k%width
            left=width-1 if x==0 else -1
            right=1-width if x==width-1 else 1
            for row in (k-width,k,k+width):
                if not 0<=row<len(a):continue
                for m in (row+left,row,row+right):
                    v=a[m]
                    if v<SEEN:
                        reach=max(threshold,v&31)
                        a[m]=SEEN|(v&FALLBACK)|reach
                        todo[reach].append(m)


def pack(world):
    """Sorted 0.01° addresses, one-byte category, variable-length address gaps."""
    stream=bytearray(b'TAR1')
    prev=-1
    counts=np.zeros(64,dtype=int)
    for y in range(0,H,200):
        rows=world[y:y+200].ravel()
        cells=np.flatnonzero((rows>=SEEN)&(rows<SEA))
        values=rows[cells]-SEEN
        counts+=np.bincount(values,minlength=64)
        for k,code in zip((cells+y*W).tolist(),values.tolist()):
            gap=k-prev-1
            while gap>=128:
                stream.append(128+(gap&127))
                gap>>=7
            stream.extend((gap,code))
            prev=k
    print('GLL and fallback counts by first reachable level',counts.reshape(2,-1))
    print('Total',counts.sum())
    return gzip.compress(stream,compresslevel=9,mtime=0)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('tif',type=Path)
    parser.add_argument('--out',type=Path,default=ROOT/'rise.bin.gz')
    args=parser.parse_args()
    grid=terrain(args.tif)
    connect(grid)
    data=pack(grid)
    args.out.write_bytes(data)
    print(len(data),'bytes',hashlib.sha256(data).hexdigest())
