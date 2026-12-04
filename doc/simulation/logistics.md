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
  - A ship in port takes on 300 tons an hour until her tanks are full, at any base the side holds. That rate and
    the bottomless stock are stand-ins (my calls) until bases have stocks and oilers exist (step 8).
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
