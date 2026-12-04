# Build order

Each step ends in something that runs. Steps 3b and 5 to 8 can go to parallel sessions once step 2 is in.

1. **Scaffold.** Vite, React, TypeScript, Vitest, Playwright, OxLint, `CLAUDE.md`, the folders of `doc/architecture.md`, this
   plan split into `doc/`. Runs: an empty app and a passing test.
2. **Core, chart and movement.** `core/`, `world/` (geometry, land mask, pathfinding), `unit/taskForce`, the tick
   scheduler, `command.ts`, `view.ts`, the worker, the chart with coastlines, the top bar, saves. Runs: place task
   forces, give them routes round land, compress time, save and reload. Tests: great-circle maths, routing never
   crosses land, the same seed and commands give the same state.
3. **Data.** (a) The schemas, checks, ballistics generator and both scenarios' carriers, battleships and cruisers,
   with their bases. (b) In parallel batches by navy and type: destroyers, escorts, submarines, aircraft, the
   remaining bases, ground units, reinforcements. Runs: both start dates open with the fleets where they were.
4. **Setup and forces.** Side and start date, the forces tree, the task force and base panels, forming and
   splitting task forces, fuel and refuelling. Runs: sail the fleet about the Pacific on either side.
5. **Detection.** Weather, sun and moon, visual and radar spotting, contacts, the fog-of-war view, the message log
   and intelligence panel. Tests: sighting ranges by day, night and moon against recorded cases.
6. **Surface battle.** Engagement bubbles, ship kinematics, formations, fire control, gunnery, penetration,
   torpedoes, compartments, stability, flooding, fire, ship systems, damage control and its panel, battle zoom
   drawing, battle orders, the captain's conn, ship and task force AI. Tests: each model alone, and the benches of `doc/verification.md`.
   With battle zoom drawing, the chart's closest zoom goes from 4,000 pixels to a degree to about 40,000 (the
   user's call, 4 December 2026; `doc/interface.md`, "Battle zoom").
7. **Air.** Squadrons, missions, air search, the flight deck cycle and its panel, the air operations panel,
   airfields, air combat, anti-aircraft fire, attacks, pilots and replacements.
8. **Submarines, logistics and land.** Submarines and anti-submarine warfare; convoys, base stocks, ammunition,
   repair, refit, reinforcement and withdrawal; garrisons, invasions, construction.
9. **Theatre AI and staff.** Estimates, operation templates, each side's priorities, staff control of the player's
   delegated forces.
10. **The war.** Score against history, endings, the war panel; tuning from headless wars.

## Where the build has got to

- **Step 1, scaffold:** done.
- **Step 2, core, chart and movement:** done, with these still to come in it:
  - Routes are found fresh each time; none are cached between bases.
- **Step 3a, the data's shapes and the capital ships and cruisers:** done. Both start dates open with every
  battleship, battlecruiser, carrier and cruiser of the six navies that was on the chart on either date or came
  onto it between them (148 ships of 75 classes), 46 bases, 48 guns and 9 torpedoes, each gun with its generated
  range table. Still weak in it, and to be put right as the models that use them come (`doc/data/sources.md` has
  the detail):
  - Most positions at sea are worked out along a track, not fixes, and are marked so.
  - The classes' `layout` figures (boiler and engine rooms, torpedo defence depth, centreline bulkhead) are mostly
    inferred, each flagged in its file's notes. They need a second source before step 6's damage model.
  - Light anti-aircraft fits for December 1941 are incomplete on several US battleship classes and the Lexingtons.
  - Bases have a position, holders by date and a kind of port only; docks, stores, airfields, garrisons and guns
    come with the steps that use them.
  - Radar and sonar sets (`sensors/`) come with step 5, and crews with steps 5 and 6.
- **Step 3b:** not started: destroyers, escorts, submarines, tenders (Langley among them), aircraft, the remaining
  bases, ground units, and the ships that reached the theatre after 8 June 1942.
- "New war" in the top bar chooses the start date and side until step 4's setup screen replaces it, and "Add task
  force" still places one by hand; that button goes with step 4, when task forces are formed from ships in port.
- **Steps 3 to 10:** not started.
