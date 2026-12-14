#!/usr/bin/env python3
"""Join and resample the two Titicaca lakebed grids from Bess et al. (2023).

Source https://doi.org/10.5061/dryad.f7m0cfz0x (CC0 1.0). The archive credits
Sheri Briggs, University of Nebraska–Lincoln. See TITICACA-BATHY.md.
Requires Python 3, NumPy, Pillow, gdalbuildvrt and gdalwarp (GDAL >= 3.2).
Use curl for the initial download or provide both ZIP files in --source-dir.
"""
import argparse
import hashlib
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import numpy as np
from PIL import Image

SOURCE = 'https://zenodo.org/records/7730452/files/'
CHECKSUMS = {
    'Large': '54cd26940eda68d26cf1f6877aebba2d10e8502877c58a41558d53103e6961e6',
    'Small': 'fe54e65c511a3607cd4f017c133409915069840acaa0d611ab9fb5ef66d595ea',
}
WEST, SOUTH, EAST, NORTH = -70.3, -16.9, -68.1, -15.0
WIDTH, HEIGHT = 528, 456
CELLS_PER_DEGREE = 240


def get_grid(label, folder, cache):
    stem = f'Titicaca_2020_Bathymetry_{label}_Basin'
    path = cache / (stem + '.zip')
    if not path.exists():
        curl = shutil.which('curl')
        if not curl:
            raise SystemExit('Install curl or put the archived ZIP files in --source-dir')
        local = folder / (path.name + '.tmp')
        subprocess.run([curl, '-fsSL', '--retry', '2', '--max-time', '120',
                        SOURCE + path.name + '?download=1', '-o', str(local)], check=True)
    else:
        local = path
    if hashlib.sha256(local.read_bytes()).hexdigest() != CHECKSUMS[label]:
        raise ValueError('Source has changed or is incomplete: ' + path.name)
    if local != path:
        shutil.copyfile(local, path)
    with ZipFile(path) as archive:
        archive.extractall(folder)
    return str(folder / stem / ('bathy_' + label.lower()))


def reproject(folder, mosaic, method):
    target = folder / (method + '.tif')
    subprocess.run([
        'gdalwarp', '-q', '-t_srs', 'EPSG:4326', '-et', '0',
        '-te', *map(str, (WEST, SOUTH, EAST, NORTH)),
        '-ts', str(WIDTH), str(HEIGHT), '-ot', 'Float32', '-r', method,
        '-dstnodata', 'nan', str(mosaic), str(target)
    ], check=True)
    with Image.open(target) as image:
        return np.array(image, dtype=np.float32)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-dir', type=Path, help='Folder for the two original ZIP files')
    parser.add_argument('--out', type=Path, default=Path('titicaca-bathy.npz'), help='Output NPZ')
    args = parser.parse_args()
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)
        cache = args.source_dir or folder
        cache.mkdir(exist_ok=True, parents=True)
        grids = [get_grid(label, folder, cache) for label in CHECKSUMS]
        mosaic = folder / 'joined.vrt'
        subprocess.run(['gdalbuildvrt', '-q', '-resolution', 'user', '-tr', '90', '90',
                        '-a_srs', 'EPSG:32719', str(mosaic), *grids], check=True)
        # Ignore land in the depth mean. Retain target cells only if the
        # nearest native pixel to the target center is a valid lake cell.
        depth = reproject(folder, mosaic, 'average')
        depth[~np.isfinite(reproject(folder, mosaic, 'near'))] = np.nan
    lon = WEST + (np.arange(WIDTH) + 0.5) / CELLS_PER_DEGREE
    lat = NORTH - (np.arange(HEIGHT) + 0.5) / CELLS_PER_DEGREE
    n = int(np.isfinite(depth).sum())
    if depth.shape != (HEIGHT, WIDTH) or not 37000 < n < 38500:
        raise ValueError('Unexpected target grid or water mask')
    if not -285 < np.nanmin(depth) < -270 or not -1 < np.nanmax(depth) < 0.1:
        raise ValueError('Unexpected bathymetry. Check units and no-data handling.')
    if not np.any(np.isfinite(depth[(lat < -16.3), :])):
        raise ValueError('Southern basin is missing')
    args.out.parent.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(args.out, depth=depth, lon=lon, lat=lat)
    print(f'Wrote {args.out}, {WIDTH} by {HEIGHT}, {n} bathymetry pixels')


if __name__ == '__main__':
    main()
