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

- The "Next" list is to be built: "Yeah, let's do the Admiralty models' next steps." And to the builder's
  recommendations: "Yes, go with your rec."
- Rotating fleet commanders is the player's choice, "but there probably should be something based on how often they
  should be rotated": a measure of time in command and a prompt when one is due, never an automatic rotation.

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
  One whose command that day had no flagship in the game, or who had none, is ashore. One history had away (ill,
  or in a post ashore) is on leave until the day he came back, or for good. The dead and those not yet flag
  officers or not yet in the theatre are left out; each joins on his day, and takes each grade on the day history
  gave it, unless he holds it already.
- **No fleet level yet.** A "fleet" here is a set of task forces under one senior admiral; for now each task force
  is commanded on its own, and the player is the fleet commander. Fleets (Halsey's and Spruance's turns in command
  of the Third and Fifth) are the next step.

### What the player can do

From "Admirals" on the top bar: the side's flag officers, the senior first, each with where his flag is and how
worn he is; open one for his directive, his record and his character.

- **Give him a command:** his flag goes into the force's commander's flagship, or its heaviest ship with none, and
  the old commander, and any flag in it senior to him, comes ashore. Not to an admiral killed, on leave or relieved
  in the last 60 days, nor to a force of submarines or one in action, nor while his own force is in action.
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

A task force's card says who commands it, or that it has no flag officer, on a line that is always there.

### Doctrine

An admiral's traits and directive change the numbers the existing AI already decides by, nothing else. A force with
no flag officer uses the staff's standard doctrine, and so does an admiral with 3 in every trait under the default
directive (tested), so a war without admirals plays as before.

| Number | Standard | Made by |
| --- | --- | --- |
| Retire below this share of the enemy's fighting value | 0.5 | Break-off order (beaten 0.25, outgunned 0.5, even odds 1), times posture (avoid 4, hold 1, seek 0.75), times 1 + strain, divided by 1.25 to the power aggression − 3 |
| By night | as by day | His order; under "as his character inclines him", aggression 4 or 5 seeks night action (fights on at 0.6 of his usual odds), 1 or 2 avoids it (retires unless twice as strong) |
| Carriers at sea seek battle with this share of the enemy's | 0.5 | 0.5 times posture (avoid 3, hold 1, seek 0.67), times 1 + strain, divided by the aggression factor |
| Turn for home with fuel for this many times the way | 1.3 | 1.3 + 0.1 a point of prudence from 3, + 0.3 at low risk, − 0.15 at high; never under 1.05 |
| A carrier force goes home under this many strike aircraft | 12 | 12 + 3 a point of prudence from 3, + 6 at low risk, − 6 at high; never under 3 |
| Retire after losing this share of fighting value | none | Damage accepted: light 20%, moderate 40%, heavy none; at light or moderate his carriers also go home once one's flight deck is out |
| Targets | nearest, heaviest | A ship of his first objective counts as a quarter as far, of his second as half, of his third as three quarters |

The seams: `forceAi` and `chooseTarget` (`ai/battleAi.ts`), `seek` and `hourOfHunt` (`ai/carriers.ts`) and
`hourOfMissions` (`ai/theatre.ts`). Carriers formed in port to seek battle have no admiral yet when the staff
decides, so they go by the standard doctrine.

### Strain and the record

- Strain runs from 0 to 1. It grows 0.004 a day at sea, 0.03 an action, and with each ship lost under him (0.08 a
  carrier or battleship, 0.04 a cruiser, 0.015 another warship, 0.005 a merchant ship); each is multiplied by 1.25
  for each point of nerve under 3 and divided for each over. It eases 0.01 a day ashore and 0.025 on leave. The
  player is told when one of his admirals reaches 0.7.
- His record: days at sea; each action he was in (from its first shot until its fire ends), where, in which
  force, the ships of his lost and the enemy's sunk in it (named where his side knew which she was); every ship lost
  under his command.
- A flagship sunk takes her admiral with her three times in ten (judgement, from Phillips, Doorman, Yamaguchi,
  Callaghan and Scott against those taken off); otherwise he shifts his flag to the heaviest ship left, or goes
  ashore. His side is told either way.

### The staff's admirals

On a side whose operations the staff runs (the enemy's always, the player's when left to it), a force it sends out
to cover, hunt, intercept, invade or raid with no flag officer is given one: of the force's navy, not at sea, not on
leave or lately relieved, under 0.6 strain, the least strained and then the senior. The staff sends its own
admirals home to rest for 30 days at 0.6 strain when they are not at sea. The player's own forces are left alone
while the player runs operations.

### What a side sees

Its own admirals only, through `buildView`; never the enemy's, nor who commands an enemy force.

## Claude's calls (say if any should change)

- No fleet level in this first slice: each task force is commanded on its own.
- Three traits, aggression, prudence and nerve, from 1 to 5, read from what the sources say of each man. They are
  judgement and each file says so.
- The numbers in the doctrine table, and the strain figures above.
- An admiral's command is wherever his flag flies; an admiral moves instantly, with no travel to his new flagship.
- History's later absences (Halsey's illness of May 1942, Spruance's year as chief of staff) are not replayed after
  the opening day: in this war strain decides who needs rest.
- Seconds in command have their actions on their records, and strain from them, but the losses of a force count
  against its commander alone.
- The aviator mark is shown but changes nothing yet.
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
- Where a man's flagship isn't in the game's ships (Intrepid, Franklin, the second Wasp, Argonne) his command has
  none and he is ashore. Those who left the theatre for good after a war's opening day (Crace, Ghormley, Merrill,
  Crutchley, Hosogaya, Ōmori, Toyoda, Ugaki) stay in the war, as history's later absences aren't replayed.

## Next

- Fleets: a level over task forces, commanded in turn (Halsey's Third Fleet and Spruance's Fifth), whose commander's
  doctrine the task forces under him take.
- Travel time for an admiral to reach a new flagship, and flying his flag ashore.
- Objectives for air strikes as well as gunfire (the strikes of step 7 choose their own targets).
- The aviator mark weighing in carrier decisions.
- Night action as a choice for the theatre staff, not only in battle.
