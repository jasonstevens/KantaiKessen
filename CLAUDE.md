# Kantai Kessen

A historical simulation of the Pacific war at sea, 1941 to 1945, played in the browser: one continuous war on one
chart, commanded as an admiral or from a ship's conn. An original game on the historical record, in the style of
Great Naval Battles II; nothing of that game's name, interface, art or data files is used.

The design is in `doc/` (start at `doc/README.md`); `doc/build-order.md` says what is built and what is next.

## Commands

- `npm run dev`: the app, on Vite's dev server.
- `npm test`: unit tests and data checks (Vitest).
- `npm run test:e2e`: the browser test (Playwright), on its own server on port 5183. Vite allows one dev server a
  project, so while another is running use it: `E2E_BASE_URL=http://localhost:5174 npm run test:e2e`.
- `npm run typecheck`: `tsc -b`.
- `npm run lint`: OxLint, type-aware.
- `npm run build`: typecheck and production build.
- `npm run build:silhouettes`: retraces the ship type symbols from the drawings in `art/silhouettes/`.
- `npm run build:land -- <directory of GSHHG's binaries>`: rebuilds the chart's land and coast and the land mask
  (`doc/data/sources.md`).
- `npm run build:logo -- <path to chongxi_seal.otf>`: redraws the seal in the game's logo and the tab's icon
  (`doc/data/sources.md`).
- `npm run build:relief -- <folder for the downloaded elevations>`: rebuilds the chart's pictures of the sea floor
  and the land (`doc/data/sources.md`).
- `npm run headless`: plays the war without a browser and prints how fast it ran.

## Which model does the work

The user's call, 11 December 2026, to conserve Fable credits: "It tends to be my preference now to conserve my Fable
credits", and "I need you to tell me what's going to be Opus V Fable so I can approve that".

- A session on Fable is for design: the approach, mockups, the decisions still open, briefs, and checking what a
  build brought back. It hands a build to a sub-session on Opus with a written brief, and doesn't build it itself.
- Before any work starts, the session lists what would run on Opus and what would stay on Fable, piece by piece, and
  waits for the user to approve the split. A go-ahead to build isn't approval of the split unless the split was shown.
- Quick back-and-forth polish (an icon's size, a row's width) is better run by the user in a fresh session on Opus
  than relayed through a planning session: the relay costs both sessions and loses detail.
- A sub-session knows only its brief and the repo, so a call the user makes goes into `doc/` or this file in the
  same change, in their words.

## Links to the user

A link given to the user always carries its scheme so it can be clicked (the user's rule, 12 December 2026: "if
you're going to give us a link, you always give it with an appropriate file prefix so I can click on it"): a local
file as `file:///Users/...` with its absolute path, a page as `https://...`, never a bare or repo-relative path.

## Rules of the code

- A switch never moves what is round it (the user's rule, 11 December 2026: "toggling something like that should
  always make other buttons stay the same. They always need to be big enough or sized or handled appropriately so
  they don't move when things are changed"). A control is the same size on as off; what a switch turns off is
  disabled or dimmed in its place, not taken away; a mark that comes and goes has its room kept for it.

- The globe is the chart's main view (the user, 5 December 2026: "Globe is the main view"). Build and check
  anything the chart draws on the globe first, zoomed in as well as out, and in Mercator second.
- WebGL is a requirement of the game (the user's call, 12 December 2026: "I'm totally cool with moving to WebGL and
  making that a requirement here"). What it draws (on the globe the relief, the land's shape and coast, the weather's
  cloud and the night; on the flat chart the cloud and the night; `globeGl.ts`) has no processor fallback kept:
  without WebGL the chart says so in place of its terrain.
- `src/sim/` is pure TypeScript and deterministic: no DOM, no `Date.now()`, no `Math.random()` (use
  `core/random.ts`, a stream per subsystem), and it never imports from `src/ui/` or `src/worker/`.
- The interface and the AI change the war only through `src/sim/command.ts`, and see it only through a side's view
  (`src/sim/view.ts`). The interface never gets the state itself, so it can't show what a side hasn't seen.
- The state (`src/sim/state.ts`) is plain data, so a save is the state as it is. Raise `STATE_FORMAT` when its shape
  changes; a save from another format is refused, never converted.
- Imports inside `src/sim/`, `scripts/` and `e2e/` carry their `.ts` extension, and those files use only syntax Node
  can strip (no enums, no parameter properties), so Node runs them as they are.
- Modelling before speed (the user's rule, 4 December 2026): "modeling in a playable simulation (with good gameplay /
  accurate mechanisms) is more important than a target". There is no speed target for a headless war; its time is
  measured for interest. Tune where play needs it, and never simplify a model to make a run faster.
- Historical data (the user's rule): "Keep any data historical that can be, and only generate where we don't have
  data." Every data file names its sources, and `doc/data/sources.md` says how each kind was made.
- Data is one entry per file in `src/data/`, and its tests check the rule every entry must follow, never a list of
  entries. The app gets it as one module, `virtual:game-data` (`vite.config.ts`), so the dev server isn't asked for
  thousands of files.
- Lists that grow: a union, registry or switch that gains a member per feature (the `Command` union, the worker's
  messages) keeps one member per line in name order, so branches adding to it don't collide.
- Units: positions in degrees (longitude -180 to 180), distances in nautical miles, speeds in knots, time in seconds
  since the Unix epoch, GMT. Chart longitude (`world/extent.ts`) runs 15 to 294 so the date line is no seam.
