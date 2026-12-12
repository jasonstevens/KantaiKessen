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
- **Seeing.** A ship is seen, and so can be fired on, inside the range at which her type is classified, or three
  quarters of the range at which she is detected; lit by her own fires or gunfire within 10 miles at night; or by
  a gunnery radar within 15 miles.
- **Action stations.** A force's guns are ready 180 seconds after it enters an engagement. In a force caught
  unready (the benches only, so far) a ship fires only once she herself has been hit, 180 seconds after.
- **Battle orders** (the `SetBattleOrders` command): a course and battle speed, a formation, a target contact,
  "Hold fire", and "Fight on its own", which hands the force to the battle AI (`doc/ai.md`). "Launch torpedoes"
  has each ship fire hers when they bear, for ten minutes.
- **The conn** (`TakeConn`, `SetHelm`, `SetTarget`, `FireTorpedoes`, `ReleaseConn`): one ship at a time, and
  only in action. A conned ship steers the course and speed ordered, fires on the target given or her own choice,
  fires torpedoes only when told, doesn't comb tracks by herself, and puts the damage control officer's large
  decisions to the player.
- **Not built yet:** divisions within a task force, smoke, star shell and searchlights, secondary batteries in
  surface fire, hits by a side's own torpedoes, the admiral's stand-by, tow and scuttle, surprise (a force caught
  unready is set so only in the benches), and radar blinded by land behind the target.
