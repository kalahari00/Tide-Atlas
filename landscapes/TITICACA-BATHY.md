# Lake Titicaca bathymetry

## Source and reuse

Zachary Bess et al. (2023), [Fish habitats, fish diets, and bathymetry for 18 terminal lakes](https://doi.org/10.5061/dryad.f7m0cfz0x), Dryad, [archived files at Zenodo](https://zenodo.org/records/7730452), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The [archive README](https://zenodo.org/records/7730452/files/README.md?download=1) credits Sheri Briggs, University of Nebraska–Lincoln, for the Lake Titicaca raster. The two files carry a 2020 label. That label does not establish the date of the original soundings.

The [large basin](https://zenodo.org/records/7730452/files/Titicaca_2020_Bathymetry_Large_Basin.zip?download=1) and [small basin](https://zenodo.org/records/7730452/files/Titicaca_2020_Bathymetry_Small_Basin.zip?download=1) are 90 m Arc/Info Binary Grids in WGS 84 / UTM zone 19S. Both archived ZIP files matched the [Zenodo checksums](https://zenodo.org/api/records/7730452). SHA-256 checksums in the build script pin the input files to this version.

## Reproduction

Install Python 3, NumPy, Pillow and the GDAL command-line tools (version 3.2 or later). Run `python3 build-titicaca-bathy.py` to download the two ZIP files using curl and generate `titicaca-bathy.npz`. Use `--source-dir PATH` to keep the ZIP files in a cache or to use identical files downloaded manually. Use `--out FILE.npz` to select the output path.

The script mosaics the native rasters and resamples them to a 15-arcsecond latitude and longitude grid. Each pixel contains the area-weighted mean of contributing lake depths. To avoid extending the shore to every output pixel touching the lake, the source cell nearest each output center must also contain bathymetry. The result is a generalized, fixed-bed model. Narrow passages, small islands and the shallowest margins can be lost at this resolution.

The NPZ contains `depth`, `lon` and `lat`. The first is a 456 by 528 float32 matrix of signed relative metres, negative below the reference surface, with NaN outside coverage. Longitude increases eastward and latitude decreases southward. Coordinates refer to cell centers, with outer edges 70.3° W, 68.1° W, 16.9° S and 15.0° S. The GDAL 3.10.3 build has 37,579 finite cells spanning approximately −279.37 to −0.015 m.

## Vertical reference and limits

The archive does not specify a precise absolute lake-surface datum in its Titicaca notes. For an illustrative comparison, add 3810 m to signed depths to match the modern reference in [Guédron et al. (2023), figure 4E](https://doi.org/10.1073/pnas.2215882120). This registration is a modeling assumption. Apply it once. The output NPZ itself has no such offset. At lower stands, treat uncovered areas separately from water and avoid flooding unrelated lowlands. The shoreline of each basin remains uncertain when water falls below connecting sills. The [lake-level estimates](https://doi.org/10.17632/9fkdt5j35v.1) have their own [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) terms.
