# Admirals

The player is the theatre commander. Task forces are commanded by named flag officers who come and go, and the
player decides who commands what, tells each how to go about it, and can take a force over himself.

## The user's calls

Settled with the user on 12 December 2026, in his words:

- The role: "conceptually, you're taking on the role of Nimitz, but you have the ability to... drop into the
  personas of lower level other commanders".
- Task forces, not theatres: "A1 as is, I don't think really matches history... combine A1 and 2, don't give them
  theaters... they would rotate in commanding the fleet or sections of the fleet... more based on task forces and
  fleets rather than, um, areas."
- Who they are: "don't forget Fletcher and all that." The task force commanders (Fletcher, Kinkaid, Noyes, Scott,
  Callaghan, Lee, Turner) are in, with Halsey and Spruance, who later took the fleet in turn.
- Standing orders are part of an admiral's directive, not a system of their own: "standing orders kinda just
  matches the fleet the admiral model, right?"
- The night-action and break-off choices go into the same directive: "let's fold that in."

On 21 December 2026:

- The Next list, all of it: "Yeah, let's do the Admiralty models' next steps." And to the builder's recommendations
  for each: "Yes, go with your rec." Those were: an aviator commanding carriers launches earlier and keeps fewer
  aircraft back, a non-aviator in the same job being the more cautious about launching; air strikes go by the same
  objectives as gunfire, airfields and bases not being added as objectives; giving an admiral a command sends him
  travelling to his new flagship for a time by the distance, the force having no flag officer until he arrives, and
  an admiral can fly his flag ashore; the commanding admiral's character and standing order shape which operations
  the theatre staff plans at night.
- Rotation of fleet commanders is the player's choice, "but there probably should be something based on how often
  they should be rotated": a time-in-command measure and a "due" prompt, never an automatic rotation.
- The fleet level (21 December 2026, "Yes, go with your rec." to the builder's two proposals, after asking for the
  second to be explained better): the fleet commander's orders (posture, risk and the order of objectives) come down
  to every task force under him, while each task force's admiral keeps his own temperament (aggression, prudence and
  nerve) for his own battle decisions, as Spruance's holding the fleet near Saipan bound Mitscher at the Marianas;
  and the player forms and names the fleets (Third, Fifth and Seventh as suggested names) at any date, the staff
  doing the same for its own side. Built on 22 December 2026 ("Fleets").

## As built

`src/sim/unit/admiral.ts`, `src/sim/admiralView.ts`, `src/ui/panels/AdmiralsPanel.tsx`; the data in
`src/data/admirals/` (`doc/data/sources.md`, "Admirals"): 53 admirals, the first year's 23 and, from 21 December
2026, 30 of the later war, each joining on the day he came to the fleet.

### Who commands what

- An admiral commands the task force his flag flies in. Where two flags fly in one force, the senior (the higher
  grade, or the same grade taken first) commands and the other is second, as Spruance's cruisers were with Halsey's
  carriers in Task Force 8. Join two forces and the senior commands both; detach his flagship and he goes with her.
- A flag in a ship in port stays there: when she sails in a task force he commands it.
- A war opens with each admiral's flag where history had it that day, if the ship is in the war and not elsewhere.
  One whose command that day had no flagship in the game, or who had none, is ashore; one whose command that day
  was held ashore flies his flag at its base ("Commands ashore"). One history had away that day, ill, wounded or
  gone from the fleet for a time, is on leave until the day he came back. The dead, those gone from the fleet for
  good, and those not yet flag officers or not yet in the theatre are left out; each joins on his day, and takes
  each grade on the day history gave it, unless he holds it already.
- A set of task forces can be put under one commander, a fleet ("Fleets"). An admiral whose flag flies over a fleet
  leaves the force it flies in to that force's own flag officer, and commands it himself only where it has none.

### Fleets

Built 22 December 2026: `src/sim/unit/fleet.ts` (what a fleet is), `fleetCommand.ts` (what a side does with it),
`fleetStaff.ts` (the staff's own), `src/sim/fleetView.ts`, `src/ui/panels/FleetsPanel.tsx`.

- **Forming one:** the player forms a fleet at any date and names it: the Third, Fifth and Seventh are offered to the
  Allies, the Second, Third and Eighth to Japan, and any other name will do. He puts task forces in it and takes them
  out, any but submarines and the staff's convoys, and can rename or disband it.
- **What stays in it:** a force formed of ships more than half of them the fleet's is in it: ships detached from one of
  its forces, and ships that went into port with one and sail again. A force that joins another goes by the fleet of
  the one it joins. The task force's card always says which fleet it is in, or none.
- **The commander's orders** are posture, risk and objectives in order, as in an admiral's directive. While the fleet has
  a commander in office they stand in place of those three in the directive of every task force's admiral, and over
  the staff's standard doctrine in a force with no flag officer. The admiral keeps his character, his strain and his
  standing orders (night action, break-off, damage). The seam is `doctrineOf`, which every part of the battle, carrier,
  air and theatre AI already goes through.
- **The admiral's own directive** is kept while his force is in a fleet. His page shows the fleet's orders where his own
  would be, says whose they are, and gives his own in words; they stand again when his force leaves the fleet or
  the fleet has no commander.
- **Giving a fleet to an admiral:** any flag officer not killed, on leave, lately relieved or on his way to a post. He
  goes to where his flag is to fly: a task force of the fleet, or a harbour or fleet base; told neither, he stays where he
  is if his flag flies in the fleet already, else goes to its heaviest warship at sea, else is ashore. One holding a
  command ashore commands the fleet from there, as Halsey did from Nouméa. The man in office keeps the fleet until
  the new one arrives and the old one's force is out of action; then he goes ashore, free for another command. While a
  commander shifts his flag he stays in office and his orders stand. A fleet commander can't be given a task force.
- **In turn:** a fleet can have a man next in turn, and the name it goes by while he has it. Handed over, the same ships
  change their name and the man relieved is next in turn, as Halsey's Third and Spruance's Fifth.
- **When the commander is lost,** relieved, rested or leaves the theatre, the senior flag officer at sea in the fleet is acting
  commander, keeps his own force, and the fleet's orders stand. With no flag officer in it the fleet has no commander, and its
  task forces go by their own directives. The side is told either way.
- **The turn:** the days a commander has held the fleet are on its page, with the day he is due to be relieved: 137 days
  on, the mean of Halsey's 153 days (26 August 1944 to 26 January 1945) and Spruance's 122 (to 28 May 1945;
  `doc/data/sources.md`, "Fleets"). On the day the player is told once ("Fleet commander due to be relieved", a kind
  of its own in "Alert settings"), and the fleet is marked until he is relieved. Nothing else happens: the
  change is the player's to make. An acting commander has no turn.
- **What a side sees:** its own fleets only; nothing of the enemy's, nor that it has any.

#### The staff's fleets

The other side's staff does the same for its side, once an hour, and never for the player's, whatever is left to the
staff. A side has at most two, of its main navy's forces (Japan's, the United States') out on operations that an admiral
could command: the striking fleet, of forces with carriers, and the landing fleet, of the rest. It forms each when two such forces are at
sea at once and there is an admiral to command it.

- **Names** are those in use on the day (`doc/data/sources.md`, "Fleets"), and a fleet in being changes its name on the day
  history did. The American striking fleet is the Third from 15 March 1943, and the Third and the Fifth in turn from 26
  April 1944; the landing fleet is the Seventh from 15 March 1943. Japan's striking fleet is the First Air Fleet until 14
  July 1942, then the Third Fleet until 15 November 1944; its landing fleet is the Second until 20 April 1945. Outside
  those days they are plainly "Carrier forces" and "Landing and covering forces". The player names his as he likes.
- **The commander** is a vice admiral or an admiral whose flag is not at sea, the highest grade first, so the full admirals
  command here; then a carrier admiral for the striking fleet and another for the landing fleet; then the least
  strained, the longest ashore and the senior. A full admiral with a command ashore can be given one, a vice
  admiral can't.
- **At sea:** he flies his flag in the fleet's main force, the heaviest of its forces of its kind on operations, in a
  heavy cruiser or heavier, as Kondo did in Atago, Nagumo in Shokaku and Spruance in Indianapolis. One with
  fewer than two such ships is a detachment, and a sortie against a passing contact is no main force. He travels out to
  it as any admiral does, waits ashore or in his flagship in port when none is out, and goes to sea again when one
  sails. The force's own flag officer commands it where it has one; where it has none the fleet's commander does.
  One who holds a command ashore commands from there.
- **His orders** come from his character: seek battle at aggression 4 or 5, else as the staff would; low risk at prudence 4 or
  5, high at 1 or 2; carriers first for an aviator. The fleet's task and strength come before it. The landing
  fleet never seeks battle nor runs high risks, since it has landings to cover: Spruance would not leave Saipan's
  to look for Ozawa. The striking fleet does either only while its side has at least as many aircraft in carriers as the
  enemy (the staff knows the enemy's order of battle, as it does elsewhere). The staff never orders a fleet to avoid battle.
- **Rotation:** he is relieved when his turn is up, or at 0.6 strain, if another man fits; the one before him first. One
  holding a command ashore in history is not.

### Leaving the fleet

An admiral's file gives the days history took him from command at sea (`leaves`): relieved, sent to a post
elsewhere, or to a staff post ashore, each for good unless it gives the day he came back. In every war he leaves on
each, once his force is out of action: he hauls down his flag, the force passes to its second or has no flag officer,
and he is gone, on leave until he returns, or for good ("He has left the fleet"). His side is told. Who left and
when, from the files: Abe, Brown, Crace, Crutchley, Ghormley, Hosogaya, Merrill, Nagumo, Ōmori, Tanaka, Toyoda and
Ugaki for good; Callaghan, McCain, Newton, Spruance and Takagi for a time. Times away ill or wounded (`away`:
Halsey's dermatitis, Fletcher's wound, Kimura's) are history's only on a war's opening day: after it, the war
decides who is worn or hurt.

### Commands ashore

A command the file says history held ashore (area and fleet commands, air commands, staff posts) names the base its
flag flew at (`ashore` on the command). While he holds it the admiral flies his flag there, going from his flagship
once her force is out of action, and commands nothing at sea: the staff never gives him a force and the player
can't ("He holds a command ashore"). When it ends he is ashore at that base and can be given a force. Those who
flew a flag at sea between commands ashore take it as before: Halsey holds the South Pacific ashore at Nouméa from
October 1942 to June 1944, and has the Third Fleet at sea after; Koga's flag is in Musashi until he goes ashore at
Palau. The commanders ashore: Ghormley and Halsey at Nouméa, Toyoda at Yokosuka (for Oyodo's anchorage and
Hiyoshi), Koga at Palau, Takagi's submarines at Truk, Shima at Manila, Fitch's aircraft at Espiritu Santo, and the
air and staff posts of Ainsworth, Jōjima, McCain, Mitscher, Pownall and Shafroth. A base the enemy holds sends him to
the nearest harbour of his side's to it.

### What the player can do

From "Admirals" on the top bar: the side's flag officers, the senior first, each with where his flag is and how
worn he is; open one for his directive, his record and his character.

- **Give him a command:** the old commander, and any flag in the force senior to him, comes ashore at once, and he
  goes out to the force's commander's flagship, or its heaviest ship with none, and hoists his flag in her when he
  gets there ("Travel" below). Not to an admiral killed, on leave, relieved in the last 60 days or on his way to a
  post, nor to a force of submarines, one in action or one another admiral is on his way to, nor while his own force
  is in action. One whose flag already flies in the force, as its second, takes command at once.
- **Fly his flag ashore:** at a harbour or fleet base of his side's with no enemy ashore. He leaves his command, goes
  there, and stays out of command at sea until he is given a flagship: the staff does not take him for its forces.
  The bases have no kind for a command ashore, so any harbour or fleet base will do; a bare anchorage won't.
- **Relieve him:** he hauls down his flag, and can't be given another command for 60 days.
- **Rest him:** 30 days' leave, which eases his strain.
- **Promote him:** a grade up, senior in it from that day.
- **His directive:** a posture (seek battle, as the staff would, or avoid it); a risk (how much fuel and aircraft he
  keeps in hand); objectives in order (carriers, transports, warships), or none for the staff's own choice; and his
  standing orders: night action (as his character inclines him, seek it, avoid it), when to break off (only when
  beaten, when outgunned two to one, unless at even odds) and the damage he accepts (heavy, moderate, light).
- **Dropping into his role:** select his force and command it. In action the player's own force is the player's,
  as before, unless "Fight on its own" is ticked, when the admiral fights it by his doctrine; a force left to the
  staff carries out its mission his way. Nothing new was needed: the persona is the existing direct control.

A task force's card says who commands it, or that it has no flag officer, on a line that is always there; with an
admiral on his way to it, who and when he arrives. An admiral's line says where he is ashore, or where he is going
and when he arrives.

### Travel

An admiral given a new post goes there from where he is: his flagship, or the base he is ashore at, or with neither
his navy's home port (Pearl Harbor, Kure, Singapore, Surabaya, Sydney, Auckland, Penang for the Germans), or the
nearest port of his side's to it once it is lost. He goes by boat at 15 knots once 2 hours have been taken to
arrange it, or by air, flying by day and staging overnight, 1,200 miles a day once 12 hours have been taken,
whichever is the quicker: by boat in a harbour and for a passage of up to about 200 miles, by air beyond. From Pearl
Harbor to Nouméa, 3,400 miles, takes three days and a quarter, as Halsey's flight of October 1942 took three.

The distance is to where the ship is when he sets out; he meets her where she is when he arrives, once her force is
out of action. Until then the force has no flag officer (a second already in it commands meanwhile) and runs on the
staff's standard doctrine, he can be given no other command, and no other admiral can be given the force; relieved
or rested on the way, he goes ashore at the port nearest where he was going, or on leave. If his ship is lost he
goes to another of her force, or ashore if none is left; if she flies another's flag when he gets there, he hoists
his in another ship of her force. An admiral put ashore when his ship is lost, or brought ashore when relieved or
replaced, is ashore at the nearest port of his side's to where his flag flew. The staff's own admirals travel the
same way.

### Doctrine

An admiral's traits and directive change the numbers the existing AI already decides by, nothing else. A force with
no flag officer uses the staff's standard doctrine, and so does an admiral with 3 in every trait under the default
directive (tested), so a war without admirals plays as before.

| Number | Standard | Made by |
| --- | --- | --- |
| Retire below this share of the enemy's fighting value | 0.5 | Break-off order (beaten 0.25, outgunned 0.5, even odds 1), times posture (avoid 4, hold 1, seek 0.75), times 1 + strain, divided by 1.25 to the power aggression − 3 |
| By night | as by day | His order; under "as his character inclines him", aggression 4 or 5 seeks night action (fights on at 0.6 of his usual odds), 1 or 2 avoids it (retires unless twice as strong) |
| Carriers at sea seek battle with this share of the enemy's | 0.5 | 0.5 times posture (avoid 3, hold 1, seek 0.67), times 1 + strain, divided by the aggression factor; times 0.8 for an aviator |
| Carriers hunting carriers stand off them at this share of their aircraft's radius | 0.8 | 0.9 for an aviator, who so launches sooner; the furthest they stand off, 220 miles, grows by the same share |
| Turn for home with fuel for this many times the way | 1.3 | 1.3 + 0.1 a point of prudence from 3, + 0.3 at low risk, − 0.15 at high; never under 1.05 |
| A carrier force goes home under this many strike aircraft | 12 | 12 + 3 a point of prudence from 3, + 6 at low risk, − 6 at high, − 3 for an aviator; never under 3 |
| Retire after losing this share of fighting value | none | Damage accepted: light 20%, moderate 40%, heavy none; at light or moderate his carriers also go home once one's flight deck is out |
| Targets | nearest, heaviest | A ship of his first objective counts as a quarter as far, of his second as half, of his third as three quarters |
| Air strikes | best report by worth and range; a ship by her worth | The same weights (`objectiveWeight`): a contact counts as near as the best of its reported types makes it; a section of a raid from his carrier picks a ship of his objectives as many times the more often |
| Runs and covering forces arrive | when they get there | By night if he seeks night action (by his order, or aggression 4 or 5 under "as his character inclines him"), by day if he avoids it ("Night action in the staff's plans") |

The aviator factor is the carrier numbers' only change for the mark, and weighs only when he commands carriers, the
only forces that use them: an aviator seeks carrier battle at shorter odds, launches from further off and keeps
fewer aircraft back; a man who was no aviator keeps the staff's numbers, so is the more cautious of the two. A man of
the middle in every trait, no aviator, under the default directive still has the standard doctrine (tested).

Objectives weigh air strikes as they weigh gunfire, by one function: which report the staff strikes from a carrier
whose force has a flag officer, and which ship of the force struck each section of the raid goes for. Strikes from a
base have no admiral, and airfields and bases are not objectives.

The seams: `forceAi` and `chooseTarget` (`ai/battleAi.ts`), `seek` and `hourOfHunt` (`ai/carriers.ts`),
`hourOfMissions` (`ai/theatre.ts`), and `runHome` (`air/staff.ts`) and `runSection` (`air/attack.ts`). Carriers formed
in port to seek battle have no admiral yet when the staff decides, so they go by the standard doctrine.

### Night action in the staff's plans

The commanding admiral's night action (his standing order, or under "as his character inclines him" his aggression:
4 or 5 seeks it, 1 or 2 avoids it) shapes the hour at which the staff brings his force in. A run of men and supplies
to a base of his side's (a reinforcement, as the Tokyo Express ran), and a covering force closing the base it
covers, are timed to arrive by night under an admiral who seeks night action and by day under one who avoids it.
From 400 miles out the force steams at the fastest speed, up to what its passage allows, that brings it in in the
light wanted, and no slower than 8 knots; where none does it goes on as fast as before. A run's or covering force's
mission says how it was timed. Landings are not timed (what was asked for was surface raids, bombardments and runs),
nor interceptions, whose hour the quarry sets; there are no bombardments or surface raids on bases yet, and the covering
force is the nearest thing to one. Only a run of the kind history led with an admiral has one ("The staff's
admirals"), so routine runs are not timed.

### Strain and the record

- Strain runs from 0 to 1. It grows 0.004 a day at sea, 0.03 an action, 0.03 on a day ships of his force are struck or closely missed from the air
  and again if his own flagship is one of them (Claude's call, 24 December 2026; for both sides and every kind of air attack), and with each ship lost under him (0.08 a
  carrier or battleship, 0.04 a cruiser, 0.015 another warship, 0.005 a merchant ship); each is multiplied by 1.25
  for each point of nerve under 3 and divided for each over. It eases 0.01 a day ashore and 0.025 on leave. The
  player is told when one of his admirals reaches 0.7.
- His record: days at sea; each action he was in (from its first shot until its fire ends), where, in which
  force, the ships of his lost and the enemy's sunk in it (named where his side knew which she was); every ship lost
  under his command.
- A flagship sunk takes her admiral with her three times in ten (judgement, from Phillips, Doorman, Yamaguchi,
  Callaghan and Scott against those taken off); otherwise he shifts his flag to the heaviest warship left, or goes
  ashore. A flag flies only in a warship, never a merchant ship or a submarine, for the player's admirals as for the
  staff's. His side is told either way.

### The staff's admirals

On a side whose operations the staff runs (the enemy's always, the player's when left to it), a force it sends out
to cover, hunt, intercept, invade or raid with no flag officer and none on his way to it is given one. A run of men
and supplies to a base is routine and goes without, unless it is the kind history led with an admiral, as Tanaka and
Hashimoto led the Tokyo Express: warships alone, carrying men to a base of its side's with the enemy ashore. Nor
does a force too small to be an admiral's command have one: it needs a cruiser or heavier, or four warships (a pair
of destroyers sent after a contact had a commander, not an admiral).

The admiral is of the force's navy, not at sea, not on leave or gone, not lately relieved, not on his way to a post,
not flying his flag ashore nor holding a command ashore, and under 0.6 strain. Of those, the one who fits the force,
in order:

1. **Its kind:** a carrier admiral (an aviator, or one history gave a carrier as his flagship: Fletcher, Spruance,
   Kinkaid, Nagumo, Ozawa) for a force with carriers, escort carriers among them; another for a force without.
2. **Its size:** a vice admiral or an admiral for a force of five or more carriers and battleships together (a rear
   admiral a grade short), a rear admiral for a smaller one, a cruiser division or a squadron of destroyers (a vice
   admiral a grade over, an admiral two).
3. **The least strained**, in steps of 0.05.
4. **The one longest ashore:** since his flag last flew at sea, or since he came into the war.

Then the senior. He travels to it as any admiral does, and the force sails meanwhile under the staff's
doctrine. The staff sends its own admirals home to rest for 30 days at 0.6 strain when
they are not at sea and not on their way to a post. The player's own forces are left alone
while the player runs operations.

### What a side sees

Its own admirals only, through `buildView`; never the enemy's, nor who commands an enemy force.

## Claude's calls (say if any should change)

- Fleets (22 December 2026): the fleet's orders kept with the fleet, so they outlast a change of commander; no orders from
  a fleet with no commander; the flag in the heaviest warship by default; the man in office keeping the fleet until he
  is relieved; the senior flag officer acting when the commander is lost, though the player hasn't chosen him; a
  force's own flag officer commanding it under a fleet flag flown in it; ships staying the fleet's through port; 137 days to a
  turn, counted ashore as at sea; one prompt a turn; submarines and the staff's convoys in no fleet; and the names offered to Japan.
- The staff's fleets (22 December 2026): two a side, when two forces are out; the plain names before and after
  history's; which of history's fleets each stands for; the heaviest force as the main force, and a heavy cruiser as the
  least flagship; orders by character within the fleet's task and strength, never "avoid", with a match in carrier
  aircraft as the line at which a bold commander seeks battle; no fleets for
  the British, Australian and Dutch forces.
- Three traits, aggression, prudence and nerve, from 1 to 5, read from what the sources say of each man. They are
  judgement and each file says so.
- The numbers in the doctrine table, and the strain figures above.
- An admiral's command is wherever his flag flies.
- Travel (21 December 2026): the boat at 15 knots after 2 hours and the aircraft at 1,200 miles a day after 12, the
  quicker taken; the distance to where the ship was when he set out; the home ports; the nearest port of his side's
  as where he is put ashore; a second in the force commanding while the new man travels; no other admiral given a
  force one is on his way to; relief or rest on the way allowed.
- Flags ashore at any harbour or fleet base (the bases have no kind for a command ashore), and the staff never
  taking an admiral whose flag flies ashore.
- The aviator factors: 0.8 of the odds for carrier battle, 0.9 of the radius to stand off at, 3 fewer strike
  aircraft before going home. A non-aviator keeps the standard numbers, so a war's middling admirals play as before;
  "more cautious" is against the aviator, not against the staff.
- Objectives weighing strikes at both ends: the report chosen and the ship each section goes for.
- Night timing applied to runs to a base and covering forces only, from 400 miles out, at 8 knots or more; runs
  given a flag officer by the staff, which they were not before.
- Leaving the fleet (22 December 2026): history's departures are replayed in every war, reliefs for a failure
  (Abe, Hosogaya, Ōmori, Tanaka, Ghormley) among them though the war may not repeat the failure, and the player has
  no "keep him" as for a recalled ship. Staff posts in the theatre (Spruance's year as Nimitz's chief of staff,
  Callaghan's as Ghormley's) count as leaving the fleet. Illness and wounds (Halsey's illness of May 1942, Fletcher's
  and Kimura's wounds) are not replayed after the opening day: in this war strain decides who needs rest.
- Commands ashore (22 December 2026): marked by the base they were held at, which the data check holds to the
  command's words ("ashore"). The bases where the game has none: Yokosuka for Toyoda's Hiyoshi and Oyodo's anchorage
  at Kisarazu (his Oyodo command held as ashore, since she never took him to sea), Espiritu Santo for Fitch's air
  command, Balboa for Shafroth's Southeast Pacific. Kinkaid's North Pacific and Seventh Fleet are not marked: he took
  his flag to sea at Leyte, in a ship not in the game. Halsey's Third Fleet commands are added from the general
  record. At a command's end he keeps no flag ashore, even one the player had him hoist at the same base.
- The staff's choice (22 December 2026): the order kind, size, strain, time ashore, seniority; a carrier admiral as
  an aviator or a man history gave a carrier flagship; five carriers and battleships for a vice admiral; a full
  admiral as fit as a vice admiral for a big force (else Halsey, Spruance and Koga never had one), and two grades
  over for a small one; a run under a flag only as the Tokyo Express ran (warships
  alone, to a base with the enemy ashore); a cruiser or heavier, or four warships, for a force to have a flag at all;
  a flag never in a merchant ship, so an admiral whose warships are all sunk goes ashore. Escort carriers count as
  carriers for the kind but not for the size. Measured before these (the merged branches, seed 1): of 24 admirals
  killed in the 1941 start and 29 in the 1942 start, most went down commanding a transport left alone of an
  invasion or relief force, or a pair of destroyers sent to intercept. After (seed 1): 12 killed in the 1941 start
  (4 Allied, 8 Japanese) and 4 in the 1942 start (2 and 2), against history's 4 Allied and 5 Japanese killed at
  sea from December 1941. With the grade fitted to the force, Halsey, Spruance and Koga, full admirals in the later
  war, rarely command: the staff seldom forms a force of five carriers and battleships, and history's later
  flagships (Halsey's Missouri) are not hoisted after a war's opening day. The fleet level is where they belong.
- Seconds in command have their actions on their records, and strain from them, but the losses of a force count
  against its commander alone.
- Who is in: 53 admirals (`doc/data/sources.md`, "Admirals"). The first 23: the American task force commanders, the
  Japanese fleet and squadron commanders of the first year, Phillips and Doorman. The 30 added on 21 December 2026:
  the Allies' later task force and group commanders (Mitscher, McCain, the carrier group commanders, the Spragues,
  Oldendorf, Shafroth and Deyo after Lee, Ainsworth, Merrill, Crace, Crutchley) and Ghormley, ashore; the Japanese
  who flew their flags at sea from 1943 to 1945 (Koga, Toyoda, Ugaki, Nishimura, Shima, Itō, Kimura, Hashimoto,
  Jōjima), with Takagi, Hosogaya and Ōmori of the first year. Yamamoto and Nimitz are left out: they stand for the
  sides.
- Koga and Toyoda, who held the Combined Fleet after Yamamoto, are in as admirals like the rest, so the staff can
  give either a force (Koga took his flag to sea in Musashi; Toyoda never did).
- Crace and Crutchley, Royal Navy officers lent to the Royal Australian Navy, are given the Australian navy, so the
  staff gives them Australian forces.
- Where a man's flagship isn't in the game's ships (Intrepid, Franklin, the second Wasp, New Jersey) his command
  has none and he is ashore, to be given a force.

## Next

- Fleets are built. Not built: a commander's line on the panel of a
  task force of one ship, which shows neither its flag officer nor its fleet.
