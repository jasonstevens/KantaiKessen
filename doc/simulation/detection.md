# Detection and contacts

- **Visual:** range from target size, observer height, light, visibility and crew training (Japanese lookouts and
  night optics rated above Allied ones in 1942). Gun flashes, fires, searchlights and star shell light up ships.
- **Radar:** each set (CXAM, SC, SG, FC and FD, Type 21, 22 and 13, and so on) has its own range by target size,
  reliability, and blindness against land behind the target; crews' skill with it grows by date.
- **Sonar and hydrophones** for submarines; aircraft and escorts sight surfaced submarines visually or by radar.
- **Air search:** each search plane flies its own leg and sights what its visibility lets it, so a gap in a search
  plan is a real gap.
- **Contacts:** a sighting becomes a contact that moves from detected (bearing and range, with error) to classified
  (type) to identified (class). Aircraft reports carry the historical kinds of error: cruisers reported as
  battleships, tankers as carriers, positions tens of miles out, and a delay before the report arrives. Contacts
  age and their uncertainty circle grows.
- **Intelligence:** coastwatcher areas (data) give the Allies warning of ships and raids passing them; signals
  intelligence gives each side, at a rate set by date, partial knowledge of an enemy operation (a target or a date).

## As built

- **Submarines (24 December 2026).** On the surface a boat's lookouts see no further than 9 miles and ships see her no further than 8 by day. At
  periscope depth she sees 6. Below she hears a force making more than 3 knots at 3 miles, or 6 if it has four ships or more, and it is
  `detected` by `sound`. Under water she is not sighted; an escort finds her by its sonar (`submarines.md`).

Ships and bases sight ships; aircraft, submarines and intelligence come with their steps (`doc/build-order.md`).

- **When.** Every five minutes of the war each side's task forces and bases look for the other's task forces
  within 36 nautical miles (`src/sim/detect/contacts.ts`). Ships in port are not sighted.
- **By day** a ship is seen when her mastheads clear the horizon of the highest lookout in the observing force
  (2.08 × the square root of each height in metres, in nautical miles), her type told when her upperworks do, and
  never further than the visibility. A battleship is sighted from a battleship at about 26 miles in perfect air.
- **At night** the range is the eye's: 6.7 miles for Japanese lookouts on a cruiser on a clear dark night (the
  12,500 metres at which Chokai's made out the Allied cruisers at Savo Island), more for a larger ship, up to
  double under a full moon high in a clear sky, and 45% of it for Allied lookouts in 1942. Twilight runs between
  the two.
- **Levels.** Detected: that something is there, with a count that may be a third out. Classified (60% of the
  night range, or upperworks over the horizon): the types and the true count, course and speed. Identified (35% of
  the night range, 60% of the classified range by day): the ships by name.
- **The glow of a night action** (12 December 2026). A force fighting at night (fired in the last five minutes, a
  searchlight on, a ship burning, or star shell burning over it) is detected from 20 miles, the visibility allowing,
  by a side that would not otherwise see it. In action, star shell, searchlights, fires and gun flashes light ships
  up and smoke hides them from the eye (`doc/simulation/engagements.md`, "The night action").
- **From the air** (22 December 2026): a search aircraft that finds a force closes once to tell its ships, course and speed, then
  holds it from further off. A contact keeps the track it has made good over its reports (`doc/simulation/air.md`,
  "Finding the target").
- **Looking into a harbour** (23 December 2026; `src/sim/intel/looks.ts`). Ships in port are sighted by nobody passing;
  one to three aircraft can be sent to look (`OrderLook`), out to the base, over it once and home. They leave in time
  to be there by day, whenever they are ordered.
  - *By eye*, told at once: how many ships, up to a third out, and about how many heavy ships of each type.
  - *The film*, read two hours after the aircraft lands: every ship lying there by type, and the aircraft on the fields to within a tenth. An
    aircraft that does not come home brings none. One type in four is taken for the class above, as in any aircraft's report, and
    the eye and the film are wrong alike.
  - *Cloud*: seven tenths or more hides it all; four tenths or more hides each ship with that chance, and the film gives "at least". By night nothing is seen.
  - *It is seen too.* Lookouts, radar and patrols find the aircraft by the rules for any flight, a patrol within 30 miles as it does a search aircraft.
    A side that has found it by the time it has passed over is told an aircraft was over the base and dropped nothing. One that has not is told nothing.
  - What is on a film nobody has read is in the save and in neither side's view.
  - Judgement: the ten miles from which ships are counted, the shares of cloud, the two hours and the tenth.
- **Radar** finds a large ship at its set's recorded range and a smaller one nearer, in any light or weather, and
  gives no more than detected. A ship has a set from the day it was fitted (`sensors` in her file).
- **Contacts.** One per enemy task force per side, holding where it was last reported (off by up to 8% of the
  range when detected, 3% classified, 1% identified), when, and the best it has been made out. Out of sight for
  15 minutes it is lost and stays on the chart where it was last seen; after three days it is forgotten.
- **The view** a side gets (`src/sim/view.ts`) holds its contacts and never the enemy's task forces, nor which
  task force a contact is.
- **Messages** (`src/sim/detect/messages.ts`): each side's last 400, kept in the save.
  A sighting carries whether the force is large (`src/sim/detect/weight.ts`: four ships or more that aren't all submarines, or any
  carrier, battleship or battlecruiser), and whether it was found again: within a day of being lost it is the same news, after a day
  it is news again (Claude's call, 24 December 2026). A force first made out as large while it is in sight is told of
  once more. The simulation goes by none of this; the alerts do (`doc/interface.md`, "The clock and alerts").
- The figures that are judgement, not record: the heights and night sizes per type, the Allied 45%, the moon's
  doubling, the shares for classifying and identifying, the position errors, the 15 minutes and three days, and the
  glow's 20 miles and five minutes.
