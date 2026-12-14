# Tide Atlas

Explore world coastlines and exposed continental shelves over the last 330,000 years. The [introduction](https://kalahari00.github.io/Tide-Atlas/intro.html) has a movable comparison of the Sunda Shelf then and now. [Open the explorer](https://kalahari00.github.io/Tide-Atlas/).

## Views

- [Eight stages of Sundaland](https://kalahari00.github.io/Tide-Atlas/?region=sunda)
- [East China and Yellow seas](https://kalahari00.github.io/Tide-Atlas/?region=china)
- [Indus delta](https://kalahari00.github.io/Tide-Atlas/?region=indus) and [Indian subcontinent](https://kalahari00.github.io/Tide-Atlas/?region=south)
- [Red Sea passage](https://kalahari00.github.io/Tide-Atlas/?region=hanish)
- Persian Gulf [eastern](https://kalahari00.github.io/Tide-Atlas/?event=gulf) and [central](https://kalahari00.github.io/Tide-Atlas/?event=central) basins

Use the linear time graph to follow the global sea-level record or set sea level directly to find matching dates. Use the speed menu to switch direction. The map supports zoom, drag, touch, keyboard controls, point inspection and PNG export.

## East Asia and closed basins

[Explore the Sea of Japan / East Sea](https://kalahari00.github.io/Tide-Atlas/east-asia.html). A hypothetical −500 ft Pacific closes four gateways in this grid. The lake then responds independently to freshwater, evaporation and overflow. The experiment uses a fixed basin footprint and a volume table derived from GEBCO with [build-japan-lake.py](build-japan-lake.py). The optional weather sequence is synthetic. The rival mechanisms for freshening surface water include river runoff and restricted marine exchange. The well-mixed model measures only relative changes in bulk salt concentration.

- Compare [Lee et al. (2008)](https://kalahari00.github.io/Tide-Atlas/east-asia.html?ref=lee) with [Zheng et al. (2023)](https://kalahari00.github.io/Tide-Atlas/east-asia.html?ref=zheng). The atlas borrows climate inputs and imposes closure as an experiment. The Lee preset retains the river setting.
- In [Ocean history](https://kalahari00.github.io/Tide-Atlas/east-asia.html?mode=history), select a point to set its date or sea level. Paper settings includes 84 dated samples from eight cores. Source credits, license links and age notes are in the Samples tab, [cores.json](cores.json) and [shelf.json](shelf.json). Ages locate samples on the atlas curve. A shell measurement alone does not determine local water level.
- The [Caspian comparison](https://kalahari00.github.io/Tide-Atlas/east-asia.html#caspian) uses three published period averages from [Akbari et al. (2020)](https://doi.org/10.1088/1748-9326/abaad8) and an illustrative steady case. Each starts at −27.5 m with constant forcing. The linear area approximation applies only between −29 m and −26 m.

## Changing lakes

[Open Changing lakes](https://kalahari00.github.io/Tide-Atlas/lakes.html). The map, chart and year slider share a cursor. Select the graph or move the slider and check the reference shoreline to see what changed. The same views are available on the East Asia page. Its [Lake view](https://kalahari00.github.io/Tide-Atlas/east-asia.html?view=lake) frames the Sea of Japan experiment.

- [Caspian Sea](https://kalahari00.github.io/Tide-Atlas/lakes.html#caspian) shows the modeled shoreline for each step in the existing level–area calculation. The North shore view makes small changes easier to see.
- [North Aral Sea](https://kalahari00.github.io/Tide-Atlas/lakes.html#aral) pairs 15 August scenes with annual North Aral areas from [Karlykhanov et al. (2018), Table 1](https://www.revistaespacios.com/a18v39n37/18393720.html). Nearby imagery and the annual data may differ seasonally. The permanent Kok-Aral Dam held water in the northern lake from 2005.
- [Kara-Bogaz-Gol](https://kalahari00.github.io/Tide-Atlas/lakes.html#bay) compares the 1980 closure with limited flow in 1984 and removal in 1992. The chart uses [IOC Workshop Report 108 supplement, Table 4](https://www.jodc.go.jp/info/ioc_doc/Workshop/138836eo.pdf#page=19). The bay outlines interpolate approximate areas from [Panin, p. 35](https://archive.iwlearn.org/caspianenvironment.org/NewSite/DocCenter/Contract%20Reports/Climate_Change/Report_Panin_TDA_CC_1.pdf#page=35) and [Lebedev and Kostianoy (2008), §8](https://doi.org/10.3319/TAO.2008.19.1-2.71(SA)).
- [Natural divide](https://kalahari00.github.io/Tide-Atlas/lakes.html#natural) uses illustrative terrain in divide.js. The lowest pass sets the elevation for joining the lakes or transferring water between them. The surface and storage tables come from one grid. The eastern and western basins have separate river inflows and a common net evaporation rate. The levels are hypothetical.

### Map credits and reproduction

Source: EC JRC/Google. The Caspian and bay illustrations rank connected cells by water occurrence and proximity. The [Global Surface Water v1.5](https://global-surface-water.appspot.com/download) data cover 1984–2024. See [Pekel et al. (2016), Nature 540, 418–422](https://doi.org/10.1038/nature20584). Run [build-caspian.py](build-caspian.py) in a new working directory to regenerate both stage rasters. The resulting spatial estimates are constrained by area. They are unsuitable for site-level decisions.

North Aral imagery from NASA Earth Observatory, [World of Change · Shrinking Aral Sea](https://science.nasa.gov/earth/earth-observatory/world-of-change/aral-sea/all-images/), Terra/MODIS, 2000–2014. NASA's yellow outline represents the 1960 shore. The atlas supplies the labels, approximate dam marker, outlines and graph. Rebuild north-aral.json with `python build-north-aral.py aral`. The script checks the NASA files against the recorded SHA-256 hashes.

## Running locally

Serve the repository root over HTTP, for example with `python -m http.server 8000`, and open the local server in a browser. No build, API key, or remote map provider is required. All assets are local. The site is configured for GitHub Pages at the root of main.

With Node.js 24 or later, run `node tests/lakes.mjs` to check the water balance, example outcomes and dated image coverage.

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
