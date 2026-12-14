#!/usr/bin/env python3
"""Rebuild the Tide Atlas regional hill shading from the GEBCO 2025 Grid.

Run with curl, Python 3, GDAL (JP2OpenJPEG), Pillow (libwebp), NumPy and SciPy.
Example: python3 build-detail.py --jobs 2
Keep source grids in a cache outside the website. Only detail/*.webp are served.

GEBCO Compilation Group (2025) GEBCO 2025 Grid, doi:10.5285/37c52e96-24ea-67ce-e063-7086abc05f29
Native pixel-registered 15 arc second grids distributed via GMT.
"""
from pathlib import Path
import argparse
import concurrent.futures as futures
import hashlib
import subprocess
import tempfile
import numpy as np
from osgeo import gdal
from PIL import Image
from scipy.ndimage import uniform_filter

ORIGINAL = (
    (40,10), (30,10), (30,20), (40,20), (50,20), (40,30), (60,20),
    (70,20), (60,10), (70,10), (70,0), (80,0), (80,10), (80,20),
    (90,20), (90,10), (90,0), (90,-10), (100,10), (100,0), (100,-10),
    (110,10), (110,0), (110,-10), (120,20), (120,30), (130,30),
    (130,40), (140,40), (120,10), (120,0), (120,-10), (110,20),
    (110,30), (140,30), (50,40),
    (40,40), (50,30), (30,30), (120,40), (140,50), (130,50),
)

BLACK_SEA = ((20,40), (30,40), (20,30))
POINTS = ORIGINAL + BLACK_SEA

def label(x,y):
    return f"{'N' if y>=0 else 'S'}{abs(y):02d}E{x:03d}"

HOSTS = ('oceania', 'europe', 'asia', 'americas')
SUFFIX = '.earth_gebco_15s_p.jp2'
URL = 'https://{}.generic-mapping-tools.org/server/earth/earth_gebco/earth_gebco_15s_p/{}'
CHECKSUM = {
    'N00E070': '24fc5f017b248a20ab8658e049c5877f073f492969cef4cb91c0b3a3b6446ef7',
    'N00E080': 'c8acd84f4e44886f4f6980c5f2016a8ce1ea4a4ec2952368744d5d28800743f3',
    'N00E090': '4306fa20eb4f0c088695380f49661fa229e79358eb44ca406941abae56c6c723',
    'N00E100': '67b2b9c7d0c840345b1ed7cbbc2155cc7230e933f5a8c31fde8e1f7218cb58e6',
    'N00E110': '60b3141e11578724f2759af1f27904442b1895018cb4989a80384cb7410291c9',
    'N00E120': '0bb84c155f27e3017a8c8744d048df8b2fda7fb4bc3e8699014669383b611dc8',
    'N10E030': 'eab67a456267a6135d16f39de8c772387bc98e3948dae8658d3d2bd49fbaf8bd',
    'N10E040': 'c8ee1aabba50ba47e384ac1158c2a94c7f99eec7ed1b7e7bff4771822d07602d',
    'N10E060': 'eb39b8706897f2e5029b812e9b37e58c5bf52933ca49e951ef230075dc5a6090',
    'N10E070': '596c1677bc63bb89ec92dc50476db647825a3e5a804078fb48642031586bb6f0',
    'N10E080': '6c60f670ab7eb57dbc7f2691d30ebb29539cf0062867a465b066ac66de0bafc8',
    'N10E090': '9c1a9aba282cb8a1fd11674b5bc70f8512a1821437b7cee2650eb055b3fc3970',
    'N10E100': 'cb38919abd4326a4bd57457c3ed88c38a9037a2ee1b8c611cf499e4af5f71392',
    'N10E110': 'bf675813575d946e8bbd58969001dcc54e69713da518ce39f7b4aab680120573',
    'N10E120': '08327d89b8faaa86f9c40c70ac637c982d6b126a6c1414949ce11e11d68d186a',
    'N20E030': 'edd5dba0c6e131b5354f3dab86346e1d7d810234a9cd8fd379325f60f24c4d81',
    'N20E040': '9d8d8047e03363918bf870394ae0ba052e2bef521cce63a64b2ac5a2b2b7fe90',
    'N20E050': '20eb4bdd9b47d4a08dc23fea9de52591072edd0e889b007c46201a3c4d0896e5',
    'N20E060': '3a81900cc75e1d6ae46c1082f04dca637e928d8e36e786ad3be310ab390be3d9',
    'N20E070': '19b7d38252ca04ab4e128d7b3db9858f50208738cbcfc3c7d9a14208fe5f25c2',
    'N20E080': 'a9421317e540b23983db5aaa66430e33e5f1a14ecd54123c1244b3b8334f88ab',
    'N20E090': 'f6d65a15211e535652c7efec6f0ff4f54983e6896a13640a089793c3e1d1a430',
    'N20E110': 'f4e32b6361a817811cb7371bc832dbecd94c0067d6bf2bddb514751549880e0d',
    'N20E120': '36db6a1d9c449eef3922b698aba19efe52bbb899a4ee442b3272f5e547869079',
    'N30E020': '9335a99b6eddf20c23f260ec525763ac092cc0e9138d34585c07a923d2914853',
    'N30E030': '8e5e6f309b5f44a9775fc5f0082c6afc12f82ee7552d7fb5991459e37b0bd9b4',
    'N30E040': 'da39d4d17e2888778e8a9c00472fcffff640c9786d3ff8761ef8f4d5b4f46fd2',
    'N30E050': 'c46a73e23802fc7d17606ecad464ca1f1e80a4bfc7f47bf091accff8f1986641',
    'N30E110': '79c1bd9709929bcdd3358f68f29199e1709df1285d1bf0dd501b9d11dfc45351',
    'N30E120': '469023546a44fb53990975d34ebdd27cb0751d7f0c5477df878d5f9688920a06',
    'N30E130': '0de44e62da4a6319e5c3aad1cab10efe646a4ae0bdc8df66cee0c3459773f871',
    'N30E140': '8bf15754ed40a5d50cb669fd60fa30d671e44fefd6c7795504de7fcae743d9ba',
    'N40E020': 'a862c1e03d787b8059e6a05753dd08052f4f481fd78623f773d89c7c425037e9',
    'N40E030': 'db29be2dd78199233f708e49ff27cdfe42c28362b1089bc8f55fb36b17c8b4ee',
    'N40E040': 'fd4f7c7702dd0444b44d16c513db2545b1c76acad7893df923b5433608079f23',
    'N40E050': 'cb28ad9f9d409267cc5874ca99b3ebc59a90f81e71e7ce37d0a8a7141448401a',
    'N40E120': '5b5561a71e947f68889867d9b4e70dc553d4b9a5f7c07171418f3bd08f8c235e',
    'N40E130': '243d1f63104ee11fc2882470f1c5fd160539dfe98e33acde62a0a47c9668cac4',
    'N40E140': 'aa3f40337978e579ade4d435d5c238775c38326e0e8d9ad913ebd672d0e7e653',
    'N50E130': 'eac528573e941921ca4b950e3be9bff328ff7ecec0d255153ac38eea68382ad5',
    'N50E140': 'ce398fa025ae8106fb37efc33399cf8e72a4c00d19ed1950077d16306dfd9a8b',
    'S10E090': '124fdb428c0ce6421fab0d3949c3bfc62190c005d646bcd26eb317198fac4c56',
    'S10E100': 'd49b985e176377fd9d487f29978466ccf0dc3a8737d72090eded36c15a469877',
    'S10E110': '5f58f0b21552e43a54a0bbb3632dad76801d461d1411162edf7a6a96eca20aac',
    'S10E120': 'c03d1780ff33b0e41a6fd2b2e3e94aacf5f9960efaee775cc1434f3d87acf94a',
}

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def download(job):
    root, key = job
    dst = root / (key + SUFFIX)
    if dst.is_file() and digest(dst)==CHECKSUM[key]:
        return key
    for host in HOSTS:
        with tempfile.NamedTemporaryFile(dir=root, delete=False) as fh:
            tmp = Path(fh.name)
        try:
            subprocess.run(['curl','--fail','--silent','--show-error','--location',
                        '--max-time','90','--output',str(tmp), URL.format(host,dst.name)],check=True)
            if digest(tmp)!=CHECKSUM[key]:
                raise ValueError('mismatched source hash')
            tmp.replace(dst)
            print(f'Downloaded {key} via {host}',flush=True)
            return key
        except (subprocess.CalledProcessError,ValueError) as e:
            print(f'Could not fetch {key} via {host}: {e}',flush=True)
        finally:
            tmp.unlink(missing_ok=True)
    raise RuntimeError(f'No verified 15 arc second source for {key}')

N = 2400
PAD = 12

def read_grid(job):
    raw, data, x, y = job
    key = label(x,y)
    gdal.UseExceptions()
    gdal.SetConfigOption('GDAL_NUM_THREADS','1')
    src = gdal.Open(str(raw / (key + SUFFIX)))
    assert (src.RasterYSize,src.RasterXSize)==(N,N)
    assert np.allclose(src.GetGeoTransform(),(x,1/240,0,y+10,0,-1/240))
    z = src.ReadAsArray()
    assert z.dtype == np.int16 and z.min()>-12000 and z.max()<9000
    np.save(data / key, z)

def padded(data,x,y):
    # Get neighboring cells for seamless slopes. At an outer edge repeat
    # the last available terrain value, never wrap to the opposite edge.
    z = np.empty((N+2*PAD, N+2*PAD),dtype='f')
    for i in (-1,0,1):
        for j in (-1,0,1):
            east,north = x+10*i,y-10*j
            path = data / (label(east,north)+'.npy')
            # Retain the original tiles' padding to keep their published bytes stable.
            if path.is_file() and ((x,y) in BLACK_SEA or (east,north) in ORIGINAL):
                src = np.load(path,mmap_mode='r')
                cols = slice(N-PAD,N) if i<0 else slice(PAD) if i>0 else slice(N)
                rows = slice(N-PAD,N) if j<0 else slice(PAD) if j>0 else slice(N)
            else:
                src = np.load(data / (label(x,y)+'.npy'),mmap_mode='r')
                cols = slice(1) if i<0 else slice(-1,None) if i>0 else slice(N)
                rows = slice(1) if j<0 else slice(-1,None) if j>0 else slice(N)
            dst_x = slice(PAD) if i<0 else slice(-PAD,None) if i>0 else slice(PAD,-PAD)
            dst_y = slice(PAD) if j<0 else slice(-PAD,None) if j>0 else slice(PAD,-PAD)
            z[dst_y,dst_x] = src[rows,cols]
    return z

def render(job):
    data,out,x,y = job
    key = label(x,y)
    heights = padded(data,x,y)
    centre = slice(PAD,-PAD)
    d = heights[centre,centre]
    # Shelves are flatter than most terrain. Emphasize gentle changes over
    # a few cells and suppress single-cell noise in the undersea relief.
    shelf = np.clip(1 - np.maximum(d+5,-180-d)/75,0,1)
    ocean = np.clip((10-d)/30,0,1)
    northing = y+10-(np.arange(N,dtype='f')+.5)/240
    east_scale = 1 / np.cos(np.radians(northing))[:,None]
    shade = np.zeros_like(d)
    for step, width, scale, weight, marine in (
            (1,1,98,.44,.15), (2,3,150,.34,.49), (5,7,250,.22,.36)):
        a = uniform_filter(heights,size=width) if width>1 else heights
        pos,neg = slice(PAD+step,-PAD+step),slice(PAD-step,-PAD-step)
        delta = (a[centre,pos]-a[centre,neg])*east_scale + (a[pos,centre]-a[neg,centre])
        shade += np.tanh(delta/(scale*(1-.69*shelf))) * (weight + (marine-weight)*ocean)
    shade *= 39 - 15*ocean + 4*shelf
    image = Image.fromarray(np.uint8(np.clip(np.rint(shade)+128,53,203)))
    dest = out/(key+'.webp')
    # Compress only the display layer. Depth and spill thresholds never use it.
    image.save(dest,quality=87,method=4)
    if dest.stat().st_size > 740000:
        image.save(dest,quality=77 if dest.stat().st_size > 1000000 else 82,method=4)
    # Check that geometry and luminance survived the encoder.
    with Image.open(dest) as final:
        assert final.size == (N,N)
        s = np.asarray(final.convert('L'),dtype='f')-128
    assert abs(s).max()<=75
    def rms(m):
        return f'{np.sqrt(np.mean(s[m]**2)):.1f}' if np.any(m) else '—'
    print(f'{key} {dest.stat().st_size} bytes, RMS above 750m = {rms(d>750)}, '
          f'shelf = {rms((d<0)&(d>=-180))}, range {s.min():.0f} to {s.max():.0f}', flush=True)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=Path,default=Path.home()/'.cache'/'tide-atlas'/'gebco2025')
    parser.add_argument('--out',type=Path,default=Path('detail'))
    parser.add_argument('--jobs',type=int,default=2)
    parser.add_argument('--black-sea',action='store_true',help='Render only the three added Black Sea and Dardanelles tiles')
    args = parser.parse_args()
    targets = BLACK_SEA if args.black_sea else POINTS
    # Fetch only selected tiles and the neighbors needed to calculate edge slopes.
    required = [(x,y) for x,y in POINTS
                if any(abs(x-u)<=10 and abs(y-v)<=10 for u,v in targets)]
    args.cache.mkdir(parents=True,exist_ok=True)
    args.out.mkdir(parents=True,exist_ok=True)
    with futures.ThreadPoolExecutor(max_workers=min(args.jobs,5)) as pool:
        list(pool.map(download,[(args.cache,label(x,y)) for x,y in required]))
    with tempfile.TemporaryDirectory(dir=args.cache) as tmp:
        data = Path(tmp)
        with futures.ProcessPoolExecutor(max_workers=args.jobs) as pool:
            list(pool.map(read_grid,[(args.cache,data,x,y) for x,y in required]))
            list(pool.map(render,[(data,args.out,x,y) for x,y in targets]))

if __name__=='__main__':
    main()
