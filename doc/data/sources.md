# Data sources

The user's rule: "Keep any data historical that can be, and only generate where we don't have data." Every data file
names its sources; this file describes each kind's source and how the files were made. Nothing is taken from Great
Naval Battles II's files.

## Coastlines and the land mask

- **Source:** Natural Earth (public domain, naturalearthdata.com), as GeoJSON from the
  `nvkelso/natural-earth-vector` repository: 1:50m land and coastline, and 1:10m land, coastline, minor islands and
  minor islands' coastline.
- **Made by:** `node scripts/buildLand.ts <directory of the six GeoJSON files>`, which clips them to the chart (60°E
  to 110°W, 60°N to 50°S) and writes, under `public/world/`:
  - `land.json`: the whole chart at 1:50m, drawn while most of the Pacific is on screen.
  - `land-10m.json`: the chart at 1:10m with the minor islands (the atolls), in ten-degree tiles, drawn from about
    a third of the chart across the screen and closer. Only the tiles on screen are drawn.
  - `land-mask.bin`: one bit per 1/12° cell, land where a cell's centre is inside a polygon or a coastline passes
    through it. Built from the 1:50m data for now (`doc/build-order.md`).
- The downloaded GeoJSON is not kept in the repo.
