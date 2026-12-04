# Logistics

- **Fuel:** each ship burns by its class's speed curve; refuels at a base with stock or from oilers (at sea for
  navies and dates that could). Base stocks arrive by tanker, so Japan's fleet depends on tankers from the Dutch
  East Indies getting through.
  - **As built (step 4):** a class's data gives one point of its curve, its endurance at a cruising speed
    (`fuel` in `classes/`). The rest is generated (`src/sim/logistics/fuel.ts`): a tenth of the cruising burn is
    steady, whatever the speed, and the rest grows with the cube of speed, as the power to drive a hull does.
    Where a class's endurance at a second speed is on record it should replace the generated curve; none is in
    the data yet.
  - Every ship at sea burns each hour for her task force's speed, or the steady share when it lies stopped. When
    one ship's tanks are dry the task force stops, and shows as out of fuel.
  - A task force makes no more than its slowest ship's top speed.
  - A ship in port takes on 300 tons an hour until her tanks are full, from the base's own oil, while it has any
    ("As built (step 8)" below).
  - A scenario opens with every ship's tanks full: what each had in them on the day is not on record.
- **Task forces** (step 4) are formed from ships lying at one base, none of them laid up; divided by detaching
  ships as a force of their own; joined when two lie within three nautical miles; and enter one of the side's
  bases from within three nautical miles of it, which puts their ships in port and ends the task force.
- **Ammunition** is replenished at bases with stores.
- **Merchant shipping:** transports, cargo ships and tankers are individual ships of a class but unnamed. Convoys
  are task forces.
- **Small craft** (patrol craft, minesweepers, submarine chasers, motor torpedo boats, landing craft, barges) are
  flotillas: a class, a count and one position, commanded as a group (based at a port, attached to a task force or
  convoy, or sent on a patrol, sweep, landing or barge run). A flotilla detects, fights and takes losses as a
  count, not ship by ship. Every flotilla is on the chart in a layer of its own (`doc/interface.md`).
- **Repair and refit:** yards have capacity by ship size. Historical refits (radar, anti-aircraft guns) are applied
  when a ship is in a yard after the refit's date.
- **Reinforcement:** ships commission or arrive from other theatres on their historical dates, and leave on them
  too (ships sent to the Atlantic or home). Nothing is built by the player.

## As built (step 8)

Code in `src/sim/logistics/` (`supply.ts`, `convoy.ts`, `flotilla.ts`) and `src/sim/war/scenario.ts`; orders in
`src/sim/command.ts` (`FormTaskForce` with a loading, `EnterPort`, `MoveFlotilla`, `SetStaff`). Every rate below is
a judgement (my call), not a figure from a source, and is a named constant in the code.

- **Base stocks.** A base holds oil and supplies (ammunition, stores and food as one figure). A war opens with each
  base at two thirds of the room its size of port gives it, or at its recorded depot (`oil.depotTons`). A day adds
  what its field or hinterland gives (`oil.perDay`, `suppliesPerDay` in `bases/`), for the side that held it first,
  or for whoever holds it where the oil comes out of the ground there. Those figures are from memory
  (`doc/data/sources.md`).
- **What stocks are used for.** Ships in port fuel from the base's oil, and fill their magazines for 1% of their
  standard displacement in supplies. A garrison eats 4 kg a man a day and aircraft use supplies and petrol; a
  garrison with nothing loses 1.5% of its men a day, and the side is told ("Stores low").
- **Merchant ships** lie at a base as a count by class (`merchants/`: a war's opening stock, or ships that arrive on
  a day). A task force formed there takes so many of a class, which become ships of their own (unnamed, hit and
  sunk one by one) until they enter a port, where they are counted in again.
- **Cargo.** A task force loads oil (in tankers and oilers), supplies (in cargo ships and transports, and a little
  in warships) and whole formations of the garrison (in transports), up to what its ships carry and the base has.
  A ship sunk takes her share with her. Entering one of the side's ports puts all of it ashore.
- **Staff convoys.** Once a day each side's staff sends up to two oil and two supply convoys: to the bases furthest
  below half of what a port their size should hold, from the nearest base with more than four fifths of its own,
  in up to six of the largest suitable ships lying there, with up to two escorts if any are in port. A convoy
  unloads, comes home and is counted back in. The player's staff does this unless "Convoys" is unticked under "Left
  to the staff"; the enemy's always does. A route from the player takes a convoy out of the staff's hands.
- **Fuelling at sea.** Ships in company with an oiler that has oil in her cargo tanks fuel from her at 150 tons an
  hour each, below 14 knots and out of action, once below 70% of their tanks. Japan and the United States could
  from the start; the other navies are given it from 1945 (from memory: UNSURE).
- **Repair.** A damaged ship entering port is laid up: 3 days a shell or bomb hit and 12 a torpedo hit, at least a
  week, times 1 at a fleet base, 2 at a harbour and 4 at an anchorage. She comes out with her damage made good.
  There is no yard queue and no list of what a forward base can't mend.
- **Reinforcement and withdrawal.** A ship that commissioned or came out after the war's opening arrives on her
  day at her base (`joins` in `ships/`), or at a rear base of her navy's if the enemy holds it. A carrier brings an
  air group made up for her (the newest carrier types her navy has by then; fighters two fifths of what she
  carries). A ship with `leaves` goes on that day if she is in port, or when she next enters one. Ground units
  arrive at their stations by date, and merchant ships and flotillas on theirs.
- **Rebuilds.** Chitose and Chiyoda (seaplane carriers to light carriers) and Ise and Hyuga (battleships to hybrid
  carriers) are each two ship records: the old one leaves on the day she was taken in hand, and the new one
  (`convertedFrom`) arrives when she came out, only if the old one lived to go in.
- **Small craft.** A flotilla lies at a base, is in company with a task force (ticked when the task force forms,
  and landed again when it enters port), or is on passage alone to another of its side's bases within its craft's
  endurance, carrying supplies if its craft can. Landing craft in company speed a landing; craft with depth
  charges count as one more escort against a submarine; motor torpedo boats attack what comes within 25 nautical
  miles of their base by night, and are lost to its guns as a count. A flotilla whose task force is sunk makes the
  nearest base in reach, or is lost.
- **Not built:** yard capacity and queues, refits of radar and anti-aircraft guns by date, flotillas fighting in a
  gun action or under air attack, troops carried in barges, and endurance for craft in company with a task force.

## With step 9: cargo, and oil for a force that has run dry

- Ships detached from a task force take the share of its cargo they have the room for, and two forces that join
  put their cargoes together (`splitCargo` and `joinCargo` in `src/sim/logistics/supply.ts`). Before, a detached
  ship left her cargo behind and a joining one lost hers.
- A task force that has stopped for want of fuel is sent an oiler or a tanker, loaded, from the nearest base that
  has one and 3,000 tons of oil, by whichever staff runs the side's convoys ("Convoys" under "Left to the
  staff"). She fuels its ships to nine tenths of their tanks and goes home (`rescue` in `src/sim/ai/theatre.ts`).
