"""Rebuild-independent checks for Tide Atlas. See RISE.md for data provenance and examples."""
import argparse
import gzip
import hashlib
import math
from pathlib import Path

import numpy as np
from PIL import Image
import rasterio
from rasterio.transform import from_origin

ROOT = Path(__file__).resolve().parents[1]
MAPS = ROOT / "maps"
RAW = "6fe3767fc613491c543a47c975dbe8f809cd76a9a4806f410fa38de8914d3dc9"
TILES = "d3484a0d85eab907941937ff25c2efafb154a41906608f3769e0675354cea0de"
STEP = 64
AREAS = ("Florida", "Mekong", "Netherlands")
used = set()
SHA = {
    "GLL_DTM_v2_220608.tif": "b76fa43d97647b9046b55e5213cb11f8b7cb839dd4454c5dae8186511ace968d",
    "localdtm_Florida.tif": "805a95b7491bcbc678619854e65be7a01878d1ed94ed3abbe85d339fefcab6a6",
    "localdtm_Mekong.tif": "069cf5a26a16e4c5d40671117d6248b05167e65dbc3b0e0579c093e14fa341e4",
    "localdtm_Netherlands.tif": "fbe9fc2df10e03a6e511ebe5802fe93f5ea5a4d4bcd10e31789850ed68a78e83",
}


def tif(name):
    candidates = list(INPUT.rglob(name))
    if len(candidates) != 1:
        raise ValueError(f"Need one copy of {name} under {INPUT}")
    assert digest(candidates[0]) == SHA[name], f"Unexpected file contents in {name}"
    used.add(candidates[0])
    return candidates[0]


def check_grid(dataset):
    assert dataset.shape == (18000, 36000) and dataset.crs.to_epsg() == 4326
    assert dataset.transform.almost_equals(from_origin(-180, 90, .01, .01))
    assert dataset.nodata is not None and dataset.count == 1


def valid(d, z):
    return (z != d.nodata) & np.isfinite(z)


def bounds(ds):
    # The references share the global extent but have data only on a few rows.
    i0, i1, j0, j1 = ds.height, 0, ds.width, 0
    for y in range(0, ds.height, STEP):
        a = ds.read(1, window=((y, min(y+STEP,ds.height)), (0,ds.width)))
        i, j = np.nonzero(valid(ds, a))
        if i.size:
            i0, i1 = min(i0, y+i.min()), max(i1, y+i.max()+1)
            j0, j1 = min(j0, j.min()), max(j1, j.max()+1)
    assert i1 > i0 and j1 > j0
    return int(i0), int(i1), int(j0), int(j1)


def sample_gebco(i,j):
    # Nearest 1 arcminute centre to each 0.01-degree centre.
    # floor((index+0.5)*60/100) computed as integers, terrain.js arrangement.
    y, x = (6*i+3)//10, (6*j+3)//10
    keys = (y//1800)*12 + (x//1800)
    values = np.empty(i.shape,dtype=np.int16)
    for key in np.unique(keys):
        p = MAPS / f"{key}d.webp"
        used.add(p)
        with Image.open(p) as im:
            assert im.size == (1800,1800)
            red = np.asarray(im.getchannel("R"))
            mask = (keys == key)
            values[mask] = red[y[mask]%1800, x[mask]%1800].astype(np.int16)-181
    return values


def gather(area, gll):
    with rasterio.open(tif(f"localdtm_{area}.tif")) as ref:
        check_grid(ref)
        i0,i1,j0,j1 = bounds(ref)
        print(f"\n{area}  reference data bounds (half-open) rows [{i0},{i1}), columns [{j0},{j1})")
        samples = []
        for y in range(i0,i1,STEP):
            w = ((y,min(y+STEP,i1)),(j0,j1))
            d = ref.read(1,window=w)
            m = gll.read(1,window=w)
            ok = valid(ref,d) & (d<10) & valid(gll,m) & (m<=10)
            ii,jj = np.nonzero(ok)
            if ii.size:
                samples.append(np.column_stack((ii+y,jj+j0,d[ok],m[ok])))
        cells = np.concatenate(samples)
        z = sample_gebco(cells[:,0].astype(int),cells[:,1].astype(int))
        keep = (z>0) & (z<52)
        print(f"Reference/GLL pairs {len(keep):,} | GEBCO z<=0 {np.sum(z<=0):,} | z>=52 {np.sum(z>=52):,}")
        return np.column_stack((cells[keep,2:],z[keep]))


def summary(cells):
    ref = cells[:,0]
    print(f"Matched {len(ref):,} cells (including {np.sum(ref<=0):,} reference cells at or below zero).")
    for name, values in [("Atlas GEBCO", cells[:,2]), ("GLL DTM v2", cells[:,1])]:
        residual = values-ref
        print(f"  {name:<12} MAE {np.abs(residual).mean():.4f} m | mean signed error {residual.mean():+.4f} m")
        for t in [1,3]:
            actual, predicted = ref<=t, values<=t
            fp,fn = np.sum(predicted & ~actual), np.sum(~predicted & actual)
            assert fp+fn == np.sum(actual != predicted)
            print(f"    <= {t} m  reference {actual.sum():,}  model {predicted.sum():,}  false low {fp:,}  missed low {fn:,}  disagreement {fp+fn:,} ({100*(fp+fn)/len(ref):.2f}%)")


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for b in iter(lambda:f.read(65536),b""):
            h.update(b)
    return h.hexdigest()


def check_layer(path):
    h = hashlib.sha256()
    for tile in range(72):
        h.update((MAPS / f"{tile}d.webp").read_bytes())
    assert h.hexdigest() == TILES, "Atlas terrain tiles changed"
    with gzip.open(path, "rb") as f:
        stream = f.read()
    assert stream[:4] == b"TAR1"
    assert hashlib.sha256(stream).hexdigest() == RAW, "Unexpected decoded stream"
    bins = [[0]*31 for _ in range(2)]
    # Exact area of a spherical strip bounded by the cell's meridians and parallels.
    dlon = math.radians(.01)
    row_area = [6371.0088**2*dlon*(math.cos(j*dlon)-math.cos((j+1)*dlon)) for j in range(18000)]
    km2 = [[0.]*31 for _ in range(2)]
    pos, cell, occupied = 4, -1, set()
    while pos < len(stream):
        gap = shift = 0
        while True:
            b = stream[pos]
            pos += 1
            gap |= (b&127) << shift
            if b < 128:
                break
            shift += 7
            assert shift <= 28
        cell += gap+1
        assert cell < 18000*36000
        y,x = divmod(cell,36000)
        occupied.add((y//3000,x//3000))
        code = stream[pos]
        pos += 1
        assert code < 64 and (code&31) <= 30
        assert code < 32 or (code&31) >= 10
        bins[code>>5][code&31] += 1
        km2[code>>5][code&31] += row_area[y]
    assert len(occupied) == 68
    assert all(bins[0]) and bins[0][0] == 70567
    assert [sum(row) for row in bins] == [1175053,564020]
    print(f"{len(occupied)} of 72 sectors contain records. SHA-256 checks passed for terrain tiles and decoded stream.")
    print("Cumulative counts include bin zero. Additional km² exclude bin zero.")
    for t in (0,1,5,9,10,20,30):
        print(f"  {t/10:.1f} m   GLL {sum(bins[0][:t+1]):,}   fallback {sum(bins[1][:t+1]):,}   GLL km² {sum(km2[0][1:t+1]):,.1f}   fallback km² {sum(km2[1][1:t+1]):,.1f}")


def check_paths():
    # Compare the priority flood to independent, per-level propagation on
    # irregular grids. Diagonals and the date line work, poles are closed.
    import runpy
    model = runpy.run_path(str(ROOT / 'build-rise.py'))
    rng = np.random.default_rng(412)
    for height, width in ((19,31),(218,13),(6,9)):
        terrain = rng.choice([0,1,4,8,12,17,22,30,42,52,62,255,255,255,255], (height,width)).astype('uint8')
        terrain[0,0] = 250
        terrain[2,-1] = 250
        grid = terrain.copy()
        model['connect'](grid)
        for level in range(31):
            wet = terrain == 250
            low = (terrain < 128) & ((terrain & 31) <= level)
            while True:
                near = wet | np.roll(wet,1,1) | np.roll(wet,-1,1)
                more = near.copy()
                more[1:] |= near[:-1]
                more[:-1] |= near[1:]
                add = low & more & ~wet
                if not add.any():
                    break
                wet |= add
            got = (grid == 250) | ((grid >= 128) & (grid < 250) & ((grid & 31) <= level))
            assert np.array_equal(got,wet), (height,width,level)
    print("Independent connection checks passed at all 31 levels.")


if __name__ == "__main__":
    check_paths()
    if not __debug__:
        raise RuntimeError("Run with assertions enabled")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tiffs", type=Path, nargs="?", help="Directory with the four extracted reference TIFFs")
    parser.add_argument("--layer", type=Path, default=ROOT / "rise.bin.gz")
    args = parser.parse_args()
    check_layer(args.layer)
    if args.tiffs is None:
        raise SystemExit(0)
    INPUT = args.tiffs
    print("""Terrain elevation comparison | Tide Atlas vs published local reference grids
Vernimmen & Hooijer, https://doi.org/10.1029/2022EF002880
Vernimmen, https://doi.org/10.5281/zenodo.7228643 (CC BY 4.0), GLL DTM v2 and localdtm_*.
Atlas GEBCO refers to the derived Tide Atlas one-minute red channel, decoded as R - 181.
The authors' validation grids cover selected regions and are masked to GLL coverage.
Each reference cell below 10 m, including negative elevations, is counted once where GLL is valid
through 10 m and nearest Atlas terrain has 0 < z < 52. Atlas z=51 is the top-coded value.
The omitted water and inland-water masks can exclude real low land. Comparisons condition on
the old map classifying a cell as land. Different grid spacing, rounding and vertical references
can affect these results. Neither grid was relevelled. Nearby cells can share an Atlas elevation.
MAE = mean absolute difference in metres. Signed error = model minus reference.
A false low is model <= threshold with reference above it. A missed low is the converse.
All metrics are unweighted per matched cell. This compares raw terrain, before any further
compression, and does not measure coastal flooding, marine connectivity, tides, levees or sea-level change.
The study areas limit generalization. The check reuses the published local reference grids.""")
    groups=[]
    with rasterio.Env(GDAL_CACHEMAX=64*1024*1024):
        with rasterio.open(tif("GLL_DTM_v2_220608.tif")) as gll:
            check_grid(gll)
            for area in AREAS:
                groups.append(gather(area,gll))
                summary(groups[-1])
    print("\nAll matched study cells pooled")
    assert [len(g) for g in groups] == [12112,31013,24361]
    summary(np.concatenate(groups))
    print("\nInput SHA-256")
    for p in sorted(used,key=lambda item:item.name):
        print(digest(p),p.name)
