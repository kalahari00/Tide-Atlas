# Tide Atlas

Explore world coastlines and exposed continental shelves over the last 330,000 years. The [introduction](https://kalahari00.github.io/Tide-Atlas/intro.html) has a movable comparison of the Sunda Shelf then and now. [Open the explorer](https://kalahari00.github.io/Tide-Atlas/).

## Views

- [Eight stages of Sundaland](https://kalahari00.github.io/Tide-Atlas/?region=sunda)
- [East China and Yellow seas](https://kalahari00.github.io/Tide-Atlas/?region=china)
- [Indus delta](https://kalahari00.github.io/Tide-Atlas/?region=indus) and [Indian subcontinent](https://kalahari00.github.io/Tide-Atlas/?region=south)
- [Red Sea passage](https://kalahari00.github.io/Tide-Atlas/?region=hanish)
- Persian Gulf [eastern](https://kalahari00.github.io/Tide-Atlas/?event=gulf) and [central](https://kalahari00.github.io/Tide-Atlas/?event=central) basins

Use the linear time graph to follow the global sea-level record or set sea level directly to find matching dates. Use the speed menu to switch direction. The map supports zoom, drag, touch, keyboard controls, point inspection and PNG export.

## Running locally

Serve the repository root over HTTP, for example with `python -m http.server 8000`, and open the local server in a browser. No build, API key, or remote map provider is required. All assets are local. The site is configured for GitHub Pages at the root of main.

## What is modeled

These are illustrations of changing ocean access, using a fixed modern elevation grid and approximate horizontal plate displacement. Sill crossings represent the first available path for water. Flood duration, ice-sheet loading, local uplift and changing sediment are outside the model. River paths on exposed shelves are terrain-based hypotheses. Modern river references and ancient routes differ. Never use these maps for navigation, hazard assessment or flood planning.

Read the [methods and references](https://kalahari00.github.io/Tide-Atlas/?info=1) and [plate data notes](PLATES.txt). The WebP depth tiles use lossless encoding. For each one-arc-minute cell, the red channel minus 181 is signed, limited terrain height and the green channel minus 181 gives the sea-level threshold for marine access. A value of 233 denotes inland water. The separate color tiles depict shaded relief. The overview samples every sixth cell. The time series in record.json gives years BP, metres and, when available, the stack's one-sigma uncertainty.

## Data credits

- GEBCO Compilation Group (2025), [GEBCO 2025 Grid](https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29), via GMT. Derived map data and illustrations. [GEBCO terms](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use).
- [Natural Earth](https://www.naturalearthdata.com/) land, coastline, lakes, river vectors and Natural Earth II land cover.
- [Lambeck et al. (2014)](https://doi.org/10.1073/pnas.1411762111), readings from Fig. 4B and [Creel et al. archive](https://doi.org/10.5281/zenodo.7986160), time units converted. [Spratt & Lisiecki (2016)](https://doi.org/10.5194/cp-12-1079-2016), NOAA/WDS [data](https://doi.org/10.25921/rd66-5820), [study](https://www.ncei.noaa.gov/access/paleo-search/study/19982), 24–330 ka, accessed 13 December 2026.
- Regional estimates from [De Groeve et al. (2022)](https://doi.org/10.21942/uva.20029991.v2), resampled and quantized. This archive and the Creel archive are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Contains [PB2002](https://github.com/fraxen/tectonicplates), Peter Bird, converted by Hugo Ahlenius/Nordpil and csterling under [ODC-By 1.0](https://opendatacommons.org/licenses/by/1-0/).
- Font licenses for DM Sans and Source Serif 4 are provided in the fonts directory.
