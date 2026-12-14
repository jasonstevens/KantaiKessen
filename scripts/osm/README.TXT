These files are waters from OpenStreetMap (https://www.openstreetmap.org) that its coastline closes
off as land, each a multipolygon relation as scripts/fetchOsmWater.ts read it from the OpenStreetMap
API, with its relation, version and date in the file. scripts/buildOsmCoast.ts cuts them out of the
land polygons (doc/data/sources.md, "The OpenStreetMap coast").

© OpenStreetMap contributors. The data is under the Open Database License (ODbL) 1.0
(https://opendatacommons.org/licenses/odbl/1-0/; its text is in ../odbl-1.0.txt); its copyright and
licence: https://www.openstreetmap.org/copyright.
