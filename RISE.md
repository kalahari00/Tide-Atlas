# The first three metres of sea-level rise

Open [Modern sea rise](https://kalahari00.github.io/Tide-Atlas/atlas.html?rise=1) or select the sea-level readout in the atlas. Start at 0 m and move up in steps of 0.1 m. Each step asks how far the ocean could reach across present terrain if mean sea level rose by that amount. No date is assigned. **Timeline** returns to the historical reconstruction.

| Colour | What the model found |
| --- | --- |
| Amber | Land in the original atlas that has a path to the sea at 0 m in the combined model. These cells are excluded from the additional area. |
| Cyan | Newly connected land with a local height from the Global LiDAR Lowland terrain model, GLL_DTM v2. |
| Blue | Newly connected land where the atlas uses its coarser GEBCO-derived height because the lowland grid has no value. |

The worldwide area readout sums cyan cell areas on a sphere of radius 6,371.0088 km and rounds to the nearest 1,000 km². A cell's colour identifies the source of **its own** elevation. Water can travel through either source to reach it. Blue cells use whole-metre terrain and many appear together at +1 m. These jumps reflect how heights were stored. At a broad zoom, even a cell smaller than one screen pixel can leave a visible mark. Use the grid calculation to compare areas.

Above +3 m the atlas retains the +3 m footprint and adds the original coarser map at its whole-metre levels, starting at +4 m. The historical timeline, including earlier periods of higher sea level, uses the original reconstruction.

## Reading the results

The grid spacing is 0.01°, about 1.11 km north to south. The east–west distance shrinks with latitude. The original land and ocean masks still have one-arc-minute spacing. GLL combines ICESat-2 observations and interpolation. Its authors converted heights to a mean sea level reference using a geoid and mean dynamic ocean topography. The atlas applies a uniform change to that reference. The 10 cm control step describes the calculation. Real elevation errors can be much larger.

A narrow channel can disappear within a cell. A diagonal connection can join two areas separated by a real embankment. The calculation omits water depth, elapsed time, local tides, waves, storm surge, drainage, flood defences, changing land levels and future erosion. Amber can reflect a disagreement between maps or an unresolved barrier. Use this comparison for regional exploration. For property decisions, engineering, navigation and emergency planning, consult appropriate local authorities.

For a US comparison, start with [NOAA's current mean higher high water](https://coast.noaa.gov/slr/) and then raise its slider. NOAA measures relative to local high water and shows existing water too. Tide Atlas starts at mean sea level and highlights changes in access. A three-foot rise is 0.9144 m. Here the last completed 0.1 m step is +0.9 m.

## Sources and credit

- Ronald Vernimmen (2022), [GLL_DTM v2 and local comparison grids, Zenodo record 7228643](https://doi.org/10.5281/zenodo.7228643), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Methods by R. Vernimmen and A. Hooijer, [*Earth’s Future*, e2022EF002880](https://doi.org/10.1029/2022EF002880), particularly sections 2.1–2.3.
- GEBCO Compilation Group (2025), [GEBCO 2025 Grid](https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29), via GMT. Tide Atlas uses the existing derived ocean mask, inland-water codes and fallback terrain under the [GEBCO terms](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use). No endorsement by GEBCO, IHO or IOC is implied.
- Salman Akhtar, Tide Atlas. The adaptation combines these grids, computes paths and rounds sea-access heights into upper bins. Credit the adaptation and the two source datasets when reusing a map.

## Building the layer

The browser needs only the additional [rise.bin.gz](rise.bin.gz) file for these thresholds. The reference build takes 1,382,042 bytes compressed. Keep source TIFFs and the archive outside the repository.

1. Download `vernimmen-global_coastal_exposure_flooding_paper.zip` from the Zenodo record above. The archive is 1,647,263,812 bytes. Zenodo lists MD5 `da7094d3ded8623cf15b3995904a88ef`.
2. Extract `TIF_IN/GLL_DTM_v2/GLL_DTM_v2_220608.tif`. The builder checks this elevation surface by its SHA-256 digest. The separate file ending in `_SLR.tif` has a different purpose. For the optional reference comparison, also extract `TIF_OUT/localdtm_Florida.tif`, `TIF_OUT/localdtm_Mekong.tif` and `TIF_OUT/localdtm_Netherlands.tif`.
3. From the repository root, run the commands below. They assume the original directory structure under `../rise-input`. The example builds a separate comparison file. Leaving out `--out` writes the production layer in the repository. The working grid alone needs 648 MB of RAM. Allow additional memory for decoding and the connectivity queues.

```sh
python -m pip install numpy==2.3.5 Pillow==13.0.0 rasterio==1.5.2
python tests/validate-rise.py
python build-rise.py ../rise-input/TIF_IN/GLL_DTM_v2/GLL_DTM_v2_220608.tif --out ../rise-input/rebuilt.bin.gz
python tests/validate-rise.py ../rise-input --layer ../rise-input/rebuilt.bin.gz
```

The reference environment ran Python 3.12.16, GDAL 3.12.2 and the package versions above with WebP support. Leave Python assertions enabled. The first check requires no TIFFs. It compares the priority flood against per-level propagation on three synthetic grids. Run `node tests/rise.mjs` to check screen coordinates, area totals and the compressed size. The last command locates the four inputs by filename recursively, checks their hashes and reports the terrain comparison. Each TIFF must appear once.

### Calculation and file format

1. [build-rise.py](build-rise.py) samples the existing 72 depth tiles at the centres of the 36,000 × 18,000 GLL cells. Atlas green minus 181 gives marine access. Cells connected at or below zero seed the ocean, except for inland water (red 233). Positive terrain on the land side of this mask is eligible.
2. Valid GLL elevations above 3 m act as barriers. For missing values only, the builder uses positive Atlas red-channel heights up to 3 m. A height at or below zero enters bin 0. Each positive height up to 3 m rounds **up** to the next 0.1 m boundary, keeping exact boundaries. For example, 0.94 m enters bin 10. The viewer rounds the selected level down to the last completed step.
3. Starting by the sea, the builder visits the lowest accessible cells first. Each land cell inherits the larger of its own bin and the lowest barrier needed to reach it. Connections include edges and corners, with longitude wrapping at the date line. Only cells with a path by +3 m are saved.
4. The decoded stream starts with `TAR1`. Each sorted row-major cell index follows the previous index (initially −1) by one plus an unsigned base-128 variable-length gap, least significant group first. One byte follows the gap. Its low five bits hold the first reachable bin (0–30). Bit 5 flags fallback terrain. [rise.js](rise.js) indexes these rows and computes spherical areas between cell boundaries.

### Integrity and coverage

[tests/validate-rise.py](tests/validate-rise.py) checks the decoded bytes, increasing addresses, bounds, valid codes, both source counts and all 31 GLL bins. All 72 sectors enter the build and 68 contain connected land records. The 1,739,073 records include 1,175,053 GLL cells and 564,020 fallback cells. Of these, 70,567 GLL cells already connect at zero. A blank cell alone cannot establish safety or a specific height.

| SHA-256 input | Digest |
| --- | --- |
| Original GLL TIFF | `b76fa43d97647b9046b55e5213cb11f8b7cb839dd4454c5dae8186511ace968d` |
| Bytes of maps/0d.webp through maps/71d.webp concatenated in numeric order | `d3484a0d85eab907941937ff25c2efafb154a41906608f3769e0675354cea0de` |
| Uncompressed 3,614,925-byte TAR1 stream | `6fe3767fc613491c543a47c975dbe8f809cd76a9a4806f410fa38de8914d3dc9` |

Gzip implementations may produce different compressed bytes. Compare the uncompressed hash. The script also checks each local TIFF against the recorded SHA-256.

## How well do the heights match local maps?

The check compares the original Atlas height and raw GLL height with the **same** local reference cells. Florida and the Netherlands use airborne lidar references. The Mekong reference derives from field surveys and a topographic map. The published reference grids already restrict the comparison to GLL coverage. Each cell below 10 m, including negative reference elevations, receives equal weight if the nearest original Atlas cell has a decoded height strictly between 0 and 52. This excludes water and the inland-water marker. The highest Atlas code retained (51) represents heights above 50 m.

Mean absolute error (MAE) is the average absolute height difference. Disagreement measures how often the estimated height and local reference fall on different sides of the stated threshold, counting equality on the low side. Each pair shows **original Atlas → GLL**.

| Reference region | Matched cells | MAE, metres | Disagreement at ≤1 m | Disagreement at ≤3 m |
| --- | ---: | ---: | ---: | ---: |
| Florida study area | 12,112 | 4.79 → 0.27 | 25.62% → 3.46% | 46.25% → 3.64% |
| Mekong Delta | 31,013 | 1.53 → 0.37 | 55.16% → 29.52% | 13.13% → 1.06% |
| Netherlands lowlands | 24,361 | 2.21 → 0.36 | 17.15% → 4.45% | 6.62% → 2.36% |
| All matched cells | 67,486 | 2.36 → 0.35 | 36.14% → 15.79% | 16.72% → 1.99% |

These figures describe terrain before access modelling and binning. Neighbouring reference cells can share one coarse Atlas height. Mask choice, grid spacing, rounding, vertical references and reference errors all affect the comparison. No additional vertical correction was applied. The three regional checks leave global accuracy and actual inundation extent untested.
