# Interface

- **Setup:** choose a side and a start date, or load a saved game.
- **Save and load:** "Save game" in the top bar at any time, paused or running, under a name the player gives it;
  "Load game" there and on the setup screen lists the saves (name, side, start date, the war's date, when saved),
  newest first, each with "Load" and "Delete". Loading puts the war back exactly as it was: every unit, order,
  contact and message, the clock and the random seed. Saving over an existing name asks first.
- **Top bar:** date and time, pause and compression, alerts.
- **Alerts.** Every event the player might want to know of has a kind, and "Alert settings" (from the top bar)
  lists the kinds, each with what it does:
  - "Pause": stops the clock and shows the alert.
  - "Slow to 1×": drops compression to real time and shows the alert.
  - "Show only": shows the alert; the clock runs on.
  - "Log only": no alert; the event is just a line in the message log.
  Each kind is set twice: once for forces the player commands and once for forces left to the staff. An alert
  itself carries "Don't stop for these", which changes that kind's setting on the spot. The settings are kept in
  the browser and apply to every war, not stored in a save. The kinds:
  - Air raid: incoming raid detected; own strike sights its target; strike returned.
  - Base: under attack; airfield out of action; stores low; captured or lost.
  - Contact: enemy surface force sighted; enemy carrier sighted; aircraft sighted; submarine detected; contact lost.
  - Damage: ship hit; ship crippled; captain's decision needed; ship sunk; enemy ship sunk.
  - Engagement: battle begins (gunfire or torpedoes); battle ends.
  - Intelligence: coastwatcher report; signals intelligence.
  - Invasion: landing begun; landing opposed; fight ashore decided.
  - Movement: task force arrived; task force short of fuel; convoy arrived; submarine on station.
  - Ships: reinforcement arrived; ship withdrawn; repair or refit finished.
  As first installed: for the player's own forces, sighting an enemy force, a detected raid and a battle beginning
  pause; damage and sinkings slow to 1×; the rest show only. For staff forces, sinkings and bases lost show only
  and everything else is log only.
- **Forces tree (left):** fleets, task forces and ships; bases; air groups; submarines; convoys; each marked as the
  player's or the staff's.
- **Chart (centre).** Layers, each switchable: coastlines, bases by owner, own forces, small craft, contacts with
  age and uncertainty, routes, search sectors, air missions, range rings (guns, radar, aircraft radius), weather,
  day and night, a latitude and longitude grid, a ruler. The equator and the tropics of Cancer and Capricorn are
  drawn across the chart as dashed lines, each named. By day the chart is bright: a mid-blue sea and sand-coloured
  land (the user's call: the first, dark chart was "very dark / dim").
- **Projections** (the user's call, 3 December 2026): the chart has two, chosen with "Mercator" and "Globe" at its
  bottom left, and morphs from one to the other in under a second. The choice is remembered in the browser.
  - Mercator shows the whole theatre flat with north up and compass courses straight, but swells with latitude
    (twice as long at 60° as at the equator).
  - The globe (orthographic, centred on the middle of the view and turning as it is dragged) shows sizes as they
    are wherever it is looked at, and great circles near its centre as nearly straight, but only the half of the
    Earth that faces the viewer.
  - A camera's scale is pixels to a degree of arc at the centre of the view, true in both, so the centre of the
    view is the same size before and after a morph. Close in, the two look the same.
  - Everything drawn or picked goes through `src/ui/chart/projection.ts` (`project`, `unproject`), never Mercator
    arithmetic of its own. Land is projected with `d3-geo`, which cuts it at the globe's horizon, and is kept
    between frames until the projection's outline changes: always in Mercator, and on the globe until it turns.
  - Mid-morph the chart can't be dragged, zoomed or clicked, and the grid goes unnamed.
- **Small craft layer:** each of the player's flotillas as a marker with its type and count, in port or at sea,
  and sighted enemy ones as contacts ("about 12 barges"). At battle zoom a flotilla is drawn as that many small
  outlines in formation, thinning as it takes losses. Selecting one opens its panel (class, count, mission, fuel).
- **Battle zoom:** ships drawn to scale from above as outlines generated from each class's own layout (length,
  beam, turrets, funnels, flight deck), with wakes, gun flashes, shell splashes, own torpedo tracks and sighted
  enemy ones, smoke, star shell and searchlight light, fires. A dark palette at night.
- **Context panel (right)**, by selection:
  - Task force: ships, mission, route, speed, formation, fuel and ammunition, orders.
  - Ship: state, speed and heading; the conn (course, engine telegraph, target, hold or open fire, torpedoes,
    smoke, searchlights); systems.
  - Damage control: the ship in plan and profile with each compartment's water, fire and smoke; list, trim and
    reserve buoyancy; a diagram of steam, power and fire main showing what is cut and what each loss has taken
    with it; each repair party's place, strength and task; the officer's assessment and recommendations; decisions
    waiting for the captain; a log of the damage as it happened.
  - Flight deck: the deck and hangar with every aircraft's state, the launch and recovery queue, what's airborne.
  - Air operations: plan searches, patrols and strikes for a carrier force or an airfield.
  - Base: facilities, stores, air groups, ships in port, the repair queue, garrison.
  - Intelligence: contacts, the enemy's known order of battle, sinkings claimed and confirmed.
  - War: losses, bases, score against history.
- **Message log (bottom):** sighting reports, action reports, arrivals, losses; filterable; a message jumps the
  chart to its place.
- **Orders:** click the chart to set waypoints, drag to change a route, a menu of orders on any selection. Space
  pauses; plus and minus change compression.

## Chart art

All original: symbols for forces and contacts drawn for this game, ship outlines generated from class data, a
palette of its own. No sound in this plan.
