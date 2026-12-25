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
- **Admiral's decisions:** stand ships by to help (hoses, power, taking off crew), tow, scuttle, leave.
- **Time.** Damage plays out over hours: a ship can be saved or lost long after the battle that hit it.
- **Repair.** The repair bill is the list of damaged compartments and systems. Each item is marked as fixable by
  the crew at sea, by a forward base (repair ship, floating dock) or only by a home yard; time comes from the
  items and the yard's capacity and queue.

## As built (rebuilt 22 December 2026)

The design is `doc/damage-design.md`: the record it rests on, each rule's ground, and in its section 13 where the build
departs from it. The code is `src/sim/combat/shipModel.ts` (the ship), `damage.ts` (the step, and what the rest of the
simulation uses) and `damage/`: `hits.ts`, `water.ts`, `girder.ts`, `fire.ts`, `petrol.ts`, `officer.ts`, `repair.ts` and
`state.ts`. Every constant has its ground beside it, or says that it is judgement. How the model does against 98 ships
that were hit, and 17 large ones torpedoed, is in `doc/verification.md`.

- **Compartments** are generated per class from its length, beam and `layout`: sections along the hull, each with a hold
  below the waterline (port, centre and starboard in a wide ship, the centre in halves where her class has a centreline
  bulkhead) and one space above it: 13 m long, or 10 m, one machinery space, in destroyers and escorts. A carrier has bomb stowage at both
  ends of her machinery, and a fleet carrier her petrol too; a smaller carrier's petrol is forward, but at both ends in the Taiyo class.
- **Systems** sit in them. Boilers make steam; steam turns the engines and turbo-generators; power drives turrets,
  pumps, the fire main and steering. On the diesels alone, pumps and guns have a third of their power. Switchboards and
  cable runs are not modelled apart from the generators.
- **Water** comes in through holes below the waterline at a rate set by their area, and through holes above it only
  once she has sunk, trimmed or heeled to them on that side, or in a sea. It passes through what was torn, and, slowly, through what was not:
  every space more than half full leaks to the next until a party has made the boundary tight. This is what sinks most
  ships that live through the first minutes. A space flooded on purpose has its valves shut when it is full.
- **Stability:** list and trim from the weight and place of the water, with the free surface of part-flooded spaces. She
  capsizes at 35° or when no list would balance her, founders when the water reaches her reserve of buoyancy (0.48 of a warship's hull above the waterline), and
  plunges when an end goes under.
- **Shells** at the waterline make small holes; one through the side above it leaves a hole that waits for the sea.
- **Torpedoes and mines** open the side by the size of the charge, split bulkheads near them, may shake a shaft and tear a further one, open the deck above one
  time in two, shake systems out and may light her oil. A deep enough side protection holds one. A main magazine opened by one goes up 8% of
  the time, a carrier's bare bomb stowage half the time.
- **A torpedo right aft** (24 December 2026; `doc/torpedo-damage-design.md`, section 10). In the last seventh of a ship with two shafts or
  more, abaft her machinery, it throws the shaft on that side half the time: 14 of 25 ships told of. The shaft's engines are out: with four shafts
  the outer ones are driven from the foremost engine room, as in Prince of Wales, with fewer from the aftermost. Three times in ten (two of seven) the thrown shaft
  opens its tunnel to the sea as far as that engine room. No party can plug that, for it is no hole in her side, so the room stays full, and the machinery space next abaft fills from it. Mines and ships of
  one shaft are left out.
- **The girder.** An explosion cuts into the hull's strength. Near an end it takes the end off and she goes on without
  it. Amidships, with two thirds or more gone, she may break at once, or in the hours after, sooner in a sea or driven.
- **Fire** grows with what there is to burn, spreads up and along, heats magazines over hours, drives the watch out of
  machinery spaces under it, and is fought with whatever water reaches that third of the ship: the main, diesel pumps, hoses
  from a ship alongside, portable pumps, or buckets. The water used stays in her until it is pumped out.
- **Petrol.** A ship's petrol system is in use, secured or purged when she is hit. Tanks opened in use burn at once and explode in minutes;
  secured, they leak vapour that may explode hours later; purged, seldom. A cruiser's burns and makes no vapour.
  Armed aircraft and loose weapons in a burning hangar go off one by one.
- **Crews** differ by navy and date only in what `src/data/crews/` says they had: pumps, foam, sprinklers, a looped
  main, a school. Japan's three entries (1941, September 1942, August 1944) give her weaknesses one by one, each with a date and
  a source, and nothing for being Japanese (the user's answer, 23 December 2026; `doc/japan-damage-control-design.md`).
- **The damage control officer** sends two parties to the worst job before any go to the next, fires before floods, and
  puts to the captain: counter-flooding (of wing spaces only with power, but for Japan's, which open to the sea by valve; past 16° of list
  the sea fills them no more than 0.55), flooding a magazine with fire in it, jettisoning torpedoes, taking off all but a
  salvage party, and abandoning ship. On a ship the player is conning each is an alert with a deadline, after which the
  ship decides; any other ship decides at once.
- **A salvage party** (the user's answer, 22 December 2026: "yes, a badly hurt ship keeps a salvage party aboard") is
  left when she lists 15° without power, is nearly full, burns over a quarter of her spaces with only buckets, or has
  weapons going off in her hangar, and another ship is within two miles to take her men. She stays her side's, with half her parties.
- **She is given up** only when she is going: her deck edge under and still heeling, all but full and filling, an end
  going under, too few men left; or when her fires have been past fighting for three hours and a magazine is heating, or
  she is burnt out with neither power nor water, as Akagi was.
- **A ship caught unready** (surprised, or in port) has her doors and scuttles open for five minutes from her first hit.
- **The repair bill** (the user's answer, 22 December 2026: "yes, torpedo damage costs the recorded months in the yard")
  is the largest piece of work and half the rest, at a fleet base's yard: 90 days for the first hold laid open, 20 for each more, 15 for a
  section of machinery flooded, 30 for a lost end, 60 for a cut girder, 12 a bomb, 8 a space burnt out (15 for hangar), 3 a shell to 60
  at most, 5 to 30 a system destroyed, and storm damage's own days. A harbour takes twice as long, an anchorage four times.
- **Not built:** smoke as such, oil moved from tank to
  tank, jettisoning aircraft or depth charges, slowing to fight fires, Britain's and other navies' own practice (they
  copy the American entry of 1941).
- **Judgement, not record:** many of the rates; each says so where it stands. The classes' `layout` figures are still
  partly inferred; each class's notes say which (`doc/data/sources.md`).

## Ships disabled (22 December 2026)

`src/sim/combat/disabled.ts`, looked at every five minutes. It holds for any ship at sea, carriers left burning by an air
attack among them. The rules and figures are Claude's calls.

- **Who.** A ship that is abandoned and afloat, or that can't make 5 knots (or 40% of her best, if that is less). She is
  dealt with once no gun has fired in the action for ten minutes.
- **She is left behind.** Her force sails on. She lies where she is as a force of her own, "{ship}, disabled", with a
  destroyer or escort to stand by her where the force has one (two by a large ship, where it has four), and any admiral aboard her shifts his flag. Until
  something is done with her that force can't be given a route.
- **A large ship the staff means to bring in is not left with destroyers only** (26 December 2026). If her force has another carrier that can fly, no landing or
  stores to see to, and knows of no enemy carrier within reach, it closes round her and takes her out, as Franklin's did. Otherwise the heaviest ship fit to
  tow her stays with her destroyers. A second cripple is parted with ships of her own. The player's own forces part as before.
- **Fighters over her**: the side's fields and carriers in reach keep a patrol over a large ship stood by or in tow, as over a landing, where the enemy's
  aircraft can come (`coverWanted` in `air/staff.ts`).
- **Her admiral is asked** (the alert "Ship disabled", which stops the clock as installed), with an hour to answer:
  - **Sink her.** Half an hour to take off her men and stand clear. Then what is by her is used, the first there is: torpedoes, up to four, one
    every five minutes; else guns, 30 rounds every five minutes to 180; else, where men of hers were aboard, her own sea valves, which fill her
    holds in two hours. Torpedoes come out of the tubes and shells out of the magazines of the ship that fires. None misses, but
    each torpedo has its type's own faults (`torpedoes.md`), and what goes off does to her what it would to any ship. An hour
    after the last, if she is afloat, "She will not sink" and the question is put again. She can be ordered sunk again, at once.
  - **Tow her.** The heaviest ship within 25 miles that could tow her takes her in tow for the nearest port: a cruiser
    or smaller, at least a fifth of her weight, able to make 12 knots, not in action or towing already. They make 8
    knots, or 5 where the tower is much the lighter. An abandoned ship can be towed only if a party can go back aboard:
    her list under 18°, her fires burnt low, a third of her reserve buoyancy left, and not burnt out. The party is a salvage party.
    No ship is taken in tow while she burns, manned or not (23 December 2026): Hornet's line was passed once her fires were out.
  - **Stand by her.** The ship with her passes over hoses, pumps and power: she has a working fire main and one more
    pump. A party goes back aboard an abandoned ship as soon as one can. The question comes again only when something
    has changed (24 December 2026; it came every six hours): a ship near enough can now tow her, his ships could be on her
    within six hours or in half the time they were put at, she is hit again, or her men have left her.
  - **Leave her.** At once, or in half an hour where her men have to be taken off. The ships by her are free, and she is a force of her
    own, "{ship}, adrift", that takes no orders. It can be ordered in the middle of sinking her.
  - Each choice says what it takes and whether the enemy could be there first: his nearest warships reported in the last three hours, coming at 25 knots.
- **A hulk adrift** goes down the wind at 3% of its speed until she meets land. She burns, floods and meets heavy weather by the
  ordinary rules. Submarines and aircraft may attack her as any other. Warships that see her within 10 miles sink her if they can, with four torpedoes and then their guns, whichever
  side they are of, though her own side's not in the first hour nor with the enemy near. Her side can go back: ships that join her
  lie by her again, and the question is put afresh; a ship within 25 miles can take her in tow without. The staff tows in a large hulk
  that is fit for it when one of its ships comes back within that distance and the enemy has gone. No side can take the other's hulk: no case was found.
- **The staff** decides for the forces it runs, for the enemy, and for a player who doesn't answer. It tows a ship when a
  port is within 900 miles, none of the enemy's ships has been seen within 60 miles in three hours, and she isn't
  nearer an enemy airfield (inside 250 miles) than her own port. With a carrier of its own within 100 miles able to fly, and no enemy carrier known of within
  300 miles in the last day, it tows her from under the enemy's airfields and up to 1,400 miles, as Franklin, Houston and
  Canberra were (the distances are judgement). A ship burnt out and with no machinery left it tows only with such a carrier
  to cover her, and casts off one that comes to that in tow: nobody tried a tow for the four at Midway. Otherwise it gives up an abandoned ship after an hour, or
  a quarter of an hour with the enemy near, and an abandoned destroyer always. A large ship
  afloat that could be towed but is still burning it waits on for up to twelve hours, unless she is alight from end to end or
  settling. A ship still manned it stands by for
  a day first, three hours with the enemy near; but one whose fires are down and whose every boiler or every engine is
  destroyed, not merely flooded or smoked out, can't be got under way by her own people, and if no tow could bring her in
  she is given up like an abandoned one.
- **Under his aircraft** (24 December 2026): where he is believed to have fields or carriers in reach by day, or has bombed her within the day, and no carrier of
  her own side covers her, she isn't stood by for a day. Crippled by day she is given up two hours after dark; by night, three hours before it is light. A small ship (under 4,000 tons)
  hit again as she lies is given up two hours after she was crippled. An abandoned one is sunk after half an hour. The record is of both navies doing so: Whipple and Edsall
  fired on the Langley half an hour after the last of her men had left her; destroyers stayed by the Hiei from dawn to half past three, through seventy
  sorties, while the rest of her force was sent off at a quarter past eight; Arashio and Asashio lay by the Mikuma and were bombed there; a destroyer and cruisers stayed seven hours by the Princeton;
  Asashio towed the Umikaze, wrecked by bombers, in to Rabaul (sources in `doc/verification.md`, "Patched for passage"). The hours are judgement from those. A small ship was first given up after two hours
  in any case; in the test wars that sank ships that would have got under way (42 small ones scuttled in four wars, for 16).
- **Giving her up** is the same for both sides. The staff sinks her, going on while there is a torpedo by her and then firing its guns once; and it leaves her
  where nothing can sink her, where all that has failed, or where the enemy's warships could be on the ships by her before they had done.
  It breaks off sinking her when they could be there in half an hour.
- **She steams again** if her people get her machinery going, and the force with her is free.
- **Not built:** taking off a crew as men who are saved or lost, a tow parting in heavy weather, a tug
  sent out for a hulk, and her side's not knowing where a hulk it left has drifted, or that she has sunk.

## Aircraft that crash into ships (24 December 2026)

`combat/damage/crash.ts`, for kamikaze attacks (`doc/simulation/air.md`). It adds no kind of damage: each part of the blow is one the model had.

- **The airframe** bursts as a charge got from half its energy at that weight and speed: about 2 to 5 kg of TNT for a Zero, no more than 25 for anything.
- **Its petrol**, what is left after the flight, feeds the fire where it struck: 400 kg about as a 250 kg bomb does.
- **Its bomb** strikes as a bomb at the aircraft's angle, so it goes through less armour than one dropped in a dive. One carried low into the side
  bursts there, and works on the hull under water as a near miss does.
- **An armoured flight deck** (25 mm or more) keeps the airframe and petrol out, and so does the armoured side of a hangar (`armour.hangarSide`: Illustrious's
  114 mm). An unarmoured deck is holed, and is out of use till it is plated over. Aircraft in the hangar burn as they do for a bomb.
- **Weapons on aircraft armed on the flight deck** (26 December 2026; `Readiness.onDeck`) are not in the hangar: one in eight goes down into a fire there, those
  over the place struck. The rest go off in the open or over the side. This holds for bombs and torpedoes too, and for any navy that arms on deck.
- **Hoses keep a fire above from going down**: where a third of the ship has water in its main, the space under a fire catches a fifth as readily.
- **An Ohka's warhead** striking armour bursts as a bomb. Striking a ship without it, it goes through four times in ten, leaving two holes, and
  otherwise does what a torpedo of its filling would.
- **Close aboard**, the bomb is a near miss and the petrol burns against her side.

The shares are judgement; the design's section 4.8 gives what each was judged from.
