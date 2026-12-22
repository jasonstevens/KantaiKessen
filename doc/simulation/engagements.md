# Engagements

Where opposing ships are near each other the war is fought ship by ship (`src/sim/combat/engagement.ts`).

- **Opening.** Two opposing task forces are in action once they are within 50 nautical miles and either side holds
  a contact on the other; they stay so until 60 miles apart. Forces joined by such pairs share one engagement.
  Each side is told "battle begins" once it knows of the enemy.
- **Breaking off.** An action is broken off when for two hours nobody has fired, no ship has an enemy she could
  fire on, no force is closing or engaging and none has a target or a ship conned: forces lying near each other
  with neither willing or able to fight. Their ships ride on their task forces again and take orders. The two
  are not in action again until one has closed the other by five miles from where they broke off, or they have
  drawn 60 miles apart and met afresh (`brokenOff` in the state).
- **Ships of their own.** On entering, every ship takes her station in her task force's formation and from then on
  has her own position, heading and speed (`ShipBattle`). The task force's position is its guide's. On leaving,
  the ships ride on the task force's position again.
- **Tick.** The war steps a second at a time while any ship has an enemy she can fire on, while shells or
  torpedoes are in flight, and for ten minutes after the last shot of an engagement. Otherwise it keeps its
  60-second tick, ships in an engagement moving and looking out in 60-second steps. Fire, flooding and repair
  parties are worked every five seconds in action and every minute outside it, so a ship can be saved or lost
  hours after she was hit.
- **Kinematics** (`kinematics.ts`). A ship turns on a tactical diameter of 5.5 lengths, at a quarter of that rate
  with her steering gear out; she gathers way at a rate set by her type, falling off towards her top speed, and
  loses up to a quarter of her speed in a hard turn. Her top speed is what her boilers, engines, flooding and list
  leave her (`condition` in `damage.ts`).
- **Formations** (`formation.ts`): "Column", "Line abreast" and "Column with destroyer screen", set on the task
  force or left to suit its ships. The guide is the first ship of the battle order still under way and not
  conned by the player.
  - **Near land** (13 December 2026) the stations are fitted to the water about the guide, wherever she is, in
    action or out of it (`fittedStations`). A station is good where the land mask has water for the ship's hull
    and a little round it (0.1 of a mile ahead and astern, 0.03 to each side) and none between her and the guide.
    In open water that is the formation as ordered. Where any station fails, the formation narrows, its distances
    abeam halved and then halved again. Where that still fails the force forms one column in its battle order,
    each ship in the wake of the one ahead of her, bending up to 150 degrees from the ship ahead's course to keep
    to the water and closing up to 60% and then 30% of her 600 yards where it is tight; where the water astern
    gives out the rest go ahead of the guide the same way, and then beside ships of the column, 200 yards off. A
    ship whose station bends from the guide's course steers her own. The same stations are drawn out of action
    and taken on entering one, so no ship is drawn, placed or kept on land.
- **Land.** A ship whose next step would cross land (checked along the whole step, a second or a minute of it)
  is stopped short, where she was, and turns from it: the guide steering a course turns away from land up to
  three miles ahead, a ship closing her station looks only as far as the station, and one combing torpedo
  tracks looks a minute ahead. A force following its route steers straight for its next waypoint while the way
  is clear water, and turns from the land between otherwise; once it is out of action it is routed afresh by sea
  to that waypoint, or, where there is no way to it, to its destination.
- **Seeing.** Each ship fires only on what she can make out herself: by eye, by the flash of an enemy's guns alone, or
  by her own radar alone (`sees` on her battle; `lookOut`). What the force as a whole has in sight goes on the chart
  and to its admiral's estimate, not to every gun director. A ship is seen inside the range at which her type is classified, or three
  quarters of the range at which she is detected; at night, lit (by star shell, a searchlight or her own fires) or
  just fired within 10 miles, and showing a searchlight within 15; or by a gunnery radar within 15 miles, or 0.4 of that where land
  lies within a mile and a half behind her, which hides her echo among the shore's. Smoke
  between hides her from the eye, not from radar ("The night action" below).
- **Action stations and surprise.** A force goes to action stations when its side first holds a contact on an enemy
  force near it, and its guns are ready 180 seconds after. A force that never had one is caught: it sails on as it was
  until a ship of it is hit. That ship fires 300 seconds later, as her own crew closes up, and the rest 900 seconds
  after the first hit. Meanwhile the force turns away from the enemy at its best speed: by day at once, by night at once when
  its own guide is hit, and otherwise 300 seconds after the first hit, as at Savo, where the searchlights came on at
  01:55 and Vincennes began her turn at 02:00. For forty minutes from that first hit its fire control is as good as a
  crew of 30% would make it, and its guns are served as slowly: stations half manned and nobody sure who is friend or enemy. This holds in the war, not
  only in the benches, for either side. Only a hit taken in the action brings a ship's crew to their guns: damage from
  before is no news of the enemy, and nothing of one action's readiness is carried into the next.
- **Friends in the way.** A ship holds her fire, guns and torpedoes, while a ship of her own side lies along the line
  of flat fire, or at night within 900 yards of her target.
- **Battle orders** (the `SetBattleOrders` command): a course and battle speed, a formation, a target contact,
  "Hold fire", and "Fight on its own", which hands the force to the battle AI (`doc/ai.md`). "Launch torpedoes"
  has each ship fire hers when they bear, for ten minutes. "Lights at night" (its navy's doctrine, illuminate, or
  darken ship) and "Make smoke" are the night action's ("The night action" below).
- **The conn** (`TakeConn`, `SetHelm`, `SetTarget`, `FireTorpedoes`, `ReleaseConn`): one ship at a time, and
  only in action. A conned ship steers the course and speed ordered, fires on the target given or her own choice,
  fires torpedoes only when told, doesn't comb tracks by herself, and puts the damage control officer's large
  decisions to the player.
- **Ships disabled** in an action, and what their admiral does with them: `doc/simulation/damage.md`, "Ships disabled".
- **Not built yet:** divisions within a task force, hits by a side's own torpedoes or shells, and a ship slowed by
  damage holding back her force out of action (one that can't make way at all is left behind).

All of it added on 22 December 2026 (surface battles): each ship seeing for herself, radar blinded by land, surprise in
the war and friends in the way. The figures are judgement, Claude's calls, set once and not fitted to a bench.

## The night action (12 December 2026)

The user's call, 12 December 2026, on the roadmap's concept C1, the night action lit by the sim: "I think we've
already got roadmap for C1… we do wanna do that… really important." And: "C1? And C3. Are the most simulation-y
things that will change the game and make it really schmick." The concept agreed: a dark sea where star shell,
searchlights, gun flashes, fires and burning ships are the only light, and each one shows up the ships near it;
tracers, splashes, torpedo tracks and drifting smoke follow the battle tick; what the player sees on screen is what
their side sees in the model (`doc/interface.md`, "The night action").

Built in `src/sim/combat/light.ts`, worked every five seconds of the battle tick before the lookouts look
(`battleStep` in `engagement.ts`):

- **Each navy's practice by date** (`src/data/nightFighting/`, one file a navy and date; `nightDoctrine`): whether
  its ships use searchlights and star shell always, never, or only when no radar of hers can lay her guns. A
  force's "Lights at night" order overrides it: "Illuminate" lights up whatever she has; "Darken ship" shows none.

  | Navy | From | Searchlights | Star shell | Why |
  | --- | --- | --- | --- | --- |
  | Japan | 1941 | always | always | Trained to it before the war: searchlights and star shell at Savo, the first night off Guadalcanal, Kolombangara (Jintsu) |
  | United States | 1941 | without radar | without radar | Ships with a fire control set fought dark (Helena and Boise at Cape Esperance, Washington); those without lit up |
  | United States | 1943 | never | without radar | The searchlight given up after the Guadalcanal nights; star shell kept where radar couldn't lay the guns. The date is judgement |
  | Britain, Australia, New Zealand | 1941 | always | always | The Royal Navy's night practice (Matapan); the Dominions taken to follow it |
  | Netherlands | 1941 | always | always | De Ruyter's and Java's searchlights in Badung Strait |
  | Germany | 1941 | always | always | Judgement |

  Two more habits stand beside them since 22 December 2026: `torpedoesFirst` (no gunfire until the torpedoes are
  running: Japan's always, and the United States' destroyers' from August 1943, as at Vella Gulf) and `radarPlot` (the
  action fought from a plot kept by radar, the guns laid and spotted on its screen: the United States' from 1943).
  A ship may have an entry of her own where she fought otherwise than her navy: Washington's from September 1942.

- **Searchlights.** A battleship, cruiser, destroyer or escort with her power at half or more, closed up and free to
  fire, trains hers on her target when the doctrine has her and the target is seen within 4 miles (the visibility
  allowing). No more than two of a force at once. She holds it a minute, long enough for the guns to find the range,
  then shuts it off and keeps dark for two; a hit puts it out. The target is lit while the beam reaches her and no
  smoke lies between, and the ship showing it is seen from 15 miles.
- **Star shell.** Fired from main guns of 100 to 155 mm (destroyers, light cruisers, escorts; not 8-inch and up),
  or from a heavier ship's secondary battery of the same calibres), ten a gun, at a target out to 12,000 yards, by a ship free to
  fire whose doctrine has her, one a ship every 20 seconds and taking that turret's reload. One star shell is kept
  over each target a force fires on: another goes up when the last has under 15 seconds to burn. It flies the range
  table's time of flight, bursts 0.4 miles beyond the target with up to 0.4 miles' scatter (the 'illumination'
  random stream), burns a minute, and lights every ship of either side within a mile. Firing it counts as opening
  fire.
- **Fires and gun flashes.** A ship with a fire burning past 0.3 of a compartment is lit by it; a ship that has
  fired in the last 20 seconds is seen within 10 miles, but a flash is too brief to range on.
- **What light does.** A lit target is seen within 10 miles, and ranged on better than in the dark if not as by
  day: the solution's cap is 0.75 (0.6 in the dark, 0.85 by day) and it builds 1.4 times as long as by day (2 in the
  dark), and of the shells that would hit, as many do as by day (`doc/simulation/gunnery.md`).
- **Smoke.** The destroyers and escorts of a force ordered to "Make smoke", or of one fighting on its own while it
  draws off, lay a puff every 20 seconds while making 5 knots or more. A puff spreads from 0.1 to 0.35 miles across
  over five minutes, drifts down the wind at 0.8 of its speed and lasts 15 minutes (9 in a wind over 20 knots). It
  hides from the eye whatever lies behind its dense middle (0.85 of its width), by night or day, not from radar.
- **The glow.** Out of the action, a force fighting at night (fired in the last five minutes, a searchlight on, a
  ship burning, or star shell over it) is detected from 20 miles, the visibility allowing, by a side that could not
  otherwise see it (`doc/simulation/detection.md`).
- **The state** (STATE_FORMAT 16): the star shell aloft and the smoke on the water, each ship's star shell left, and
  in action her searchlight's target, when she last switched it on, when she last fired star shell, and whether she
  is lit or seen by radar alone.
- **What a side is told** (`battleLight` in `src/sim/view.ts`): star shell and smoke within 20 miles of its ships in
  action; its own shells in flight while their target is seen, and the enemy's that fall on its ships from a ship
  it can see; an enemy ship's searchlight only where its beam falls on one of the side's ships; and which enemy
  ships it has by radar alone.
- **Judgement, not record:** every figure above. The doctrine files name their sources and say they are from
  memory, not re-read.
- **What it did to the benches** (24 seeds, before and after): the night melees are bloodier. The first night off
  Guadalcanal went from 356 to 445 shell hits on the Allies; the second from 286 to 403, with Washington lost in 29%
  of seeds (8% before) and South Dakota in 42% (25%). Tassafaronga's Japanese losses rose from 1.0 to 1.4 ships a
  seed. Every bench stays inside its brackets in `combat.test.ts` (`doc/verification.md`).
- **Not built yet:** a navy's star shell and searchlight drill varying within a year (the IJN's 1943 losses to
  radar-laid fire), flares dropped by aircraft (Savo's floatplanes), searchlights
  that are their own system to be hit, burning ships ashore and on the water lighting a whole anchorage, and smoke
  from fires and funnels.
