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
    one ship's tanks are dry and she is not in tow the task force stops, and shows as out of fuel.
  - A task force makes no more than its slowest ship's top speed.
  - A ship in port takes on 300 tons an hour until her tanks are full, from the base's own oil, while it has any
    ("As built (step 8)" below).
  - A scenario opens with every ship's tanks full: what each had in them on the day is not on record.
- **Task forces** (step 4) are formed from ships lying at one base, none of them laid up; divided by detaching
  ships as a force of their own; joined when two lie within three nautical miles; and enter one of the side's
  bases from within three nautical miles of it, which puts their ships in port and ends the task force. A force in
  battle does neither until the firing has died away, and one lying by a disabled ship neither joins nor is joined
  (22 December 2026; Claude's calls).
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

- **Base stocks.** A base holds oil and supplies (ammunition, stores, food, vehicles' and aircraft's fuel and building stores as one figure). A war opens with each
  base at two thirds of the room its size of port gives it, or at its recorded depot (`oil.depotTons`). A day adds
  what its field or hinterland gives (`oil.perDay`, `suppliesPerDay` in `bases/`), for the side that held it first,
  or for whoever holds it where the oil comes out of the ground there. Those figures are from memory
  (`doc/data/sources.md`).
- **What stocks are used for.** Ships in port fuel from the base's oil, and fill their magazines (main and
  secondary guns, star shell, torpedoes) for 1% of their standard displacement in supplies. What men, aircraft, ships in port and building take is in "What a base uses"
  below; a garrison with nothing loses 0.3% of its men a day, and the side is told ("Stores low").
- **Merchant ships** lie at a base as a count by class (`merchants/`: a war's opening stock, or ships that arrive on
  a day). A task force formed there takes so many of a class, which become ships of their own (unnamed, hit and
  sunk one by one) until they enter a port, where they are counted in again.
- **Cargo.** A task force loads oil (in tankers and oilers), supplies (in cargo ships and transports, and a little
  in warships) and whole formations of the garrison (in transports), up to what its ships carry and the base has.
  A ship sunk takes her share with her. Entering one of the side's ports puts it ashore, at the port's rate
  ("Unloading" below).
- **Staff convoys.** Once a day each side's staff sends oil and supply convoys, about twelve ships of each: to the bases furthest
  below half of what a port their size should hold, from the base with more than four fifths of its own whose way
  there is cheapest ("Routed by danger"), in the largest suitable ships lying there, as many together as
  its navy sailed at the date (`shipsPerSailing` in `shippingPractice/`). A convoy
  unloads, comes home and is counted back in. The player's staff does this unless "Convoys" is unticked under "Left
  to the staff"; the enemy's always does. A route from the player takes a convoy out of the staff's hands. A base being
  fought for is sent them too (23 December 2026), though none loads there: not while the enemy ashore is as strong as its
  garrison, nor while his aircraft hold the day and its stores go in by night. Until then one man of the enemy's in the
  hills was enough to stop every convoy to it.
- **Fuelling at sea.** Ships in company with an oiler that has oil in her cargo tanks fuel from her at 150 tons an
  hour each, below 14 knots and out of action, once below 70% of their tanks. Japan and the United States could
  from the start; the other navies are given it from 1945 (from memory: UNSURE).
  - **As built (13 December 2026, `src/sim/logistics/atSea.ts`, `reach.ts`, `rendezvous.ts`, `dryShip.ts`).**
    - Oilers and tankers top themselves up from the cargo too. Oil in drums and spare spaces (a ship's
      `extraOilTons`) is pumped into her tanks at 100 tons an hour as she burns.
    - **Big ships fuel small ones.** A destroyer, escort or minelayer below 70% takes oil from a battleship,
      carrier or cruiser of her own force, 60 tons an hour from each giver, lowest first, at 12 knots or less.
      A giver keeps 1.25 times what her own way to the nearest oil needs, and never goes below 30% of her tanks.
      No source gives a doctrinal rate for this; 60 tons an hour is the builder's call (UNSURE).
    - **Heavy weather.** No fuelling at sea in a wind of 28 knots or more (Beaufort 7), or inside a typhoon. The
      Third Fleet's fuelling of 17 December 1944 began in 20 to 30 knots and was given up (the Cobra record);
      the Kido Butai's of 4 December 1941 was called off with ships rolling 45 degrees (combinedfleet.com).
      The task force's card says when the sea, the speed or an action has held fuelling up.
    - **Short of fuel.** Each hour a force that can't make its destination at its present speed is reported "Task force short of fuel", once, and again only after it has had the fuel and
      lost it. One lying idle is reported once a ship of it is down to a quarter of her tanks, or once it couldn't go
      twice the way to the nearest oil, whichever is first (24 December 2026; it was only when the oil was out of
      reach, and then it is too late). The count allows for oil it could take at sea on the way: an oiler's cargo at 14 knots, its big
      ships' spare at 12. The report carries the staff's proposal: the nearest oiler force at sea, or a base with
      an oiler to send.
    - **Orders.** "SetRoute" and "SetSpeed" that leave a force short are taken, with a warning naming the ship
      that would run dry, after how far, the fastest speed that would get there (if any) and the nearest place
      to fuel.
    - **Rendezvous** (the "Rendezvous" order). An oiler force is sent to a point to wait, or a force is sent to
      meet an oiler force (both sail for a meeting point; an oiler force waiting where it is is met there), or
      an oiler is sent from a base (formed as "Oiler for {force}", run by the staff). Within 10 nautical miles
      they are together: they sail on along the taker's way at its speed, 14 knots at most, the oiler fuelling it,
      until every ship is at 95% or the oil runs out, then each takes up its route, speed, mission and staff
      again. A meeting not made in 10 days is given up. A route or mission from the player calls it off.
    - **A ship running dry** (12 hours of fuel left at the force's speed, in a force of two or more) no longer
      stops the force: the side is asked whether to slow so a big ship or an oiler can fuel her, tow her, or
      leave her with an escort to wait for oil. A tow is by a ship at least 1.5 times her displacement with 30%
      of her tanks or more, at 8 knots at most (Ikazuchi towed Kasumi at 8.4 knots, combinedfleet.com), the
      tower burning (towed / tower full load)^(2/3) more (worked out: drag as wetted area, the builder's call);
      the towed ship burns nothing. She is cast off once she has a quarter of her tanks. Unanswered in four
      hours, the staff leaves her. The enemy and the player's staff choose at once: fuel, else tow if the tower
      can reach oil, else leave. No ship is scuttled for want of fuel.
- **Repair.** A damaged ship entering port is laid up: 3 days a shell or bomb hit and 12 a torpedo hit, at least a
  week, times 1 at a fleet base, 2 at a harbour and 4 at an anchorage, and half as long again if she is too big for its docks where
  they are on record. A base that has grown repairs by its own grade ("Bases that grow"), and no slower than it did before. She comes out with her damage made good.
  There is no yard queue and no list of what a forward base can't mend. (Since then the days come from what is wrong with her,
  `damage.md`, "The repair bill", and she needn't stay for all of them: "Patched for passage", below.)
- **Reinforcement and withdrawal.** A ship that commissioned or came out after the war's opening arrives on her
  day at her base (`joins` in `ships/`), or at a rear base of her navy's if the enemy holds it. A carrier brings an
  air group made up for her (the newest carrier types her navy has by then; fighters two fifths of what she
  carries). A ship with `leaves` goes on that day if she is in port, or when she next enters one, unless her side keeps her
  ("Recalls" below). Ground units
  arrive at their stations by date, and merchant ships and flotillas on theirs.
- **Rebuilds** are an order: "Rebuilds as an order" below.
- **Small craft.** A flotilla lies at a base, is in company with a task force (ticked when the task force forms,
  and landed again when it enters port), or is on passage alone to another of its side's bases within its craft's
  endurance, carrying supplies if its craft can. Landing craft in company speed a landing; craft with depth
  charges count as one more escort against a submarine; motor torpedo boats attack what comes within 25 nautical
  miles of their base by night, and are lost to its guns as a count. Explosive boats (Japan's Shinyo, 24 December 2026) do the same, but only
  where kamikaze attacks are authorised: each does what half its charge would as a torpedo, by judgement, and none comes back. A flotilla whose task force is sunk makes the
  nearest base in reach, or is lost.
- **Not built:** yard capacity and queues, the refits of every ship but Canberra and Australia (the mechanism is
  in: "Minor refits" below), flotillas fighting in a
  gun action or under air attack, troops carried in barges, and endurance for craft in company with a task force.

## With step 9: cargo, and oil for a force that has run dry

- Ships detached from a task force take the share of its cargo they have the room for, and two forces that join
  put their cargoes together (`splitCargo` and `joinCargo` in `src/sim/logistics/supply.ts`). Before, a detached
  ship left her cargo behind and a joining one lost hers. What went down with a ship is written off first, and a ship
  called from another force to take one in tow brings what she carries.
- **Men are in the ships built to carry them**, spread over all of those, and in warships only when they are full
  (`menIn` in `supply.ts`). So a destroyer sunk in company with transports that had room for everyone drowns none of
  the troops, and a transport takes her whole share. Before 24 December 2026 every ship's possible room counted alike.
- **Stores there is no room for** stay in the ships of a force landing them over a beach or lying off to unload, and its
  side is told; a staff convoy goes home with them. So does oil beyond a base's tanks (24 December 2026). A force that goes into the port has all of its stores worked at the
  port's rate: what is over the room lies in the ships there and is counted with the base's. They used to vanish.
- What a force is about goes with the ships it is about when it is divided (`divideWork` in `convoy.ts`): a tow with
  its two ships, a disabled ship's question or order with her. A tow whose ships are parted is cast off, and a
  question about a ship running dry is dropped and put afresh. Tows go over when a force joins another.
- A task force that has stopped for want of fuel, or a ship left to wait for oil, is sent an oiler or a tanker,
  loaded, from the nearest base that has one and 3,000 tons of oil, by whichever staff runs the side's convoys
  ("Convoys" under "Left to the staff"). She fuels its ships (oilers and tankers among them) to nine tenths of
  their tanks and goes home (`rescue` in `src/sim/ai/theatre.ts`); she gives up when her cargo is gone, after 21
  days, or once the force is under way with the fuel to reach a base with oil. A force with a rendezvous or an
  oiler of its own is not sent one.
- **Routed by danger (22 December 2026, `src/sim/logistics/routing.ts`; design 3.11).** Each day each side's staff
  lists what it has to fear at sea, from what it knows only: the enemy's airfields it believes in use (1, falling to
  nothing at 600 miles), his harbours (0.5, 300 miles), its own ships sunk in the last 60 days other than by gunfire
  (0.3 each and 1.5 together at the most, 150 miles) and submarines seen in the last 14 days (0.2, 100 miles). The last
  two count half within 300 miles of an airfield of its own with 12 aircraft.
  - The way it sends its shipping is the chain of its own bases that comes cheapest, each mile dearer by twice the
    danger on it, passing each base 30 miles off, and never more than 1.6 times the shortest way.
  - **Round coast guns** (25 December 2026, `clearOfGuns`). The way, and that of any other force the staff sends from place to place, is taken three miles outside the reach of the
    enemy's coast guns, as far as they are known, by the shorter side. Guns that reach either end of it are not gone round, nor those with no water past them. Until then ships sunk by
    gunfire counted for nothing and the guns were not looked at: the shortest way from Tarawa to Majuro goes 3.8 miles off Mili, whose guns reach nine, and convoy after convoy went that way.
  - Convoys, transports, oilers, forces moving from port to port, carriers on a raid and covering forces go so. Forces
    sent after a contact, or to be off a base by a set hour, go the shortest way.
  - No convoy or oiler is sent by a way where the enemy's airfields alone make the danger 0.6, but for a convoy's last
    300 miles. Where those fields close every approach to a base, the staff sees so at once and looks for no way
    (`isShutOff`, 23 December 2026).
  - A convoy wants an escort for each three ships, and two more where the danger on its way is 0.3 anywhere: escorts
    first, then destroyers over what is kept for a base being fought for or for carriers. With none to be had, and a
    danger of 0.2 all along, it waits as long as its navy had it do (`waitsForEscortDays`),
    unless the base has less than a fifth of what it wants. Since 24 December 2026 (approved by the user that day; `air.md`, "Air operations") that is
    no time for Japan until 15 November 1943, whose convoys were not organised before then, and seven days from then until February 1945: they
    "would remain in port awaiting proper escorts" (Interrogation Nav 47, which gives no length). For everyone else, and Japan after that, three, as before (judgement).
  - From March 1944 one of Japan's escort carriers goes with a convoy of ten ships or more from a port where one lies (`escortCarriers`): they sailed with the Hi
    convoys to Singapore from January 1944.
  - The most escorts a convoy has, and whether its navy keeps off waters where ships were lost, is the navy's practice
    of the day (`src/data/shippingPractice/`): one, and no, for Japan until 15 November 1943. The user agreed to that on
    22 December 2026. Every other number here is judgement (Claude's calls).
- **Room at the far end (24 December 2026, `roomAhead.ts`).** A staff convoy, and a sailing of the home trade, is loaded
  with no more than there will be room for as it gets there: the base's room, less what it holds and what is at sea for
  it (convoys, and forces unloading, landing or sent there by the staff), and more by what it uses on the way and
  what the ships lying there want to fill their tanks. What ships yet to come will draw nobody can tell.
  - Its ships are the biggest that the load fills, or, for a load that fills none, the smallest that carries it. Those
    built to carry men are left for them, and one that can't steam the way isn't sent, while another lies there. A ship
    more isn't sent for less than three quarters of what she carries. The way is reckoned at 11 knots (judgement, both).
  - Before, the biggest ships lying there went full, whatever the base could take: 5,952 tons stayed aboard one
    for Umnak.
- **Convoys and fuel (13 December 2026).** A convoy's escorts are taken only if they can steam the way with a fifth over, or there and back where the destination has less than 2,000
  tons of oil. A convoy that has unloaded at a base with oil fuels there (300 tons an hour a ship) before it turns
  back. An oil convoy slows to 14 knots to fuel an escort below 70% from its cargo, and takes up its speed again
  once none is.

A submarine's patrols, her refits and the stores she takes to a garrison cut off are in `submarines.md`.

## The home islands' trade (23 December 2026)

The user's call: "yes to home trade" (`doc/submarine-design.md`, 4.17). `src/sim/logistics/trade.ts` and `turning.ts`; the numbers
are Claude's calls unless a data file names a source. The rules are the same for both sides, but only Japan has its country on the chart.

- **Use.** A base's `home` is what the country behind it uses of its oil and supplies in a day. `dayOfSupply` takes it before anything
  else, down to nothing: an empty home port has none for its ships, garrison or convoys. Japan's six cargo ports use 73,000 tons a day
  between them, and three oil ports 4,850.
- **The forces' stores.** What the forces draw at such a port (cargoes, its garrison, its aircraft, magazines filled) is counted in the
  country's use, not on top of it: shells and rations are made there of the goods it is brought. Until the evening of 23 December 2026
  seven home ports also made 26,000 tons a day of war stores from nothing. Kure and Sasebo now get theirs by convoy.
- **What is made.** A base marked `suppliesFromTheGround` gives its `suppliesPerDay` to whoever holds it, if that side has a home port.
  It is ore, coal, rice, salt and bauxite, counted as supplies, there being no other stock. No garrison is sent it.
- **Captured oil fields** come back in a straight line over a year from the day they last changed hands (`fieldsWork`). A side that has always
  had a field has all of it.
- **Which ships.** `tradeShare` in `shippingPractice/` is the share, by what they carry, of the side's cargo ships and of its tankers. Those on a
  voyage and those in port after one count towards it. Troopships never go.
- **A voyage.** Once a day, after the forces' convoys, each port with a cargo waiting is taken, the one with the most days of its output first:
  - It goes to the home port that is nearest for how full it is, by the safest way, and not at all by one the enemy's airfields shut or into a
    typhoon it would meet in its first two days.
  - It goes in ships lying there: the smallest on a voyage under 1,000 miles, otherwise the biggest.
  - Where there are too few, others come empty from the nearest port with some ("Ships for Dairen").
  - It waits for as many ships' cargoes as its navy sailed together, but no more than 20 days.
  - Ships of type `escort` go with it, one for each three merchant ships up to the navy's most, and never the fleet's destroyers.
- **In a storm's way** a ship at sea puts into a port, as every convoy does (`doc/ai.md`, "Typhoons").
- **In port.** Home from a voyage, a cargo ship is 18 days and a tanker 8 before it can sail again (`turning` on the base).
- The trade goes on when the player unticks "Convoys": the ships are the country's. A player who gives one a route takes it over.
- Its arrivals are not in the message log: there are a dozen a day.
- `node scripts/tradeWatch.ts [days] [scenario] [--seed=1]` follows it through a war. What it showed is in `doc/verification.md`.
- **Not in it:** Kyushu's coal and the rest of the coasting trade; the Army's and Navy's own traffic beyond the staff's convoys; what a lack of ore
  or coal does to a country, whose ports only run empty.

## Rebuilds as an order (7 December 2026)

The user's call (6 December 2026, agreeing the builder's proposal: "Yeah, agree with those proposals"; built on
"do staff airstrips rebuild as an order"). `src/sim/logistics/rebuild.ts`.

- Each state of a ship is a class record of its own, and a rebuild is a line on the ship (`rebuilds` in
  `src/data/ships/`): the class she becomes, the day it is open from, how many days it takes, the yards it can be
  done at, and her new name where she took one. Per ship, not per class.
- It is an order ("Rebuild as ..." beside her in her base's panel), the player's choice and never forced. From its
  day the ship's and the base's panels say what she could become, where and how long. She must be lying in port
  at one of the yards; the order asks once more, since it can't be cancelled. She can't sail while in hand, and
  comes out as the new class with its guns, tubes and aircraft and full tanks; her side is told ("Rebuild
  finished"). Time she was to spend under repair runs alongside it.
- It is open from its day in history whatever has happened in the war.
- A ship with two rebuilds (Kitakami) is offered both once both are open; having taken the later she is not
  offered the earlier.
- The staff gives the same order for the ships it runs, the first day one lies at one of her yards with a rebuild
  open: the other side's always, the player's where "Fleet operations" is left to it. It does not send a ship to a
  yard for the purpose.
- A war that opens after history finished a rebuild has it done (Saratoga in June 1942). A ship history had in
  the yard on the opening day is laid up there and comes out rebuilt on history's day (`rebuilding` on the
  scenario's laid-up entry): Nevada, California and West Virginia in both wars, and Taigei in June 1942. For those
  the player is not asked (the builder's call): it is how the war found them.
- The rebuilds: Chitose and Chiyoda to light carriers and Ise and Hyuga to hybrid carriers (moved off the old
  two-record mechanism, which is gone); Mogami as an aircraft cruiser; Tennessee, California, West Virginia and
  Nevada as rebuilt after Pearl Harbor; Saratoga with 5-inch twin mounts for her 8-inch turrets; Maya and Isuzu as
  anti-aircraft cruisers; Kitakami and Oi as fast transports, and Kitakami as a kaiten carrier; Taigei to Ryuho;
  Argentina Maru to Kaiyo; Scharnhorst to Shinyo. Twelve class records were made for them.
- The builder's calls: a rebuild names its yards, there being no docks in `bases/` (Kure, Sasebo and Yokosuka for
  Japan, with Nagasaki for Kaiyo; Puget Sound and San Francisco for the United States); a rebuilt ship is drawn
  as a likeness of her new class until that state is traced; Scharnhorst comes into Japan's hands at Kobe on 21
  September 1942, the day her conversion could begin, as a transport that can sail until she is taken in hand.
- How it works inside: a war keeps which of its ships have been rebuilt (`rebuilt` in its state). The data is
  shared by every war, so a rebuilt ship's record in it is swapped for one of her new class while her war is the
  one being run (`syncRebuilds`, at each tick, command and view). Nothing else knows a ship can change class.
- Not in: kaiten themselves, and Mogami's own floatplanes (she flies eleven of the type she had). The small fits
  of guns by date are minor refits ("Minor refits" below); radar stays the ship's own dated `sensors`.

## Minor refits (11 December 2026)

The user's call, 11 December 2026, asked how to handle Canberra's and Australia's classes being dated to their
1942 fits, so that the war of December 1941 gave them 1942 guns: "Could we handle this as a minor refit of some
kind? We already have the major refits. Maybe we need a minor one that happens automatically or something the next
time they go to port." Then chose, from the builder's proposals: a minor refit is taken at any base with a yard; it
starts automatically when she is in port on or after its day; and the player can defer it ("Defer refit" in her
panel), when she takes it the next time she is in port. `src/sim/logistics/refit.ts`.

- A refit is a line on the ship (`refits` in `src/data/ships/`): the class she becomes, the day it is open from and
  how many days it takes, sourced in her notes. Each fit is a class record of its own, as for rebuilds, and the
  ship's own `class` is her first fit in the theatre. The class she becomes must be her navy's, of her type and
  her length (the same hull), and not one she already was. Radar is not a refit: it stays her own dated `sensors`.
- A yard is a fleet base (`port: "fleetBase"`, and not one that repairs as something less), the kind `repairDays` in `supply.ts` calls a yard; it must be her
  side's and not under attack from troops ashore. There is no list of yards per refit.
- From its day, a ship lying at such a base with a refit due is taken in hand on the hour, without an order, for
  either side. She can't sail while in hand, and comes out as the new class with its guns, tubes and aircraft; her
  side is told ("Refit finished"). Time she was to spend under repair runs alongside it: she comes out when the
  longer is done.
- What she keeps (where it differs from a rebuild, which fills her tanks and always gives her aircraft again): her
  fuel, cut to the new tanks if they hold less; her aircraft, given again only where the new class carries other
  aircraft. Her damage is cleared and her magazines and tubes filled for the new fit, as in a rebuild.
- Her panel (at sea) and her base's ship list (in port) say "Refit due: <class> (<days> days)" or "In refit until
  <day>", with "Defer refit". Deferring lasts until she next sails from port (the builder's call on "the next
  time"): deferred in port, she stays out of the yard while she lies there and takes it on her next stay at a yard
  after sailing; deferred at sea, it holds through her next stay in port too. Deferred while in hand, she comes
  out as she was, laid up only for what laid her up before; the days she had done are lost. The switch reads "Take
  refit" while deferred, and taking it back has her in hand on the next hour if she lies at a yard. Command
  `DeferRefit` (`defer` true or false).
- No staff defers a refit: the AI's ships, and the player's under "Fleet operations", take theirs when they lie at
  a yard. The staff does not send a ship to a yard for the purpose.
- Refits come in history's order, each opening only after the one before was done (the data checks it). A ship
  that has let two or more come open (deferred, or at sea) takes the latest, which is her whole fit, for the days
  of them all together (the builder's call: the later class already includes the earlier work, and the summed
  days keep deferring from saving yard time).
- A war that opens after history finished a refit has it done. One that opens before its day, or during it, has
  it to come: she takes it when she next lies at a yard. A ship laid up at a yard on the opening day with a refit
  open goes in hand on the first hour, her repair alongside. A ship still to come into the theatre has, from the
  opening, every refit history finished before the day she arrives (she had it outside, as Nelson her three of
  1942-45 before joining in July 1945); one that arrives sooner, by a what-if, has those after it to come.
- A ship has refits or rebuilds, not both, for now (the data checks it): both move her along her own list of
  classes, and one list can't yet tell where she is on the other.
- How it works inside: a refitted ship is kept in the war's `rebuilt` beside the rebuilt ones, so `syncRebuilds`
  gives her the new class's record and nothing else need know. `refitting` and `refitDeferred` are on her state
  (STATE_FORMAT 12).
- In the data: Canberra, from her December 1941 fit (`canberra-1941`: single 2-pounders, quadruple 0.5-inch, no
  Oerlikons) to `canberra` by her Sydney refit of February to May 1942 (opening 1 February, 105 days, judged from
  the months the source gives); Australia, from `australia-1941` (her quadruple pom-pom of 1939, four single
  2-pounders, two quadruple 0.5-inch) to `australia` in October 1942 (14 days, judged: no source found gives its
  days). Each new class has a drawing record, her 1942 record with that refit's pom-poms taken off.

## Patched for passage (24 December 2026)

`src/sim/logistics/passage.ts`; when the staff does it is in `doc/ai.md`, "Damaged ships sent on". The user approved it on
24 December 2026 ("start all four"), told that ships lay in port until whole and were scuttled if it fell. The rules and figures below are
Claude's calls, set against the record in `doc/verification.md`, "Patched for passage". They are the same for both sides.

- **What a patch is.** A damaged ship laid up in port can be made fit for passage: her holes stopped, the water out, her
  steering, pumps and fire main working. What was destroyed, burnt out or lost stays so, and machinery that has stood in the water doesn't run. A shaft thrown by a torpedo stays stopped, its engines dead, till a yard mends her; the tunnel it opened is shut. She goes on what
  shafts she has, and one with none is towed.
- **How long.** The largest piece of work and half the rest, in days: 4 for a hold laid open and 2 for each more, 6 for a lost end, 10 for a cut girder, 3 for
  wrecked steering, 1 for a section of machinery to pump out, 1 for a bomb inside her, a quarter for a space burnt out, a fifth for a shell (4 at most). A quarter as long again at an
  anchorage with no repair ship.
- **What she can do.** She makes what her boilers and engines give, no more than 12 knots with a patch below the waterline and 10 with an end gone; her
  force goes no faster. Under 5 knots she must be towed: a ship of a fifth of her weight or more, whole, and no carrier or battleship, sails with her.
- **The patch comes first** in any repair. Until it is done nothing of hers has been opened. After it the yard opens her up, and to go to sea she must be
  closed again, which takes as long as she has been open and at most a week, as Mauritius and Sumatra were hurried away. A ship in for a refit, or laid up as the war opens, is a
  week closing up; with 90 days or more still to do she can only be towed, as Vendetta was, and with 300 she stays.
- **What can't be moved:** a ship being rebuilt, or sunk or aground at her berth, or one that would be mended as soon as patched.
- **The work is still owed.** A patch mends nothing for good. Work done on her before is to her credit at the next yard; damage since is added.
- **When a port falls** (`capture`) a ship still in the first of it, that can steam, goes as she is with her holes open. One opened up, or that can't steam, or has no oil, is scuttled as before.
- **Hit in port.** A ship damaged as she lay in port is now taken in hand six hours after, once her fires are out, and one already in hand has it added.
  Before, one that was whole when she was hit was never mended until she next came in from sea.
- **The player** orders it with the switch in the base's ship list (`doc/interface.md`), and can give her back to the yard with it. A staff that runs the player's operations leaves a ship given back where she is, unless the port is threatened.
- **Not in:** a patch failing in heavy weather, a yard's limit to the ships in hand, and which ship has the dry dock.

## Recalls (12 December 2026)

Asked for by the user, 12 December 2026, of the ships that left the theatre in history, Warspite above all: "could we
have some kind of system option where we'd be able to skip returns out of the theater to enable us to build a bigger
fleet than historically occurred? ... I would implement that directly into the gameplay as an option. Maybe ... you
as the commander get to say, 'Hey we're going to let the Italians run wild in the Mediterranean. It's less
important to us'", and "for the not-return I don't think we need to do anything extra". `src/sim/logistics/recall.ts`.

- A ship whose record has `leaves` is recalled on that day. Her side hears of it 30 days before ("Ship recalled",
  a notable message), and from then her panel and her base's ship list say "Recalled <day>", with "Keep her".
- Kept, she stays in the theatre for the rest of the war ("Kept in the theatre", with "Let her go" to take it
  back). Nothing is given up for it: what keeping her would have cost elsewhere is outside the chart.
- Not kept, she goes as before: on her day if she is in port, or when she next enters one ("Ship withdrawn"). An
  American ship goes by the Panama Canal instead: from that port she sails to Balboa under the staff and leaves the
  chart there, or round Cape Horn while the canal is shut long (`doc/simulation/canal.md`).
- Either side's player may keep its own ships; the staff of a side the computer plays never does, so its ships
  leave as they did.

## Unloading (22 December 2026)

The user's call: unloading takes hours, at a rate that is each base's own. Code in `src/sim/logistics/unloading.ts` and
`hourOfUnloading` in `convoy.ts`; the figures are Claude's calls unless a base's file names a source.

- A base's `unloading` says how cargo goes ashore there (over a beach, by lighter from an anchorage, at wharves) and how
  many tons in a day. Six are from opened pages: Nouméa 5,000, Guam 5,000, Wakde 2,500, Lingayen Gulf 2,000, Emirau 800 and
  Port Moresby 500. The other 230 are generated from the kind of port: an anchorage 1,200 over its beach, a harbour 2,500 by
  lighter, a fleet base 10,000 at its wharves.
- Men and oil have no rate on record for any port, so they follow from what they go in over: 600, 1,200 or 5,000 men an hour,
  and 100, 200 or 1,000 tons of oil. Landing craft in company add what they carry, except at wharves.
- A force with cargo that is told to enter port, and a convoy that has arrived, lies off until it is empty; the order's
  answer says about how long. With nothing aboard it goes in at once. All this time it is at sea: it can be found and
  attacked. It stops if it is given a route or falls into a battle, and what is still aboard stays aboard.
- Forces at the same port share its rate, the first formed being worked first.
- A landing on an enemy's beach, or where the enemy is ashore, keeps the rate of an assault (150 tons an hour), by the
  boats that carried the men in. On a quiet beach of its own side's the port's rate is used.
- **Men in small craft.** `MoveFlotilla` takes men as well as supplies, off the garrison's largest formations first. Sent to
  an enemy base within half its endurance, a flotilla lands them in one wave and goes back. The staff doesn't use this.
- **What it gets wrong.** A port's rate changes only at the bases that grow (below), so Naha stays
  at a generated rate though 22,200 tons a day went ashore on Okinawa in 1945 once ports had been built.

## Forward harbours (25 December 2026)

The user approved the design that day ("let's do your design on the forward harbors"). Code in `src/sim/logistics/harbours.ts` and `convoy.ts`; the rules are the
same for both sides, and the numbers are Claude's calls unless a source is named. Before, a staff convoy lay off a port to unload and took its ships home again, so
there was nothing in Truk or Palau for a raid to find.

- **Which.** A harbour or a fleet base as it stands today, or an anchorage with 20,000 tons of oil tanks on its file (Palau, Saipan, Kwajalein).
- **Ships are based there for the bases round it.** Every base that is no such harbour, or one given up as below, is served by the nearest one, unless that is a home
  port. A run goes to it each time it is down to half its stores. The cargo ships based at the harbour are as many as those runs keep busy: the time there and back at
  11 knots, unloading, and 18 days in port after each run, as in the home trade. There is no table of ships by port, and no date.
- **How they come.** Ships that arrive with a convoy stay while the harbour is short of them. Where it is still short the nearest port with some to spare sends them,
  with what stores it has for them ("Ships for Truk"). The home trade leaves them alone.
- **Its stores.** It keeps, over its own, the half of their stores that the bases it serves will next ask for, and sends them what it has over half its own wants. At a
  port whose supplies are ore and coal, stores brought by sea are counted apart (`stores` on the base), and only those are sent on.
- **They lie inside.** A staff convoy goes into such a harbour with its cargo aboard (`visiting` on the base) and its escorts tie up. The ships are worked first come,
  first served at the port's rate, and no ship faster than 400 tons a day by lighter or 800 at a wharf: Cherbourg's ships gave 384 tons a day each and later 716,
  Antwerp's 456 and later 1,100 (R. G. Ruppenthal, *Logistical Support of the Armies*, vol. II, chapter XIV, https://www.ibiblio.org/hyperwar/USA/USA-E-Logistics2/USA-E-Logistics2-14.html).
  What there is no room for goes home in them.
- **Then they wait for company**: as many as their navy sailed together, but no longer than it had ships wait for an escort (`shippingPractice/`).
- **A raid** goes for them as for any merchantmen in port. One sunk takes what is still aboard with her.
- **Called back.** On what it knows, a staff keeps ships from waiting in a harbour where the enemy's airfields alone make the danger 0.6 (the limit for sending a
  convoy at all), or where five ships have been lost in 60 days. All that lie there empty sail for where the last convoy came from (or the nearest home port), not waiting for company. Stores for
  the port's own men still come; those ships lie off and leave. It is used again a month after it was last too dangerous. That an enemy aircraft has looked at a harbour
  does not send them away: at Truk in February 1944 it sent the fleet away and not the merchantmen.
- **What the player sees.** Under "Stocks", a base's merchant ships, those unloading or waiting among the ones "more in port"; the message of a convoy's arrival with how
  long it will take to unload; and, with "Convoys" left to the staff, a message when ships are called back. With "Convoys" unticked nothing is based or called
  back, and ships that have unloaded are the player's to send. A player's own force enters port and unloads as before.
- **What it gets wrong.** Oil is not kept at a harbour for the bases round it, and tankers stay only where the tanks are too small for the fleet there. Ships of the fleet's train, ships
  with aircraft and ships waiting for orders are not there, and the garrisons round Truk are a tenth of the record's or less; so Truk has 4 to 6 merchantmen, not the numbers of
  February 1944 (`doc/verification.md`, "What a base uses").

## What a base uses (26 December 2026)

The user's call that day: bases call for what they really used, knowing that it makes supply harder for both sides and that Japan loses more ships at sea. Code in `src/sim/logistics/needs.ts` and
`supply.ts`; the rates are each navy's own (`supplyPractice/`, one file a navy, its army's men with it), and the rules are the same for all.

| A day | Japan | United States | Britain, the Dominions, the Netherlands |
| --- | --- | --- | --- |
| A man in garrison: food, fuel, stores, ammunition (kg) | 1.5, 1.0, 1.6, 0.4: 4.5 | 2.8, 4.8, 4.9, 0.4: 12.9 | 2.0, 2.0, 2.0, 0.2: 6.2 |
| A man in battle: the same with more ammunition (kg) | 1.9: 6.0 | 4.4: 16.9 | 2.2: 8.2 |
| Men on the ground for an aircraft, who live as a garrison does | 25 | 25 | 25 |
| Laying a runway, in all (tons) | 300 | 2,000 | 1,000 |
| A base being built up into a bigger port (tons) | 50 | 250 | 100 |

- **Sources.** Japan: the American handbook of 1944 (10 to over 30 pounds a man, ammunition 1 to 4.2, a South Pacific ration of 2.5 to 3.5) and six tons a thousand men on the Kokoda track. The United
  States: 45 pounds a man a day by class of supply, and 1,986 tons of steel plank to a runway. Britain: 18 pounds a man at Imphal. The addresses are in the files. Judgements: how the totals divide where
  no source divides them, ammunition out of battle, the 25 men, the runways of Japan and Britain, and the tons for building up a base.
- **Airfields.** What an aircraft draws when it takes off is as before ("A field's stores" below); the 0.15 tons a day it took standing is now its men's use.
- **The fleet's bases.** A ship in port with steam up burns the port's oil: 23 tons a day for a battleship, 31 for a fleet carrier, 15 for a cruiser, 6.8 for a destroyer (American figures of 1945, "not under
  way", used for every navy). Her crew takes food and stores. A base wants sixty days of the oil and stores that ships drew from it in the last week, where that is more than its kind of port keeps. Where its
  tanks hold less, tankers lie there full until there is room, as oilers were anchored in Truk's lagoon.
- **Building.** Work on a field takes the field's tons spread over its days, and filling craters a tenth of them; a base is sent building stores from the day its work began to the day it is done.
- **Short stores.** With less than 30 days of all it uses, a base feeds its men, gives those in battle their ammunition, and nothing else: ships live on what they have aboard, and nothing is built. So men cut off
  starve later than their stock divided by their use says, and "cut off" counts those days. The 30 days are a judgement.
- **What goes first** when there aren't the ships: a base that would be on short stores before any other, and one being fought for before the rest; then the emptiest. The handbook calls ration and ammunition
  "the principal items of daily requirements"; that ships were given out in that order is a judgement.
- **Landings** carry 45 days at the rate of battle, and men ashore use it. Armies on the road still use 4 kg a man, what they can carry.
- **What the player sees.** "Supplies last" under a base's Stocks counts all this; the merchant ships in port that can't sail yet are "unloading, waiting to sail or between voyages".
- **What it gets wrong.** What a crew ate at sea is not made good in port. A building programme late for want of stores still ends on its day. Food grown on the spot is not modelled: Rabaul lasts on its stock.

## Bases that grow (23 December 2026)

The user's call: "we absolutely have to let forward bases grow". Code in `src/sim/data/ports.ts`; the days and sources are
in `data/sources.md`, "Ports by date". The calls below are Claude's.

- **The record.** A base's `ports` lists what it became, for which navy and from which day: its kind of port, and where they
  are known its docks, tanks, rate of unloading and the kind of port it repairs ships as. `recordNow` gives a base's record
  as it stands today, and everything reads that: room, convoys, unloading, repairs, refits and the staffs. The end of the
  war and the scripts' score keep the port the base opened the war with.
- **When.** A base has what an entry gives from the entry's day, while that navy's side holds it. If its side took it later
  than in history, it has it as long after it was taken as history took: Majuro was taken on 31 January 1944 and was a fleet
  base on 13 February, so one taken on 1 May is a fleet base on 14 May. It is never sooner than in history, however early the
  base was taken. Where the work began on another day than the capture (Espiritu Santo, never taken by anyone), the entry says so.
- A base that changes hands is what it was when the war opened until its new holder's own entries fall due, counted from the day
  it was taken. One taken back starts again.
- **Its stock comes by sea.** The day it grows brings room and no oil. The staff's convoys keep it as they keep any port of its
  kind: 150,000 tons of oil wanted at a fleet base, 30,000 at a harbour, or six tenths of its recorded tanks where that is more.
- **Beside the home trade.** Japan's trade has a share of its tankers and cargo ships (`tradeShare`), and the staff's convoys to
  its forces, these lagoons among them, have the rest. The Allies have no home trade on the chart, and so all of theirs.
- A lagoon where the oil lay in storage tankers takes 20,000 tons a day, ship to ship: what Ulithi issued in February 1945.
  The other rates of unloading are those of its kind of port, or given on its file.
- **Repairs** go by the grade on the entry. Majuro, Eniwetok and Ulithi had repair ships and docks for a destroyer, so they repair
  as a harbour does and refit nothing. Manus from 12 October 1944 and Espiritu Santo from 31 December 1943 had docks for a
  battleship and are yards. Tawi-Tawi, Lingga and Brunei had nothing, and repair as an anchorage does.
- **What the enemy knows.** A side takes an enemy's base for what it was when it was last looked into, or when the war opened.
- **What the player sees.** The base's panel has its port and what it is to become and when ("Anchorage, fleet base from
  13 February 1944"); under "Stocks", its unloading and repairs. The chart draws it as its new kind. A message comes on the day.
- **What it gets wrong.** Nothing is ever taken away: Service Squadron Ten left Majuro for Eniwetok and Eniwetok for Ulithi, and
  here each keeps what it had. Docks and repair ships are not ships that can be sunk or sent elsewhere. Bombing a base doesn't
  put its day back.

## A field's stores (22 December 2026)

The user's call: a field with no supplies flies nothing (`sortieTons` and `drawSortie` in `src/sim/logistics/supply.ts`).

- An aircraft at a base takes what its men on the ground use, flying or not ("What a base uses" above). When it takes off it draws its fuel (0.5 tons with
  a crew of one, 1 with two or three, 3 with four to seven, 7 with more: a judgement) and the weight of its bombs or
  torpedo if it goes out armed. The quarter of a ton of ships' fuel oil that each drew every day is gone.
- With less there than one sortie takes, "There is no fuel or ammunition at the field." Aircraft can always land.
- Carriers fly on what they have aboard, as before, and seaplanes with a tender in port on what she has.
- "Supplies last" on a base's Stocks tab is what is there against a day's use by its men and aircraft at the last week's
  flying.
