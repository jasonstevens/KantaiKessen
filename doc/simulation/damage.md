# Damage and damage control

The user's choices: compartments and systems for the model, and the captain's decisions for the player's part.
There are no hit points: a ship's state is its compartments and systems.

- **Compartments.** Each ship is a grid of watertight compartments: frames along the hull, port, centre and
  starboard, on two or three levels (15 to 60 by size). They are generated from the class's recorded arrangement
  (`layout` in its data): boiler and engine rooms and how they alternate, magazines under their turrets, fuel
  tanks, the torpedo defence layers and their depth, longitudinal bulkheads. Not traced from builders' plans.
- **Systems** sit in compartments: turrets and magazines, boilers, turbines, generators (steam and emergency
  diesel), switchboards, pumps, fire main segments, steering, directors, radars, bridge, torpedo mounts, depth
  charges, and on carriers the flight deck, lifts, hangar and aviation fuel system.
- **Dependencies.** Boilers make steam; steam drives turbines and generators; generators power pumps, the fire
  main, turrets, directors, radar and steering, through switchboards and cable runs that hits can cut. A ship
  without power can't pump, fight fires or train its guns until power is restored or cross-connected.
- **Stability.** Displacement, list and trim are worked out from which compartments hold water and how much;
  part-flooded spaces cost stability (free surface). A ship capsizes when its righting moment is gone and founders
  when its reserve buoyancy is. List spoils gunnery, flight operations and the fight against the damage itself.
- **Flooding spreads** through bulkheads damaged by the hit, doors and ventilation left open (a ship closed up for
  action floods slower than one surprised), and bulkheads that give way beside a flooded space unless shored.
- **Fire by what burns:** paint and linoleum (stripped from US ships after 1942), ready-use ammunition, torpedoes
  and depth charges on deck, oil, and aviation fuel and its vapour, which can explode hours after the hit. Heat
  spreads fire through bulkheads; smoke makes spaces untenable; fire needs fire main pressure to fight. A carrier
  with armed and fuelled aircraft on deck or in the hangar burns far worse. A magazine reached by fire destroys
  the ship unless it is flooded first.
  A ship with no main battery has such a magazine only where she carries aircraft or torpedoes: a transport's
  few rounds for her deck guns are not one (`shipModel.ts`).
- **Repair parties** are groups of men stationed around the ship, who can be killed by the hit they would have
  fought, tire, and are reinforced from the rest of the crew. What they can do comes from `crews/` by navy and
  date as specific things, not one rating: training, portable pumps, foam, fog nozzles, breathing gear, shoring.
- **The damage control officer** (the ship) assigns the parties, isolates fire main and power, shores, pumps and
  recommends the large decisions with a reason and an estimate ("list 14° and rising; capsizes in about 20
  minutes without counter-flooding").
- **Captain's decisions**, the player's on a ship they are conning, the ship's own otherwise: counter-flood,
  flood a magazine, jettison torpedoes, depth charges or aircraft, stop or slow to fight fires, abandon ship,
  reboard with a salvage party. Each arrives as an alert (its kind is in alert settings) with the officer's
  recommendation; one left unanswered past its deadline is decided by the ship.
- **Admiral's decisions:** stand ships by to help (hoses, power, taking off crew), tow, scuttle.
- **Time.** Damage plays out over hours: a ship can be saved or lost long after the battle that hit it.
- **Repair.** The repair bill is the list of damaged compartments and systems. Each item is marked as fixable by
  the crew at sea, by a forward base (repair ship, floating dock) or only by a home yard; time comes from the
  items and the yard's capacity and queue.

## As built (step 6)

`src/sim/combat/shipModel.ts` and `damage.ts`.

- **Compartments** are generated per class from its length, beam and `layout`: 12 to 16 sections along the hull,
  each with a hold below the waterline (port, centre and starboard in ships with a centreline or torpedo bulkhead)
  and the hull above it; boiler and engine rooms, magazines under their turrets, fuel, steering gear, hangar,
  quarters and stores placed from the class's data. 24 to 64 by class.
- **Systems** sit in them: boilers, turbines, turbo-generators and emergency diesels, pumps and fire main
  segments, steering gear, bridge, directors, radar, turrets, magazines, torpedo mounts and aviation fuel.
  Boilers make steam; steam turns the engines and turbo-generators; power drives turrets, pumps, the fire main and
  steering. On the diesels alone, pumps and guns have a third of their power. Switchboards and cable runs are not
  modelled apart from the generators.
- **Stability:** list and trim from the weight and place of the water in each space, with the free-surface loss
  of part-flooded spaces. A ship capsizes at 35° of list, or with no righting moment left, and founders when the
  water aboard reaches her reserve buoyancy.
- **Flooding** comes in through holes at a rate set by their area, and spreads through bulkheads the hit has
  strained. A shell at the waterline or a torpedo opens a space to the sea; a torpedo's charge is set against the
  class's torpedo defence depth.
- **Fire** starts with hits above the armour, grows with what is left to burn, spreads to neighbouring spaces,
  heats a magazine beside it, and is fought with fire main pressure or, without it, by hand.
- **Repair parties** (by the class's crew) go two to the worst fire or flood before any go to the next, are cut
  down by the hit that lands on them, and patch holes and put out fires at rates that are judgement.
- **The damage control officer** recommends counter-flooding (at 8° of list, allowing for spaces already
  ordered flooded, and never enough to roll her the other way), flooding a magazine with fire at it, jettisoning
  torpedoes with fire near the mounts, and abandoning ship. On a ship the player is conning each is a "Captain's
  decision needed" alert with a deadline, after which the ship decides; on any other the ship decides at once.
- **Losses:** a magazine reached by a hit or by fire may explode; a ship abandoned is no longer fought for.
- **Not built:** smoke, shoring, doors left open in a surprised ship, crews' damage control by navy and date
  (`crews/`), jettisoning depth charges or aircraft, slowing to fight fires, reboarding, the admiral's stand-by,
  tow and scuttle, and the repair bill.
- **Judgement, not record:** the rates of flooding, fire and repair, the chances a hit disables a system, and
  the magazine risk. Some American classes' `layout` figures are from war damage
  reports; the rest are still mostly inferred (`doc/data/sources.md`).
