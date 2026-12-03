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
  - The finer land masks around confined waters. The chart draws Natural Earth 1:10m when zoomed in, but the mask
    ships route and ground by is still built from the 1:50m data at 1/12° (about five nautical miles) a cell, and a
    cell is land wherever a coastline passes through it. So the drawn coast and the mask can differ by a cell, and
    straits narrower than about ten nautical miles (Singapore, Surigao, San Bernardino) are closed to routing.
    Building this mask from the 1:10m coast closes Sunda and Malacca too, which is why it waits for the finer masks.
  - Routes are found fresh each time; none are cached between bases, since there are no bases yet.
- Until scenarios exist (step 3) the war opens on 8 December 1941 as the Allies with an empty chart, and "Add task
  force" in the top bar places one by hand. That button goes when step 4's setup screen and the scenarios replace it.
- **Steps 3 to 10:** not started.
