These files, the chart's finest coast in the areas index.json lists, and land-mask.bin, the
land mask's finer level in those areas, are a Derivative Database of OpenStreetMap, made available
here under the Open Database License (ODbL) 1.0, whose text is in LICENCE.TXT
(https://opendatacommons.org/licenses/odbl/1-0/).

© OpenStreetMap contributors. The data is from OpenStreetMap (https://www.openstreetmap.org), under
the ODbL; its copyright and licence: https://www.openstreetmap.org/copyright.

Source: the "land polygons" (WGS84, large polygons split) derived from OpenStreetMap's coastline
by osmdata.openstreetmap.de (https://osmdata.openstreetmap.de/data/land-polygons.html), as of
2026-12-13.

Changed by Kantai Kessen's scripts/buildOsmCoast.ts, which is the method of making these files from
that data (ODbL 4.6 b): the polygons clipped to the areas index.json lists, cut into tiles of
0.25 degree with longitudes west of 15E given 360 more, edges longer than a quarter of a degree
divided, points rounded to 0.00001 of a degree, and the coast written as lines of its own without
the edges where the data was split into chunks. Where OpenStreetMap's coastline runs across a
harbour's mouth and the harbour inside is mapped as a water area (the "waters" index.json lists,
each OpenStreetMap's multipolygon relation for it, of the date its file in scripts/osm/ gives), the
water is cut out of the land polygons, the coastline across the mouth is left out, and the water's
shores and islands are the coast there. land-mask.bin is a grid of land and sea worked
out from them, in the format src/sim/world/landMask.ts describes. Outside those areas nothing is
from OpenStreetMap.

Where a wartime coast has been traced (../wartime/index.json lists the places and their coverage),
OpenStreetMap's land is cut away inside the coverage and the wartime coast is drawn there from its
own files in ../wartime/, which hold nothing from OpenStreetMap and are not under the ODbL. The coast
these files draw along a coverage's edge, where OpenStreetMap's land meets the wartime coast's sea or
the other way about, is worked out from both. In land-mask.bin the cells inside a coverage are
worked out from the wartime coast, which is in the public domain; the file as a whole is under the
ODbL. Elsewhere in those areas nothing in these files is from any other source.
