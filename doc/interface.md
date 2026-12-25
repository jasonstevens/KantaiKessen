# Interface

- **Setup:** choose a side and a start date, or load a saved game. Until step 4's setup screen, "New war" in the
  top bar asks for both ("Start date", "Side") and replaces the war in progress.
- **Bases:** every base has a marker on the chart for its holder (as approved from the mockups, option "l"),
  drawn by `baseMarker` in `src/ui/chart/baseMarker.ts`:
  - A fleet base flies its navy's flag (`NAVY_FLAGS`): the Rising Sun ensign at Japan's, the White Ensign at the
    British and Australian ones (Singapore, Trincomalee, Sydney), the Dutch flag at Surabaya, the Stars and Stripes
    at the American ones. The navy is the latest of the base's recorded owners on the side holding it; a base taken
    against the record, with no owner of that side, flies its side's flag (`SIDE_FLAGS`).
  - Any other base has its side's badge, a square with rounded corners: a white sakura of five notched petals on
    red for Japan, a white five-pointed star on dark blue for the Allies.
  - At the opening zoom a fleet base's flag is 21 pixels across (14 high), a harbour's badge 12 pixels and an
    anchorage's 10, drawn at 0.75 opacity. They grow as the chart closes in, easing towards twice that (1.6 times
    at 1.8 times the opening zoom; `markerGrowth`), and never shrink below it, on the globe as in Mercator. Fleet
    bases' flags are drawn over the badges round them.
  - Where the player has ships in port the marker has a bright white outline; the selected base has a yellow ring
    round it, outside that. A click anywhere on a marker (or within 2 pixels of it) picks its base.
  - The marker stands on the base's position, the water its ships arrive at, unless the record gives it a `marker`
    ashore (13 December 2026), within 3 nautical miles: the flag, its name, a click on it and choosing the base in a
    list all go there, and routes, distances and the land mask keep the position. Puget Sound's is at the navy yard
    at Bremerton (the user's call, 13 December 2026: "can we move the location of the base just slightly onto
    land?"); no other base has one yet.
  - The flags and badges are drawn once, as shapes, in `src/ui/symbols/flagArt.ts`: the interface's flags
    (`Flag.tsx`) and the chart's canvas both draw from them.
- Bases are named by their level (the user, 5 December 2026: "we probably need to have major/minor levels for labels -
  particularly of fixed locations / etc - so our map isn't flooded when heavily zoomed out"): a fleet base at
  any zoom, in heavier type; a harbour from 24 pixels to a degree; an anchorage or airfield alone from 60 (the
  zooms are the builder's, `BASE_NAMES_SCALE` in `src/ui/chart/draw.ts`). One that holds the player's ships, or
  is selected, is named at any zoom, beside its marker and clear of it. The name always keeps clear of the selection's ring, so it stays put when the base is selected or ships come and go (`baseNameOffset` in `src/ui/chart/baseMarker.ts`). Where names would overlap the greater place is written, and the grid's own
  labels give way to any name. Clicking one opens its panel: who holds it, its
  position, and the player's ships there by type, with those laid up and the day each is fit for sea, and for a
  ship with a rebuild open what she could become, where and how long, or "Rebuild as ..." where she lies at one
  of its yards (then "Rebuild" or "Not now", since it can't be cancelled). An enemy
  base shows only who holds it.
- **Save and load:** "Save game" in the top bar at any time, paused or running, under a name the player gives it;
  "Load game" there and on the setup screen lists the saves (name, side, start date, the war's date, when saved),
  newest first, each with "Load", "Save to file" and "Delete". Loading puts the war back exactly as it was: every
  unit, order, contact and message, the clock and the random seed. Saving over an existing name asks first.
  "Autosave" and "Saves as files" below say the rest.
- **Top bar:** date and time, pause and compression, alerts.
- **Alerts** (as they are since 24 December 2026: "The clock and alerts" below). Every event the player might want to
  know of has a kind, and "Alert settings" (from the top bar) lists the kinds, each with what it does:
  - "Pause": stops the clock and shows the alert.
  - "Slow to 1×": runs the clock at real time and shows the alert.
  - "Show only": shows the alert for twenty seconds; the clock runs on.
  - "Log only": no alert; the event is just a line in the message log.
  Each kind is set twice: once for forces the player commands and once for forces left to the staff. An alert
  itself carries the four choices under "For these:", the one in force lit, and picking another changes that
  kind's setting on the spot (the user's call, 6 December 2026: "use S3", of four ways studied). One that has stopped or slowed
  the clock also carries "Resume at 1 hr a second", with the speed the player chose (named "Dismiss and resume": the user's
  call, 5 December 2026, for a sighting), which dismisses it and sets the clock running again. The settings are kept in
  the browser and apply to every war, not stored in a save. The kinds:
  - Air raid: incoming raid detected; own strike sights its target; strike returned.
  - Base: under attack; airfield out of action; stores low; captured or lost.
  - Contact: enemy surface force sighted; enemy carrier sighted; aircraft sighted; submarine detected; contact lost.
  - Damage: ship hit; ship crippled; ship disabled; captain's decision needed; ship sunk; enemy ship sunk.
  - Engagement: battle begins (gunfire or torpedoes); battle ends.
  - Intelligence: coastwatcher report; signals intelligence.
  - Invasion: landing begun; landing opposed; fight ashore decided.
  - Movement: task force arrived; task force short of fuel; ship running dry; rendezvous for oil; convoy arrived; submarine on station.
  - Ships: reinforcement arrived; ship recalled; ship withdrawn; repair or refit finished; ship patched for passage.
  As first installed: for the player's own forces, sighting an enemy force, a detected raid, a battle beginning and
  a ship disabled pause; damage and sinkings slow to 1×; the rest show only. For staff forces, sinkings and bases lost show only
  and everything else is log only.
- **Forces tree (left):** fleets, task forces and ships; bases; air groups; submarines; convoys; each marked as the
  player's or the staff's.
  "Search ships, bases" at its head (it finds any base by name since 24 December 2026) narrows every list as it is
  typed in: to the task forces and bases whose name has the words, and to those holding a ship whose
  name, class or type has them, which are then named under it. Escape clears it.
- **Chart (centre).** Layers, each switched in "Layers" ("Show on the chart"): bases, your forces and routes, small
  craft, contacts (a lost one with how far she could have got), flights and raids, search sectors, range rings
  (strike radius, radar, a base's fighters, the enemy's airfields, and main guns in the battle view), the weather's
  labels, the wind, the grid, and the tropics and equator; weather has a "Weather" button of its own beside them.
  Coastlines and day and night are always drawn. "Ruler" beside them measures a great circle. The equator and the
  tropics of Cancer and Capricorn are drawn across the chart as dashed lines, each named. By day the chart is bright: a mid-blue sea and sand-coloured
  land (the user's call: the first, dark chart was "very dark / dim").
- **Projections** (the user's call, 3 December 2026): the chart has two, chosen with "Globe" and "Mercator", a joined pair of
  icon buttons at its top left, and morphs from one to the other in under a second. The choice is remembered in the browser.
  The globe is the default (the user, 13 December 2026: "let's do the globe by default. Frankly I'm not sure if we're
  even going to keep the Mercator view but start with globe"): a first visit, and anyone who hasn't chosen the flat
  chart since, opens on it; whoever last chose "Mercator" keeps the flat chart. See "The globe by default".
  - Mercator shows the whole theatre flat with north up and compass courses straight, but swells with latitude
    (twice as long at 60° as at the equator).
  - The globe (orthographic, centred on the middle of the view and turning as it is dragged) shows sizes as they
    are wherever it is looked at, and great circles near its centre as nearly straight, but only the half of the
    Earth that faces the viewer.
  - Zoomed out as far as it goes, the globe just fills the canvas's shorter side, touching its top and bottom on a
    wide window (the user, 12 December 2026, of the old limit, a globe 84% of that side: "Can we reduce the distance
    that we can zoom away from the globe please? It's probably a little bit far"; `SMALLEST_GLOBE`). The flat chart
    can zoom out further than that, so through a morph from it the zoom eases to the globe's furthest rather than
    jumping as the morph ends.
  - A camera's scale is pixels to a degree of arc at the centre of the view, true in both, so the centre of the
    view is the same size before and after a morph. Close in, the two look the same.
  - Everything drawn or picked goes through `src/ui/chart/projection.ts` (`project`, `unproject`), never Mercator
    arithmetic of its own. On the flat chart land is projected with `d3-geo` and kept between frames, since its
    outline never changes there. On the globe and through the morph the graphics card draws it (see "The chart's
    land and sea"), so nothing about the land is worked out on the processor as the globe turns.
  - Mid-morph the chart can't be dragged, zoomed or clicked, and the grid goes unnamed.
  - The globe's centre goes no further east than 79°W (`GLOBE_CENTRE_EAST`), the user's limit, 13 December 2026:
    "with the globe: whilst we're rendering further around, I would like to limit how far we can scroll to a bit
    tighter. In theory we need to allow for the Japanese to be able to go and bomb the shit out of [Balboa]. I think
    let's introduce a limit: you can't pan past 79 West." Balboa (79°34′W) can still be centred; what lies east of
    the limit, Cape Horn's approach and the chart's edge at 66°W, is still drawn, only never centred, whether the
    globe is dragged, zoomed or asked to centre on a place there. Through the morph from a flat chart centred further
    east the centre eases to the limit rather than jumping at the end. The west limit is still the chart's own edge
    (`GLOBE_CENTRE_WEST`, the user is deciding it). The flat chart, the chart's extent and routing are unchanged.
  - On a trackpad a two-finger swipe moves the chart and a pinch zooms it; a mouse wheel zooms (the user's call,
    13 December 2026: "switch to pinch-to-zoom and swipe-to-pan", "you'll need to make that guess"). Browsers don't
    say whether a trackpad or a wheel sent a wheel event, so it is guessed from the event (`src/ui/chart/wheel.ts`):
    a pinch comes with Control held (Safari's as its own gesture events); a trackpad's old `wheelDeltaY` is three
    times its `deltaY`, reversed, where a wheel's notch is 120; without that, small whole pixels are a trackpad. A
    gesture keeps the kind it began as while its events come within 150 ms, so a swipe's momentum stays a swipe.
    A three-finger gesture never reaches the page: macOS keeps it, or with "three-finger drag" makes it a drag.
- **Ship type symbols** (the user's call, 4 December 2026: "symbology for ship type", "I'd like to use real ship
  silhouettes"): each type's symbol is the side profile of a real ship of that type, bow to the right, all to one
  scale. They are traced from the US Navy's public-domain wartime recognition drawings (`art/silhouettes/`, with
  each source) by `npm run build:silhouettes`, not drawn by hand and not copied from another game's art. Kongo is
  the battleship (the user's call). They head each type in a ship list, and in the forces tree show what each task
  force and base holds, with a count. A type added to the data gets its silhouette with it.
- **As built (step 7), air:**
  - "Air operations" opens in a task force's or a base's panel when it has aircraft: each home's squadrons with
    what is ready, aloft and their strength; "Staff runs air operations"; "Fighters aloft" (the standing patrol);
    "Flights", each with "Cancel" or "Recall"; "Order search" ("Squadron", "Aircraft", "Range (nautical miles)",
    "From bearing (degrees)", "To bearing (degrees)"); and "Order strike" ("Target", a contact or an enemy base's
    airfield or harbour, how many to send from each squadron, and "Fill with all ready"). The target is chosen on a
    plot since 12 December 2026: "Choosing a strike's target" below.
  - "Flight deck" opens in a carrier's ship panel: the deck and hangar drawn from above with each aircraft
    coloured by role, and a count by state from "In the hangar" to "Recovered". It is read-only.
  - The chart draws the side's own flights and the raids it has detected.
  - Alert kinds added: air raid detected, attacked from the air, enemy aircraft sighted, strike returned, base bombed,
    flight lost, strike attacked and strike found nothing.
- **As built (step 4):**
  - The game opens on the setup screen: "New war" with "Start date" and "Side", and "Saved games" with each
    save's "Load" and "Delete" (since 12 December 2026 laid out as the front page: "The front page" below).
    "New war" in the top bar replaces the war in progress.
  - The forces tree, down the left: "Task forces" (each with its number of ships, or "Out of fuel"; since 12
    December 2026 in groups by kind, "The forces list sorted by kind"), "Ships in
    port" (each base with ships, and how many are laid up) and "Outside the theatre" (ships due, with the base and
    day). Choosing a task force or base selects it and centres the chart on it, coming in closer if the whole
    theatre was showing.
  - The base panel ticks ships and forms them into a named task force ("Select all", "Select none", "Name", "Form
    task force"). Laid-up ships can't be ticked.
  - The task force panel shows "Top speed", "Fuel" (the lowest ship's) and "Range" at the present speed, warns when
    the force can't get where it is going (see "Fuel at sea" below), and has "Enter port at …" beside one of the side's bases, "Join …" beside
    another of its task forces, and ticks with "Detach" to divide it. Each ship shows her fuel as a percentage.
  - A right-click on a base sends the selected task force to the base itself, or off an enemy's ("Giving a force its
    destination").
- **Scale** (the user's call, 4 December 2026): a bar at the chart's bottom right (bottom left until 11 December 2026, when the alerts took that corner), the longest round length of arc
  that fits 160 pixels, named in degrees, minutes or seconds with its distance in nautical miles and in kilometres or metres ("5° ·
  300 nmi · 556 km"). Where the bar is a few kilometres long, as at full zoom, one kilometre is marked along it. It is true at the centre of the view, in both projections; in Mercator far from the centre's latitude
  the chart is drawn larger or smaller than the bar says.
- **Small craft layer:** each of the player's flotillas as a marker with its type and count, in port or at sea,
  and sighted enemy ones as contacts ("about 12 barges"). At battle zoom a flotilla is drawn as that many small
  outlines in formation, thinning as it takes losses. Selecting one opens its panel (class, count, mission, fuel).
- **Battle zoom:** ships drawn to scale from above as outlines generated from each class's own layout (length,
  beam, turrets, funnels, flight deck), with wakes, gun flashes, shell splashes, own torpedo tracks and sighted
  enemy ones, smoke, star shell and searchlight light, fires. A dark palette at night.
  - **Closest zoom** (the user's call, 4 December 2026, on my recommendation): raised with this drawing from 4,000
    pixels to a degree (about 28 metres to a pixel, `MAX_SCALE` in `src/ui/chart/projection.ts`) to about 40,000
    (about 3 metres to a pixel), so a 200-metre ship is 60 to 100 pixels long, not 7, and a night action fought at
    2 to 5 km fills the screen. Not before: until ships are drawn to scale there is nothing more to see closer in.
  - What it needs with it: the 1:10m coast and the half-mile land mask are both too coarse below about 28 metres
    to a pixel, so a ship would sit beside a blocky coast that doesn't match where it can go. How confined waters
    are drawn and grounded at that zoom is to be settled in step 6. The scale bar already steps down to seconds
    of arc and metres.
- **A task force's card and sheets** (the user's call, 5 December 2026, in place of one long scrolling panel).
  Selecting a task force shows a card at the chart's top right (`src/ui/panels/TaskForcePanel.tsx`):
  - Its name, with where it is bound and when it arrives under it; "Speed", "Fuel" (the lowest ship's) and
    "Aircraft" (those ready) as tiles; "Enter port at" and "Join" where they apply; its battle orders while it is in action.
  - A button for each function, always the same six in the same places, one the force hasn't being greyed
    out; an icon on each with its name on hover: "Orders", "Air operations",
    "Flight deck", "Ships", "Supply" and "Conditions". A function opens as a sheet across the foot of the chart,
    one at a time; the same button or "Close" shuts it. The open sheet is remembered from one task force to the
    next (the user's call), and is shut for a force that hasn't that function.
  - Its ships, always on the card (the user's call): each with her type, fuel and a mark of her state, her name
    opening her own panel. A type with more than six ships folds into one line ("9 destroyers").
  - The sheets: "Orders" has "Mission", "Speed (knots)", the route and "Clear route", a bombardment and a
    submarine's patrol (a landing is on the card itself: "Landings"); "Air operations" a column for each carrier; "Flight deck" each carrier under her name, her deck drawn at the left, "In the hangar" in a column of its own with a line for each type, and the rest of the cycle in a third, the sheet one height whichever carrier it is; each aircraft is drawn in the shape of its role as well as its colour (`src/ui/symbols/RoleSymbol.tsx`); "Ships"
    the full list, with ticking ships to detach; "Supply" cargo, troops, small craft in company, "Top speed",
    "Fuel" and "Range"; "Conditions" position, local time, light, weather ("Typhoon, 110 knots" inside a tropical storm), visibility and wind.
  - The icons are solid silhouettes (`src/ui/symbols/FunctionIcon.tsx`), of the period (the user's call):
    dividers, a Dauntless from above, Enterprise with aircraft on deck, Nagato, two shells and a drum, sun and
    cloud over waves. Their sources are in `art/silhouettes/README.md`.
  - The card and the ship, base and contact panels share one frame: "The panel frame" below.
- **The staff mark** (the user's call, 11 December 2026: "a consistent icon used to represent that the staff are
  running things", "in the corner of any panel where the staff are"; "If we're in control of the Japanese, we have
  the Japanese one"): an officer's rank as the player's own navy wore it, a commander's in both, on a square of
  dark cloth edged in brass, named "Run by the staff" on hover (`src/ui/symbols/StaffMark.tsx`).
  - Allies: the US Navy line officer's cuff, three gold rings under a star (the user: "Sleeve rings and star is
    perfect"). British, Australian and Dutch forces wear it too; a mark of their own is not drawn.
  - Japan: the collar tab of the blue uniform, two gold stripes with two silver cherry blossoms on them, worn all
    through the war. Read from the rank charts on Wikipedia's "Ranks of the Imperial Japanese Navy", which credits
    Rosignoli (1983) and Mollo (2001); not checked against those books. The cuff was not used for Japan: its rings
    were black on the blue uniform until 1944, with a loop and no star.
  - As built it sits at the right of a task force's name in its panel while the staff runs it, and of a carrier's
    or base's name in "Air operations" while "Staff runs air operations" is ticked. From 11 December 2026 also:
    after a staff-run task force's name in the forces list and on the chart (`src/ui/chart/staffMark.ts`, the same
    drawing on the canvas), at the right of a message about the staff's forces in the log, and in the head of an
    alert about them.
- **Theme: deck grey** (the user's call, 5 December 2026): the interface is the charcoal of painted steel, not
  dark blue, with brass for what is pressed or chosen. Every bar and panel carries a fine grain, buttons and
  panels are raised by a light and a dark edge, and the panels over the chart (a card, a sheet) have a rivet at
  each corner. The chart keeps its own colours. All of it is set in `:root` at the top of `src/ui/app.css`
  (`--grain`, `--raise`, `--rivets` and the colours); nothing else names a colour of the theme.
- **The bar's buttons** (the user's call, 5 December 2026): icons alone at the bar's right, each named on hover:
  "Intelligence" (binoculars, with the count of contacts held as a brass badge), "War" (scales) and "Alert
  settings" (a ship's bell); then, past a rule, "New war" (a pennant and a plus), "Save game" and "Load game"
  (the log).
- **The clock's control** (the user's call, 5 December 2026): a strip in the top bar like an engine-order
  telegraph, "Stop" and then the seven speeds, each named by what a second covers ("1 min a second", for 60×;
  the multiple is in its tooltip). The one in force is lit in brass, and "Stop" in red while the clock is
  stopped. Choosing a speed sets the clock going at it; the speed chosen stays outlined while the clock is stopped or an
  alert has slowed it. Space stops and resumes at that speed; plus and minus change it, and plus while it is slowed goes
  back to it.
  - Task force: ships, mission, route, speed, formation, fuel and ammunition, orders.
  - Ship: state, speed and heading; the conn (course, engine telegraph, target, hold or open fire, torpedoes,
    smoke, searchlights); systems.
  - Damage control: the ship in plan and profile with each compartment's water, fire and smoke; list, trim and
    reserve buoyancy; a diagram of steam, power and fire main showing what is cut and what each loss has taken
    with it; each repair party's place, strength and task; the officer's assessment and recommendations; decisions
    waiting for the captain; a log of the damage as it happened.
  - Flight deck: the deck and hangar with every aircraft's state, the launch and recovery queue, what's airborne.
  - Air operations: plan searches, patrols and strikes for a carrier force or an airfield, and transfer aircraft to
    another base or ship (`doc/simulation/air.md`).
  - Base: facilities, stores, air groups, ships in port, the repair queue, garrison.
  - Intelligence: contacts, the enemy's known order of battle, sinkings claimed and confirmed.
  - War: bases, ships lost and prisoners, beside history.
- **Messages (bottom)** (`src/ui/shell/MessageLog.tsx`; the user's call, 5 December 2026): a strip across the
  foot of the window, under the forces tree and the chart, with the latest message and how many are unread ("Damage", "Air", "Contacts" and "Other"). "All
  messages", or a count, lifts the whole log over the chart, by day, with a button for each group and how many it
  holds; opening or shutting it marks everything read. Each message is marked by its weight (urgent red, notable
  amber, routine grey; `WEIGHT_OF` in `src/ui/intel/describe.ts`), and one about a force the staff runs is dimmed.
  A message jumps the chart to its place.
- **Orders:** click the chart to set waypoints, drag to change a route, a menu of orders on any selection. Space
  pauses; plus and minus change compression.

## Step 5 as built

- **Contacts on the chart:** a diamond in the enemy's colour, named "Contact N". Solid with a line on its course
  while in sight; hollow and dashed once lost, with how long ago it was seen. A click selects it.
- **Contact panel:** "Strength", "Known" ("Sighted only", "Types made out", "Identified"), "Found by", "Last
  seen", "Reported at", "Local time", "Course", "Speed", "First seen", and its ships once identified.
- **"Intelligence"** in the top bar, with the number of contacts in sight: every contact, the latest seen first;
  choosing one goes to it.
  - "The enemy's fleet, as believed": a line a type with the ships listed, claimed sunk and believed afloat.
  - "Where they are" (23 December 2026): first the ships that were seen, counted or given away by signals, the latest first, with what
    is there, on what ground and how long ago ("Counted from the air 2 d ago"). Then the rest under one line said once: "Not seen: 7 fleet
    carriers, 11 battleships. The staff guesses these are in port somewhere, most likely at:", or that every harbour has been looked into and they were
    not found; and a short line a port, the most ships first ("Truk, about 4 ships"), with the types and the ground in its tip. Each
    place has "Look", which opens the base's panel, always in its room and dimmed with its reason where none can go.
  - "Ships claimed sunk", the latest first: the day, who claims her, what she was taken for, and "seen to sink" or
    "claimed". "Strike out" has the staff stop believing one; "Restore" has it believed whatever the count says.
- **A base's port** (23 December 2026) is a tile on its panel: what it is, and for one of ours that is to grow, what it is to become and when. "Stocks"
  has the same, with how it unloads and repairs. A message under "Bases and landings" comes on the day.
- **An enemy base's panel** gives what the staff believes: "Garrison believed 10,000 men (from the fighting, 3 d ago)."
  and whether its airfield is believed in use. A base of the player's with the enemy ashore gives his men the same way.
- **Looks** (23 December 2026; `src/ui/panels/LookOrder.tsx`, `lookers.ts`). An enemy base's panel has "From the air": what the last two looks
  found, or "Never looked at.", what the staff has there, and the order: the squadron (the nearest that can go is chosen), one to
  three aircraft, when it would be there, and "Order a look". Where none can go it stays in its place, dimmed, and says why
  ("Out of reach: No. 11 Squadron RAAF at Townsville can go 900 miles and it is 1,626."). A plan has "Find out" beside "Hold" and
  "Go", which opens the panel of the base it rests on, dimmed with the reason where there is nothing to find or nobody to send.
  - On the chart, with "Contacts": a ring round each enemy base where heavy ships are placed, solid for seen, dashed for
    signals and dotted for the list, with its age in days once over a day old; far out only those with a carrier or a battleship.
    A ring opens from a base once as the crew's count comes in. An eye stands beside a base of the player's the enemy has looked at, for 14 days.
  - "Looks into harbours" is one more line of "Left to the staff".
  - Three kinds of message: "Look into a harbour", "Enemy look at a base", and "Fleet advised to leave", which stops the clock and has "Go" and "Hold".
- **"Messages"** under the chart: sightings, contacts lost, arrivals, ships fit to sail, task forces out of fuel.
  "Show" narrows it to "Contacts", "Movement" or "Ships"; "Hide" folds it away; a message goes to its place and
  selects what it speaks of.
- **Task force panel:** "Light" (day, twilight or night, and the moon), "Weather", "Visibility" and "Wind".
- Not yet: the weather and day and night layers on the chart, a contact's uncertainty circle.

## Ships from overhead (5 December 2026)

From 1,500 pixels to a degree every ship of the side's is drawn from above, to scale, not only those in action
(`src/ui/chart/battle.ts`):

- **At sea** a task force is its ships on their stations in its formation, on its heading (in confined water as the
  formation is fitted to it, narrowed or in a column bending with the channel, each ship on her own course there:
  `doc/simulation/engagements.md`, "Formations"), each with her wake
  while it is under way. A selected task force's ships are in the selection colour; a click on one opens her
  panel.
- **In port** a base's ships lie in the harbour the chart draws (`src/ui/chart/berths.ts`; the user's call,
  13 December 2026: "where you've placed all the ships seems kind of random ... It's impractical for any of the ships
  to even leave the harbor with how tightly they're placed ... Battleship Row should look like Battleship Row").
  - **Berths** are data where the record has them: a base's named berths (`berths` in `src/data/bases/`), each with
    its place, heading, kind and the longest ship it takes, several abreast where ships lay so; its fairways; and
    the wrecks lying there, each from the day she went down to the day she was raised (`doc/data/README.md`,
    "Berths"). A scenario may put a ship at a berth by name, and her place in it counted from inboard. Pearl
    Harbor and Puget Sound have berths.
  - **Laid out** on a grid of 12 m out to 6 km from the base, from the chart's own land (OpenStreetMap's coast where
    the chart draws it, GSHHG's elsewhere), worked out again when the ships or the coast loaded there change:
    first the wrecks, then each ship the scenario berths at hers, then the rest, those laid up and the biggest
    first, each at the free berth that suits her kind and fits her best (a submarine at a submarine pier, a seaplane
    tender at a seaplane berth, only a ship laid up in a dock, nobody at a place where a ship went aground). Ships
    alongside lie with their side on the berth, the others abreast outboard of her, 2 m apart.
  - **Moorings:** a ship with no berth left, or whose berth the chart's coast has as land, takes a mooring in the
    open water, the nearest the base by water first, bows the base's prevailing way (north-east in the northern
    trades, from `prevailingHeading`, or the record's `mooringHeading`) or as near it as the water allows, with 50 m
    on each side, never on a fairway: the record's, its entrance channel, and the way by water from the base to the
    sea, each kept clear 110 m either side. At Pearl Harbor the fairways keep the whole main channel clear, from
    Hospital Point past the Navy Yard and Battleship Row into East Loch, up the west side of Ford Island and into
    Southeast Loch, so moorings go to the lochs.
  - **The ships drawn:** a ship sunk where she lies is dimmed under the water washing over her, a capsized one or a
    wreck is her bottom, red lead with her keel down the middle; each is named with " (sunk)", " (aground)" or
    " (wreck)" after her name. Dry and floating docks, which the coast has as land, are drawn as basins under the
    ships in them, and piers the coast leaves out as quays. A ship's panel row says which berth she is at.
  - A click on one opens the base. They are for the eye only: the simulation keeps a ship at her base, not at a
    berth, and a force formed from them leaves from the base's position as before.
- **Her picture** (`src/ui/chart/ships/`), from 24 pixels of length: she is drawn from a record of her parts,
  each with its height, so each throws its shadow on the decks below it and on the sea, its edges catch or lose
  the sun, and her decks show their planking or steel. The sun is the real one for the time and place, never
  taken lower than 40 degrees so shadows don't swallow her. A picture is drawn once for a class, a size, a
  paint and a sun, and kept (`sprite.ts`), so a fleet costs a picture each to draw.
  - **Traced classes** are drawn from their plans (`records/`, one file a class; `art/plans/README.md`).
    Japanese: the Akatsuki class, the Akizuki class, the Aoba class, the Asashio class (and the Kagero and
    Yugumo classes, which the manual took to be like her), the Chitose class as seaplane carriers, the Fubuki
    class, the Furutaka class, the Fuso class, the Hatsuharu class,
    the Hiyo class, Hosho, the Ise class as battleships and again with their flight deck, the Kaichu and Kaidai submarines (each type
    drawn as the manual's plan of one of them), the Kongo class, the
    Mizuho class (and Nisshin, as the manual has her), the Mogami class (as heavy cruisers, before Mogami's
    rebuilding in 1943), the Mutsuki class, the Myoko class, the Nagara class (and Abukuma), the
    Nagato class, Ryuho, Ryujo, the Sendai class (and Jintsu), the Shiratsuyu class, the Shokaku class (as a
    wartime manual drew it, not as built), the Takao class (and Maya and Chokai, drawn as their sisters), the
    Tenryu class, the Tone class, the type C and type D escorts (each from her own sheet in ONI 222-J of June
    1945), Type B submarines (the B2 and B3 drawn as the B1), the Unryu class, Yubari and the Zuiho class, and Ro-500 (the German Type IXC's record).
    Japanese, added on 21 and 22 December 2026: the Minekaze, Kamikaze and Wakatake (and Momi) class destroyers and Shimakaze;
    the Chidori and Otori class torpedo boats; the Etorofu (and Shimushu) and Ukuru class escorts, with the Hiburi and
    Mikura classes on the Ukuru's record; the Hatsutaka class and Okinoshima, minelayers; the RO-100, type L, Junsen,
    Kiraisen and I-400 submarines; the Taiyo class; Akashi, Akitsushima, the Kamikawa Maru class, the Kawasaki-type
    tankers, and the liners taken up as cruisers and transports (the Hokoku Maru class, Kongo Maru, Argentina Maru). American: the Colorado, Nevada,
    New Mexico, Pennsylvania and Tennessee
    classes as they stood in 1941, the North Carolina, South Dakota and Iowa classes, the Essex class, the
    Independence class, the Bogue (and British Ruler) and Casablanca classes of escort carriers, the Lexington class, Ranger (as refitted in early 1943, from her general plans of 1944),
    Wasp and the Yorktown class
    (Enterprise's plan); the Atlanta,
    Brooklyn (and St. Louis), Cleveland, New Orleans (and Tuscaloosa), Northampton, Pensacola and Portland
    class cruisers; and the Allen M. Sumner (and Robert H. Smith, from her own plan; and Gearing, drawn from the Sumners' record lengthened), Benson (and Gleaves), Clemson (and Wickes, the same flush-decker), Farragut, Fletcher, Gridley (and Bagley, Benham and Sims),
    Mahan and Porter class destroyers; the Buckley, Cannon, Edsall, Evarts, John C. Butler and Rudderow
    class destroyer escorts; the Tacoma class patrol frigates (from
    Pocatello's general plans of 1944); Barnegat class seaplane tenders; the Balao class fleet submarines (and the Gato and Tench classes,
    each with her own deck gun, the Gato class with her whole fairwater and gun aft until 1943); the Cimarron class
    fleet oilers (and the Suamico and Kennebec classes, drawn from Cimarron's record at their own length and beam);
    the Porpoise, Salmon, Sargo, Cachalot and S class submarines; the Commencement Bay class of escort carriers; the
    oilers Patoka and Kanawha; the tenders and repair ships Dixie, Fulton, Currituck, Vulcan, Vestal and Lapwing;
    and the Liberty ship, every merchant ship of her class at sea in a
    convoy (her record is found by her class's id, as a warship's is). Merchant types in convoy, each drawn as one named
    ship or standard design of the type: the Japanese cargo liner, freighter, small freighter, tanker, transport,
    2A cargo ship and 2TL tanker; the American freighter, tanker, C2, T2 tanker and attack transport; the British
    freighter, tanker and troopship. Only the KPM steamer is still a likeness. British:
    Ark Royal (as in 1941, before her funnel was heightened), Warspite, the King George V class, Hood (as in May
    1941, her last fit drawn on a plan of her as completed), the Nelson class (as in 1931, and in her fits of 1942,
    1943 and 1945; Rodney as in May 1942, from Nelson's fit of 1942 with her own differences, and without her catapult from 1944), Renown (and Repulse, who
    was never rebuilt as she was), the Leander
    class and the Kent class of County class cruisers (as reconstructed; Australia and Canberra are drawn
    from it too), the Colossus class, the war emergency destroyers (Q to W, all as Quality), the J, K and N, Tribal, V and W
    and Scott class destroyers, the T class submarines, the Kanimbla class of armed merchant cruisers, the Grimsby class sloops, and the Australian
    Bathurst class corvettes (as Goulburn was fitted in 1944). Dutch: the Admiralen class destroyers and the K VIII, K XI, K XIV and O 19 class submarines. German: the Bismarck class (Bismarck as she sailed in May 1941, from a Commons drawing brought
    to her recorded beam; Tirpitz drawn from her record with her torpedo tubes of late 1941), the Scharnhorst
    class (Gneisenau drawn as her sister) and Prinz Eugen, as they stood at Brest in February 1942, Graf
    Zeppelin, as the 1942 design would have completed her (a wartime estimate corrected by a photograph of her,
    the 1942 additions from her written record), and the U-boats of the Far East, 1943-44: the Type IXC and
    IXC/40 (from Deschimag's sketchbook; Japan's Ro-500 drawn as a IXC), the Type IXD2 and the IXD1 as a
    transport (from the US Navy's plan of U-177's tower) and the Type XB (from Krupp's drawings). The plans
    differ in what they show: the American manuals' are line diagrams, small in the 1943
    one, and the 1945 Japanese ones are outlines with little inside them, so those ships carry less detail
    than the ones from the shaded 1942 sheets. Each record's comment says what its plan gave and what was
    left out.
  - **Akagi, Kaga, Soryu and Hiryu** have no plan to trace, and are put together from the written record
    (`records/carrierFromRecord.ts`): the flight deck to its recorded size, the island on its recorded side,
    funnels, lifts and gun mounts in about their places. Not tracings, and to be replaced by them.
  - **Every other class** is a likeness of her type made from her class's data (`generated.ts`): the hull to her
    length and beam (a merchant ship's fuller, a submarine's finer), each main turret at its recorded station
    with its barrels laid fore or aft, raised a step for each turret between it and her end, a carrier's flight
    deck to its recorded length and width with her lifts, guns of 75 mm and over outside the turrets along her
    sides or centreline, torpedo mounts and catapults. Round these the likeness lays out the parts of her type by
    simple rules: a submarine's narrow casing, her conning tower's fairwater about two fifths of her length from
    the bow with its bridge and two periscope standards, and her deck gun before it (a second abaft it); a
    destroyer's, escort's or minelayer's forecastle back to a bridge just abaft her forward guns, a tripod
    foremast, one funnel or two (two on a destroyer of 95 m or more or a minelayer of 110 m or more), a deckhouse
    before her after guns, depth charge racks over the stern and throwers on the quarterdeck (a minelayer's mine
    rails instead); a cargo ship's forecastle and poop, her house amidships with the bridge, funnel and boats, and
    her wells with their hatches (three forward from 125 m), a mast between each two hatches and kingposts by the
    house, each with its derricks; a tanker's bridge amidships, her engines, funnel and boats on the poop, the
    catwalk joining them over her tank lids, and masts with hose derricks; a liner's (a transport of 150 m or more,
    an armed merchant cruiser) long superstructure in tiers with boats along it and one funnel or two (two from
    170 m). **Her bridge, deckhouses, funnels, masts, a carrier's island and every height are those of her type,
    not hers: the class data has none of them** (a Clemson is drawn with two funnels, not her four).
  - An enemy ship is drawn from her plan only once she is identified; until then as her type.
  - Smaller than 24 pixels she is a plain hull in her deck's paint.
- **Her paint** is her navy's for her kind of ship on the day (`src/ui/chart/paint.ts`; `doc/data/sources.md`,
  "Paint"): her decks, her turrets and upperworks in her vertical paint, and a carrier's flight deck in its own.
  A traced ship is in the same paints as the rest of her navy, not her record's own. A line round her
  waterline marks an enemy (red) or a selected ship or force (yellow); the player's others have none. At night
  her picture is dimmed.
- **Aircraft on deck:** a carrier 120 pixels long or more shows those spotted, ready or launching aft and
  those just recovered forward, two abreast, up to 16 each.
- **Flotillas** are that many small hulls (60 at most): at sea four abreast beside their task force; in port in
  tidy rows at a boat landing where the base has one, else along the shore nearest the base, bows to it, up to ten
  to a row, never on the land or a fairway. A craft's length is worked out from her tonnage. Until they are four
  pixels long they stay dots.
- **Closest zoom** is 200,000 pixels to a degree (about half a metre to a pixel), up from 40,000, so a
  200-metre ship can be some 350 pixels long. The builder's call, to be undone by `MAX_SCALE` if not wanted.
  The grid goes down to two seconds of arc and its labels show seconds below a minute.
- Not drawn: the enemy's ships out of action (a contact stays a mark), smoke, star shell and searchlights
  (none of which the simulation has yet), and, until 13 December 2026, the coast any finer than 1:10m ("The finer
  coast" below).

## Step 6 as built

- **Battle view.** From 1,500 pixels to a degree a task force in action is drawn as its ships, each to scale from
  above once she is large enough to see (hull from her length and beam, main turrets, a carrier's flight deck),
  with her wake, gun flashes, shell splashes and hits, torpedo tracks (the side's own, and the enemy's once
  sighted), fires, and enemy ships in sight in the enemy's colour. The chart zooms to 200,000 pixels to a degree
  and is darkened at night from 300. Smoke, star shell and searchlights since 12 December 2026 ("The night
  action").
- **Picking.** In the battle view a click on one of the side's ships opens her panel; a click on an enemy ship
  opens its contact, or with the conn of a ship gives her that target.
- **Task force panel, "In action":** "Battle view", "Fight on its own", "Course (degrees)", "Battle speed
  (knots)", "Formation", "Target", "Hold fire", "Launch torpedoes", and since 12 December 2026 "Lights at night"
  and "Make smoke".
- **Ship panel** (a ship's name in any ship list): class, "Rebuild" (what she could be rebuilt as, where and how
  long, once it is open), type, course, speed, fuel, target and fire control
  solution; "Take the conn" while her task force is in action, then "Course (degrees)", "Speed (knots)", "Target",
  "Fire torpedoes" and "Release the conn"; "Main battery" and "Torpedoes" with what is left in each.
- **Damage control** in the ship panel: her compartments from bow to stern (above the waterline, and port, centre
  and starboard below it) with water, fire and holes; "List", "Trim", "Water aboard", "Reserve buoyancy", "Hits",
  "Casualties", "Best speed"; what the losses of steam and power have taken with them; every system by group;
  each repair party's task; the officer's recommendations, with the choice and "Not now" on a ship the player
  conns; and her log. It is her plan only, with no profile, and the systems are a list, not a diagram.
- **Ship lists** note a damaged ship's state, and a decision waiting.
- **"Intelligence"** lists "Ships lost".
- **"War"** in the top bar opens the war beside history in the context panel: bases each side holds, "Your
  ships lost" and "Enemy ships seen to sink" by type, and "Taken prisoner", each under "This war" and "In history"
  on the same date. Its first line says what it is for. While the war is on, a line under the enemy's ships says that
  only those seen to sink are counted, beside all he lost in history; once it is over they are all counted, under "Enemy ships sunk".
  There is no score, result or grade (the user's decision, 23 December 2026: `doc/simulation/war.md`).
  When the war ends, "The war is over" says how, and gives beside history the day it ended, the bases each side holds, the
  carriers and battleships each has lost and the men taken, with "New war" and "Close"; "Close" opens "War".
- **Messages and alerts:** battle begins and ends, ship hit (at most one every five minutes a ship), ship
  crippled, captain's decision needed, ship sunk and enemy ship sunk. A message about a ship opens her panel.

## Alerts as built

- The worker advances the war a tick at a time and stops on the tick an event happens whose kind is set to "Pause"
  or "Slow to 1×" (`src/worker/simWorker.ts`, `src/worker/alerts.ts`).
- An alert is a card over the chart: what happened, "For these:" with "Pause", "Slow to 1×", "Show only" and "Log only" (the kind's
  setting lit, changed by picking another; `src/ui/shell/Alerts.tsx`), "Go to" and "Dismiss"; four show at once,
  with "Dismiss all".
- "Alert settings" in the top bar lists every kind by group with two settings, "Your forces" and "Staff
  forces", and "Reset". Kept in the browser (`kantai-kessen.alerts`), not in a save.
- An event about a task force the staff is running takes the "Staff forces" setting, and so does an order from
  the staff. "For these:" changes the setting the alert came under.
- What each kind does as first installed, and whose a base's events are, changed on 24 December 2026: the next section.

## The clock and alerts (24 December 2026)

The user, 24 December 2026, asked whether to build this with the settings below: "Yeah, let's follow your rec and just
keep going until it's all done." Thirty days of the December war stopped the clock eleven hundred times. Three
settings are the user's:

- The arrival of a force the player commands stops the clock. A force on a mission makes its own arrivals, and is not told of
  at each.
- A hit on a carrier or battleship of the player's side stops it, whoever runs her and whatever hit her, once in twelve hours a
  ship.
- A card of ordinary news leaves by itself after twenty seconds of the player's own time, and stays in Messages. The time
  stands still while the pointer or the keyboard is on the stack. A card that stopped the clock never leaves by itself.

The rest are Claude's calls:

- **What stops the clock** as installed: a large enemy force (four ships or more that aren't all submarines, or any carrier,
  battleship or battlecruiser), when it is new, when a contact is first made out as one, and when it is found again after a day; the enemy landing at a base of the
  side's; a cruiser or larger lost or crippled, whoever runs her; a raid coming in on a force or a base's air the player runs;
  out of fuel; aircraft in the air with no deck left; and what asks something ("Ship disabled", "Ship running dry", "Captain's decision needed", "Battle begins",
  "Fleet advised to leave", "Kamikaze attacks proposed"). For the staff's forces only the loss, crippling or hit of a large ship does, and the first kamikaze attack.
- **Shown:** small enemy forces, the side's own landings, raids already overhead, other ships hit, crippled and sunk, enemy
  ships sunk, bases lost, coast guns, a landing of the player's own at its end, men taken off. **Only logged:** the day's word of a fight
  ashore; a staff convoy's stores that had no room ashore; a contact lost, identified, or found again within a day; aircraft sighted;
  ships arrived; and what happens in the air at a base whose air the staff runs, which is the staff's (`staffRunsIt`,
  `src/sim/detect/messages.ts`). Nothing is installed as "Slow to 1×". The table is `AS_INSTALLED` in `src/worker/alerts.ts`.
- **A kind divided:** where one kind of message covered what stops the clock and what doesn't, the message carries an
  `alertKind` (`SPLIT_KINDS`), which has a row of its own in "Alert settings".
- **The speed chosen is the player's.** The worker keeps it apart from what is in force (`Clock`, `src/worker/protocol.ts`): a stop,
  a slowing and a watched strike hold the clock under it and never change it. Several stops on one tick are one stop.
  "Resume at 1 hr a second" is on every card that is holding the clock, last in its row; Space does the same. An answer given
  on such a card sets the clock going too, unless another card is still holding it. A button that only opens something doesn't.
  Nor does "Enter port at ...": the ships are in at once, and their port is where the next orders are given.
- **One event, one card** (`src/ui/shell/alertStack.ts`): a raid and what it did, a ship's hits, crippling and loss, and
  the sightings of one minute (a line each, three at most, then "And 2 more.") share a card. Later news takes its words and
  keeps its place.
- **The stack:** the cards holding the clock are lowest and all in view, whatever else has come; above them up to four in all, those
  that stopped it or ask something before news, with a place kept for the latest news where there is one. "5 more" opens Messages. "Dismiss all" clears
  refusals and warnings too.
- **A sighting says where:** "Enemy force 120 nmi north of Wake Island: 2 battleships, 4 destroyers" (`src/sim/world/places.ts`).
- **A war just begun or loaded** says in the strip at the foot "The clock is stopped. Choose a speed in the top bar, or press
  Space, to start it.", until the clock first runs.
- **"Alert settings"** has "All of these" at the head of each group, which sets the whole group ("Mixed" where its kinds differ), and
  "Reset" asks first, in room kept for it above the buttons.
- **Kept settings:** the browser keeps only what the player has changed. Settings kept before are read against what was installed then,
  so a player's own choices stand, for every part of a kind since divided, and the rest is as now installed.

## The chart's land and sea (5 December 2026)

The user's choice from six looks in `mockups/chart-study` ("I'd like 2 for land, 3 for ocean", then "Build it"):
the land tinted by height (green lowlands, tan hills, pale peaks) and fully modelled by light, over a quieter sea
tinted by depth and only lightly modelled, so forces and names stay the loudest things on the chart.

- The pictures are made ahead by `scripts/buildRelief.ts` from NOAA's ETOPO1 (`doc/data/sources.md`), in the
  chart's own Mercator, with the light from the north-west. Nothing is shaded while the game runs: the chart lays
  stored pictures down, the whole-chart one first and over it the tiles of the level the zoom wants as they arrive
  (`src/ui/chart/relief.ts`).
- The coast was Natural Earth's, and since 13 December 2026 is GSHHG's ("The finer coast" below). The land's picture
  is laid through the shape of that land, so the coastline
  is as sharp as before at any zoom, and where the two sources disagree about the coast neither shows a gap: sea
  the elevations call land is drawn as the shallowest water, land they call sea as the lowest land.
- The builder's calls, none of them the user's:
  - **The globe**, the chart's main view, has the same relief. Since 12 December 2026 it is drawn by WebGL
    (`src/ui/chart/globeGl.ts`), at the canvas's full resolution on every frame, so it is as sharp while the globe
    turns as when it is still: a shader works out the place under each pixel (`globeMaths.ts`, checked against
    `projection.ts`) and reads the whole-chart picture there and, closer in (within 50 degrees of the centre), each
    level's tiles over it as in Mercator. Through the morph between Mercator and the globe (under a second) the same
    shader draws it, so land and sea keep their relief. The flat chart still lays its pictures down on the 2D canvas.
    WebGL is required (the user's call, 12 December 2026, in `CLAUDE.md`): without it the chart says so in place of
    its terrain, and on the globe the sea is flat colour and the land isn't drawn.
  - **The land's shape and its coast on the globe** are the graphics card's too (12 December 2026, to keep the globe
    smooth as it turns: projecting the coast point by point on the processor took most of each frame). The land's
    shape is drawn on the card from the coast's polygons into pictures in the chart's own Mercator, in tiles of
    1,024 texels square at a level for each doubling of zoom, about a texel to a pixel of the screen, made as they
    are first wanted and kept, so it is as crisp close in as far out. The land's relief (or its flat colour) is laid
    through that shape, and the coast drawn over it as a line a CSS pixel wide, each segment of the coastline
    projected at its ends as `d3-geo` would and cut at the horizon pixel by pixel. Which level of the coast is drawn
    at which zoom: "The finer coast" below. The sea, land, coast, cloud and night
    are one picture, laid on the chart's 2D canvas where the terrain always lay. Every place is worked out relative
    to the centre of the view, so the coast and the land meet to the pixel at the closest zoom.
  - **Close in** the finest pictures are four pixels to a nautical mile, by land and in water shallower than 200
    metres (the user asked for finer detail than the first build's one to a mile). In the open sea they stay one
    to a mile. Closer than that the relief is soft, and does not fade out.
  - **Night** darkens the relief, land, coast and cloud alike (see "Day and night" below).
  - The relief is stood up more the further out the picture (four times at the whole-chart level, one and a half at
    60 pixels to a degree, true height at the two finest), as the study's two views were.
- Until the pictures have loaded, or if they cannot be had, land and sea are flat colours near the relief's own
  middle tones.
- Not built: the study's period chart (its option 4) as a second look, which the user thought "could be cool as an
  option". The study stays in `mockups/chart-study` for it.

## The finer coast (13 December 2026)

The user asked whether drawing on the GPU was "an opportunity for us to improve the resolution of the coastlines",
and approved "a finer coastline close in, from GSHHG at full resolution, with the simulation's land mask rebuilt
from the same coast" ("Yeah let's do the coastline as you've requested to start with").

- **Levels** (`COAST_LEVELS` in `src/ui/chart/land.ts`; source and files in `doc/data/sources.md`): GSHHG's low
  resolution (5 km) for the whole chart, drawn below 24 pixels to a degree and through the morph; then its
  intermediate (1 km) from 24, high (200 m) from 96 and full (about 100 to 200 m) from 480, each in tiles. A level
  takes over where a pixel is no smaller than its own smoothing, so the coast doesn't jump as the zoom passes from
  one to the next. Islands Natural Earth left out, the atolls' islets and the small islands of the Solomons and the
  Marshalls, are drawn.
- **Loaded as looked at:** a tile is asked for the first time the view wants it, and until all of a level's tiles in
  view have come the chart draws the finest level that has them all, so the coast changes once, whole, not tile by
  tile. The 240 tiles of a level drawn last are kept. The globe's pictures of the land's shape are named by the
  tiles they were drawn from, so one is drawn again when a tile over it arrives.
- **Seams:** every tile's points are on one grid (a hundred-thousandth of a degree), its polygons reach a little
  past its side, and its coast is cut exactly at its side, so neither land nor coast shows a seam between tiles,
  across the date line or at the chart's edges, on the globe or the flat chart.
- **What is water is water:** the land mask is built from the full resolution at a quarter of a nautical mile, and
  the ten harbours with an entrance narrower than that (`doc/data/sources.md`, "Harbour entrances") have their
  channel traced through the water the full resolution draws, so a ship in Pearl Harbor's channel is drawn in it, not
  ashore.
- The builder's calls, not the user's: GSHHG's own low resolution far out in place of Natural Earth's 1:50m (one
  source at every zoom, so no jump between two sources' coasts); the levels' zooms and tile sizes; the mask's quarter
  mile, finer than the half mile before without slowing the war much (`doc/architecture.md`, "Routes").

## The coast curved close in (13 December 2026)

Zoomed right in on a small island in the Solomons, the user found the full resolution "looks crazily artificial when
zoomed in": GSHHG has many small islands as a few points on a grid of about 3 seconds (90 m), so close in they were
polygons of long straight edges, flat, upright and at 45°. They approved curving the drawing ("Yeah do 1"): the
coastline curved through its points once zoomed past what the data holds, everywhere on the chart, globe and flat
chart alike, adding no detail; the land mask and where ships can go don't change.

- **How** (`src/ui/chart/coastCurve.ts`): each corner of the full level's coast is rounded by a quadratic curve
  from a point on the edge before it to one on the edge after, the corner its control point, so the line keeps its
  direction where one curve meets the next. Each curve reaches as far along its edges as it can, half of each so two
  corners' curves meet in its middle, short of passing more than 40 m from its corner or reaching more than 230 m
  along an edge (less near the chart's north). So a gentle bend is curved over its whole length, a square corner, a
  quay's or a pier's, only near the corner, and a straight shore stays straight between its corners. A corner on the
  chart's edge, where clipping cut the land, stays sharp.
- **Always, on the full level** (`land.ts`): the full level is drawn curved from its first zoom (480), where the most
  a curve moves the line is under a fifth of a pixel, so it doesn't pop in, and the levels change as before. The curves
  are drawn in straight steps no further than a quarter of a pixel off them, in five steps of zoom, each fourfold;
  at each step a tile is cut into pieces half the size of the step before's (2° down to 1/8°), and only the pieces in
  view are curved and drawn, so close in the chart draws about as many points as before and redraws as fast.
- **No seams:** a piece is cut from its tile with enough round it that every curve inside it is the same as curving
  GSHHG's whole polygon would give, then curved, then cut to its box and a little overlap, so pieces and tiles meet
  exactly (`coastCurve.test.ts` checks it on the Riau islands, the Solomons and Chukotka).
- **Measured** over all 4,096 tiles: no point of the curved coast is more than 38 m from GSHHG's line (99.3% within
  20 m), and no GSHHG point more than 42 m from the curve; the land is 0.0008% less in all. Every island stays one; the
  smallest lose most (a three-point islet of 1,300 m², the least, keeps 65% of its area). The ten traced harbour
  channels are as clear of the curved land as of GSHHG's, within 8 m either way.
- **Drawing only:** the land mask, routes and where ships lie at a base (`berths.ts`, which judges by the
  polygons, not the curves) are unchanged, and so are the tiles' files.
- The builder's calls, not the user's: corner curves rather than a spline through every point (which bulges a
  quay's long sides); curving in the browser as tiles are drawn rather than in the build (the same downloads, where
  curving every tile for the closest zoom in the build would have made them several times larger); the 40 m and
  230 m; the zoom steps and pieces.

## The OpenStreetMap coast (13 December 2026)

The user asked for "targeted improvements" to the coast at "Pearl Harbour, Yokosuka, Tokyo Bay, etc", with a source
credit but not on screen ("I'm okay with a source credit. I just don't want to put it on screen. I don't want to have
to have a fucking OpenStreetMap credit in the bottom right corner"), and approved the plan ("Yeah sounds good"):
OpenStreetMap's coast, to about 10 m, as a finer level above GSHHG's full level close in, in the confined waters and
main harbours, with the land mask rebuilt there from it and the credit in the Field Manual.

- **Where** (`AREAS` in `scripts/buildOsmCoast.ts`; source, date and sizes in `doc/data/sources.md`, "The
  OpenStreetMap coast"): 23 areas, boxes on the mask's grid of 1/12°, covering Pearl Harbor and Oahu, Tokyo Bay and
  Yokosuka, Kure, Hashirajima and the Inland Sea (to Osaka and Kobe), Sasebo, Maizuru, Truk, Rabaul, the Solomons
  (Bougainville and the Shortlands to Guadalcanal, Tulagi and the Russells), Singapore and the Johor Strait, Manila Bay
  with Cavite, Corregidor and Subic, Leyte Gulf and Surigao Strait, the Sunda, Bali and Lombok Straits, the Makassar
  Strait with Balikpapan, Surabaya's approaches, Tarakan, and the harbours with a traced channel: Balboa, Pago Pago,
  Puget Sound, San Diego, San Francisco and Trincomalee; and Sydney Harbour (Port Jackson from the Heads to Cockatoo
  Island and Garden Island, with the approaches; the user's call, 13 December 2026: "ask to add Sydney Harbour in",
  added 15 December), where OpenStreetMap's coastline runs across the Heads and the harbour is a water area of its
  own, cut out of the land (`doc/data/sources.md`).
- **When it is drawn** (`OSM_FROM`, `OSM_FULL` in `src/ui/chart/land.ts`): from 700 pixels to a degree, fading in over
  GSHHG's full level until 1,400, where it alone is drawn; on the globe and the flat chart alike. 700 is about where
  GSHHG's 100 to 200 m smoothing becomes visible.
- **No seam or jump:** at an area's edge the two coasts are blended over a band 0.02° wide inside it, both drawn and
  each faded across the band (on the globe in the mask's picture, a channel for each; on the flat chart by two
  layers masked by the band), and the zoom fade is the same blend over the zoom. Inside the band only OSM is drawn
  once past 1,400. The tiles are 1/4°, loaded as GSHHG's are, the whole level in view arriving before it is drawn.
- **Not curved:** OSM's coast is drawn as it is, the corners of piers, quays and breakwaters square (the curving of
  GSHHG's full level stays for GSHHG, which has no such detail).
- **Where ships go** follows it there: the land mask's finer level (`doc/architecture.md`, "Land"), from this coast,
  to about 58 m in cells the coast passes through. The ten traced harbour channels were traced again through it and
  six bases on its land moved to the water beside (`doc/data/sources.md`); Sydney's channel, through the Heads, was
  traced through it when its area was added.
- **The credit** is the Field Manual's Credits page (Reference), with every outside source the game uses; nothing on
  the chart. The OSMF's attribution guideline allows a game's credits page; the data files carry their ODbL notice
  (`public/world/osm/README.TXT`, `LICENCE.TXT`).
- The builder's calls, not the user's: the areas' boxes; 700 and 1,400; the 0.02° band; not curving it; the tiles' size.

## The wartime coast (13 December 2026)

The user, shown a trial tracing of Yokosuka's 1945 coast from US Army Map Service city plans: "Yeah go ahead on the
wartime coast for Yokosuka and Kure." Where it has been traced, the coast drawn close in, and the water ships sail,
are the coast as it was in the war, in place of OpenStreetMap's coast of today (sources, method, fit and cleaning in
`doc/data/sources.md`, "The wartime coast").

- **Where:** Yokosuka, from Oppama's point round the naval base, Nagaura, Taura, Yokosuka-ko and Uraga to Kannonzaki
  and Kurihama (the AMS 1:12,500 sheets 20 and 21); Kure-ko, the naval base and arsenal, Nabe and the Ondo strait (the
  AMS 1:50,000 sheet, coarser: there only where the shore has been filled out since, and without the arsenal's docks,
  which the sheet doesn't draw).
- **How it is drawn:** as OpenStreetMap's coast is, at the same zooms (`OSM_FROM`, `OSM_FULL`), square-cornered:
  OpenStreetMap's tiles are cut away inside the wartime coverage and the wartime tiles (`public/world/wartime/`, on the
  same grid) are loaded with them and drawn as one (`FineLand` in `src/ui/chart/land.ts`).
- **No seam or step at the join:** the coverage's edge crosses the shore only where the two coasts meet, and tapers
  from one to the other along the shore over a few hundred metres where they don't quite (the builder's calls,
  `scripts/wartime/yokosuka.json`, `kure.json`).
- **Where ships go** follows it: the land mask's finer level is worked out from it inside the coverage; ships in port
  are laid out in the harbour it draws (`berths.ts`).
- **The credit** is the Field Manual's Credits page: the Army Map Service as the maps' maker and the University of
  Texas Libraries as the scans' source; nothing on the chart.
- The builder's calls, not the user's: the coverage (the sheets less the shore north of Oppama, filled since), the
  tapers' lengths, Sarushima's outline moved to where the island is, and the specks left out.

## The logo (5 December 2026)

The user's choice from `mockups/logo-study` (since removed): a seal, 艦隊決戰 in seal script cut pale into a
vermilion stamp with a hand-stamped edge and specks in the ink, beside the name in a condensed modern face. It
heads the setup screen and the top bar (`src/ui/shell/Logo.tsx`), and the seal alone is the tab's icon. The seal is
a picture drawn by `scripts/buildLogo.ts`; its typefaces and their licences are in `doc/data/sources.md`. The seal
script is at the typeface's own line weight (the builder's call, to stay inside its no-derivatives licence), so at
the top bar's size the characters are texture more than text.

## The front page (12 December 2026)

The setup screen, which the game opens on, as the user asked for it (12 December 2026): "a period photo that's in
the public domain ... really freaking cool ... with a focus on the naval element", after an opening scene "looking
out through some of the foliage of the island, out over the ocean". Built from the mockup the user approved, in
`src/ui/setup/SetupScreen.tsx` and `FrontPhotos.tsx`; it replaced the stack of cards ("New war", "Saved games" and
the gallery's button, one under the other) the screen had been.

- **The photographs** fill the whole screen behind everything, printed like a silver-gelatin print: grey with a
  little sepia and more contrast, film grain over them, a dark edge, and a dark scrim from the left so the menu
  reads. There are six, all public domain, in the war's order (`src/ui/setup/frontPhotos.ts`; their sources and how
  each file was made are in `doc/data/sources.md`, "The front page's photographs"): Yamato on trials, October 1941;
  Repulse leaving Singapore, December 1941; Musashi and Yamato at Truk, 1943; two of Majuro under the palms, May
  1944; the battle line entering Lingayen Gulf, January 1945. The user's call on seeing the shortlist (12 December
  2026): "I fucking love all of these. These are some of my favorite pieces of art... Let's maybe find a way to make
  all five work, rotating through or something like that." (There were six; all six are kept.)
- **The rotation:** the screen opens on Majuro beach (the sailors ashore, carriers on the horizon) and turns to the
  next photo every 14 seconds, a 1.6-second crossfade, in the war's order, then round again. While the pointer is
  on the screen the photo stays. Each photo pushes in slowly (from 1.02 to 1.07 times over 30 seconds, and back).
  For anyone whose system asks for reduced motion there is no push-in and no crossfade: the photo changes at once.
  Only the opening photo is fetched with the page; each other is fetched as the one before it is shown.
- **Each photo's framing** is its own (a position, and for Yamato an enlargement from the left edge), so its ship
  stands clear of the menu at 1440 by 900 and 1920 by 1080.
- **The logo** (seal and name, in capitals) is at the top left in the photo's sky, "The war in the Pacific, 1941 to
  1945" under it.
- **The menu,** at the lower left in the logo's face: "Continue", "New war", "Saved games", "Ship gallery".
  - "Continue" loads the newest save at once, an autosave or the player's own, and shows its name and the war's date beside it. With no save it is
    dimmed in its place ("No saved game yet"), never taken away.
  - The other three are tabs: each shows what it holds in one slot under the menu, which is the same size whichever
    is chosen, so nothing round it moves. "New war" is chosen when the screen opens.
  - The slot is a plate of brushed gunmetal held by four slotted screws, lightly worn, with a brass nameplate for
    "Start". The user's choice, 12 December 2026, from a study of plates after Great Naval Battles' front-screen boxes
    ("GNB originally had plate metal boxes for this kind of thing on the front screen and I kind of feel like that
    fits"): "I like Gunmetal", "grubby up the Gunmetal a little bit", then of the first worn look, "grubbier than I
    wanted. The text is really hard to read now", so the wear is light and the engraved labels are filled pale. It
    replaced a typed-form card (the user of the build before it: "too modern-looking. Make it smaller").
  - "New war": "Start date" and "Side" are each a row of keys, one to a choice, the chosen one pressed into the plate
    with its words in brass (the user: "instead of the start date being a dropdown, what if it was a selection box ...
    after Pearl Harbor, after Midway, and likewise for side"). They are radio buttons, so the arrow keys move along a
    row. Under them "What if …" and "Start" side by side. "What if …" is a key with a box in it (the user: "Don't make
    'What if' a dropdown ... it doesn't need to show what's being selected, just that something has been selected";
    and of a box alone, "It's maybe not super clear that it's a button"): it opens the what-ifs' dialog, and its box
    is ticked in brass while any is chosen. The top bar's "New war" has the same keys and "What if …" in the game's
    own look. A start date that opens at midnight GMT, as all do now, is given as its day alone.
  - "Saved games": the saves, newest first, each with "Load", "To file" and "Delete", its side and the war's date
    under its name, and on an autosave when it was saved; the top bar's "Load game" lists the start date and the time
    saved of them all. A long list scrolls in the slot, over "Load from a file", which stays.
  - "Ship gallery": the gallery's large button, "Open the ship gallery".
- **The caption,** at the lower right in a box that never changes size: the archive's own words and number, set
  like a typed caption on the back of a print (a typewriter face the computer has, Courier New, as the game asks no
  other site for fonts). Under it a date for each photo; the current one fills as its photo plays, and a click on
  any goes to its photo.
- A narrow window stacks the logo, the menu and the caption down the photo and scrolls; the game is for the desktop
  and this is only so nothing spills off.

## Autosave (22 December 2026)

The user took up both this and saves as files from the list of suggestions. What follows is Claude's calls.

- **When:** five days of the war after it was last saved, though never within a minute of real time of it; or three
  minutes of real time after, whichever is first; and as the page is hidden, left or closed. Never while nothing has
  changed since the war was last saved, loaded or begun; an order given while the clock is stopped is a change. The
  minute is for the fastest speeds: at eight hours a second five days go by in 15 seconds, and the three kept would
  span under a minute.
- **On closing the page** a browser waits for nothing, so leaving is held up 60 ms, which gives the worker time to hand
  the war over. In Chromium a war was saved so on reloading, going to another page and closing the tab; without the
  wait hardly ever. A browser that crashes loses what has happened since the last one.
- **What is kept:** the last three of each war, beside the player's saves and never over one. They are listed with the
  rest in italics as "Autosave", or "Autosave of Off Sydney" once the war has been saved or loaded under that name,
  with the war's date and the real time. Two sides of one war, and two wars, each have their own three.
- **What it costs:** the war is copied and stored in the worker, after the view has gone to the page. On a war
  played to April 1943 (1.6 MB, 250 KB as a file) copying it takes 5 ms and storing it is done behind the war's back;
  one four times the size took 20 ms. The gaps between views, and the page's frames, were no longer round a save than
  away from one. A war of 1945 has not been measured: the state grew from 0.6 MB in its first day to 1.6 MB there.
- **When it fails** (no room left, or a browser set to store nothing) an alert, "Autosave failed", says why, once,
  until one has been stored again. The clock runs on, and the saves already there are untouched, the oldest autosave
  included: it goes only as the new one is stored. The next is tried in its turn.
- **Before another war:** the war in progress is autosaved as a save is loaded or a new war begun, if it has changed,
  and "Load game" and "New war" say so. With autosave off they say to save it first.
- **"Autosave" in Settings** turns it off. It is on as installed, and kept in the browser for every war, like "Hints".

## Saves as files (22 December 2026)

- **"Save to file"** on any save in the list, an autosave too, and in the "Save game" dialog, where it takes the war as
  it is now under the name given, without adding it to the saved games. The browser keeps it as a download named for
  the war and its date: "Kantai Kessen - Off Sydney, 3 March 1943.kantai".
- **"Load from a file"** under the list, or a file dropped on it (a dashed brass line shows where), adds the war to the
  saved games; loading it is then a press of "Load". It takes the name it had when it was made, or "Off Sydney (2)"
  where that is taken: nothing is ever replaced. It counts as saved when it was added, so it comes first, and an
  autosave from a file is a save like any other, which is never let go.
- **A file is refused,** with the reason beside the button, where that line always has its room: it is not a saved
  game; it is from another version of the game; it is damaged or incomplete; it is far larger than any saved game.
  How it is checked is in `doc/architecture.md`.

## Chart art

All original: symbols for forces and contacts drawn for this game, ship outlines generated from class data, a
palette of its own. No sound in this plan.

## Bases at work (22 December 2026)

From `doc/bases-design.md`, 4.12; the choices are Claude's calls. `e2e/bases.spec.ts` checks it in the browser.

- **"Bombard …"** on a task force's orders, off an enemy base: four buttons, "Airfield", "Guns", "Stores" and "Troops",
  always all there, with what can't be fired at dimmed and its reason on hover. The one being fired at is lit; pressing it
  again stops; pressing another shifts fire. Off a base of one's own only "Troops" can be chosen, with the enemy ashore.
- **"Enter port" with cargo aboard** answers "Order given: unloading first", with how the port works it and about how
  many hours. The task force stays selected, its button dimmed, and "Supply" shows what is left and how long.
- **Stocks** gives "Supplies last" (at the last week's flying) and "Unloading" (tons a day, and over what). A flotilla that
  can carry men has "Troops (men)" beside "Supplies (tons)", and "Land on …" among its places when an enemy base is within
  half its endurance.
  A home port has "The country uses" (tons of oil and supplies a day, counted in "Supplies last"), and a resource port "For the home islands" (tons a
  day). Merchant ships in port between voyages are counted under the rest (23 December 2026).
- **Garrison** has the table of guns and the ground; **Air operations** the fields in use and being built, and the
  room on them.
- **Coast guns** have an alert of their own, "Coast guns firing", which shows only (since 24 December 2026; it stopped the clock).

## By land (23 December 2026)

From `doc/overland-design.md`, 4.12; how it looks is Claude's. `e2e/overland.spec.ts` checks it on the globe and the flat chart.

- **"Land routes"** in "Show on the chart", on by default: thin lines for roads, dashed for tracks, short of the water
  at a crossing, and an orange cross where bridges are blown. They are drawn from 14 pixels a degree in.
- **Armies on the road** are boxes crossed corner to corner, blue with their men for one's own and red for an enemy's in sight. One's own go with
  "Your forces and routes", an enemy's with "Contacts". A click on one's own opens its panel: men, days of supplies, the day it will be there,
  what holds it up, and "Halt", "Go on" and "Turn back". "Attack", "Hold" and "Leave to the staff" are for a crossing.
  Every button is always there, dimmed with its reason when it doesn't apply.
- **"By land"** on a base's Garrison tab lists each base a road leads to, its holder, miles and days, and whether the bridges are
  blown. "March" opens the formations to tick, below all the roads so that no button moves, and says what is left; with all ticked it reads "Withdraw" and says the base will be
  given up.
- **Three lines** above it keep their room when blank: "Cut off", "Water cut" and "No supplies", each explained on hover. "Cut off" says which cause it is:
  "Cut off: ships can't get through. None for 28 days." or "Cut off: 4 days of supplies, no ship for 28 days."
- **Alerts**, in "Bases and landings": an army has come before a base, a garrison has fallen back, bridges blown, water cut, a
  garrison has surrendered with how many and why.
- **"War"** shows the men taken prisoner on each side, beside history's where a figure is on record.

## Step 8 as built

- **Base panel:** "Stocks" (oil and supplies against the room for them), "Garrison",
  "Merchant ships" and "Small craft", each flotilla with "Send to" another base in its reach and "Send flotilla".
  The form that forms a task force has "Merchant ships and cargo": how many of each class, "Oil (tons)",
  "Supplies (tons)", and a tick for each formation and flotilla to take.
- **Task force panel:** what it carries, a convoy's run, "Troops aboard", "Small craft in company", and "Land
  troops at" the enemy base it lies off. A submarine force has "Patrol": "Station" (where she is, or one of the
  staff's stations), "Radius (nautical miles)", "Hunt", "Order patrol" and "End patrol".
- **Forces tree:** "Staff convoys" and "Staff submarine patrols" were lists of their own, closed until wanted (since
  12 December 2026 the staff's forces sit in the groups with the player's: "The forces list sorted by kind"), and
  "Left to the staff" under the list has "Convoys" and "Submarine patrols".
- **Drawing is cut to the canvas (5 December 2026).** The sea, the grid, the equator and tropics and routes are
  clipped to the canvas, with a 40-pixel margin, before they are drawn (`clipExtent` on the projection in
  `drawChart`). Without it the chart slowed badly between zooms of about 22,000 and 150,000 even over open sea
  (the user's report): at 47,500 a parallel is a dashed line nine million pixels long and the sea a polygon that
  size, which the browser was slow to draw and discard. The dashes are kept in step with the line's true start.
- **Zoom (5 December 2026):** above the scale bar, "Zoom" and a number: pixels to a degree at the centre of the
  chart, to three figures (`formatZoom` in `scaleBar.ts`). It is there to quote when reporting how the chart behaves
  at a zoom, and is in the unit the code's own thresholds use: ships are drawn from 1,500 (`BATTLE_SCALE`), the
  chart darkens for night from 300 (`NIGHT_SCALE`), and it stops at 200,000 (`MAX_SCALE`).
- **Day and night (5 December 2026):** the night side of the Earth is shaded across the chart, moving with the
  clock, always: it is not a layer that can be switched off (the user's call: "it needs to always be on"). It is
  drawn from where the sun really is at that instant (`sunOverhead` in `src/sim/world/sky.ts`, the same almanac
  formulae sightings use). It darkens smoothly, not in bands (the user's call), from sunset (the sun 0.83 degrees
  down) to full dark at the end of astronomical twilight (18 degrees down). Close in (300 pixels to a degree and
  more) the whole chart is one place's night and darkens as before instead.
  - Since 12 December 2026 the graphics card works it out for each pixel from the sun's height there
    (`nightDepth` in `src/ui/chart/globeMaths.ts`, which its shader follows), in place of the 48 thin circles laid
    over the chart before: full night takes 0.415 of the colour away towards a dark navy, the depth those circles
    came to. It falls on the sea, land, relief and cloud, within the chart, and under everything drawn over them. On
    the globe and through the morph it is part of the terrain's picture; on the flat chart, whose sea and land the
    2D canvas draws, it is laid over them with the cloud.
- **Chart:** "Small craft", an icon button at the chart's top left (a motor torpedo boat from her side, drawn for the game with room round her in the button; the user's call, 11 December 2026: "something better, maybe a little bit more compact"), shows or hides each of the side's flotillas as a small triangle by the base or task
  force it is with, or on its own on passage, and the enemy's in sight as "About 12 barges". At battle zoom a
  flotilla is as many small marks as it has craft. A flotilla can't be picked on the chart: its orders are in
  the panel of the base it lies at.
- **Alerts:** new kinds under two new groups, "Bases and landings" and "Submarines". A convoy arrived, troops arrived and
  a submarine on station are log only, being the staff's routine (Claude's call); the rest are in "The clock and alerts".

## Step 9 as built

- A base being fought for shows, with its garrison, who is attacking and who is dug in, and three orders for the
  player's own men there: "Attack", "Hold" and "Leave to the staff", which is how it starts (22 December 2026).
- "The staff's plans", the last line of "Left to the staff" with how many there are, opens a panel of what the staff
  has ordered or holds back from, by base: where each stands and since when, and why, with the figures it was weighed by
  (22 December 2026). Each has "Hold" and "Go", always there and the same size. Pressed, a button stays lit, and pressed
  again leaves the matter to the staff; "Go" is dimmed on what is ordered already, and both on what is done. The first
  time the staff holds a plan it is told as an "Order from the staff" is.
- "Left to the staff" has "Air units' moves" and "Troop moves" too (22 December 2026), off as a war opens: the staff
  then moves squadrons between the side's airfields, and formations between its bases (`doc/ai.md`).
- "Left to the staff" (under the forces tree) gains "Fleet operations", unticked as a war opens unless the
  fleet was left to the staff on the form ("Who runs the fleet"). Ticked, the staff plans the side's
  landings, covering forces, raids and intercepts from the ships in port (`doc/ai.md`).
- A task force's panel has "Mission" (`src/ui/panels/TaskForceMission.tsx`): what the staff has it doing and
  "Take command"; or, for a force the player commands, "Return to base" to a port chosen from the nearest and
  "Intercept" a contact.
- A carrier force the staff has sent out reads "Seeking battle with the carriers of contact 12, then back to
  Truk." or "Standing off Midway to strike the enemy's landing there, then back to Pearl Harbor."
- The forces tree listed the staff's forces on missions under "Staff operations", beside "Staff convoys" and
  "Staff submarine patrols" (since 12 December 2026 they sit in the groups with the player's: "The forces list
  sorted by kind").
- A new kind of message, "Order from the staff" (group "Movement"), says what the staff has sent and where.
- "Air operations" shows a squadron under strength as "9 of 18", its crews as "Green", "Trained" or "Veteran" under
  "Crews", and "Working up" under "Ready" while it learns a type it has just been given.

## Ship gallery (10 December 2026)

The user's call (10 December 2026): "a ship gallery ... almost like an encyclopedia ... every vessel available in the
game with all of the stats in the game and any little history details that we've got", each showing "the original
ONI reference image and, alongside it, the in-game render ... the overhead just for now". Built from the mockup the
user approved ("Build it") in `src/ui/gallery/`.

- **Where:** "Open the ship gallery", under "Ship gallery" in the setup screen's menu ("The front page"). It is a reference outside any war, so it reads the game's
  data as it stands (the data module, fetched only when the gallery opens) and not a side's view: it shows every
  class whatever either side has seen (the builder's call, given in the mockup and not answered; an in-war gallery
  that keeps to what the side knows would read the side's view instead). "Close" goes back to the setup screen.
- **Bar:** the navies as one joined strip, the type as a list styled like the buttons, and the count of classes and
  ships shown (or of kinds of small craft) at a fixed width at the right, so nothing in the bar moves as they change
  (the user, 10 December 2026: "it changes the width so we need to fix that").
- **Index (left):** every class, by type in `SHIP_TYPE_ORDER` and by name within it, then the small craft; each
  type headed by its silhouette (`symbols/ShipTypeSymbol.tsx`), as is a class's title (the user: "beside the class
  titles ... their icon"); each class with her overhead, her navy, her number of ships (or how many are rebuilt as her) and which manual her plan is
  from, "from the record" or "no plan yet". Navy buttons and a type list narrow it; "Search classes and ships"
  finds a class by her name or any of her ships', and says which ship ("includes Mutsu").
- **A class's entry:** her title ("Nagato class", "Nevada class (as rebuilt)", "Hosho" for a ship alone in her
  class), navy, type, the date her figures are for, her ships, length and speed. "Overhead" is the one view;
  "Profile" is there, greyed, for the side view later.
  - "Plan and render": the plan from `art/plans/` on its paper, captioned with its manual and sheet, above the
    game's own drawing of her (`chart/ships/render.ts`) on the sea, in her paint on the day her figures are for.
    Its badge says how she is drawn: "Traced from the plan", "Drawn from the written record" (the four carriers no
    plan was found for) or "Generated likeness". With no plan the plan's place says why.
  - "Wipe" (classes with a tracing in `art/plans/traced/`): the plan laid in her own space by the tracer's fit of
    it (`toShip`), and her drawing over it from a line dragged across, so each turret and funnel lies on the plan's.
  - "Figures" (size, speed and endurance, below decks, aircraft, submerged, what she carries), "Armour" as bars to
    the thickest plate in the game, "Armament", "Ships of the class" (commissioned, fate, how and when), "Rebuilt as
    this class", "History and notes" (the class's notes and the plan's full source) and "Sources".
- **A kind of small craft:** its figures, armament, notes and sources; no picture, as the chart draws small craft
  only as flotillas.
- **Plans** are found from `art/plans/README.md`'s table: a class's plan is the row whose "(plan)" file begins with
  the name of her record, or of a class sharing it, or whose row names her class. A new plan shows once its row is
  there. Plans are fetched one by one as they are shown (37 MB between them in the build).

## The panel frame (11 December 2026)

The user's call, 11 December 2026: "I want all of those panels to look good, work tidily, and just be fairly clean";
then, of the mockups, "some of them are a little tight" and the dividers between sections "aren't clear enough".

- **One frame** (`src/ui/panels/PanelFrame.tsx`) for every panel at the chart's top right: a task force's card and
  the ship, base, contact, "Intelligence" and "War" panels. It is 380 pixels wide (300 before) and never taller than
  the chart: its body scrolls, its header and foot stay put.
  - **Header:** the title, a line under it saying what it is, the way back above it where there is one (a ship's
    task force), the staff mark, and "Close" (a cross, named on hover), which clears the selection.
  - **Tiles:** the two to four figures looked at most, each under its name with a few words below where they help.
  - **Tabs:** a panel with more than one section shows one at a time. They are words, not icons (my call).
  - **Body:** a heading is a band from edge to edge, so the end of one section and the start of the next are plain.
  - **Foot:** the panel's own action, always in reach.
- **Ship:** her type and class under her name; her picture from above as the chart draws her
  (`src/ui/symbols/ShipPicture.tsx`); "Course", "Speed" and "Fuel"; tabs "Conn", "Armament", "Damage control" and, on
  a carrier, "Flight deck". She opens on "Conn" in action, on a carrier's "Flight deck" out of it, and on "Damage
  control" otherwise (my call).
- **Base:** its holder and position under its name; "Ships" (with how many are laid up), "Aircraft" (those ready)
  and "Airfield"; tabs "Ships", "Air operations" (where the side has aircraft there), "Stocks" (oil, supplies,
  merchant ships and small craft) and "Garrison". "Name" and "Form task force" are the foot of "Ships". A ship laid
  up for a reason longer than a line shows "Laid up; fit for sea" and the day, the reason opening under it. An
  enemy's base has no tabs.
- **Contact:** how well it is known and when it was last seen under its name; "Strength", "Course" and "Speed".
- **"War"** has "Against history" first; **"Intelligence"** has "Contacts", "In contact" and "Ships lost" as tiles.

## Alerts at the bottom left (11 December 2026)

The user's call, 11 December 2026: "the notifications being top center is really bad", then "Okay, alerts bottom
left."

- **Where:** a stack 340 pixels wide at the chart's bottom left (`src/ui/shell/Alerts.tsx`), the latest lowest (but for
  a card holding the clock, lowest of all), four at most with "N more" and "Dismiss all" above them. Where the chart has no room for them it scrolls, the latest in view and
  "Dismiss all" always in reach (23 December 2026). It stands on whatever is open across the foot of the chart, a
  task force's sheet or the open message log, never over it.
- **A card:** the mark of its weight (as in the message log), its kind, the time, then what happened. A bell, "What
  these do", opens "For these:" with the four choices; a cross is "Dismiss". Under them "Go to" and, while it holds the clock,
  "Resume at 1 hr a second" (named "Dismiss and resume"). One that stopped the clock is edged in brass.
- **An order refused** ("Order refused" and the reason) is the last card of the same stack, in place of the banner
  at the top centre (my call: it was the other notice there).
- **The war has stopped** (22 December 2026; Claude's calls). An error in the simulation stops the war it happened in,
  as it may be half way through a tick. A card at the foot of the stack says so, with "Load game"; it has no
  "Dismiss", and stays until another war is loaded or begun. The clock's strip and "Save game" are dimmed in their
  places with the reason, orders are refused with it, and nothing of that war is saved from then on. The error itself
  is in the browser's console.
- **The game that can't be loaded:** where the land or the game's data doesn't arrive, a page says so in place of
  "Loading the chart…", with "Try again". A new war that can't be set up says so too, and the war in progress is as
  it was.

## Damage control as rebuilt (11 December 2026)

The user's call, 11 December 2026: "it would be nice if the compartments were wrapped in a rough ship outline of
some kind"; "we can go a bit bigger if that's what's appropriate"; of the systems, "the numbers are redundant. Maybe
just have better ways to indicate than just the dots"; and of a side view above the waterline, "We don't actually
have data to do that well".

- **Her spaces inside her outline** (`HullPlan` in `src/ui/panels/DamageControl.tsx`): two plans from above, bow to
  the right as her picture has her, port uppermost, the sections numbered from the bow. The outline is her class's
  own waterline (the record the chart draws her from), drawn broader than life so a space is large enough to read.
  - "Above the waterline": one space to a section, which is all the simulation holds there, with her main turrets
    (and a carrier's flight deck) drawn over them from her outline. No side view: there is no data for one.
  - "Below the waterline": port, centre and starboard rows in a ship wide enough to have them, one row otherwise.
  - A space is tinted by what it is (machinery, magazine, fuel, hangar), filled blue as it floods, orange as it
    burns, edged red where it is open to the sea and dashed where it was flooded on purpose. Pointing at one says
    what it is and its state.
- **Figures:** "List", "Trim" and "Buoyancy" as tiles; "Water aboard", "Hits", "Casualties" and "Best speed" under
  the plans.
- **"Steam, power and systems":** a row for each group, a numbered block for each system: green while it works,
  amber out of action, red and struck through destroyed. Pointing at one names it. What the losses have taken with
  them is said in words above.
- **"Repair parties":** each party's task and place, or one line when all are standing by.
- **"As it happened":** her log, the latest first.
- **A decision waiting** is pinned under the ship panel's tiles whichever tab is open, in a brass-edged box: the
  reason, the time left, "Not now" and the order itself.
- **What the rebuilt damage adds** (22 December 2026, `damage-design.md` section 7, step 9): a space holed above the
  waterline is edged with yellow dashes, and the legend names it "Holed above the water". Under the figures are
  "Hull" ("Sound", "Strained", "Bow lost", "Stern lost"), "Petrol system" for a ship that carries it ("Sound" till
  she is hit, then "In use", "Secured", "Purged" or "Burnt out", with "petrol vapour in the ship"), "Fire-fighting
  water" (all that has been put into her, not what is left) and "Aboard" ("Her company", "Salvage party", "No one").
  Each is always there, so none moves the rest. There is no "Hull broken", as the design had it: a ship whose hull
  breaks has sunk. The new decision's button is "Take off all but a salvage party". An enemy's ship shows nothing
  more than before. The larger view has them as a second row of tiles.
- **Messages:** a lost end, a petrol explosion and a salvage party left aboard are told to her own side as "Ship
  badly damaged" (`damageReport`), urgent like a hit.
- **"Larger view"** opens a sheet over the chart (my call, over a full screen: the chart and her panel stay in
  sight): all seven figures as tiles, the two plans the sheet's whole width with each space's kind written in it where
  her side leaves room, then her log beside her systems and parties. On a wide screen (a sheet of 1,100 px) the systems
  go beside the plans; on a narrow one (640 px, as at 1100 by 680) all is one column with the plans first. A decision
  waiting stays at the foot of the sheet however far it is scrolled, so it moves nothing. "Close" shuts it.

## Sheets, air operations and the message log as rebuilt (11 December 2026)

The user's call, 11 December 2026: "I also intended for this to include the bottom panels"; "AirOps, can we find a
way to put the little aircraft icons in there?"

- **"Flight deck"** (the user's call, 11 December 2026: "Compared to the real ship images that we now have, the flight
  deck diagram is hilariously bad"): the aircraft are drawn on the carrier's own picture from above, her deck clear
  of the chart's parked aircraft (`ShipPicture`'s `bare`): spotted and ready aft, on the lifts amidships, just down
  forward, taking off at the bow; the landing circle astern of her and those in the air ahead, over the sea; her
  hangar opened out beneath her. Where on her deck each stands is a share of her length, not her own lifts and
  arrester wires, which the view doesn't carry.
- An empty deck is dimmed (the user's call: "fade it out when it's blank ... as if it's like night"): her picture
  darkens when nothing is spotted, on a lift, just down or taking off.
- **An arrival is told** with an enemy near as with none (24 December 2026): the route's last point is reached in an
  action too, and its side is told then, once.
- **Arriving off a port** (the user's call, 11 December 2026: "When they reach a destination they have to be manually
  entered into port. That doesn't seem great ... even if it's just a check with a pop-up"): the alert that a task
  force has reached the end of its route carries "Enter port at {port}" when it lies off one it can enter, which
  takes it in and clears the alert. It is still the player's choice: a force is not taken in unasked.
- **"Ship gallery"** in the top bar opens the gallery as a window over the war, which stays as it was beneath;
  "Close", Escape or a click outside closes it. The setup screen still opens it full screen, from one large button
  (the user's call, 11 December 2026: "Something nice, like a big button"): a carrier, a battleship, two cruisers and
  a destroyer in line ahead, to one scale, over "Open the ship gallery" and nothing more (the user's call: it
  "doesn't need the description"). Since 12 December 2026 it fills the front page's slot under "Ship gallery". The top bar's icon is a recognition plate: Nagato over
  Enterprise, from their traced silhouettes.
- **A sheet's header** is a band like a panel's: the function, the task force's name after it, and "Close" as a
  cross. A sheet is up to 440 pixels tall (360 before).
- **"Air operations"** (`src/ui/panels/AirOperations.tsx`), on a sheet and in a base's tab:
  - Where a force has more than one ship with aircraft, a button for each ("Ships and airfields") with its aircraft
    ready and the staff mark; the one chosen is shown. On a sheet 900 pixels wide or more they run down the left,
    otherwise across the top; in a base's tab everything is one column.
  - The chosen ship's squadrons, each type with the aircraft icon of its role, then every aircraft ready drawn as
    its icon (120 at most, the rest counted), "Staff runs air operations" and "Fighters aloft", and "Flights".
  - "Staff runs air operations" is a switch wearing the staff mark beside the ship's name (`StaffToggle`, the user's
    call, 11 December 2026: "Instead of just a checkbox we do do that as a toggle"), as are the three under "Left to
    the staff" in the forces list. It is the same size on or off; each ship's button keeps room for the mark; and
    "Fighters aloft" stays in its place, disabled while the staff has it. Nothing moves when it is switched
    (`CLAUDE.md`, "A switch never moves what is round it").
  - "Turn into the wind" (15 December 2026, `doc/simulation/air.md`, "Into the wind"), under "Fighters aloft" for a
    task force with a carrier: a track-and-knob switch, on for Automatic and off for Hold course, the same size
    either way, with a tooltip saying what each does. Under it a line always kept: the wind over the deck and what
    launching and landing want; while the force runs into the wind, its course and speed; where a deck is held up,
    how ("each aircraft takes twice as long", "too little to launch on") and "Why?" with the reason, in amber.
  - The force's card says "Into the wind for flight operations, 090° at 22 knots: its route waits until its carriers
    are done." while it runs, and its speed tile gives that speed with "into the wind" and the course.
  - "Staff runs all air operations", which reads "The staff flies all of them" (24 December 2026: it was "All ships", and
    looked like the first of the ships' tabs), heads the ships' buttons where a force has more than one (the user's call, 11
    December 2026: "a master toggle: it on or off for the entire fleet"): on when every ship's is, and switching it
    sets them all.
  - It is the same from ship to ship (the user's call): the ships' buttons are one width, the squadron table's
    columns are set widths, and the sheet is one height however many squadrons she has.
  - "Search", "Strike" and "Transfer", one at a time, with no heading over them (the user's call: "It's kind of
    obvious what they are"). All three are laid out one over another, so the box is the largest's size whichever
    is shown. One nothing here could carry out now keeps its tab, disabled, with the reason on hover. They are for the whole force's squadrons, whichever
    ship is chosen (my call: a strike is sent from several carriers at once).
- **The other sheets** ("Orders", "Flight deck", "Ships", "Supply", "Conditions") keep their contents under the new
  header (my call, without a mockup round).
- **Messages:** the strip shows a group's unread count only when it has some ("Air 2 unread"). "All messages" opens
  a panel across the foot of the chart, short of the panels at its right and one height whatever it is narrowed to (24
  December 2026), with its own header ("Messages", the groups, "Close messages"), each day a
  band, and the staff mark at the right of a message about the staff's forces.

## The forces list folds to a rail (11 December 2026)

The user's call, 11 December 2026: "I'm wondering if there's a contextual way we can hide the left panel. Open to
ideas there." How it folds is my call, offered as the recommendation and built on "build them".

- The chart never changes size or place for it (the user's call, 11 December 2026: the fold "affects the display of
  the map view when clicking on items. It should not do that"): only the rail's 46 pixels are set aside, and the
  open list lies over the chart's left edge. The chart's buttons, the alerts, a sheet and the open message log move
  clear of the open list.
- Choosing something on the chart (a task force, base, contact or ship), or from a message or alert, folds the list
  to a rail 46 pixels wide: "Show forces", and the counts of task forces at sea and of ports with ships.
- It comes back when the selection is closed, or from "Show forces", after which it stays until the next thing is
  chosen on the chart. Choosing from the list itself never folds it.
- "Keep the list open" (a pin beside the search) keeps it open whatever is selected; the browser remembers it
  (`kantai-kessen.forces`). "Hide forces" beside it folds the list by hand, whether or not anything is selected and
  pinned or not, and it stays a rail through selections until "Show forces" (the user's report, 12 December 2026:
  "The hide forces box doesn't work", when it did nothing with nothing selected or the list pinned). Hiding leaves
  the pin as it was, so "Show forces" brings the list back kept open if it was.
- The browser tests run with it kept open (`playwright.config.ts`), and one test unpins it.

## The forces list sorted by kind (12 December 2026)

The user approved the arrangement in a mockup ("list A"), in place of one list of task forces and the staff's lists
apart (`src/ui/shell/ForcesTree.tsx`, the grouping in `src/ui/shell/forceGroups.ts`).

- The task forces at sea are in groups, in this order, each a list that can be closed, with its count, open as the
  war opens, and left out when it has nothing in it: "Carrier forces", "Surface forces", "Convoys and escorts",
  "Submarines", "Home trade". Then "Air groups", "Ships in port" and "Outside the theatre" (closed until wanted, as before).
  - "Carrier forces": a task force with an aircraft carrier of any size (fleet, light or escort; a seaplane carrier
    doesn't count, my call).
  - "Submarines": a force of submarines only.
  - "Convoys and escorts": a convoy the staff runs, or a force with transports, cargo ships or tankers in it.
  - "Home trade" (23 December 2026, my call): voyages of the home islands' trade, 70 or more of them for Japan. It is last, and closed as the
    war opens, so that they don't bury the convoys.
  - A convoy sheltering from a typhoon says so in its panel's Cargo section: "Sheltering: Lying at Shanghai till a typhoon has passed".
  - "Surface forces": every other.
  - A force that fits more than one goes to the first it fits of carriers, submarines only, convoys and escorts,
    surface (my call): a carrier escorting a convoy is a carrier force.
- The staff's forces sit in the same groups as the player's, each with the staff mark after its name. There are no
  lists of the staff's own.
- A task force of one ship is her title alone; the force's own name isn't written after it. A search still finds her
  by the force's name.
- "Air groups": one row for each of the side's bases with aircraft, by name: the base's name, and under it its
  aircraft by role, each role's count the strength of its squadrons there ("Fighters 24 · Dive bombers 18 ·
  Flying boats 12"; fighters, then dive, torpedo and level bombers, then flying boats and floatplanes). A carrier's
  aircraft are with her force, not here. Choosing a row selects the base, as choosing it under "Ships in port" does,
  and opens its panel on "Air operations". A search finds a row by the base's name, a role or an aircraft's name.
- Within a group the rows are by name. Search, the rail, pinning, selection, the "Out of fuel" note and the ship
  type pictures are as they were; the rail's count of task forces at sea counts the staff's forces too.

## Who runs the fleet (24 December 2026)

Group 2 of `playability-fixes.md`, approved by the user on 24 December 2026 ("Yeah, let's follow your rec and just keep
going until it's all done"). The aim is theirs: "Just want it all to be very natural and easy to figure out how to
play" and "I don't want a lot of games to be too pushy". The setting they were shown and approved: a war opens with
nobody flying a player's carriers' aircraft, and the card says so, with one button that leaves them to the staff.
What isn't put down to the user below is Claude's call.

- **As a war opens** the form asks "Fleet" after "Start date" and "Side" (`setup/WarChoice.tsx`): "You run it" (ships
  wait in port), chosen to begin with, or "The staff runs it" (it sails the fleet and flies its aircraft). It opens
  the same war with "Fleet operations" on (`src/worker/openWar.ts`). The front page's plate is 268 pixels high for it, on every tab.
- **In the war** the same two keys stand at the foot of the forces list whatever it is scrolled to
  (`shell/FleetKeys.tsx`), with a line that says what the choice means and "Left to the staff: 2 of 6", which goes to
  the six switches. It is the one setting, "Fleet operations", in two places. The rail has the two keys small.
- **Awaiting orders.** A force of the player's at sea with no route, mission, patrol, landing, men coming off, bombardment or cargo
  work, that isn't waiting on a question about a ship, awaits orders: worked out in the view (`awaitsOrders`,
  `src/sim/view.ts`) and kept nowhere. Its diamond on the chart is filled amber, its row in the list has the same
  mark at the right, and its card says "Awaiting orders". A key under the search counts them and shows only them; the
  rail counts them too. Nothing alerts. The mark's room is kept on every row and card, so nothing moves.
- **Who flies its aircraft.** The card of a force with aircraft says how many fighters are up (in the warning colour when
  none is), and that nobody, the staff or the player flies its aircraft (`panels/forceAir.ts`): the staff only where it has every
  ship of the force with aircraft, the player where a patrol is ordered or a flight of the player's own is out. "Leave
  them to the staff" and "Fly them yourself" set every ship at once. A force with no fighters is told of its aircraft.
  In "Air operations" the switch for them all is "The staff flies all of them", which was "All ships".
- The Admirals panel names a force of one ship as the list and the chart do, by her title.

## Giving a force its destination (24 December 2026)

Group 4 of `playability-fixes.md`, approved by the user with the rest on 24 December 2026. The settings they were shown
and approved: carriers sent to an enemy base stop 170 nmi off and other warships 25, with "Go right in"; landings and
bombardments go right in. Not built, as recommended to them: "Stay here", and "Go into port on arrival". The rest is Claude's call.

- **"Set destination"** is on every force's card, a lone ship's too. Pressed it stays lit, the pointer is a cross over the
  chart, the line under the name says "Click the chart where it is to go, or a base on it. Esc cancels." (on a lone
  ship's card the line under the button says it), and the next click is the destination. Esc, the button again, the
  ruler, or choosing anything else gives it up. A drag still moves the chart and sets nothing. A right-click does what it always did.
- **A base is named**: "To Hilo, 214 nmi, arrives ...", "To 170 nmi off Wake Island, ...". A point at sea stays a position. The
  name is worked out from where the route ends (`src/ui/intel/bound.ts`); nothing of it is kept in the war.
- **Off an enemy base** (`SetRoute`'s `base` and `rightIn`; `src/sim/logistics/standOff.ts`): a force with carriers stops
  170 nmi short along its way, the distance the staff raids from; other warships 25, the distance it covers a landing from and past the
  longest coast gun. One already nearer stands out to it. With troops or supplies aboard it goes right in. The card
  says "Stops 170 nmi off Wake Island: striking distance, clear of its guns." with "Go right in", and then "Goes right
  in to Wake Island." with "Stop 170 nmi off".
- **A force already ordered to land at a base, or to bombard it, keeps that order** when it is sent to the same base.
- **Where it stands**: "Set destination", what is said of the way, and who flies its aircraft come straight after the function
  buttons, above its admiral and its notes, so nothing that comes and goes with the force's state moves them.
- **The enemy's bombers**: under "Set destination", "Within reach of bombers from Palau and 2 others (690 nmi) for the first 1 day
  14 hours at 13 knots.", for the part of the way inside the reach the chart draws (`enemyAir`), which is all it goes by.
- **"Return to base" sails at once** and not on the next hour (`ai.md`).
- The name's line keeps two lines' room and what is under "Set destination" four; in "Orders" the destination's figures stand as
  dashes until there is one, and "Clear route" is dimmed: nothing moves.

## The bases together (24 December 2026)

Group 6 of `playability-fixes.md`, approved by the user with the rest on 24 December 2026. How it is laid out is Claude's call.

- **"Bases"**, a section of the forces list under "Ships in port", closed until it is opened, has every base of the side's by
  name (`shell/BasesSection.tsx`): its oil as a share of its tanks, how long its supplies last at what is used of them now, its men,
  how many men the merchant ships lying there lift, and its aircraft, each only where there is any
  (`shell/ownBases.ts`). Oil under a quarter and supplies under 30 days are in the warning colour. A row opens the base's panel.
- Four keys over it, each with its count: "All", "Running short" (the shortest first), "Troops", "Transports". The rows
  keep a screen's height under the keys, so the keys stay where they are when one leaves few rows.
- **The list's search finds any base by name.** The enemy's are in a section of their own, "Enemy bases", there only while
  searching.

## Landings (24 December 2026)

Group 5 of `playability-fixes.md`, approved by the user with the rest on 24 December 2026, as its mockup draws it. What
goes beyond the mockup is Claude's call.

- **The landing block** (`panels/LandingBlock.tsx`, its words in `panels/landingWords.ts`) is on the card of a force with
  men aboard, of one lying off men of its side's who are fighting ashore, and of one taking men off (`taskForce.landingParty`).
  It says how many men are aboard and the room for them; what is believed of the enemy there, how that is known and how
  old it is; "Land troops at ..." and "Take the men off" (pressed again to leave off); the order to those ashore as three
  keys, "Attack", "Hold" and "Leave to the staff"; and how it stands, with the days the men's stores will last. An
  order that waits for the day's reckoning is said to: "They attack from 00:00 GMT, as ordered."
- **Nothing in it moves.** Each line keeps three lines' room, and what can't be done yet is dimmed in its place with why.
- **The base's own panel has the same block** where the side has men in a fight there or a force with men lies off, with that
  force's name as the way to it; with no force there, the two buttons are dimmed and the keys still work. The base's
  name in the force's block opens the base, which its force covers on the chart.
- **The arrival's card** has "Land troops at ..." first when the force can land there now.
- **"To land here",** closed until it is opened, is last on an enemy base's panel (`panels/LandHere.tsx`): the three
  nearest of the side's bases with 500 men or more and the three nearest with transports, each with how far off it is, its men and
  how many men its transports carry; and the three nearest of the player's forces with men aboard, each with "Send here", which sets the base as
  its destination. A base opened from it leaves the chart where it is, so "Set destination" can be answered on the
  target still in view.
- The loading form says after each class of merchant ship how many men one carries ("860 men each"). A force lying off an enemy
  base with nowhere to go says so under its name, "Lying off Guadalcanal (Lunga Point).", and then "Landing at Guadalcanal." or "Taking men off at Guadalcanal."
- A base taken while the men are still going in keeps its name and its men in the block until the landing is over.
- **Played through** on 24 December 2026, June 1942, the Allies, Guadalcanal, from the setup screen to the order to land: 25 clicks with
  Sydney's own division, 36 with the ships taken from Sydney to Nouméa for the division there. Eight of the 36 set the clock
  going again or stopped it.

## Flags (11 December 2026)

The user's call, 11 December 2026: "Something I want to introduce in general is to have an Allies versus Japanese
flag. For Japan it should be the Rising Sun flag, like the naval ensign of World War II, with all the rays and
everything. For the Allies, to be fair, it probably should be a US flag but I'm open to other options".

- `src/ui/symbols/Flag.tsx` draws them, every one 60 by 40 so they line up in a list: the Rising Sun ensign (the sun
  set towards the hoist, sixteen rays), the United States' flag of the war (48 stars, six rows of eight), the White
  Ensign and the Netherlands' flag.
- A side's flag (`SIDE_FLAGS`): Japan the ensign, the Allies the United States' flag. It flies beside "Side" on the
  new war form, changing with the choice.
- The side the player commands flies its flag in the top bar, before the clock, and in the "War" panel's header;
  the "Intelligence" panel's header flies the enemy's (the user's call, 11 December 2026). In a panel it sits in the
  header's `mark` slot, beside "Close". At a 1440-pixel window the bar still has about 80 pixels to spare with it.
- The chart's fleet bases fly their navy's flag, and its other bases have their side's badge ("Bases" at the top of
  this file).
- A navy's flag (`NAVY_FLAGS`) is the ensign its ships flew: Australia's and New Zealand's ships flew the White
  Ensign through the war (my call, from the record).
- **The gallery's navy filter:** each navy's button has its flag before its name (the user's call). The name stays,
  as three navies flew the White Ensign.
- **The gallery's list:** each row is one line (the user's call: "trim these down to a single line"; the flag needs
  no navy's name beside it): her picture, her navy's flag, her name, and for a class of more than one ship its count
  at the right ("×11"). The list is 380 pixels wide (300 before; the user's call: "extend the width slightly"), and a name still too long for
  the line is cut with an ellipsis, shown whole on hover. No "rebuilt from". Where its picture came from is no longer said in the list (the user's call:
  "I don't need to care ... in the list at least, where the images come from"); the class's own page still says.

## A task force of one ship (11 December 2026)

The user's call, 11 December 2026: single-ship task forces "should probably command just like they're a single ship
rather than using the task force interface. It doesn't make sense to have to click into the ship to see its details";
option B of the mockup ("Implement B").

- Selecting a task force of one ship opens her own panel in place of the force's card: her name, class and picture,
  the force's name after her class where it differs from hers, and no way back, as there is no card behind her.
- Under her tiles: the three functions that still open as sheets ("Air operations", "Supply", "Conditions"), then
  "Set destination" and who flies her aircraft, then the force's warnings, "Enter port at {port}" and "Join {force}". "Orders" and "Flight deck" are her tabs, and
  there are no ships to list.
- Her tabs: "Orders" first (mission, speed, destination, and a convoy's, landing's or patrol's orders), then "Conn",
  "Armament", "Damage control" and a carrier's "Flight deck". She opens on "Orders", or on "Conn" in action (my
  call, offered with B).
- It is how she is shown only: she is still a task force in the simulation, so orders, saves and the staff are as
  they were. When a second ship joins, the force's card is back (`TaskForcePanel`'s `lone`, `ShipPanel`'s `lone`).
- She is her own title everywhere the force would be named (the user's call, 11 December 2026): on the chart
  ("USS Argonaut", not the force's name), and in the forces list, where since 12 December 2026 her title stands
  alone, the force's name no longer after it ("The forces list sorted by kind"). The list sorts by what it shows
  (`forceTitle` in `src/ui/panels/ShipList.tsx`), and a search finds her by the force's name as well as her own.
- Her "Supply" sheet gives her fuel as a bare percentage, not "in the lowest ship".

## The chart's layers (12 December 2026)

Built from the layer mockups (search sectors, range rings, lost contacts, the soft weather, the ruler and the
Layers panel). Each is drawn true on the sphere, on the flat chart and the globe and through the morph between them.

- **Layers:** an icon button beside "Weather" opens "Show on the chart", a panel of switches in this order:
  "Bases", "Your forces and routes", "Small craft", "Land routes", "Contacts", "Flights and raids", "Search sectors", "Fuel range",
  "Range rings", "Weather labels", "Wind", "Clear cloud round the pointer", "Grid" and "Tropics and Equator". All start on but "Wind" (the user's call, 12 December
  2026: "can I also please get a change made so that we can toggle off and on the wind display markers? Honestly
  probably turn them off by default in the layer dialog. We should also add a toggle for the tropics and the labels on
  the rain"), and are kept with the small craft setting, which the "Small craft" button and switch share. It opens
  over the chart without moving anything, and closes on Escape or a click outside it. What a switch hides can't be
  picked on the chart. Day and night isn't in the list. "Your forces and routes" off hides the forces' markers, names
  and route, not the battle view's ships.
  - "Weather labels" and "Wind" are parts of the weather: they are drawn only while the "Weather" button is on, and
    their switches say so on hover ("Shown while the Weather button is on."). While the weather is off they can
    still be switched, with no effect until it is on again. "Weather labels" are the names on the areas of rain and
    fog ("Rain · visibility 1 nmi"); "Wind" is the wind arrows and the knots beside each. The cloud itself goes only
    with the "Weather" button.
  - "Clear cloud round the pointer" fades the cloud, its fog and its shadows to 15% within a tenth of its radius from
    the pointer, coming back gently across the rest, so what is under the weather can be seen without switching it
    off and on (the user, 13 December 2026: "What if there was an option whereby we could severely fade out the
    weather in a radius around the mouse cursor to see what's under it easily without wanting to constantly flip
    weather off and on?", "This should have a toggle", "But kind of be the default"; then "the edge needs to be a bit
    wider so it's less sharp", "We need a slider for size and it needs a toggle for this behavior because some people
    aren't going to want it"; then "Maybe make it a stepped slider as well rather than free. Give it four or five
    steps", with the largest brought down; then "as we zoom in, we basically make the radius relative to the zoom.
    The further in we're zoomed, the larger the map-hiding weather radius is. Also I feel like the edges need to be a
    little softer and we should have a toggle for the map weather-hider capability. It should be with the weather
    toggle"). It is a part of the weather like the two above, and starts on.
    - Its button, a cloud with a clearing cut in it and the pointer, is beside the "Weather" button and is the same
      setting as its switch in the panel, as "Small craft" is; it is dimmed in its place while the weather is off.
    - Under its switch, "Size" is a slider for its radius in five steps, 80, 120, 160, 200 and 240 pixels, 160 to
      start; it is dimmed while the clearing or the weather is off, and keeps its place.
    - The radius on the screen is that size with the whole globe in view, half as large again at a zoom of 100 and
      twice at 1,000 and closer, growing smoothly with the zoom's logarithm between. It is the same on the globe, the
      flat chart and through the morph. The weather's words and arrows, the ships and the night are not faded.
    - It follows the pointer over the panels and buttons on the chart as well, as if the pointer were on the chart
      there ("The effect shouldn't go away when we're over UI as well, just because it looks weird jittering off and
      on"), and stays where the pointer last was when it leaves the window.
    - While it is on, a move of the pointer draws the chart again, at most once a frame, laying down the terrain and
      the cloud as they were kept (`globeGl.ts`) with the clearing in its new place; with it off, or the weather off,
      a move redraws only the position's readout.
  - "Tropics and Equator" is the dashed Tropic of Cancer, Equator and Tropic of Capricorn and their names. It is
    apart from "Grid": either can be shown without the other.
- **Weather button:** weather isn't in the panel (the user's call, 12 December 2026): it has its own toggle button,
  "Weather", between "Small craft" and "Layers", a cloud with rain falling from it (`FunctionIcon`'s `weather`, a
  cousin of a task force's "Conditions" sun and cloud). Like "Small craft" it looks pressed while the weather is
  shown, starts on, is kept with the other layers, and changes only its own look when pressed.
- **Search sectors:** each of the side's air searches, ordered or flown, as an amber wedge from its home out to its
  range between its bearings, lightly filled, with a faint line along each aircraft's leg and the part its aircraft
  have reached so far brighter; "{home} search · {range} nmi · {n} aircraft". A task force's moves with it. A search
  keeps its sector on each aircraft once it splits into them (`Flight.sector`); the state's shape changed, so
  `STATE_FORMAT` is 13 and saves from 12 are refused. An aircraft past the end of its leg out counts as having
  reached the whole range. All the sectors are filled together, so where several lie over one another the sea is no
  darker than under one (24 December 2026): filled one by one, a few searches of the whole circle from one force made a
  solid disc with the ships lost under it.
- **Fuel range** (its own switch, "Fuel range", on to start; 13 December 2026): how far the selected task force's
  shortest-legged ship can steam at its present speed, a pale green dotted ring, "Fuel range {n} nmi at {k}
  knots". None in port or while stopped.
- **Fuel at sea (13 December 2026).** On the task force's card: a ship running dry ("{ship} will run dry in about
  {n} hours. Unanswered by {time} GMT, the staff will leave her with an escort to wait for oil.") with a button for
  each answer open ("Slow to 12 knots and fuel her from {ship}", "Tow her with {ship} at 8 knots", "Leave her with
  {ship} to wait for oil"); ships in tow; "Waiting for oil"; a rendezvous ("To meet {force} for oil at
  {position}.", "Fuelling from {force} under way.") with "Cancel rendezvous"; and each hour's fuelling ("Fuelling at
  sea: {n} tons this hour from {ship}.") or why there was none ("No fuelling at sea in this weather: wind {n}
  knots, sea state {n}.", or at this speed, or in action). On the "Orders" sheet: the warning when the force can't
  get there at its speed, with "Slow to {n} knots" and "Meet {force} for oil" (or "Send an oiler from {base}");
  "Meet for oil" with a choice of the side's oiler forces at sea and "Meet"; for an oiler force, "Wait at the
  destination to fuel a force"; and the nearest place to fuel. An order taken with a warning shows a card
  "Order given: short of fuel" in the alerts. The alerts "Ship running dry" (stops the clock as installed, for the
  player's own forces) and "Task force short of fuel" (Movement) carry the same buttons.
- **A damaged ship in port (24 December 2026).** In her base's ship list, under her class: "Could be patched by {day}, for {n} knots" ("to go in tow" for one that
  can't steam), with the switch "Patch her", as bright as any live button. Once that is ordered the words are "Patched for passage by {day}, {n} knots", in the same room, the switch says "Mend her here", which gives
  her back to the yard, and the line under it "Being patched for passage; fit for sea {day}". The switch keeps its place and size either way; the words wrap in a column of their own. Where she can't be patched it is dimmed, with why in place of
  the words. When she is ready an alert says "Patched for passage", with her speed; she can then be formed into a task force, and one that can't steam only with a ship to tow her.
- **A disabled ship (22 December 2026; four choices, 23 December).** On the card of the force lying by her: "{ship} lies
  disabled. Unanswered by {time} GMT, the staff will decide."; then what is known of the enemy ("Enemy warships 45 nmi off, seen 30 min
  ago: they could be here in 55 min."); then four buttons, always the same four in the same places, "Tow her", "Stand by her", "Sink her" and "Leave her",
  each with a line beside it: the ship that would tow her, the port and the hours; the torpedoes it would take of those there are, the minutes, and
  that she may not sink; and "The enemy could be here first" where he could. A choice that can't be made is greyed with why in place of its line.
  Stood by, she is asked about again only when something changes: a tow can be had, the enemy is nearer, or she is hit (24 December 2026).
  While she is being sunk the card counts what has been fired, and she can still be left. The alert "Ship disabled" has a button for
  each choice that can be made, with its cost ("Sink her: 4 torpedoes, 45 min"). The rules are in `doc/simulation/damage.md`, "Ships disabled".
- **Range rings:** the selected task force's or base's strike radius (amber dashed, "Strike radius {n} nmi": the
  longest radius among its striking squadrons) and radar (pale blue dotted, "Radar {n} nmi"); a base with fighters
  and no strikers shows "Fighter radius {n} nmi" instead. A ring with nothing behind it is left out. The enemy's
  airfields are one red area, very lightly filled, with only its outer edge dashed and a ring named
  "{base} bombers {n} nmi" where its southern edge falls on that edge. Fog of war: the view gives the side only the
  enemy bases with a land strip when the war opened and one figure for all of them, the longest radius of the enemy's
  land-based bomber types in service on the date (850 nmi for Japan's G4M1 in December 1941), never what any field
  holds. In the battle view the selected ship's main guns' reach, or the force's longest, is ringed in pale cream
  ("Main guns {n} nmi").
- **Lost contacts:** with a course and speed reported, a dotted line to where she would be had she held them, a cross
  there and a dashed, lightly filled red fan 45 degrees either side of that course, out to a third more than her
  speed for the time since she was seen; with none, a dashed circle at 20 knots. Both grow with time. Her label keeps
  its age and gains a second line: "course 110°, 22 knots" or "within 540 nmi".
- **Weather:** cloud as it is seen from orbit (the user's call, 13 December 2026: the haze "doesn't look like real
  weather"; they want clouds "more realistic, as if we're seeing them from orbit"), drawn by the graphics card on the
  globe, through the morph and on the flat chart alike (`src/ui/chart/cloudGl.ts`, `cloudMaths.ts`), in place of the
  pale haze before it.
  - **It doesn't lie.** The weather decides where cloud is and how much of the sky it covers; the shader decides only
    what it looks like. Each place's cloud figure is a threshold on a noise spread evenly from 0 to 1, so an area of
    half cover is half filled with cloud, clear sky is never drawn and overcast always is. Where the noise's finer
    detail is smaller than a few pixels the place is drawn at its expected cover instead, so the share holds at every
    zoom. Bright cores only where it rains; fog only where there is fog, a flat grey sheet on the sea and never on
    land. `cloudMaths.ts` holds the same maths in TypeScript, and its tests hold the picture to the war's weather:
    every 10° box within 0.15 of its mean cloud, 6° boxes within 0.06 on the whole, no lean either way, an even sky of
    any kind within 0.04 of its figure, clear clear and overcast covered, at every zoom.
  - **Its look** (the user's call, 13 December 2026, on a study against photographs from orbit: "Yeah, adjusted looks
    better"): three textures, each a normal score, mixed by kind as the weather names it
    (`doc/simulation/weather.md`), so the mix is a normal score again and its threshold still the weather's cover:
    smooth lumps (octaves of value noise bent by a smooth warp), cells (the distance to the nearest of a scatter of
    points, made even by its own distribution) and streaks along the wind. Trade cumulus and the cumulus behind fronts
    are puffs at the cells' centres, varying in size over a few cells, and the showers in a low's cold air behind its
    front open cells (rings of cloud round clear centres, from the cells' walls, where the weather says the cold
    sector's air lies); a deck (a front's shield, the stratus off the Americas' west coasts) is a sheet cracked along
    the cells' walls and streaked along the wind, so its edges fray the right way; convective cloud in the ITCZ, the
    monsoon and squalls is heaped lumps with bright cores where it rains; cirrus is drawn out along the wind ahead of
    a front. A tropical storm's cloud is two spiral arms that widen outwards (anticlockwise in the north, clockwise in
    the south), streaked along the spiral, round a solid core wherever the weather says overcast, and a small clear
    eye at typhoon strength with its wall a little shaded; the view carries each storm's place and size, so it is
    drawn sharp, not from the one-degree grid. A low's cold front is drawn the same way: the grid leaves its band out,
    and the shader works it out at each pixel from the lows (their places moved along between the hours), adding it
    over the rest as the war does, so the band is drawn finer than the grid where the war has it: an arc growing out
    of the comma's head, tapering and breaking into clumps towards its tail, drawn with more heaped convection than a
    shield so its edges are lumpy; its dry slot behind and the comma's head are in the grid. A test holds the eye
    clear, the wall covered and the arms' cover to the weather's within 0.05. The edge between cloud and clear is
    narrow (about 0.03 of the noise's range close in, wider zoomed out as the cells near a pixel), and detail goes
    down to about three pixels: puffs show from about six pixels apart, so zoomed out the cloud is a mass, not salt.
    Each puff is lit on its side towards the sun (or the moon by night) and thick cloud shaded where more of it stands
    that way; it throws a shadow on the sea and land, its puffs' own a little off from them; it is warm at the day's
    edge, and by night dim and grey under the moon (by its phase and height) and hardly to be seen without it, before
    the night darkens it with the sea. Thick cloud is white, thin edges and cirrus see-through. Its detail drifts with
    the wind in one layer at a time, each shown for four hours of the war and faded into the next over its last hour,
    so it never jumps or smears; the cover stays the weather's. The view carries this hour's weather and the next's,
    and the cloud changes smoothly from one to the other through the hour.
  - **Readable:** thick cloud at most 94% opaque zoomed out (`CLOUD_OPACITY`, the brief's call to put to the user,
    easy to change; it was 70%), thinning as the chart zooms in (to about a quarter of that at the battle view), so
    close in ships and coast read clearly under a hint of cloud and shadow. Where the sky is mostly clear its few
    puffs are fainter (about a third as opaque at a tenth's cover, all of it from about half), so the chart reads
    through the scatter. Everything drawn over the weather before still lies over it.
  - **No squares** (13 December 2026, after the first version showed blocky mottling zoomed out): the weather's grid
    is read on a cubic B-spline (four of the graphics card's own blends of four), smooth in value and slope, not eased
    between four points (which left a plateau on each degree that the cloud's threshold drew as a square); the
    noise's lattice is bent by its coarser octaves, and each octave of a streak by the last, so its cells never show
    as squares or rhombuses; streaks are drawn out along four fixed ways blended by the wind, not turned to each
    place's wind about the chart's origin (which swept the noise round into rings where the wind veered); a puff's
    size comes from a smooth noise, not a figure for each cell, which changed at the cells' straight walls and drew
    them; and the shading never uses the screen's derivatives, which the GPU takes over blocks of two pixels by two.
  - It is drawn at a CSS pixel's resolution (half the canvas's on a screen of two device pixels to one) and laid
    over the terrain smoothly enlarged; every field is read once an hour at the place and the two hours mixed, the
    second drift layer is drawn only while it fades in, the lighting's lumps take five octaves, and only the fronts
    that may show in the view are passed to it (`frontsInView`). The pass costs about 0.3 to 1.2 ms of the graphics
    card's time on an M4 Pro, up to about 2 ms while one layer fades into the next (it was 0.7 to 3 ms, up to 2.7 ms
    in a fade, before the cells and fronts).
  - Only the few areas of rain or fog in view that matter most (the larger and the worse to see in) are named, at
    most three and well apart, "Rain · visibility 3 nmi", and every tropical storm in view under its eye, "Typhoon ·
    135 knots" or "Tropical storm · 45 knots", written after every other name on the chart so none lies
    over a force's, a base's or a contact's ("Weather labels"). Wind arrows lie on a grid of whole degrees, about 115
    px apart, with the knots beside each ("Wind", off to start). The cloud lies under the night; its names and
    arrows lie over the night, and all of it under everything else drawn on the sea. The view carries the weather on
    a one-degree grid, made once an hour of the war.
- **Ruler:** pressed while on; Escape or the button turns it off. A drag draws a dashed great circle with marks at a
  round distance apart and a box at its middle: "1,992 nmi · 273° · 5 d 13 hr at 15 knots", at the selected task
  force's present speed, or 15 knots with none selected or it stopped. Under a day the time reads "7 hr" or "40 min".
  The last line stays until another is drawn or the ruler is turned off.
- The switches are one `Switch` (`src/ui/symbols/Switch.tsx`), which the staff's toggle now uses too.

## The chart widened to the Capes (12 December 2026)

The user's calls: east to Cape Horn ("Canal as a target and let's get Cape Horn included"), west into the Indian Ocean
to the Cape of Good Hope ("18°E, adding the Cape of Good Hope"), the north and south limits as they were, and "Treat
all of the water east of the western coast of North America as non-sailable", the approach to Cape Horn excepted.

- **Extent:** 15°E to 66°W, 70°N to 60°S (`src/sim/world/extent.ts`): chart longitude runs 15 to 294. The east edge is
  the user's 66°W, which takes in Cape Horn and the canal and leaves out the Falklands. The west edge is at 15°E, not
  18°E (the builder's call): the Cape is at 18.5°E, and an edge at 18°E would leave it almost no sea to the west.
- **Water no ship may sail** is drawn as sea, its relief and coast as anywhere else, but is land to the simulation:
  a route into it is refused ("There is no way there by sea."), as is placing a force there; nothing of the AI's goes
  there (`doc/data/sources.md`, "Water no ship may sail", has what is shut and why). Open: the Pacific, the Indian
  Ocean, the Red Sea and the Persian Gulf, the Atlantic west of the Cape of Good Hope and the approach to Cape Horn
  south of Tierra del Fuego out to the chart's edge.
- **The opening view** of the flat chart is where it was, the western Pacific from Japan to northern Australia at the zoom it had: it
  shows at most 95 degrees of longitude across, what twice closer than the whole of the narrower chart did
  (`OPENING_WIDTH` in `src/ui/chart/projection.ts`), so the wider chart doesn't open further out. The base markers'
  growth with zoom is measured from the same opening, so they are drawn as they were. Zoomed right out, the flat chart
  shows the whole width, which at the window's width is further out than before.

## The Panama Canal (12 December 2026)

The rules are `doc/simulation/canal.md`'s; what shows of them:

- **Arrivals:** a ship from the Atlantic comes onto the chart at Balboa, or at the chart's east edge south of Cape
  Horn while the canal is shut, as a force under the staff named for her ("Reinforcements for <base>" where several
  come for one base in the same hour), its mission "Returning to <base>". Her message: "<ship> has come out through
  the Panama Canal, bound for Pearl Harbor." (or "round Cape Horn").
- **Recalls:** an American ship recalled goes "<ship>, recalled" to Balboa under the staff, and "has left the
  theatre from Balboa through the Panama Canal"; round the Horn its mission reads "Leaving the theatre round Cape
  Horn."
- **Target:** a strike from a carrier or an airfield within reach of Balboa lists "Panama Canal locks" after its
  airfield and harbour, and a flight sent at them reads "on the Panama Canal locks".
- **Closed:** two message kinds in "Bases and landings": "Canal shut" (urgent) and "Canal open" (notable). Balboa's
  panel, to its holder, carries a "Panama Canal" tile after "Airfield": "Open", or "Shut" with "until about
  3 March 1943".

## The polar caps on the globe (12 December 2026)

The user's call, 12 December 2026: "I just want to go to the poles on the section of the globe that we're covering."

- **What:** on the globe only, the terrain goes on past the chart's limits to the poles, as full caps all the way
  round: north of 70°N the Arctic's land with its relief (Siberia, Alaska, the Canadian islands, Greenland) and the
  Arctic Ocean as pack ice; south of 60°S Antarctica and its ice shelves as ice, and the sea round it as pack ice.
  Scenery only: nothing sails there, no weather or base is there, the chart's limits don't move, and the flat chart
  is as it was.
- **Meeting the chart:** each cap is painted as the chart's relief is (`scripts/reliefLook.ts`), from the same
  elevations at a quarter of a degree, and the pack ice comes in over the first three degrees past the limit, so the
  cap meets the chart at 70°N and 60°S with no line. Its coast is Natural Earth's 1:50m, the chart's own at that
  scale, drawn into the picture.
- **Drawn:** each cap is one picture in a polar azimuthal equidistant projection centred on its pole
  (`src/ui/chart/poles.ts`), read by the globe's shader for every pixel past the limits, after the sea and before the
  land, so no seam runs along a meridian or the date line. It comes in with the globe through the morph, and the
  night falls on it as on the chart.

## Choosing a strike's target (12 December 2026)

The user, 12 December 2026, of the "Target" list in the Strike tab: "the target selection dropdown is fucking
terrible ... have a better control for target selection here because, as it stands, I just don't want to use it.
Maybe it needs a little pop-up map or something because it also just includes everything that's in whatever range,
not only things you can hit", and of "Order strike": "the strike button is in gold, it kind of feels like it's
toggled". Both map options were mocked up (`mockups/strike-target`); the user's choice: "I want option A. For the
buttons go with brass plate."

- **The plot (option A):** "Choose target" in the Strike tab opens a plotting board beside the order
  (`src/ui/panels/TargetPlot.tsx`), to its left, or its right where there is no room, its foot level with the
  order's. North is up and the force is at its middle, so a radius is a true circle and a bearing a straight line.
  The order stays usable beside it, so "Send" can be changed and the ring follows. It closes by its cross, Escape,
  or choosing a target.
- **On the board:** a bold amber ring for the strike's reach, with the sea beyond it darkened; a thin ring for each
  type's radius, named; each contact as the chart's diamond (solid while held, dashed once lost), with a dotted
  track to a cross where it will be when the strike arrives; each enemy base as a star. What the strike reaches is
  bright and ringed in brass, and a click chooses it; what it doesn't is dimmed in its place, can't be chosen, and
  gives its reason on hover ("Beyond the B5N2s' 250 nmi at arrival: 289 nmi. The A6M2s and D3A1s reach it.", "Last
  seen 9 hours ago: too old a report to send a strike on."). A target too far to draw is pinned to the rim on its
  bearing with its distance.
- **Under the board:** every target listed again, nearest first, contacts before bases, with its distance and bearing
  at arrival or its reason. A base is one mark that asks "Airfield", "Harbour" (and "Canal locks" at Balboa), "Guns",
  "Stores" or "Troops", on the board and in the list; a base of one's own with the enemy ashore asks "Troops" alone.
- **What is listed:** contacts held or reported, and enemy bases, within 1,000 nmi of the force; a base without an
  airfield within 400 (`src/ui/panels/strikeTargets.ts`).
- **The reach rule** (the mockup's assumption, built as recommended; the user chose A and the plate and left the rule
  as offered):
  - A contact is judged where it will be when the strike arrives (`strikeAim` in `src/sim/air/aim.ts`, the same run
    on the order itself uses); a base where it is.
  - The ring is the shortest radius among the bombers in "Send"; the fighters' if only fighters are sent; with
    nothing in "Send", the longest radius of any bomber ready.
  - A squadron that falls short of the chosen target can't be sent: its row stays, dimmed, its "Send" disabled.
    Fighters falling short is a warning under the table, not a bar: the bombers go without them.
  - A report more than six hours old can't be struck (`STRIKE_ORDER_REPORT_SECONDS`), and the order itself refuses one
    ("The last report of them is too old to send a strike on."). The staff keeps its own, shorter limit.
- **The Strike tab round its target:** a box at its head, the same size chosen or not: the target's mark, what it is,
  its distance and bearing at arrival and how fresh the report is, and "Change" (or "Choose target"). The squadron
  table gains "To spare" (the miles left over, or "39 short"); its columns are set widths and the name takes the
  rest, the orders' column widened for a Japanese squadron's name and type (`CLAUDE.md`'s fields-to-content rule).
  Under it one line, two lines' room kept: "105 bombers and 30 fighters as escort, from 3 ships.", "No escort: the
  F4F-4s fall 25 nmi short." "Fill with all ready" fills only what reaches.
- **Order buttons:** every `button.primary` is a solid brass plate with dark lettering, raised; a switch that is on
  stays dark brass with gold lettering, and no switch is ever solid. One rule for all of them (`src/ui/app.css`).
- **Not built from the mockup:** option B (picking on the main chart); the chart's own strike ring still shows the
  longest bomber radius whatever "Send" holds, and the chart doesn't bracket the chosen target.

## The globe by default (13 December 2026)

The user's words: "Yep do the framing ... let's do the globe by default. Frankly I'm not sure if we're even going to
keep the Mercator view but start with globe ... and weather on by default."

- **Projection:** a new war, and the app's first chart, opens on the globe. The choice is still remembered
  (`kantai-kessen.projection`): whoever last chose "Mercator" opens on the flat chart, which works as before.
- **The opening view** on the globe is the user's own framing, from their screenshot at zoom 20.9: centred about 10°N
  154°E, with the forces list open Manila Bay just right of the list, Truk near the middle, Pearl Harbor and Task
  Force 8 near the right edge, Kure and Sasebo at the top edge and Darwin near the bottom. Like the flat chart's
  opening it fits a box to the canvas whatever the window (`initialCamera` in `src/ui/chart/projection.ts`): at most
  81 degrees of arc across the part of the canvas the open list leaves clear (the canvas less `--forces-over`, read
  once as the chart first measures itself) and at most 48.5 down it, centred at 10°N 159°E in the middle of that
  part. On a window of 1920 by 1080, about the user's, that is zoom 20.5 and the user's picture; on 1440 by 900 the
  width decides, zoom 14.7, with the same breadth from Manila Bay to Pearl Harbor and a little more north and south.
  It is the same for both start dates and both sides. The flat chart's opening is unchanged.
- **Weather** stays on to start, and "Wind" off.
- The browser tests start on the flat chart as if it had last been chosen (`playwright.config.ts`), since most click
  places on it; the globe's tests turn to the globe from there, and a test of a fresh visit, with nothing remembered,
  checks the globe and this framing at 1440 by 900 and 1920 by 1080.

## What lies behind the globe (13 December 2026)

The user picked option C of the backgrounds mockup (faint stars and an atmosphere line): "Let's go with C."
(`src/ui/chart/space.ts`.)

- **The sky:** behind the globe, a very dark blue-black (`#05080d`) in place of the flat chart's surround, with a
  sparse, dim scatter of stars: about 520 across a 1394 by 815 chart, most small and faint (0.35 to 1.3 pixels
  across in radius, 10% to 72% opaque, most under 30%), a few slightly warm or cool. They are fixed on the screen,
  not on the Earth: they don't turn with the globe or move as it is dragged or zoomed. They are the same every time,
  seeded per 256-pixel square from the canvas's top left, so a larger window only adds stars round those already
  there. No Milky Way, no moving stars, no setting for it.
- **The line of air:** a thin blue glow round the Earth's edge, brightest just past the limb and gone within about
  22 pixels of it zoomed right out, reaching further as the globe grows but more slowly (with the square root of its
  radius); none once the limb is off the canvas. It is drawn on the 2D canvas as a radial gradient on a ring centred on
  the globe, before the globe's own picture, whose disc covers it inside the limb, so it never tints the terrain or
  the cloud.
- **The morph:** the sky, the stars and the line fade in and out with the morph's blend, so there is no jump at
  either end. The flat chart is unchanged: its surround stays as it was and it has neither. Night shading and the
  terminator are unaffected, and names, markers and rings past the Earth's edge are drawn over the sky as before.
- **Cost:** the stars are drawn once for a canvas's size and pixel density, at the device's own pixels so they are
  crisp at any density, and the layer is laid on each frame. Redraw times measured with and without it were within
  the noise of each other (about 6 to 8 ms a frame on the globe, on an M4 Pro).

## Strikes drawn (12 December 2026)

The user's call, 12 December 2026, of the concept "Strikes take off, form up, fly out and attack, with flak bursts and
fighters, as a scene you can watch or skip": "C3 is a big yes, it's high priority." and "C1? And C3. Are the most
simulation-y things that will change the game and make it really schmick." Carrier battles are the other half of the
war, and until now they happened out of sight: a strike was one aircraft with its count until it was home. The model
is in `doc/simulation/air.md`, "Strikes as they went in"; the chart draws what it does, as the side sees it.

- **Drawn** (`src/ui/chart/strikes.ts`), on the globe and the flat chart alike, through `project` like everything on
  the sea, and over the ships close in:
  - Taking off and forming up: the aircraft off so far circling over the carrier, then the whole strike.
  - Out: a vee of up to seven aircraft with its count, along a dashed track from where it set out (and through where
    it was met). A raid is the same in the enemy's colour, "About 30".
  - The fight where the patrol met it, for three minutes: the patrol's way out from over its force, the two sides
    circling, bursts of fire between them, and every aircraft lost going down in smoke one after another, the side's
    own in its colour.
  - The attack: the escort circling over the force; each section running in on its own bearing (dive bombers from a
    mile and a half, torpedo bombers low from three miles, level bombers from four) through the flak, then away past
    her; the torpedoes running in for their last 55 seconds; and at the section's moment in the model its hits (a
    flash and smoke drifting off) and the rest wide (splashes). Until the model has worked out a run the flak is
    drawn light and nothing falls; from then it is drawn as thick as the fire the model weighed, and those it
    brought down fall as the section pulls away. How each run is drawn about its moment is for the eye only.
  - Home: the dashed track back from the target.
  - A raid on a base (15 December 2026): the same, its sections going in over the base from the way it came, each at
    its own part of the field or the harbour. On a field every bomb bursts ashore, strafing fighters fire across it
    low, and each aircraft wrecked on the ground burns for ten minutes, flame at the foot of its smoke (further out, a
    glow). In a harbour its runs on the side's own ships go in on them where they lie at their berths, with hits and
    splashes as at sea; the raiders see only the harbour.
  - What the side sees only: its own strike's claims, on what and how she was left, never its true hits; of a raid on it, its own ships' true
    hits and its own fighters' fight. A raid over its ships is drawn whether or not it was reported.
  - Further out than two pixels to the mile a strike is its formation, its track and a flash for a hit; closer in,
    the runs, flak and fights. The aircraft are the chart's own, a size on the screen at any zoom.
- **Between views:** strikes and raids are glided between views with everything else on the sea and in the air
  ("Ships glided between views", 15 December 2026); while one is in the air the chart is drawn at least twenty
  times a second for its aircraft circling and the flak about them, until it has been carried a step on. Nothing in
  the war reads what is drawn between views.
- **Watching a strike** (`src/ui/shell/strikeWatch.ts`): "Watch" on a strike's line under "Flights" in "Air
  operations", once it is in the air, or on a raid's alert while the raid is on the plot. The chart goes to it and
  follows it; the clock is slowed to a minute a second on its way, and to ten seconds a second as it comes within
  30 miles of the force or base it is going for (for a raid, of the nearest of the side's forces and bases), meets
  its fighters or goes in, closer in each time. Once its attack is over
  the clock goes back to the speed chosen, no faster than a minute a second while it is followed home. A bar across the
  top of the chart names it and says where it has got to ("2 of 9 sections in: 1 hit claimed, 1 lost to flak"; over a
  field, "3 aircraft claimed on the ground"; of a raid, "attacking the airfield at Midway, …"),
  with "Stop watching". "Stop watching", "Watch" pressed again, or the strike landing or going from the plot, ends
  it: the chart stays where it is and the clock goes back to the speed the player chose.
- **Skipping it:** a strike not watched plays out as it would, at whatever speed the clock is at; the watch is the
  only thing that slows the clock for it, and it only ever slows it.
- "Watch" is pressed while its strike is watched and the same size either way, and the bar lies over the chart, so
  nothing moves when either changes (`CLAUDE.md`, "A switch never moves what is round it").
- **Heights, runs and armed decks** (22 December 2026, Claude's calls):
  - Close in, a patrol's ring carries its height ("10,000 ft"), a low patrol has a smaller ring inside it, and fighters
    drawn down to a raid are drawn low. A raid has a mark for each height seen; the watch bar gives them on a line that
    keeps its room.
  - A section is drawn from when it settles on a ship. Its torpedoes are the war's own tracks from where they went in,
    so a dodge is seen. The watch goes in to 1,600 pixels to the degree so that the ships show.
  - "Air operations" has "Patrol height (feet)" and "Of them, kept low", and "Hold armed" for a strike. "Flight deck"
    lists each deckload, its load and when it is ready, with "Fire risk". A force's card says "Under attack from the
    air since", and her conn can be taken.
  - A search's lines are drawn with their leg across.
- Not built: the other aircraft (searches, patrols) carried on between views.

## Admirals (12 December 2026)

`src/ui/panels/AdmiralsPanel.tsx`, opened from "Admirals" on the top bar (a rear admiral's flag of two stars), first
of the bar's war buttons (`doc/admirals.md`).

- **The list:** the side's flag officers, those in command first, then seconds, those on their way to a post, flags
  in port, ashore, on leave, relieved and killed; each with his grade and name, where his flag is in a line (where he
  is ashore and whether his flag flies there; or where he is going and when he arrives, GMT), and how worn he is (fresh,
  feeling it, tired, worn out). Its tiles count flag officers, those in command and the task forces with none.
- **An admiral:** "← Admirals" back to the list; tiles for the day he took his grade, his strain, his days at sea and
  his actions; three tabs. *Directive:* a task force to give him and "Give him the command", "Go to his force",
  "Relieve him", "Rest him 30 days" and "Promote him", and (21 December 2026) a base to fly his flag ashore at, from
  the side's harbours and fleet bases by name, and "Fly his flag ashore there", each always there and dimmed with
  its reason when it can't be done (among them, from 22 December 2026, "He has left the fleet." and "He holds a
  command ashore: " and its name); his posture, risk and three objectives in order, his standing orders, and "How he will fight", the
  doctrine they make with his character. *Record:* each action, and every ship lost under him. *Character:* his
  three traits, whether he was an aviator, the file's notes, his commands in history and his sources.
- **A task force's card** has a line under its tiles, always there: "Commanded by" and his grade and name, which
  opens him in the Admirals panel, or "No flag officer"; while an admiral is on his way to it, "No flag officer
  until" his grade and name (which opens him) "arrives" and when, GMT.

### Fleets (22 December 2026)

`src/ui/panels/FleetsPanel.tsx`; the rules are in `doc/admirals.md`, "Fleets".

- **The list:** the Admirals panel has two tabs, "Flag officers" and "Fleets". "Fleets" lists the side's fleets by name,
  each with its task forces counted, its commander and his days in command, and "Relief due" when his turn is up. Under it
  "Form a fleet": a name, typed or taken from three offered.
- **A fleet:** "← Fleets" back; tiles for the days in command, with the day relief is due under them, its task forces
  and its ships at sea and in port; three tabs. *Orders:* posture, risk and three objectives in order, the same fields as an
  admiral's (`OrdersFields.tsx`). *Command:* its commander and where his flag flies; an admiral and a place for his flag, "Give him
  the fleet" and "Shift the flag there"; the man next in turn and the fleet's name in his turn, "Make him next", "Nobody
  next" and "Hand over to him"; its name, "Rename it" and "Disband the fleet". *Task forces:* every task force at sea that could be in it, by
  name, ticked where it is, each row the same size ticked or not.
- **An admiral's directive** while his force is in a fleet with a commander shows the fleet's posture, risk and objectives,
  dimmed with the reason, under a line that names the fleet, opens it, and gives his own orders in words. The
  line is always there. His own line says the fleet he commands, is to take over, is next for, or is in.
- **A task force's card** has a second line, always there: the fleet it is in, which opens it, or "In no fleet". The
  forces list's search finds a fleet's task forces by its name.
- **The prompt:** the alert "Fleet commander due to be relieved" (as installed, shows only) has "Open" and the fleet's
  name.

## The night action (12 December 2026)

The user's call, 12 December 2026, on the roadmap's concept C1: "I think we've already got roadmap for C1… we do
wanna do that… really important." And: "C1? And C3. Are the most simulation-y things that will change the game and
make it really schmick." The concept: a dark sea where star shell, searchlights, gun flashes, fires and burning
ships are the only light, each showing up the ships near it; tracers, splashes, torpedo tracks and drifting smoke
following the battle tick; what is on screen is what the side sees in the model. The model is in
`doc/simulation/engagements.md`, "The night action".

- **Where:** the battle view, on the globe and the flat chart alike (`src/ui/chart/battle.ts`, with the light in
  `src/ui/chart/nightLight.ts`), from what the side's view holds and nothing else (`battleLight` in
  `src/sim/view.ts`).
- **The dark.** The night's darkening is as before. Under the ships, each light throws a pool on the sea that lifts
  the darkness, by how dark it is: star shell a white-gold mile across, falling off over the last fifth of its
  minute; a searchlight a narrow pale-blue beam from its lamp to its target with a pool where it falls; a fire an
  orange glow; a gun flash a brief yellow one.
- **The ships.** A ship lit (her own or the enemy's) is drawn in her full colours; one in the dark is dimmed with
  the night as before. An enemy ship the side holds by radar alone is drawn as a dashed ellipse in the enemy's
  colour, with no outline, as a blip would show her. An enemy ship firing shows her flash.
- **Over the ships:** smoke as grey puffs, thicker in their middles, drifting with the wind; tracers, a short bright
  streak running along each shell's flight from where it was fired to where it falls, the side's own and the
  enemy's that fall on its ships from a ship in sight; star shell as a bright point under its parachute; a
  searchlight's lamp. Splashes, hits and torpedo tracks as before.
- **Orders,** in the task force panel's "In action": "Lights at night" ("As its navy's doctrine", "Illuminate:
  searchlights and star shell", "Darken ship: show no light") and "Make smoke", each with its tip.
- **Saves:** STATE_FORMAT is 16; a save from before is not loaded.
- **Not yet:** the light drawn at the smaller scales before ships are drawn (the glow of a distant action on the
  chart), sound, and star shell and searchlights in the ship panel.

## Ships glided between views (15 December 2026)

The user's call, 12 December 2026: "let's get ship smoothing added to the list to do later"; and the rules approved
with the build, 15 December 2026. The war steps a minute at a time out of action and a second at a time in it, and
the worker posts a view at most ten times a second, so a ship drawn only where the last view put her jumped once a
second at "1 min a second" and once a minute at "1 s a second". The chart now glides what moves between views, with
the simulation, the worker's messages and the view's shape left as they were.

- **What** (`src/ui/chart/glideView.ts`): task force markers under way, and the ships drawn close in with them; ships
  in action, the enemy's in sight and the torpedoes running (the battle view); aircraft in the air (searches,
  strikes and raids alike) on their way out, back or hunting over a target; flotillas on passage, and those with a
  task force with it. Shells in flight and splashes run on with the same clock, no further than a second.
- **How** (`src/ui/chart/glide.ts`): each is carried on from where its view put it along its own course and speed,
  by the war's time since then, so at the clock's rate and not at all while it is stopped. A task force follows its
  route as the war does (turning at each waypoint, stopping at its last); a search follows its legs; an engaged
  force is where its guide is. Nothing is carried further than one step of the war from when its position was new
  (a minute out of action, a second in it), so nothing is drawn where a view could not yet have it. A position the
  war moves only once a minute (a force out of action while another fights by the second) is carried on from the
  view it was new in, not from each view.
- **Not carried:** a thing stopped, in port, out of fuel, on deck, circling to land or over its target; a patrol
  over its own force; a contact, which is where it was last reported. A ship or flotilla whose way on would cross
  land or leave the chart is held where its view put it; aircraft may cross land.
- **Where the view gives no course:** a submerged boat (which makes what her battery gives, not her ordered speed)
  and a flotilla on passage or the enemy's in sight are carried on at the course and speed between the last two
  views, if they were no more than two steps apart.
- **At a new view:** what was drawn is eased onto where the new view puts it over 0.3 seconds by the page's clock
  where the difference is no more than carrying on could explain (a step's worth at its speed: a turn, a change of
  speed); it is put there at once where it is new, the war's time went back (a save loaded), the difference is more
  than that (a force joined or divided, a jump at a faster clock), or easing would cross land. Stopping the clock
  eases each back to where the view has it.
- **The date line:** positions are on the sphere, so a thing crossing 180° is carried and eased across it like any
  other.
- **Speeds:** at a minute a second and slower a step is carried on before the next view comes, so what moves never
  stops between views; up to ten minutes a second it is carried smoothly from view to view; faster, a view is
  several steps on, and the chart jumps by those steps as before.
- **Cost:** the chart is drawn again only while something is carried on or easing, at each of the browser's frames
  while what moves goes half a pixel or more between them, by a timer less often (no longer than a second) when it
  moves slower on the screen; not at all once everything is a step on, or the clock is stopped and nothing is
  easing.

## The panels after the playing (24 December 2026)

What the players of 24 December 2026 met in the panels (`doc/playability-fixes.md`), mended. The user chose the
groups to build from the mockups; what each does beyond its mockup is Claude's call.

- **The words say what is so.**
  - A base's "Airfield" is "Open" only where a field is in use; else "Building" or "None", with "seaplanes only" where
    they can land. Of an enemy's it is "In use" where aircraft were seen to use it, else "Not known".
  - A base with the enemy ashore says so under its name, and opens on "Garrison" unless it was opened for its aircraft.
  - "Where they are", before the staff has placed his ships, says that it has not yet, not that none is afloat.
  - A lone ship lying stopped has "Speed Stopped", as a force has. A contact found by aircraft says "Aircraft".
  - "Class" is said once ("York class (Exeter), heavy cruiser"); a message ends with one full stop.
  - A bombardment ordered says that the guns open within the hour, until they have. A force that has stopped is not told
    to slow down to fuel.
  - A force under orders with no route of its own yet has its mission under its name, not "No destination".
- **The "Orders" sheet:** a list with a long name in it keeps to its column. "Contact" and "Meet for oil" are listed the
  nearest first, as "Port" is, and "Meet for oil" has its list under its label, with how far off each is.
- **Where the chart is sent** (`src/ui/chart/clearPart.ts`): "Go to", a message pressed and a choice from the forces list
  move the chart only where the place could not be seen as it is: off the canvas, under the list, a panel, a sheet, the
  messages or an alert, or with the chart further out than it can be made out at. It is then put in the middle of what
  those leave clear, not of the window. A click on the chart itself never moves it, even where the panel it opens lies
  over what was clicked, from the user's rule of 11 December that the map view should not change "when clicking on items".
- **"Back to where the chart was",** the last of the chart's buttons, always there and dimmed until the chart has been sent
  somewhere, goes back a place at a time. The forces list still folds on "Go to", as the user asked for on 11 December.
- **"Battle view"** stays with the force, lit, until its action is over, the chart is dragged, something else is chosen or
  it is pressed again. It went there once and the battle steamed off the screen.
- **Nothing lies over what is needed:** the open messages stop short of the panels, so a base's "Form task force" can be
  pressed; the alerts stop under the chart's buttons and scroll.
- **Rows that stay:** a card's function buttons come straight after its tiles, above its admiral and its notes, whose
  length differs from force to force.
- **A war opens as it was left:** a save, an autosave too, keeps where the chart was, which projection it was in and the
  speed the player had chosen, beside the war and not in it (`AsLeft`, `src/worker/saves.ts`), and opens there, stopped. A save from
  before this, and one that came from a file, opens on the whole ocean at a minute a second.
- **A new war has nothing of the last:** its alerts, a refusal or warning, the staff's note, the sheet open, a strike being
  watched, the ruler, the chart's place and the speed all go.
- **"War"** says that losses and prisoners are counted, in history's column too, from the day this war began.
- **The loading form says the room as it is filled** (`src/ui/panels/loadingRoom.ts`): under the troops, in three lines
  kept, the men the ships chosen carry, the men ticked, and by how many they are over, with the ships lying there that
  would carry them. "Form task force" is dimmed in its place while they don't fit. Destroyers and light cruisers count
  beside transports, as they do when the force is formed; the form's note said they did not.
- **A refused order leaves the form as it was.** What leaves the base meanwhile drops out of what was chosen.
- **"Save game" offers the name last used**, the one the war was saved or loaded under (an autosave's, the save it came
  from), selected so that typing replaces it; it still asks before it replaces a save. Escape closes it and "Load game",
  and nothing open under them.
- **A flight's times** (`src/sim/air/flightTimes.ts`): under its words in "Air operations", "ready about 05:40 · away by
  05:50 · back about 09:10", those still to come, to the nearest five minutes. They are what its own air officers would
  reckon, from the deck's pace, what is waiting for the deck and the plan given; nothing in the war is decided by them. A
  strike hunting an empty sea, a scout holding a contact and what is held armed have no time to come back.
- **The deck's line**, there and under "Flight deck": clear or in use and until about when, and when fighters ordered up
  now would go and why not sooner (first light, what is being readied before them, or their own arming and warming up); of
  a holed deck, when it should work again.
- **A raid's card** says who found it, not as though it were going there, then "Overhead about 00:32" and the fighters
  aloft there. The time is of its distance and the speed it is plotted at, to ten knots, and is left out where its course
  is more than 30 degrees off who found it (Claude's figure). Where it was sent is never told.
- **A raid in groups is one card** and one stop: those found in one minute by one force or base within 15 degrees of the
  first (`src/worker/raids.ts`), "about 69 aircraft in 3 groups", with the distance and time of the nearest. What each does
  then has a line of its own on the card, and those that have not attacked are counted under them. "Messages" still has a line for each group.

## Being told of kamikaze attacks (25 December 2026)

In the cards, the report and the diary, by Claude's calls and in plain figures; the screens of their own are under "Kamikaze attacks" below.

- **The first attack that strikes a ship of the player's or falls close to her** stops the clock, whoever runs her, on the raid's own card: "First kamikaze attack" (`firstSpecialAttack`, `src/worker/alerts.ts`). It happens once in a war. After it these are told as any raid is.
- **The raid's card** gives how many of the aircraft were kamikazes and which ships were struck by how many; the report has the
  same in "Aircraft" and "Hits", and beside each ship.
- **The other side's strike** says how many went in, apart from the others lost, and what its escorts claim: "2 hits by kamikazes". Where none came back it
  says so and claims nothing.
- Both sides read "kamikaze" (the user, 25 December 2026; `doc/kamikaze-design.md`, "The word").

## Kamikaze attacks (25 December 2026)

The user approved the mockups in `mockups/special-attack/` ("Yeah, approve the special attack mockups"), and it is built as they are drawn. The details they leave
open are Claude's.

- **The proposal** (`src/ui/shell/Alerts.tsx`) is an alert card for a player who is Japan, which stops the clock. It gives what is proposed, what
  Japan called it (the characters marked `lang="ja"`), and each of the three reasons on a line, with "Refuse" and "Authorise" at one size, side by side, and neither marked as the one to take. It can't be dismissed, nor by "Dismiss all"; at the answer the clock goes on at the speed the
  player had. It is there for as long as it waits: in a save opened again, whatever the alert settings say, and before any other card that has stopped the clock (`withProposal`,
  `src/ui/shell/alertStack.ts`). The player may start the clock without answering.
- **"Kamikaze attacks" in "Air operations"**, under the patrol's orders of each of Japan's ships and airfields, is there from the war's first day: "Not proposed", dimmed; then
  "Proposed", "Refused" or "Authorised" and the day, with "Authorise" or "Withdraw" on a button of one width. It is one order for the whole side. Authorising it there is an answer to the proposal.
- **Ordering one:** "Strike" has a second count, "Kamikaze", beside each squadron's "Send", and "High" or "Low" for how they come in. Both keep their place, disabled, until it is authorised,
  and for a type that can't be flown so or a target that isn't ships. For a squadron with only a kamikaze count the radius is the one-way one, and the ring and the targets follow it.
- **The strike watch:** each aircraft that went in leaves a mark for five minutes, with its way in and words beside it: "struck her", "fell close aboard", "shot down", "missed". The bar counts them: "3 of 5 in:
  1 struck, 1 close aboard, 1 shot down". Until the first has gone in the side attacked reads "aircraft" at their height, not "kamikazes", unless it has met them before. The side that flew them has only what its crews believe: "claimed to have struck".
- **"War"** has a table, "Kamikaze attacks", from the first attack: for Japan the aircraft sent and those claimed to have struck; for the Allies those that struck a ship and fell close aboard, and
  the ships sunk by them; beside history's for the whole of it, and under them a note of what the word means and what Japan called it. The dialog at the war's end has all of them for both.

## Being told what happened (24 December 2026)

Groups 3 and 9 of `doc/playability-fixes.md`. The user chose the report and the diary from the mockups; what each does
beyond its mockup is Claude's call.

- **One card as an action ends** ("Action over"): where it was, by day or night, what was seen to sink, what is claimed
  sunk, what was hit, and the side's own ships lost, crippled and hit, by name. It stands for the claims made as the action
  ended, which have lines of their own in Messages and no cards. "Report" opens the report and the card goes, unless it is
  holding the clock.
- **The report** is a sheet across the foot of the chart, in a task force's sheet's place. The enemy as he was made out and
  when he was lost to sight; a row for each of his ships that was hit, claimed or known by name, and one for those of a type
  that were not hit; the side's own ships, the worst hurt first, each of which opens her panel.
  - Only what the side could know is in it. A claim is called one, "Seen to sink" is kept for a ship that was seen to, and a
    ship has a name only where she had been identified. Shell hits believed are given to the nearest five where there are
    more than ten.
  - The mockup's words "Contact 7, made out as 2 battleships" are "Contact 7: 2 battleships", and "None claimed" is "None".
- **Strikes and raids have one too:** a day's strikes on one enemy force, or on the ships in one harbour, strike by strike;
  and a day's raids on one of the side's own forces, with its ships first and the raids under them. Over several strikes the
  hits are counted and not the ships, as two strikes may have hit the same one. A strike on an airfield has none.
- **"War diary"** is the first key in Messages, set apart, and holds the whole war: ships lost and crippled, bases taken and
  lost, landings and each report. A line opens its report, or its ship or place. The view carries the last 100; the rest is
  fetched as it is opened. The lines before those are laid out as they come into sight. With 3,000 the first are drawn in
  under 20 ms and all in about a quarter of a second, and the chart keeps its 60 frames a second with it open.
- **One card for one thing:** the forces of a side that go into action together are named on one "Battle begins", and the
  groups of a raid that fall on a force within ten minutes are lines on one card, even where the card that found them has gone.
- **Repairs before they are taken on:** "Enter port at Pearl Harbor: 140 days' repairs", on the card and on the alert, and
  the days at each port in the list over "Return to base". They are the longest of the force's repairs there, as that yard
  would take them.
- **"Patch her" against "Mend her here":** the days each way under the switch, by the staff's own reckoning
  (`src/sim/repairsView.ts`), with the way there counted, also where going on is the slower. Where the staff runs
  operations it says that the staff sends her on by itself if that is much sooner, or that it leaves her where she was
  ordered to stay. It is reckoned afresh every ten minutes of the war.
- **"The staff decides at 07:25 GMT if you don't"** is on a disabled ship's card.
- **A force with a mission and no route yet** has the mission in words on a lone ship's panel too, and "Destination: The
  staff sets it as the clock runs" on its "Orders".
