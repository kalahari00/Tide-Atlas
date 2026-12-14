# Lake Titicaca water levels

## Credit for the atlas

Stéphane Guédron (2023), [Data base Lake Titicaca lake level](https://doi.org/10.17632/9fkdt5j35v.1), Mendeley Data, version 1, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Tide Atlas converted the modeled levels and uncertainty limits to a table, added approximate years before present and rounded elevations to 0.01 m. See [Guédron et al. (2023), PNAS 120, e2215882120](https://doi.org/10.1073/pnas.2215882120) for the reconstruction from eight sediment cores, maps and archaeological interpretation.

## Reading the record

The 78 rows span 6000 BCE to 1900 CE. Elevations are metres above sea level. The lower and upper values reproduce the model envelope in the archive. They are distinct from alternative lake-level scenarios. Differences of centimetres should not be interpreted as evidence of such precision.

The original signed years include zero. Approximate years BP follow the workbook's continuous numerical convention of 1950 minus the signed year. Keep the published historical dates for display. The record has a gap from 4000 BCE to 2400 BCE (approximately 5950–4350 BP). The authors infer exceptionally low water in the southern basin from missing sediment. Leave the interval unconnected. There are no reconstructed samples after 1900 CE. The elevations describe a local lake, independent of global sea level. A waterline reconstruction below the modern surface needs lakebed elevations.

The JSON array preserves the workbook order from youngest to oldest. Each row contains approximate age BP, modeled mean, modeled minimum, modeled maximum and the original signed year. CSV column labels follow the same order. The files reproduce the second worksheet, using columns A, B, E and D. The cumulative error in column C is already represented by the two bounds. Blank rows are skipped. No smoothing or interpolation is applied.

## Reproduction

Run `python3 build-titicaca.py` with Python 3.8 or later to download the [version 1 archive](https://data.mendeley.com/public-api/zip/9fkdt5j35v/download/1) and write both tables. No Python packages are required. For systems where Python cannot fetch the archive directly, the downloader also supports the system curl command. Alternatively, select **Download All** on [Mendeley Data](https://data.mendeley.com/datasets/9fkdt5j35v/1) and run `python3 build-titicaca.py path/to/download.zip`. The original XLSX is accepted as well. Pass `--out PATH` for a different output folder or `--json-only` to omit the CSV.

The script verifies the SHA-256 checksum of the uncompressed version 1 workbook against the [archive metadata](https://data.mendeley.com/public-api/datasets/9fkdt5j35v/files?folder_id=root&version=1).

`8d68ed0f372780dc48856111aca8292081f34cafc59538c681eaf689490c9fa3`
