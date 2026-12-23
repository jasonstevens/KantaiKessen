# Bases as fortresses and airfields, and landings on them: design and build brief

Written 22 December 2026 by the bases designer (Claude Fable), on branch `bases-design`, for an Opus builder who will
know only the repo and this document. A design, not a build: nothing in `src/` is changed by this branch. Line
numbers are of main at `8b77fa63`.

What it covers: a base's coast guns against ships; ships shelling a base's field, guns, men and dumps; ships' and
aircraft's help in the fight ashore; anti-aircraft fire from the base's real guns; a field's room, damage, repair
and stores; landing craft, beaches and reefs, landings opposed and not; troops in barges; garrisons starved and
passed by; fields built by date; and how a base both sides have men on is held and supplied.

How to read it. Section 1 has the three calls that need the user. Section 2 is what was found in the code.
Section 3 is the record. Section 4 is the mechanisms, and 4.0 says how they sit on the theatre staff's design.
Section 5 is the data, whose first four parts were written first and are already in the base-data job's schema.
Sections 6 to 12 are the seams, the build steps, the tests, what to measure, what not to do, what stays unbuilt and
the calls the user may overrule. Section 13 lists the sources.

Words used. A figure is **sourced** only where the source was opened for this document and the figure seen in it
(section 13); the pages were read as plain-text extracts, so anyone writing one of these figures into `src/data/`
opens the page again first. **Judgement** is Claude's own figure, with its reason. **Fitted** is worked back from
one sourced event, named; it is still one event. **From memory, not opened** marks a remembered figure that must
not go into data or docs as fact. Every call in this document is Claude's unless it says it is the user's.
**The staff's design** is `doc/theatre-staff-design.md` on branch `theatre-staff` at `5513e0d8`, finished while this
was being written; its section numbers are given as "staff 3.4".

## 1. The calls that needed the user

Three, each with the recommendation made. **Answered by the user, 22 December 2026:**

1. Yes, fix the fighting ashore, and "it probably needs to be per base". So the one `atoll` flag this document
   proposed is not built: each base's file describes its ground, and the pace of the fight, and whether and when a
   beaten garrison can lose the base and fight on, follow from that. 4.11 and 5.5 are rewritten as built.
2. Yes: a field with no supplies flies nothing (4.6).
3. Yes: unloading takes hours, and that too probably per base. So each base's file says how it unloads and how fast,
   in place of one rate for every anchorage. 4.9 is rewritten as built, and 5.8 has the data.

What follows is each question as it was put.

**1. Should the fight ashore go slower off the atolls, and a base fall before its last defender does?**
Today each side loses 5 per cent of the other's strength a day, everywhere, and a base changes hands only when its
garrison has nobody left (`DAILY_LOSS`, `src/sim/land/invasion.ts:26`, and `:194`). The record (3.6) says 5 per cent
is about right on a coral atoll (Betio 12 to 16, Kwajalein about 5) and four or five times too fast everywhere else:
Iwo Jima, Attu, Saipan and Okinawa all ran near 1 per cent. And off the atolls the port and the field went long
before the last defender: Guadalcanal's field on the second day, Manila in eleven days with Bataan holding three
months more. The proposal (4.11) has two parts, the same for both sides. Off an atoll the rate is a quarter of
today's. And off an atoll a base falls when its garrison is down to half the attackers' strength; the garrison's
survivors stay on the island as men ashore, holding out, to be fed, taken off or hunted down, exactly as a beaten
landing does in the staff's design. It needs one flag on a base's file (`atoll`). The staff's design leaves
`DAILY_LOSS` alone and says in its section 10 that it now matters more; this is the answer to that.
*Recommendation: yes. With no answer it is not built (step 9 is left out), the 5 per cent stays, and a base still
falls only with its last man.*

**2. Should a field with empty dumps fly nothing?** Today an aircraft draws a quarter of a ton of fuel oil and 0.15
tons of supplies a day whether it flies or not, and flies as much as it likes from a base with nothing
(`src/sim/logistics/supply.ts:33-34, 266-275`). The proposal (4.6): fuel and bombs come out of the base's supplies
by the sortie, a sortie is refused when they are not there, and the fuel oil draw goes. This is what made a base
passed by harmless, and what the bombardment of 13 October 1942 really did (it burned the fuel). The risk: where the
staff supplies a base badly, its squadrons stop flying, and the headless wars show it supplies some bases badly.
*Recommendation: yes, built last but one (step 8), and measured before it is kept. With no answer it is built.*

**3. Should a convoy at an anchorage unload over hours, lying off, and not in an instant?** Today a force that enters
any port of its side's has its men and cargo ashore at once, even with the enemy ashore and his aircraft overhead
(`src/sim/logistics/convoy.ts:126-127`), and its ships vanish into the port where they are no contact for anyone
(staff 1.3, item 3, found the same). The proposal (4.9): at a base whose port is an `anchorage` (Guadalcanal,
Tarawa, Buna: no wharves), men and cargo go over the beach at the landing's rate with the force lying off as a
task force, where it can be seen, bombed and shelled; it enters port when empty. Harbours and fleet bases stay as
they are. For the player, "Enter port" at an anchorage with cargo aboard then takes hours.
*Recommendation: yes. With no answer it is built.*

The staff's design has a call of its own that this one leans on: whether men ashore may attack or hold (its 9.1,
call 1). The user's answer to that was yes.

## 2. What was found

Read: `CLAUDE.md`; `doc/README.md`; `doc/simulation/land.md`, `logistics.md`, `air.md`, `gunnery.md`,
`engagements.md`; `doc/ai.md`; `doc/interface.md`; `doc/build-order.md`; `doc/verification.md`;
`doc/data/sources.md`; `src/sim/land/invasion.ts`, `logistics/supply.ts`, `logistics/flotilla.ts`,
`logistics/convoy.ts`, `air/attack.ts`, `air/squadrons.ts`, `combat/engagement.ts`, `combat/gunnery.ts`,
`combat/damage.ts`, `ai/theatre.ts`, `detect/contacts.ts`, `step.ts`, `state.ts`, `data/schema.ts`,
`data/check.ts`; the data in `src/data/bases/`, `groundUnits/`, `craft/`, `guns/`; and the staff's design with the
war it observed (June 1942 start, seed 1). Nothing was run: the machine was short of power (section 9 has what to
run when there is some).

### 2.1 The base as a fortress

1. **Every base has the same anti-aircraft fire.** `BASE_FLAK = 12` (`air/attack.ts:26`) is added to the ships in a
   harbour (`:401`) and is the whole of a field's fire (`:440`): Rabaul and an empty atoll shoot alike. Strafing
   fighters take none ("fly through the fire unharmed", `:439`). Twelve is what ten 3-inch guns come to by the ships'
   own arithmetic (`flakOf`, `:105`), so it is a fair figure for one small garrison and for nothing else.
2. **Coast guns are a record and nothing more.** `coastGuns` (`data/schema.ts:538-540`) says of itself "On record
   only: no ship bombards a base yet", and only Balboa has any. An engagement is between task forces
   (`updateEngagements`, `combat/engagement.ts:163`); a salvo lands only on a ship in one (`landSalvo` needs
   `target.battle`, `combat/gunnery.ts:210`). A destroyer can lie a mile off Wake for a week.
3. **No ship can fire on the shore.** There is no order for it. The staff's design adds one for airfields (staff
   3.8); guns, men and dumps are not in it, and its section 10 says coast guns do not answer.
4. **Help from the sea is a flat quarter, for nothing.** Any warship within 15 miles makes her side's men worth 1.25
   (`SHIPS_OFFSHORE`, `land/invasion.ts:30`, `shipsOffshore` at `:159`): a single destroyer with empty magazines
   gives what six battleships do, and she fires no round. Aircraft give nothing at all: `OrderBaseAttack` aims at
   `airfield`, `locks` or `ships` (`command.ts:49`).

### 2.2 The base as an airfield

5. **A field has no size.** Any number of aircraft sit on any strip. `cannotOperate` asks only whether there is a
   strip and whether its damage is under a half (`air/squadrons.ts:182-183`).
6. **A field needs no stores.** The daily draw (`supply.ts:266-275`) is the same whether its aircraft fly ten
   sorties or none, and when the dumps are empty the garrison starves but the aircraft go on flying. The fuel is
   charged to fuel oil (`OIL_PER_AIRCRAFT`, `:34`), which forward fields never had: theirs came in drums as cargo.
7. **One strip and five are shut by the same bombs.** `airfieldDamage` is one figure a base (`attack.ts:465`), out
   past a half, mended at half a field a day whoever is there (`repairAirfields`, `:501-503`). The staff's design
   notes the result (its 3.8 and 10): Henderson Field was partly in use again "within a few hours" of 973
   battleship shells, and the game's field is out for a day or two.
8. **Fields are built late, and the work is lost with the base.** The staff sends builders only once the field's
   historical first day has come (`ai/theatre.ts:642-644`), and they then take 30 days, or 60 for Japan
   (`BUILD_DAYS`, `supply.ts:40`), so every field built in the war is in use a month or two after history's day and
   never on it. `capture` deletes the work done (`delete base.building`, `invasion.ts:97`): the Americans who took
   the nearly finished strip at Lunga Point would start it again from bare earth. Nothing is built while anyone of
   the enemy's is ashore (`supply.ts:276`).

### 2.3 Landings

9. **A force lands 600 men and 150 tons an hour whatever it is** (`MEN_PER_HOUR`, `TONS_PER_HOUR`,
   `invasion.ts:18-19`), and two forces at one beach land twice as much.
10. **The worst a wave can lose is 15 per cent** (`WORST_WAVE_LOSS`, `:23`; the rule at `:153`). The first day at
    Betio cost 30.
11. **There are no reefs and no tracked landing vehicles.** `src/data/craft/` has landing craft, landing ships and
    the Daihatsu; nothing in a base's file says what lies off its beach.
12. **Reinforcing a base of one's own is instant** (`enterPort` calls `unload`, `convoy.ts:126-127`). In the
    observed war Japan's garrison of Guadalcanal went from 807 to 8,758 in a fortnight this way, each convoy ashore
    the minute it arrived, with the Americans' men already on the island.
13. **Barges carry supplies and no men** (`moveFlotilla`, `logistics/flotilla.ts:34`; "troops carried in barges" is
    under "Not built" in `doc/simulation/logistics.md:111`).

### 2.4 The base both sides are on

14. **A base with the enemy ashore stops being a base.** `base.ashore` alone stops air units arriving
    (`air/arrivals.ts:22`), replacement aircraft (`air/replacements.ts:85`), fuelling (`logistics/atSea.ts:103`),
    refits and rebuilds (`logistics/refit.ts:55`, `rebuild.ts:66`), a rendezvous (`rendezvous.ts:52`), troops
    leaving (`convoy.ts:85`) and building (`supply.ts:276`), whether the enemy is 900 men in the jungle or a
    division on the runway. With the staff's attack-or-hold a beaten landing stays for months, so this would shut
    the holder's field for months. At Guadalcanal the field worked throughout.
15. **A base is its garrison's until the last man.** `dayOfLand` hands the base over only when the garrison has
    nobody left (`invasion.ts:194`). So the port and the field of a big island are the defender's for as long as
    one company holds out anywhere on it, and a defender can never be driven off the field and left in the hills,
    which is what happened to the Japanese on Guadalcanal in two days and to the Americans on Luzon in eleven.
16. **A starving garrison dies at 1.5 per cent a day** (`STARVING`, `supply.ts:36`): half gone in 46 days, a tenth
    left in five months. Wotje, cut off for nineteen months, lost about 0.18 per cent a day (3.7).
17. **The fight is over in days** (call 1; staff 1.3, item 7, found the same and its section 10 leaves the rate
    to be settled).

## 3. The record

Every figure here is sourced (section 13 names the page after each) unless it says "from memory, not opened".

### 3.1 Coast guns against ships

- **Wake, 11 December 1941.** The garrison had six 5-inch/51 guns in three batteries, twelve 3-inch anti-aircraft
  guns with one working director, eighteen .50 and thirty .30 machine guns. Its commander held fire until the
  Japanese had closed. Battery L on Peale sank the destroyer Hayate at 4,000 yards with at least two hits to her
  magazines; Battery A claimed hits on the cruiser Yubari. The Japanese withdrew without landing ("Battle of Wake
  Island").
- **Betio, 20 November 1943.** Fourteen coast defence guns, four of them Vickers 8-inch, with 500 pillboxes and
  forty artillery pieces. The 8-inch opened on the transports before dawn; the battleships Colorado and Maryland
  answered and knocked out three of the four "in short order", one by a hit in its magazine ("Battle of Tarawa").
- **Tinian, 24 July 1944.** Three 6-inch guns in caves hit Colorado 22 times and the destroyer Norman Scott 6 times
  at about 3,500 yards: 43 killed and 198 wounded in Colorado. Sixty 16-inch shells from Colorado had earlier
  destroyed a three-gun 140 mm battery ("Battle of Tinian").
- **Corregidor, 5 May 1942.** The first wave of 790 was "bogged down" and the defenders' 37 mm guns "exacted a heavy
  toll" of the craft ("Battle of Corregidor").
- **Guadalcanal, 25 October 1942.** A Marine shore gun hit the destroyer Akatsuki ("Guadalcanal campaign").
- A Marine defence battalion by its 1939 table: a coast defence group of three batteries of two 5-inch/51 each, and
  an anti-aircraft group of four batteries of four 3-inch guns, with 48 .50 and 48 .30 machine guns ("Marine
  defense battalions"). This is the only sourced establishment of a garrison's guns found.

What it shows: guns of 5 and 6 inches sank and crippled ships that came inside about 4,000 yards by day, and did
little beyond that; heavy guns ashore reached the transport area; ships at close range knocked out guns in the
open, and guns in caves hit them first.

### 3.2 Ships shelling the shore

- **Henderson Field, 13 to 14 October 1942.** Kongō and Haruna fired 973 14-inch shells in 83 minutes from 16,000
  metres. They "heavily damaged both runways, burned almost all of the available aviation fuel, and destroyed 48 of
  the CAF's 90 aircraft"; 41 men were killed; about a dozen aircraft could fly next day; one runway was back in use
  "within a few hours". Cruisers on the next two nights destroyed "a few additional" aircraft. On 14 November
  Mikawa's cruisers "failed to put the airfield or most of its aircraft out of operation", and that day's convoy
  lost seven of eleven transports to the field's aircraft ("Guadalcanal campaign", "Battle for Henderson Field").
- **Betio.** The preparation of 20 November 1943, about three hours of ships' fire and bombing, "proved inadequate":
  most of the garrison's positions were fighting when the boats came in ("Battle of Tarawa").
- **Tinian**: sixty 16-inch shells, aimed, at short range, for one battery (3.1).

What it shows: area fire at night wrecked aircraft in the open and burned fuel, shut a field for hours and not days,
and killed few men; fire from far off did little to dug-in guns and men; aimed fire close in destroyed them, and
close in is where the coast guns were.

### 3.3 Anti-aircraft

No count of a base's anti-aircraft guns was found in what was opened except Wake's and the defence battalion's
table (3.1). "Neutralisation of Rabaul" says only that anti-aircraft fire was the one opposition left once the
fighters had gone. Rabaul's 367 guns is from memory, not opened. The base-data job is collecting the counts; this
design needs only their shape (section 5).

### 3.4 Airfields

- **Lunga Point.** The Japanese navy began the field in early July 1942. The Marines landed on 7 August and had it
  by 16:00 on the 8th. The first aircraft to land was a PBY on 12 August; 31 Marine aircraft came on 20 August. 392
  Seabees of the 6th Naval Construction Battalion arrived on 1 September. Aviation fuel was being flown in from 3
  September ("Guadalcanal campaign", "Henderson Field (Guadalcanal)").
- **How many it held.** 90 aircraft on the night of 13 October, on Henderson and Fighter One (above); 82 at its most
  on 12 November and 161 on 26 December, by when there were three strips (staff 2.3, from "Cactus Air Force").
- **Steel mat.** A strip of it was laid in 11 days in the Carolina exercises of November 1941 ("Marston Mat").
- **Mili** had three runways of 4,750, 4,550 and 4,400 feet ("Mili Atoll").
- Munda (from memory, not opened): taken 5 August 1943, in use by American fighters on the 14th. Torokina (from
  memory, not opened): landed on 1 November 1943, fighter strip in use 10 December.

### 3.5 Landings

- **Guadalcanal, 7 August 1942.** 11,000 Marines were ashore on the first day against about 2,800 Japanese, 2,200
  of them labourers, who did not hold the beach or the field and were on the island for months after. The transports
  left on the 9th with "less than half of the supplies and heavy equipment" landed ("Guadalcanal campaign").
- **Betio, 20 November 1943.** The island is about 2 miles long and 800 yards wide, with a reef about 500 yards out.
  A neap tide left 3 feet of water over the reef; the boats drew 4. Only the tracked vehicles crossed: 125 of them
  (50 LVT-2, 75 LVT-1), of which 35 were still working at the end of the day. Everyone else waded. 5,000 men were
  ashore by night with 1,500 casualties. An LVT-2 carried 24 men or 6,500 lb ("Battle of Tarawa", "Landing Vehicle
  Tracked").
- **A warship as a transport.** The Yano Battalion, 750 men and 100 more, went in nine destroyers on 14 January
  1943 ("Operation Ke"): about 95 a ship. A destroyer carried 200 to 240 drums of stores; of 1,500 drums put over
  the side on a typical night in December 1942, 300 were got ashore ("Guadalcanal campaign", "Tokyo Express").

### 3.6 How fast the fight ashore went

For each fight: the defenders' loss a day as a share of the attackers' men, which is what `DAILY_LOSS` is.

| Fight | Days | Defenders lost | Attackers | A day, of the attackers |
| --- | --- | --- | --- | --- |
| Betio | 3.2 (76 hours) | 4,690 killed of 3,636 troops and 1,200 labourers | about 12,000 ashore (35,000 embarked) | 12 to 16 per cent |
| Iwo Jima | 36 | about 21,000 | 70,000 (from memory, not opened) | 0.8 per cent |
| Attu | 19 | 2,351 | 15,000 (from memory, not opened) | 0.8 per cent |
| Saipan | 24 (15 June to 9 July) | nearly 32,000 | 71,000 (from memory, not opened) | 1.9 per cent |
| Okinawa | 82 | about 100,000 | 180,000 (from memory, not opened) | 0.7 per cent |

Kwajalein (about 5 per cent), Peleliu (0.5), Guam in 1944 (1.6) and Hong Kong (1.2) are from memory, not opened.

The other way, the attackers' loss a day as a share of the defenders' men: Betio (3,166 in 76 hours) 40 per cent;
Iwo Jima (26,000 casualties in 36 days) 6.6; Attu (549 killed and 1,200 hurt in 19 days) 6.6; Okinawa (50,000 in 82
days) 1.4. So a man in a prepared defence did from two to eight times what a man attacking him did, where `DUG_IN`
gives him 1.5. This design does not change `DUG_IN` (section 11 says why, and section 9 what to measure).

What it shows: on a flat coral islet, with nowhere to fall back to, a fight ran at today's 5 per cent or faster.
Everywhere else a sustained assault on a defended island ran at about 1 per cent a day.

### 3.7 Garrisons left behind

- **Guadalcanal.** Japan put almost 30,000 army troops ashore. By 7 December 1942 they were losing about 50 men a
  day to hunger, disease and attack; about 20,000 were alive in December, 12,000 of them fit; 10,652 were taken off
  on three nights, 1, 4 and 7 February 1943 ("Operation Ke").
- **Wotje.** 2,959 navy and 424 army men at its most, with about 750 civilians; 1,244 alive at the surrender
  ("Wotje Atoll"). From February 1944 to August 1945, about 570 days, that is 0.18 per cent a day.
- **Mili.** 2,045 navy and 2,237 army ("Mili Atoll"); the number alive at the end was not found.
- **Rabaul** was left "to wither on the vine" ("Neutralisation of Rabaul").

## 4. The mechanisms

Rules for all of it:

- Everything is in `src/sim/`, pure and deterministic. New draws use a stream of their own in `core/random.ts`,
  `'shore'` (4.3, 4.4), and the existing `'land'` (4.8 to 4.11).
- Nothing names a base, a side, a date or a battle. Every constant is in a table with where it comes from.
- **One unit of effect** is used for everything that falls on the shore. It is the figure `runOnField`
  (`air/attack.ts:443`) already calls `effective`: one bomber that bombs well with 500 kg. A ship's rounds are turned
  into it as staff 3.8 has it: `effect = rounds × shell kg / 500 × SHELL_AS_BOMBS`, with `SHELL_AS_BOMBS = 0.14`
  fitted there to the night of 13 October 1942 (973 shells of 625 kg come to 170). So a bomb and a shell do the
  same thing to the same target, and there is one set of figures to tune.
- `STATE_FORMAT` (`src/sim/state.ts:32`, now 31) rises by one in each step that changes the state's shape; the
  coordinator settles the number at each merge, as for the staff's steps.

### 4.0 How this sits on the staff's design

The staff's design is the layer below. Its contested base (`Contest`, who holds the day), its attack-or-hold for
men ashore (`base.ashore.attacks`, `base.sallies`, `QUIET_LOSS`, `BREAK_OFF`, taking a force off), its fast runs
and its bombardment order are taken as written and not designed again here. Where the two documents give a rule for
the same thing, this table says which the builder follows, so that there is one rule for each.

| Thing | The staff's design | This design | Follow |
| --- | --- | --- | --- |
| The order to bombard | `OrderBombardment { taskForceId, baseId }`, enemy bases only (3.8) | adds `what`, and allows a base of one's own with the enemy ashore, for `troops` (4.4) | this: it is the staff's with more; left out, `what` is `airfield`, so the staff's calls are unchanged |
| A ship's rate of fire and share of rounds, and shells as bombs | `BOMBARD_RATE`, `BOMBARD_SHARE`, `SHELL_AS_BOMBS` (3.8) | uses them | the staff's |
| What shells do to a field | `damageField`, and supplies burned (3.8) | the same, with craters shared among runways (4.5) | the staff's function, with this change inside it |
| A field "mends too slowly" (its 10) | left | runways and builders (4.5) | this |
| Coast guns answering | left (its 5 and 10) | 4.3 | this |
| Shells on men and guns | left (its 10) | 4.1, 4.4, 4.10 | this |
| Ships offshore in the fight | `SHIPS_OFFSHORE` kept; a covering force "stays within `SUPPORT_NMI`, where its guns count ashore" (3.5) | the flat 1.25 gives way to fire in proportion to guns and rounds, still without an order (4.10) | this; the staff's forces need no change, since lying within `SUPPORT_NMI` still counts |
| Men ashore with no supplies | `STARVE_LOSS` 0.01 a day, in `dayOfLand` (3.4) | one figure for garrison and men ashore, `STARVING` 0.003, in proportion to what is missing (4.12) | this: 0.003 is from two sourced garrisons, 0.01 is a judgement, and a garrison and a landing should not starve at different rates. The staff's test "shrinks by a hundredth a day" becomes "by three thousandths" |
| Landing at a base of one's own | accepted for a force on a `run` (3.7) | accepted for any force where the port is an `anchorage` or the enemy is ashore (4.9) | this: it contains the staff's |
| `DAILY_LOSS` | "not changed" (3.4), "matters more" (its 10) | call 1 (4.11) | this, on the user's yes; otherwise unchanged |
| A garrison "holds or dies" (its 10) | left | off an atoll a beaten garrison loses the base and holds out as men ashore (4.11) | this, on the user's yes |
| How many aircraft a field takes | `FIELD_WANTS`, "the staff's own ceiling until a field has one" (3.10) | `fieldRoom` (4.5) | the staff sends the lesser of the two |
| `BREAK_OFF` | 0.25 of the men an attack began with (3.4) | not designed here | the staff's; but with call 1 built an attack on open ground takes twelve days to lose a quarter, where October 1942's broke off in three or four having lost 11 to 15 per cent (2,200 to 3,000 of 20,000, from memory). If call 1 is yes, the staff's builder should set it to 0.12 |

**If the user says no to the staff's attack-or-hold** (its call 1), everything here still builds. What changes:
the survivors of a garrison that has lost its base (4.11) attack every day as men ashore do today, since there is
no holding, and so are finished in days and not weeks; "pressed" (4.10) matters less because no landing lasts long
enough to shut a field for months; and the note on `BREAK_OFF` falls away. Nothing else leans on it.

**Order.** The staff's step 5 (attack or hold) should be built before this design's step 9, and its step 8
(bombardment) before this design's step 4. Section 7 says what each step here needs.

### 4.1 A base's guns in the war

File: `src/sim/land/guns.ts`, new, with tests.

A base's guns are the entries of its file's `guns` (section 5.1). The war keeps only what has happened to them:

```ts
/** What has happened to one entry of a base's `guns`. Kept only for an entry that has been hit or has fired. */
export interface BatteryState {
  /** Which entry of the base's `guns`. */
  entry: number
  /** Mounts destroyed. */
  lost: number
  /** Mounts knocked out, each by the time it is back. */
  out: SimTime[]
  /** Rounds left a barrel, for a gun that fires on ships; unset until it first fires. */
  rounds?: number
}

// in BaseState, in name order:
batteries?: BatteryState[]
/** When each side last lost this base. */
lostAt?: Partial<Record<Side, SimTime>>
```

`gunsOf(state, world, base)` returns the entries **in effect**, each with its working mounts. An entry is in effect
when all of these hold:

- `sideOf(entry.navy)` is the side that holds the base;
- its first day (`from`, or the war's opening where it has none) has come, and `until` has not;
- that side has not lost the base since the entry's first day (`lostAt`).

Working mounts are `mounts − lost − out.length`, after dropping the times in `out` that have passed.

`capture` (`land/invasion.ts`) deletes `batteries` and sets `lostAt[loser]`. So the loser's guns are gone for good,
and the winner has the guns the record gives his side at that place from that day on. The Japanese entries for Wake
come into effect when Japan holds Wake; if it never does, they never do. A side that takes a base late has at once
every gun its entries date before that day: they are taken to have come with the garrison (Claude's call; the other
choice, guns arriving late by as long as the base was taken late, needs a figure nobody has).

A mount is hit through one function, used by ships (4.4) and aircraft (4.2):

```ts
/** Effect falls on a base's guns: on one entry, or shared among every working mount. Returns the mounts put out. */
export function shellGuns(state: SimState, world: World, base: BaseState, effect: number, aim: number, entry?: number): number
```

Each working mount that the effect is shared among is put out with chance
`1 − exp(−(effect / mounts shared among) × aim × GUN_OUT / hardness)`. Of those put out, `GUN_LOST_SHARE` are
destroyed (`lost`); the rest are back in `GUN_MEND_DAYS` if the base has supplies, and wait for them if not. `aim`
is 1 for aimed fire close in and less otherwise (4.2, 4.4). Generated guns (4.2) are not hit: they follow the
garrison's numbers.

| Constant | Value | From |
| --- | --- | --- |
| `GUN_OUT` | 1 a unit of effect | fitted: sixty 16-inch shells (about 14 units) destroyed a three-gun battery in caves on Tinian (3.1); with the hardness of a casemate this gives 0.8 a gun |
| hardness | `field` 1, `open` 1.5, `casemate` 3, `turret` 6 | judgement |
| `GUN_LOST_SHARE` | 0.25 | judgement |
| `GUN_MEND_DAYS` | 3 | judgement |

### 4.2 Anti-aircraft fire from the base's guns

Files: `land/guns.ts`; `air/attack.ts` (three places).

**The arithmetic is the ships'.** The body of `flakOf` (`attack.ts:105-123`) that turns one gun and its barrels into
heavy or light fire is drawn out as `gunFlak(gun, barrels)` and used by both. For a base:

```ts
/** A base's anti-aircraft fire, by the same arithmetic as a ship's (`flakOf`). */
export function baseFlak(state: SimState, world: World, base: BaseState): { heavy: number; light: number }
```

It sums `gunFlak` over the entries in effect whose `role` is `antiAircraft` or `dualPurpose`, by their working
mounts, then applies the factors `flakOf` applies at its end, by the entry's navy: Japan's 0.6 on heavy and 0.8 on
light, and 1.6 on the United States' heavy guns from `PROXIMITY_FUZE_FROM`.

**Where the record has nothing for the holder** (no entry of those roles in effect, counted before losses), the guns
are generated from the garrison, as the historical rule allows: `GENERATED_HEAVY` barrels of a 3-inch gun and
`GENERATED_LIGHT` barrels of a 20 to 25 mm gun for each thousand men, for the first `GENERATED_MEN_MOST` men, through
the same factors. A base with no garrison has no fire.

**The guns are spread over what they defend.** A base's defended points are its fields in use (4.5) and its harbour
(one, unless its port is an `anchorage`); at least one. A raid on one point meets that point's share and, as a ship
in company meets her neighbours' (`attack.ts:258`), three tenths of the heavy fire of the rest:

```
share        = 1 / points
heavyHere    = heavy × share
fire (dive, glide, torpedo, low level) = heavyHere + light × share + 0.3 × (heavy − heavyHere)
fire (level, from a height)            = 0.5 × (heavyHere + 0.3 × (heavy − heavyHere))
fire (strafing)                        = light × share
```

In `air/attack.ts`:

- `runOnField` (`:432`): `BASE_FLAK` gives way to the fire above, by the section's kind, and the aircraft shot down
  are drawn as for ships: `section.count × min(0.5, 1 − exp(−fire / 400)) × fragility × (0.5 + roll)` (`:260`).
  Strafers now take the light fire.
- `harbourTargets` (`:396`): each ship gets, in place of `BASE_FLAK / n`, the harbour's fire shared among the `n`
  ships there: `heavyHere / n + 0.3 × (heavy − heavyHere) / n` on `flak.heavy` and `light × share / n` on
  `flak.light`.
- `BASE_FLAK` is deleted.

**A raid can go for the guns.** `OrderBaseAttack.what` gains `'guns'` (4.12). Its sections meet the fire of the
whole base as one point (`share = 1`), and each section's `effective` goes to `shellGuns` with `aim = AIR_AIM`,
shared among every working mount.

| Constant | Value | From |
| --- | --- | --- |
| `GENERATED_HEAVY` | 4 barrels a thousand men | judgement, set so that an Allied garrison of 2,400 has the 12 every base has today; a defence battalion, a unit raised for the purpose, had 16 for about a thousand men (3.1; its strength from memory) |
| `GENERATED_LIGHT` | 12 barrels a thousand men | judgement: three light for one heavy, as that battalion's 48 machine guns to its 16 |
| `GENERATED_MEN_MOST` | 10,000 | judgement |
| `AIR_AIM` | 0.5 | judgement |

By arithmetic. Wake in December 1941: twelve 3-inch at about 15 rounds a minute are 15 heavy, eighteen .50 are 1.8
light, one point. A level raid meets 7.5 and loses 1.9 per cent a section before fragility, against 3 per cent
today. A base whose file came to 100 heavy and 260 light Japanese barrels on five fields and a harbour (Rabaul's
order of size, from memory) would have about 54 heavy and 52 light by the guns' files: a low attack on one field
meets about 31 and loses 7 per cent; a level raid meets 11 and loses 3.

Tests: a base with no `guns` and 2,400 Allied men has heavy 12; with no men, none; an entry of the other side's
adds nothing; an entry with `from` tomorrow adds nothing today; a mount put out comes back after three days and a
lost one never; the same guns on a base with five fields shoot down fewer of a raid on one field than on a base with
one; strafers lose aircraft to a base with light guns and none to one without; a raid on `guns` puts mounts out.

### 4.3 Coast guns against ships

File: `src/sim/combat/shore.ts`, new, with tests. Called from `step.ts`.

The gunnery and damage models are used as they are: the chance of a hit is `hitChance`
(`combat/gunnery.ts:171`) with the gun's own range table, and a hit is `applyShellHit` (`combat/damage.ts:327`).
What is not used is the engagement: a battery is not a ship, the fight is not drawn on the tactical plot, and the
war does not drop to one-second ticks for it (section 11).

**Which bases are watched.** Once an hour, `state.shoreWatch` is set to the ids of the bases that have a working
mount of role `coast` or `dualPurpose` in effect and an enemy task force within `SHORE_WATCH_NMI`.

**Once a minute** (when `state.time % 60 === 0`), for each watched base and each such entry with working mounts and
rounds:

1. **Reach**: `OPEN_FIRE_SHARE` (`gunnery.ts:65`, 0.8) of the gun's `maxRange.yards`. Range is from the base's
   `marker`, or its `position` where it has none, to the task force; never taken as less than 1,000 yards.
2. **Sight**: a battery fires only on a task force its side holds a contact on now (the base's own lookout is
   already an observer, `detect/contacts.ts:126-128`, so night and weather shorten its sight as they do a ship's),
   or one that is bombarding this base (`taskForce.bombarding`: the flashes of her guns), or one that is landing on
   it. As built, a landing is fired on only at an islet or where works are prepared: elsewhere it goes in on a beach the
   guns don't cover (step 10, from what the war of December 1941 showed). Nor is a force taking men to such a beach at a
   neighbouring base, or coming from it (23 December 2026: Corregidor's guns had been sinking half of each landing on Manila).
3. **Target**: the nearest such force within reach; in it, one ship drawn with a chance in proportion to her
   length.
4. **Rounds fired this minute**: working mounts × barrels × `roundsPerMinute` × `ACTION_RATE`
   (`engagement.ts:45`, to be exported), no more than it has.
5. **Hits**: `x = rounds × hitChance(her class, yards, angle of fall from the range table, 60, solution, night)`;
   the hits are `floor(x)` and one more with chance `x − floor(x)`. `solution` is `SHORE_SOLUTION.day` or `.night`
   (`night` as `lightAt`, `world/sky.ts:105`, gives it at the base), plus `SHORE_STOPPED` for a force that is landing or lying stopped.
6. **Each hit** is `applyShellHit` with the range table's angle of fall and penetrations at that range, `along`
   drawn as `landSalvo` draws it, the side drawn evenly, and an obliquity of 30 degrees.

A battery's rounds: the allowance a ship's gun of that calibre carries (the default `combat/shipModel.ts` gives a
class with no `roundsPerGun`), since no battery's magazine is on record. They are made up each day in `dayOfSupply`
from the base's supplies, at the shell's weight; a base with no supplies has what its guns have left.

**The ships answer.** A force fired on from the shore that has guns within reach answers that minute without an
order, as ships do in an engagement: each working main and secondary gun at `BOMBARD_RATE` of its rated rounds, out
of her magazines, turned into effect and sent to `shellGuns` for the entry that fired, with the aim of 4.4. It does
not move: the player's force does what he orders, and the staff's forces lie where the staff's design puts them (a
landing 8 miles off, a covering force 25, a run in the dark), which is outside most guns already.

Both sides are told, once an action and again when a ship is disabled or sunk (message kind `shoreFire`): the base's
side which battery fired on what and what was seen; the ship's side that she is under fire from the shore, from
what calibre if hit.

| Constant | Value | From |
| --- | --- | --- |
| `SHORE_WATCH_NMI` | 55 | the longest reach in `guns/` (under 20 miles) and an hour at 35 knots |
| `SHORE_SOLUTION` | day 0.7, night 0.3 | judgement: a gun on surveyed ground with a base line ranges faster than a ship; the model's own scale is 0 to 1 |
| `SHORE_STOPPED` | + 0.2 | judgement |

By arithmetic, with the model's constants as read (`DISPERSION_RANGE` 0.006, `AIM_RANGE` 0.015 to 0.075,
`IN_ACTION.day` 0.3, `ACTION_RATE` 0.4): a destroyer beam on at 4,000 yards is hit by about one 5-inch shell in ten,
and at 8,000 by one in sixty. Wake's six guns at eight rounds a minute fire about 19 rounds a minute in action: two
hits a minute at 4,000 yards, one every three minutes at 8,000. History had Hayate sunk by her third salvo at
4,000, and the force driven off in under an hour with several ships hit. So the game's Wake does what Wake did to
ships that come close, and nothing to those that stay eight miles off, which is where a landing force lies
(`OFF_BASE_NMI` is 10, and the staff puts it at 8). A 5-inch/51's reach by this rule is 15,100 yards, seven and a
half miles; guns of 6 inches and more reach the transports, as the 8-inch did at Betio.

Tests: a destroyer force lying 2 miles off a base with one two-gun 5-inch battery by day is hit within ten minutes
and the hits are `applyShellHit`'s; the same force at 9 miles is never fired on; by night, unseen, it is not fired on
until it bombards; a battery with no rounds is silent and has them again next day if the base has supplies; the
battery's entry is put out by the ships' answer; a base held by the other side from the entry's navy never fires;
the same seed gives the same hits.

### 4.4 Ships shelling the shore

Files: `src/sim/combat/bombard.ts` (staff 3.8 makes it); `land/guns.ts`; `land/invasion.ts`; `land/fields.ts`;
`command.ts`; `unit/taskForce.ts`.

The staff's design gives the order, the rate, the share of her rounds a ship spends, the effect, and what it does
to a field. This design adds four things.

**What is fired at.** The command and `taskForce.bombarding` gain `what`, in name order:

```ts
| { type: 'OrderBombardment'; taskForceId: number; baseId: string; what?: 'airfield' | 'guns' | 'stores' | 'troops' }
```

Left out, it is `airfield`. The command is also accepted at a base of the force's own side that has the enemy
ashore, for `troops` only: fire on the men who landed.

**Range matters.** The force fires from where it lies, and its range is taken as in 4.3. For `guns` and `troops`,
which are aimed fire at small things, `aim = min(1, (AIMED_YARDS / yards)²)`, and a quarter of that by night. For
`airfield` and `stores`, which are area fire, `aim` is 1 at any range the guns reach. So guns and men are best
shelled from close in by day, inside the reach of the coast guns that are the target; a field can be shelled at
night from where they cannot answer.

**What each target takes**, for `effect` units arriving in the hour:

| `what` | What happens |
| --- | --- |
| `airfield` | As staff 3.8: `damageField` (aircraft wrecked, the field cratered), and supplies burned. Changed by 4.5 only in that the craters are shared among the runways. Also `effect × MEN_BESIDE` men of the garrison. |
| `guns` | `shellGuns(…, effect, aim)`: the entries that have fired on ships in the last hour first, then every other working mount. |
| `stores` | The base's supplies burn: `min(half the stock, effect × SUPPLIES_BURNED_TONS)` (the staff's constant, 20 tons a unit), and its oil by the same rule. |
| `troops` | `shellTroops` (4.10): men lost, and the day's fight ashore tilted. |

**The answer of the coast guns** is 4.3: a bombarding force is seen by its flashes.

**Aircraft have the same targets.** `OrderBaseAttack.what` gains `guns` (4.2), `stores` (the same burning, by each
section's `effective`) and `troops` (4.10), in name order with `airfield`, `locks` and `ships`.

| Constant | Value | From |
| --- | --- | --- |
| `AIMED_YARDS` | 6,000 | judgement: Colorado destroyed her battery on Tinian and was then hit 22 times at about 3,500 yards (3.1); the fire that "proved inadequate" at Betio was from far out (3.2) |
| `MEN_BESIDE` | 0.25 a unit | fitted: 41 killed by about 170 units on 13 October 1942 (3.2) |

Tests: two battleships at 16,000 yards by night on `airfield` wreck aircraft and take no fire from a 5-inch
battery; the same ships at 4,000 yards by day on `guns` put out an open battery in an hour and are hit; on `guns`
from 16,000 yards they put out a seventh as many; `stores` halves a small dump and never takes more than half;
`troops` at an enemy base and at one's own with the enemy ashore both reach `shellTroops`; the rounds come out of
`ship.rounds`.

### 4.5 A field's room, damage and repair

File: `src/sim/land/fields.ts`, new, with tests; `air/attack.ts`; `air/squadrons.ts`; `air/arrivals.ts`;
`command.ts`.

```ts
/** A field of a base as the war has it. */
export interface FieldState {
  /** Its name in the base's `airfield.fields`, or the base's own name for a generated one. */
  name: string
  /** Days of work done on it. */
  work: number
  open: boolean
}

// in BaseState, in place of `strip` and `building`:
fields?: FieldState[]
```

When a war is set up (`newBase`, `logistics/supply.ts:54`, or `openStocks` at `:193` where the opening day is needed)
each base gets one `FieldState` for each entry of `airfield.fields`, or one generated field where it has
`airfield.land` and no `fields`. `hasStrip` becomes "any field is open". 4.7 says when a
field opens.

**Room.** A base's room for land aircraft is the sum over its open fields of the entry's `aircraft`, or
`ROOM_A_RUNWAY × runways` where it has none (a generated field has one runway). `fieldRoom(state, world, base)`.

- More aircraft than room cannot be based there: a squadron's move to the base is refused with "The fields there are
  full" (where `command.ts` checks a transfer and where `air/arrivals.ts:22` brings a unit in: it waits, as it
  already waits for a strip). The staff's moves of squadrons (staff 3.10) ask `fieldRoom` as well as `FIELD_WANTS`.
- A base that is over its room (flights of a carrier or another field landing there, or a field shut) loses more on
  the ground: the share wrecked in `runOnField` is multiplied by `max(1, aircraft / room)`, under the same cap of
  0.6.
- Seaplanes and flying boats take no room.

**Damage.** `airfieldDamage` stays one figure a base, out past a half. What a unit of effect adds becomes
`0.008 / runways`, where `runways` is the number of runways on its open fields: one strip is shut as today, and
five take five times the bombs. This is inside `damageField`, the function staff 3.8 draws out of `runOnField`; if
that step is not yet built, the change is made in `runOnField` itself (`attack.ts:465`).

**Repair.** `repairAirfields` (`attack.ts:501`) mends `0.5 × min(1, men / BUILDERS)` of a field a day where the base
has supplies, and a quarter of that where it has none.

| Constant | Value | From |
| --- | --- | --- |
| `ROOM_A_RUNWAY` | 60 aircraft | judgement from two sourced counts: 90 on two strips and 161 on three at Guadalcanal (3.4), both crowded |
| damage a unit | `0.008 / runways` | the present figure, shared |
| repair | half a field a day for 500 men | the present figure and `BUILDERS` |

By arithmetic. The 973 shells of 13 October are 170 units. On Guadalcanal's two strips that is 0.68 of damage: out,
and back under a half in nine hours. History: one runway back "within a few hours". Two heavy cruisers' share (about
50 units, the staff's figure) is 0.2: the field stays in use, as on 14 November. On a single strip the same 170
units are 1.0, out for a day, as now.

Tests: a base with one generated field is shut by the same raid as today (the present tests of `runOnField` pass
unchanged); the same raid on a base with three runways leaves it in use; a field with 100 men mends a fifth as fast
as one with 500; a squadron is refused at a full base and accepted when one leaves; a crowded field loses more on
the ground than the same aircraft on a field with room.

### 4.6 A field's stores (call 2)

Files: `logistics/supply.ts`; `air/flights.ts` (one call); `air/squadrons.ts` (one check).

- The daily draw of fuel oil for aircraft goes (`supply.ts:267`, `OIL_PER_AIRCRAFT`). The daily draw of supplies
  for each aircraft (`SUPPLIES_PER_AIRCRAFT`, 0.15 tons) stays: it is the men who keep it.
- Each aircraft of a flight that takes off from a base draws `SORTIE_TONS` from the base's supplies, charged when
  the flight goes from `arming` to `launching` (`air/flights.ts`, where `flight.phase = 'launching'` is set):
  `drawSortie(state, world, flight)` in `logistics/supply.ts`.
- `cannotOperate` (`air/squadrons.ts:174`) refuses a take-off from a base whose supplies are less than the flight
  would draw: "There is no fuel or ammunition at the field." Landing is never refused.
- Carriers are not touched: a ship's aviation fuel is hers.

| Constant | Value | From |
| --- | --- | --- |
| `SORTIE_TONS` | by the aircraft's `crew`: one 0.5; two or three 1; four to seven 3; eight or more 7; plus the weight of its bombs or torpedo | judgement, from fuel loads from memory, not opened: about 0.4 tons in a single-seat fighter, 0.7 in a dive bomber, 3.5 in a twin-engined bomber, 5 to 7 in a four-engined one. Set so that a fighter flying once a day draws about what an aircraft draws today (0.4 tons) |

By arithmetic. Sixty single-engined aircraft flying once a day draw 30 to 60 tons with their bombs, and 9 for
their men: a 5,000-ton cargo ship is three months of it. Forty four-engined bombers flying every other day draw
180 tons a day: a ship every four weeks. The fuel burned on 13 October (up to half the dump, by the staff's rule)
now grounds part of what the shells did not wreck, until more is landed.

Tests: a base with supplies flies and its supplies fall by the flight's draw; a base with none refuses the flight
with the reason and accepts a landing; a carrier's flight draws nothing from any base; fuel oil no longer falls
with aircraft on the field.

**As measured** (8 June 1942, seed 1, 300 days). With stores as they were, squadrons at bases had nothing to fly on for
7.8% of their days (Allies) and 2.7% (Japan), but at Guadalcanal for 87% and at Midway for 20%. The cause was not the
number of convoys. An anchorage's dump held 2,250 tons whatever flew from it, what a convoy brought above that was
lost, and the staff reckoned a base's wants by its men alone. So a base now has room for sixty days of what its men and
aircraft use, and half as much again, and the staff asks for that (`keptFor`, `suppliesRoom`). An anchorage with aircraft
and no garrison, which the staff never supplied at all, is now supplied too. The same war then has 1.6% (Allies)
and none (Japan), nearly all of it at Guadalcanal, where a fight goes on; that is inside the one in ten asked for, so the step stays.

### 4.7 Fields built by date

Files: `land/fields.ts` (`dayOfFields`, called from `dayOfSupply` in place of the building block at
`supply.ts:276-283`); `land/invasion.ts` (`capture` no longer deletes the work); `ai/theatre.ts` (one line).

The user's rule is that the player builds nothing and the staff's engineers build by date, as history had. So a
field is in use on history's day if the side has done what history's side did: held the place, with men, from the
day the work began. It is never in use sooner. It is later by as long as the men came late.

For each field that is not open:

- **Its work in days** is the days from `begun` to `from` where its entry has both (the time history's own builders
  took there, by hand or by bulldozer as it was); otherwise `BUILD_DAYS`. A field with no `from`, or whose `from` is on or
  before the war's opening, is open from the start, as `hasStrip` has it today.
- **Its first day of work** is `begun`, or `from` less its work in days where `begun` is not on record. A generated
  field takes these from `airfield.landFrom`.
- Each day on or after its first day of work on which the holder has `BUILDERS` men there and supplies, it gains a
  day of work. Where the base has several fields unbuilt, `floor(men / BUILDERS)` of them are worked at once,
  earliest first day first.
- It opens when its work is done and its `from` day has come. The holder is told (`airfieldBuilt`, as now), naming
  the field.
- **The work stays with the place.** A base that changes hands keeps every field's `work` and `open`. Whoever holds
  it goes on from there.
- A field whose `until` has come, under the side that built it, is closed.
- Work does not stop for an enemy ashore unless the base is pressed (4.10).

A war that opens after a field's first day of work takes the work as done up to that day, if the side that holds
the base then is the side that held it on the first day of work by `owners`.

`nextFieldWork(state, world, base): SimTime | undefined` gives the first day of work of the earliest field not yet
open. The staff's rule that sends builders (`ai/theatre.ts:642`) now sends them `BUILDERS_AHEAD_DAYS` before that
day, where today it waits for `landFrom` itself.

| Constant | Value | From |
| --- | --- | --- |
| `BUILD_DAYS` | 30, for either side | the present figure for the Allies. Japan's 60 goes: it was a multiplier for a side, and where a Japanese field's dates are on record its own time is used. Sourced times: a steel-mat strip in 11 days in an exercise; Lunga begun "early July", first landed on 12 August (3.4) |
| `BUILDERS` | 500 | as now |
| `BUILDERS_AHEAD_DAYS` | 21 | judgement: the passage |

Worked through: Lunga Point with `begun` 1942-07-06 and `from` 1942-08-12 (the base-data job's dates will rule) is
37 days of work. Japan holds it with builders from 6 July: 32 days done on 7 August. The Americans take the base
with 11,000 men: five more days, and the field opens to them. If Japan is never driven off, it opens to Japan on 12
August, which was Japan's plan. If nobody has 500 men there until 1 September, it opens on 8 October.

Tests: a field with `begun` and `from` opens on `from` for a holder with builders there throughout, and not a day
sooner with ten times the men; with the builders arriving 20 days late it opens 20 days late; with no supplies no
work is done; taken half built, it is finished by the taker in the days that were left; `capture` leaves `fields`
as it found them; a war opening in mid-work has the work done so far; two unbuilt fields and 500 men are built one
after the other.

### 4.8 Landing craft, reefs and the beach

Files: `land/invasion.ts`; `data/schema.ts` (`craftSchema`); a craft file (section 5.6).

`hourOfLandings` keeps its shape. Four things change.

**The beach is one beach.** The 150 tons an hour (`TONS_PER_HOUR`) is what one beach's working parties clear, so it
is a figure for the base, shared in an hour among the forces landing there in order of their ids. The 600 men an
hour of a force's own boats stays a force's. Landing craft and landing ships in company add their own loads to
both, as now.

**Reefs.** At a base with `reef` (section 5.4) whose garrison is not nothing, a boat stops at the reef's edge:

- craft whose file has `amphibious` (5.6) land their men and cargo on the beach as craft do now;
- everything else (the force's own boats, landing craft, landing ships) lands its men **wading**, and its cargo at
  `REEF_CARGO` of its rate.

Once the base is taken the reef is nothing: channels are blasted and the pier is in use.

**Coming in under fire.** The share of a wave lost on the way in is

```
share = min(most, BEACH_FIRE × garrison's strength / (men of the wave + men already ashore)) × (0.5 + roll)
```

with `BEACH_FIRE = 0.03` as now; `most` is `WORST_WAVE_LOSS` (0.15, as now) for men in craft and `WADING_MOST` for
men wading, and men wading take `WADING` times the share. The garrison's strength is `strengthOf`, lessened for the
day by any shelling or bombing of `troops` (4.10). A landing with no garrison against it loses nobody, as now.

**Craft are lost too.** Each run to a defended beach costs a flotilla in company `CRAFT_LOSS` times the share of
men lost in that wave, of its craft, rounded by chance. A flotilla that has lost its tracked vehicles leaves the
later waves wading.

| Constant | Value | From |
| --- | --- | --- |
| `WADING` | 4 | fitted to Betio's first day: 5,000 ashore for 1,500 casualties (3.5). The rule as it stands gives about 8 per cent to men in craft there; the first 1,500 came in tracked vehicles and the rest waded, so 1,500 lost is about 8 per cent of the first and 35 to 40 of the rest |
| `WADING_MOST` | 0.5 | judgement, above the 40 per cent that fit gives |
| `REEF_CARGO` | 0.25 | judgement: stores were passed from boats to tracked vehicles at the reef |
| `CRAFT_LOSS` | 2 | fitted to the same day: 125 vehicles, 35 working at night (3.5), about four runs each |

Tests: at a base without `reef` nothing changes (the present tests pass); at a `reef` base a force with no
amphibious craft loses about four times the men of one whose whole wave rides in them; the amphibious flotilla
shrinks over a day against a strong garrison and the waves after it wade; two forces at one beach land 150 tons an
hour between them; a `reef` base with no garrison is walked ashore on.

### 4.9 Unloading (call 3, as built)

Files: `logistics/unloading.ts`; `logistics/convoy.ts` (`enterPort`, `hourOfUnloading`); `land/invasion.ts`; `command.ts`.
Described in `doc/simulation/logistics.md`, "Unloading"; the data is 5.8.

The user's answer made this every port's and each its own, so what stood here (an anchorage alone, at the landing's
rate) was not built. A force with cargo lies off any port of its side's until it is empty, at the rate on the base's
file, shared by the forces there, and then goes in; one with none goes in at once. `EnterPort` answers with the way and
the hours. A convoy lies off in the same way and then turns back. A quiet beach of one's own is worked at the port's rate;
a beach under fire keeps the assault's 150 tons an hour (4.8). By the generated rates a 5,000-ton ship takes four days at
an anchorage, two at a harbour and half a day at a fleet base.

### 4.10 Help from ships and aircraft, and a base that is pressed

Files: `land/invasion.ts`; `air/attack.ts`; `command.ts`.

**Fire on the men.** One function takes every shell and bomb aimed at a side's men at a base:

```ts
/** Effect falls on one side's men at a base: men are lost, and the day's fight is tilted against them. */
export function shellTroops(state: SimState, base: BaseState, side: Side, effect: number, aim: number): void

// in BaseState:
/** The effect that has fallen on each side's men here since the last day's fight. */
fire?: Partial<Record<Side, number>>
```

It takes `effect × aim × MEN_A_UNIT` men off that side (never more than a tenth of them in a day) and adds
`effect × aim` to `fire[side]`. `dayOfLand` then multiplies the **other** side's strength by

```
1 + SUPPORT_MOST × min(1, fire[side] × 100 / (that side's men × SUPPORT_FULL))
```

and clears `fire`. It does so on a quiet day too (staff 3.4): shelling men who hold still hurts them. The same
lessening is applied to a garrison's fire on the waves of that day (4.8).

It is reached three ways:

- **A bombardment** with `what: 'troops'` (4.4).
- **A raid.** `OrderBaseAttack.what` gains `'troops'`: the enemy's men at that base, whether they are its garrison
  or his men ashore on a base of one's own. Each section's `effective` goes to `shellTroops` with `aim = 1`; the
  section meets the base's fire as one point if the men are the garrison, and no fire from the ground if they are
  men ashore (they brought no guns that the war counts).
- **Ships lying off.** `SHIPS_OFFSHORE` and `shipsOffshore` go. In their place, each hour of daylight at the base (`lightAt`),
  each ship of `GUNFIRE`'s types in a force within `SUPPORT_NMI` of a base where her side's men are fighting fires
  a twelfth of `SUPPORT_SHARE` of the rounds she has left at the enemy's men, with the aim of 4.4 at the range she
  lies (`hourOfSupport`, called beside `hourOfLandings`). So the help still comes without an order, as now, but it
  is in proportion to the guns, it costs rounds, and it stops when they are gone. A force that means to do more is
  ordered to bombard.

**Pressed.** A base is pressed when the enemy's men ashore are at least as strong as its garrison (`strengthOf` of
each), and are not a beaten garrison that only holds out inland (`foughtFor`, 23 December 2026). `pressed(data, base)` in `land/targets.ts`. Every place outside `src/sim/ai/` that today asks only
`base.ashore` to stop the base working asks `pressed` in its place: `air/arrivals.ts:22`,
`air/replacements.ts:85`, `logistics/atSea.ts:103`, `logistics/refit.ts:55`, `logistics/rebuild.ts:66`,
`logistics/rendezvous.ts:52`, `logistics/supply.ts:276` (now 4.7), and `convoy.ts:85`. And a pressed base's field
is under fire: no take-off (`cannotOperate`: "The enemy is on the field"), but for squadrons flying out to another base,
as the staff sends those at a field being lost (`src/sim/ai/squadrons.ts`). So a base with a battalion of the
enemy's in the hills is still a base, and a base whose garrison is outmatched is a battlefield. The staff's own
tests of `base.ashore` in `src/sim/ai/` ask `foughtFor`, since Lingayen's army sat out January 1942 hunting beaten men
while Manila waited for it.

| Constant | Value | From |
| --- | --- | --- |
| `MEN_A_UNIT` | 1 | judgement; a quarter of a man a unit fell on men beside a target (`MEN_BESIDE`, fitted) |
| `SUPPORT_MOST` | 0.25 | the present `SHIPS_OFFSHORE` |
| `SUPPORT_FULL` | 0.3 units a day for each hundred men fired on | judgement; the ships' fire at Saipan, from memory, not opened, comes to about this |
| `SUPPORT_SHARE` | 0.05 of her rounds a day | judgement: three weeks of it |

By arithmetic. Against 5,000 men, full help is 15 units a day. A destroyer's twentieth is about 0.6 units: one per
cent. A heavy cruiser's is about 2: three per cent. A battleship's fifty 14-inch shells are about 9: fifteen per
cent. Fifty bombers that bomb well are 50 units: the full quarter, and 50 men. So one destroyer no longer does what
a battle line does.

Tests: a battleship lying off by day raises her side's strength and has fewer rounds next day; with empty magazines
she raises nothing; by night she fires nothing unordered; a raid on `troops` takes men and tilts that day's fight
and not the next; 900 men ashore against 11,000 leave the field flying and receiving aircraft; 12,000 against
11,000 stop it.

### 4.11 The ground: the pace of the fight, and when a base falls (call 1, rewritten as built)

Built 22 December 2026 in `land/ground.ts` and `land/invasion.ts`; `doc/simulation/land.md`, "The ground", says how it
plays. This replaces the design's `atoll` flag, since the user's call was that it "probably needs to be per base". The
data's shape is 5.5.

| Constant | Value | From |
| --- | --- | --- |
| `DAILY_LOSS` | 0.05 | as before, now an islet's |
| `PACE` | islet 1, open 0.5, broken 0.25 | fitted to the six fights marked below |
| `PREPARED` | 3, in place of `DUG_IN`'s 1.5 | fitted with it: a man in prepared works did two to eight times what one attacking him did (3.6) |
| `SHELTERED` | 0.5 | fitted with it: the losses of men in works with country round them |
| `FALLS` | 0.5 | judgement, as the design had it: by raw strength, so works don't keep the airfield at Iwo Jima but do keep the fight going |
| `FELL_BACK_DAYS` | 14 | judgement |
| `BREAK_OFF` | 0.12 | 4.0 |

Predicted against recorded days, the war's own orders and day of fighting played alone on each base's ground, a mean of
10 seeds (`node scripts/fightBench.ts`), with all the fire from the sea that is any use (4.10). The end is taken as the garrison down to 3 per cent. The strengths and dates
are Wikipedia's for each battle, opened 22 December 2026. Six were used for the fitting; the rest are the check.

| Fight | Ground | Predicted | Recorded | Base falls on day | Attackers lost | Use |
| --- | --- | --- | --- | --- | --- | --- |
| Attu | broken | 11.2 | 19 | 1.0 | 281 | check |
| Betio | islet, prepared | 8.3 | 3.2 | 6.7 | 1,797 | fitted |
| Biak | broken, prepared | 127.0 | 56 | never | 8,065 | check |
| Buna | broken, prepared | 40.4 | 67 | 1.0 | 4,137 | fitted |
| Eniwetok | islet | 7.0 | 6 | 5.7 | 896 | check |
| Guam, 1944 | broken | 21.4 | 20 | 1.0 | 3,694 | check |
| Iwo Jima | broken, prepared | 40.5 | 36 | 1.0 | 14,406 | fitted |
| Kwajalein | islet | 4.1 | 4 | 2.5 | 566 | fitted |
| Makin | islet | 2.4 | 3.5 | 1.8 | 56 | check |
| Noemfoor | broken | 12.9 | 60 | 1.0 | 250 | check |
| Okinawa | broken, prepared | not in 200 | 82 | 3.7 | 162,639 | check |
| Peleliu | broken, prepared | 58.2 | 73 | 1.0 | 10,252 | check |
| Saipan | broken | 29.0 | 24 | 1.0 | 7,856 | fitted |
| Tarakan, 1945 | broken, prepared | 17.2 | 52 | 1.0 | 657 | check |
| Tinian | open | 7.8 | 8.5 | 1.0 | 1,280 | fitted |
| Tulagi | islet, prepared | 3.8 | 2.5 | 3.2 | 347 | check |

What the check shows. Six of the ten checks come within a factor of two (Attu, Eniwetok, Guam, Makin, Peleliu and
Tulagi). Four don't, and nothing was bent to hide it; the first of the fitted ones is off as well:

- **Okinawa never ends** and Biak takes twice as long. Works at three times their number and half the losses are too much
  for a garrison nearly as large as the force attacking it: the attackers wear themselves out (163,000 at Okinawa against
  some 50,000 in history). In the game every man of a garrison is in the line at once; at Okinawa most were in reserve or
  in the south. Both landings were reinforced in history and here are not.
- **Noemfoor and Tarakan are far too quick** (13 days for 60, 17 for 52). The recorded days are mostly hunting down a
  few hundred men in the jungle after the airfield was won, which the game has as one pace for the whole fight.
- **No one thing explains the four** (looked into 23 December 2026). Counting a base as won when its port and field are
  doesn't: Biak's strips took 26 days, and Okinawa's defence of the south was the fight. A law of losses that grows with
  the square root of both sides' numbers was fitted to the same six and made them worse (a summed log error of 3.05 against
  1.22), left Okinawa and Biak without an end, and gave Noemfoor 19 days and Tarakan 16. It was not kept.
- **Two entries were mended from opened sources, not fitted** (23 December 2026). Biak's garrison had all 11,400 as
  fighting men, where Wikipedia has 4,000 of them so; and it ends on day 56, the fall of the Ibdi Pocket, with some 4,000
  still at large (Smith, *The Approach to the Philippines*, ch. XVI). As it stood it never ended, for 83. Tarakan's
  garrison had works, by its Wikipedia article; without them it took 9.3 days.
- **Betio takes nearly three times as long** as 76 hours: one pace serves every islet, and Kwajalein's four days pull
  the other way.

**What was not modelled: surrender** (Singapore, Corregidor, Hong Kong and Wake in 1941), so those four aren't in the
table.

### 4.12 Starved garrisons, barges, and what the player sees

**Starving** (`logistics/supply.ts`, `land/invasion.ts`). `STARVING` falls from 0.015 to `0.003` a day, and is in
proportion to what is missing: a garrison with half its day's need loses half of it. The men ashore on the enemy's
base starve by the same figure when what they landed with runs out (in `dayOfLand`, where staff 3.4 puts its
`STARVE_LOSS`; 4.0 says why this figure and not that). A starved side still fights at half (`UNSUPPLIED`), flies
nothing (4.6), mends no guns (4.1) and has no shells for them once they are fired (4.3). That is the whole of
"withering on the vine": no rule says so.

| Constant | Value | From |
| --- | --- | --- |
| `STARVING` | 0.003 a day | between Wotje's 0.18 per cent a day over nineteen months and Guadalcanal's, where 20,000 in December were about 12,000 in February with the fighting (3.7) |

**Barges** (`logistics/flotilla.ts`, `command.ts`). A flotilla whose craft's file has `carries.troops` takes men as
it takes supplies:

```ts
| { type: 'MoveFlotilla'; flotillaId: number; base: string; suppliesTons?: number; troops?: { unitId: string; men: number }[] }
```

`moveFlotilla` takes them from the garrison of the base it leaves (as `formTaskForce`, `logistics/convoy.ts:68`, takes
them for ships), no more than `count × carries.troops`, and `FlotillaState.sea` carries them. On arrival at a base of
its side's they join the garrison. On arrival at a base of the enemy's they land as one wave by 4.8 (a barge
crosses no reef: its men wade). A flotilla sunk on passage loses its share. Barges move as flotillas move now, a
hop of their endurance at a time. The staff's design leaves runs by barge out (its 10); nothing here sends them,
so until a staff rule does, they are the player's.

**What the player sees.** The interface gets these through `view.ts`, for the side's own bases only; of an enemy
base it shows what messages have reported and what the staff believes (staff 3.13), and no more.

- Base panel, **Garrison** tab: under the formations, a table "Guns": one row an entry in effect, with its battery
  name, its gun's name, "3 of 4" working mounts, and "coast", "anti-aircraft" or "both". Where the guns are
  generated: one row, "Anti-aircraft guns of the garrison (no record)".
- Base panel, **Air operations** tab: a line a field: its name, "in use", "building: 12 of 37 days" or "work begins
  6 July"; then "Aircraft 84 of 120" and the damage as now.
- Base panel, **Stocks** tab: beside supplies, "N days at this week's flying".
- Task force panel: staff 3.13 adds "Bombard the airfield at …" beside "Land troops at …"
  (`TaskForceLogistics.tsx`). It becomes "Bombard …" with a choice of four targets as a row of the panel's plate
  buttons, all four always there and the ones that cannot be chosen dimmed in place (the rule that a switch never
  moves what is round it): "Airfield", "Guns", "Stores", "Troops".
- Air operations, the base attack's choice of target: "Guns", "Stores" and "Troops" join "Airfield", "Locks" and
  "Ships", in the same control.
- Flotilla move: a "Troops" field beside the supplies field, of the same size.
- Alerts: `shoreFire` (a battery of ours has opened fire; a ship of ours is under fire from the shore) joins the
  kinds that can stop the clock.

## 5. Data to add: the exact shape

5.1 to 5.4 and their checks were written first, on their own, for the base-data job, which was collecting the guns
while the rest of this document was written. That job has taken them into `baseSchema` and `check.ts` as they stand
(seen in its worktree on 22 December 2026), so they are settled: the builder of this design finds them there and
does not change them. 5.5 and 5.6 were written after and are this design's builder's to add.

What a base's file (`src/data/bases/<id>.json`) gains. Everything is optional, so a base with nothing on record is
left as it is and the war generates what it lacks (the historical rule: "only generate where we don't have data").
The schema is strict, so a field must be in `baseSchema` (`src/sim/data/schema.ts`) before a file can carry it.
Nothing in the simulation reads the new fields until this design is built, so adding them changes no result.

### 5.1 Guns: `guns` (replaces `coastGuns`)

One list for every gun of the base's defence, coast and anti-aircraft alike, because many were both (the Japanese
navy's 12.7 cm, 12 cm and 8 cm guns ashore). An entry is shaped like a ship class's `batteries` entry (`gun`,
`mounts`, `barrels`), so the same arithmetic serves a base as a ship.

```ts
/** How a base's gun was emplaced. One per line, in name order. */
export const EMPLACEMENTS = [
  /** Under concrete or rock, firing through an embrasure: a cave gun, a casemated battery. */
  'casemate',
  /** A mobile gun in a pit or behind sandbags: nearly every anti-aircraft gun, field and tractor-drawn guns. */
  'field',
  /** A fixed mount in an open pit or on a barbette, with or without a shield: most coast guns, mortar pits. */
  'open',
  /** An armoured turret ashore (Fort Drum; the turrets landed from ships). */
  'turret',
] as const

/** What a base's gun could fire on. One per line, in name order. */
export const GUN_ROLES = [
  /** Aircraft only. */
  'antiAircraft',
  /** Ships and landing craft only. */
  'coast',
  /** Both: a high-angle mount sited to bear on the sea. */
  'dualPurpose',
] as const

// in baseSchema, in place of `coastGuns`:
/**
 * The guns of its defence, battery by battery: coast guns, anti-aircraft guns and those that were both. Each is
 * there for the side that manned it, from its day, while that side holds the base (`doc/bases-design.md`).
 */
guns: z.array(z.strictObject({
  /** The battery as the record names it ("Battery Wheeler", "Peacock Point"), or what it was ("25 mm machine cannon"). */
  battery: z.string().min(1),
  /** Whose garrison manned it. */
  navy,
  /** Its gun, a file of `guns/`. */
  gun: id,
  /** The number of mounts and the barrels in each, as in a class's `batteries`. */
  mounts: z.number().int().positive(),
  barrels: z.number().int().min(1).max(8),
  role: z.enum(GUN_ROLES),
  emplacement: z.enum(EMPLACEMENTS),
  /** The day it was first manned, where that was after 8 December 1941; left out, it was there when the war opened. */
  from: date.optional(),
  /** The day it was taken away or struck off while its own side still held the base. Never the day the base fell. */
  until: date.optional(),
  /** "recorded" where a source gives this gun and this number here; "estimated" where either was worked out. */
  fix: z.enum(['estimated', 'recorded']),
})).min(1).optional(),
```

Rules for filling it in:

- **One entry is one kind of gun in one battery or group, for one side, from one day.** Entries add up: a garrison
  that grew is a second entry with a later `from` holding only the guns that came then, never a second entry
  restating the first. A battery cut down is an `until` on the old entry and a new entry for what was left.
- **`navy` is who manned it**, which is not always who made the gun: a captured gun the captor put back into use
  (the American 5-inch guns the Japanese manned on Wake) is an entry of the captor's `navy` with the gun's own
  file, from the day the captor had it firing.
- **A base that changed hands has each side's guns as separate entries**, each dated from when that side had them
  there. Do not put `until` on the loser's guns for the day the base fell: the war decides when it falls, and guns
  are lost with it. `until` is only for guns withdrawn or scrapped under the same holder (Balboa's 12-inch mortars,
  1943).
- **`gun` must be a file of `src/data/guns/`.** Use the existing file where the weapon is the same ordnance:
  `usn-40mm-56-bofors` and `rn-40mm-56-bofors` for an army's Bofors, `usn-20mm-70-oerlikon`,
  `usn-0-50in-browning-m2`, `rn-3in-45-20cwt-mark-i`, `rn-15in-42-mark-i` (Singapore), `usn-5in-51-mark-8` (the
  marine defence battalions), and the Japanese navy's own guns ashore (`ijn-12-7cm-40-type-89`,
  `ijn-12cm-45-10th-year-type`, `ijn-8cm-40-3rd-year-type`, `ijn-14cm-50-3rd-year-type`,
  `ijn-15cm-50-41st-year-type`, `ijn-25mm-60-type-96`, `ijn-13mm-76-type-93`). Otherwise add a gun file, sourced
  like the rest (`doc/data/sources.md`, "Guns and range tables"): name, navy, calibre, barrel length, at least one
  shell with weight and muzzle velocity, rounds a minute, greatest range and its elevation; `published` may be an
  empty list. Then run `npm run build:ballistics`, which the data check requires for every gun. New ids take a
  prefix by service, as the navies' do: `usa-` (United States Army: `usa-90mm-m1`, `usa-3in-m3`, `usa-37mm-m1`,
  `usa-155mm-m1918-gpf`, `usa-16in-50-m1919`, `usa-12in-mortar-m1912`), `ija-` (Japanese Army: `ija-75mm-type-88`),
  `ba-` (British and Commonwealth armies: `ba-3-7in-mark-i`, `ba-9-2in-mark-x`, `ba-6in-mark-vii`), `knil-` (the
  Dutch East Indies army). A coast gun needs its real shell and velocity, since it will be fired at ships through
  the range tables; for a gun that is `antiAircraft` only, the calibre and rounds a minute are what the model
  uses.
- **Leave out** machine guns under 12.7 mm, field artillery and mortars that were not sited as coast defence, and
  searchlights.
- **Where a source gives only a total** ("about 100 anti-aircraft guns"), enter it split by the types the source or
  another names for that garrison, `fix: "estimated"`, and say in the file's `notes` what the source's own words
  were. Where no source gives a base anything, leave `guns` out; do not enter guesses to fill it.
- **`emplacement`**: `field` for anti-aircraft guns and mobile artillery unless the source says otherwise; `open`
  for fixed coast guns unless it says casemate, cave or turret.
- **`role`**: `dualPurpose` only where the mount could elevate against aircraft and was sited to fire seaward (the
  record usually says so, as at Betio); an army anti-aircraft battery inland is `antiAircraft`.
- **Balboa's `coastGuns`** move into `guns` (`navy: "unitedStates"`, `role: "coast"`, each with its `gun`), and
  `coastGuns` goes from the schema.

An illustration of the shape only: the numbers are placeholders, not data, and must not be copied.

```json
"guns": [
  { "battery": "South-west point, 20 cm battery", "navy": "japan", "gun": "ijn-20cm-45-41st-year-type", "mounts": 2, "barrels": 1, "role": "coast", "emplacement": "open", "from": "1943-07-01", "fix": "recorded" },
  { "battery": "12.7 cm twin high-angle mounts", "navy": "japan", "gun": "ijn-12-7cm-40-type-89", "mounts": 2, "barrels": 2, "role": "dualPurpose", "emplacement": "open", "from": "1943-07-01", "fix": "recorded" },
  { "battery": "13 mm machine guns", "navy": "japan", "gun": "ijn-13mm-76-type-93", "mounts": 27, "barrels": 1, "role": "antiAircraft", "emplacement": "field", "from": "1943-07-01", "fix": "estimated" }
]
```

### 5.2 Airfields: `airfield.fields`

`airfield.land`, `seaplanes` and `landFrom` stay exactly as they are. `fields` is added inside `airfield`: the
base's fields for land aircraft, one entry a field (a base's name often covers several: Rabaul's Lakunai,
Vunakanau, Rapopo, Tobera and Keravat; Guadalcanal's Henderson, Fighter One and Fighter Two).

```ts
/** What a field's runways were made of. One per line, in name order. */
export const FIELD_SURFACES = [
  /** Crushed and rolled coral. */
  'coral',
  /** Graded earth, gravel or clay: soft after rain. */
  'earth',
  'grass',
  /** Concrete or asphalt. */
  'paved',
  /** Pierced steel planking (Marston mat) laid on a graded strip. */
  'steelMat',
] as const

// inside `airfield`, after `landFrom`:
/**
 * Its fields for land aircraft, one entry a field. Left out, the war gives it one generated field. Work done on a
 * field stays with the place: whoever takes the base has what was built and can finish what was begun.
 */
fields: z.array(z.strictObject({
  /** As the record names it. */
  name: z.string().min(1),
  /** Whose engineers began it. */
  navy,
  /** The day work on it began, where on record. */
  begun: date.optional(),
  /** The day it was first fit to fly from, where that was after 8 December 1941; left out, it was in use when the war opened. */
  from: date.optional(),
  /** The day it was given up while its side still held the base. */
  until: date.optional(),
  /** How many runways it had. */
  runways: z.number().int().positive(),
  /** Its longest runway, in metres, as first opened. */
  lengthM: z.number().positive().optional(),
  surface: z.enum(FIELD_SURFACES).optional(),
  /** The aircraft it was laid out to hold: its revetments, hardstands or dispersals where a source counts them. */
  aircraft: z.number().int().positive().optional(),
  /** "recorded" where a source gives the field and its date; "estimated" where worked out. */
  fix: z.enum(['estimated', 'recorded']),
})).min(1).optional(),
```

Rules for filling it in:

- **One entry is one physical field**, whoever finished it. A field one side began and the other finished (the
  strip at Lunga Point, begun by Japan in July 1942 and opened by the Americans as Henderson Field) is one entry:
  `navy` the side that began it, `begun` its day, `from` the day it first flew aircraft, under the name it is known
  by, with the story in the file's `notes`.
- **`from`** is the field's own day. Where the base has `landFrom`, the earliest `from` among its fields is that
  same day (a check); correct `landFrom` to the sourced day at the same time. A field in use on 8 December 1941
  has no `from`.
- **`aircraft`** only where a source counts places for aircraft (the Strategic Bombing Survey's count of
  revetments at Rabaul's fields, an engineer history's hardstands). The number of aircraft that happened to be
  based there is not a capacity and is not entered. Left out, the war generates it from `runways`.
- **`lengthM` and `surface`** as the field first opened, where a source says. Later lengthening is not entered.
- A seaplane base has no entry: `seaplanes` already says it.

### 5.3 Stores: `suppliesDepotTons`

Stores stay two figures, as built: oil (`oil.depotTons`, `oil.perDay`, already there) and supplies (ammunition,
aviation fuel in drums, stores and food as one figure, in tons; `suppliesPerDay`, already there). One field is
added, the match of `oil.depotTons`:

```ts
// in baseSchema, after `suppliesPerDay`:
/** What its dumps held when the war opened, in tons of supplies (ammunition, aviation fuel, stores and food), where on record. */
suppliesDepotTons: z.number().positive().optional(),
```

- Enter it only where a source gives a base's stocks on or near 8 December 1941 in a form that can be put in tons
  (Bataan's and Corregidor's rations and ammunition, Wake's, Singapore's). A figure in days of supply for so many
  men is converted at the war's own 4 kg a man a day (`TONS_PER_MAN` in `src/sim/logistics/supply.ts`), so the
  garrison lasts in the war as long as the source says it could, and the conversion is said in `notes`.
- Aviation fuel on record in gallons goes in the same figure at 2.75 kg a US gallon (3.3 kg an imperial gallon),
  the conversion said in `notes`. There is no separate aviation fuel field: the design draws aircraft's fuel from
  supplies, because forward fields were fed by drums carried as cargo, not by tankers.
- `oil` and `suppliesPerDay` keep their shape; replace a remembered figure with a sourced one where one is found.

### 5.4 Reefs: `reef`

```ts
// in baseSchema, after `canal`:
/**
 * A coral reef lies off its landing beaches that boats could not count on crossing: assault troops cross it in
 * tracked landing vehicles, or wade from its edge (Betio, 20 November 1943).
 */
reef: z.literal(true).optional(),
```

- `true` where the record of a landing there, or the sailing directions, has a fringing or barrier reef between
  deep water and the landing beaches that stopped or would stop landing craft short (Betio, Saipan, Guam, Peleliu,
  the Marshalls' lagoon islets, Okinawa's Hagushi beaches). Left out everywhere else, including a base whose
  harbour is entered through a reef passage but whose landing beaches are open.

### Checks for 5.1 to 5.4 (in `src/sim/data/check.ts`, as rules every entry must follow)

1. Every `guns[].gun` is a file of `guns/`.
2. Where an entry (of `guns` or `fields`) has both `from` and `until`, `from` is the earlier.
3. A gun entry's side (`sideOf(navy)`) holds the base, by `owners`, on its first day (`from`, or 8 December 1941
   if it has none).
4. A field's builder's side holds the base, by `owners`, on the day it `begun`, or on its `from` where `begun` is
   left out, or on 8 December 1941 where both are.
5. `fields` only where `airfield.land` is true. Where the base has `landFrom`, the earliest `from` of its fields
   equals it and every field has a `from`; where it has none, at least one field has no `from`.
6. No two entries of `fields` at one base share a name.

Sources go in the file's own `sources` and in `doc/data/sources.md` under a section of the job's own, as for every
kind of data. A figure is sourced only if the source was opened and the figure seen in it.

### 5.5 The ground: `ground` (on every base, as built)

```ts
ground: z.strictObject({
  kind: z.enum(['broken', 'islet', 'open']),
  prepared: z.array(z.strictObject({ navy, from: date.optional() })).min(1).optional(),
  fix: z.enum(['generated', 'recorded']),
}),
```

- `recorded` where a page opened for it describes the place: 82 bases, each with the page and what it says in the
  file's `sources`. The day works are counted `from` is mine wherever the page gives none, and the file says so.
- `generated` for the other 154, by one rule from the land mask (`generatedGround`, stamped by
  `node scripts/buildGround.ts`, and a test holds every file to it): less than 100 square kilometres of land within 12
  nautical miles of its marker, an islet; on a continent, open; any other island, broken. No works are generated.
- It describes the place and never the result: nothing in it says how long a fight took.

### 5.6 Craft: `amphibious`, and a tracked landing vehicle

```ts
// in craftSchema, after `carries`:
/** Tracked: it crosses a reef and climbs the beach (`doc/bases-design.md`, 4.8). */
amphibious: z.literal(true).optional(),
```

- A new file, `src/data/craft/lvt.json`: the Landing Vehicle Tracked, `kind: "landingCraft"`, `amphibious: true`,
  `carries: { "troops": 24, "cargoTons": 2.9 }` (an LVT-2's 24 men or 6,500 lb, sourced, 3.5). Its tons, speed in
  the water, endurance and crew are to be taken from an opened source by whoever enters it; none was noted here.
- Flotillas of it (`src/data/flotillas/`, shaped as the files there are): the amphibian tractor battalions, each
  from the day and at the base a source opened for it gives. The one sourced here is the 125 vehicles used at Betio
  on 20 November 1943. A battalion nobody has opened a source for is not entered.
- The Daihatsu's file (`craft/daihatsu.json`: 70 men, 12 tons) says of itself "Entered from memory, with no source
  open: UNSURE", and the page opened for this document gave no figure. Barges that carry men (4.12) make it matter:
  the data job should source it.

### 5.7 Nothing else

Ground units need nothing new. No base gets a figure for its fortifications (section 11).

### 5.8 Unloading (as built)

`unloading: { over, tonsPerDay, fix }` on every base's file: `over` is `beach`, `lighters` or `wharves`. Six are recorded and
230 generated from `port` (`doc/data/sources.md`, "Unloading").

## 6. Seams and files

### 6.1 Other jobs

**Base data** (branch `base-data`) owns `src/data/bases/`, new files in `src/data/guns/`, and the schema and checks
of 5.1 to 5.4, which it has taken as written. This design's builder starts after that branch is merged, and adds
`atoll` (5.5, on the user's yes) and `amphibious` (5.6) to `data/schema.ts` and `data/check.ts` himself.

**The theatre staff** (branch `theatre-staff`, `5513e0d8`) owns `src/sim/ai/`, `combat/bombard.ts`, and its changes
to `land/invasion.ts`, `command.ts`, `unit/taskForce.ts` and `logistics/supply.ts`. 4.0 has the rules. What this
design needs from it:

- `taskForce.bombarding`, `BOMBARD_RATE`, `SHELL_AS_BOMBS` and `damageField`, from its step 8. This design's step 3
  needs the first three: if that step is not built yet, this builder makes `combat/bombard.ts` with the two
  constants and `effectOf(gun, rounds)` exactly as staff 3.8 gives them, and the staff's builder finds them there.
- Its step 5 (attack or hold) before this design's step 9. Both change `dayOfLand`; the coordinator has said the
  staff's goes first.
- One line in `ai/theatre.ts:642`: builders are sent `BUILDERS_AHEAD_DAYS` before `nextFieldWork`, not on
  `landFrom`.
- Its moves of squadrons (staff 3.10) ask `fieldRoom`.
- `BREAK_OFF` 0.12 if call 1 is yes (4.0).

What this design offers the staff and does not design: `pressed` for its own tests of `base.ashore`; the
`shoreFire` message as a cue to shell a base's guns before a landing (`what: 'guns'`); `what: 'troops'` for a
covering force that should do more than lie off; and men in barges. Until the staff has rules for these, its ships
shell only airfields, help ashore only by lying off, and send no barges.

**Carrier battles** (branch `carrier-battles`) owns `src/sim/air/`. Every edit here to `air/attack.ts`,
`air/squadrons.ts`, `air/flights.ts`, `air/arrivals.ts` and `air/replacements.ts` is made after that branch is
merged. Its air staff does not choose the new targets (`guns`, `stores`, `troops`); they are the player's until it
does.

**Damage** (`damage-design`): `applyShellHit` is called as it stands. If that design changes what a hit needs,
`combat/shore.ts` follows it.

**Intelligence** (`intelligence-design`): what a side believes of an enemy base's guns, fields and garrison is
its and the staff's (`estimate`). This design shows a side its own bases only.

**Kamikaze**, **submarines**, **fleet level**: nothing shared. A base's fire (4.2) meets whatever raids it.

**Unit data** (`unit-data`): the flotillas of 5.6, if that job is still open when this is built; otherwise this
builder's.

### 6.2 Files changed

| File | What | Step |
| --- | --- | --- |
| `src/sim/land/guns.ts` (new) | `gunsOf`, `baseFlak`, `shellGuns`, mending, a battery's rounds | 1, 3 |
| `src/sim/land/fields.ts` (new) | `FieldState`, `fieldRoom`, `dayOfFields`, `nextFieldWork`, runways | 2 |
| `src/sim/combat/shore.ts` (new) | coast guns' fire and the ships' answer; `shoreWatch` | 3 |
| `src/sim/combat/bombard.ts` (the staff's) | `what`; aim by range; guns, stores, troops | 4 |
| `src/sim/land/invasion.ts` | `capture` (guns, fields, `lostAt`); `shellTroops`, `hourOfSupport`, `pressed`; reefs, wading, craft lost, the beach; landing at one's own anchorage; starving ashore; ground and falling | 1, 2, 5, 6, 7, 9 |
| `src/sim/logistics/supply.ts` | `newBase` (fields); building moved out; `STARVING`; `drawSortie`; the fuel oil draw gone; rounds made up | 2, 3, 7, 8 |
| `src/sim/logistics/convoy.ts` | `enterPort` at an anchorage; `pressed` at `:85` | 5, 7 |
| `src/sim/logistics/flotilla.ts` | men in barges | 7 |
| `src/sim/logistics/atSea.ts`, `refit.ts`, `rebuild.ts`, `rendezvous.ts` | `pressed` for `base.ashore` | 5 |
| `src/sim/air/attack.ts` | `gunFlak`; the base's fire in `runOnField` and `harbourTargets`; `BASE_FLAK` gone; raids on `guns`, `stores`, `troops`; crowding; craters by runways; repair by men | 1, 2, 5 |
| `src/sim/air/squadrons.ts`, `arrivals.ts`, `replacements.ts`, `flights.ts` | room; `pressed`; stores | 2, 5, 8 |
| `src/sim/combat/engagement.ts` | `ACTION_RATE` exported | 3 |
| `src/sim/state.ts` | `BaseState.batteries`, `lostAt`, `fields` (for `strip`, `building`), `fire`; `shoreWatch`; `TaskForce.entering`; `FlotillaState.sea.troops`; `STATE_FORMAT` | 1, 2, 3, 5, 7 |
| `src/sim/command.ts` | `OrderBombardment.what`; `OrderBaseAttack.what`; `MoveFlotilla.troops`; transfers refused at a full field | 2, 4, 5, 7 |
| `src/sim/view.ts` | a side's own bases: guns, fields, room, days of stores | 1, 2, 8 |
| `src/sim/detect/messages.ts` | `shoreFire`, in name order | 3 |
| `src/sim/step.ts` | `minuteOfShore`, `hourOfShoreWatch`, `hourOfSupport` | 3, 5 |
| `src/sim/data/schema.ts`, `check.ts` | `amphibious`; `atoll` and check 7 | 6, 9 |
| `src/sim/ai/theatre.ts` | the one line of 4.7 | 2 |
| `src/data/craft/lvt.json`, flotillas | 5.6 | 6 |
| `src/ui/panels/BasePanel.tsx`, `BaseStocks.tsx`, `AirOperations.tsx`, `TaskForceLogistics.tsx`, the flotilla's move | 4.12 | with each step |
| `doc/simulation/land.md`, `logistics.md`, `air.md`, `doc/interface.md`, `doc/help.md`, `doc/data/sources.md`, `doc/build-order.md`, `doc/verification.md` | brought up to date as each step lands | each |

Likely to collide with other branches: `data/schema.ts`, `data/check.ts`, `state.ts`, `command.ts`, `step.ts`,
`land/invasion.ts`, `logistics/supply.ts`, `logistics/convoy.ts`, `air/attack.ts`, `detect/messages.ts`. Every list
in them is one member a line in name order.

## 7. Build steps

Each step ends with `npm run typecheck`, `npm run lint` and `npm test` passing and the game playable, carries its
own part of the interface (4.12) so the player sees what the war now models, and brings its docs up to date. A step
that changes the state's shape raises `STATE_FORMAT`.

Built 22 December 2026 on the branch `bases-build`, steps 4 and 5 together. The last column is whether the step changed the
state's shape; one raise of `STATE_FORMAT`, to 37, covers them all. Step 10's measures are in `verification.md`, "Bases":
one seed of the first war and of the third, and 150 days of the second.

| Step | What | Sections | Needs | State |
| --- | --- | --- | --- | --- |
| 1 | A base's guns in the war, and its anti-aircraft fire from them. `guns.ts`; `capture` sets `lostAt`; the Garrison tab's table | 4.1, 4.2 (without the raid on guns) | base-data and carrier-battles merged | yes |
| 2 | Fields: `FieldState` for `strip` and `building`, room, craters by runways, repair by men, building by date, the work kept through capture; the Air operations tab's lines | 4.5, 4.7 | step 1's merges | yes |
| 3 | Coast guns against ships, and the ships' answer | 4.3 | step 1 | yes |
| 4 | Shelling the shore: `what`, aim by range, guns and stores | 4.4 | step 3; the staff's step 8 | yes |
| 5 | Help ashore and the pressed base: `shellTroops`, `hourOfSupport`, raids on `guns`, `stores` and `troops`, `pressed` | 4.10, 4.2 (the raid), 4.4 (`troops`) | steps 1 and 4 (without 4, all but the bombardment's `troops`) | yes |
| 6 | Reefs, wading, craft lost, the one beach; `amphibious`, the LVT and its flotillas | 4.8, 5.6 | base-data merged | no |
| 7 | Landing at one's own anchorage (call 3); starving; men in barges | 4.9, 4.12 | step 6 | yes |
| 8 | A field's stores (call 2) | 4.6 | step 2 | no |
| 9 | Ground, and the base that falls (call 1, on the user's yes) | 4.11, 5.5 | the staff's step 5 | no |
| 10 | The measures of section 9 on four wars; docs; what still departs from history written down | 9 | all | no |

Steps 1, 2 and 6 stand alone. Step 8 is kept only if section 9's measure for it holds; if it does not, the cause
is found and reported, and the step waits.

## 8. Tests

Each mechanism's tests are at the end of its section and go in a test file beside its code
(`guns.test.ts`, `fields.test.ts`, `shore.test.ts`, and the existing `invasion`, `supply`, `flotilla`, `attack` and
`command` tests). Besides those:

- **Data**: the checks of section 5 are rules every entry must follow; none lists entries.
- **The same seed, the same war**: a test in `shore.test.ts` and one in `invasion.test.ts` run a scripted hour twice
  and compare the states.
- **Saves**: a state with batteries, fields and men in barges goes through the save and comes back equal.
- **The view**: a side's view of an enemy base has no guns, no fields' work and no stocks.
- **Unchanged where nothing was asked to change**: a base with no `guns`, one generated field, no `reef`, a
  harbour, and nobody ashore behaves as today in every present test, except that its anti-aircraft fire is by its
  garrison (step 1) and its aircraft draw by the sortie (step 8).
- A present test whose expected figure changes because its rule changed here (the base's fire, the flat quarter for
  ships offshore, `STARVING`) is rewritten to the new rule with the section that changed it named in the test.
  None is deleted, skipped or widened.
- **The browser test**: the base panel shows a guns table and a field's line; the bombardment's four buttons do
  not move when one is dimmed.

## 9. What to measure, and the ranges to expect

Nothing was run for this document. All of this is to measure when there is power.

The commands, each one process:

```
node scripts/headless.ts 600 1941-12-08 --seed=1 --log --causes
node scripts/headless.ts 600 1941-12-08 --seed=2 --log --causes
node scripts/headless.ts 300 1942-06-08 --seed=1 --log --causes
node scripts/staffWatch.ts 150 1942-06-08 1        (the staff's observer, its step 0, once it exists)
```

Before step 1, run the first and third once and keep their output as the base line. `scripts/headless.ts` gains
`--bases`, which prints at the end the figures below that it does not print now.

| After step | Measure | Expect | If not |
| --- | --- | --- | --- |
| 1 | aircraft shot down by bases' guns, a hundred aircraft over the target | 1 to 4 on level raids on the largest bases; under 2 at small ones; today about 3 everywhere | the guns' files, then the points rule |
| 2 | fields opened within three days of their `from`, where the side held the base from the first day of work | nearly all | the staff sent no builders: say so, change no figure |
| 2 | hours a two-strip field is out after two battleships' night | 6 to 12 | the runway count in the file |
| 3 | ships hit by coast guns in a war; ships sunk by them | tens; under ten | where the forces lay: a force inside 5,000 yards by day was put there by something |
| 4, 5 | share of a strong side's edge that came from ships and aircraft | 0 to 25 per cent, most days a few | `SUPPORT_FULL` |
| 5 | days a contested base's field could not fly because it was pressed | none while the garrison is the stronger | `pressed` |
| 6 | men lost on the first day at a `reef` base: with tracked vehicles for every wave; with none | 5 to 15 per cent; 25 to 45 | `WADING`, with Betio's figures beside it |
| 7 | a garrison cut off for a year | a quarter to a half left | `STARVING` |
| 7 | hours a convoy lay off an anchorage, and ships lost while it did | hours in proportion to its cargo; some | nothing: this is the point of it |
| 8 | days a squadron at a base the side was supplying could not fly for want of stores | under one in ten | the staff's convoys. If it is over one in four, step 8 waits and the cause is reported |
| 9 | days from the first man ashore to the base falling, off an atoll; days the survivors held out | 1 to 30; days to months | `FALLS`, `OPEN_GROUND`, with the table of 3.6 beside them |
| 9 | the days Japan takes Guam, Rabaul, Manila, Singapore and Java, beside history's | within a month of each | which garrison held, and why |
| every | the staff's measure, "longest spell with both sides ashore" (staff 8.1) | not shorter than before the step | the step |

One thing to try and not to keep without the user: `DUG_IN` at 3 for a garrison that has held its base 90 days
(3.6 has the record). It is not in the design.

## 10. What not to do

- No figure for a side, a date, a base or a battle, and none tuned to make a headless war's total come out. Where a
  measure of section 9 is off, find the cause; if the cause is the staff's or the data's, report it.
- Do not generate coast guns, and do not copy the placeholder guns of 5.1 into a file.
- Do not change `hitChance`, `landSalvo` or `applyShellHit` to suit shore fire, and do not drop the war to
  one-second ticks for it.
- Do not let the interface read a base's guns or fields from the state: through `view.ts`, own bases only.
- Do not build step 9 without the user's yes, and do not build half of it: the slower rate without the falling
  base would stall the war's opening.
- Do not let a field open before its `from` day for any number of builders.
- Do not keep two starving rules or two bombardment formulas: 4.0 says which.
- Do not delete, skip or widen a test.
- Do not touch the Field Manual's pages; they are another job's.
- Do not run the wars of section 9 on a machine short of power.

## 11. What stays unbuilt

- **The duel with a fort on the tactical plot.** Shore fire is resolved by the minute off the plot; a player at a
  ship's conn sees its results and not its splashes.
- **Ships in a harbour shelled** (staff 10 also leaves it).
- **Fortification.** `DUG_IN` stays 1.5 for everyone who holds, from the first day, where the record shows a
  prepared defence worth two to eight (3.6). Raising it would stall every landing of the war's opening, whose
  garrisons were not dug in like Iwo Jima's; doing it properly needs a measure of the work done at each base, which
  no data has.
- **Surrender and prisoners.** Built 23 December 2026 (`overland-design.md`). As this was written, a garrison that lost its base held out (4.11)
  and never gave up.
- **Tides** at a reef, surf, the beach's slope, and weather at the beach.
- **The guns of the men ashore.** `pressed` is all or nothing: there is no "Pistol Pete" shelling a field from the
  hills.
- **A field's length, surface and rain.** `lengthM` and `surface` are recorded and not used: any aircraft flies
  from any open field, wet or dry.
- **Which field an aircraft is on.** Damage and room are the base's, not the field's.
- **The staff's use of what is new**: shelling guns and men before a landing, raids on guns, stores and men, and
  barges (6.1).
- **Fields history never built**, and ports mended, or worked up to unload faster than their data says.
- **Engineers as a kind of troops.** Any 500 men build and mend.
- **Guns that arrive late because the base was taken late** (4.1), and guns captured where the record has none for
  the captor.
- **Radar and searchlights for coast guns; mines, nets and booms off a base.**
- **Runs by submarine and seaplane tender** (staff 10).

## 12. Other calls the user may overrule

All Claude's.

1. Anti-aircraft guns are generated from the garrison where the record has none for the holder (four heavy and
   twelve light barrels a thousand men). Coast guns are never generated.
2. A side that takes a base late has at once every gun the record gives it there before that day.
3. The proximity fuze's factor applies to American guns ashore from the same day as afloat (`flakOf`'s rule, kept
   as it is). From memory, not opened, the fuze was not released for use over land until late in 1944.
4. A coast battery's magazine is what a ship's gun of that calibre carries, made up daily from the base's
   supplies.
5. Ships fired on from the shore answer without an order. Ships lying off help the men ashore without an order, by
   day only, and it costs them a twentieth of their rounds a day.
6. Building takes one figure, 30 days, where a field's dates do not give its own; Japan's 60 is gone.
7. A field never opens before history's day, whatever is sent; its work survives capture.
8. Sixty aircraft a runway where no source counts a field's places; a full base refuses a squadron.
9. A reef always stops boats while the base is defended, at every tide.
10. The beach clears 150 tons an hour for the base, however many forces lie off it.
11. A base is pressed when the men ashore are as strong as its garrison, and not before.
12. Starving costs 0.3 per cent a day, down from 1.5.
13. Aircraft no longer draw fuel oil.
14. Barges carry men at the player's order; no staff rule sends them yet.
15. Nothing of an enemy base's guns or fields is shown beyond what messages and the staff's estimate say.
16. Raids gain three targets (guns, stores, troops) that the air staff does not yet choose.
17. A harbour with no rate on record unloads 2,500 tons a day by lighter, a fleet base 10,000 at wharves and an anchorage
    1,200 over its beach; men and oil go by the kind alone (4.9).
18. A base has room for sixty days of what its men and aircraft use, and half as much again (4.6).
19. A field's stores are one figure: food, bombs and petrol run out together.
20. A landing away from an islet and from prepared works is out of the coast guns' arc, and the staff knows every gun the
    record gives an enemy base (4.3). That holds for a neighbour's guns too, and for the ships as they leave.
21. A beaten garrison that only holds out inland, however strong, leaves the base working and its captors free to go on,
    all but half as many again as it is believed to be worth (4.10).
22. A base being fought for is sent supply convoys, unless its beaches are under fire or the enemy holds the day there.

## 13. Sources

Wikipedia's articles in English, read on 22 December 2026 as plain-text extracts through the site's own interface;
no figure was taken from a search result or from memory without saying so ("Metro Manila", "Lingayen", "Penang Island",
"Subic Bay" and "Battle of Tarakan (1945)", for the ground, on 23 December). The titles:

"Battle for Henderson Field"; "Battle of Attu"; "Battle of Corregidor"; "Battle of Iwo Jima"; "Battle of Okinawa";
"Battle of Saipan"; "Battle of Tarawa"; "Battle of Tinian"; "Battle of Wake Island"; "Guadalcanal campaign";
"Henderson Field (Guadalcanal)"; "Landing Vehicle Tracked"; "Marine defense battalions"; "Marston Mat"; "Mili
Atoll"; "Neutralisation of Rabaul"; "Operation Ke"; "Tokyo Express"; "Wotje Atoll".

Opened and giving nothing used: "Daihatsu-class landing craft" (no capacity in its text), "Seabee", "Rabaul",
"Battle of Kwajalein", "Battle of Edson's Ridge", "Battle of the Tenaru", "Naval Battle of Guadalcanal".

The staff's design (`doc/theatre-staff-design.md`, its section 11) for what is cited from it: the aircraft at
Henderson Field on 12 November and 26 December 1942, and the constants of its 3.4, 3.7 and 3.8.

One figure in an article is wrong as printed and is not used: "Guadalcanal campaign" gives the area the shells of
13 October fell in as "2,200 m2 (24,000 sq ft)".
