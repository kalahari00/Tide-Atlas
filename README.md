# Tide Atlas

[Explore the first three metres of sea-level rise](https://kalahari00.github.io/Tide-Atlas/atlas.html?rise=1) in 10 cm steps on present terrain. Try [South Florida](https://kalahari00.github.io/Tide-Atlas/atlas.html?region=everglades&rise=1) or the [Mekong delta](https://kalahari00.github.io/Tide-Atlas/atlas.html?region=mekong&rise=1). See [the model, source credits and regional tests](RISE.md). This separate 1.38 MB layer loads only when requested.

Explore world coastlines and exposed continental shelves over the last 330,000 years. The [introduction](https://kalahari00.github.io/Tide-Atlas/index.html) has a movable comparison of the Sunda Shelf then and now. [Open the global atlas](https://kalahari00.github.io/Tide-Atlas/atlas.html).

## Changing landscapes

Visit [Green Mongolia, Lake Turkana, Doggerland, the Great Basin, the Andean Altiplano and the Kalahari](https://kalahari00.github.io/Tide-Atlas/#landscapes). Each map pairs dated evidence with place guides. The timeline can carry a year between regions. The water slider tests local lake heights independently of the global ocean.

Run `cd landscapes && python build-pages.py` with Python 3.12 to regenerate the six HTML pages and their navigation, source and sitemap entries. The chapter JSON files supply dates, research links, guide text and view settings. The data preparation scripts in that directory list their inputs and dependencies. To rebuild a lake layer, run `python build-water.py kalahari /path/to/tiles` from that directory with the GEBCO tiles and Natural Earth layers described in the script. Run `node tests/landscapes.mjs` from the project root to check the study data and links.

## Photographs and figures

Browse the [site image gallery](https://kalahari00.github.io/Tide-Atlas/photos.html) or [individual credits and licenses](photos/README.md). Each image retains its own terms. Map exports omit gallery images.

## Name and logo

Salman Akhtar uses the Tide Atlas™ name and wave logo as project marks. Logo artwork © 2026 Salman Akhtar, to the extent protected by copyright. The license for original maps and text excludes the logo and grants no trademark rights. Please use the name Tide Atlas in citations.

## Author and reuse

Salman Akhtar built Tide Atlas to make it easier to generate maps for research. [Author, ORCID and contact](https://kalahari00.github.io/Tide-Atlas/index.html#author) · [Data sources and papers](https://kalahari00.github.io/Tide-Atlas/sources.html)

Original Tide Atlas cartography and text are available under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). For a figure, include the following credit, identify any changes and retain the relevant third-party credits. Datasets, third-party imagery, fonts and cited works keep their respective terms.

> Tide Atlas cartography © Salman Akhtar · https://kalahari00.github.io/Tide-Atlas/ · CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/ · Data sources and terms https://kalahari00.github.io/Tide-Atlas/sources.html

## Views

[Before the Gulf flooded](https://kalahari00.github.io/Tide-Atlas/rose.html) follows the four stages in Rose (2010), with an independent map of possible water sources and clickable regional evidence. To rebuild the terrain-derived routes, run `python build-gulf-river.py path/to/ne_10m_rivers_lake_centerlines.shp` and `python build-black-rivers.py path/to/ne_10m_rivers_lake_centerlines.shp` from this directory. See the scripts for dependencies. River data courtesy of Natural Earth. The shelf routes are hypotheses on GEBCO terrain. See the [paper guide and methods](https://kalahari00.github.io/Tide-Atlas/rose.html#methods).

- [Eight stages of Sundaland](https://kalahari00.github.io/Tide-Atlas/?region=sunda)
- [East China and Yellow seas](https://kalahari00.github.io/Tide-Atlas/?region=china)
- [Indus delta](https://kalahari00.github.io/Tide-Atlas/?region=indus) and [Indian subcontinent](https://kalahari00.github.io/Tide-Atlas/?region=south)
- [Red Sea passage](https://kalahari00.github.io/Tide-Atlas/?region=hanish)
- Persian Gulf [eastern](https://kalahari00.github.io/Tide-Atlas/?event=gulf) and [central](https://kalahari00.github.io/Tide-Atlas/?event=central) basins

Use the linear time graph to follow the global sea-level record or set sea level directly to find matching dates. Use the speed menu to switch direction. The map supports zoom, drag, touch, keyboard controls, point inspection and PNG export.

## Black Sea and Persian Gulf

[Jeffrey I. Rose’s Gulf Oasis](https://kalahari00.github.io/Tide-Atlas/gateways.html?scenario=oasis) pairs six dates from the paper with the standard atlas shoreline. [Archaeological sources](https://kalahari00.github.io/Tide-Atlas/sources.html#oasis) discuss settlement and state formation. The dates provide context and do not determine the hydrology.

[Compare the published reconstructions](https://kalahari00.github.io/Tide-Atlas/gateways.html) or try the [higher Bosporus barrier](https://kalahari00.github.io/Tide-Atlas/gateways.html?scenario=barrier) and the [Hormuz experiment](https://kalahari00.github.io/Tide-Atlas/gateways.html?scenario=gulf). Compare maps on a common calendar timeline. A dated shell signal, a shoreline change and the onset of inflow are distinct events. See [the evidence](https://kalahari00.github.io/Tide-Atlas/sources.html#black-sea).

The comparison uses a separate level for the lake. The experiments approximate the outside water level with the global curve, then lower a hypothetical barrier and raise the basin water over a user-selected duration. They do not simulate hydraulic flow or determine whether a barrier existed. Run `python build-gateways.py` to rebuild the connected lake and Gulf masks from the atlas depth tiles. The mouth cuts are modeling choices.

## Zoom detail

The renderer classifies water and land before smoothing displayed edges. The unsimplified Natural Earth 1:10m coastline loads below a 25° view. For selected regions below 15°, up to 45 available GEBCO 2025 hillshade tiles at 15 arc seconds can add relief, with only nearby tiles loaded. They never control flooding or the point readout. See [build-detail.py](build-detail.py) and [build-shore.py](build-shore.py) for inputs and reproduction.

## East Asia and closed basins

[Explore the Sea of Japan / East Sea](https://kalahari00.github.io/Tide-Atlas/east-asia.html). A hypothetical −500 ft Pacific closes four gateways in this grid. The lake then responds independently to freshwater, evaporation and overflow. The experiment uses a fixed basin footprint and a volume table derived from GEBCO with [build-japan-lake.py](build-japan-lake.py). The optional weather sequence is synthetic. The rival mechanisms for freshening surface water include river runoff and restricted marine exchange. The well-mixed model measures only relative changes in bulk salt concentration.

- Compare [Lee et al. (2008)](https://kalahari00.github.io/Tide-Atlas/east-asia.html?ref=lee) with [Zheng et al. (2023)](https://kalahari00.github.io/Tide-Atlas/east-asia.html?ref=zheng). The atlas borrows climate inputs and imposes closure as an experiment. The Lee preset retains the river setting.
- In [Ocean history](https://kalahari00.github.io/Tide-Atlas/east-asia.html?mode=history), select a point to set its date or sea level. Paper settings includes 84 dated samples from eight cores. Source credits, license links and age notes are in the Samples tab, [cores.json](cores.json) and [shelf.json](shelf.json). Ages locate samples on the atlas curve. A shell measurement alone does not determine local water level.

## Changing lakes

[Watch the Aral Sea retreat from 1960 to 2018](https://kalahari00.github.io/Tide-Atlas/lakes.html#aral). The graph, map and year slider use a single timeline. Select **Satellite years** to zoom in on 2000–2018. The same explorer appears on the [East Asia page](https://kalahari00.github.io/Tide-Atlas/east-asia.html#aral). The [Sea of Japan lake view](https://kalahari00.github.io/Tide-Atlas/east-asia.html?view=lake) still offers a separate water balance experiment.

- [Whole Aral Sea](https://kalahari00.github.io/Tide-Atlas/lakes.html#aral) uses the total area and percentage change from the 1960 baseline of 68,900 km².
- [North Aral](https://kalahari00.github.io/Tide-Atlas/lakes.html#north) shows the Kok-Aral Dam site and the 2004 outline for comparison. The permanent dam was completed in 2005.
- [South Aral](https://kalahari00.github.io/Tide-Atlas/lakes.html?year=2014#south) shows the dry eastern lobe in August 2014. Select 2015 to see the return of water. Switch between north and south to compare a single year.
- [Caspian bay history](https://kalahari00.github.io/Tide-Atlas/lakes.html#bay) compares the 1980 closure at Kara-Bogaz-Gol with limited flow in 1984 and removal of the dam in 1992. The chart uses annual inflow from [IOC Workshop Report 108 supplement, Table 4](https://www.jodc.go.jp/info/ioc_doc/Workshop/138836eo.pdf#page=19). Approximate bay areas interpolate between references in [Panin, p. 35](https://archive.iwlearn.org/caspianenvironment.org/NewSite/DocCenter/Contract%20Reports/Climate_Change/Report_Panin_TDA_CC_1.pdf#page=35) and [Lebedev and Kostianoy (2008), §8](https://doi.org/10.3319/TAO.2008.19.1-2.71(SA)).
- [Natural divide](https://kalahari00.github.io/Tide-Atlas/lakes.html#natural) uses illustrative terrain in divide.js. The lowest pass sets the elevation for joining the lakes or transferring water between them. The surface and storage tables come from one grid. The eastern and western basins have separate river inflows and a common net evaporation rate. The levels are hypothetical.

### Map credits and reproduction

Water surface areas come from Table 2.1, pp. 16–17 of [UNESCO (2020), Aral Sea and the Aral Region](https://www.cawater-info.net/library/eng/aral-sic-icwc-2020-e.pdf#page=16), a review by SIC ICWC. The atlas converts the reported values to km², sums the separate basins from 1986 and linearly interpolates two gaps (1966–69 and 1976–79). See [build-aral-history.py](build-aral-history.py) for source values and processing.

The 1960–1999 shorelines are illustrative. The atlas ranks terrain within the 1960 outline by modern GEBCO elevation and proximity to the 2000 remnants. It fits the extent to each year's reported or interpolated area. Fixed land texture comes from the 2014 NASA scene. The outlines cannot establish the location or timing of individual channel closures.

The 19 August images come from [NASA Earth Observatory, World of Change · Shrinking Aral Sea](https://science.nasa.gov/earth/earth-observatory/world-of-change/aral-sea/all-images/), Terra/MODIS, 2000–2018. The gold reference marks the 1960 shore. The atlas overlays approximate visible water edges derived from each image and the approximate dam site. Each August snapshot can differ from the reported area for the year. The graph uses the reported values.

Run `python build-whole-aral.py aral` to verify image hashes and regenerate whole-aral.json and a temporary 1960 mask. Use `python build-aral-history.py /path/to/tiles` to regenerate aral-history.json with the two GEBCO tiles listed in that script.

Source: EC JRC/Google. The Caspian and bay layers use [Global Surface Water v1.5](https://global-surface-water.appspot.com/download) from 1984–2024. See [Pekel et al. (2016), Nature 540, 418–422](https://doi.org/10.1038/nature20584). Run [build-caspian.py](build-caspian.py) in a separate working directory to regenerate the two rasters. The bay extent is illustrative and the main sea stays at a fixed level for context.

## Gulf landscape overlays

The [landscape guide](https://kalahari00.github.io/Tide-Atlas/rose.html#explore) contains five selectable regional outlines, four illustrative stage patterns and 19 additional channel hypotheses. See the [source notes](https://kalahari00.github.io/Tide-Atlas/sources.html#gulf-drawings).

- Run `python build-gulf-zones.py` to produce `gulf-zones.json` from the atlas tiles, river and sea-level series. It requires NumPy, SciPy, Pillow and contourpy.
- Run `python build-gulf-feeders.py GMT_TILE_DIRECTORY` to produce `gulf-feeders.json`. The script lists the GEBCO 2025 inputs and dependencies.
- [Rose’s paper on Academia.edu](https://www.academia.edu/386944/New_Light_on_Human_Prehistory_in_the_Arabo_Persian_Gulf_Oasis), [Figure 5](https://www.academia.edu/figures/1648644/figure-5-paleoshoreline-conuration-drainage-systems-and) and [Figure 2](https://www.academia.edu/figures/1648631/figure-2-new-light-on-human-prehistory-in-the-arabo-persian) open in separate tabs. The Sites view includes a 40-place reference index keyed to Figure 2, with links to the seven earlier Gulf localities mapped in the atlas. No source artwork is bundled or exported.
- Run `node tests/rose.mjs` to check regional geometry, routes, stage transitions, references and paper links.

## Pulse and shoreline comparisons

The [last 21,000 years](https://kalahari00.github.io/Tide-Atlas/atlas.html?pulse=all) include selectable markers across the world, East Asia and gateway timelines. The atlas computes rise and mean rate from the unchanged linear interpolation in record.json. Dotted peaks have illustrative comparison windows. [Timing and credit notes](https://kalahari00.github.io/Tide-Atlas/sources.html#pulses) distinguish global evidence from shoreline advance in the Persian Gulf.

[Compare Black Sea lake levels](https://kalahari00.github.io/Tide-Atlas/gateways.html?scenario=barrier&bed=-107&view=shelf) on the same one-minute grid. Low, middle and high are alternative starting conditions. The [outflow controls](https://kalahari00.github.io/Tide-Atlas/gateways.html?scenario=gradual&sill=-37) vary the crest and assumed lake height above it. The global curve approximates outside water. See the [evidence and assumptions](https://kalahari00.github.io/Tide-Atlas/sources.html#outflow).

## Running locally

Serve the repository root over HTTP, for example with `python -m http.server 8000`, and open the local server in a browser. No build, API key, or remote map provider is required. All assets are local. The site is configured for GitHub Pages at the root of main.

With Node.js 24 or later, run `node tests/pulses.mjs`, `node tests/black-levels.mjs` and `node tests/gulf-area.mjs` for marker windows, outlet tests and basin geometry. Run `node tests/gateways.mjs` to check reconnection scenarios, barrier settings and terrain detail. Run `node tests/lakes.mjs` to check the water balance, example outcomes and dated image coverage.

## What is modeled

These are illustrations of changing ocean access, using a fixed modern elevation grid and approximate horizontal plate displacement. Sill crossings represent the first available path for water. Flood duration, ice-sheet loading, local uplift and changing sediment are outside the model. River paths on exposed shelves are terrain-based hypotheses. Modern river references and ancient routes differ. Never use these maps for navigation, hazard assessment or flood planning.

Read the [methods and references](https://kalahari00.github.io/Tide-Atlas/?info=1) and [plate data notes](PLATES.txt). The WebP depth tiles use lossless encoding. For each one-arc-minute cell, the red channel minus 181 is signed, limited terrain height and the green channel minus 181 gives the sea-level threshold for marine access. A value of 233 denotes inland water. The separate color tiles depict shaded relief. The overview samples every sixth cell. The time series in record.json gives years BP, metres and, when available, the stack's one-sigma uncertainty.

## Data credits

Keep the [source-specific terms, changes and citations](https://kalahari00.github.io/Tide-Atlas/sources.html) with reused maps and data. The original map license does not replace third-party terms. Core samples retain separate CC BY 3.0 or 4.0 metadata. NASA imagery, EC JRC/Google water observations and structural data have their own notices. The [source page](sources.html) travels with this repository. Paper links identify evidence and give no blanket permission to republish article graphics.

- GEBCO Compilation Group (2025), [GEBCO 2025 Grid](https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29), via GMT. Derived map data and illustrations. [GEBCO terms](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use).
- [Natural Earth](https://www.naturalearthdata.com/) land, coastline, lakes, river vectors and Natural Earth II land cover.
- [Lambeck et al. (2014)](https://doi.org/10.1073/pnas.1411762111), readings from Fig. 4B and [Creel et al. archive](https://doi.org/10.5281/zenodo.7986160), time units converted. [Spratt & Lisiecki (2016)](https://doi.org/10.5194/cp-12-1079-2016), NOAA/WDS [data](https://doi.org/10.25921/rd66-5820), [study](https://www.ncei.noaa.gov/access/paleo-search/study/19982), 24–330 ka, accessed 13 December 2026.
- Regional estimates from [De Groeve et al. (2022)](https://doi.org/10.21942/uva.20029991.v2), resampled and quantized. This archive and the Creel archive are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Contains [PB2002](https://github.com/fraxen/tectonicplates), Peter Bird, converted by Hugo Ahlenius/Nordpil and csterling under [ODC-By 1.0](https://opendatacommons.org/licenses/by/1-0/).
- Font licenses for DM Sans and Source Serif 4 are provided in the fonts directory.

## Desert landscapes and settlement history

- [Submerged places](https://kalahari00.github.io/Tide-Atlas/submerged.html) brings together 33 entries with evidence classes, side-by-side maps and two references each. Open Layers in the world atlas to switch on the markers. The [Shigir Idol](https://kalahari00.github.io/Tide-Atlas/submerged.html?place=shigir&age=12050#reader) has two published carving dates for comparison across the end of the Younger Dryas.
- [All Arabia](https://kalahari00.github.io/Tide-Atlas/arabia.html) groups Rose’s numbered places into regions. It shows seven alluvial study areas and five basins. Three lake tests at Umm Athelah use independent 15″ terrain.
- [Green Sahara](https://kalahari00.github.io/Tide-Atlas/sahara.html) compares four basins and 229 dated rainfall estimates from four cores off western Africa. A blank interval means no automatic lake test. It does not establish dry conditions.
- [Indus Valley and deep time](https://kalahari00.github.io/Tide-Atlas/indus.html) has Indus towns, early stone tools, two reconstructions of land use, the Indus margin and Timta Cave isotope records and independent salt basin tests. Before 330,000 BP the map displays a modern locator.
- [Anatolia and northern Syria](https://kalahari00.github.io/Tide-Atlas/anatolia.html) has early villages, monumental buildings, ancient cities, two archaeological research grids, four lake records and a separate Lake Konya experiment.
- [Water, migration and the first cities](https://kalahari00.github.io/Tide-Atlas/settlement.html) compares dates in six regions from the Nile to the Yellow River. The bands show study intervals. They cannot quantify migration or population growth.

Run the regional build scripts from the repository root with the input folders documented at the top of each script. The network builders use GEBCO one-minute GMT JP2 files and the atlas land mask. The North African network also uses the Natural Earth 1:10m river dataset. For the western African core files see NOAA/WDS study 21091, Tierney, Pausata and deMenocal (2017), https://doi.org/10.25921/fk1z-zv66. [Regional methods, data citations and terms](https://kalahari00.github.io/Tide-Atlas/sources.html#drylands).

See the [research layer credits](https://kalahari00.github.io/Tide-Atlas/sources.html#indus) for licenses, limitations, citations and data transformations. The Younger Dryas interval is a comparison window, approximately 12,900–11,700 calendar years BP. Research overlays are independent of the coastline model. The regional network builder imports the drainage code in build-sahara-network.py. The regional place files contain narrative notes and study windows, with references on every entry.

Run all tests with Node.js 24 or later from the repository root using `for test in tests/*.mjs; do node "$test" || exit 1; done`.
