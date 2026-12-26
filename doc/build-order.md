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
   As built, (b) also has seaplane carriers and tenders, oilers, repair ships, tenders, minelayers and armed merchant
   cruisers as ship types of their own, merchant shipping, small craft and their flotillas; how each was compiled, and
   how much of it is from memory, is in `doc/data/sources.md`.
4. **Setup and forces.** Side and start date, the forces tree, the task force and base panels, forming and
   splitting task forces, fuel and refuelling. Runs: sail the fleet about the Pacific on either side.
5. **Detection.** Weather, sun and moon, visual and radar spotting, contacts, the fog-of-war view, the message log
   and intelligence panel. Tests: sighting ranges by day, night and moon against recorded cases. Its weather is
   generated, each war's own from its seed, with fronts, seasons and typhoons; the recorded weather of 1941 to 1945
   is not wanted (the user's call, 13 December 2026: "We're in an alternate Earth anyway"; `doc/simulation/weather.md`).
6. **Surface battle.** Engagement bubbles, ship kinematics, formations, fire control, gunnery, penetration,
   torpedoes, compartments, stability, flooding, fire, ship systems, damage control and its panel, battle zoom
   drawing, battle orders, the captain's conn, ship and task force AI. Tests: each model alone, and the benches of `doc/verification.md`.
   With battle zoom drawing, the chart's closest zoom went from 4,000 pixels to a degree to about 40,000, and to 200,000 with ships drawn
   from overhead out of action (`doc/interface.md`, "Ships from overhead") (the
   user's call, 4 December 2026; `doc/interface.md`, "Battle zoom").
7. **Air.** Squadrons, missions, air search, the flight deck cycle and its panel, the air operations panel,
   airfields, air combat, anti-aircraft fire, attacks, pilots and replacements.
8. **Submarines, logistics and land.** Submarines and anti-submarine warfare; convoys, base stocks, ammunition,
   repair, refit, reinforcement and withdrawal; garrisons, invasions, construction.
9. **Theatre AI and staff.** Estimates, operation templates, each side's priorities, staff control of the player's
   delegated forces.
10. **The war.** The war beside history, endings, the war panel; tuning from headless wars.
11. **UI optimisation and theming.** The end step (the user's call, 5 December 2026: "an end step of
    optimising the ui", "UI optimisation and theming"). What it covers is settled with the user part by part. Built: the
    messages strip, a task force's card and sheets with their icons, the chart's icon controls, the deck grey theme,
    and the ship, base and contact panels on the card's frame (`doc/interface.md`, "The panel frame"). Not yet:
    whatever else the user names.
12. **Ships drawn from their real overheads.** Tracing each class from her plan and building the study's
    drawing into the chart (the user's call, 5 December 2026: "Rename item 3 as Step 12. It's a major item
    that'll burn a ton of credits and needs to be tackled later"). Its steps, the study and the settled way of
    tracing are under "Step 12: ships drawn from their real overheads" below.

Beside the numbered steps, the admiralty model (the user's call, 12 December 2026; `doc/admirals.md`): task forces
commanded by named admirals who rotate in and out, each given a directive and standing orders by the player as
Nimitz, with traits, strain and a service record.

## The work order of 22 December 2026

The user's call, on a list of 21 jobs put to them: "burn through as much as we can and get as much done as we can to
really elevate the product"; on the full headless wars being put first, "Wouldn't it be more valuable to fix our other
known deficiencies ahead of job 1?"; and on the order below, "Okay, do those, but again, I want you to keep skipping
the field manual. I don't feel that there's any good value in creating the field manual before we've got the main
features all finished, but otherwise, go for it."

1. **First, in parallel, a worktree each** (approved; Opus builds all, Fable designs the carrier battles only):
   surface battles; carrier battles; the fleet level for admirals; aircraft data sourced; class, gun, torpedo and
   sensor data sourced; ship drawings; autosave and saving to a file.
2. **Next** (the order agreed; its model split still to be approved): the theatre staff (an estimate of the enemy's
   fleet, bombardments, fast transport runs, squadrons moving forward); the submarine war; bases and landings;
   intelligence and radar; the data of ships, bases (with their anti-aircraft guns) and ground and air units.
3. **Full headless wars to 1945** from both start dates, several seeds, set against `20c2e130`, and what they show put
   right.
4. **Last:** kamikazes (the rules built 24 December 2026, the screens and the changed rule for when it begins 25 December), guided orders, sound, more start dates, a battle replay, then the full wars again.

The Field Manual's other pages wait until the main features are finished. Each job merges into local `main` by itself,
the benches run again after each; the surface and carrier tuning is settled once the sourced figures are in.

## Paused work

Two branches hold unfinished work that is not in `main`. As of 26 December 2026 both are local to the user's laptop, in `.claude/worktrees/`. Neither goes on until the user says so.

### Japan's garrisons (branch `garrisons`, on hold since 26 December 2026)

- **What it is:** Japan's missing base, guard, labour and garrison units, 131 of them, coming in where and when they did, and staff rules for what is held strongly. State format 73.
- **Where it stands:** built. Over four whole wars Rabaul has 58,000 to 65,000 men in December 1943 (7,000 to 16,000 on `main`) and Truk 19,000 to 32,000 (400 to 3,000).
- **Why it is not merged:** nine main landings came 115 days off history on average, where `main` has 66, and 14 of 36 never came, where `main` has 6. The likely cause, not yet proved, is that only
  Japan's men were filled in: the Allies' bases are far under the record too (Noumea mostly under 2,000 men).
- **Next:** the Allies' garrisons and base troops by the same method; whether their staff keeps too many men in the rear; four whole wars with both; then merge the two together.
- **Notes, on the branch:** `doc/verification.md`, "Japan's garrisons"; `doc/data/sources.md`; `doc/ai.md`, "26 December 2026: what is held strongly".

### Big ships' damage (branch `bigships`, paused since 25 December 2026)

- **What it is:** how large ships flood, list, trim and founder, brought nearer the record.
- **Where it stands:** lists, water taken in and sinkage are nearer the record than on `main`; trims are worse. The last rules put in have not been scored, and the tests have not been run through.
- **Known wrong:** Ark Royal lists 2 degrees for 18; Houston takes 3,400 tons for 7,000; Kitakami is lost in 75% of runs, though she lived; `DamageControl.tsx` draws three rooms abreast wrongly.
- **Next:** all the tests on a quiet machine; the quantities and the 230 cases again on the final code; then the fresh set scored once for `main` and the branch. Merging needs its state format settled
  against `main`'s, which has moved on.
- **Notes, on the branch:** `doc/damage-design.md`, section 16.4.

## Roadmapped for later

- **Mines, and beaching a sinking ship** (the user, 22 December 2026, on leaving mines out: "we probably need to
  roadmap it. Give me a more detailed design"). Designed in `doc/mines-design.md`, in five stages that each stand
  alone; not approved for building, and its seven calls are unanswered.

- **The admiralty model's next steps** (`doc/admirals.md`, "Next"; the user's go-ahead of 21 December 2026): all
  built. On 22 December 2026 the fleet level over task forces, commanded in turn (Halsey's Third Fleet, Spruance's
  Fifth), with a time-in-command measure and a "due" prompt for rotation. Built on 21 December 2026: 30 more admirals (53 in all), the aviator mark
  weighing in carrier decisions, objectives for air strikes, travel to a new flagship and flags flown ashore, and
  night action in the theatre staff's plans. On 22 December 2026: admirals leave the fleet on history's days and
  hold their commands ashore out of command at sea, the staff fits the admiral to the force, and routine runs of men
  and supplies go without one.

- **Step 12: ships drawn from their real overheads** (the user's call, 5 December 2026: "we need a roadmap of how to
  get accurate / better ship graphics based on their real overheads"). Today a ship is drawn from her class's
  figures: hull to length and beam, turrets at their recorded stations, a flight deck to its recorded size,
  and a bridge and deckhouse placed by rule; no funnels, island, masts, boats or true hull form
  (`doc/interface.md`, "Ships from overhead"). The steps below are the builder's proposal, to be changed as
  the user says:
  1. **Sources, and the right to use them.** Find a plan (overhead) view for each of the 267 classes and
     settle what may be traced and committed. Thought to serve, from memory and to be checked first: the US
     Navy's wartime recognition manuals (ONI 41-42 for Japan, ONI 222 for the United States, ONI 201 for
     Britain, ONI 208-J and 223-M for merchant ships), which give a plan view for most classes and as US
     government works should be public domain; the US Navy's Booklets of General Plans for its own ships; and
     for what those miss, photographs taken from the air. A class with no usable source is listed, not guessed.
     This weighs against the plan's "chart art all original, outlines generated from class data"
     (`doc/interface.md`, "Chart art"): tracing a public-domain plan keeps the art ours, copying a modern author's drawing would
     not.
  2. **The record.** An overhead per class and state (as built, and after each refit that changed her look),
     one file each in `src/data/overheads/`, sourced like the rest of the data: the hull's outline as points
     along her length, and each thing on deck with its true place, size and shape (funnels, bridge and
     deckhouses, a carrier's island and its side, masts, turrets and their barbettes, secondary and
     anti-aircraft mounts, torpedo tubes, catapults, cranes, boats, lifts), and which parts of the deck are
     planked, steel or linoleum. A check that every part lies within the hull and every recorded turret has
     its place.
  3. **A tracing tool.** A page or script that shows the source plan under the outline being drawn, so a
     session traces a class and writes its file, and anyone can see the two laid over each other afterwards.
  4. **The drawing.** `src/ui/chart/battle.ts` renders a ship from her overhead where her class has one, and
     as now where it has none yet, with detail coming in by size on the screen as it does today: a finished
     picture of her, shaded and painted (below), not line art.
  5. **The classes, in this order:** carriers, battleships and battlecruisers; cruisers; destroyers;
     submarines and escorts; auxiliaries and merchant types; then the small craft of the flotillas. The first
     two groups are about 75 classes.
  6. **Aircraft.** Each type's own plan shape on a flight deck and in the air, from the same manuals.
  7. **A gallery.** One page of every class drawn at one scale, for checking them by eye against their
     sources.
  Settled by the user (5 December 2026): the ships are traced, not shown as scanned plans ("Yes trace"), and
  they are to look good, not be outlines: "I want really nice looking ships, not just line art". So the record
  of step 2 must hold enough to draw a ship as a finished picture, and step 4 is a rendering of her, not a
  stroke round her parts. What "really nice" takes is the builder's proposal, to be shown to the user as a
  study of one or two ships before it is built into the chart:
  - **Height.** Each part carries how high it stands (deck, turret, bridge tiers, funnel, mast), so the
    drawing can shade it: a shadow cast on the deck and sea by the sun where it is for the place and hour,
    lit and shaded sides, tiers of a bridge reading as tiers.
  - **Surfaces.** Planking drawn as planks, linoleum with its brass strips, steel with its plating and wear,
    flight deck markings, lifts, arrester wires, anchor chains, boats, rafts, gun tubs.
  - **Hull form.** The true waterline and the deck edge inside it, so the flare of the bow and the sheer
    show; the bow wave and wake shaped by her speed.
  - **Paint.** The camouflage measures and schemes the paint table leaves out, by ship and date where the
    record has them.
  - **Light.** By day, at dusk and by night as the chart already darkens; fires and gun flashes lighting her.
  - **Cost on the screen.** A ship rendered once to an off-screen picture per size and state and reused, so
    a fleet of them draws as fast as outlines do.
  - **The study (5 December 2026), for the user to judge** (a page since deleted, its renderer and records now
    the chart's: see "In the chart" below). Enterprise and Nagato traced part by part with heights and drawn
    from that record: shadows on deck and sea from a sun that can be moved, lit and shaded edges, planking, a
    stained flight deck, a wake, and the same drawing at the chart's smaller sizes. Sources, both marked
    public domain on the Internet Archive and kept in `art/plans/sheets/`: Nagato from ONI 41-42
    "Japanese Naval Vessels" (October 1942); Enterprise's plan from FM 30-50 "Identification of United States
    Naval Vessels" (October 1941), her lifts and heights from ONI 54-R as printed in FM 30-50 of 1943. What
    the plans don't show is marked `fromPlan: false` (since `offPlan`, with its source) and can be switched
    off on the page: deck lines, arrester wires, catapults and aircraft.
  - **The study's verdict, and how tracing changes (the user, 5 December 2026):** the look is "exactly what
    I'm after"; the layouts are not good enough: "There's still a lot of inaccuracies on the Japanese ships."
    On Nagato: the secondary guns were drawn as domes on the deck where the plan has them in recesses in the
    hull side a deck lower, the deck edge stepping in round each; the after end of the forecastle deck was a
    guessed point; the central superstructure was one plain polygon and a few tiers where the plan has the
    platform round the funnel with its searchlight tubs, the bridge's angular base and wings, and several
    levels. The cause was the method: positions read by eye off gridded pictures of the plan, a grid line to
    one percent of her length, and shapes simplified wherever the shading was hard to read. Tracing is to be
    done this way instead, starting with Nagato again and those three places:
    - **Outlines from the plan's own pixels.** An ONI plan is shaded in a few flat greys, a tone to a level, so
      each deck and platform is separated by tone and its edge traced by the computer (a script under
      `scripts/`), not estimated. A line drawing like FM 30-50's is traced along its lines the same way.
    - **The best scan.** The Internet Archive's `oni-4142` holds 600 dpi scans (`ONI4142 600dpi Scans.zip`);
      the study used a page image 3,000 pixels wide.
    - **Checked place by place.** The drawing laid over the plan at high zoom, a stretch of the ship at a
      time, and corrected until they agree; one look at the whole ship is not a check.
    - **A fuller record.** Recesses and stepped deck edges (a cut in a deck's outline with the level it drops
      to), so casemates sit where they did; a part's outline as traced, not fitted to a rectangle or circle.
    - **Effort.** Close, repetitive checking: worth running at a higher effort level, though it is the method,
      not the effort, that was wrong.
  - **Nagato redone that way (5 December 2026), and the way settled.** The user's verdict on her: "Perfect,
    commit that and we'll use that as the approach." Every ship drawn from overhead is traced like this.
    - `scripts/tracePlan.ts` (`npm run build:plans`) reads a plan kept in `art/plans/` (origins in its
      `README.md`): smooths the halftone, finds the hull, fits the ship's own coordinates to it and outlines
      every patch of each tone, written to `art/plans/traced/<name>.js`. It also fits the sheet's
      side view from its ruled height lines, so heights are read against a scale.
    - `art/plans/trace.html`, opened from the dev server, lays the plan, the side view, the traced patches and
      the record's outlines over one another for any stretch of the ship (its address takes `from`, `to`,
      `top`, `bottom` and `width`). The record is right when its outlines sit on the plan's edges there.
    - From the pixels directly: the hull's breadth at each station, the four gun houses' outlines, and the
      centre and size of every round fitting (the eighteen casemates, the searchlight platforms, the mounts).
      The hull's two edges are printed differently (one lit, one in shadow), which put its fitted centre line
      a twentieth of a percent of her length off; the script now sets it midway between the paired fittings.
    - By eye, over the smoothed plan at 150 to 200 pixels to a percent of her length with a quarter-percent
      grid, then checked with the overlay: the corners of the decks and platforms. The tones separate the
      steel decks from the planked ones and the shadows, but one patch is often several things, so what each
      edge belongs to is still read, with the sheet's small line plan as the key.
    - What the plan doesn't settle: the pagoda above its lowest tier (only stretches of each tier's edge show
      under the tiers above; the rest is filled in between them, with the side view's reach and heights), and
      the port side wherever it lies under the superstructure's shadow, which is the starboard side mirrored.
    - Her record now has the plan's levels: the bulges, the upper deck (quarterdeck and the ledges inboard of
      the bulge), the forecastle deck with a recess cut round each lower casemate, the deckhouse aft of the
      break that the catapult stands on, and the shelter deck recessed the same way round the upper casemates.
  - **Warspite (5 December 2026), the first from a line drawing.** The only plan of her found in the public
    domain is the small line drawing on her ONI 201 sheet as printed for FM 30-50 of 1943 (`art/plans/README.md`);
    no shaded overhead like Nagato's was found (the Internet Archive's copy is smaller and watermarked, HyperWar's
    smaller still). `scripts/tracePlan.ts` now takes such a drawing: every stroke is the hull's, spars drawn over
    the side are taken off it, the patches are the paper the lines enclose and what is printed solid, and a side
    view with no ruled heights is scaled from her stated waterline length (her funnel then reads 82 feet against
    the sheet's 79, her foretop 121 against 120). From the pixels: the hull's breadth, the four gun houses. By
    eye over the plan: every other outline. From the side view only: which level each outline is, and all
    heights. Not in the drawing, and so not in her record: the six-inch guns in their battery, boats, and the
    tiers of the tower bridge beyond stretches of their edges. She is in the study page, not yet judged by the
    user.
    The user owns a book of her detailed plans (5 December 2026: "we can come back to this later"): she is to be
    redone from those when they take it up, so nothing more is spent on the line drawing meanwhile.
- **Ship drawings, the next round** (the user's call, 13 December 2026: "I'm gonna put further ship improvements on
  ice", with the status written here to be taken up later). Step 12's tracing stopped at this point:
  - **Where it stands (13 December 2026, `2773d0c5`).** 184 of the 340 classes in `src/data/classes/` have a record
    of their own in `src/ui/chart/ships/records/index.ts` (`TRACED`, with dated fits in `FITS`), covering 1,305 of
    the ships in `src/data/ships/`. The other 156 classes, 932 ships, are drawn as a likeness of their type
    (`src/ui/chart/ships/generated.ts`). Of the merchant ships in convoy (`src/data/merchants/`) only the Liberty
    ship has a record; the rest are likenesses.
  - **Done in the last rounds (12 and 13 December 2026),** each in `art/plans/README.md` with its source:
    - The German ships: Bismarck, Tirpitz, Scharnhorst, Prinz Eugen, Graf Zeppelin, and the type IXC, IXC/40,
      IXD2, IXD1 (transport) and XB U-boats; RO-500 takes the IXC's record. The raiders, their supply ships, the
      type VIIF and the Italian transports have no plan ("No plan").
    - Yamato's, Kongo's and Nagato's turrets redrawn to their true shape, with per-turret hoods, ports and heights
      (`render.ts`, `record.ts`).
    - The what-if ships: Hood (redone from the Admiralty's 1940 shelter deck plan, her class data corrected), Ark
      Royal, Nelson (late 1942, 1943 and 1945 fits) and Rodney (with her refits), and Ranger.
    - The budget round, aimed at tier 2 ("Tracing tiers"), for the most ships for the fewest credits: the likeness
      of every untraced type upgraded (a submarine's conning tower and deck gun; an escort's or destroyer's
      bridge, mast, funnels and depth-charge gear; a cargo ship's, tanker's or liner's own layout); the Balao
      class (Gato and Tench on it with their own deck guns); the Buckley (Cannon, Edsall), Evarts and Rudderow
      (John C. Butler) destroyer escorts; the Liberty ship; the Casablanca class; the Bogue class (Ruler on it).
  - **Taken up again (21 December 2026, the user: "I want items that actually affect the gameplay or improve the
    ships"; ship drawings off ice).** Drawn to tier 2, each from one public-domain plan (`art/plans/README.md`):
    the type C and type D escorts (ONI 222-J), Allen M. Sumner (the Bureau of Ships' camouflage design 27D; the
    Gearing is the Sumner's record lengthened, having no plan of her own), Clemson and Wickes (FM 30-50, four
    funnels), Tacoma (Pocatello's booklet), Barnegat (her booklet) and Bathurst (Goulburn's plans, National Archives
    of Australia), Kaichu, Kaidai and the B type submarines (ONI 222-J), and Cimarron (Suamico and Kennebec on
    her), with fleet oilers given their own likeness, Tambor's and Sargo's deck gun aft and Gato's 1942 fit. Not done:
    Casablanca's 1943 light guns (no source placed them).
  - **The Allied round (21-22 December 2026).** Tier 2, each from one plan: 33 records drawing 34 Allied classes, 30 of them likenesses until
    then and 4 drawn before from a relation's record (Cannon, Edsall, Rudderow, John C. Butler), with Nelson's fit of 1943
    and Rodney's of 1944. Of 1,591 ships not Japanese, 1,501 now have a drawing of their own or a sister's (1,335 before). What was
    judged is in `art/plans/README.md`, "The Allied round"; the classes with no plan found, under its "No plan". The
    counts in the next item for these classes are done with.
  - **Japanese classes and the merchant ships (21 and 22 December 2026).** Tier 2, each with its source in
    `art/plans/README.md`. With both rounds 271 of the 340 classes have a record, covering 2,095 of the 2,237 ships in
    `src/data/ships/`, and 6,562 of the 6,710 merchant ships in `src/data/merchants/` (before them 199 classes,
    1,765 ships and 1,210 merchants). The Japanese classes left have no plan that fits them, listed with the reasons under
    "No plan" there: type D 13 ships, type C 11, Shiretoko 9, type A 6, Jingei 2, Kazahaya 2 and nine single ships.
    Claude's calls, open to the user's: Mikura on Hiburi's record, Shimushu on Etorofu's and Momi on Wakatake's;
    each merchant type drawn as one named ship; no guns drawn where no source places them (the liners, the
    Kawasaki-type and British tankers, the 2A and 2TL); splitting the type A class to use the plan of I-14 left undone.
    To make a transom or a blunt stern true, the renderer now draws the hull's ends as recorded, which changes every
    ship's ends slightly. The fittings both rounds draw (boats, bitts, winches, torpedo tubes, smooth curves) share one
    drawing each (`records/fittings.ts`, `records/curve.ts`).
  - **Next by the ships each would draw** (untraced classes, ships in `src/data/ships/` on 13 December 2026):
    the British war emergency destroyers 30; Ukuru 20; RO-100 18; the British S class 16; Etorofu 14, Hiburi 9 and
    Mikura 8; type D submarine 13; Minekaze 12 and Kamikaze 9; Tambor 12 and Sargo 11 (as likenesses with their gun
    aft); the type L and type C submarines; Robert H. Smith 10 (could take the Sumner's record); Lapwing 9;
    Shiretoko 9; Commencement Bay 8. Merchant ships in convoy, by entries in `src/data/merchants/`: the Japanese
    cargo ships (and the 2A and 2TL standard ships), Empire cargo ships, C2, T2 tanker, Hog Islander, attack
    transport. The counts are recomputed when this is taken up.
  - **Known shortfalls to put right:**
    - The likeness works from type and size only: a Clemson or Wickes gets two funnels, not four. (Put right on 21
      December 2026: a fleet oiler, `fleetOiler` in her class's data, gets a fleet oiler's layout from the Cimarron
      class's plan rather than the tanker's, and the Cimarron class is traced with Suamico and Kennebec on her record;
      a boat's deck gun stands where her class's battery `stations` put it, Tambor's and Sargo's abaft the conning
      tower.)
    - Gato is drawn in her cut-down 1943 fit from 1943 only (her 1942 fit, whole fairwater and gun aft, put together
      from the written record on 21 December 2026, no plan of it being found); Buckley is still a first tracing without
      her 20 mm guns, plainer than the other destroyer escorts; the Liberty ship's guns placed
      from the battery table, not a plan.
    - Casablanca has her 1945 light guns all war (the 1943 ships had fewer: no plan or record placing their fit was
      found on 21 December 2026; Shipley Bay's general arrangement on the Internet Archive draws the full fit), her plan 483 feet against 512 overall
      (`planLengthFt` set to the plan), and her hull under the flight deck approximate. Bogue's 40 mm and 20 mm
      tubs are told apart by reading (the sheet has no key), her hull under the flight deck is her waterline beam;
      Ruler is drawn as Bogue, without her longer flight deck or British light guns.
    - Nelson's and Rodney's Oerlikons of 1943 and 1944 are not drawn: no source found places them.
    - The budget round's records are tier 2; bringing them to tier 1 is "Writing a full tracing".
    - Warspite waits on the user's book of her plans (Step 12 above).
  - **Sources not reached:** a search of the Lloyd's Register catalogue (for the raiders' and supply ships' plans)
    was refused by the session's permission check, and the National Maritime Museum's print-shop listing for
    Hood's plans could not be fetched. Neither was tried another way; both want the user.
  - **How it was run, to take up again.** One sub-session per class or family, each in its own git worktree, with
    a short brief: aim for a sound tier 2 (hull from `scripts/tracePlan.ts`, the rest as simple shapes off the
    plan, heights from the side view); stop at one good public-domain plan; the sources the user accepts (US Navy
    and War Department works such as Booklets of General Plans, BuShips camouflage sheets, ONI 222 and FM 30-50;
    Commons CC BY and BY-SA drawings with credit, rated above ONI; the National Archives of Australia's and the
    Nationaal Archief's plans; public domain judged by UK law and the country of origin only); sister classes on
    one record or a record derived from it. Then checks: `tsc -b`, lint, tests, `scripts/planCheck.ts <name>`,
    and `scripts/shipShot.ts` against the gallery. Lessons from these rounds:
    - `shipShot.ts` searches the gallery by name: search by a ship's name where the class's matches another
      ("Bismarck" finds Bismarck Sea), and by her own name for a one-ship class ("Ranger", not "Ranger class").
    - A plan's file name must carry a source tag `nameOfFile` knows (`src/ui/gallery/register.ts`: `oni`, `fm`,
      `commons`, `archive`, `naa`, `nara`, `navtechjap`, `ndl`, `nhhc`, `nlna`, `photo`, `uba`), or the gallery
      won't find the plan; a new tag also goes into `register.test.ts`'s list of collections.
    - Branches started together collide in `art/plans/README.md` (its rows and tier lists), `doc/interface.md`'s
      traced list, `records/index.ts` and `tracePlan.ts`'s `SOURCES`: each entry goes in in name order, keeping
      both sides.

- **The staff's weather forecast** (the user's call, 13 December 2026: "Put the forecast on backlog. That's a whole
  new mechanic. I don't know if we want that yet."). Not decided that it is wanted. As proposed: each side's staff
  would issue a forecast of the weather ahead, from what its ships, bases and aircraft report, wrong by more the
  further ahead and the fewer the reports, so a commander plans a strike or a passage on the forecast rather than
  on the weather itself, and a typhoon could be met unwarned. Today the player and the staff see the weather as it
  is.
- **The chart south to Antarctica's coast, with no white cap** (the user's call, 13 December 2026, very low
  priority: "I'd like to extend the map extent to the normal area of the South Pole. I don't think there's any
  reason to have the big white thing around it ... Don't go to a defined single point but to whatever the largest
  circle that doesn't have land is, if that sits at a nice even number"; then "add that to the list. Don't do that
  now though. That's very low priority"). The chart ends at 60°S today, with a plain white cap south of it that is
  much bigger than Antarctica. To do, when the user asks: carry the chart south with the real sea and the real
  Antarctic coast to the first round latitude with no open water south of it in the chart's longitudes, which the
  session put at 80°S from memory (the Ross Sea reaches about 78.5°S at the ice shelf's front; check it against the
  coast data), ice shelves counted as land; south of that is the continent itself, drawn as land, so no cap is
  needed. Terrain, coast, land mask and weather rebuilt to there, older saves refused. Two things the user has not
  answered: whether the flat chart goes to 80°S too or stays at 60°S (Mercator stretches badly that far south; the
  session's suggestion is the globe only), and sea ice, which the session suggested leaving out. The north (70°N
  and its cap) was not asked about.
- **Fighter direction** (from "Carrier battles", 22 December 2026): what a director knew of a raid's height, his
  mistakes, and how many raids a plot could handle, by navy and date. It is one yes or no now (`src/sim/air/direction.ts`).
- **The rest of help** (the user's call, 12 December 2026: "add that to whatever our backlog or to-do list is").
  Tooltips, "Hints", the Field Manual's template, the keys card, "Why?" lines and staff notes are in
  (`doc/help.md`, "As built"). To do, in this order:
  1. **The Field Manual's other 14 pages**, once the main features are finished (the user's call, 22
     December 2026) and the user has seen the template (Detection and Air operations): the
     clock and alerts, staff, task forces, fuel, intelligence, surface battle, the conn, damage control,
     submarines, bases and supply, refit, invasions, score and the end, the chart. Each in the template's shape,
     its figures read from the simulation's constants, with "Show me" for its controls (`src/ui/help/manual/`).
  2. **More "Why?" lines on outcomes**, as the user meets ones that puzzle (a gunnery duel lost, a convoy late),
     riding in the message's `detail` so saves keep their shape.
  3. **Guided orders:** short task guides in a side panel after PuzzleRecord's "Guide me" (`Your first sortie`,
     `Fly a search`, `Strike a carrier`, `Fight at the conn`, `Land troops`), with "Take me there" and the
     manual's `data-guide` pulse; opt-in only, from the manual or the New War dialog.

## Defects

Things the game gets wrong, to be put right; not tuning, and not features left for later. A defect is taken off
this list when it is fixed.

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
- **Step 3b:** in, as `doc/data/sources.md` says of each part: destroyers, escorts, submarines, auxiliaries,
  merchant shipping, small craft, aircraft, 230 bases, 218 ground units and the ships that reached the theatre
  later. Added 5 December 2026: four more American radar sets and the search sets of the classes built with
  them, and the Japanese army's aircraft and its two air divisions of December 1941. Still missing:
  - each older ship's own radar refit dates (they are fitted by rule for now), and the Japanese Type 13;
  - many land-based air units after each start date;
  - every aircraft type later than 1942 ("Roadmapped for later");
  - the aircraft's radius, loads and ratings checked against published tables (the speeds and ranges of 30
    types were, on 5 December 2026; `doc/data/sources.md`).
- **Step 4, setup and forces:** done. The game opens on its setup screen; the forces tree lists the side's task
  forces, the bases its ships lie in and the ships still outside the theatre; task forces are formed from ships in
  port, divided, joined and brought back into port; ships burn fuel and fill their tanks in port
  (`doc/simulation/logistics.md`, `doc/interface.md`). Left for later steps:
  - Fuelling at sea and bases' own stocks of fuel came with step 8.
  - Missions, formations and ammunition in the task force panel, and the base panel's facilities, stores and
    repair queue, come with the steps that model them.
  - The forces tree's air groups, submarines and convoys, and its marking of what the staff runs: done 12 December
    2026 ("The forces list sorted by kind" in `doc/interface.md`).
- **Step 5, detection:** done for ships and bases, with generated weather. Each side sees of the other only its
  contacts. Still to come in it, with the steps that bring what they need:
  - Sighting from the air and by submarines, and their contact reports' errors and delays (steps 7 and 8).
  - Radar blinded by land behind the target and its reliability (step 6). Gun flashes, fires, searchlights and star
    shell lighting ships up came on 12 December 2026 ("The night action" in `doc/simulation/engagements.md`).
  - Coastwatchers and signals intelligence; the enemy's known order of battle and sinkings in the intelligence
    panel (steps 8 to 10).
  - A class's own masthead and lookout heights, and each navy's lookouts by date in `crews/`: both are per type
    and per side in `src/sim/detect/sighting.ts` for now.
  - Radar fits are in for the ships whose sets are on record before mid-1942 (`doc/data/sources.md`, "Radar");
    several are from memory and flagged in their files.
- **Step 6, surface battle:** done for the ships there are. Engagements, ships' own movement, formations, gunnery,
  torpedoes, compartments, systems, stability, flooding, fire, repair parties and the captain's decisions, the
  battle view, battle orders, the conn, the ship and damage control panels, and a battle AI
  (`doc/simulation/engagements.md`, `gunnery.md`, `torpedoes.md`, `damage.md`, `doc/ai.md`, `doc/interface.md`).
  Seven benches, with where each departs from its night (`doc/verification.md`). Each of those docs
  lists what of its part is not built; the largest are divisions and the repair bill. Secondary batteries, surprise and
  the admiral's stand-by, tow and scuttle came on 22 December 2026.
  - **The night action lit by the sim (12 December 2026), concept C1.** The user's call: "I think we've already got
    roadmap for C1… we do wanna do that… really important." And: "C1? And C3. Are the most simulation-y things that
    will change the game and make it really schmick." Built: each navy's searchlight and star shell practice by
    date (`src/data/nightFighting/`), searchlights, star shell, fires and gun flashes as light that shows ships up
    to both sides' lookouts and lets a lit target be ranged on better, smoke that hides from the eye, the glow of a
    night action seen from 20 miles, "Lights at night" and "Make smoke" orders, and the battle view drawn as the
    side sees it: pools of light on a dark sea, tracers, smoke, star shell, searchlight beams, and enemy ships held
    by radar alone as blips (`doc/simulation/engagements.md` and `doc/interface.md`, "The night action";
    STATE_FORMAT 16). Next: concept C3, air strikes drawn; then, from what this left, the night melees' hit counts
    brought back towards the record (`doc/verification.md`), aircraft flares, secondary batteries' star shell, and
    the glow of a distant action drawn on the chart at smaller scales.
- **Step 7, air:** done, with crews that gain experience and squadrons that take newer types as they come into
  service, and 79 air units that come into the theatre during the war (6 December 2026; `doc/simulation/air.md`,
  "Newer aircraft" and "Air units that arrive"). Squadrons from both start dates' air groups, searches,
  patrols, strikes and raids, the flight deck cycle, interception, anti-aircraft fire, bombs and air torpedoes
  through the damage model, airfields, an air staff, the "Air operations" and "Flight deck" panels and aircraft on
  the chart (`doc/simulation/air.md`, which lists what is not built; `doc/interface.md`). Four air benches
  (`doc/verification.md`). The air group data is from memory and flagged; the aircraft were sourced on 22 December 2026
  (`doc/data/sources.md`, "Aircraft and air groups").
  - **Strikes drawn (12 December 2026).** The user's call, of the concept "Strikes take off, form up, fly out and
    attack, with flak bursts and fighters, as a scene you can watch or skip": "C3 is a big yes, it's high
    priority." and "C1? And C3. Are the most simulation-y things that will change the game and make it really
    schmick." A strike on ships at sea is met by the patrol on its way in and goes in section by section over
    minutes (`doc/simulation/air.md`, "Strikes as they went in"; `STATE_FORMAT` 16), and the chart draws it taking
    off, forming up, out, the fight, each run through the flak and home, with "Watch" to follow it with the clock
    slowed (`doc/interface.md`, "Strikes drawn"). The rest came with "Into the wind", raids on bases, and carrier battles below.
  - **Raids on bases as they went in (15 December 2026).** A raid on a base's airfield, its canal's locks or the
    ships in its harbour is met by the base's fighters on its way in and goes in section by section over minutes, as
    strikes at sea do, its fighters strafing a field when none came up to meet them (`doc/simulation/air.md`, "Raids
    on bases as they went in"; `STATE_FORMAT` 27), and the chart draws it, its bombs bursting on the field, aircraft
    burning on the ground and its runs on ships at their berths, with "Watch" from its carrier or its alert
    (`doc/interface.md`, "Strikes drawn").
  - **Carrier battles (22 December 2026).** Searches by each navy's practice, strikes that navigate to their target,
    deckloads and waves, strikes held armed and what a carrier has aboard that burns, height, and ships that
    dodge bombs and torpedoes under air attack, the conn with them (`doc/simulation/air.md`, "Carrier battles";
    `STATE_FORMAT` 34). Five benches, Coral Sea now two (`doc/verification.md`, "Carrier battles, step by step").
- **Step 8, submarines, logistics and land:** done, as far as each area's "As built (step 8)" says, with
  rebuilds as an order (7 December 2026; `doc/simulation/logistics.md`)
  (`doc/simulation/logistics.md`, `submarines.md`, `land.md`). Bases hold oil, supplies, merchant ships and
  garrisons; task forces carry cargo and troops, and the staff runs convoys; ships are repaired in port, join and
  leave on their days, and four rebuilds come back as new classes; submarines patrol, dive, attack and are hunted;
  troops land, fight ashore day by day and take bases; flotillas of small craft are a layer of their own on the
  chart.
  - **Minor refits (11 December 2026).** Asked for, of Canberra's and Australia's classes dated to their 1942
    fits: "Could we handle this as a minor refit of some kind? ... Maybe we need a minor one that happens
    automatically or something the next time they go to port." A ship's record lists her refits (the class she
    becomes, its day, its days); she takes one without an order at any of her side's bases with a yard, and the
    player can put it off until she next sails (`doc/simulation/logistics.md`, "Minor refits"). In for Canberra
    (her Sydney refit of February to May 1942) and Australia (October 1942), each with a class and a drawing
    record for her December 1941 fit.
  - **King George V class in two fits (11 December 2026).** Approved by the user: a second class,
    `king-george-v-1944`, for King George V, Howe and Anson, who join the theatre in 1944-45 already in their
    British Pacific Fleet fit (no catapult or aircraft; eight eight-barrelled pom-poms, two quadruple Bofors and
    more Oerlikons; Types 274 and 277 for 273 and 284); Prince of Wales stays on `king-george-v`, her 1941 fit.
    A class, not a minor refit, as none of the three served in the theatre in the old fit. Its drawing record is
    the 1941-43 record with the refit's changes marked as departures, placed from photographs of 1944-45.
  - **Recalls (12 December 2026).** Asked for, of Warspite and the other ships that left the theatre: "could we
    have some kind of system option where we'd be able to skip returns out of the theater ... directly into the
    gameplay as an option". A ship is recalled on her `leaves` day; her side hears 30 days before and can keep her
    for the rest of the war with "Keep her" in her panel or her base's ship list, at no cost
    (`doc/simulation/logistics.md`, "Recalls").
  - **What-ifs (12 December 2026).** Asked for: "what if Ark Royal, for instance, was able to join the war in the
    Pacific? ... That should be a start option on the game ... maybe the Germans could get the Bismarck over if it
    somehow survived, or Tirpitz". Ticked on the setup screen and in "New war"; each what-if's ships arrive on a day
    worked out from the plans of the time (`doc/simulation/what-ifs.md`). First three: Ark Royal survives (Colombo,
    4 July 1942), Bismarck survives (Singapore, 15 March 1942) and Tirpitz comes east (Singapore, 25 February 1942),
    with a German navy on Japan's side.
    Then (12 December 2026, "Yes to all of the what-ifs and we're going to need a pop-up for this now instead of a
    giant box"): Hood survives (Colombo, 15 June 1942, on the Admiralty's plan of April 1942 to send a battle-cruiser east),
    Ranger comes to the Pacific (Pearl Harbor, 9 March 1943) and the Brest squadron comes east (Scharnhorst,
    Gneisenau and Prinz Eugen, Singapore, 17 March 1942); every what-if carrier brings her own squadrons; and the
    what-ifs are chosen in a dialog over the setup.
    Then ("add the real German ships first. Then of the What ifs - Nelson, Rodney. I would like a what-if on Graf
    Zeppelin being finished just from a balance perspective, to give the Japanese an extra carrier"): the German
    ships that did come into the theatre, as history (the raiders Thor and Michel, the minelayer Doggerbank, four
    supply ships, and 25 U-boats with Japan's Ro-500); Nelson and Rodney go east (not recalled from WS 19P for
    Pedestal: Kilindini, July 1942), with `sooner` for a what-if to bring a ship that did come earlier than she
    came; and Graf Zeppelin finished (Singapore, February 1944). Left: the U-boats that only patrolled off South
    Africa, which want a way to enter the chart at sea at its edge, as ships do at Balboa and the Horn.
  Left for later steps:
  - Yard queues, refits by date for the ships whose fits are not yet in the data, coastal guns, air support ashore,
    and the conn of a submarine.
  - **The submarine war (24 December 2026).** Steps 1 to 7 of `doc/submarine-design.md`: `doc/simulation/submarines.md`. `STATE_FORMAT` 66.
  - **The home islands' trade (23 December 2026).** The user's call: "yes to home trade". Home ports use oil and supplies, resource ports
    make them, and the ships left to the country carry them, alone or in convoy as Japan did at the date (`doc/simulation/logistics.md`,
    "The home islands' trade"; `STATE_FORMAT` 46).
- **Step 9, the theatre AI and staff:** done, as far as `doc/ai.md`'s "As built (step 9)" says. Each side's
  staff takes the bases history has it take, in order, with landings, covering forces, carrier raids, reliefs and
  intercepts, minding its fuel; the player can leave "Fleet operations" to it or hand it one task force. Pilots
  and replacements, owed from step 7, came with it (`doc/simulation/air.md`). Left for later:
  - An estimate of the enemy's fleet from contacts and sinkings, and weighing an operation by its risk.
  - **In the chart (5 December 2026).** The study's renderer is the battle chart's (`src/ui/chart/ships/`):
    the three traced classes are drawn from their records, and every other class from a record made from her
    class's data, so the fleet is in one style while the tracing goes on. A class is traced by adding her file
    to `records/` and a line to its `index.ts`; nothing else changes. Still to do there: Enterprise retraced
    from her plan's pixels (hers is the first tracing, by eye), turrets trained on their targets, and funnels
    and bridges in the class data so a likeness is closer to her.
  - **Lexington (6 December 2026).** From the line drawing in FM 30-50 of October 1941, with her 8-inch
    turrets (`art/plans/README.md`). Asked for with her: Yamato and Zuikaku, neither traced, for want of a plan
    good enough. ONI 41-42 has no Yamato sheet, and its Shokaku class sheet is marked "based on incomplete
    information" (no lifts or funnels drawn, 826 feet long where she was 844). The US Naval Technical Mission to Japan's damage report on Yamato (S-06-2, 1946) has her inboard
    profile and hold plans, not her decks. Put to the user: which source to use.
  - **Zuikaku (6 December 2026), from that sheet at the user's call** ("2 for zui": trace the ONI sheet and add
    her lifts and funnels from the written record, marked as not from the plan). The record is the Shokaku
    class as the US Navy drew it in 1942; her three lifts and second funnel are added, their places approximate.
    To be redone when a better plan turns up. Yamato waits for one: the user has nothing better for her yet.
    Redone (11 December 2026) from SnowCloudInSummer's drawing of her as of October 1942 on Wikimedia Commons
    (CC BY-SA 3.0), at the user's suggestion that such drawings are more accurate than the ONI's: her lifts,
    funnels, island, mounts and deck markings are now all the drawing's own (`art/plans/README.md`).
  - **Commons drawings for the fleet (11 December 2026).** Asked for: every Creative Commons or public-domain
    drawing on Wikipedia and Commons the survey found, "as parallel as you can". Drawn new from them: Yamato
    (Alexpl, 1945), Alaska, Illustrious (and Indomitable), Matsu, Nelson, Revenge, Taiho, Tachibana and
    Tennessee as rebuilt. Redrawn from them: Fuso, Hosho, Iowa, Ise as a hybrid carrier, Kongo, Nagato and
    Zuiho. Pennsylvania's was drawn too, from a 1943 drawing, and set aside: the class's data is December 1941
    and takes Arizona, who never had that fit. Kongo, Fuso and Nagato are now their 1944 fits, which Hiei,
    Kirishima and Mutsu, lost before it, never carried. Each source, its author and licence are in its row in
    `art/plans/README.md`; the tiers there say how full each is.
  - **The deep search: Shinano, Nagato and Kido Butai (11 December 2026).** Asked for: "a deeper search" for
    Nagato, Mutsu, the Kido Butai carriers and Shinano, from photos where no plan exists, public domain or CC only.
    Shinano has her own record for the first time, a first tracing of the Imperial Navy's general arrangement
    held by the National Diet Library (Japanese organisation works are out of copyright fifty years on); no
    source found draws her guns, so none are drawn. Nagato and her fit before 1944 are full tracings of the
    Second Demobilization Bureau's sheet of 1947 (also the National Diet Library). No plan exists of Akagi, Kaga,
    Soryu or Hiryu as they fought: Kaga's and Soryu's flight decks are traced from corrected overhead
    photographs (Soryu's a Midway B-17 frame, the frames' disputed identifications settled by measurement, in the
    plans README), and Akagi's and Hiryu's islands and heights are read from square-on broadsides. Akagi's high
    oblique and her clouded Midway frame were tried and given up. The gallery knows two more collections, the
    National Diet Library and the National Archives, and files a plan made from a photograph as one.
  - **The larger ships, carriers and cruisers (11 December 2026).** Asked for: "Keep going from larger vessels
    to smaller. List vessels we still don't have data for please." New records, where the class had been drawn
    as a ship of her type: Iowa, Alaska, Essex, Baltimore (Boston's and Canberra's builder's rigging plan of
    1947), York (Exeter, FM 30-51 of 1941), and London with Norfolk (one record, FM 30-50's sheet of 1943).
    Classes as rebuilt, each its own record: Saratoga (put together from Lexington's record and her 1944
    camouflage drawing, having no plan of her own), West Virginia, Nevada, Mogami as an aircraft cruiser, and
    Maya as an anti-aircraft cruiser (her own record with the 1943-44 rebuild marked as departures). Maya and
    Chokai unmodernised, which had borrowed Takao's modernised record, have their own. Redone higher: Yorktown,
    Ryujo, Hiyo, Ryuho and Unryu among the carriers; Takao, Myoko, Mogami and Tone as full tracings of the
    600 dpi ONI sheets; Portland from Indianapolis's booklet of general plans and New Orleans from Vincennes's,
    each a composite of deck plans set in register by frame numbers. No plan was found for Akagi, Kaga, Soryu,
    Hiryu, Shinano, Northampton or Pensacola; Kent's manual page has side views only; Cleveland is next, from
    Denver's contract plans of 1940 (as designed, before the war's light guns).
  - **Fits, and the battleships brought up (11 December 2026).** Asked for: "add the earlier fits. Focus on the
    major battleships for everything and particularly if we've got lower-grade ones, do higher grades now." A
    class can now have records at other dates (`FITS` in `src/ui/chart/ships/records/index.ts`): the chart draws
    a ship from her class's fit at its time, and the gallery shows each beside its plan. Fits: Kongo, Fuso and
    Nagato before their 1944 refits (their ONI records of 1942, which today's redraws had replaced, so Hiei,
    Kirishima, Mutsu and Yamashiro carry no guns they never had); Yamato as built and in 1944 (Alexpl's Musashi);
    Shokaku as at Pearl Harbor (SnowCloudInSummer's Zuikaku); Pennsylvania as rebuilt from February 1943 (the
    drawing set aside before). Redone as full tracings: Colorado, Ise, King George V, New Mexico (her plan had
    been cut end for end), North Carolina, Renown, South Dakota and Tennessee, from the same manuals' diagrams,
    as no larger public-domain plan of them was found; Pennsylvania from Arizona's booklet of general plans in
    the National Archives, the builder's drawing, short of full only in her bridges and small fittings.
  - **Kongo and Mogami (6 December 2026).** Asked for: "the other Battleships and Carriers in the Kido Butai",
    and "Also Mogami". The Kongo class (Hiei and Kirishima sailed with the carriers) and the Mogami class are
    traced from their ONI 41-42 sheets, first tracings with the bridge tiers simplified and light guns, boats
    and torpedo tubes left out. Akagi, Kaga, Soryu and Hiryu are not traced, for want of a plan: ONI 41-42
    was printed after Midway and has no sheet for them, and FM 30-58 of December 1941 has only solid black
    silhouettes (Kaga's overhead outline with three gun positions a side; Akagi's is Kaga's drawing again,
    island on the starboard side; the Soryu class a side view only). Put to the user.
  - **The rest of Kido Butai (6 December 2026; the user: "Finish Kido Butai").** Traced from their ONI 41-42
    sheets: the Tone class; the Nagara class, whose sheet takes in Abukuma; and the Asashio class, which also
    stands for the Kagero class (the sheet: "believed similar"; the manual has no plan of them). The four
    carriers the earlier note leaves untraced are now put together from the written record
    (`records/carrierFromRecord.ts`): the builder's reading of "finish", having found no other source. They
    are not tracings.
  - **The two navies' battleships and carriers (6 December 2026; the user: "Do all major US and Japanese
    carriers and battleships").** Twenty more classes traced. American, from FM 30-50 of October 1941: the
    Colorado, Nevada, New Mexico, Pennsylvania and Tennessee classes and Wasp; from the Recognition Pictorial
    Manual of 1943: the North Carolina, South Dakota and Iowa classes, the Essex class and the Independence
    class. Japanese, from ONI 41-42: the Fuso class, the Ise class, Hosho and Ryujo; from ONI 222-J of June
    1945: the Ise class with its flight deck, the Hiyo class, the Unryu class, the Zuiho class and Ryuho.
    "Major" was read by the builder as battleships and fleet and light carriers: escort and seaplane carriers
    and the Alaska class are not done. No plan was found for Yamato, Taiho, Shinano or the Chitose class as
    carriers, and nothing was made up for them. Each pre-war American battleship is as she stood in 1941, so
    the rebuilt Nevada, Tennessee, California and West Virginia are their own classes now
    (`doc/simulation/logistics.md`, "Rebuilds as an order") and are drawn as likenesses until traced.
  - **Myoko and Takao (7 December 2026).** Asked for: "Trace some cruises please", read by the builder as
    cruisers; which ones was the builder's choice. The Myoko class (ONI 41-42's "Nachi class") and the Takao
    class (its "Atago class") are traced from their sheets of October 1942, first tracings with the bridge
    tiers simplified and torpedo tubes, light guns and boats left out. Maya and Chokai are drawn from Takao's
    record. The Aoba and Furutaka classes followed the same day ("Do Aobo and
    Furataka"), from their sheets of December 1942 and April 1943. Still likenesses among the cruisers then: every
    Japanese light cruiser but the Nagara class, and every Allied cruiser (many traced since, below).
  - **The Kent class (7 December 2026).** Asked for: "I'd like the county class ... HMAS Canberra, etc.,
    Australia". Traced from the 1943 FM 30-50's condensed ONI 201 sheet on the Internet Archive, a small line
    plan of the ships as reconstructed with a hangar. Canberra (never reconstructed) and Australia (no
    hangar) are drawn from it all the same: the builder's call, to be redone if a plan of either turns up.
    The London and Norfolk classes of the County class (Devonshire, Shropshire, Sussex, Dorsetshire) have a
    sheet of their own in the same manual (leaf 184), not traced.
  - **Guadalcanal, Prince of Wales and Repulse (7 December 2026).** Asked for: "do every ship that fought at
    Guadalcanal next. And Prince of Wales and Repulse". Which classes that means is the builder's reading: the
    cruisers, destroyers and seaplane carriers of the campaign of August 1942 to February 1943 that the data
    holds and that weren't traced already.
    - Japanese, from their ONI 41-42 sheets: the Sendai class (with Jintsu), the Tenryu class, Yubari, the
      Fubuki, Akatsuki, Hatsuharu, Shiratsuyu, Mutsuki and Akizuki (the manual's "DD UN-1") class destroyers, and
      the Chitose and Mizuho class seaplane carriers.
    - American, from the line plans in FM 30-50 of 1941: the New Orleans, Northampton, Pensacola, Portland and
      Brooklyn class cruisers and the Farragut, Mahan, Gridley, Porter and Benson class destroyers. Their side
      views are silhouettes with no scale, so their heights are judged. From the small line plans in the 1943
      FM 30-50: the Atlanta and Cleveland classes and the Fletcher class.
    - British, from the 1943 FM 30-50's condensed ONI 201: the King George V class (Prince of Wales), Renown,
      and the Leander class (Achilles, hit off Guadalcanal in January 1943).
    - Classes given a near sister's record, each the builder's call and each to be redone if its own plan turns
      up: Repulse takes Renown's (the manual's "Repulse class (1 unit: Renown)" shows Renown as rebuilt;
      Repulse never was, and differed above the deck); Nisshin takes Mizuho's (the manual's classing; she
      differed); Yugumo takes the Asashio record Kagero uses; Tuscaloosa takes New Orleans's; St. Louis takes
      Brooklyn's (the manual gives one plan for both); Bagley, Benham and Sims take Gridley's; Gleaves takes
      Benson's.
    - Not done: the Perth class (Hobart), which has no sheet in either manual, and the old Wickes and Clemson
      class conversions (fast transports and minesweepers).
  - **Refits are not drawn yet.** A traced record is one state of a class (`asOf`), keyed by class alone, so
    Mogami is a ten-gun cruiser all war. Raised by the user; how to handle it is with them.
- **Step 10:** the war beside history, the ending and "War" are in (`doc/simulation/war.md`, "As built"). The score is out of the
  game, a tool for the scripts only (the user, 23 December 2026).
  Tuning from headless wars goes on (`doc/verification.md`, "Wanted from here").
- **Step 11:** under way, part by part as the user names them (the list is under step 11 above).
- **Step 12:** in the chart for 271 of the 340 classes, 2,095 ships, and all but one of the merchant types (22 December 2026), with dated fits where a refit changed a ship's
  look; the list is in `doc/interface.md`, "Her picture", and each source in `art/plans/README.md`. Every other
  class is drawn through the same renderer as a likeness of her type. Taken up again on
  21 December 2026; where it stands and what comes next is "Ship drawings, the next round" under "Roadmapped for
  later".
- **Bases:** in (22 December 2026; `doc/bases-design.md`): each base's guns as they were, against aircraft and ships;
  fields built by the men there, with room for so many aircraft; bombardment and raids on a field, guns, stores or
  troops; reefs and tracked landing craft; ground that sets the pace of a fight, with bases that fall before their last
  man; unloading at each port's own rate; and fields that fly on their stores
  (`doc/simulation/land.md`, `logistics.md`, `gunnery.md`). What still departs from the record is in
  `doc/verification.md`, "Bases".
- **Armies by road, and surrender:** stage 1 in (23 December 2026; `doc/overland-design.md`; `doc/simulation/land.md`, "By road"): 31 roads,
  armies that march, fall back, are followed and cross water, garrisons that give up when they are cut off, and the staff's part in it. Not
  built, each waiting for the user's yes: stage 2 (tracks, rain and New Guinea), stage 3 (ships and aircraft against the road, and garrisons
  taken off) and stage 4 (the roads of 1944 and 1945).
  The staffs' faults it showed are mended (23 December 2026; `doc/verification.md`, "By road: the staff's faults mended").
  A garrison is cut off only where ships can't get through or its supplies are running out (the user's call, 23 December 2026; `doc/overland-design.md`, 4.7).
- **Damage:** rebuilt from the record of 98 ships that were hit (22 December 2026; `doc/simulation/damage.md`,
  `doc/damage-design.md`): water, fire, petrol, the girder, salvage parties, navies' damage control as data
  (`crews/`), and a repair bill in the months the yards took. Japan's entries are approved, and a ledger of
  both navies tries the model (23 December 2026). Sinking a hulk may fail, and she may be left (23 December 2026).
  Torpedoes strike the ends of a ship too, and one right aft may throw a shaft (24 December 2026; `doc/torpedo-damage-design.md`, stage A). True freeboard and flooding
  that goes on, stage B, are not built.
- **Fuel at sea:** in (13 December 2026; `doc/simulation/logistics.md`, "Fuelling at sea"): the Kido Butai's two
  supply groups at sea on 8 December 1941 with the striking force's fuel worked out, rendezvous for oil, big
  ships fuelling small, heavy weather stopping it, tows and the question of a ship running dry, the "Task force
  short of fuel" alert and order warnings, the "Fuel range" ring, and convoys and rescues minding fuel. The June
  1942 supply groups and the misplaced US oilers of December are listed, not placed (`doc/data/sources.md`).
- **Alerts:** done for the kinds of event there are so far, each set once for the player's forces and once for the
  staff's (`doc/interface.md`, "Alerts as built").
- **Help:** tooltips for every control, game words that define themselves, the "Hints" switch, the Field Manual's
  template with two pages written, the keys card, "Why?" lines on dimmed controls and on missed strikes and failed
  landings, and staff officer's notes (`doc/help.md`, "As built"). What is left is listed there.
- **Front page:** in (12 December 2026; `doc/interface.md`, "The front page"): the setup screen over six period
  photographs turning in the war's order, a menu with "Continue", and the archive's caption.
- **Admirals:** the first slice in (12 December 2026; `doc/admirals.md`): 23 admirals as data with sources; who
  commands each task force by where his flag flies; the commands to give an admiral a command, relieve, rest and
  promote him and set his directive and standing orders; his traits and directive steering the battle AI, the
  carrier staff and the theatre staff through their existing numbers; strain and a service record; the staff giving
  its forces flag officers and resting its own; the Admirals panel and the commander's line on a task force's card.
  Next is under "Roadmapped for later".
- **The theatre staff:** in (22 December 2026; `doc/theatre-staff-design.md`, "As built" under each part; `doc/ai.md`):
  each side's own picture of the enemy, right or wrong; operations weighed; bases fought for, with ships near them, met by
  night, and cover that pulls out; attack or hold ashore; runs by night, bombardments of an airfield, formations and
  squadrons moved forward; shipping routed by danger; the staff's plans, which the player can read and overrule; and the
  landings of 8 December 1941 under way; carriers massed by their navy's practice at the date, and destroyers sent to heavy
  ships that lie without a screen (23 December 2026). What the wars then do, and where they depart, is in `doc/verification.md`.
- **Harbour scouting:** in (23 December 2026; stage 1 of `doc/intelligence-play-design.md`, "As built"; `doc/ai.md`, "Looking into
  harbours"): aircraft sent to look into an enemy harbour, by the player and both staffs; plans that say what they rest on; fleets
  moved from a harbour the enemy has looked at; and ships nobody has seen spread over his ports and believed less as weeks pass.
  Stages 2 to 5 (warnings, radio, watchers, the code book) are not approved and not built.
- **Ship gallery:** in, from the setup screen (`doc/interface.md`, "Ship gallery"): every class and kind of small
  craft with its figures, ships and fates, and each class's plan beside the game's overhead of her. Step 12's
  gallery for checking tracings is in part its "Wipe"; a page of every class at one scale is still to come.
