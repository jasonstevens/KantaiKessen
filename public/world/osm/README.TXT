These files, the chart's finest coast in the areas index.json lists, and land-mask.bin, the
land mask's finer level in those areas, are a Derivative Database of OpenStreetMap, made available
here under the Open Database License (ODbL) 1.0, whose text is in LICENCE.TXT
(https://opendatacommons.org/licenses/odbl/1-0/).

© OpenStreetMap contributors. The data is from OpenStreetMap (https://www.openstreetmap.org), under
the ODbL; its copyright and licence: https://www.openstreetmap.org/copyright.

Source: the "land polygons" (WGS84, large polygons split) derived from OpenStreetMap's coastline
by osmdata.openstreetmap.de (https://osmdata.openstreetmap.de/data/land-polygons.html), as of
2026-12-11.

Changed by Kantai Kessen's scripts/buildOsmCoast.ts, which is the method of making these files from
that data (ODbL 4.6 b): the polygons clipped to the areas index.json lists, cut into tiles of
0.25 degree with longitudes west of 15E given 360 more, edges longer than a quarter of a degree
divided, points rounded to 0.00001 of a degree, and the coast written as lines of its own without
the edges where the data was split into chunks; land-mask.bin is a grid of land and sea worked
out from them, in the format src/sim/world/landMask.ts describes. Inside those areas nothing in
these files is from any other source, and outside them nothing is from OpenStreetMap.
