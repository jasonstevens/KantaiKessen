# Architecture

TypeScript throughout, Vite, React for the interface, an HTML canvas for the chart, Vitest and Playwright for tests,
OxLint (type-aware) for linting.
No server: a static web app, with saved games in the browser (IndexedDB). Desktop browsers; English only.

```
src/sim/                 pure TypeScript, no DOM, deterministic
  core/                  clock, random (seeded, a stream per subsystem), ids, units, events
  world/                 geometry (great circle), landMask, pathfinding, weather, sky (sun and moon)
  unit/                  ship, taskForce, flotilla, formation, kinematics, airGroup, submarine, base, groundUnit
  detect/                visual, radar, sonar, airSearch, contact, intelligence
  combat/                fireControl, gunnery, penetration, torpedo, compartments, stability, flooding, fire,
                         shipSystems, damageControl, antiAircraft,
                         airCombat, airAttack, antiSubmarine, bombardment
  air/                   flightDeck, mission, airfield, pilots
  logistics/             fuel, ammunition, replenishment, convoy, repair, refit, reinforcement, the Panama Canal
  land/                  invasion, garrison, construction
  ai/                    ship/, taskForce/, theatre/ (operations, estimates, one planner per side)
  war/                   scenario loader, the war beside history, ending; the score, a tool for the scripts
  command.ts             every order a player or the AI can give, as one typed union
  view.ts                what one side may see, built from the truth
  step.ts                the tick scheduler
src/data/                JSON, one entry per file, in name order (`doc/data/README.md`)
src/worker/              runs the simulation in a Web Worker; takes commands, posts views and events; writes and reads
                         the saves and their files
src/ui/
  chart/                 canvas renderer: layers, symbols, ship outlines, camera, picking
  panels/                task force, ship, damage control, flight deck, air operations, base, intelligence, war
  orders/                route drawing, order menus, mission forms
  shell/                 top bar, forces tree, message log, alerts, shortcuts
  setup/                 the front page: its photographs, side and start date, saved games
scripts/                 ballistics table generator, coastline and land mask builder, data checks, headless runner
doc/                     design notes per area (this plan, split up), data sources
```

- **Commands in, views out.** The interface and the AI both act only through `command.ts` (`SetRoute`,
  `AssignMission`, `FormTaskForce`, `OrderStrike`, `TakeConn`, `SetHelm`, ...). The worker validates each, applies
  it at the next tick and logs it, so a war can be replayed from its seed and command log. The staffs' own orders are
  not logged: they follow from the state, so a replay gives them again.
- **Errors.** Work that throws in a tick or an order may be left half done, so the worker stops that war
  (`src/worker/stopOnError.ts`): no more ticks or orders, and no saves of it, until another is loaded or begun.
- **Views.** The worker posts the player's side's view up to ten times a second; the chart glides what moves
  between views, at up to the browser's frame rate (`doc/interface.md`, "Ships glided between views"). The
  interface never sees the enemy's true state.
- **Data.** The files of `src/data/` reach the simulation as one object, `World.data` (`src/sim/data/schema.ts`
  has every shape): the worker builds it from the bundle (`src/data/bundle.ts`), tests and scripts read it from
  disk and hold every file to its schema (`src/sim/data/readData.ts`). A war opens from a scenario
  (`src/sim/war/scenario.ts`): each force at sea where it was and bound where it was bound, each other ship at
  its base, laid up until its day, or outside the theatre until it arrives.
- **Headless.** `src/sim/` never imports from `src/ui/`, so `scripts/headless.ts` plays whole wars AI against AI
  from Node for tuning and tests.
- **Saves.** The simulation state and seed, written to IndexedDB with a format version. A save from an older format
  is refused, not converted. The worker writes and reads them all (`src/worker/saves.ts`, `autosave.ts`), so a war is
  never copied to the page to be saved; the page only lists them. Autosaves lie in the same two stores as the
  player's saves, under keys no given name can be (they begin with a space), and each save is one transaction, so one
  that fails leaves the rest as they were.
- **Saves as files** (`src/worker/saveFile.ts`). One JSON object, its header (what it is, `STATE_FORMAT`, name, side)
  before the state, compressed with gzip by the browser's `CompressionStream`. What JSON would lose (a value set to
  nothing, a zero below nought) is written as marked text, so the state read back is the very one written. Objects
  the state holds in two places come back as two, which is safe while the simulation replaces such values and never
  changes them in place.
  A file is untrusted: it is unpacked no further than 256 MB; every number in it must be finite and every key safe;
  the state must have every part an empty war's has, its ships, bases, aircraft and places must be ones the game has,
  and an hour of a copy of it must play without failing. There is no schema of the whole state to keep in step.

## Time, space and scale

- **Clock:** GMT inside the simulation; the interface shows the local zone time of whatever is selected.
- **Chart:** 15°E to 66°W (across the date line) and 70°N to 60°S: the Cape of Good Hope across the Indian Ocean
  and the Pacific to Cape Horn and Panama, the Aleutians to New Zealand. Water east of the Americas' Pacific coast,
  and the seas of Europe the chart catches, are drawn but not sailable (`data/sources.md`, "Water no ship may sail"). Drawn in Mercator or on a globe, as the player chooses (`interface.md`); the simulation
  knows only latitude and longitude.
- **Land:** GSHHG's coastlines (LGPL; `data/sources.md`): its low resolution (5 km) for drawing the theatre, and
  its intermediate (1 km), high (200 m) and full resolution (about 100 to 200 m) closer in, in tiles loaded as they
  are looked at. The land mask ships route and ground by is built from the full resolution in two levels
  (`src/sim/world/landMask.ts`): blocks of 1/12° (about five nautical miles) that are all sea or all land, and
  those with a coast in them cut into cells of 1/240° (a quarter of a nautical mile). The whole chart is at the
  finer level wherever there is a coast, so every strait a mile wide or more is open, a harbour behind a narrower
  entrance has its channel opened, and the mask agrees with the coast drawn close in to a cell.
  In the harbours and straits fought over (`data/sources.md`, "The OpenStreetMap coast") a third level from
  OpenStreetMap's coast (ODbL) replaces GSHHG's: its own file (`public/world/osm/land-mask.bin`), laid over the
  first at load (`createLandMask(mask, fine)`), re-deciding those areas' blocks and cells from OSM's coast and
  cutting each cell the coast passes through into 8 by 8 fine cells of 1/1920° (about 58 m). The two files stay
  apart, each under its own licence, inside an area everything from OSM and outside nothing. Water in an area not
  joined to the sea outside it is written in as land, so the waters the first level shut stay shut.
- **Routes** (`src/sim/world/pathfinding.ts`): A* over squares of sea in four sizes (1/4° of open ocean, a sea
  block, a sea cell, and in the areas of the finer level a fine cell of a cut cell), each joined to those touching
  it, with the path straightened afterwards. Squares are counted in fine cells, so the four sizes share one grid. A sketch is found
  first, with each water of a coast block as one step, and the cell-by-cell search keeps to the blocks along it;
  if that corridor fails it searches everywhere. On 120 random voyages through the island belt the corridor's
  routes were within about 1% of the exhaustive search's, in a quarter of the time. Which water is joined to the
  open ocean is worked out once, so a destination on shut-in water is refused at once. Ways
  between bases are kept once found (`src/sim/logistics/routing.ts`).
  What a search knows of the nodes it touches is kept in pages made as it touches them, not an array a node, which at
  the quarter-mile cells would take hundreds of megabytes. The pages also keep which nodes each is joined to and how
  far off, for the next search there (23 December 2026); they are emptied when they pass a set size, about 100 MB. All
  this is worked out from the mask and never saved, and a search gives the same way whatever has been kept.
  A leg is clear water when every cell of the mask it enters is sea (and, through a cut cell, every fine cell),
  walked near a coast as half-mile chords of the
  great circle a force sails, so it can't clip a cell's corner between them; a line through the corner of a cell
  counts both cells beside it. A task force sails only along such legs, so its position is never on land.
- **No ship on land** (added 13 December 2026). A force's ships out of action are drawn on their stations, fitted to
  the water about the guide (`doc/simulation/engagements.md`, "Formations"); in action each ship is stopped short of
  any land she would run onto; a force put off its route by a fight is routed afresh from where it is. The headless
  war counts every ship found on land at every tick (`src/sim/war/onLand.ts`), and fails if there is one.
- **Two tick rates.** Theatre tick, 60 seconds: task force movement, air missions in transit, searches, fuel,
  repairs, weather. Engagement tick, one second: runs inside an engagement bubble, which opens wherever opposing
  units come within 50 nautical miles with either side aware, an air attack is in progress or a torpedo is running.
  Inside a bubble every ship moves individually (turning circle, acceleration, speed lost in a turn); outside it
  ships ride on their task force's position.
- **Speed:** there is no target for a headless war (the user's call, 4 December 2026: "the 10m target should be
  thrown out"; a ten-minute one was in the first plan as my call). How long one takes is worth measuring, and the
  simulation is tuned where play needs it, but a playable simulation with good gameplay and accurate mechanisms
  comes before speed: never simplify a model to make a headless run faster.
