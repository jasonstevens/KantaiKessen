# Playability: build note

Written 24 December 2026 by Claude Fable in the `playability` branch, for an Opus builder who knows only the
repository and this note. Line numbers are of the branch at `897fbdff`.

**Approved by the user, 24 December 2026**, asked whether to build groups 1, 2, 4 and 8 and the plain faults with the
settings below: "Yeah, let's follow your rec and just keep going until it's all done. Except 8, I don't give a fuck
about small windows." So everything here is to be built but group 8: groups 1, 2, 4 and the plain faults first, then
3, 5, 6, 7 and 9 to 12. The settings they were shown and approved:

- The arrival of a force the player commands stops the clock.
- A hit on a carrier or battleship of the player's side stops the clock.
- A card of ordinary news leaves by itself after 20 seconds; a card that stopped the clock stays.
- A war opens with nobody flying a player's carriers' aircraft, as now; the card says so, with one button that leaves them to the staff.
- A destination on an enemy base: carriers stop 170 nmi off, other warships 25, with "Go right in"; landings and bombardments go right in.

Not built, as recommended on the page: "Stay here"; "Go into port on arrival" (it stays "Enter port at ..." on the
card). Small windows: nothing is to be done for them, and new work is looked at on a window of 1440 by 900 or larger.

The user asked for a deep dive into what gets in the way of playing,
and said of the aim: "Just want it all to be very natural and easy to figure out how to play" and "I don't want a
lot of games to be too pushy". Six players went through the game and two checkers tried to prove each finding
wrong. What stood is joined into twelve groups on the page the user chooses from,
`mockups/playability/index.html` (it opens from disk). Build only what the user approves from that page, and put
their words here and in `doc/interface.md` when they do. Every call below is Claude's unless it says it is the
user's.

This note replaces the note of four fixes that stood here: those four are folded into groups 1, 2 and 4, corrected
by what the checkers found (the last section says what was wrong with them).

## Where the findings are, and how they are named

The page uses no finding numbers; this note does. A = the Allies' opening hour, J = Japan's, Al = the count of
alerts, C = carrier and night battles, L = landings, W = the war run for months. "Q1" and so on are the checkers'
own questions. The players' and checkers' papers are not in the repository; what a builder needs from them is here.

## How to read the mockups

Each screen in `mockups/playability/frames/` is the game's own markup and stylesheet, frozen from the running game
on 24 December 2026, with the chart as a picture. `mock.js` adds the proposed parts using the game's classes;
`proposed.css` holds the new rules, each of which is to become a rule of `src/ui/app.css`. A class beginning `np-`
is the mockup's own name: choose the real name when building. `day-data.js` is two recorded days of messages, each
with what the installed settings and the proposed set do with it; `bases-data.js` is the Allies' own view of their
bases on 8 December 1941 and their ships lost by 26 April 1942 in one played war. The mockup draws a route and its
figures itself after a click; the game already does that, and nothing of that drawing is to be built. `fonts/`
holds a copy of the logo's font, which `app.css` asks for by a path of its own. A frame is asked for a fix by
`?fix=who|dest|clock|day|bases|load|land|report|diary|times|bar&v=now|a|b&view=...`. Where a
caption says a figure is made up for the picture (the carrier timings, the hits in the action report), it is.

## The trap under several groups: the message log is an input to the simulation

`state.messages` is read by the simulation in four places: `src/sim/air/staff.ts:363`,
`src/sim/ai/theatre.ts:1140`, `src/sim/ai/carriers.ts:500` and `src/sim/combat/submarine.ts:334`. The state keeps
400 a side (`src/sim/detect/messages.ts:125`); the view passes on 200 (`src/sim/view.ts:527`). So:

- Change a message's kind, its ids or names, drop a message, add one, or change the 400, and wars play out
  differently. That is allowed where a group says so, and then every bench is run again and the change is said.
- Wording is mended in `src/ui/intel/describe.ts`, not by changing what the message holds, wherever that will do.
- A new field on a message that those four readers do not look at (a weight, a staff mark) changes no war, and a
  message holds its kind's name, so it changes no save format. Check each of the four readers before saying so.
- A record that outlasts the 400 is kept apart from `state.messages` and never read by `src/sim/` (group 3).

Other traps the checkers found are with their groups: `src/worker/alerts.test.ts:9` pins `contactSighted` to
`pause`; two tests in `src/sim/detect/claims.test.ts` pin the claims as they are; `fuelAtSea.test.ts:89` tests a
force under way and should stand.

## What does not change

- The user's calls on alerts (5, 6 and 11 December 2026, `doc/interface.md`): four actions (Log, Show, Slow, Pause),
  two columns (your forces, the staff's), the bell on each card, "Dismiss and resume" on a sighting, the stack at
  the bottom left ("Okay, alerts bottom left."). The installed table of which kind does what is Claude's and may
  change.
- The staff's switches open as they do now (`createState`, `src/sim/state.ts:615`): `airMoves: false`,
  `convoys: true`, `looks: false`, `operations: false`, `submarines: true`, `troopMoves: false`.
- A force is not taken into port unasked (the user, 11 December: "When they reach a destination they have to be
  manually entered into port. That doesn't seem great ... even if it's just a check with a pop-up"; built as "Enter
  port at ..." on the arrival's card).
- A lone ship is her own title everywhere the force would be named (the user, 11 December).
- The top bar's buttons are icons alone (5 December); the clock strip's keys are each named by what a second covers
  (5 December); the forces list folds when something is selected (11 December).
- "A switch never moves what is round it" (`CLAUDE.md`): every mend below keeps room for what comes and goes.
- The right-click that sets a destination stays.

---

## 1. The clock and alerts (A1, A2, J9, Al1 to Al6, C6, C14, L10, W2)

Built 24 December 2026 on the branch `play-alerts`, with the user's three settings; as built: `doc/interface.md`, "The clock and alerts".

**Causes.**
- A contact found again is told as a new one: `src/sim/detect/contacts.ts:272`. Seven in ten stopping sightings.
- A message carries no weight, no newness and no mark of who runs the thing: one kind covers a carrier force and a
  tug. `tell` (`messages.ts:128`) marks an event the staff's only through a task force's id, so anything about a
  base takes "your forces".
- The staff's ships' events are told without the mark: `src/sim/combat/engagement.ts:499, 506`,
  `src/sim/combat/damage/state.ts:97`, `src/sim/air/attack.ts:598, 615, 765`. A plain fault.
- "Slow" writes over the chosen speed: `src/worker/simWorker.ts:87` sets `compression = 1` and keeps no memory.
- "Resume" is offered only where `action === 'pause' && message.kind === 'contactSighted'`
  (`src/ui/panels/Alerts.tsx:146`; `onResume`, `App.tsx:733`).
- One card per message (`useSim.ts:93`), four shown, the one that stopped the clock possibly hidden; "N more" is a
  label.
- A force on a covering order tells "reached the end of its route" each hour (`src/sim/ai/contest.ts:299`,
  `hourOffBase`): 42 in thirty days for one force (J12). Mend before arrivals may stop the clock.

**The mend.**
1. *What stops the clock.* Each message is given, where it is told, what the worker needs: whether an enemy force
   is large (four or more ships not all submarines, or any carrier, battleship or battlecruiser), whether it is
   new, first known to be large, or found again after a day or more; whether a ship of the side's lost or crippled
   is a cruiser or larger; whether a raid is still coming in or already overhead; whether a landing is the side's
   own or the enemy's. Either split the kinds or add a weight to the message; a kind alone cannot tell.
   The installed table (`src/worker/alerts.ts:21`) then reads:
   - Pause: large enemy force (new, first known so, found again after a day); enemy landing on a base of the
     side's; loss or crippling of a cruiser or larger, whoever runs her; raid coming in on a force the player
     commands; out of fuel; and the kinds that ask something (Ship disabled, Running dry, Captain's decision,
     Battle begins, Leaving advised).
   - Show: small new contacts, the side's own landings, raids overhead, ships hit, ships sunk below a cruiser.
   - Log: contact lost, contact found again within a day, aircraft sighted, and the air events of a base whose air
     the staff runs (raid detected, base bombed, a look, its own strikes' results: mark them `staff` in `tell` when
     `staffRuns(state, { baseId }, side)`; landings, bases lost and sightings of forces stay the player's).
   - Nothing is installed as Slow. Slow stays one of the four actions.
   `doc/interface.md` says events about a base "have no task force and take Your forces": a builder's rule, to be
   rewritten with this.
2. *One speed chosen, one in force.* The worker keeps the speed the player chose apart from the speed in force.
   A pause or a slow changes only the second. "Resume" and Space put the clock back at the chosen speed.
3. *"Resume at {speed} a second"* on every card whose action stopped the clock, last in its row; where the row has
   a primary button already it is not primary. Its `aria-label` stays "Dismiss and resume". With "Go to" alone it
   fits the card's one row; with "Watch" as well the row wraps to two, as "Enter port at ..." makes it wrap today.
4. *One event, one card.* A card has a key (a raid's id; a ship's id for hit, crippled, sunk; kind and minute for
   sightings); a later message with the key replaces the card's words and keeps its place.
5. *The stopping card is the lowest and always in view.* "N more" opens Messages. A stopping card has no "Clock
   paused" label: "Resume at ..." says it, and with the label the row does not fit the card's 340 pixels (today
   "Clock paused" and "Clock slowed to 1×" stay on cards after the clock is running again).
6. *A sighting's words say where* ("Enemy force 120 nmi north of Wake Island: 2 battleships, 4 destroyers").
7. *Until the clock first runs* in a war just begun or loaded (`simWorker.ts:287`, `170`), the strip's one line is
   "The clock is stopped. Choose a speed in the top bar, or press Space, to start it." It goes the first time the
   clock runs and does not come back until another war is begun or loaded (`App.tsx`, passed to `MessageLog`).

**For the user** (on the page): whether an arrival of a force the player commands stops the clock; whether a hit
on a carrier or battleship stops it (counted once a ship in twelve hours: 0 to 7 a month); whether a card of news
leaves by itself after twenty seconds.

**Touches.** `src/sim` lightly (a field on the message, the staff mark in `tell`, not telling a covering force's
hourly leg), `src/worker`, `src/ui`. No save format change if the message gains only optional fields. Determinism:
the staff mark and a weight change no war if the four readers ignore them; not telling the hourly "end of route"
removes messages, so wars may change: measure. Settings are kept in the browser (`alerts.ts`); a player's own
changes should survive, and only kinds they never touched take the new defaults.

**Tests.** `alerts.test.ts:9` changes with the table. Unit: each rule of the table on a made message (large and
small force, found again at 23 and 25 hours, a cruiser and a destroyer lost, a raid at a staff-run base). Worker:
a slow then "Resume" gives the chosen speed; two stopping messages on one tick leave one stop. Browser: every
stopping card has "Resume at ..."; the stopping card is in view with six cards waiting; nothing in the top bar
moves when the clock stops or starts.

**Counts to hold the build to** (times in thirty days the clock stops or, as installed, drops to 1×, with no
orders given; installed, proposed, proposed with arrivals): Allies December 1941 1,119 / 112 / 129; Japan December 1941 506 / 28 / 43; Allies June 1942
566 / 8 / 14; Japan June 1942 296 / 9 / 22. One seed each, a second seed agreeing for two.

## 2. Who runs what (J2, A3, A7, C3, C12, W1, W6, W10)

Built 24 December 2026: `interface.md`, "Who runs the fleet"; `ai.md`, "The player's fleet and its aircraft go together".

**Causes.**
- "Fleet operations" is the third of six switches at the foot of `nav.forces` (`StaffSettings.tsx`), off as a war
  opens, with nothing at the war's beginning that asks.
- A player's carrier force opens with nobody running its air and no patrol (`src/sim/air/squadrons.ts:209-213`);
  bases open with the staff. The only sign is a switch inside "Air operations", labelled "All ships" (C12).
- **Plain fault:** the staff takes a force and not its air. Forces the staff forms fly under it
  (`src/sim/ai/theatre.ts:302-312`); forces it takes over do not (`theatre.ts:1424, 1566, 1609`; `SetMission`,
  `src/sim/command.ts` about 522).
- **Plain fault:** three paths leave a force the player's with no orders even when the staff has the fleet: ships
  that flee a fallen base (`src/sim/land/invasion.ts:114`; only submarines get `staff`, line 125); ships left with
  a disabled ship (`src/sim/combat/disabled.ts:497`); ships left waiting for oil
  (`src/sim/logistics/dryShip.ts:151-154`). The collectors (`theatre.ts:1424` daily, `1570` hourly) skip a
  player's force without `staff`.
- **Plain fault:** a force that stood by a cripple keeps her name after she sinks: `settle()` in `disabled.ts`
  never renames; the "leave her" path does (line 395).
- A towed cripple is brought to the port's position and never enters (`disabled.ts:329-343`, `bringHome`). That is
  the recorded call above and is left.

**The mend.**
1. *The fleet's question as a war begins.* `WarChoice` (`src/ui/setup/WarChoice.tsx`) gains a third
   `fieldset.war-keys` after "Side": legend "Fleet", "You run it" over "Ships wait in port", "The staff runs it"
   over "Sails the fleet, flies its aircraft"; "You run it" chosen to start with. Both forms use it
   (`SetupScreen.tsx:98`, `NewWarDialog.tsx:34`). `WarChosen` gains `fleet`; `startWar` (`App.tsx:360`) passes it;
   `newWar` (`useSim.ts:226`) puts `staffFleet` in the `new` message (`protocol.ts:45`); the worker's `case 'new'`
   (`simWorker.ts:270`) applies `SetStaff` for `operations` through `applyCommand` when set. A field of the message
   and not a second message, since a command sent after a `new` that failed would switch the war still open. The
   front page's plate is one row taller for every tab (`.front-slot`, 214px to 268px).
2. *In the war.* A block, "Who runs the fleet", the last child of `nav.forces`, `position: sticky; bottom: 0`:
   keys "You" and "The staff", a line of three lines' room ("Warships wait in port for your orders, and carriers
   fly nothing until you say." or "The staff
   sails the fleet and flies its aircraft. Any force is yours when you order it."), and "Left to the staff: N of 6"
   which scrolls to the six switches. On the folded rail: "Fleet" and two small keys. It shows
   `view.staff.operations` and sends `SetStaff`, as "Fleet operations" does (`App.tsx:469`).
3. *The staff takes the air with the force and gives it back with it.* Where the staff takes a force
   (`theatre.ts:1424, 1566, 1609`, `SetMission`), set its ships' air to the staff's; where the player takes it back,
   to the player's.
4. *Strays.* Set `opening` (`src/sim/taskForce.ts:164`) on a force the game makes for the player's side by the
   three paths. The hourly line then takes it if and only if Fleet operations is the staff's; any order of the
   player's clears it. Tried on a played save of 26 April 1942: all six strays were the staff's 36 hours on. Do not
   set `staff = true` outright: that would take them with the switch off. Rename in `settle()` as line 395 does.
5. *"Awaiting orders".* `TaskForceView` gains `awaitingOrders`, worked out in the view and stored nowhere: a force
   of the side's that is not the staff's, with an empty route and none of `mission`, `patrol`, `landing`, `convoy`,
   `unloading`, `bombarding`, `rendezvous`, `sheltering`, `awaitingOil`. Corrected from the earlier note: a force
   in `battle` whose route has run out, and one `disabled` whose tow has reached its port, do count. One mark: the
   force's diamond filled amber (`#e3b64a`, `layerDraw.ts:34`) on the chart (`draw.ts:654`), at the right of the
   name's line in the list (room kept on every row, `ForcesTree.tsx:56`), on the card after the buttons (hidden
   with `visibility`). A key under the search, "Awaiting orders" with the count, narrows the list; at nought it is
   dimmed in its place. A third count on the rail.
6. *A force with aircraft says who flies them.* On the card, a line of two lines' room: "No fighters aloft." (or
   "6 fighters aloft."), then "Nobody is flying its aircraft." with "Leave them to the staff", or "The staff flies
   its aircraft" with "Fly them yourself". The Aircraft tile's note says "ready, none aloft". The button sends what
   the sheet's switch sends. Label that switch "The staff flies all of them", not "All ships".
7. The Admirals panel uses `forceTitle` as everything else does (W10; `App.tsx:406/407` also matches "Task Force N"
   only with those capitals: match both).

**For the user:** who flies a player's carriers as a war opens (kept as nobody, and said, is what is drawn; the
default is not a recorded call); "Stay here" (below).

**"Stay here", only if the user picks it.** A button beside "Set destination" (`aria-pressed`); a force told to
stay is not marked or counted and its line reads "Staying here, as ordered."; any order ends it. It needs a
command in `src/sim/command.ts` (in name order), a field on `TaskForce`, `STATE_FORMAT` raised, and the staff kept
off such a force.

**Touches.** Items 3 and 4 are `src/sim` and change wars with a player (not a war with none: the strays' mend was
run with no player and was the same to the last digit). No save format change (`opening` exists). Items 1, 2, 5,
6, 7 are the worker's message and the interface.

**Tests.** Unit: a war begun with `staffFleet` true differs only in `operations`; a force the staff takes over has
its air run by the staff and a patrol ordered by the next hour; each of the three stray paths sets `opening` and
the hourly collector takes the force with the switch on and leaves it with the switch off; `awaitingOrders` by
rule. Browser: the keys and "Fleet operations" follow each other; nothing in the list, the form or the card moves
when a key or the air's button is pressed (compare boxes), at both sizes.

**What it does not do.** Sent to Wake in eight replays the Carrier Striking Force lost 16 of 48 carriers with
nobody running the air, 12 with the staff, 17 with six fighters up from each; at 24 knots, 5. Course and speed
decide it, which is group 4's line about the bombers' reach.

## 3. Being told what happened (C1, C2, C18, C19, A4, A5, J4, J16, Al7, L6, L8, W3)

*Built, 24 December 2026 (`doc/interface.md`, "Being told what happened"): items 1 to 5 and the bombs of item 6.*

**Causes.**
- `claimAfterAction` (`src/sim/detect/claims.ts:184-193`) lets every ship claim the same unnamed enemy.
- `takenFor` (`claims.ts:89-103`) gives a claim the type the contact holds most of, not the type attacked; `SINKS`
  then asks less of it.
- A strike's report has no type: "Claims 3 bomb hits" (`src/sim/air/attack.ts:576-580`).
- A strike on a base is sent with the target's `baseId` (`reportBaseAttack`, `attack.ts:765`) and
  `describe.ts:98` words it as the strike's home.
- Bombs are left out of a ship's "Hits" (`DamageControl.tsx:314`; `damage.bombHits` is not passed by
  `view.ts:883`; her record is written for a bomb only on a flight deck or in a hangar, `hits.ts:212, 214, 240`).
- The log is 200 lines for everything (`view.ts:527`), 400 in the state.
- Nothing is told while a fight ashore lasts; abandoning a ship is not logged (`officer.ts:103`) though the
  salvage party is (`officer.ts:122`).

**The mend.**
1. *Claims.* One claim per enemy ship per action, of the type of the ship attacked as her attackers made her out.
   Overclaiming stays (it comes from hits believed and ships lost to sight while burning or stopped). `src/sim`,
   changes two tests in `claims.test.ts` and every war's course (the staffs plan by claims): run the night benches
   and the whole-war measure again. No save format change.
2. *A strike says what it attacked:* "3 hits claimed on a carrier, left burning". The message gains the type; the
   words are in `describe.ts`.
3. *A strike on a base is worded as a strike on it:* mend in `describe.ts`, not in the message.
4. *One card when an action ends, with "Report".* A sheet: the enemy as made out; each enemy ship attacked with
   hits claimed, when last seen and how she looked, and the claim; the side's own ships lost and damaged; when he
   was lost to sight. Only what the side's view holds: no name unless identified, nothing "sunk" unless seen to
   sink. Built from the view after mend 1; the six claim messages still go to the log (their kind and count are
   read by the simulation), and the card stands for them in the stack through group 1's key.
5. *"War diary".* A record kept for the whole war apart from `state.messages`, never read by `src/sim/`: ships
   lost and crippled, bases taken and lost, landings, each action's report. It is in the state so it is saved:
   `STATE_FORMAT` raised. In Messages it is the first key, set apart, and does not count against the 200.
   Cheaper first step, no format change: the view already holds the side's ships lost with dates
   (`view.lost`, shown in Intelligence); the mockup's diary is drawn from that alone.
6. *A line each day while a fight ashore lasts* (with group 5), and bombs counted in "Hits".

**Tests.** Unit: six ships hitting one burning enemy make one claim of her type; a claim never names a ship the
side has not identified; the report's rows come only from the side's view (build it from a view with the truth
withheld and compare). The diary is never imported under `src/sim/ai`, `air`, `combat`.

**The view, as built** (24 December 2026, `src/sim/diaryView.ts`):

- `view.diary` is `{ total, latest }`: how many entries the side has, and its last 100, the oldest first. The whole of
  it is `diaryView(state, world, side)`: a long war's runs to thousands, too many to copy with every view, so the
  worker is asked for it (`diary`, in `src/worker/protocol.ts`) when "War diary" is pressed.
- An entry (`DiaryView`) has `id`, `time`, `kind` and, where they apply, `position`, `baseId` and `baseName`, `shipId`,
  `shipName` and `shipNavy`, `taskForceName`, `contactId`, `near` (where it was, in words), and `detail`, in the words the side was told in. The kinds: `action`, `airAttack`,
  `baseLost`, `baseTaken`, `landing` (with `enemys` where it is his on the side's base), `merchantsLost` (a day's nameless
  ships together, `count`), `shipCrippled` (once a ship a day), `shipLost` (a submarine's never says how) and `strike` (on ships; raids on bases
  are left to the log).
- An `action`, a `strike` (a day's on one contact, or on the ships in one harbour) and an `airAttack` (a day's raids on one force
  or harbour) carry `report` (`ReportView`): `began`, `ended`, `night`, `forces`; `enemy`, his forces as made out; `attacked`,
  his ships fired on, each with the hits believed, when and how she was last seen, and `claim`, `claimed` or `seen`; `own`, the
  side's ships lost, crippled and hit, with `sank` for one that went down within a day; and the `strikes` and `raids` one by
  one. It is only what the side could know: a name only where the ship had been identified.
- The messages an entry stands for carry its id (`report`) or the action's (`engagementId`), which nothing in the war reads.
- It is written by `tell`, in `detect/messages.ts`, and a test finds any other file of the simulation that names it.
- What a strike attacked is in the words of its message (`hitsClaimedText` in `claims.ts`), not worked out in `describe.ts`: only the
  simulation has the claims section by section.

## 4. Giving a force its destination (J3, J10, J11, A15, C4, L13, Q3)

Built 24 December 2026: `interface.md`, "Giving a force its destination"; `ai.md`, "Turning for home".

**Causes.**
- A destination is a right-click only (`Chart.tsx:530`, `App.tsx:532`); the words for it are the card's line when
  none is set.
- The card prints the position (`TaskForcePanel.tsx:184, 211`).
- `SetRoute` (`command.ts`) sends any force to the base's own position whoever holds it, and ends whatever the
  force was doing.
- `SetMission` for "Return to base" empties the route and leaves the rest to `hourOfMissions`, on the hour
  (`command.ts:522-560`); a force in an engagement on the hour, even with no shot fired, is skipped
  (`theatre.ts:1658-1665`). The staff's own `goHome` (`theatre.ts:1666-1679`) does the same: median stop 60
  minutes over 141 turnings for home.
- The search leaves out a base with no ships or aircraft (`ForcesTree.tsx:84-99`).

**The mend.**
1. *"Set destination"* on the card, always there (`TaskForcePanel.tsx`, `actions`, line 143, which always renders
   its `.panel-buttons`; a lone ship's card gets it from the same, `ShipPanel.tsx:106`). Pressed it stays lit, the
   canvas has a cross (beside `measuring`, `Chart.tsx:472`), the bound line says what to do, the next click
   (`Chart.tsx:505-527`) calls `onDestination(position, baseAt(event))`. Esc or the button again gives it up
   (`help/keys.ts`, `GAME_KEYS.close`). One state in `App.tsx`; it ends when the selection changes or the ruler is
   taken up.
2. *A base is named:* "To Hilo, 214 nmi, arrives ...". Open sea stays a position.
3. *A stand-off at an enemy base.* An optional field on `SetRoute`, using `stopShort` (`src/sim/ai/convoy.ts:263`):
   carriers in the force, 170 nmi (the staff's raiding distance, `theatre.ts:124`); other warships with no troops,
   25 nmi (the staff's covering distance, `theatre.ts:655`; the longest coast gun reaches 24.3); troops aboard or a
   bombardment ordered, right in. The card: "Stops 170 nmi off Wake Island: striking distance, clear of its guns."
   with "Go right in". The two distances are for the user to see first.
4. *How long within reach.* Under the buttons, in room kept (three lines): "Within reach of bombers from Pearl
   Harbor (650 nmi) for the first 1 day 14 hours at 13 knots." From the reach the chart already draws
   (`chartView.ts:208`, `enemyAir.radiusNmi`), worked in the interface from the route; only known enemy air.
5. *A destination that is the place a landing or bombardment is already ordered for leaves that order alone.*
6. *"Return to base" sails at once,* in `SetMission` and in `goHome`, and a force in an engagement with no shot
   fired may go home.
7. *The search finds any base* (group 6).

**For the user:** the two distances; and "Go into port on arrival" as a tick when the destination is a base of the
side's, which touches the recorded call above and is drawn as not settled.

**Touches.** 3, 5 and 6 are `src/sim`; no save format change (an optional field of a command; a route's last point
moved). 6 changes wars with no player: measure again and say so. The rest is the interface.

**Tests.** Unit: `SetRoute` to an enemy base with carriers ends 170 nmi short along the route, with troops ends on
it, with "go right in" ends on it; to the base a landing is ordered for keeps `landing`; "Return to base" gives a
route in the same step. Browser, task force and lone ship, globe then flat chart: the button lights and the canvas
has the class; Esc and a second press put it out with no route; a click on open sea and on a base's marker; a
right-click with the button out; the card's box the same in every state; a drag while choosing sets nothing.

## 5. Landings (L1, L2, L4, L7, L8, L9, L11, J6, A11)

*Built in the simulation, 24 December 2026: items 2 and 4 to 7, and what item 3's block needs (its shape is at the end of this group).*

Item 1 built 24 December 2026 (`doc/interface.md`, "The panels after the playing"). Items 2 and 3 built 24 December 2026 (`doc/interface.md`, "Landings").

**Causes.**
- The loading form's `onSubmit` clears itself whatever the answer (`BasePanel.tsx`); nothing says the room before.
- An arrival within 50 nmi of an enemy force is never told: the engagement opens, `routeCourse`
  (`src/sim/ai/battleAi.ts:164-170`) drops the last waypoint, and `src/sim/step.ts:70-81` skips a force in action
  before the line that tells `taskForceArrived`. Plain fault.
- "Land troops at ..." is the last thing in the Orders sheet (`TaskForceLogistics.tsx:53`).
- Orders to men ashore are on the enemy base's panel and are read once a day (`dayOfOrdersAshore`).
- Men cannot be taken off by the player: `embark` (`src/sim/ai/runs.ts:212`, 600 men an hour) is the staff's own,
  used only after 21 days with no supplies (`src/sim/ai/ashore.ts:18-21, 58`).
- An air attack gives a stopped force its top speed on its last heading (`src/sim/air/action.ts`,
  `openAirAction`) and nothing brings it back; beyond 10 nmi the landing order is deleted without a word
  (`src/sim/land/invasion.ts:186-189`). Plain fault.
- Stores landed beyond a base's room vanish (`invasion.ts:231`); `settleCargo`
  (`src/sim/logistics/supply.ts:119`) drowns men by every ship's possible room. Plain faults.

**The mend.**
1. *The form says the room as it is filled:* under the troops, in room kept (three lines), "Room for 3,210 men in
   the ships chosen; 12,000 ticked. 8,790 too many: 11 more KPM steamers would carry them." (it offers only
   ships the base has) from `base.garrison[]` and `base.shipping[]`, both in the view. "Form task force" is disabled in its
   place with the reason while they do not fit. A refusal leaves the form as it was.
2. *Arrival is told* where the last waypoint is dropped, or when the action ends with the route run out. Its card
   carries "Land troops at {base}" when the force has troops and lies within 10 nmi of an enemy base, as it carries
   "Enter port at {port}" off one's own.
3. *The force's card holds the landing,* a block always on the card of a force with troops: men aboard and what is
   believed of the enemy there with its age and source (`staffView`; the garrison's believed quality is left out of
   the view, `src/sim/staffView.ts:80`, so only men can be said); "Land troops at ..."; "Take the men off"; the
   order ashore as three keys (Attack, Hold, Leave to the staff); a line of how it stands.
4. *"Take the men off":* one command (in name order) that uses `embark`, the order kept on the force, the staff
   kept off the same men.
5. *A force pushed off its beach returns to its place* when the raid ends, and a landing order is never dropped
   without a message.
6. *A line each day while a fight lasts* (told as a message of its own kind; mind the trap: a new message each day
   changes what the four readers see, so check each).
7. Stores beyond the room stay aboard; men drown by the room they were in.

**Touches.** 2, 4, 5, 6, 7 are `src/sim` and change wars; 4 adds a field on the task force, so `STATE_FORMAT` is
raised. 1 and 3 are the interface.

**Tests.** Unit: an arrival within 50 nmi of an enemy is told once; a force driven 12 nmi off returns and keeps
`landing`; `settleCargo` with a destroyer sunk and transports with room drowns none; taking men off moves 600 an
hour and ends with none ashore. Browser: the form's line at 3 attack transports and one division; the form after a
refusal; the card's block the same size before, during and after a landing.

**The view, as built** (24 December 2026, `src/sim/landingView.ts`; the block is a second round's):

- `taskForce.landingParty` is there for a force with troops aboard, one lying off men of its side's who are fighting
  ashore, and one taking men off. `aboard` and `room` are men; `doing` is `{ what: 'landing' }` or
  `{ what: 'takingOff', men }`, the men it has so far.
- `at` is the base it lies off (`off: true`) or that its route ends at (`off: false`), and is missing at sea with neither: `base`,
  `name`, `ours` (`men`, `storesDays`), `enemy` (`men`, `asOf`, `from`: `record`, `landingSeen`, `patrols` or `fought`),
  `landRefused` and `takeOffRefused` (why not now, in words; missing when it can), `takeOffHours`, `attacking` (`ours`,
  `theirs`; only with a fight ashore) and `ordered` (true to attack, false to hold, null for the staff).
- The keys send `Land` (`taskForceId`, `base`), `TakeMenOff` (`taskForceId`, and `stop: true` to leave off) and `SetLandOrders`
  (`base`, `attack`: true, false or null).
- New messages: `fightAshore`, each day of a fight; `landingOver`, the end of a landing order and why; `menTakenOff`.

## 6. Seeing the bases together (W5, L3, L13, J11)

Built 24 December 2026: `interface.md`, "The bases together".

**Cause.** The list shows forces, air groups and ships in port; a base with neither is in no section, and the
search (`ForcesTree.tsx:84-99`) reads only what the list holds.

**The mend.** A "Bases" section in `nav.forces`, closed until opened. One row a base in the list's own two-line
form: name; then oil as a share, supplies in days, men, room for men in the transports lying there, aircraft, each
only where there is any; amber where oil is under a quarter or supplies under thirty days (the port list's own
threshold, `ShipList.tsx:198`). Four keys in one row, sized to their words: All, Running short (shortest first),
Troops, Transports. The search finds any base by name, the enemy's as far as the side knows them, in a section
shown only while searching. A row opens the base's panel.

**Touches.** The interface alone; all of it is in the view.

**Tests.** Unit: the rows' figures by rule from a view. Browser: the keys' counts equal the rows shown; "Tulagi"
finds one row; the keys never move as they are pressed; 179 rows scroll without the pinned block moving.

## 7. Carrier battle timings (C8, C9, C10, C13, C21)

*Built in the simulation, 24 December 2026: flights on an abandoned carrier are struck, and aircraft in the air with no deck left are warned of once (`noDeckLeft`).*

Built 24 December 2026 (`doc/interface.md`, "The panels after the playing"), but for the flights of an abandoned carrier, which go with the simulation's faults.

**Causes.** `deckOutUntil`, `phaseEnds` and `deckSeconds` are in the simulation and not in the view. A raid's card
names `foundBy` (`src/sim/air/direction.ts:112`), the nearest watcher, as though the target. `strikeBelow`
(`src/sim/air/flights.ts:308`) is called only when a surface action opens (`convoy.ts:228`), never on abandoning.
`.air-cap input` is 5em (`app.css:4114`).

**The mend.** The view carries each flight's next times and the deck's; a flight's line ends "ready about 05:40 ·
away by 05:50 · back about 09:10"; the deck says when it is next free and when a damaged deck works again; a
raid's card says "seen by {force}", "overhead about 05:18" (from range and a speed the side could estimate, said
as "about") and "No fighters aloft to meet them". Flights on an abandoned carrier are struck. The field fits five
digits.

**Not drawn, for later:** "keep this search up" (C13): an order that repeats, `src/sim`, likely a format change.

**Touches.** The view and the interface; striking flights on abandoning is `src/sim` and changes wars slightly.

## 8. The top bar and small windows (A13, J7, Al9, W14)

**Cause.** `.top-bar` is one row of 1,477 px: `.logo` (seal and name), flag, `.clock` (`min-width: 13.5em`), the
telegraph's eight keys, three groups of icon buttons. The front page stacks at `max-width: 1100px`
(`app.css:1497`).

**The mend, as drawn** (`proposed.css`, the last rules): below 1,500 px the logo's name is hidden and the seal
stays; below 1,200 px each speed's "a second" is hidden and said once after the strip, the date takes two lines,
and the gaps tighten. Every button keeps its place in the row. The front page stacks only below 940 px. Measure
that nothing overflows at 1100 and at 1440.

**Tests.** Browser at 1100 by 680 and 1440 by 900: every `.bar-buttons button` has its whole box inside the
window; `document.documentElement.scrollWidth` equals the window's width; "Start" on the front page is within the
window.

## 9. Crippled ships, tows and repairs (J1, C7, W7)

*Built in the simulation, 24 December 2026: "Ship disabled" is asked again only when something has changed. The time the staff decides by is `taskForce.disabled.deadline`, in the view already, once `told` is set.*

- "Ship disabled" is asked again each `STAND_BY_SECONDS` (six hours) and answered by the staff after
  `ANSWER_SECONDS` (3600) if the clock runs (`disabled.ts`). Mend: the alert's card says "The staff decides at
  07:25"; ask again only when something has changed (a tow now possible, the enemy nearer). S for the words, M in
  `src/sim` for the asking; wars with a player change.
- Entering port docks a damaged ship at once (`supply.ts:488`); the time by the port's `PACE` (line 462) is not
  shown first. `repairDays` exists; the view must carry it; "Enter port at ..." and "Return to base" say the days.
- "Patch her" against "Mend her here": the staff's reckoning exists (`mendsIn`, `passage.ts`; `portsFor`,
  `src/sim/ai/sendOn.ts`, private); carry it in the view.

Built 24 December 2026, the words and the days (`doc/interface.md`, "Being told what happened").

## 10. Panels that cover, rows that move (A8, A14, J8, J13, C11, C15, C16, W11, W15)

Built 24 December 2026 (`doc/interface.md`, "The panels after the playing"); a force clicked on the chart under its own panel is not moved, by the user's rule of 11 December.

- "Go to" and a clicked message centre the place in the window's middle, under the panel. Mend: centre on the part
  of the chart left clear, and only when it would otherwise be hidden; never move the chart for a panel opened by
  hand unless the force is hidden.
- The six function buttons go from y 294 to 309 when the admiral's line wraps: put them under the three tiles. The
  log's filters jump (769 to 804) when a filter changes its height: a fixed height.
- Messages lies over a base panel's foot ("Form task force" unreachable); the alert stack lies over the chart's
  toolbar when the log is open.
- "Go to" has no way back (`App.tsx:380-390`); "Battle view" jumps once and does not follow (`App.tsx:607`).

## 11. Starting a war and coming back (A9, J17, W8)

Built 24 December 2026 (`doc/interface.md`, "The panels after the playing"), but for the strip's sentence, which is group 1's.

- The strip's sentence is in group 1, item 7.
- `newWar` (`useSim.ts`) keeps the last war's alert, tip, chart place and speed: clear them.
- A loaded war opens at 60 (the worker's start) on the whole ocean: keep the place and speed with the save's
  summary, outside the state.
- The War screen's "In history: None" counts from the scenario's day: say "since this war began".

## 12. Long lists (W9, Al9, A12)

Save's name and Escape built 24 December 2026 (`doc/interface.md`, "The panels after the playing").

The first item, "Reset" and a whole group at once, built 24 December 2026 on the branch `play-alerts`.

- "Reset" in Alert settings asks first. A way to set a whole group at once.
- Folding the staff's submarines into one row is the user's taste: ask.
- Save keeps the last name offered; Escape closes it (`help/keys.ts`).

---

## Plain faults not already under a group

*Built, 24 December 2026: the idle force's fuel, nautical miles in looks, the doubled full stop and the commas. "0 rounds fired in 0 minutes" is the interface's.*

Interface and words: built 24 December 2026 (`doc/interface.md`, "The panels after the playing"), but for the two in `Alerts.tsx`, which go with group 1.

Each is S unless said. "sim" means wars may change: run the benches.

| Fault | Where | Kind |
|---|---|---|
| A force lying idle is warned about fuel only when oil is out of reach | `src/sim/logistics/reach.ts:168-203`, `hourOfFuelWatch`; warn at a quarter of the tanks (`ShipList.tsx:198`) or when twice the way to oil is out of reach; a margin on distance does not mend it; `dryShip.ts` counts a stopped force as having endless hours | sim |
| "Airfield: Open" where there is none | `BasePanel.tsx:83`; the truth is `base.fields` | interface |
| "None of his heavy ships is believed afloat" until the clock has run a minute | `src/ui/panels/EnemyFleet.tsx:102` | words |
| A lone ship lying stopped shows her set speed | `ShipPanel.tsx:99` | interface |
| "Class class" | `ShipPanel.tsx:95` | words |
| "Found by: Lookouts" for anything not radar | `ContactPanel.tsx:35` | words |
| "Transfer" and "Search" vanish when the staff holds every aircraft | `AirOperations.tsx` about 180; disable in place | interface |
| "Contact" over "Arrives" and "Clear route"; "Meet" cut at 1100 and over the landing's hint | the Orders sheet (`TaskForceLogistics.tsx`); also sort "Contact" and "Meet for oil" | interface |
| "0 rounds fired in 0 minutes" | `TaskForceLogistics.tsx:68` | words |
| "miles" for nautical miles in looks | `LookOrder.tsx:57`, `src/sim/ai/lookers.ts:54` | words |
| A doubled full stop; numbers without commas | `describe.ts`; the refusal's words | words |
| A base under attack opens on "No ships in port"; the enemy ashore shows on Stocks only | `BasePanel.tsx:66`; say it on Garrison and under the name | interface |
| A search of the full circle drawn solid | fill is 13% and 16% by `layerDraw.ts:75-76`; cause not found | not settled |
| The refusal card survives "Dismiss all"; "Clock paused" stays when running | `Alerts.tsx` | interface |
| The card contradicts the staff's orders until the clock runs (built 24 December 2026) | show the mission's sentence | interface |
| "Find out" gives its reason in a tooltip only | `StaffPlans.tsx:48` | left |

## Not settled

- Whether no battle could be brought about in 66 days is the game's doing (C5): one war.
- The Orders sheet at 1100 by 680 as a whole (L17): not looked at beyond the overlaps above.
- A doubled submarine in a count (W12); the clock running on after "Stop" under load (W13).
- The alert counts are one seed for six of eight wars.

## What the earlier note of four fixes had wrong

- Fix 1 (who runs the fleet) would not have saved a ship: the staff takes the force and not its air (group 2,
  item 3), and three paths drop forces out of its hands (item 4).
- Fix 3 ("Resume" on every pausing card) did not cover the slow, nor two alerts on one tick; group 1 does.
- Fix 4's rule for "Awaiting orders" left out a force in `battle` with its route run out and a `disabled` force
  whose tow has arrived; both are counted now.
- "Nothing is added to the top bar" stands; group 8 is how it is made to fit.

## When built

Bring `doc/interface.md` up to date where it describes what changed (the alerts' table and the rule for bases'
events above all), put the user's words for each call beside it, and mark mends 1 to 4 of
`doc/guided-orders-design.md`, section 7, as built or replaced.
