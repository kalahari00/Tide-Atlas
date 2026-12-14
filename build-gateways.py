"""Derive two regional masks using the existing atlas WebP elevation tiles.
Run in the site root with Python 3, NumPy, Pillow and SciPy.
Boundaries at each strait are model cuts, not evidence for a vanished ridge.
"""
from pathlib import Path
import numpy as np
from scipy.ndimage import label
from PIL import Image

def region(west, north, width, height):
    x, y = (west+180)*60,(90-north)*60
    grid = np.zeros((height*60,width*60,2),dtype=np.uint8)
    for row in range(y//1800,(y+height*60-1)//1800+1):
        for col in range(x//1800,(x+width*60-1)//1800+1):
            tile = np.array(Image.open('maps/%dd.webp' % (row*12+col)))
            a,b = col*1800-x,row*1800-y
            l,t,r,u = max(0,a),max(0,b),min(width*60,a+1800),min(height*60,b+1800)
            grid[t:u,l:r] = tile[t-b:u-b,l-a:r-a,:2]
    return grid[:,:,0],grid[:,:,1]

def footprint(wet, seed):
    ids,_=label(wet,np.ones((3,3)))
    assert ids[seed]
    return ids == ids[seed]

def create():
    # North of the Bosporus mouth. Only count cells connected to the deep
    # lake at each test height, including diagonal neighbors as in the atlas.
    z,spill = region(26,48,17,8)
    mask=(z<181)&(spill<=181)
    mask[408:,:197]=False
    seed=(240,480)
    avail=footprint(mask,seed)
    assert not (avail[-1].any() or avail[0].any() or avail[:,0].any() or avail[:,-1].any())
    # Byte zero outside. Within the lake, store depth to the highest pass
    # along the least obstructed path from its center (metres below present).
    depth=np.zeros(z.shape,'u1')
    for h in range(180,-1,-1):
        depth[footprint(avail&(z<=h),seed)]=181-h
    print('Black Sea, seed and cells',depth[seed],np.count_nonzero(depth))
    assert depth[seed]==181
    Image.fromarray(depth).save('black-access.png',optimize=True)
    # Western approach to Hormuz, with an imposed gate near 55.5 E.
    # Preserve the computed interior sills when seawater passes this gate.
    z,spill=region(47,31,10,8)
    mask=(z<181)&(spill<=181)
    mask[:,510:]=False
    gulf=footprint(mask,(287,440))
    assert not (gulf[-1].any() or gulf[0].any() or gulf[:,0].any())
    depth=np.where(gulf,181-spill,0).astype('u1')
    print('Gulf, seed and cells',depth[287,440],gulf.sum())
    Image.fromarray(depth).save('gulf-access.png',optimize=True)

if __name__=='__main__':
    create()
