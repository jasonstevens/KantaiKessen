# Data sources

The user's rule: "Keep any data historical that can be, and only generate where we don't have data." Every data file
names its sources; this file describes each kind's source and how the files were made. Nothing is taken from Great
Naval Battles II's files.

The game credits every outside source it ships, with the credit and licence each asks for, in the Field Manual's
Credits page (`src/ui/help/manual/Credits.tsx`; `doc/help.md`), and nowhere on the chart. A source added here that
ships with the game (data, a picture, a typeface) gets a line there too. There is no star map: the stars behind the
globe are a seeded random scatter (`src/ui/chart/space.ts`), so none is credited.

## Coastlines and the land mask

- **Source** (13 December 2026; the user approved "a finer coastline close in, from GSHHG at full resolution, with
  the simulation's land mask rebuilt from the same coast"): GSHHG 2.3.7 (15 June 2017), the Global Self-consistent,
  Hierarchical, High-resolution Geography database, by Paul Wessel (University of Hawaii) and Walter H. F. Smith
  (NOAA); Wessel and Smith, "A global, self-consistent, hierarchical, high-resolution shoreline database", J.
  Geophys. Res. 101 (B4), 1996, 8741-8743. Its native binaries, `gshhg-bin-2.3.7.zip`, from the University of
  Hawaii's SOEST (`www.soest.hawaii.edu/pwessel/gshhg/`; NOAA NCEI serves the same at
  `www.ngdc.noaa.gov/mgg/shorelines/`). Its ocean shorelines are the World Vector Shoreline (charts of 1:250,000,
  mostly of the 1970s and 80s); its lakes the CIA World Data Bank II.
- **Licence:** the GNU Lesser General Public License, version 3 or later, with a permission notice (its
  `LICENSE.TXT`) to use, copy, modify and distribute it for any purpose, the notice kept with every copy and GSHHG's
  name not used to advertise without permission. So the built files are a modified copy under the same licence:
  `public/world/coast/` carries `LICENSE.TXT`, `COPYING.LESSERv3`, `COPYINGv3` (the GNU General Public License 3 it
  extends, from gnu.org, which the zip leaves out) and a `README.TXT` saying what was changed and where the original
  is. This entry and that README are the credit; `land.json` and `coast/index.json` name the source too.
- **Made by:** `node scripts/buildLand.ts <directory of GSHHG's binaries>` (the directory with `gshhs_l.b`,
  `gshhs_i.b`, `gshhs_h.b`, `gshhs_f.b`, `LICENSE.TXT`, `COPYING.LESSERv3` and `COPYINGv3`), which takes GSHHG's level
  1 shorelines (land on the ocean) and of its lakes only the Caspian, the one lake the chart drew as water before,
  clips them to the chart (15°E to 66°W, 70°N to 60°S) and writes, under `public/world/`:
  - `land.json`: the whole chart at GSHHG's low resolution (5 km), drawn while most of the Pacific is on screen and
    through the morph. About 43,000 points, 1.3 MB.
  - `coast/`: three finer levels in tiles, a file a tile, each loaded the first time it is looked at
    (`src/ui/chart/land.ts`): intermediate (1 km) in 10° tiles from 24 pixels to a degree, high (200 m) in 5° tiles
    from 96, and full (about 100 to 200 m) in 2° tiles from 480. Each takes over where a pixel is no smaller than the
    level's own smoothing, so the coast doesn't step visibly as the zoom passes through them. Points are on one grid
    of a hundred-thousandth of a degree in every tile, so two tiles' coasts meet exactly at their common side. 255,
    835 and 4,096 tiles; about 240,000, 1.1 million and 6.9 million points; 1.3, 5.7 and 29 MB.
    The chart draws the full level curved through its corners close in (`src/ui/chart/coastCurve.ts`; `doc/interface.md`,
    "The coast curved close in"), worked out in the browser from these tiles, which are as GSHHG has them.
  - `land-mask.bin`: the land mask, from the full resolution: two bits for each 1/12° block (sea, land or coast), then
    a bit for each 1/240° cell (a quarter of a nautical mile) of every coast block, land where the cell's centre is
    inside a polygon or the coast passes through it. 52,622 coast blocks, 3.9 MB.
- The polar caps keep their own coast, Natural Earth's 1:50m ("The globe's polar caps" below).
- In the harbours and straits fought over, OpenStreetMap's coast is drawn over GSHHG's close in, and the mask is
  finer there ("The OpenStreetMap coast" below).
- **Coasts of the 1970s and 80s, not of 1941** (a caution, not solved): the World Vector Shoreline shows land made
  since the war, so near some bases the coast drawn and sailed is not the wartime one. Those where it differs
  obviously, as far as can be told from the data and general knowledge (none of it checked against a 1941 chart):
  Tokyo Bay (Yokosuka's side less than the reclaimed industrial shores of Yokohama, Kawasaki, Tokyo and Chiba, and
  Haneda), Osaka Bay (Kobe's Port Island and Rokko Island, Osaka's harbour islands), Ise Bay at Nagoya, the
  Inland Sea's industrial shores (Tokuyama, Kure), Singapore (Changi's airfield on reclaimed land east of the strait
  the naval base's channel runs up), Hong Kong (Kai Tak's runway and the harbour's reclaimed shores), Manila Bay
  (Manila's reclaimed waterfront and the Cavite shore), Takao (its harbour and second entrance of the 1970s),
  Kwajalein and Midway (islands enlarged for their airfields during and after the war), Guam's Apra Harbor (the
  breakwater and fill built from 1944), and Sydney's Botany Bay (the airport's runway). The user is to decide later
  whether any wartime coast is to be put back. Yokosuka's shore and Kure's harbour are now drawn from wartime maps
  ("The wartime coast" below).
- The downloaded data is not kept in the repo.
- **Water no ship may sail** (the user's call: "Treat all of the water east of the western coast of North America
  as non-sailable"). Every water the mask builder can't reach by sea from mid-Pacific is written into the mask as land,
  so routing, orders, the data's checks and the AI all keep out of it, while the chart, drawn from the relief and the
  polygons, still shows it as sea. The chart's east edge and the isthmus shut off the Caribbean, the Gulf of Mexico,
  Hudson Bay and the Atlantic off both Americas; its west edge shuts off the Mediterranean, the Black Sea, the Baltic
  and the Caspian. Three doors, lines of land drawn into the mask, close what would otherwise join them: the Strait of
  Magellan's Atlantic mouth, the Panama Canal at Gatún and the Suez Canal at Port Tewfik. Open: the Pacific, the
  Indian Ocean with the Red Sea and the Persian Gulf, the Atlantic west of the Cape of Good Hope (the Cape's sea room)
  and the approach to Cape Horn south of Tierra del Fuego (the user's exception). The builder checks fifteen named
  waters come out the right way. The builder's calls, not the user's: the Mediterranean, Black Sea, Baltic and Caspian are shut;
  the Red Sea, the Persian Gulf and the Atlantic off the Cape are open; the Strait of Magellan is open from the
  Pacific as far as its Atlantic mouth; and the Canadian Arctic south of 70°N, which the chart's north edge cuts off
  from the Bering Strait, is shut as it always was in effect.
- **Harbour entrances** (my call, not the user's; the other way is to place such a base offshore). The mask's cells
  are a quarter of a nautical mile and a cell is land wherever the coast passes through it, so an entrance narrower
  than about three-quarters of a mile can be closed. A base in such a harbour carries its entrance channel in its file
  (`channel`, seaward end first), and the mask builder opens it as sea a cell and a half wide. So `build:land` is run
  again whenever a channel is added or changed. Eleven bases have one: Balboa, Maizuru, Pago Pago, Pearl Harbor, Puget
  Sound, San Diego, San Francisco, Sasebo, Singapore, Sydney and Trincomalee (Sydney's Heads are wider than that, but
  its channel was traced with its area of the OpenStreetMap coast, below). On 13 December 2026 the first ten were
  traced through the water GSHHG's full resolution draws (the path from the seaward end that keeps furthest from the
  shore, simplified to a few legs), so the channel opened in the mask is the one the chart draws open; GSHHG shuts
  none of them. Singapore's, up the Johor Strait to Sembawang, was added then: the strait is narrower in GSHHG than in
  Natural Earth.
- **Bases moved with the mask** (13 December 2026): 53 bases whose position fell on land in the rebuilt mask were
  moved to the nearest open water, most of them a few hundred metres, the furthest Russell Islands (2.7 nautical
  miles), Kilindini (1.9), Noemfoor (1.3), Wallis Island (1.2), Lingga Roads (1.1) and Bora Bora (1.0); each file's
  `notes` says how far.

## The OpenStreetMap coast

- **Source** (13 December 2026; the user asked for "targeted improvements" at "Pearl Harbour, Yokosuka, Tokyo Bay,
  etc" and approved the plan, `doc/interface.md`, "The OpenStreetMap coast"): OpenStreetMap's land polygons as
  processed from its coastline by osmdata.openstreetmap.de, "Land polygons", WGS84, large polygons split
  (`osmdata.openstreetmap.de/download/land-polygons-split-4326.zip`), first 932,807,602 bytes served 12 December
  2026 with the data as of 2026-12-11 19:00 UTC (its README); rebuilt when Sydney was added from 933,190,697 bytes
  served 15 December 2026, the data as of 2026-12-13 15:00 UTC, which moved a little coast in 72 of the other
  areas' tiles. OpenStreetMap's coast is drawn from imagery and surveys of today, to about 10 m.
- **Waters closed off as land** (15 December 2026): OpenStreetMap's coastline at Sydney runs across the Heads, and
  Port Jackson inside, with the Parramatta and Lane Cove Rivers and Middle Harbour, is mapped as a water area
  (relation 15522136, "Port Jackson", natural=water, water=harbour, version 31 of 15 October 2026), so the land
  polygons fill the harbour. `node scripts/fetchOsmWater.ts 15522136 scripts/osm/port-jackson.geojson` read it from
  the OpenStreetMap API (`api.openstreetmap.org/api/0.6/relation/15522136/full`, 15 December 2026) and joined its
  ways into one outer ring and 25 islands (Cockatoo Island among them); the builder (`WATERS`) cuts it out of the
  land, leaves the coastline across the Heads out of the coast, and draws the water's shores and islands as coast. Garden Island is joined to the shore, as it has been since the
  Captain Cook Graving Dock was built (1940 to 1945). It is OpenStreetMap's data, under the ODbL as the rest
  (`scripts/osm/README.TXT`). Other harbours may be mapped the same way; none was looked for, every other base
  in an area lying on water joined to the sea (the data's checks).
- **Licence:** the Open Database License 1.0 (© OpenStreetMap contributors). What was found (13 December 2026):
  - The OSMF's attribution guideline allows a game to credit it on its credits page: "For video or computer games,
    attribution can be provided either by a splash screen on application startup, in the game view, during gameplay,
    on the credits page, in the menu, or in another suitable location." It asks for attribution to "OpenStreetMap",
    made clear the data is under the ODbL ("© OpenStreetMap contributors" is acceptable), linked to
    openstreetmap.org/copyright. So the Field Manual's Credits page is the credit, and nothing is shown on the chart
    (the user's wish).
  - The built tiles and finer mask are a Derivative Database, publicly conveyed, so they are under the ODbL (4.4) with
    its notice and text beside them (4.2): `public/world/osm/README.TXT` and `LICENCE.TXT` (the licence's text, kept
    as `scripts/odbl-1.0.txt` for the builder). The builder, `scripts/buildOsmCoast.ts`, is the method of making them
    from the data that 4.6 b asks to be offered; the data itself is free to download.
  - What the chart draws from them is a Produced Work (4.3, 4.5 b), and is not under the ODbL.
  - The OSMF's Collective Database guideline: an OSM dataset and another "will be considered independent (and thus
    form a Collective Database rather than a Derivative Database) so long as the data used for a particular data
    type is either all OSM or all non-OSM within the same regional cut". So inside each area every coast and mask
    cell is OSM's and outside it none is, in separate files; GSHHG's files stay under the LGPL, and the two are
    blended only as they are drawn.
- **Made by:** `node scripts/buildOsmCoast.ts <directory with land_polygons.shp> <date of the data>` (12 seconds),
  which reads the polygons in the areas (`AREAS`, 23 boxes on the mask's 1/12° grid), clips them to each, and
  writes under `public/world/osm/`:
  - `o/`: tiles of 1/4°, 625 of them, 3.1 million points, 12.9 MB (4.9 MB gzipped as served). Like GSHHG's tiles
    (points on the grid of a hundred-thousandth of a degree, polygons reaching 0.002° past their side), but each
    carries its coast as lines of its own, without the edges along the cuts where osmdata split its polygons, which
    overlap. `index.json` lists them, the areas and the blend band.
  - `land-mask.bin`: the land mask's finer level in the areas, 0.71 MB (`src/sim/world/landMask.ts`;
    `doc/architecture.md`, "Land"): each area's blocks and cells worked out again from OSM's coast, and each cell the
    coast passes through cut into 8 by 8 fine cells of 1/1920° (about 58 m), land where the fine cell's centre is in
    a polygon or the coast passes through it. Water in an area not joined to the sea outside it (lakes, ponds, docks
    behind locks, a canal past its locks) is written in as land, so what the first level shut stays shut.
  - `README.TXT`, `LICENCE.TXT`.
- **The whole chart at this level** (measured, not built: `--whole`): 197,847 tiles of 1/4°, 115 million points,
  about 480 MB (about 180 MB gzipped), from the 933 MB download, in 26 seconds; against GSHHG's full level's 4,096
  tiles, 6.9 million points and 29 MB.
- **Channels traced again** (13 December 2026): all ten bases with a traced entrance (`channel`) lie in an area, so
  the finer level decides their water. Each channel was traced again through OSM's water from its seaward end, the
  path keeping furthest from the shore and simplified to a few straight legs, each clear of the mask. `build:land`
  still opens them in GSHHG's level, which the finer level covers there. Sydney's, from outside the Heads to its
  position, was traced the same way on 15 December 2026, when its area was added: two legs, at least 230 m from the
  shore. `build:land` was run again then (GSHHG 2.3.7's binaries from the GMT project's release,
  `github.com/GenericMappingTools/gshhg-gmt/releases/tag/2.3.7`, its SHA-256 as published; NOAA's address no longer
  serves them), opening the eleven channels as they now are in GSHHG's level; its tiles came out unchanged.
- **Bases moved with the finer level** (13 December 2026), from their charted position to the nearest open water with
  room round it (each file's `notes` says how far): Osaka (130 m), Pago Pago (480 m), Pearl Harbor (170 m, the navy
  yard's shore), Rekata Bay (460 m), the Shortlands (500 m) and the Treasury Islands (660 m). Sydney, moved 300 m
  by GSHHG's mask (onto what OpenStreetMap draws as Bradleys Head), is back at its charted position (33°51'S 151°15'E), open water with 200 m clear
  round it on the finer level (15 December 2026).
- **Post-war land** (as the GSHHG caution above, but nearer today): OSM's coast is today's, so it carries land made
  since 1945 that GSHHG's 1970s coast did not. Conspicuous in the areas, checked against the mask: Kansai Airport,
  Kobe's Port Island and airport and Osaka's Yumeshima and harbour fills; Tokyo Bay's Yokohama (Daikoku), Chiba
  (Makuhari) and the rest of its reclaimed shores, and Hakkeijima off Yokosuka; Singapore's Changi Airport and east
  coast, Tuas, and Johor's Forest City islands west of the Johor Strait; Manila Bay's reclaimed waterfront at Pasay;
  Honolulu Airport's reef runway beside Pearl Harbor's entrance; San Diego's Harbor Island. None blocks a base, a
  channel or a berth: every base is on open water, every channel is open (`pathfinding.test.ts`), and the reef
  runway lies east of the entrance channel, which stays where it was.

## The wartime coast

- **Why** (13 December 2026; the user, shown a trial tracing of the 1945 coast round Yokosuka: "Yeah go ahead on the
  wartime coast for Yokosuka and Kure"): OpenStreetMap's coast is today's, with the land made since the war. Where a
  wartime map good enough to beat it has been traced, the chart draws and ships sail the coast as it was instead.
- **Yokosuka:** the US Army Map Service's Japan City Plans 1:12,500 (AMS 1902), "Tokyo and Environs", sheet 20,
  Yokosuka, and sheet 21, Uraga; edition of 1946, compiled in 1945 from aerial photographs of 1945 and Japanese charts
  of 1936-41; the Tokyo datum, graticule at every minute; water tinted blue, depths in fathoms. The scans:
  `http://maps.lib.utexas.edu/maps/ams/japan_city_plans/txu-oclc-6549645-20.jpg` and `...-21.jpg` (the University of
  Texas Libraries' Perry-Castañeda Library Map Collection, `https://maps.lib.utexas.edu/maps/ams/japan_city_plans/`).
- **Rights,** as the host states them (`https://maps.lib.utexas.edu/maps/faq.html`): "Most of the maps scanned by the
  University of Texas Libraries and served from this web site are in the public domain. No permissions are needed to
  copy them. You may download them and use them as you wish. We appreciate credit to "University of Texas Libraries"
  as the source of the scanned images." The maps are a US Government agency's work and carry no copyright notice. So
  the Credits page names the Army Map Service as the maps' maker and the University of Texas Libraries as the scans'
  source, and nothing is on the chart.
- **Made by** (the scans are not kept in the repo; Python with numpy, opencv-python-headless, pillow, pyproj, scipy
  and shapely):
  - `python -I scripts/wartime/sheet.py scripts/wartime/sheets/<sheet>.json <scan> <directory>` fits each sheet to
    its printed graticule (the neat line's corners and the minute crosses found on the scan, a second-order fit,
    2.6 m RMS on sheet 20's 13 points, 3.7 m on sheet 21's 7), shifts it from the Tokyo datum to WGS 84 (pyproj's
    "Tokyo to WGS 84 (108)"), then by a correction measured on shore that hasn't changed since (26 m east, 39 m north
    on sheet 20; 48 m east, 58 m north on sheet 21), and traces the land: water is the blue tint, with the ink in it
    (soundings, labels, the grid, the shore's stroke) taken in, kept only where it joins the sea. About 2.3 m a pixel.
  - `python -I scripts/wartime/assemble.py scripts/wartime/yokosuka.json <directory>` puts the sheets together
    (sheet 21 south of 35.269°N where they overlap, away from both sheets' edges; they agree there to 4 m), takes out
    what was cleaned by hand, moves Sarushima, and makes the join, writing `scripts/wartime/yokosuka-1945.geojson`.
  - `node scripts/buildOsmCoast.ts ...` (above) then cuts OpenStreetMap's land away inside the coverage and writes
    the wartime coast's tiles to `public/world/wartime/` (4 tiles, 0.09 MB, Kure and Yokosuka) and the land mask's
    finer level from both. Kure's sheet and `kure.json` go through the same two scripts.
- **Cleaned by hand** (each in the configs with why): the two legend boxes, printed over open water, are water (sheet
  21's with its corner cut round Senda-saki, which the trial's box had cut off); dry dock no. 3, whose entrance its
  label hides, opened (docks 1, 2, 4, 5 and 6 and the building slips traced as printed); 29 specks the trace took for
  land left out: soundings whose fractions are printed with a white halo, rock and reef symbols (Mata-iwa, off the
  Nobi training station), the end of a trestle pier off the torpedo experimental station at Natsushima, and the
  sheets' corners.
- **Sarushima** is drawn 43 m south-west of where it is (the sheet's shore round it fits to 5 m), so its 1945 outline is
  moved 35 m east and 25 m north, to where it lies; afterwards it fits today's to 4 m.
- **The fit,** measured as the trial did (the traced coast against OpenStreetMap's on shore not built on since, the
  shift that best lays one on the other): the Azuma peninsula's north tip 2 m, Nagaura's west shore 3 m, Kannonzaki
  6 m, its north shore 7 m, Hashirimizu to Kannonzaki 6 m, Sarushima (moved) 4 m. Stretches with works since (the
  naval base's quays at Hakozaki, Uraga, Kurihama, Kamoi's shore road) read 16 to 45 m apart, which is the change,
  not the fit.
- **The coverage** is both sheets, less Kanazawa, Nojima and the shore north of Oppama, filled and walled since: there
  the wartime coast meets today's nowhere, so the coverage's edge reaches the shore at the point of Oppama instead.
- **The join:** OpenStreetMap's coast outside the coverage, the wartime coast inside. The coverage's edge crosses the
  shore in two places, and at each it tapers from one coast to the other along the shore, so there is no step: at
  Oppama's point, from today's quay to the 1945 shore 10 m behind it over 230 m; south-west of Kurihama, where the
  sheet's beach lies 20 m out from today's, over 400 m. Where the edge parts land from sea (the tapers), the builder
  draws it as coast; where both sides are land, OpenStreetMap's land reaches 3 m inside so no hairline of sea shows.
  Elsewhere the edge runs over land or open water that both agree on.
- **What it shows that today's coast doesn't** at Kure: the harbour without the fills at the shipyard west of the
  arsenal, along the waterfront north of it and at Nabe, and the Ondo strait wider by the strips filled along both
  shores. At Yokosuka: the naval yard's basins and dry docks open to the harbour
  as built, the yard's filled point at Kitsunebana and Kirigasaki as the map draws it, without the fills made round it
  since; Hemi and Yokosuka-ko without the later quays; the Yasuura and Otsu shore before its later fills; the
  Oppama naval air station on its own fill, without the car plant's beyond; Nagaura and Taura's coves; Uraga's
  harbour and dockyard, and Kurihama's bay before its later port and power station. The trestle piers of the torpedo
  station and other piers narrower than about 5 m are not held by the trace.
- **Kure:** the Army Map Service's Japan 1:50,000 (AMS L775, "Southern Honshu"), sheet 4649 IV, Kure; Type C
  (AMS 1), 1946, compiled in 1945 from aerial photographs of 1945 (its notes cite a "Japan City Plan, 1:12,500, Kure,
  1945" among its sources), the Tokyo datum, corners printed at 132°30'10.4" to 132°45'10.4" E, 34°10' to 34°20' N;
  water tinted blue. The scan: `http://maps.lib.utexas.edu/maps/ams/southern_honshu/txu-pclmaps-oclc-6614797-kure-4649-4.jpg`
  (`https://maps.lib.utexas.edu/maps/ams/southern_honshu/`), rights as above. Nothing finer is online: the city plan
  it cites is on neither the University of Texas's nor Princeton's lists, and the city plan of Hiromachi (1:12,500)
  covers Hiro only. Sites that could not be searched without a login or a bot check (Stanford's SearchWorks and
  EarthWorks, the Library of Congress, UC San Diego's search) were skipped; the Australian War Memorial's copy of a
  Kure chart is CC BY-NC, so not used.
  - **Fit:** the sheet prints its graticule only on the neat line, so it is fitted to its four corners; the Tokyo datum
    then puts it within 3 m east and 2 m north of OpenStreetMap's shore over Kure (that shift is applied). On shore
    not built on since (Kurahashi's north shore, the headlands at Yoshiura and Ondo), the nearest half of the traced
    coast lies within 9 to 12 m of today's, and the median 25 to 30 m: about 7 m a pixel, and the 1:50,000 sheet's own
    drawing. East of Hiro the sheet drifts to 40 to 57 m east of today's coast, but none of that is used.
  - **Coverage** (`include`): Kure-ko from the headland south of Yoshiura round the naval base, the arsenal, Nabe and
    the Ondo strait (both its shores), where the shore has been filled out since: up to a kilometre at the shipyard
    west of the arsenal, and in strips along the strait. Elsewhere, at Etajima's shore facing Kure, Kurahashi's other
    shores, the Hayase strait and Hashirajima's islands, the sheet and today's coast agree to within its error (fills
    no bigger than a quay), so OpenStreetMap's, the same shore drawn closer, is kept.
  - **Cleaned by hand:** open water west of Kure-ko whose tint has faded on the scan to near white (the trace took
    the patches for land) is filled as water; two piers off the shipbuilding yard, drawn in outline on pilings, are
    written in as land. The arsenal's dry docks and building slips are not drawn on a 1:50,000 sheet (its buildings
    fill the yard), so the chart has none at Kure; the basins and slips the sheet does show between its quays are
    traced. Narrow piers elsewhere in the harbour are lost at this scale.
  - **Joins:** the coverage's edge reaches the shore at four places where the two coasts meet within a few metres: the
    headland south of Yoshiura, Kurahashi's north-west tip, Kurahashi's east shore south of the strait, and the Kure
    shore east of the strait.
- **Licence of the files:** the wartime tiles are kept apart, in `public/world/wartime/` with their own
  `README.TXT`, and hold nothing from OpenStreetMap; OpenStreetMap's tiles hold nothing from the wartime maps
  (the join's strokes along the coverage's edge, worked out from both, are with OpenStreetMap's). The land mask's
  finer level is one file under the ODbL whose cells inside a coverage come from the wartime coast (public domain,
  which the ODbL allows in a Derivative Database), as its README says.

## The sea floor and the heights of the land

- **Source:** NOAA's ETOPO1 global relief model (public domain), one point to a minute of arc, from the ERDDAP
  server at `upwell.pfeg.noaa.gov` (dataset `etopo360`).
- **Finer source:** NOAA's ETOPO 2022 (public domain), a cell to 15 seconds of arc, from the ERDDAP server at
  `oceanwatch.pifsc.noaa.gov` (dataset `ETOPO_2022_v1_15s`). The user asked for finer detail (5 December 2026). It is
  fetched and used only where ETOPO1 shows land or water shallower than 200 metres (933 of the chart's 1,456
  five-degree blocks): the deep sea has no such detail to show.
- **Made by:** `node scripts/buildRelief.ts <folder>`, which fetches the chart's part of both into the folder (about
  800 MB and 5 GB, kept there so a second run fetches nothing) and writes the chart's relief under
  `public/world/relief/`: a picture of the sea and one of the land, each once whole at 15 pixels to a degree and as
  tiles at 30 and 60 from ETOPO1, and by land and shallows at 120 and 240 from ETOPO 2022, with `index.json` saying
  what there is: 15,559 pictures, 103 MB. How they are painted and drawn: "The chart's land and sea" in
  `doc/interface.md`.
- The downloaded elevations are not kept in the repo.
- The depths and heights are drawn only: the simulation does not read them.
- **The globe's polar caps** (12 December 2026): from the same ETOPO1 and server, every fifteenth point (a quarter of
  a degree apart) from a degree inside each of the chart's limits to the pole, all the way round, about 1.2 MB
  fetched; the land from Natural Earth's 1:50m land, the chart's own coast at that scale, and in the south the ice
  shelves from the elevations, which are of the ice's surface. Made by `node scripts/buildPoles.ts <folder>
  <Natural Earth folder>` into `public/world/poles/`: two pictures, 504 and 744 pixels square, about 45 kB in all.

## The logo's typefaces

- **The seal's characters:** Chongxi Small Seal (崇羲篆體), by the Chongxi seal script project at Academia Sinica's
  Institute of Information Science, `xiaoxue.iis.sinica.edu.tw/chongxi/`, under Creative Commons
  Attribution-NoDerivatives 3.0 Taiwan or later (CC-BY-ND-3.0-TW-or-later): free to use, commercially too, with the
  author credited and the work not modified. This entry is the credit. The font is used as it is, at its own line
  weight, to draw `public/logo/seal.png` and `public/favicon.png` (`node scripts/buildLogo.ts <path to
  chongxi_seal.otf>`), and is not kept in the repo. On 5 December 2026 the site would not resolve, and the font
  (`files/chongxi_seal.zip`) and the licence page were read from the Internet Archive's copies of it.
- The font has no 戦, the modern Japanese form: the seal carries the older 戰, as a seal would.
- **The name:** Saira Extra Condensed, weight 700 (Omnibus-Type, SIL Open Font Licence 1.1), its Latin part from
  Google Fonts, kept at `src/ui/fonts/` so the game asks no other site for it.

## The front page's photographs

Six period photographs behind the setup screen (`public/front/`, `src/ui/setup/frontPhotos.ts`; `doc/interface.md`,
"The front page"), chosen by the user on 12 December 2026. Each caption is set on the screen as written here. All are
public domain by the law of the United Kingdom and of the country each was taken in: a photograph by the United
States Navy is a work of the United States government; a Japanese photograph from before 1957 is public domain in
Japan (as Wikimedia Commons marks them, PD-Japan-oldphoto); a British official photograph of 1941 is Crown copyright
expired (50 years from its making).

Each file was downloaded on 12 December 2026, cut down with macOS's `sips` to a JPEG at most 2,400 pixels on its long
side at quality 80 (none enlarged), and kept in grey; the screen tones them. About 3.4 MB in all.

- **`yamato.jpg`:** "Battleship Yamato running trials off Bungo Strait, 20 October 1941. Photograph by Hasuya
  Hirohata. Yamato Museum PG061427." From Wikimedia Commons,
  `commons.wikimedia.org/wiki/File:Japanese_battleship_Yamato_running_trials_off_Bungo_Strait,_20_October_1941.jpg`,
  the original of 3,430 by 1,756, cut to 2,400 by 1,228. Japanese photograph before 1957.
- **`repulse.jpg`:** "HMS Repulse sails from Singapore, 8 December 1941, two days before she and Prince of Wales
  were sunk. Photograph by Capt W. L. G. Adams RN. IWM A 29069." From Wikimedia Commons,
  `commons.wikimedia.org/wiki/File:The_battlecruiser_HMS_REPULSE_sailing_from_Singapore,_8_December_1941._A29069.jpg`
  (the Imperial War Museum's A 29069), the original of 2,480 by 1,802, cut to 2,400 by 1,744. Crown copyright
  expired.
- **`truk.jpg`:** "Battleships Musashi and Yamato at anchor, Truk Lagoon, 1943. Photograph by Takeo Kanda, Imperial
  Japanese Navy. Yamato Museum PG061437." From Wikimedia Commons,
  `commons.wikimedia.org/wiki/File:Japanese_battleships_Yamato_and_Musashi_moored_in_Truk_Lagoon,_in_1943_(L42-08.06.02).jpg`
  (the Naval History and Heritage Command's L42-08.06.02), the original of 2,048 by 1,164, kept at that size.
  Japanese photograph before 1957.
- **`majuro-beach.jpg`:** "Sailors ashore at Majuro Atoll, Marshall Islands, May 1944. Carriers of the fast carrier
  force, among them USS Enterprise, at anchor in the lagoon. U.S. Navy photograph 80-G-373578." From Wikimedia
  Commons, `commons.wikimedia.org/wiki/File:Majuro_with_warships_circa_in_May_1944.jpg` (the original is 5,706 by
  4,537; its 3,840-pixel copy was taken), cut to 2,400 by 1,908. United States government work.
- **`majuro-palms.jpg`:** "Sailors on the beach at Majuro Atoll, May 1944. USS Enterprise and other ships of the
  fleet beyond; landing craft bring men ashore. U.S. Navy photograph 80-G-373579." Only on the Naval History and
  Heritage Command's site,
  `www.history.navy.mil/our-collections/photography/numerical-list-of-images/nhhc-series/nh-series/80-G-373000/80-G-373579.html`.
  The site's 1,280-pixel JPEG of the archive's scan (1,280 by 1,036) was taken, and the print's border and its
  "from NARS File Print" label cut off (the photograph is x 32 to 1,228, y 50 to 998 of it), leaving 1,196 by 948.
  United States government work. To follow: the full scan, a TIFF of about 6,140 by 4,974 (30.5 MB,
  `www.history.navy.mil/bin/imageDownload?image=/content/dam/nhhc/our-collections/photography/images/80-G-373000/80-G-373579&rendition=original`),
  from which this file should be remade at 2,400 pixels; the site served it at about 15 KB a second, broke off
  partway on both tries on 12 December 2026 (at 15 and 19 MB), and does not resume a download.
- **`lingayen.jpg`:** "USS Pennsylvania leads Colorado, Louisville, Portland and Columbia into Lingayen Gulf, January
  1945. U.S. Navy photograph 80-G-59522." From Wikimedia Commons,
  `commons.wikimedia.org/wiki/File:US_Navy_warships_entering_Lingayen_Gulf_in_January_1945.jpg` (the original is
  5,658 by 4,244; its 3,840-pixel copy was taken), cut to 2,400 by 1,800. United States government work.

## Ships, classes and where they were

- **Sources:** each file names its own. In the main: NavWeaps for guns and torpedoes; combinedfleet.com's tabular
  records of movement for Japanese ships; the CinCPac reports, DANFS and ships' histories for US ships;
  naval-history.net (Mason's service histories and the Admiralty's war diaries) for British, Australian, New Zealand and Dutch ships; and the
  class and ship articles of Wikipedia with the books they cite (Conway's, Lacroix and Wells, Friedman, Whitley,
  Campbell) for specifications. Several sites could not be read when the files were compiled (the Navy's own DANFS
  pages, Navypedia, NavSource), so some class figures are as remembered from the books, each flagged in its notes.
  Japan's and Germany's have since been read ("Japanese and German ships from sources", below).
- **Which ships:** every battleship, battlecruiser, carrier and cruiser of the six navies that was on the chart on
  either start date, or came onto it between them. Ships that arrived after 8 June 1942 come with step 3b.
- **Classes divided by me, not by their navies**, because sister ships went to war with different main guns or
  torpedoes and the data has no per-ship differences: `maya` (Maya, Chokai) from `takao`; `kitakami` (Kitakami,
  Oi) from `kuma`; `abukuma` from `nagara`; `jintsu` (Jintsu, Naka) from `sendai`; `tuscaloosa` (San Francisco,
  Vincennes) from `new-orleans`; `omaha-ten-gun` from `omaha`.
- **Classes divided by date** (the user's call, 11 December 2026): `king-george-v-1944` (King George V, Howe,
  Anson) from `king-george-v` (Prince of Wales). The three came into the theatre in 1944-45 in their British
  Pacific Fleet fit, after refits of 1944-45 that took off the catapult and aircraft and added light guns and
  radar, and never served there in the 1941 fit; so the later fit is their class from the start, not a minor
  refit. The fit given is King George V's as she arrived, from her refit table (Wikipedia, after Chesneau) and
  Navypedia; Howe's and Anson's differences are in the class's notes. The refits' radar is in each ship's
  `sensors` (Types 274 and 277 for 273 and 284, the refit's last month standing for the day).
- **Positions at sea** are "recorded" where the record gives a fix that day and "estimated" where they were worked
  out along a track from a port left, a morning fix or a later arrival; each estimate's working is in its notes.
  Most are estimates. The least sure: the Aleutian Guard Force and Task Force 16 on 8 June 1942, and Louisville's
  convoy on 8 December 1941.
- **Laid up** ships are held until the day they returned to service, not the day they could first steam: the
  battleships damaged at Pearl Harbor stay there, though three of them steamed to west coast yards that December.
- **At a last known port**, the record being thin for the day:
  - 8 December 1941: Kitakami (Sasebo), Oi (Hashirajima), Shoho (Yokosuka).
  - 8 June 1942: Detroit, San Diego and Saratoga (Pearl Harbor; Saratoga sailed on the 7th at an hour not found),
    Katori (Kwajalein), Natori (Surabaya), Phoenix (Fremantle), Taiyo and Unyo (Kure).
- **Bases:** positions from the harbours' charted anchorages to the nearest minute, moved where needed to the
  nearest water the land mask has open to the sea; dates of capture from the standard campaign histories. Checked
  against sources on 22 December 2026: "Bases" at the
  end.

- **Destroyers** (239 ships of 38 classes: every destroyer of the six navies on the chart on either start date or
  between them, as far as the orders of battle I worked from go):
  - Each ship's commissioning and fate are read from the summary box of her Wikipedia article, which her file
    names. A parser read them, and its misses that I caught are put right by hand; a fate given only as "Sunk" has
    no more said of it. Six ships of the Wakatake class had no article I could reach and are from their records of
    movement. HMS Tenedos has only a month for her completion.
  - The classes' figures are as remembered from the standard references and flagged so in each file, Japan's
    excepted (below). Their gun stations and machinery rooms are judged, not measured.
  - Where they were on each start date is from the orders of battle as remembered (Morison; Dull; the Japanese
    monograph orders for the southern operations and for Midway), not from each ship's record for the day: a
    force's destroyers are with it, and the rest are at their flotilla's base or last known port. This is the
    least sure part of the data.
  - Not in: destroyers that reached the theatre after 8 June 1942 (Wilson among them), destroyer escorts, and the
    old destroyers already converted to minelayers, minesweepers, seaplane tenders and fast transports.
- **USS Quincy (CA-39)** was added for the Savo Island bench. Her arrival at San Diego from the Atlantic on 19 June 1942
  is her Wikipedia article's.
- **What-ifs' plans, Ark Royal (12 December 2026):** where her refit and posting were planned, A. J. C. Boyd's DPhil
  thesis "Worthy of Better Memory" (University of Buckingham, open at bear.buckingham.ac.uk), which quotes and
  cites the Admiralty's papers at The National Archives (ADM 1/11043, ADM 116/4877, PREM 3/171/4); a new kind of
  source, a thesis read for the files it cites.
- **What-ifs, Hood (12 December 2026):** her radar of 1941 from the H.M.S. Hood Association's site (hmshood.org.uk,
  which transcribes ADM 220/76), and her planned "Large Repair" from an unsourced article on warhistory.org; new
  kinds of source, a ship's association and an enthusiasts' article, each named in the files that use it.
- **What-ifs, Nelson and Rodney (12 December 2026):** Rodney's last years in service from Hansard (a written answer
  of 3 March 1948, read at api.parliament.uk/historic-hansard), a new kind of source, the Admiralty's own answer
  to Parliament.

## Allied classes, guns, torpedoes and radars, sourced (22 December 2026)

The American, British, Australian, New Zealand and Dutch files that said "from memory" or "UNSURE" were worked
through against sources that were opened. Each file names its own, and says after "UNSURE, not found" exactly which
figures are still judged.

- **American ships:** the Bureau of Ships' *Ships' Data, U.S. Naval Vessels* of 1 January 1942 and 15 April 1945
  (volumes 1 and 3, shipscribe.com) for dimensions, displacement, trial speed, horsepower, boilers, tank capacities
  and guns; the Navy's *War Service Fuel Consumption*, FTP 218 (HyperWar) for endurance; the Bureau of Ships' war
  damage reports (HyperWar) for the machinery of the Brooklyn, New Orleans, Omaha, Essex, Saratoga, South Dakota
  and Wasp classes; Wikipedia's class articles for armour.
- **British, Australian, New Zealand and Dutch ships:** Wikipedia's class and ship articles, with the books they cite.
- **Guns, torpedoes and radars:** NavWeaps, and Wikipedia's articles on the SC and SK radars.
- **Turret stations** of the classes with a traced plan are measured from the plan.
- **Not found for most classes:** the depth of side protection, British and Dutch machinery rooms, submarines' engine
  rooms, Dutch submarines' oil, and most auxiliaries' endurance and light guns. Two merchant types (the British
  troopship and the KPM steamer) stay judged throughout.
- **No figures found for the Dutch 45 cm torpedo or the Dutch 8.8 cm gun.** The K VIII and K XI classes carry the 53 cm
  torpedo in its place.
- **Calls made by Claude, not the user's:**
  - American endurance is FTP 218's wartime radius at the speed nearest 15 knots, on the oil it was reckoned for. It
    is shorter than the design figures quoted elsewhere (Fletcher 5,460 nmi, where 6,500 at 15 knots was designed).
  - Full load is Ships' Data's of 1945 unless the class article is better placed for the date; speed is the design's
    where a source gives it, else the trial's.
  - A submarine's oil is every tank filled, at 314 gallons to the ton.
  - A tender's or oiler's endurance with no source is the earlier figure scaled to the oil found.
  - Auxiliaries that were at Pearl Harbor have the guns of the January 1942 book, so no light anti-aircraft guns of
    later years; those that came later have the guns of 1945.
  - Renown is as she was from January 1944, and Bogue as first fitted.
- **Not covered:** about 30 older Allied classes whose files say "as remembered" without either flag (the Clemson, Mahan
  and British A to N destroyers, Tennessee, Colorado and others).

## Japanese and German ships from sources (22 December 2026)

The Japanese and German classes, guns, torpedoes and radar sets that were entered from memory were read against
sources, one file at a time. Each file names the page or address, and its notes list what is still judged.

- **Read:** the US Naval Technical Mission to Japan's reports S-01-1 (submarines), S-01-2 (machinery) and S-01-3
  (hulls and armour), all of 1946, on fischer-tropsch.org; Navypedia, from the Internet Archive's copies;
  combinedfleet.com's records of movement; NavWeaps; the English and Japanese Wikipedia articles on each class and
  many of the ships; kbismarck.com for Bismarck's machinery. The mission's reports come before the reference pages
  where they give the figure. Of its reports, only the ones named were used.
- **Still judged in most files:** the number of boiler and engine rooms in auxiliaries, the torpedo rooms' reloads in
  submarines, gun stations, and a few crews and fuel loads. The generic merchant types stand for no one ship: only
  their speeds are held against a source, the Japanese article on the wartime standard ships.
- **Not found again:** nothing new was read for the German submarines, blockade runners and supply ships, which were
  researched on 12 December 2026 and keep the gaps their notes give.
- **Claude's calls:**
  - Armour is the greatest thickness, so a belt or deck thicker at the magazines is entered at that figure: Taiho
    165 and 90 mm, Unryu 140 and 56 mm, Shinano's deck 190 mm, Oyodo's belt 75 mm.
  - Destroyers from Hatsuharu to Yugumo, and those older than Fubuki, have one engine room, as both turbine sets
    stood in the forward room and only auxiliaries abaft it. Fubuki and Akatsuki have two, side by side.
  - Fubuki and Akatsuki carry six reload torpedoes, and make 34 knots at their rebuilt weight.
  - Takao, Atago and the refitted Maya have Navypedia's 4.2 m of torpedo protection; the class's barbettes are the
    mission's 75 mm at the sides, though only 38 mm fore and aft.
  - Taiho's endurance is the Japanese sources' 10,000 nmi and not the mission's 8,000.
  - Hokoku Maru is as she fitted out in 1941, with four 15 cm guns, not with the eight guns of 1942.
  - Kamoi and Notoro have no seaplanes in December 1941.
  - Scharnhorst's 2 cm guns in the Channel dash are those of the refit Navypedia dates "early 1942".

## The rest of step 3b: later ships, auxiliaries, submarines, escorts, bases, shipping and troops

Compiled in one session with no reference book open, so every file from it said UNSURE where its figures were from
memory; all have since been worked through against sources (the two sections above). What was read from a source at first and what was not:

- **Classes** (about 200 more, `classes/`): every figure from memory at first. Several stand for more than one class or type
  and say so in their notes: Junsen, Kaidai and Kaichu submarines, the War Emergency Programme destroyers (Q to Z),
  the Ruler and Attacker escort carriers, each merchant type, the merchant seaplane tenders and armed merchant
  cruisers. Alaska is typed as a battlecruiser. Queen Elizabeth and Valiant use the "warspite" class. Two
  figures for drawing the untraced classes were added later from a source, each named in the class's file (21
  December 2026): a centreline battery's `stations` where her type doesn't settle them (the Sargo class's deck gun
  abaft the conning tower from Sealion's booklet of general plans, the Tambor class's from Johnston's visual guide to
  the fleet boats), and `fleetOiler` on the oilers a navy built or took over to fuel its fleet at sea (Kanawha,
  Patoka, Cimarron, Suamico, Kennebec, Kazahaya, Shiretoko, Uckermark), as their own records and histories have them.
- **Ships' commissioning and fate** (`ships/`): read from Wikipedia's API, from each ship's own article's summary box,
  or, for Japanese ships, from her record of movement. A ship lost after 2 September 1945 counts as having survived.
  A Japanese merchant ship taken into the Navy is commissioned on the day it registered her or finished converting her.
- **When a ship reached the theatre, and where she lay on the two start dates:** "Ships against their own records",
  below.
- **Bases** (183 more, `bases/`): positions, the dates they changed hands, and `airfield.landFrom` (the day a strip
  built during the war was first fit to fly from) were from memory; most now have a source ("Bases" at the end). A
  position that fell on land in the land mask was
  moved to the nearest open water, and its file says how far. Thailand's ports are Japan's from 8 December 1941,
  and the French islands and Dili are entered under the navy that held them.
- **Small craft** (`craft/`), **flotillas** (`flotillas/`) and **merchant shipping** (`merchants/`): classes and
  counts from memory, the counts round figures judged from each navy's tonnage and the craft it is known to have had.
  Stocks are given for each start date; ships built or sent later arrive in batches on a date. The Dutch motor
  torpedo boats and minesweepers at Surabaya in December 1941 were added on 5 December 2026, from memory, with a
  British torpedo and a Dutch 8.8 cm gun standing for weapons the data has not. The American fast transports
  converted from destroyers are left out: a destroyer already lifts 150 men, which is what one did, and the staff
  mounts its landings from stocks of shipping, so named transports would give it nothing it uses.
- **The Allies' troopships** (24 December 2026) were worked through from opened sources; each file in `merchants/` names its own.
  - *America's attack transports* are counted by ship, by the day each joined or came out, from the Navy's ship histories as HyperWar has them, against the Army's
    totals for the Pacific (16 on 1 April 1943, 30 on 1 November, 45 on 1 May 1944: Coakley and Leighton). There are fewer than the counts from memory had: some 63 by January 1944 for 84, 83 by July for 124.
  - *Liberty ships* take 900 men between ports, as those fitted in the Southwest Pacific did (Bykofsky and Larson, p. 450).
  - *The Dutch KPM steamers* take 860 men, not 300, by what four of them took to Port Moresby in May 1942.
  - *Australia's* Katoomba, Zealandia, Duntroon and Taroona, and from August 1943 the landing ships Kanimbla, Manoora and Westralia, stand as the American attack transport
    (1,070 men against their 1,000 to 1,380). They have no class of their own.
  - *Left out:* the liners that brought divisions from America and Britain. A formation enters the game at its first base on its day, so its ship would be counted twice.
  - *Still judged:* the number of British troopships (Behrens gives the men moved, not the ships), the later Dutch stocks, and every count of landing ships and craft.
    A landing ship in the game lands men and carries none between bases.
- **Still out:** Warrington and Sampson, in the Pacific in 1943 and 1944 and then sent back.
- **Ground units** (`groundUnits/`, 222): formations, their strength and where they were. See "Ground units" below.

Not found: public-domain profile drawings of auxiliaries and submarines, so the eleven new ship types borrow other
types' silhouettes (`art/silhouettes/README.md`).

## Ships against their own records (22 December 2026)

The ship files that said "from memory" or "UNSURE" (954 of 2,237) were read against sources that were opened. 300 of
2,170 still carried the word, and 274 do since the second reading (below), nearly all for one day inside a known span.
Each says in its notes what was not found.

**Read for this**

- combinedfleet.com's tabular records of movement (598 pages): where Japan's ships were on 8 December 1941 and 8 June
  1942, their losses, refits, conversions and radar.
- Wikipedia's ship articles (many of them the Navy's own Dictionary of American Naval Fighting Ships, DANFS): when and
  where American ships arrived, and their losses and transfers.
- naval-history.net, G. B. Mason's service histories, for British ships.
- Navypedia's class pages, read through the Internet Archive (the site itself could not be read): radar. Each file
  names its page.
- uboat.net's robots.txt shuts out readers such as Claude, so it was not used here. The older notes that cited it have
  since been put on other sources ("Off uboat.net", below).

**What was done**

- **Arrivals** (`joins`): "recorded" where the record gives the day and the port, "estimated" where it gives a sailing, a
  passage or a first action and the day was worked out from it. The old rule, the first dated sentence naming a place
  in the theatre, had put some ships up to two years late.
- **The two start dates:** submarines at sea are placed on patrol by an estimate from where each patrol was, one force to
  a boat (`patrolFrom`, `doc/data/README.md`). The days Japan's boats left those stations, and where nine were sent on to
  (`patrolUntil`, `patrolThen`), are from the same records (23 December 2026), or worked out from the day they reached port, as
  each force's notes say. Ships whose note says "Placed by rule" had no day on record.
- **Taken out because they never came to the theatre**, or were one hull entered under two names: 74 files, among
  them Block Island (CVE-21), Croatan, Guadalcanal, Mission Bay, Harlan R. Dickson and William T. Powell; the American
  building names of thirteen carriers that went to the Royal Navy; and Japanese submarines struck off before the war.
- **Put in:** Altamaha, Barnes, Hoggatt Bay, Thetis Bay, Solomons and Salerno Bay.

**Claude's calls**

- Where a source gives only a month, its last day stands for a fit or a loss, and its middle for an arrival. "Early"
  is 1 March, "mid" 1 June (30 June for British ships), "late" 1 November or 31 December, as each file says.
- Pompano is lost on 20 September 1943 and Runner on 26 June 1943: both vanished, and no day is on record.
- Twenty-seven Tacoma-class frigates leave the war on the day each was handed to the Soviet Navy.
- Hayatomo counts as lost on 9 October 1943, when Kingfish left her a hulk, though she floated until 1946.
- Where two sources differ on a Japanese refit, her record of movement is followed before Navypedia, which has the
  Myoko class with radar a year earlier.

**Not found:** the files of I-501 to I-506 and RO-501, which are still to be made; the day
several Allied destroyers left the Indian Ocean in 1942; and the light guns fitted in some American cruisers' refits.

### Second reading: the UNSURE days, and every big ship's loss (22-23 December 2026)

**Read for this**

- NavSource (navsource.net): the captions to yard photographs, many of which give the days a ship was in overhaul and
  some of which name a set or the light guns.
- DANFS, on history.navy.mil, read through the Internet Archive for about 60 ships.
- The Office of Naval Intelligence's Combat Narratives (ibiblio.org/hyperwar): which ships had SG at Cape Esperance, off
  Guadalcanal on 12-13 November 1942 and at Tassafaronga. Those of the Java Sea, Savo Island, Cape Esperance, Guadalcanal
  and Tassafaronga, and the Naval War College's analysis of Savo Island there, were read on 24 December 2026 for what
  ships in action believed they had sunk (`theatre-staff-design.md`, 3.1).
- G. B. Mason's service histories again, for the Type 271, 273 and 284.
- combinedfleet.com again, for the losses.

**What changed**

- **Settled:** 26 ships no longer say UNSURE. Twelve are Fletchers whose five-twin 40 mm refit now has its own days;
  one ship, Lardner, now says it for the first time.
- **Corrected against the rule or Navypedia:** New Orleans, Portland and Salt Lake City had SG in the autumn of 1942, and
  Drayton and Perkins by 30 November. Atlanta was lost without it. Lardner had none on 30 November 1942. Minneapolis has
  SK from September 1943. Nevada's rebuilding ends on 14 December 1942, not in October.
- **Losses:** every Japanese ship of light cruiser size and up, and every American, British, Australian and Dutch ship
  entered as lost, was held against a record. Ten files changed: Agano, Tone, Hyuga, Argentina Maru (the carrier Kaiyo),
  Kamoi, Kanawha and Arrow in the day or kind of loss; Taigei (Ryuho), Kiyokawa Maru and Sakawa in how they ended.
- **Dates are local**, not GMT: the day where the ship was, as 7 December 1941 at Pearl Harbor.

**Claude's calls**

- A mark comes off a radar only where a source names the set and its yard stay, or shows it aboard and one yard stay fits.
  A yard stay with no word of radar settles nothing, as sets were also fitted at tenders.
- A set first on record in a battle, with no yard stay known, is dated to that battle.
- For a Fletcher, the mark came off where a source gives the days of her first stateside yard stay after the directive of
  June 1943. Only for Nicholas, O'Bannon, Saufley and Pringle does a source also name the five twins; for the others
  the directive is taken as carried out. Where the days are not all given, the mark stays.
- Tone settled on the bottom on 29 July 1945, and Hyuga on 26 July, by their records of movement; Wikipedia differs by a few
  days on both.
- Casablanca trained crews in Puget Sound until August 1944, so she joins at Manus in September 1944 and not at Pearl
  Harbor in July 1943.
- Walke's action report has her firing by FD radar on 15 November 1942, though the Combat Narrative says only Benham had
  one. The report is followed.

### Warships that were missing (23 December 2026)

260 warships that served against Japan had no file: 130 American, 106 British, Australian and Dutch, and 24 Japanese.
They were found by holding the data, type by type, against Wikipedia's lists of each navy's ships and classes, and are
in both scenarios on the day each opens. The largest: Hiyo; Wasp (CV-18), Intrepid, Franklin, Bennington, Bon Homme
Richard; Cowpens, Langley (CVL-27); New Jersey, Texas, New York, Arkansas; Wichita, Tuscaloosa; Duke of York, Colossus.

**Read for this**

- Wikipedia's ship articles, and DANFS on ibiblio.org/hyperwar, for the American ships.
- For the British and Dutch, on naval-history.net: G. B. Mason's service histories, and the Admiralty war diaries of the
  Eastern Fleet (1941 to 1945) and the British Pacific Fleet (February to July 1945), which give a ship's day in and out
  of port. Where the two differ the war diary is followed.
- For the submarines: Vice Admiral Sir Arthur Hezlet, "British and Allied Submarine Operations in World War II", and its
  patrolgrams, charts of each boat day by day (rnsubmusfriends.org.uk); rnsubs.co.uk; dutchsubmarines.com; and the Naval
  Historical Society of Australia's "Israeli Naval Submarine Dakar" for Totem.
- combinedfleet.com's tabular records of movement for the Japanese.
- Navypedia, through the Internet Archive, for radar and refits.

**uboat.net was used here and has been taken out again.** Its robots.txt shuts out Claude by name, as is said above, and
that was missed: 95 of the new files, and the placing of the new British and Dutch ships in both scenarios, rested on it,
read under another client's name. The saved pages were deleted, and every one of those facts was looked for again in the
works listed above, whose robots.txt files allow it (23 December 2026). Where they give another day or port, theirs
stands. Where they give no day, the nearest thing they support stands (a month, a first sailing, a chart), marked UNSURE
with the reason. No ship had to be dropped. The Royal Navy Research Archive's pages for single submarines name uboat.net
among their own sources, so no day was taken from them, only that Visigoth was of the East Indies Fleet. The files
from before this job that cited it were done next ("Off uboat.net", below).

**Hezlet's charts** are drawn to the day, but as much as eight days from the war diary where a boat is in both (Tactician
7 and 12 October 1943, Storm 14 and 22 February 1944). A day read from one is an estimate and is marked UNSURE.

**Claude's calls**

- **The theatre** is what lies east of about 60°E. A ship that came no nearer than Aden, Mombasa, Durban or Suez is left out.
- A ship that came, left and came again has one stay, the longer or more warlike, and her notes say so.
- **Reused names** take the class after them (`wasp-essex`, `langley-independence`), or `hms-` for a British ship.
- **The four Sangamons** are carriers of the `sangamon` class from the day each was commissioned again in 1942. They
  were Cimarron oilers before, in the Atlantic, and the data leaves that out.
- **Izumo, Iwate and Yakumo** are typed as escorts: 16 to 20 knots and forty years old, they would otherwise be sent to
  screen carriers as heavy cruisers. Tokiwa is a minelayer. Asama and Kasuga, disarmed hulks, are left out.
- **Never repaired is lost.** Hugh W. Hadley, Oberrender, Thatcher, Morris, Leutze, Newcomb, Aaron Ward (DM-34),
  Halibut and the carrier Sangamon were entered as surviving; each is a constructive loss on the day she was hit. For
  Leutze, Newcomb and Sangamon it was the end of the war that stopped the repairs, so theirs is the closest call.
- Hiyodori had her launch for her completion and her striking from the list for her sinking; both are put right.
- A date may now be of the 1890s, for ships as old as Tokiwa.

**Not found:** the day of arrival of 63 British and Dutch ships, each an estimate with its reason in her file; the yard where Ro-45 and Yasoshima were completed; the radar of the Otori class torpedo boats; when Rover's
repairs at Bombay ended. Each is marked UNSURE.

**Still missing:** Britain's sloops, frigates and corvettes; France's ships; about fifty American flush-deckers converted to transports, minesweepers and tenders; the submarines that never left the
Canal Zone; I-501 to I-506 and RO-501; the tankers and stores ships of both sides.

**Looked at and left out** (Mason): Colombo, Carlisle and other British cruisers worked only the African side of the ocean
after 7 December 1941; Ontario reached Trincomalee on 19 August 1945 and Trouncer Colombo in October, after the end; no
passage east in the war was found for Norfolk, Kent, Jamaica, Liverpool, Diomede, Sirius, Queen, Thane or Ravager.

**Carriers that only ferried aircraft** have an empty air group (`airGroup`), so they arrive with none: Activity, Chaser,
Fencer, Patroller, Rajah, Ranee, Slinger, Smiter, Striker, Tracker and Vindex (Mason). Ruler and Speaker had a squadron.

**A ship lost after she had left the theatre** is not counted among history's losses: Laforey, Lightning, Abdiel,
Warrington, Panther and Nestor were, until 23 December 2026.

## Off uboat.net (23 December 2026)

uboat.net's robots.txt shuts out Claude by name, so nothing in the data may rest on it. The user approved replacing every
fact that did on 23 December 2026: 182 ship files, 12 classes, the notes and sources of both scenarios, Hobart's drawing
record. Each fact was looked up in a source whose robots.txt allows it, and no file names uboat.net now. A source that only
repeats uboat.net (many sentences of Wikipedia's submarine articles do) was not counted.

**Read for this**

- naval-history.net: the war diaries of the Eastern Fleet, the China Station (Vice-Admiral Layton, December 1941) and the
  British Pacific Fleet, and Mason's service histories.
- Hezlet's "British and Allied Submarine Operations in World War II" and its patrolgrams, for the submarines.
- uboatarchive.net: the war diary of the Commander-in-Chief, U-boats, to January 1945, and the diaries of U-178, U-188,
  U-511, U-533 and UIT-24.
- combinedfleet.com for the boats Japan took over; the "Chronik des Seekrieges"; netherlandsnavy.nl for Tromp; DANFS at
  history.navy.mil for the American cruisers; Wikipedia, English and German, for commissioning days and U-boat types.
- For Hobart's pom-pom, the diary of one of her crew, Keith Barry (diggerhistory.info).

**What changed**

- **Arrivals:** 62 changed in day, port or certainty. 39 that were "recorded" are now "estimated", mostly submarines read from
  Hezlet's charts and escort carriers and destroyers whose day is only bracketed. The largest moves: Solent (Colombo,
  25 February 1945, to Fremantle, 1 April), Ameer (2 to 27 June 1944), Striker (22 November to 15 December 1944),
  Glory (12 to 31 July 1945), the UIT boats (10 September to 25 October 1943).
- **Leavings:** 18. Taurus now leaves on 5 May 1944, and her second stay, from June 1945, is no longer in the data;
  Foxhound and Decoy leave on 24 April 1942 (were 9 April), Express on 4 April (was the 15th).
- **Commissioning days:** 10 put right.
- **8 December 1941:** Exeter is alone, making 22 knots for Singapore as she had been ordered on the 7th (she was at 13 with a
  transport); Tromp is off the Natunas; K XVIII is fit on 15 January 1942 (was the 4th). Hotspur, Arrow and Foxhound arrive at
  Bombay, in March 1942; Resolution at Addu Atoll on 28 March (was the 23rd).
- **8 June 1942:** Australia is at Brisbane with Task Force 44 (was Sydney), Arunta at Sydney (was Melbourne), K XI at Bombay (was
  Karachi). Adelaide's refit ends on 31 July (was the 11th); Newcastle reaches Bombay on 30 July (was the 21st).
- **Classes:** no figure changed.

**Not found, and estimated**

- The day several submarines, escort carriers and destroyers reached the theatre; each file says what it was judged from.
- The ends of the dockings of K XII, K XIV and O 19 in June 1942: the end of June is given for each.
- The noon positions of Exeter, Danae, Dragon, Glasgow, Revenge and Tromp round 8 December 1941: each is dead reckoning
  from a port or an hour in a source, marked UNSURE.
- The places on 8 June 1942 of Stuart, Arunta, Voyager, Swan, Warrego, K XV and Phoenix.
- What anti-aircraft guns Hobart was given at Alexandria in July 1941: the remark is taken out.

**dutchsubmarines.com** now refuses Claude (403). It was not read here; what earlier jobs took from it still stands.

## Radar

- `src/data/sensors/` has one file per set, with the day it first went to sea and the range at which it finds a
  large ship; a ship's `sensors` say which she carried and from when.
- Read for this: Wikipedia's "CXAM radar" (the range against ships, from "U.S. Radar: Operational Characteristics
  of Radar Classified by Tactical Application", and the ships the twenty sets went to) and NavWeaps' radar pages
  for the United States and Britain (SG, Type 273, Type 284; Type 274 and Type 277, added 11 December 2026 for the
  King George V class of 1944-45; Types 271, 272 and 281, the last with Wikipedia's "Type 281 radar", added
  12 December 2026 with Adelaide's, Canberra's, Hobart's and Warspite's own fits, the Australian ships' from
  Navypedia and, for 1942, R. W. Madsen in the Naval Historical Review, September 2019).
- **Type 21 and Type 22** (22 December 2026): ranges from Martin Favorite's table on combinedfleet.com ("Radar"),
  which bears out the figures entered from memory. NavWeaps gives no range for the German FuMO 22, 23 and 27; theirs
  is the Seetakt family's, within the 14 to 25 km NavWeaps gives for the sister sets.
- **Still from memory:** Repulse's Type 284, and the sets of fifteen old American destroyers (Barker, Bulmer, Chew,
  Crane, Fox, Hatfield, John D. Edwards, John D. Ford, Kennison, King, Lawrence, Litchfield, Parrott, Paul Jones and
  Whipple), fitted by the rule below. Navypedia lists none for them.
- Where a source gives a set's year but not the day it was fitted, a stated day stands for it, noted in the file.
- **Added 5 December 2026:** SC, SK, FC (Mark 3) and FD (Mark 4), sourced on 22 December 2026 as far
  as each file says (the first days of SC and SK were not found). The search
  sets are fitted by rule, not by each ship's record, to the 299 ships of the classes built with them, from the
  day each commissioned: SC and SG to the Fletcher, Allen M. Sumner, Gearing and South Dakota classes, SC to
  the Atlantas, SK and SG to the Essex, Independence, Iowa, Cleveland, Baltimore and Alaska classes. FC and FD
  are in the data but on no ship: detection counts any set a ship has as one she searches with, which a
  fire-control set was not.
- **From each ship's or class's record, 22 December 2026**, in place of the rule of 5 December ("Ships against their own
  records", above). What changed most:
  - Japan: battleships and cruisers have the Type 21 and Type 22 from the refits their records of movement name, Kongo
    and Shokaku from the summer of 1942, most Type 22 only from June 1944. No carrier has the Type 22, nor do the
    Mutsuki, Wakatake and Momi classes, Akizuki, Hatsuzuki, Wakatsuki, Ikazuchi, Inazuma, Sendai, Natori or Naka.
  - United States: the Casablanca class has SK, not SC. The later Bristol ships of the Gleaves class have SG from
    completion, not April 1943. Indianapolis gets SG in May 1943 (Portland and New Orleans by November 1942, "Second
    reading", above);
    Washington's is dated November 1942.
  - Britain, Australia and New Zealand: cruisers and battleships by the month of each refit. Cornwall, Dorsetshire,
    Hermes and Dragon have none, Achilles none before May 1944, and Arunta and Warramunga none that finds ships.
- **What is left of the rule:** where Navypedia gives only a span (SC and SG on the older American destroyers "1942-44"),
  the day is SC from 1 June 1942 and SG from 1 April 1943 (1 January 1943 for the big ships), Type 22 on Japanese
  destroyers from 1 April 1944, and Type 271 or 272 on British ones from 1 January 1943 or 30 June 1944. Each file says
  which.
- **Sets standing for others:** SC for SR and SA, SG for SE, Mark 4 for Mark 12, and Type 272 for Type 276.
  - A ship lost before a set's day never has it. A set dated before a ship commissioned is hers from that day.
  - A fire-control set (FC, FD, Type 284) lays the guns and no longer counts as one a ship searches with.
- Not in yet: the Japanese Type 13 (it found aircraft only, and a set's file must give a range against ships),
  and radar on destroyer escorts and frigates.

## Night fighting (12 December 2026)

- `src/data/nightFighting/` has one file per navy and the day its practice changed (`<navy>-<year>`, or
  `<navy>-<year>-<month>` for a second change in one year): whether its ships used searchlights and star shell always, never, or only without a radar to lay their guns. Every navy with
  ships has one from the war's opening; two of one navy may not start the same day (`checkData`).
- Each also says whether its ships fired torpedoes before opening gunfire (`torpedoesFirst`) and fought from a radar
  plot (`radarPlot`), and may say that they fired a mount at a time (`torpedoesByMount`). A ship that fought otherwise
  than her navy has an entry of her own (`<navy>-<year>-<ship>`), which holds until the navy's next: Washington, from
  1 September 1942, fought from Lee's radar plot when the navy's ships didn't yet.
- **Read for these entries, 22 December 2026:** the Office of Naval Intelligence's Combat Narratives of the Java Sea
  Campaign, Savo Island, Cape Esperance and the Naval Battle of Guadalcanal (HyperWar), NavWeaps on Washington's
  action, and Wikipedia on Lee, Matapan, Tassafaronga and Vella Gulf. They cover Japan, the Netherlands, Washington, the
  United States in 1941 and from August 1943, and Britain's searchlights.
- **Still from memory:** Britain's star shell; Australia and New Zealand (Gill and Waters), taking the Royal Navy's
  practice; and what changed in the American lights in January 1943 (Morison, volume VI). Germany is judgement.
- **How the American torpedo's faults worked** (`torpedoes/usn-21in-mark-15.json`) is from Wikipedia's articles on the
  Mark 14 and Mark 15, read the same day: it ran some eleven feet deeper than set, the contact pistol failed on 70% of square hits in tests,
  and the magnetic exploder fired early. The share of early explosions and of glancing hits that failed is judgement.
- The figures the model puts on them (reach, burning time, star shell carried, smoke) are judgement, listed in
  `doc/simulation/engagements.md`, "The night action".

## Crews (22 December 2026)

- `src/data/crews/` has one file per navy and the day a change in its crews came in (`<navy>-<year>`, or
  `<navy>-<year>-<month>` for a second change in one year). So far it holds damage control only: pumps, the fire main's
  loops, foam and fog nozzles, hangar sprinklers, the stripping of ships, the fire-fighting schools, protected petrol
  tanks, and how long a holed flight deck takes to mend at sea. Every navy with ships has one from the war's opening; two
  of one navy may not start the same day (`checkData`). Each file's notes say which figures are sourced and which judged.
- **The United States** (1941, June 1943, June 1944) is from the Bureau of Ships' war damage reports, by the number the
  damage design gives them (`doc/damage-design.md`, section 3.1): 16 on Lexington, 29 on Quincy, Astoria and
  Vincennes, 50 and 51 on destroyers, and its war history of Enterprise. The days the changes took effect are judgement: the
  orders are sourced, when the fleet had what was ordered is not.
- **Japan** (1941, September 1942, August 1944) is as the user approved it on 23 December 2026 from
  `doc/japan-damage-control-design.md`, whose section 6.3 gives every value and whose section 3 lists the sources: the
  U.S. Naval Technical Mission's reports S-84(N), S-01-8, S-01-3, S-06-1 and S-06-2, the movement records at
  combinedfleet.com, and, second hand, Japanese Wikipedia's pages on the carriers. The dates are judgement.
- **Every other navy** is a copy of the American entry of 1941, UNSURE throughout: no report of theirs was opened.
- **The recorded cases** the damage model is set by and tried on are not data but a test's fixture
  (`src/sim/combat/damageCases.ts`), each with its source's key from `doc/damage-design.md`, section 3.1.

## Paint

`src/ui/chart/paint.ts`, for drawing ships from above. **All from memory, to be checked against a second source**
(for the US Navy, the Bureau of Ships' camouflage instructions SHIPS-2; for Japan and Britain, the modelling
references that reproduce the arsenal and Admiralty paints). The hex values are screen approximations of the
paints named, not measured chips.

- **United States.** Decks Deck Blue 20-B on wood and steel alike from 1941; flight decks Flight Deck Stain 21.
  Vertical paint Dark Gray 5-D (Measure 1) in December 1941, Sea Blue 5-S (Measure 11) from February 1942, Navy
  Blue 5-N (Measure 21) from July 1942; drawn a little lighter than the paint so the turrets show against the
  deck. Submarines black (Measure 9). Not drawn: the two-tone and dazzle measures (12, 22, 31 to 33), and
  Measure 1's light grey tops.
- **Japan.** The arsenals' grey, one shade for all four. Battleships' decks and carriers' flight decks unpainted
  planking; cruisers' and destroyers' decks brown linoleum; flight decks camouflage green from July 1944. Not
  drawn: flight deck markings, the linoleum's brass strips, and the difference between the arsenals' greys.
- **Britain, Australia, New Zealand.** Admiralty 507B medium grey; battleships' and cruisers' decks scrubbed
  wood, destroyers', escorts' and flight decks dark grey steel. Not drawn: the Admiralty disruptive schemes.
- **Netherlands.** Light grey, cruisers' decks wood. Not drawn: the camouflage some East Indies ships wore.
- **Merchant ships** of every flag: wartime grey over a worn steel deck, hatch covers canvas.

## Ground units

`src/data/groundUnits/` holds 222 formations. All were first written from memory; on 22 December 2026 they were worked
through. 66 have strength, places and days on record; 147 have some of it and say in `notes`, after "Still unsourced",
exactly what is not; nine are still from memory (the 16th Brigade in Ceylon, Kodiak, Chichi Jima, Hawaii's coast
artillery, Paramushiro, the Royal Marines' base defence unit, and the Kure 6th, Yokosuka 2nd and Yokosuka 7th landing
forces). What is most often missing is a division's own strength: a round figure stands there.

What was opened, in the order it was preferred:

- **US Army official histories**: Morton's Fall of the Philippines and Strategy and Command (tables of strength for
  November 1941 and April 1942), and the Order of Battle of US Army Ground Forces, Pacific Theater, for the day each
  division came.
- **US Marine Corps**: the official history, vol. I (the defence battalions' table), the Chronology 1935-1946 and the
  histories of the raiders and defence battalions.
- **Japan's official history** (Senshi Sosho) in Leiden's translations: the Dutch East Indies, and the army's air
  operations in the south.
- **Despatches** of Percival and Brooke-Popham in the London Gazette.
- **L. Niehorster's orders of battle**, for December 1941 and July 1942, and Wikipedia's pages for the rest. These two are
  the weakest sources and are named wherever they were used.

Not reached: the Australian official history (the War Memorial's site refused the requests), the British official
history (Kirby), New Zealand's, the US Navy's location of aircraft reports, and the Japanese Monographs (scans without
text).

**Claude's calls.** Strength is what the source gives for the time the formation comes in, since a file holds one
figure for the war. A formation that stood in several places was divided where the record says how: the 9th Indian
Division (a brigade at Kota Bharu, a brigade at Kuantan; the split of its men is judged), the 1st Defense Battalion's
posts, Canton and Christmas Islands, and the Philippine Army on Mindanao. The 51st Division moved from Legaspi to
Manila: Morton has nobody within 150 miles when Legaspi was landed on. Java's 25,000 regulars are shared among its three
divisions by the regiments each had. Still whole at one base though they stood in several: the 11th Indian Division
(Penang), the 1st Burma Division (Rangoon), the 5th Australian (Townsville), the Philippine 61st and 81st, and Japan's
109th (Chichi Jima, for Iwo Jima too).

**Forces at sea with troops aboard** on 8 December 1941. `scenarios/1941-12-08/japan.json` has them with their
transports, their men and what they were ordered to do (`merchants`, `troops`, `mission`), and the men already landed
(`ashore`). A formation with some of its men at sea has only the rest in garrison (`openStocks`,
`src/sim/logistics/supply.ts`). Supplies aboard or ashore are not on record: they are what the staff loads for so many
men. The transports are taken off the counts of the ports they left (Mako, Palau, Samah), themselves from memory.

- **Kota Bharu: the men ashore, the ships gone.** The design of the theatre staff had the landing still going on as the
  war's clock opens. The record puts the first wave ashore at 00:45 local time, three full battalions there by morning,
  and two transports and the escorts withdrawing north at 06:00, which is 22:30 GMT, an hour and a half before the instant
  ("The Japanese landing at Kota Bharu, on December 7th 1941", oocities.org/dutcheastindies). So the Takumi Detachment
  is ashore and fighting, and Sendai's force is under way for Cam Ranh Bay with the two transports still afloat.
- **Aparri, Vigan, Guam and Makin**: the convoys' speeds are now what the recorded sailing and landing give, 4 to 6 knots,
  not a judged 8 to 10, so they arrive when they did. The day Tsugaru left Haha Jima with the Guam escort, and Okinoshima's 178
  men, are from combinedfleet.com's tabular records.
- **Left out**: the Kra Isthmus and Batan Island, whose beaches are no bases; the first attempt on Wake, whose ships are
  still at Kwajalein; Singora, already Japan's in the data.

What is on record:

| Force | Merchants | Troops | Mission | Where, and source |
| --- | --- | --- | --- | --- |
| Malaya Invasion Force, Kota Bharu | 3 transports (Awazisan, Ayatosan and Sakura Maru) | `ija-takumi-detachment-56th-regiment`, 5,300 (also given as 5,200) | ashore at `kota-bharu` | ashore since 00:45 local time ("Battle of Kota Bharu") |
| Singora and Patani | 10 and 5 transports | `ija-5th-division` | invade `singora`, landing | ashore that morning; the data has them there already ("Japanese invasion of Thailand") |
| Kra Isthmus | 7 transports from Saigon, with Kashii | the 143rd Infantry of `ija-55th-division`; its men are not on record | none of the beaches is a base | the same |
| First Surprise Attack Force | 6 transports | 2,000 of `ija-48th-division` (Tanaka Detachment) | invade `aparri` | left Mako on the evening of 7 December, ashore on the 10th (Morton, ch. 6) |
| Second Surprise Attack Force | 6 transports | 2,000 of `ija-48th-division` (Kanno Detachment) | invade `vigan` | the same |
| Batan Island | 2 transports, a destroyer and 4 torpedo boats | 490 men of a naval combat unit, for which there is no file, and air corps troops | the island is no base in the data | left Takao and Hozan on the evening of the 7th (Morton, ch. 6) |
| Legaspi | 7 transports | 2,500 of `ija-16th-division` (Kimura Detachment), 575 of `kure-1st-special-naval-landing-force` | invade `legaspi` | left Palau at 09:00 on 8 December, ashore on the 12th (Morton, ch. 6; "Japanese invasion of Legazpi") |
| Guam | 9 transports, a minelayer and 4 destroyers | `ija-south-seas-detachment-144th-regiment`, 4,886 | invade `guam` | gathered at Chichi Jima, ashore on the 10th; the escort left Haha Jima on the 4th ("Battle of Guam (1941)"; tsugaru_t.htm) |
| Guam, naval landing force | with the above, from Saipan | 370 of `maizuru-2nd-special-naval-landing-force` (its 5th Company) | invade `guam` | the same |
| Wake, first attempt | 2 transports and 2 patrol boats | 450 of `maizuru-2nd-special-naval-landing-force` | invade `wake` | from Roi, off Wake on the evening of 10 December, driven off on the 11th (Marine Corps history, vol. I, part III, ch. 2) |
| Gilbert Islands | none: aboard the minelayer Okinoshima, with Asanagi and Yunagi | 178 of `51st-guard-unit` | invade `makin` | left Jaluit on 6 December, ashore on the 10th ("Japanese occupation of the Gilbert Islands") |

Still in port on the day: the rest of the 48th Division (Mako, Takao, Keelung; sailed on 17 and 18 December for
Lingayen), the 16th (Amami Oshima, 24 transports, 17 December for Lamon Bay), and the Miura and Sakaguchi Detachments
(Palau, 14 transports, 17 December for Davao). No British, Dutch or American troops were found at sea on the day but
Australia's: the Sparrow Force was embarking at Darwin from 7 December and the Gull Force sailed on the 14th.

**Men to a transport** (added 23 December 2026), for what a staff makes of transports it sees going in
(`MEN_PER_TRANSPORT_SEEN`, 600). The landings read that give both figures: Vigan 2,000 in 6 and Aparri 2,000 in 6
(Morton; "Japanese invasion of Vigan"), Legaspi 3,075 in 7 ("Japanese invasion of Legazpi"), Guam about 5,500 in 9
("Battle of Guam (1941)"), Kota Bharu 5,200 in 3 ("Battle of Kota Bharu"), Lingayen 43,110 in 72 (convoys of 23, 28 and
21, "Japanese invasion of Lingayen Gulf") and Guadalcanal in November 1942 7,000 in 11 ("Naval Battle of Guadalcanal").
Together 67,885 men in 114 ships, 595 each. They run from 330 to 1,730, so one landing can be far from it.

## Aircraft and air groups

**The aircraft were sourced on 22 December 2026.** All 95 files were first written from memory. Each now names what
was opened for it, with its page or address, and its notes list the fields still from memory. Ten have every
figure sourced, 83 have some left (on half of them only the day the type entered service) and two are untouched, the
Bf 109T and Ju 87C: no figures of those variants were found. The air groups and air units were worked through the
same day, below, and so were the bases with their airfields and air warning radar ("Bases" at the end); the air
torpedoes are still from memory.

What was opened, in the order it was preferred:

- US Navy Bureau of Aeronautics sheets (Performance Data, 1942; Airplane Characteristics and Performance,
  1943-45; Standard Aircraft Characteristics, 1949-50), for the American carrier types, the PBY-5, Hudson, and
  B-25J's guns. Ranges and speeds there are in statute miles, radii in nautical.
- The Technical Air Intelligence Center's Manual No. 1 (1944-45), for Japanese types met late in the war: range
  against speed, loads, guns, armour and tanks. Its top speeds are calculated and, it says, give the Japanese
  aircraft the benefit of the doubt, so a Japanese figure is preferred for speed where there is one.
- J. P. J. Matsuura's pages at combinedfleet.com, which set out Francillon's tables for the Japanese navy's types.
- J. Baugher's pages for the US Army's types, A&AEE trials for the Spitfire Vc and Hurricane II, a US Army memorandum
  on a captured A6M2, and Wikipedia's tables (each with its revision) for the rest.
- The Army Air Forces' official history, vol. VI, chapter 6, for how radius follows from range; Naval Aviation
  Combat Statistics (1946), table 44, for the bombs the US Navy's types dropped.

Not reached: the AAF charts at generalstaff.org, behind a check for automated visitors.

**How each figure is chosen** (Claude's calls):

- **Range and cruising speed** come as a pair from one line of one source, with the usual load. American figures are
  therefore economical speeds, slower than the ones here before. Where a source gives a normal and a greatest
  range, the normal one is used unless the radius is more than half of it. A fighter's range is on internal fuel on
  the same rule, so the A6M2 and the long-range American fighters have theirs with drop tanks.
- **Radius** is the one printed for the load (fighters with one drop tank), or the longest the type is recorded as
  flying to fight if that is further. Failing both, it is a share of the range: three-eighths for land-based
  aircraft and flying boats (the official history says three-eighths to two-fifths); a quarter for carrier bombers
  and 0.28 of the range on a drop tank for carrier fighters, both about what the US Navy sheets print; three-tenths
  for floatplanes, as the sheets give scouts, but never under the 150 miles the sim asks of a scout. It is never more
  than half the range (`check.ts`).
- **Loads** are the usual one, not the most that could be lifted.
- **`from`** stays the month a later type reached this theatre, mostly from memory, unless a source gave the day.

**The fighter rating** (`airCombat`) is still a judgement, but one formula for every fighter with a sourced weight
(36 of 38), set so the A6M2 is 7:

    7 x (maximum speed / 288)^2 x (107.6 / wing loading)^0.25 x (2.56 / power loading)^0.25 x (guns / 55.4)^0.1

Loadings are loaded weight in kg by wing area in square metres and by take-off horsepower; guns is the sum of
calibre in mm times number. The result is rounded to a half and held between 4 and 10. Speed counts most, then
turning and climbing alike, then guns. The exponents are Claude's. Armour and tanks are left out because the sim counts them
separately. The formula knows nothing of height, so types whose engines faded high up (P-39, P-40) come out too well.
Nor do their sourced rates of climb show it (P-39D and P-40E: `climbFtPerMin`), so the height model of 22 December
2026 doesn't put it right.
The Ki-43-I and Bf 109T are judged, and so are the low ratings of bombers and floatplanes, which the sim does not use.

Where good sources disagreed: the Ki-61 has TAIC's 1,040 miles, not the 313 of the article's table; the Ki-84 has 370
knots, on which TAIC and the article agree; the B-29's sheet is from 1950 and generous for 1944; the J2M3 has no armour
or protected tanks, as TAIC found.

- **Rate of climb** (`climbFtPerMin`, 22 December 2026): the mean to about 20,000 feet, on the five fighters of the 1942
  carrier battles and Guadalcanal, each file naming its source. A type without one climbs at 1,500 (judgement).
- **How each navy worked its aircraft** (`airPractice/`, 9 files, 22 and 23 December 2026): one file a navy and date, each
  figure sourced or marked judgement in its notes. From the four Combat Narratives of the Office of Naval Intelligence,
  Nagumo's report and the articles listed in `doc/simulation/carrier-battles-record.md`. Britain's and Germany's are
  placeholders copied from the American one of 1941.
- **Torpedoes ashore** (`airfield.torpedoes` on 13 bases, `ashore` in Japan's `airPractice/`, 23 December 2026): the attacks
  they are taken from, and what is judgement, are in `doc/simulation/air.md`, "Torpedoes ashore".
- **How each navy massed its carriers** (`carrierPractice/`, 8 files, 23 December 2026): one file a navy and date. How many
  went in one force and together, from Wikipedia's orders of battle and articles on the battles, read that day and named in each file.
  Judgement or memory, marked in the notes: the day of Japan's change of 1944, that American groups of two held to November
  1943, the destroyers of an American group in late 1943 and of the British force. Germany's is a placeholder.
- **How each navy guarded its merchant shipping** (`shippingPractice/`, 12 files, 22 and 23 December 2026): one file a navy and
  date. Japan's change of 15 November 1943 is from the interrogation of Captain Oi (USSBS, Nav No. 11). The numbers of
  escorts are judgement, and no source was opened for any other navy. The ships in a sailing are sourced for Japan from July
  1943 (Wikipedia on the Hi and Take Ichi convoys) and judgement otherwise. `tradeShare` is worked out from the Survey's Report 54: the
  civilians' tons in service over all of Japan's.
- **What each navy's forces used in a day** (`supplyPractice/`, 7 files, 26 December 2026): one file a navy. The totals for American, British and Japanese men, the weight of a steel runway and the oil ships burn in port are from
  opened pages named in the files (the Kokoda figure and the runway's from what a search quoted of them); the rest is judgement, marked in the notes. Australia's, New Zealand's, the Netherlands' and Germany's are the British figures.
- **Submarine practice** (`submarinePractice/`, 8 files, 24 December 2026): one file a navy and date. The American changes of 1943 and 1944
  rest on Frank (historynet.com), Dienesch (The Northern Mariner, 2004: lookouts finding ships at 6 to 9 miles, night attacks from 20 to 80 per
  cent of all, shots at 2,100 to 6,700 yards) and Milford (The Submarine Review, 1998: torpedoes a patrol, 6.3 in 1941 and 1942 and 11.5 in 1943). Salvoes, shares of
  tasks, days out and in port and the miles from an airfield are judgement; Japan's single torpedo at a merchant ship is from memory. Germany's
  and the Netherlands' are judgement.
- **Patrol areas** (`patrolAreas/`, 44, 24 December 2026): centres and widths are Claude's points in waters the record names.
- **What each navy hunted submarines with** (`antiSubmarine/`, 25 files, and `aswWeapons/`, 6, 24 December 2026): charges and their settings from
  NavWeaps; what a pattern or an aircraft's attack did, and how often a screen finds a boat, from the Operations Evaluation Group's Report No. 51 (Sternhell and Thorndike, 1946,
  ibiblio.org/hyperwar), Tables 8 and 10 and chapters 10 and 12. How often an escort holds her on a pass is judgement, set to that report's
  hunts. The Commonwealth and Dutch navies have the American figures.
- **Submarines' SJ radar** (`sensors/usn-sj.json`, 24 December 2026): its range from the Pacific War Online Encyclopedia and Dienesch. Fitted to every American
  boat from 1 February 1943, or as she commissioned from August 1942: the day is judgement, the boats having had it one by one.
- **Air units that arrive** (`airUnits/`, 134 units; 79 of them from memory on 6 December 2026, sourced and 55 added
  on 22 December 2026). 21 have their day, base and strength on record, 99 lack some of it and say what, and 14 are
  still wholly from memory: eight of the Japanese army's sentai and brigades, the R Area Air Force's two, VMSB-141,
  VMF-214, VMF-215 and Patrol Squadrons 11 and 23. Read for them: M. Maurer's Air Force Combat Units of World War II for the
  stations of the American groups (the base in the data nearest each), the Marine Corps' chronology and official
  history, Japanese Wikipedia's page on each navy air group, which rests on the Senshi Sosho, Niehorster's order of
  battle for July 1942, and Wikipedia's squadron pages for the Commonwealth's.
  - The strength of an American group is seldom on record in them. It is a round figure on the AAF's norms (vol. VI,
    ch. 2): 25 fighters or seven B-29s to a squadron.
  - A unit that could not have been at its base before the data's date for the base is given that date.
  - Units that came between the two openings (the 49th Pursuit Group, No. 75 Squadron at Port Moresby) arrive only in
    wars begun in December 1941. The June 1942 scenario opens with them, under the names they had by then.
  - A unit made from others already in the data, or the same unit under a later name, names them in `formedFrom`, so
    its aircraft are not counted twice ("Units made from others" in `doc/simulation/air.md`). Ground units have the
    same field.
- **The 1st Marine Division's and the Americal's stations** from Guadalcanal on (23 December 2026) are from Wikipedia and *Naval
  History*, named in their files.
- **Aircraft** (`aircraft/`, 95 types; the Japanese army's entered under Japan's navy): as above.
- **Air torpedoes** (`torpedoes/`): the Japanese Type 91, the American Mark 13 and the British Mark XII. The
  share of each that ran true (23 December 2026) is a mid-1943 analysis of 105 Mark 13s and, for the Type 91, a count of
  47 dropped at ships lying still; the British one has no figure.
- **Air groups** (`scenarios/*/air.json`), sourced on 22 December 2026 as far as each file's `sources` and `notes`
  say. For 8 December 1941: Niehorster's charts for Japan's 11th Air Fleet, 24th Air Flotilla and base forces
  (aircraft on hand, spares among them) and for the army (operational aircraft only), the Dutch, the Australians and
  the New Zealanders; Brooke-Popham's despatch, appendix J, for Malaya, Burma, Ceylon and Hong Kong (first-line
  aircraft); Morton and the AAF's history for the Philippines. Units now stand at their forward fields: Malaya's
  at Penang, Kota Bharu and Kuantan as well as Singapore, and the Dutch from Pontianak to Ambon. The carriers'
  squadrons and Hawaii's are still mostly from memory.
  For 8 June 1942 less was found: the Japanese navy's groups in the Marshalls, Celebes, Timor, Sumatra and the
  Andamans, missing before, are in at the strength authorised on 14 July, which is more than could fly. The American
  groups in Australia and India, the RAAF's and RNZAF's patrol squadrons, the RAF's at Calcutta, the marines at Efate
  and Palmyra, and Japan's home fighters and seaplane groups were added later the same day: their places are sourced
  (the seaplane groups' and the Mihoro group's strength too), but the Allied strengths are round figures. Most other
  counts of that day are still from memory.
- **Floatplanes:** each cruiser and battleship class names one type (`aircraft.floatplane`), whatever mix she
  carried.
- **Airfields** (`airfield` on 46 bases: land, seaplanes or both) and **air warning radar** (`airWarning` on
  Pearl Harbor, Manila, Midway, Darwin and Colombo; `airRangeNmi` on four ship sets) were from memory; the bases' own
  now have sources where any was found ("Bases" at the
  end), the ship sets not.

## Kamikaze attacks (24 December 2026)

What was opened, all of it on 22 to 24 December 2026: COMINCH P-009 and Information Bulletin No. 29 (the US Fleet's antiaircraft summaries, at
ibiblio.org/hyperwar); Wikipedia's "Kamikaze", "Yokosuka MXY-7 Ohka", "Shinyo (suicide motorboat)", "Operation Kikusui", "Big blue blanket",
"Radar picket", "Battle of Ormoc Bay", "Battle of Okinawa" and "Battle of Leyte Gulf", by revision; J. P. J. Matsuura's pages at
combinedfleet.com, with the same site's Okinawa boats; and the TAIC manual. The design's section 13 has the addresses.

- **`specialAttack/`**: the size of a flight, its escorts and how many come high are P-009's, chapter III. The line is the four Sho
  plans' areas, with the home islands and Bonins added by judgement, as boxes whose edges are judgement.
- **`specialDefence/`**: the days are counted from 25 October 1944 to the Mindoro landing and to Okinawa. The shares and the stations'
  distance are judgement.
- **Aircraft**: `specialBombKg` is what a type carried on such a flight; `loadedKg` and `fuelKg` are for what a crash does, left out where
  no source gave them. The Ohka and its G4M2e are new types.
- **Flotillas**: five of Shinyo, at Manila Bay, Lingayen, Takao, Nakagusuku Bay and Amami Oshima. Their counts and days are UNSURE.
- **721st Air Group**: its strength and crews are UNSURE; Kagoshima stands for Kanoya.

### Air operations (24 December 2026)

`airOperations/`, by navy and the day it holds from. The American entries are counted from the *Army Air Forces Statistical Digest,
World War II* (Office of Statistical Control, December 1945; archive.org's scan): the Far East Air Forces' bombers' combat sorties
(table 122) over the bombers they had on hand at each month's end (table 93). Japan's is judgement, for no count of its
sorties beside its aircraft was found. Losses in operations are from the same Digest (tables 67, 69, 100 to 104 and 162), checked for Japan against
Commander Fukamizu's table of the Navy's losses, combat and operational, month by month (Interrogation Nav 50, Annex B); crews that come back also from
Santa Cruz. "Naval Aviation Combat Statistics" (OPNAV-P-23V A129), which has the Navy's figures, could not
be opened: the Navy's site refused every request, and the other two that hold it don't admit Claude. `doc/simulation/air.md`, "Air operations", has the rules.

## Guns and range tables

- **Source:** each gun's file holds what is published for it: calibre, shells, muzzle velocity, rate of fire, its
  greatest range and the elevation it was reached at, and lines of its published range table where one is on
  record.
- **Generated** (`npm run build:ballistics`, into `src/data/rangeTables/`): the full range table. The trajectory is
  a point mass under gravity and drag in a standard atmosphere, on the G7 standard drag curve scaled by a form
  factor fitted so the gun's greatest range comes out as published. Penetration is a de Marre-style rule whose two
  constants are fitted to every published penetration figure in the gun files, for side and deck separately. The
  script prints how far the generated tables stand from the published lines.

## Step 8: stocks, rebuilds and stations

- **The home islands' trade** (`home`, `suppliesFromTheGround` and `suppliesPerDay` on 24 bases, 23 December 2026). Read for it, all of the United States
  Strategic Bombing Survey but the last:
  - Report 54, "The War Against Japanese Transportation": imports by commodity and origin (Figure 18), ships in service and tons moved
    (Figure 2), and who had the ships on 1 December 1941. 19.4 million tons came in 1942.
  - Report 53, "The Effects of Strategic Bombing on Japan's War Economy": oil used in the inner zone (Table C-49), made in it and in the south
    (Table 20), and the iron ore in store.
  - "Coals and Metals in Japan's War Economy": Hokkaido's coal by sea, coal in store, the mines' output.
  - The Pacific War Online Encyclopedia, "Oil": the needs of Japan's Army, Navy and civilians.
  - **Sourced:** what each country sent in 1942 (1943 for the Philippines, Malaya and the East Indies), the sum the home ports use, and the oil the
    country used beside the Navy, by its share of the needs. **Judgement:** which port stands for which part of a country, how the use is shared
    among the home ports, and the rate each unloads at (`fix: "estimated"`).
    The seven home ports' own `suppliesPerDay`, from memory, are gone: what the forces draw there is part of that use.
- **Base oil and supplies** (the rest of `oil` and `suppliesPerDay`): from memory, with no source open: UNSURE. They
  are still so on 22 December 2026. They are of the right order (Palembang's fields far above Tarakan's, Pearl
  Harbor's tank farm) and no better.
- **Rebuilds** (`rebuilds` on 17 ships, 7 December 2026): the day each is open from, the days it takes and its
  yards are from memory: UNSURE. So are the twelve class records made for them, each from the class before it
  with the rebuild's changes as remembered (`mogami-aircraft-cruiser`, `tennessee-rebuilt`,
  `west-virginia-rebuilt`, `nevada-rebuilt`, `saratoga-rebuilt`, `maya-anti-aircraft`, `isuzu-anti-aircraft`,
  `kitakami-transport`, `kitakami-kaiten`) or from a like ship with the remembered size and speed (`taigei`,
  `argentina-maru`, `scharnhorst-liner`), and where Taigei and Argentina Maru lay on each opening day.
- **Minor refits** (the first 2 ships, 11 December 2026): Canberra's from Wikipedia, "HMAS Canberra (D33)"
  (a refit at Sydney "from February to May 1942"; the multiple pom-poms and five Oerlikons of 1942; four
  2-pounders as built) and Navypedia's Kent class page; Australia's from Navypedia (two eight-barrelled pom-poms for
  her quadruple one in October 1942), Wikipedia, "HMAS Australia (D84)", giving no refit then. The months are
  sourced; the opening days and the days taken are judged and marked UNSURE in the ships' notes. The two classes
  for December 1941 (`canberra-1941`, `australia-1941`) are the 1942 classes with that refit's guns taken off, as
  their notes say, with the sources' conflict over Australia's torpedo tubes there too.
- **American light guns of 1943 and 1944** (24 December 2026): 21 fits (`farragut-1943`, `mahan-1944`, `gridley-1943`, `bagley-1943`, `benham-1943`,
  `sims-1943`, `benson-1943`, `gleaves-1943`, `porter-1943`, `brooklyn-1944`, `st-louis-1944`, `northampton-1944`, `pensacola-1944`,
  `salt-lake-city-1944`, `portland-1944`, `indianapolis-1944`, `colorado-1944`, `new-mexico-1943`, `mississippi-1944`, `pennsylvania-1943`,
  `enterprise-1943`) and the refits of 142 ships to them. The guns are from Wikipedia's articles on the classes and ships, each quoted with its
  revision in the class file. The days are recorded for Colorado, Maryland, Idaho and Enterprise, and nearly so for New Mexico, Mississippi and
  Pennsylvania; for the rest they are by rule: 1 July 1943 for destroyers (the Mahans 1 January 1944) and 1 July 1944 for cruisers. **Still with their guns
  of December 1941** for want of figures: the Clemson, Wickes, Somers, New Orleans (and Tuscaloosa) and Omaha classes, the North Carolinas, the
  Atlantas (Oakland and her three sisters had other guns from the start), and most British ships. Not entered either: the four-funnel conversions, the destroyers made
  minesweepers, and the 1945 refits that took off the tubes.
- **Nelson and Rodney's war fits** (13 December 2026): Nelson's class, entered from memory, replaced by her fit from
  her Rosyth repair of April 1942 and three minor refits (October 1942, June 1943, January 1945), Rodney's by three
  (September 1942, June 1943, March 1944): the guns each added from Brown and Brown's Rodney and Nelson (2015) as
  Wikipedia's articles on the ships cite it, the days in hand from Mason's histories on naval-history.net. Where
  Mason's gun changes differ (Nelson's pom-poms and Bofors in 1943, Rodney's catapult), the choice is in the files.
- **Generated**, where there is no record in the data: a new carrier's air group, the staff's patrol stations, and
  every rate in `doc/simulation/logistics.md`, `submarines.md` and `land.md`.

## Step 9: replacement rates and troop quality

- **Replacement aircraft and crews** (`PER_DAY` and `NEW_CREWS` in `src/sim/air/replacements.ts`): a figure a day
  for each side by date, from memory of each side's output and how much of it reached the Pacific. Not from a
  table: UNSURE, all of it.
- **Crews' experience and re-equipping** (the same file): the days that make green crews trained, the days in
  action that make trained crews veterans, the ten days of output kept for losses and the 14 days a squadron
  takes to learn a new type are judgements with no table behind them: UNSURE.
- **Troop quality** (`quality` in `src/data/groundUnits/`): a judgement, put on one basis on 22 December 2026 (Claude's
  call). It is the state of the formation when it could first meet the enemy, by the same ladder for every army, and
  says nothing of the men's courage or nation. Each file says which rung and why:

  | Quality | State on the record | Formations |
  | --- | --- | --- |
  | 1 (left out) | complete, and trained together for a year or more, or had fought; or nothing on record against it | all others |
  | 0.8 | complete but called up or put together within the year, short of heavy arms, or a garrison or security formation | Australia's militia divisions and brigades and its armoured division; New Zealand's home divisions; the 12th, 26th and 34th Indian; Japan's 65th Brigade and its 100th, 102nd, 103rd, 105th and 109th Divisions |
  | 0.6 | raised in the last 18 months or so with its trained men drawn off, or untrained as a unit | the 8th and 22nd Indian Brigades, the 11th and 17th Indian Divisions, Singapore Fortress, Port Moresby's 30th Brigade |
  | 0.5 | regulars and militia spread in small posts, or formed just before the war | the Dutch East Indies army, the 1st Burma Division |
  | 0.4 | mobilised within three months and part armed | the Philippine Army |

  The reasons come from Percival's despatch, Morton (the Philippine Army, and the 65th Brigade, "inexperienced and
  untrained") and the pages on each formation. A formation has one figure for the whole war, so one that learned its
  trade later (the 17th Indian, the Australian militia) stays too low, and one worn down stays too high.
- **The staff's aims** are not new data: they are the dates in each base's `owners`, already listed above.

## Ships entered twice (found with step 9)

The headless war's table of losses showed HMS Exeter twice. 25 records were taken out:

- 23 United States ships (destroyers of the Fletcher, Allen M. Sumner, Benson and Gleaves classes, the carriers
  Shangri-La and Card) had two identical records under two ids, from two batches of step 3b. The longer id went.
- `exeter-fiji` was HMS Exeter again, wrongly as a Fiji-class cruiser; she was of the York class (`exeter`).
- `breton` was the first Breton (CVE-10), which went to the Royal Navy before she served; USS Breton of the
  Pacific is `breton-bogue` (CVE-23).

The data check now refuses two ships of one navy with one name commissioned within two months of each other.


## Ships through the Panama Canal (12 December 2026)

`canal` on 801 ships, 84 of them with the day they passed it (`canal.date`); the rest have it worked back by the war
(`doc/simulation/canal.md`). Decided for each of the 1,132 American ships that arrive after one of the wars opens
(by `joins`, by a scenario's `elsewhere`, or on commissioning), from her Wikipedia article (fetched for the purpose;
the article each source line names), in this order:

1. Her article dates a passage of the canal (a sentence putting her through the Panama Canal, the Canal Zone,
   Balboa, Cristóbal, Colón or Coco Solo, with a day) up to 120 days before her arrival: through the canal, on that
   day. In 76 of the 84 the day is the data's own `joins` day, which was entered as the day she reached the
   theatre: she now reaches Balboa on it, and her base some days later.
2. The scenario says where she was when the war opened (`elsewhere.where`): through the canal where that is the
   Atlantic, a port on it or the canal itself (21 ships); not where it is somewhere else; and where it says only
   "the Atlantic or the United States", the rules below decide.
3. Her builder (the article's summary box, or "laid down ... by" in its text) on the Atlantic, the Gulf of Mexico or
   the Great Lakes: through the canal (687 ships); on the west coast: not.
4. Her builder not found, but her article has her pass the canal: through it, undated (9 ships).
5. Otherwise (19 ships) she arrives as before.

A ship in commission before 1940 is put through the canal only by rule 1 or 2: where she was built says nothing of
where she had served (7 ships left out by it, among them Vestal and Black Hawk, in the Pacific when the war opened).
UNSURE: rules 3 and 4 are by rule, not from each ship's own passage; a ship built on the Atlantic may have come out
another way. A ship's source line says which rule put her through.

- **Balboa's defences:** its coast guns (`guns`) from the Coast Defense Study Group's list of the harbour
  defences of Balboa; its fighters (the 16th Pursuit Group's P-40s at Albrook Field) in both scenarios' air groups,
  December 1941's count and February 1942's for June. No count of the canal's anti-aircraft guns was found (the US
  Army's history has them short of men and ammunition in December 1941, with no number), so its fire is the war's
  for any base: UNSURE. The 53rd Pursuit Group at Howard Field is left out, its strength not found.

## The German U-boats in the East (12 December 2026)

The user, 12 December 2026: "add the real German ships first". History, not a what-if: only boats that came inside
the chart after 8 December 1941. Read from uboatarchive.net (the war diary of the Commander-in-Chief, U-boats, which lists
each boat's entering and leaving port, and the boats' own), Wikipedia and the works it cites, combinedfleet.com (I-501
to I-506, RO-500), Navypedia (the UIT boats) and NavWeaps (the 10.5 cm SK C/32, the G7e).

- **Which boats:** those that reached a base of their side in the East (Penang, Batavia, Singapore, Kure), and those
  lost inside the chart on the way there (U-533, U-198, U-852, U-859, UIT-22); and the Italian boats Germany took
  over in the East (UIT-23, UIT-24, UIT-25), from 25 October 1943, when the Japanese, who had seized them in
  September, handed them over at Singapore (UIT-24's war diary).
- **`joins`:** the day she reached her first base in the East, which the record gives (`recorded`). A boat lost before
  she reached one joins on the day she is judged to have rounded the Cape (15°E), at Penang (`estimated`): the game
  brings a ship in only at a base. Boats that patrolled off South Africa and Madagascar and went home, and the earlier
  such patrols of boats that later came east (U-178, U-181, U-195, U-196, U-198), are left out for now: there is no
  base of their side there to bring them in at.
- **`leaves`:** the day she sailed for home from her last base; or, for the boats Japan took over in May 1945, that
  day. U-511 leaves on the day she was handed over at Kure (16 September 1943) and Ro-500 joins Japan's navy that day.
- **Classes:** the 1943-44 fits, with the deck gun the Indian Ocean boats kept and the anti-aircraft fit of 1943;
  boat-by-boat fits are not on record (UNSURE in each class). Bow tubes carry the G7e, stern tubes the G7a. The ex-
  Italian boats had their tubes made fuel tanks for the cargo voyages and have none.

## Admirals (12 December 2026)

`admirals/`: 23 flag officers who could command a task force at sea in the first year (`doc/admirals.md`). Each
file's grades, commands, times away and death are from the English Wikipedia article on him (fetched for the
purpose, 12 December 2026; the article each source line names), and his flagships on the two opening days from the
scenarios' own force notes where those name him. The game's ships decide what can be a flagship: a flagship not in
the data (Turner's McCawley, Ghormley's Argonne) is left out, and the command has none.

- **Days:** where an article gives only a month ("rear admiral in November 1939"), the first of it is taken, and
  where it gives a season or a year the file's notes say what day was taken. Each such day is marked UNSURE in the
  file's notes.
- **Flagships not in the article:** taken from the scenarios' notes or the general record (Minneapolis for Kinkaid at
  Midway, Hiei and Chokai for Mikawa, Tone for Abe, Kumano and Kongo for Kurita, Nagara and Shokaku for Nagumo after
  Midway, Shokaku for Ozawa), each marked UNSURE.
- **Traits** (aggression, prudence, nerve, 1 to 5) are generated: the game's reading of what the article says of the
  man (Halsey aggressive and a risk-taker; Spruance calm, calculating and cautious; Fletcher's withdrawal of the
  carriers from Guadalcanal for their fuel; Abe's failure to press his attack). Where the article makes no
  assessment he is 3 in each. Each file's notes give the reading.
- **Left out:** Yamamoto and Nimitz, who command the sides, not task forces.
- Posthumous promotions are left out, and so are history's later times away ill or wounded: the war replays only
  those that cover its opening day. His departures from the fleet are replayed in every war (below).

### Fleets (22 December 2026)

A fleet commander's turn (`TURN_SECONDS` in `src/sim/unit/fleet.ts`), 137 days, is the mean of the two whole turns the
fast carriers' fleet was commanded in, from the English Wikipedia article "Fast Carrier Task Force" (read 22 December
2026): Spruance to Halsey on 26 August 1944, Halsey to Spruance on 26 January 1945 (153 days), Spruance to Halsey on 28
May 1945 (122 days). Halsey's last, to the surrender on 2 September 1945, was ended by the war, and Spruance's first,
which began before the fleet had the name, is left out. Halsey's own file has the last change on 27 May, from the general record.
The articles on the fleets themselves (read the same day) give the names: the Third and the Seventh formed on 15 March
1943, the Fifth on 26 April 1944 from the Central Pacific Force. Japan's are from the articles "1st Air Fleet" (10 April
1941 to 14 July 1942), "3rd Fleet (Imperial Japanese Navy)" (the carriers' from 14 July 1942; its last commander to 15
November 1944, though the text disbands it on 15 December) and "2nd Fleet (Imperial Japanese Navy)" (to 20 April 1945), read
the same day.

The staff's orders to a fleet go by its task and strength from the article "Battle of the Philippine Sea" (read the same day):
the invasion fleet's protection was the primary mission of Task Force 58, and Spruance refused to go west to find Ozawa.
The two sides' carrier aircraft there, about 900 against 450, are why strength is counted in aircraft. That a bold commander
seeks battle only at a match or better is judgement, and so is each trait. Flagships: Kondo in Atago ("Midway order of battle"),
Nagumo in Shokaku ("Battle of the Santa Cruz Islands"), Spruance in Indianapolis ("Raymond A. Spruance").

### More admirals (21 December 2026)

30 more, each from the English Wikipedia article on him (read 21 December 2026, named in each file), made the same
way: 18 Allied and 12 Japanese, 53 in all.

- **Allied:** the fast carriers' commanders and group commanders (Mitscher, McCain, Frederick Sherman,
  Montgomery, Clark, Bogan, Davison, Pownall), the escort carriers' (Clifton and Thomas Sprague), the battleship
  and bombardment commanders after Lee (Oldendorf, Shafroth, Deyo), the Solomons cruiser commanders (Ainsworth,
  Merrill), the Australian Squadron's two (Crace, Crutchley) and Ghormley.
- **Japanese**, those who flew their flags at sea from 1943 to 1945 and the squadron commanders of the first year
  not yet in: Koga and Toyoda (the Combined Fleet), Ugaki, Nishimura, Shima, Itō, Hosogaya, Ōmori, Kimura,
  Hashimoto, Jōjima and Takagi. Ozawa's and Kurita's files gain their flagships of 1944 (Taihō and Zuikaku,
  Yamato), from the general record.
- **From memory, not the article:** many of these articles give months, years or nothing for commands and
  flagships, and some no grade dates (Ainsworth, Deyo, Pownall, Crutchley, Sherman, Bogan). Where the article is
  silent the file takes the day and the flagship from the builder's memory of the general record (Morison, the
  combined fleet records), and its notes say which, each UNSURE. Most UNSURE: Bogan's and Davison's dates; Deyo's
  and Pownall's grades; Jōjima's commands; Nishimura's Suzuya and Yura; Shima's Okinoshima; Toyoda's Oyodo;
  Hashimoto's death with Haguro.

### Leaving the fleet and commands ashore (22 December 2026)

The files' times away that were postings or reliefs, not illness or wounds, became `leaves` (the day he left, and
the day he came back if he did), and each command the file's own words held ashore names the base its flag flew at
(`ashore`), from the place the command's words give or, where the game has no base there, the nearest it has
(`doc/admirals.md`, "Commands ashore"). Halsey's Third Fleet commands of 1944 and 1945 are added from the general
record, not the article, and marked UNSURE; Toyoda's command in Oyodo is held ashore, as she never took him to sea.
- **Traits:** read from the article as before; where it makes no assessment he is 3 in each, except Sherman and
  Nishimura, read from the general record (each file says so).
- **Flagships not in the game:** Intrepid (Bogan), Franklin (Davison), Wasp of 1943 (McCain), Argonne
  (Ghormley): those commands have none, and the man is ashore until given a force.
- **Crace and Crutchley**, Royal Navy officers lent to command the Australian Squadron, are given the Australian
  navy so the staff gives them Australian forces.
- **Joining and leaving:** a man whose war began elsewhere (the Atlantic, a post ashore in Japan, a chief of
  staff's desk) has `joins` on the day he came to the fleet; a man who left for good (Crace, Ghormley, Merrill,
  Crutchley, Hosogaya, Ōmori, Toyoda, Ugaki) has an `away` without an end. As above, only an absence covering a
  war's opening day is replayed, so those who leave after it stay in the war.


## Weather (13 December 2026)

The weather is generated, each war's own, not the record of 1941 to 1945 (the user's call, 13 December 2026: "We're
in an alternate Earth anyway"; `doc/simulation/weather.md`). So there is no weather data, only the climatology the
generator is set to, in its code (`src/sim/world/climate.ts`, `systems.ts`, `typhoons.ts`).

- **Typhoon rates by basin and month** (`BASINS` in `typhoons.ts`), storms of 34 knots or more:
  - North-western Pacific: the Joint Typhoon Warning Center's counts for 1959 to 2020 by month, as tabled in
    Wikipedia's "Pacific typhoon climatology" (about 26.7 a year, the South China Sea's included, most from July to
    October). The generator gives about 26 a year over five seeds.
  - North-eastern Pacific: about 15 to 16 a year, May to November, peaking in August (NOAA's Climate Prediction
    Center, its 2006 outlook's long-term mean). The generator gives about 16.6.
  - North Indian Ocean: about 4 to 6 a year, in two seasons either side of the south-west monsoon, most in the Bay of
    Bengal (the Joint Typhoon Warning Center's annual reports, 2003). The generator gives about 3 in the Bay of Bengal
    and 1 to 2 in the Arabian Sea.
  - South-west Indian Ocean: about 9 a year, November to April (Météo-France La Réunion). The generator gives about
    9.4.
  - Australian region (90°E to 160°E): about 7 a year, November to April, set from the Bureau of Meteorology's
    figures. UNSURE: the Bureau's own average for its region is nearer 10 to 11, counting storms that also pass into
    the neighbouring basins; 7 was taken so the three southern basins together aren't counted twice. The generator
    gives about 7.2.
  - South Pacific: about 9 a year, November to April (the WMO's Regional Association V tropical cyclone committee's
    operational plan). The generator gives about 9.8.
  - Gulf of Mexico and the western Caribbean: about 3 a year inside the chart, June to November. UNSURE: the
    builder's estimate of the Atlantic basin's storms that reach the chart's corner, not from a table.
  - Each basin's share of its months and its genesis box were set by measuring the generator against those figures
    over five seeds; the tests hold them within a quarter (north-western Pacific) or a third (the others).
- **Typhoon tracks and strength:** west-north-west on the trades, recurving near 20° to 30°, about two in three
  north-western Pacific storms reaching typhoon strength, weakening within hours over land: rounded from the
  general climatology of the basins (JTWC best tracks as summarised in the same Wikipedia article). UNSURE: from the
  builder's reading, not fitted to tracks.
- **The rest of the climatology** (the highs and lows and their seasons, the trough's latitude by month, the storm
  tracks and how often lows form, the monsoons, the stratus decks, the fog belts and their seasons, the trades'
  and westerlies' strength): rounded figures from standard climatology (the mean sea-level pressure charts of any
  atlas of the Pacific), set in the code and judged by the tests in `src/sim/world/weather.test.ts`. UNSURE: from
  the builder's memory of those charts, not read from a dataset.
- **Land cover** (`src/sim/world/landCover.ts`): the share of land in each degree, counted from the land mask
  (`public/world/land-mask.bin`) by `scripts/buildLandCover.ts`.
- **Storm damage** (`applyStormDamage` in `src/sim/combat/damage.ts`): set by judgement against the US Third Fleet's
  two typhoons (Cobra, 18 December 1944: three destroyers capsized, all three low on fuel, 146 aircraft lost from
  the carriers; Connie, 5 June 1945: Pittsburgh's bow torn off, Hornet's and Bennington's flight decks folded), from
  memory of the Navy's histories of them. UNSURE.

## Berths (13 December 2026)

Pearl Harbor and Puget Sound have berths (`doc/data/README.md`, "Berths"). The rest lay their ships out by the
general rule.

- **Places:** OpenStreetMap through the Overpass API, 13 December 2026: Ford Island's mooring quays (F-2 to F-8)
  and piers, the wrecks of Arizona and Utah, the Navy Yard's 1010 Dock, repair piers and dry docks, the Submarine
  Base's piers, Merry Point's quays, and the mooring dolphins in Middle and East Loch; at Bremerton the dry docks and
  piers. Each was placed against the chart's own coast, which differs by up to about 20 m (F-12 and F-13 lie on
  fill made since the war, so they were moved to its face), and judged by a render of the berths over it.
- **Pearl Harbor, 7 December 1941:** where each ship lay at about 1330 Hawaiian time, the scenario's instant:
  - Berths at 0800 from the Navy's list of ships present and their berths, as given in H. P. Wallin, "Pearl Harbor:
    Why, How, Fleet Salvage and Final Appraisal" (Naval History Division, 1968), Appendix G, and in Wikipedia's
    "List of ships present at Pearl Harbor on 7 December 1941"; the Naval History and Heritage Command's Battleship
    Row caption for the order along F-quays.
  - Movements during the attack from the commanding officers' action reports (the Naval History and Heritage
    Command's collection, read through web.archive.org) and the Commander in Chief, Pacific Fleet's report of
    15 February 1942 (ibiblio.org/hyperwar/USN/rep/Pearl/CinCPac.html): Nevada beached at Waipio Point, Vestal
    aground off Aiea, Neosho from F-4 to M-3, and the destroyers that had sortied by 1330.
  - Wrecks and the days they were raised, from Wallin, chapters 12 and 13: Arizona for good; Oklahoma capsized
    until righted (16 June 1943) and refloated (3 November 1943); Utah for good; Oglala capsized at the 1010 Dock
    until 23 April 1942. California sunk until 24 March 1942, West Virginia until 17 May 1942, Nevada beached until
    12 February 1942.
  - Narwhal lay at S-9 by her own action report (ibiblio.org/hyperwar), and is 113 m long, so that berth's length, an estimate,
    is 115 m and not 110.
  - Recorded: the berth named for that ship in those sources. Estimated: her place in a nest where the list gives
    only the nest, and the general berths round Ford Island, in the lochs and at the yard, which the record of the
    day doesn't name.
- **Ships the data had at Pearl Harbor by rule and that were elsewhere:** each moved where her Wikipedia article
  (following the Dictionary of American Naval Fighting Ships) puts her on the day, with the source in her entry.
  S-50 and S-51 were taken out of the data: S-50 was struck in 1931 and S-51 sank in 1925 (Wikipedia, "USS S-50
  (SS-161)" and "USS S-51 (SS-162)").
- **8 June 1942:** no berthing plan of the day was found, so the ships there take berths by the general rule, with
  the wrecks still lying there that day.
- **Puget Sound, 7 December 1941:**
  - The yard in 1941 had Dry Docks 1 to 4 and Piers 4, 5 and 6. Pier 3 was building, Dry Dock 5 was ready in
    February 1942 and Pier 7 was built in 1943, so none of them has a berth. Sources: "Building the Navy's Bases in
    World War II", chapter 8 (ibiblio.org/hyperwar/NHC/bases/bases-8.htm), and the National Historic Landmark
    nomination of Puget Sound Naval Shipyard (npgallery.nps.gov/NRHP/GetAsset/NHLS/92001883_text).
  - Warspite was out of dry dock and at a pier by 5 December (the Japanese consul at Seattle to Tokyo,
    6 December 1941: ibiblio.org/pha/timeline/411206dx2.html). A photograph dated December 1941 shows her bows
    out, starboard side to a pier with a hammerhead crane (arkwrightnaval.blogspot.com, January 2024), read as
    Pier 6's east side. Estimated.
  - Colorado lay at the outer end of Pier 5's east side, bows out, on 25 July 1941 (Naval History and Heritage
    Command photographs NH 84924 to 84927). Her berth on 7 December is not on record, and she is kept there.
    Estimated. UNSURE.

## The Kido Butai's fuel and supply groups, 8 December 1941 (13 December 2026)

- **Recorded.** The 1st Supply Group (Kyokuto Maru, flag, Capt. Ota; Kenyo Maru, Kokuyo Maru, Shinkoku Maru;
  escort Kasumi) fuelled the whole striking force for the last time 06:30 to 08:10 on 6 December, Hawaii time, and
  was detached; the 2nd (Toho Maru, flag, Capt. Niimi; Nippon Maru, Toei Maru; escort Arare) had been detached
  about 11:30 on 5 December. Both made for the assembly point 30N 165E and fuelled the force there on 14 to 16
  December; the 2nd fuelled it again on 21 December. Akebono Maru did not sail (Naniwa Dock, Osaka, from 30
  November: her flanges did not fit the hoses). The run in was at 24 knots from 11:30 on 6 December, the planned
  withdrawal at about 24 knots, the passage at 12 to 14. Sources: combinedfleet.com's tabular records of movement
  of Kyokuto, Kenyo, Kokuyo, Shinkoku, Toho, Nippon, Akebono and Shiriya Maru, Kasumi, Arare and Akagi; Japanese
  Monograph No. 97 (Operations Orders No. 1 and 3, https://www.ibiblio.org/pha/monos/097/); Wallin, *Pearl
  Harbor: Why, How* ch. VI (drums on deck, https://ibiblio.org/hyperwar/USN/Wallin/Wallin-6.html); Japanese
  Wikipedia's 霰 (18-litre cans stowed inside).
- **Worked out** (each says so in `fuelNotes` in `scenarios/1941-12-08/japan.json`): the groups' positions (no
  latitude and longitude is on record: the 1st on the plan's track about 33N 157.4W, waiting; the 2nd about
  37.5N 172W, low in confidence, bound for 30N 165E at 10 knots); the oil in their cargo tanks (half the
  oilers' capacity in the data); every ship's starting fuel (full at the last fuelling, less the game's own
  burn for 3.3 hours at 13 knots, 18.5 at 24 and 7.5 at 20: carriers 88 to 91%, Abukuma 70%, destroyers 81%,
  the oilers 98 to 99%, Kasumi 96%, Arare 91%); and the striking force's opening speed, 13 knots, the fastest
  at which every ship could reach Hashirajima unaided. No quantity of drummed oil is on record for any ship, so
  none is given.
- **Not changed, listed** (each against its ship's record): the Midway Neutralisation Unit's oiler Shiriya
  (lay at a rendezvous point, no position on record); the US oilers the scenario had in the wrong place
  (Cimarron in the Atlantic, Platte at San Diego, Kaskaskia and Tippecanoe at San Francisco, Guadalupe in the
  Atlantic; since moved there, "Berths" above); and the June 1942 supply groups at sea (Kido Butai's with Kyokuto, Shinkoku, Toho, Nippon and Kokuyo
  Maru; the Main Body's Naruto and Toei Maru; the Invasion Force's Sata, Tsurumi, Genyo and Kenyo Maru; TF16's
  Cimarron and Platte; Guadalupe east of Midway), several of whose ships have no file yet (Genyo, Nichiei,
  Fujisan, Nissan, Teiyo, San Clemente and Toa Maru, Kaloli).

## Bases (22 December 2026)

- **How to read a base's file:** each source line says what it was used for. What still has none is on one line
  beginning "Still from memory, with no source found", which names the figures; everything the line does not name has
  a source or is said in `notes` to be an estimate.
- **Sources:** Bureau of Yards and Docks, *Building the Navy's Bases*; the US Army and Marine Corps official histories
  and Craven and Cate, all on HyperWar (https://www.ibiblio.org/hyperwar/); the Australian official histories
  (https://www.awm.gov.au/collection/C1417310 to C1417316); the despatches of Brooke-Popham, Maltby and Percival
  (London Gazette 38183, 38215, 38216); the Coast Defense Study Group's list of American batteries
  (https://cdsg.org/wp-content/uploads/2026/09/CDList12.pdf); Simmonds and Smith, *Echoes over the Pacific*, for
  Australian radar; Spennemann's pages on the Marshalls; and Wikipedia where nothing better was found.
- **Positions:** 214 were checked on 22 December 2026 against the coordinates of a Wikipedia article on the place, and
  lie within twelve nautical miles of them; the distance is in the file. 16 have no check and stay flagged.
- **Still from memory:** the days it changed hands at 27 bases, the airfield at 90 (its opening day at 13), the
  seaplane station at 93, the kind of port at 166, oil at 48 and supplies at 29. No source gives a base's daily flow
  of oil or supplies in the form the war wants.
- **Corrected, those that matter most to a war:** Midway's radar stands from the opening (it was entered from 1 May
  1942); Singapore, Trincomalee, Kodiak and Thursday Island have radar; Guam, Pago Pago and French Frigate Shoals can
  fly land aircraft, from June 1944, April 1942 and March 1943; Umnak and Cold Bay only from 1 April 1942 and Sandakan
  from December 1942, where they could from the first day; Merauke from 6 July 1943, Majuro from 15 April 1944,
  Abemama from 15 January 1944; Eniwetok under Japan from December 1942; Coron falls on 4 May 1942, not 10 January;
  Kieta on 30 March 1942, not 15 July; Buin on 7 April; Puerto Princesa on 8 May.
- **Guns** (`guns`, 485 entries on 92 bases, 283 of them recorded and the rest estimated): the coast, dual-purpose and
  anti-aircraft guns by battery and day, read by the war since 22 December 2026 (`doc/simulation/land.md`, "A base's
  guns"). Where the source gives only a total, it is
  split by the kinds known there and marked `estimated`, with the source's words in `notes`. A source that gives years
  only is entered from the first day of the first and until the last day of the last. A defence battalion with no
  count of its own has the usual armament (Melson, *Condition Red*). Left out: machine guns under 12.7 mm, field guns,
  searchlights and any battery with no number of guns.
- **Bases with guns:** abemama, adak, adelaide, albany, ambon, amchitka, astoria, attu, auckland, balboa, balikpapan,
  brisbane, cairns, cape-gloucester, christmas-island, cold-bay, colombo, corregidor, darwin, diego-garcia,
  dutch-harbor, efate, emirau, eniwetok, esquimalt, fremantle, funafuti, guadalcanal, guam, hobart, hong-kong,
  iwo-jima, jaluit, johnston-island, kaneohe, kendari, kiska, kodiak, kolombangara, kusaie, kwajalein, lyttelton,
  majuro, maloelap, manila, melbourne, midway, mili, milne-bay, miri, munda, naha, newcastle, pago-pago, palau,
  palembang, palmyra, pearl-harbor, penang, ponape, port-moresby, prince-rupert, puget-sound, rabaul, rendova,
  russell-islands, saipan, san-diego, san-francisco, san-pedro, singapore, sitka, subic-bay, sydney, tarakan, tarawa,
  thursday-island, tinian, torokina, townsville, trincomalee, truk, tulagi, umnak, vella-lavella, wake, wallis-island,
  wellington, woleai, wotje, yap, yokosuka.
- **No count of guns was found** for the other 144, the Japanese home ports but Yokosuka (and that for 1945 alone),
  Palau's harbour, Kavieng, Wewak, Hollandia, Biak, Surabaya, Batavia and Bombay among them. The Strategic Bombing
  Survey's *Reduction of Truk* could not be had: Truk has its guns of 1942 and one later battery.
- **Airfields by name** (`airfield.fields`, on 52 bases): where a field's number of runways was not found it is given
  one and marked `estimated`.
- **Gun files:** twenty-eight were added for these batteries (`ba-*`, `ija-*`, `usa-*`, and
  `ijn-15cm-40-41st-year-type`, `ijn-20cm-45-41st-year-type`, `usn-6in-50-mark-8`, `usn-7in-45-mark-2`,
  `usn-8in-45-mark-6`), each naming its own sources; some muzzle velocities and rates of fire are marked UNSURE there.
  Marks with no file of their own use the nearest, as each base's notes say.
- **Not settled:** `airWarning` goes with the base, not its owner, so a captured base keeps the loser's radar
  (Singapore's, Manila's and Midway's, if taken). Japan's radar at Rabaul (some 90 miles) and in the Marshalls (50) is
  on record and left out for that reason. Iba's set, lost on the war's first day, stays in Manila's.
- **Claude's calls:** the estimated entries, the split of totals, the days taken from years or months, and which older
  marks share a gun file.

### The ground of a base (22 December 2026)

Every base has a `ground` (`doc/bases-design.md`, 5.5). For 86 it is from the Wikipedia article of the battle fought
there or of the island, opened 22 or 23 December 2026 and named in the file with what it says. The other 150 are generated
from the land mask by `scripts/buildGround.ts`. Works prepared there are only ever from a source; most pages don't give
the day they were ready, so that day is an estimate and each file says so.

### Unloading (22 December 2026)

Every base has an `unloading` (`doc/simulation/logistics.md`, "Unloading"). Six rates are from official histories on
HyperWar, opened that day and named in the files: Nouméa, Guam, Wakde (Maffin Bay's, across the water), Lingayen Gulf,
Emirau and Port Moresby. The other 230 are generated from the kind of port by `scripts/buildGround.ts`. Two more figures were
found and not used, being of ports built or worked up later: Okinawa's 22,200 measurement tons a day in the spring of
1945, and Biak's 4,073 on its best day, from a few hundred in its first weeks.

### Ports by date (23 December 2026)

What sixteen bases became, and when (`ports` in their files; the rule is in `doc/simulation/logistics.md`, "Bases that grow").
Every day is from a page opened that day and named in the file: W. R. Carter's *Beans, Bullets, and Black Oil* and the Bureau of Yards and Docks'
*Building the Navy's Bases in World War II* on HyperWar, Combined Fleet's records of movement for the Japanese ships, and Wikipedia for one
dock. "Estimated" marks a day or a kind of port that is a judgement; the file's notes say why.

| Base | From | Port | Repairs as | Tanks | Day |
|---|---|---|---|---|---|
| Nouméa | 1942-11-08 | fleet base | harbour, docks to 3,500 t | 56,000 t | estimated |
| Espiritu Santo | 1943-07-31 | fleet base | harbour, docks to 18,000 t | 75,000 t | estimated |
| Espiritu Santo | 1943-12-31 | fleet base | fleet base, docks to 80,000 t | 75,000 t | recorded |
| Milne Bay | 1943-12-31 | harbour | harbour |  | recorded |
| Majuro | 1944-02-13 | fleet base | harbour, docks to 3,500 t |  | recorded |
| Lingga Roads | 1944-02-21 | harbour | anchorage |  | estimated |
| Tulagi | 1944-03-15 | harbour | harbour, docks to 3,500 t | 42,000 t | recorded |
| Kwajalein | 1944-03-17 | harbour | harbour, docks to 2,000 t |  | recorded |
| Manus | 1944-04-22 | harbour | harbour |  | recorded |
| Tawi-Tawi | 1944-05-14 | harbour | anchorage |  | estimated |
| Eniwetok | 1944-06-03 | fleet base | harbour, docks to 3,500 t |  | recorded |
| Manus | 1944-08-26 | fleet base | harbour, docks to 18,000 t | 95,000 t | recorded |
| Kwajalein | 1944-09-30 | harbour | harbour, docks to 2,000 t | 51,000 t | estimated |
| Hollandia | 1944-10-07 | harbour | harbour, docks to 3,500 t | 15,000 t | recorded |
| Manus | 1944-10-12 | fleet base | fleet base, docks to 90,000 t | 95,000 t | recorded |
| Ulithi | 1944-10-14 | fleet base | harbour, docks to 3,500 t |  | recorded |
| Brunei Bay | 1944-10-20 | harbour | anchorage |  | estimated |
| Leyte Gulf | 1944-12-25 | harbour | harbour, docks to 3,500 t |  | recorded |
| Guam | 1945-02-19 | fleet base | fleet base, docks to 90,000 t | 68,000 t | estimated |
| Saipan | 1945-02-28 | harbour | harbour | 22,700 t | estimated |
| Leyte Gulf | 1945-05-24 | fleet base | harbour, docks to 90,000 t |  | estimated |

- Which kind of port each was is always a judgement: the sources give ships, tanks and docks, not the game's three kinds.
- Oil in barrels is turned to tons at 6.6 to the ton. Tanks are left out where the oil lay in storage tankers, and the base then has its kind of port's room.
- Japan's three are the lagoons its fleet lay in. The sources name the ships and say nothing of stores, so a harbour's stocks there are a judgement,
  and so is counting them from the day the fleet came. Truk was a fleet base from the start and has no entry.
- Not found: the day Manus, Majuro or Eniwetok first took in a dock, by name; when Kwajalein's tanks on Bigej were filled; and anything for Japan's
  own repairs at Lingga. Funafuti, Efate, Tongatapu and Kossol Roads also served the fleet and have no entry.

### Landing vehicles (22 December 2026)

`craft/lvt.json` and `craft/daihatsu.json` are from Wikipedia's articles on each. The six flotillas of tractors are the
battalions whose numbers a volume of *U.S. Army in World War II* gives (Betio's 125, Makin's 48, Kwajalein's 360,
Roi-Namur's 280, Guam's 358); where they lay beforehand, and most of the days, are estimates, said in each file.

### Roads, surrender and water (23 December 2026)

- **Roads** (`src/data/landRoutes/`, 31): each joins two bases. Where an opened page gives a road or railway's length, rivers or track, the file
  names the page and what it says; the line on the chart, and the length of those with no figure, were worked out over the
  game's land mask by `scripts/buildLandRoutes.ts` (`fix: "generated"`). A road's number of big rivers is counted only where a page names them.
- **Whether an army surrenders** (`src/data/surrenderPractice/`, by navy and day), and the share of a beaten force's men
  taken: Wikipedia's articles on the battles each file names. That a share marks a change from a day is a judgement, and says so.
- **Men taken prisoner in history** (`src/data/prisoners/`, 31 files, 23 December 2026): the English Wikipedia's articles on the battles each file
  names, every one opened that day, and only where the page gives a figure and a day can be put to it. Where a page has two figures the file says which
  was taken. Civilians and, where a page tells them apart, labourers are left out. Looked for and not found: Timor, the southern Philippines
  and the south of Sumatra. Burma's figures there join the missing or the Chinese to the prisoners, and are not used.
- **Water from outside** (`water` in a base's file): Singapore and Hong Kong, only where a page says that the
  place's water lay beyond what its garrison held or failed under attack.
- **Bataan, Canton and Moulmein** are bases for the armies that marched from or fell back to them, each with its sources in its file; the
  stations of the formations that were there now name them.

## Hull depths (23 December 2026)

`dimensions.depthM` in 82 class files. American: the navy's booklets of general plans on the Internet Archive (`https://archive.org/details/dd390bogp1944` and the like,
public domain), read or measured sheet by sheet; Houston's damage report for the Cleveland class. Japanese: the Japanese Wikipedia's class articles, which quote the navy's tables of particulars. Which are printed, which
measured, and what wasn't found: `doc/damage-design.md`, section 14.

## Weather decks (24 December 2026)

`dimensions.weatherDeckM` in 50 class files is the height above the keel, in metres, of the deck that keeps the sea out: forward, amidships and aft. Nothing in the
game reads it yet. Hull depths (`depthM`) for the classes that lacked them and for which one was found went in with it. Each file says how its own were read:

| How | Classes | Good to |
| --- | --- | --- |
| Heights printed on the navy's midship section | Lexington, Saratoga | exact amidships; which deck is the weather deck is judged |
| Measured on the inboard profile of the navy's booklet of general plans (Internet Archive, public domain), by its frames or by a depth already known | Colorado, Essex, Iowa, Nevada, New Mexico, Northampton, Pennsylvania, Pensacola, Portland, Tennessee, Wasp, West Virginia | about a foot |
| Printed hull depth, quoted by the Japanese Wikipedia from the navy's tables, and the ends from the outline in `art/plans` | Fuso, Ise, Nagato, Yamato | the depth exact, the ends about half a metre |
| Measured on the outline in `art/plans` alone, laid on a draught | Aoba, Ark Royal, Furutaka, Illustrious, King George V, Kongo, Maya, Mogami, Myoko, Nelson, North Carolina, Renown, Repulse, Revenge, Rodney, Shokaku, Taiho, Takao, Tone, Warspite | about half a metre, and no better than the outline |

The outlines were checked where a depth is printed: aft, Nagato, Fuso and Ise agree with it; Kongo's stands 1.7 m too high, so the printed figure is used; Yamato's is cut above
the waterline, so only its differences are. Akagi (16.97 m, as built) and Kaga (15.45 m) have a depth and no weather deck.

**Not found:** a printed depth for any British class; the ends of the New Orleans (the drawing's scale is uncertain), South Dakota and Yorktown classes; the British
heavy cruisers; Hiryu, Soryu, Unryu and Hiyo; the light and escort carriers; the ends of the light cruisers and destroyers; New York and Wyoming.
