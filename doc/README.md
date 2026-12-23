# Kantai Kessen: design

A historical simulation of the Pacific war at sea, played in the browser. These notes are the plan the user approved
on 3 December 2026, split by area. `build-order.md` says how far the build has got.

| Notes | What they cover |
| --- | --- |
| `admirals.md` | The flag officers who command task forces and fleets, their directives and standing orders, character, strain and record |
| `ai.md` | The ship, task force and theatre AI, and the player's staff |
| `architecture.md` | The code's layout, commands and views, time, space and scale |
| `build-order.md` | The steps of the build and which are done |
| `data/README.md` | The historical data: folders, counts, navies, start dates, checks |
| `data/sources.md` | Where each kind of data comes from and how it was made |
| `data/archive.md` | Where the original drawings and research pages are kept: a private S3 bucket |
| `help.md` | How the game teaches itself: tooltips, the Field Manual, hints |
| `interface.md` | Every screen, panel, alert and order, and the chart's art |
| `simulation/` | One file per model: weather, detection, engagements, gunnery, torpedoes, damage, air, submarines, logistics, the Panama Canal, land, the war |
| `verification.md` | How the game is tested |

## Context

The user wants a modern web app that is a historical simulation of WW2 naval combat in the style of Great Naval
Battles II: an original game built on the historical record, not a copy of GNB II's name, interface, art or data
files.

What the user asked for, in their words or answers:

- "a historical simulation of WW2 Naval Combat, in the style of GNBII".
- "Just a full war mode": no standalone ship-versus-ship scenarios.
- War mode "would start at a point in time - such as the aftermath of Pearl Harbour or Midway, with the known
  historical ship positions, forces, etc as the scenario beginnings".
- Theatre: whole Pacific.
- Command: "Admiral and ship captain. No guns. Damage control and flight deck should be visible, but not necessarily
  controllable stations at a micro-level."
- Battle view: 2D chart only.
- Sides: either side against the AI. Multiplayer was weighed and set aside: "Go single-player."
- Saving: "I want a load/save function."
- Name: "Kantai Kessen".
- Smaller ships: "Whilst smaller ships are in controlled aggregate, I'd like them visible as a layer on the map."
- Damage control: "Let's discuss how to do it better. GNB was perhaps a bit oversimplified in some ways." Chosen:
  compartments and systems, with the captain's decisions the player's (`doc/simulation/damage.md`).
- Historical data: "Keep any data historical that can be, and only generate where we don't have data." For
  weather: "Ideally use whatever weather data exists from the war rather than purely generated."
- Chart: a higher-resolution coastline, "a brighter ocean and land", "the equator and capricorns" drawn, and a
  switch between Mercator and a globe with a morph between them ("Yep, let's do it").
- Alerts: "Alerts stopping the clock should be configurable. There's some kind of alerts that you'd want to
  suppress."

Everything else is my call, made so the plan can be built. "Claude's calls" below lists those in one place so any can be overruled; "Suggestions" lists ideas beyond the
request, which stay out unless taken up.

## Shape of the game

One continuous simulation of the Pacific, not a strategy map with a separate battle mode. Every ship, aircraft
group, submarine and base lives in one world in latitude and longitude, and the player looks at it through one chart
that zooms from the whole ocean down to a single formation.

- **Admiral, theatre zoom:** form task forces, set missions, routes and speed, order air searches and strikes, run
  convoys and submarine patrols, plan invasions, send ships for repair and refit.
- **Admiral, battle zoom:** the same chart close in. Orders go to task forces and their divisions: course, speed,
  formation, targets, open or hold fire, launch torpedoes, make smoke, illuminate, withdraw.
- **Captain:** take the conn of any one ship: helm, engine telegraph, choice of target for guns and torpedoes, when
  to fire torpedoes. Gunnery itself (ranging, salvoes) is the ship's. Two panels show the ship at work: damage
  control, where the parties are the ship's but the large decisions are the captain's (`doc/simulation/damage.md`), and on
  carriers the flight deck, which is read-only.
- **Staff:** the Pacific is too large to run by hand, so any task force, base, submarine group or convoy route can be
  left to the player's own side's AI ("staff"), which uses the same planner as the enemy. Convoys, submarine
  patrols, routine air searches and anti-submarine patrols start under staff control; fleets start under the
  player's.
- **Time:** real time with pause and compression (1, 10, 60, 600, 3,600, 14,400 and 28,800 times; the last is eight hours
  a second, added at the user's call on 11 December 2026: "Let's just go to 8 hours"). Events raise alerts, and what each kind of alert does to the clock is the player's setting (`doc/interface.md`).
- **Fog of war:** the simulation holds the truth; each side gets only its own forces and its contacts.

## Claude's calls (not the user's; say if any should change)

- One continuous world with engagement bubbles, not a separate battle mode.
- Real time with pause and compression, not turns.
- Staff: the player's side's AI runs whatever the player doesn't, and starts with convoys, submarines and routine
  patrols.
- No server; saves stay in the browser, and go to another machine as a file; an older save format is refused. Saves
  are named by the player, with no limit on their number.
- Autosave and saves as files (both the user's to have, 22 December 2026): when an autosave is taken, how many are
  kept, and how a file is checked and named (`doc/interface.md`, "Autosave" and "Saves as files").
- Desktop browsers, English only, no sound.
- The chart's extent (15°E to 66°W, 70°N to 60°S; widened by ten degrees north and south at the user's call, 5 December 2026, and east and west at the user's call to Cape Horn and the Cape of Good Hope, with the water east of the Americas' Pacific coast not sailable) and the navies included.
- Named ships from destroyer escorts up; which craft count as small (patrol craft, minesweepers, submarine
  chasers, motor torpedo boats, landing craft, barges), and that a flotilla fights as a count.
- The exact start instants (8 December 1941 and 8 June 1942, 00:00 GMT).
- Reinforcements and withdrawals follow history; the player builds nothing.
- Land fighting is strengths resolved daily, not manoeuvre.
- Coastwatchers and signals intelligence are modelled.
- Generated weather, each war's own (the user's call): what it is made of, the typhoon rates and the storm damage
  (`doc/simulation/weather.md`, "As built"). Detection: the ranges, levels and timings listed as judgement in `doc/simulation/detection.md`.
- The message log keeps each side's last 400 messages and shows 200.
- Surface battle as built: when the war steps by the second, the figures listed as judgement in
  `doc/simulation/gunnery.md`, `torpedoes.md` and `damage.md`, the battle AI's ranges and when it breaks off
  (`doc/ai.md`), that only one ship is conned at a time and only in action, and that a ship not conned decides
  her own damage control at once.
- Damage control: the list of captain's decisions, and that an unanswered one is decided by the ship at its
  deadline.
- Harbours whose entrance the land mask closes are opened by an entrance channel in the base's data, not by placing
  the base offshore (`doc/data/sources.md`).
- Fuel: the cube-law curve generated from each class's one recorded endurance, tanks full when a scenario opens,
  300 tons an hour taken on in port from a stock that never runs out (until step 8), and a task force stopping
  when one ship is dry.
- Task forces join, and enter port, from within three nautical miles.
- Ships laid up when a scenario opens stay so until the day they returned to service.
- Alerts: the four things an alert can do, the list of kinds, the separate setting for staff forces, the settings
  as first installed, and that they are kept in the browser, not in a save.
- The war ends on 15 August 1945, or sooner when a side has no carrier or battleship left and has lost half its ports. That it was also
  scored against the historical war was Claude's call, and the user took the score out on 23 December 2026: "I don't think
  points actually add anything. You've still got the comparative" (`doc/simulation/war.md`).

## Suggestions beyond the request (left out unless taken up)

- More start dates (Coral Sea, the Guadalcanal landings, 1944).
- Sound.
- A replay of a finished battle or war on the chart.
- Atlantic and Mediterranean theatres on the same engine.
- Carrying over the working rules from the PuzzleRecord repo that aren't about puzzles (git workflow, requirements,
  estimates, parallel branches).
