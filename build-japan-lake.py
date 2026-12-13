"""Derive isolated Japan Sea bathymetry and hypsometry at 1 arc minute.

Run with Python 3, NumPy, Pillow, SciPy and GDAL (for the GMT file).

python build-japan-lake.py N30E120.earth_gebco_01m_p.jp2 maps/22d.webp

The source tile is the GMT pixel registration GEBCO 2025 data set at
https://oceania.generic-mapping-tools.org/server/earth/earth_gebco/earth_gebco_01m_p/
GEBCO Compilation Group (2025) GEBCO 2025 Grid.
https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29
The second argument is Tide Atlas's 1' grid with its Natural Earth shoreline
mask. Only its red channel is used, to select a fixed basin at -136 m.
The volumetric integrals use the actual GEBCO heights, including deep cells.

For local processing, a 21600 x 10800 north-up little-endian int16 world
mosaic may replace the GMT tile. Its upper left outer edge is 180 W, 90 N.
"""
from argparse import ArgumentParser
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import label

WEST, SOUTH, EAST, NORTH = 127, 34, 142, 51
PPD = 60
RADIUS_KM = 6371.0088
WIDTH = (EAST - WEST) * PPD
HEIGHT = (NORTH - SOUTH) * PPD
CROP = np.s_[(60 - NORTH)*PPD:(60 - SOUTH)*PPD,
             (WEST - 120)*PPD:(EAST - 120)*PPD]


def read_bed(path):
    if path.suffix.lower() == '.jp2':
        from osgeo import gdal
        gdal.UseExceptions()
        tile = gdal.Open(str(path))
        assert tile.RasterXSize == tile.RasterYSize == 1800
        expected = (120, 1/PPD, 0, 60, 0, -1/PPD)
        assert np.allclose(tile.GetGeoTransform(), expected, rtol=0, atol=1e-9)
        return tile.ReadAsArray()[CROP].astype('i4')
    assert path.stat().st_size == 21600*10800*2
    world = np.memmap(path, mode='r', dtype='<i2', shape=(10800,21600))
    return world[1800:3600,18000:19800][CROP].astype('i4')


def build(bed, atlas, dest):
    assert bed.shape == atlas.shape == (HEIGHT, WIDTH)
    mask_labels, _ = label(atlas <= -136, structure=np.ones((3,3), dtype='u1'))
    seed = mask_labels[(NORTH-40)*PPD,(135-WEST)*PPD]
    assert seed != 0
    basin = mask_labels == seed
    assert not (basin[[0,-1],:].any() or basin[:,[0,-1]].any())
    assert np.all(bed[basin] <= -136)
    # At -135 m the sea reaches the Pacific through Tsugaru.
    open_labels,_ = label(atlas <= -135, structure=np.ones((3,3), dtype='u1'))
    target = open_labels[(NORTH-40)*PPD,(135-WEST)*PPD]
    assert np.any(open_labels[:,-1] == target)
    pixels = np.where(basin, np.minimum(201,-135-bed), 0).astype('u1')
    dest.mkdir(exist_ok=True, parents=True)
    raster = dest / 'japan-lake.png'
    Image.fromarray(pixels).save(raster, optimize=True)
    decoded = np.asarray(Image.open(raster))
    assert np.array_equal(decoded,pixels) and np.array_equal(decoded > 0,basin)
    latitudes = np.deg2rad(NORTH - np.arange(HEIGHT+1)/PPD)
    areas = RADIUS_KM**2 * np.deg2rad(1/PPD) * (-np.diff(np.sin(latitudes)))
    depths = -bed[basin]
    weights = np.broadcast_to(areas[:,None],bed.shape)[basin]
    by_depth = np.bincount(depths, weights=weights)
    cum_area = np.cumsum(by_depth[::-1])[::-1]
    cum_volume0 = np.cumsum((by_depth*np.arange(len(by_depth)))[::-1])[::-1] / 1000
    table = []
    for depth in range(135,336):
        a = cum_area[depth]
        v = cum_volume0[depth] - depth*a/1000
        table.append([-depth,round(float(a),6),round(float(v),6)])
        water = decoded >= max(1,depth-135)
        assert np.array_equal(water,basin & (bed <= -depth))
        assert abs(a - (water.sum(axis=1)*areas).sum()) < 1e-5
        if depth in [135,136,152,200,285,335]:
            direct = (np.maximum(-depth-bed,0)*basin).sum(axis=1) @ areas / 1000
            assert abs(direct-v) < 1e-5
    array = np.asarray(table)
    assert np.all(np.diff(array[:,1]) <= 0) and np.all(np.diff(array[:,2]) < 0)
    # Integer bed heights make volume exactly linear between adjacent rows.
    assert np.max(np.abs(-np.diff(array[:,2]) - array[1:,1]/1000)) < 2e-6
    meta = {
        'bbox':[WEST,SOUTH,EAST,NORTH],
        'width':WIDTH,'height':HEIGHT,'ppd':PPD,
        'seed':[135,40],'maskLevelM':-136,'connectivity':8,
        'cellCount':int(basin.sum()),'radiusKm':RADIUS_KM,
        'raster':'japan-lake.png',
        'registration':'Outer edges [west,south,east,north], north-up, cell centers',
        'encoding':'0 outside basin. Codes 1 to 200 mean bed elevation -135 minus code in metres. Code 201 means bed at or below -336 m.',
        'columns':['levelM','areaKm2','volumeKm3'],'rows':table,
        'source':'GEBCO Compilation Group (2025) GEBCO 2025 Grid via GMT at 1 arc minute. doi:10.5285/37c52e96-24ea-67ce-e063-7086abc05f29. Natural Earth coastal mask from Tide Atlas.'
    }
    path=dest/'japan-lake.json'
    path.write_text(json.dumps(meta, separators=(',',':'))+'\n',encoding='utf-8')
    assert json.loads(path.read_text(encoding='utf-8')) == meta
    print(f'{meta["cellCount"]} cells. {raster.stat().st_size} bytes PNG, {path.stat().st_size} bytes JSON.')
    for index in [0,1,17,18,65,200]:
        print(table[index])


if __name__ == '__main__':
    p = ArgumentParser(description=__doc__)
    p.add_argument('terrain',type=Path)
    p.add_argument('atlas_tile',type=Path)
    p.add_argument('--out',type=Path,default=Path('.'))
    args = p.parse_args()
    z = np.asarray(Image.open(args.atlas_tile).convert('RGB'))[:,:,0]
    assert z.shape == (1800,1800)
    build(read_bed(args.terrain), z[CROP].astype('i4') - 181, args.out)
