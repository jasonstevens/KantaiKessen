# Mines, and loss by accident: design and build brief

22 December 2026. The user has put mines on the roadmap and asked for this design. **Nothing in it is approved for
building.** It is written so that someone with only the repository and this file can build it, in stages that stand
alone. File and line references are to the code at `63fa7681`.

It takes over from call 4 of `submarine-design.md`, which recommended leaving mines and accidents out for the time
being, and it fills the gap that `bases-design.md` leaves at "mines, nets and booms off a base" (mines only; nets and
booms stay unbuilt).

**How figures are marked.** *Sourced*: the page was opened on 22 December 2026 and the figure seen there; the letter
in square brackets is in section 13. *Worked*: arithmetic on sourced figures, shown. *Fitted*: chosen so that a rule
gives a sourced result, which is named. *Judgement*: Claude's, with no source. *From memory*: not opened, and to be
opened by whoever builds before it goes into data.

**Words used.** A *field* is a stretch of sea with mines in it. A *lot* is the mines of one kind put into a field at
one time. The *channel* is the lane a side keeps swept, or was left clear when the field was laid. An *influence*
mine is fired by a ship's magnetism, noise or pressure without being touched; a *contact* mine has to be hit.
*Starvation* is Operation Starvation, the B-29s' mining of Japan from 27 March 1945.

## 1. The calls that need the user

1. **How much of this is wanted?** Five stages (section 7), each of use without those after it:

   | Stage | What you get | Size beside the others |
   | --- | --- | --- |
   | 1. Defensive fields | Minefields on the chart off both sides' ports and straits, yours with their channels, the enemy's only as you find them; ships and submarines lost on them | middling |
   | 2. Starvation | Aircraft lay mines; ports and straits close, are swept and open again; the end of Japan's shipping as it happened | the largest |
   | 3. Outer waters | Submarines lay mines from 1942, the Australian Catalinas from 1943; losses you cannot at first explain | small, once 2 is in |
   | 4. Your own minelayers | The minelayers already in the game lay fields where you say; sweeping ahead of a landing | middling |
   | 5. Beaching | A sinking ship near the shore can be run aground and saved | small |

   - **Recommended: 1 and 2 first, in that order**, then judge whether 3 and 4 earn their place. Stage 1 alone is
     mostly risk avoided: it changes where ships dare go more than it sinks them. Stage 2 is where mines mattered.
2. **Starvation needs the home islands' trade.** Today Japan's merchant ships lie in port as a count and little sails
   round Japan. Mines sink what sails, and close ports that something wanted to use. The trade is call 1 of
   `submarine-design.md` (its section 4.17).
   - **Recommended: say yes to that first, and build stage 2 after it.** Without it stage 2 still shuts Kure to your
     battleships and the strait to a convoy, but it cannot sink 240 merchant ships in a year, because nothing like that
     number would pass.
3. **Do history's defensive fields appear on their dates whatever you do?**
   - **Recommended: yes, while the side still holds the place the field guards.** Base guns already work so. Fields
     laid to attack the enemy never appear by date: somebody has to lay them.
4. **Can your own field sink your own ship?** It did: 21 Japanese merchant ships went on Japan's own mines [J], and the
   Americans lost the destroyer Tucker and the liner President Coolidge on theirs, Coolidge because her sailing orders
   left the field out [Co].
   - **Recommended: only if she is inside it, off the channel, and you were shown it.** Every route keeps to the
     channel by itself. No dice for a captain who was not told. A ship driven into your own field by a battle runs the
     true risk, and the panel says so.
5. **Does a ship lost on an unknown field say "mine"?**
   - **Recommended: no. "Mine or torpedo, cause not known."** Japan's captains took mines for submarines' torpedoes
     [I5]. A second loss near the first, or a sweep, settles it. It is the best thing in this design for play: the
     enemy's quiet work looks like something else until you put it together.
6. **Accidents.** Section 4.12 goes through each kind.
   - **Recommended: no random accidents at all.** Weather and a torpedo that circles back are the two worth having;
     the first is in the game and the second is in the submarine design. Beaching is worth adding, because it is a
     choice and not a dice roll. Groundings, collisions and ships blowing up in harbour for no reason would only feel
     unfair, and the war is short of nothing for want of them.
7. **Who lays and sweeps?**
   - **Recommended: your staff, unless you take it over**, as convoys and submarines are now: a fourth switch, "Mining
     and sweeping". You may always order a field yourself.

## 2. What the present code has, and its gaps

Read from the code; the routes were measured.

1. **There are no mines.** No field, command, message or draw. The only mention in play is a ship's recorded fate.
2. **Minelayers sail and lay nothing.** Ten classes are of type `minelayer`: `abdiel`, `doggerbank`, `hatsutaka`,
   `itsukushima`, `okinoshima`, `robert-h-smith`, `shirataka`, `terror`, `tsugaru`, `yaeyama`. Loads stand in some of
   their `notes`, as words (Abdiel 156, Doggerbank 280, Robert H. Smith 80). So do those of the minelaying submarines
   (`kiraisen` 42, `argonaut` 60, `o-19` 40). No class has a field for it, so no rule can read it.
3. **The Allies' working minelayers of 1942 and 1943 are missing.** The converted destroyers Gamble, Breese,
   Montgomery and Preble are not in `src/data/ships/`; nor are Tokiwa, Gouden Leeuw, Prins van Oranje or Bungaree.
4. **Minesweepers are there and have nothing to sweep.** Craft of kind `minesweeper` (`auk`, `yms`,
   `ijn-minesweeper-no-13`, `knm-jan-van-amstel`) lie in flotillas at Kwajalein, Mako, Palau, Rabaul, Samah, Sasebo,
   Singapore, Surabaya, Takao, Pearl Harbor and San Francisco. None lies at Moji, Kobe or Kure, where Japan's sweeping
   was done. The submarine design (its 4.9) puts the same craft to hunting boats off a port.
5. **The B-29s are there and cannot mine.** `airUnits/313th-bombardment-wing.json` has 112 at Tinian from 24 December
   1944. `aircraft/b-29.json` has a radius of 1,720 miles, and the mining flight to Shimonoseki was 2,878 miles there
   and back [M], so it reaches. `AIR_MISSIONS` (`air/types.ts`) has no minelaying. No Australian Catalina squadron is
   in the data.
6. **Routes already use the straits.** `findRoute` between the data's own ports, measured here on the built land mask:

   | From, to | Miles | Through |
   | --- | --- | --- |
   | Pusan to Kobe; Dairen to Osaka; Sasebo to Kure; Maizuru to Kobe | 344; 825; 218; 515 | Shimonoseki Strait |
   | Takao to Moji | 925 | Shimonoseki Strait, western approach |
   | Singapore to Kure; Kure to Truk | 2,593; 1,967 | Bungo Strait |
   | Takao to Kobe | 1,139 | the Kii Channel |

   So a field in Shimonoseki Strait will catch what it caught in history, and a ship turned away from it has the Bungo
   Strait to go round by, with no change to the land mask.
7. **`findRoute` knows only land** (`world/pathfinding.ts:842`). It has no way to be told of water to keep out of. It
   returns a straight leg at once where the way is clear of land (`:844`), and straightens what it finds, so a known
   field would be cut across. It is called from fourteen places.
8. **The precedent for a shut port is `BaseState.canalShut`**, with `hits`, `since` and `until`.
9. **A torpedo hit is always on a side** (`combat/damage.ts:574`). On a ship with a protection system it opens the wing
   and is kept from her vitals. A mine goes off under her, and must not be.

## 3. The record

### 3.1 What mines did to Japan

Ships of 500 gross tons and more sunk by mines, counted for this design from the lists of the joint assessment [J].
Its own total for American mines is 247 merchant ships of 591,660 tons and 19 naval vessels.

| | 1942 | 1943 | 1944 | 1945 |
| --- | --- | --- | --- | --- |
| Merchant ships sunk by mines, all layers | 8 | 9 | 24 | 240 |
| Gross tons | 37,806 | 25,743 | 62,005 | 565,810 |
| Naval vessels sunk by mines (and one in 1941) | 2 | 5 | 5 | 16 |

- By month in 1945: 8, 5, 6, 17, 65, 47, 76, 16 (to the surrender).
- By place in 1945, by position: Shimonoseki and its approaches 112; Osaka Bay to the Kii Channel 27; the Sea of Japan
  coast 21; the Inland Sea 20; Korea 13; west and north Kyushu 10; Tokyo to Nagoya 4; elsewhere 33.
- By layer, American mines: Army aircraft 257 vessels, submarines 5, Navy aircraft from land 2, surface craft 2 [J].
- Another count, with small craft and damage, has Starvation sinking 294 ships outright, 137 past repair and 239
  repairable [NW]; the Survey credits mines with 9.3% of 8.9 million tons [U]. **The game's ships are of 500 tons and
  more, so [J] is the measure used here.**

### 3.2 Defensive fields

| Field | Layer | Record |
| --- | --- | --- |
| Tioman to the Anambas, 6 December 1941 | Japan, Tatsumiya Maru | 456 mines [Ba]. Sank the Dutch submarines O 16 (15 December) and K XVII, and probably HMS Banka [Ba][O1][K1] |
| San Bernardino Strait, night of 10 to 11 December 1941 | Japan, Itsukushima | 300 Type 93 [Its] |
| Surigao Strait, December 1941 | Japan, Yaeyama | 133 mines [Ya] |
| Off Manila Bay, December 1941; off Darwin, January 1942 | Japan, I-121 to I-124 | I-124 laid 39 off Manila Bay and 27 near Darwin [124]. No ship sunk off Darwin [Ax] |
| Manila Bay, in place since July 1941 | US Army, fired from shore | Sank the Philippine liner Corregidor, 17 December 1941; the cause is disputed [SSC] |
| Hong Kong, begun 3 September 1939 | Britain | Planned 288 contact mines north of Lantau and 371 west of Lamma, and controlled fields in two more channels [HK] |
| Tarakan | the Dutch | Extensive; lanes left open for a minelayer to shut; coast guns covering them [Ta] |
| Ambon, sinking Minesweeper No. 9, 2 February 1942; off Miri, sinking the destroyer Shinonome, 18 December 1941 | the Dutch | [J][Oo] |
| Off north Java, 27 February 1942 | the Dutch, Gouden Leeuw | Laid that day; sank HMS Jupiter that night [Ju] |
| Fiji, Tutuila, Espiritu Santo, 1942 | US | By Gamble and her sisters [Ga]. The last sank Tucker and President Coolidge [Tu][Co] |
| Port Moresby from August 1941; Australia and New Zealand | Bungaree | Over 10,000 mines in all [Bu] |
| Tokyo Bay and the Inland Sea's entrances | Japan | Contact mines with safety channels, detector loops, hydrophones and mines fired from shore [AN]; 144 acoustic controlled mines across Tokyo Bay late in 1944 [NJ] |
| Okinawa, June 1944; Yakushima, February 1945 | Japan, Tokiwa | "thousands of mines" [To] |
| Balabac Strait | Japan | "Well known to be mined" [Ro]. Sank Flier, 13 August 1944 [Fl], and probably Robalo |

- **In all**: Japan had 55,347 mines round its coasts by the end [Ca]. The United States laid 18,884 naval contact
  mines and 7,320 of the Army's in defence. In home waters, "no enemy ship was sunk by the approximately 20,000 mines
  used in defensive minefields" [NW].
- **Whom Japan's fields killed: submarines.** Eight American boats are presumed mined [L], among them Pompano (off
  north Honshu, on a field "not known to U.S. Navy intelligence until after she sailed" [Po]), Albacore (off south
  Hokkaido, seen by a patrol boat [Al]), Scorpion and Escolar (the Yellow Sea). And invaders' small ships: the
  sweeper Salute off Brunei, 8 June 1945 [Sa]; the destroyer Halligan off Okinawa, 26 March 1945 [Ha]; the sweeper
  Skylark two days later [Sk].
- **What each side knew.** Some fields were known by their reputation (Balabac), some not until a boat was gone
  (Pompano). In April 1945 Crevalle was sent to feel for the edge of the field at Tsushima [Cr].
- **What was not found:** the numbers, places and dates of most of the 55,347, above all Tsushima, La Perouse, Tsugaru
  and the East China Sea. Section 5 says what to do about it.

### 3.3 Fields laid against the enemy by ships

Blackett Strait, 6 May 1943: Gamble, Preble and Breese laid over 250 mines in 17 minutes at 15 knots, each ship one
every 12 seconds [Ga]. Next night four Japanese destroyers ran into it: Kuroshio sank, and Oyashio and Kagero were
crippled and finished by aircraft [J][Ga]. The same ships mined off New Georgia, Bougainville and the Shortlands
[Ga][Br]. No minelayer was lost laying in the outer waters [M]; Montgomery and Preble collided doing it [Mo].

### 3.4 Fields laid by submarines

- American: 576 Mark 12 and 82 Mark 10 mines in 36 fields, October 1942 to May 1945 [NW]. That is about one field a
  month. A boat carried up to 32 Mark 12, two in the room of one torpedo, and kept at least eight torpedoes; later 23,
  then 11 [NSL]. The Mark 12 lies on the bottom, in 7 to 20 fathoms, and its battery lasts about 90 days [NSL].
- What they sank is disputed: five ships [J], nine at best of those claimed and three more [NSL], or 27 [NW].
- Japanese: four old boats off Manila, Darwin and the Torres Strait, with no ship sunk [124][Ax].

### 3.5 Fields laid by aircraft before Starvation

- In the outer waters 3,231 sorties by all the Allies' aircraft, 40 lost [M]. The Australians laid 2,498 mines, the
  RAF 3,235, the American Army 1,847 and the Navy's aircraft 662 [NW].
- Three squadrons of Australian Catalinas, 20, 42 and 43, meant to fly 100 sorties a month and flew 98 in their first
  three weeks [76]. No. 42 flew 396 in all [42].
- Mines did best where the water was shallow and the port could not be done without. Between Balikpapan and Surabaya
  about 40% of ships over 1,000 tons were sunk or damaged by them; 30 vessels swept there [I59].
- Palau, March 1944: carrier aircraft mined the entrances and 32 ships were caught inside [NW]. The port was shut four
  or five days, and 15 or 16 mines were swept [I5]. Takao, February 1944: shut a week [I62].

### 3.6 Operation Starvation

One wing, the 313th at Tinian; by night, singly, dropping by radar from 5,000 to 8,000 feet, about 12,000 pounds of
mines each [AAF].

- **Weight.** 1,528 sorties, 12,053 mines, 16 aircraft lost, nine of them to the enemy [AAF]. The mines were 4,921
  magnetic, 4,255 acoustic and 2,959 pressure [NW]. So 7.9 mines a sortie and one aircraft lost in 95 (worked).
  46 missions [S] in 141 days is one every third night, of 33 aircraft (worked).
- **Phases** [NW][AAF]: from 27 March, Shimonoseki and the approaches to Kure and Sasebo; 3 and 5 May, the ports from
  Tokyo to the Inland Sea; from 13 May, the Sea of Japan coast; from 7 June, everything again with Kobe and Osaka;
  from 9 July, Korea as well, by way of Iwo Jima.
- **Aim.** Of 50 runs scored, 52% fell within half a mile, 28% more within one, 12% within two, 6% within three, 2%
  wider [M].
- **Tricks.** Mines came alive 1 to 30 days after they fell, and let one to nine ships pass before they fired [M].
- **Shut.** The strait 4 days in May, 5 in June, 16 from 1 July [AAF]; in Tamura's memory about 15 days a month [I5].
  Small western ports 3 to 5 days at a time [AAF]. For the rest of the war: Nagoya 27 April, Shimizu 14 May, Yokohama
  23 May, Tokyo 27 May, Shiogama 29 June [AAF].
- **Risk.** In May about a third of the ships that tried the strait were put out of action [AAF]. About half of the
  ships that struck a mine sank, the water being shallow; about 70% would have in deep water [I65].
- **Sweeping.** 349 vessels and 20,000 men; 20 sweepers damaged and three or four sunk; a channel 200 metres wide,
  500 at best, where 600 to 800 had been planned [I5]. At Osaka, 500 to 600 mines were thought to have fallen and 163
  were dealt with, 56 of them going off by themselves [I59].
- **Answers to each fuze** took a month for the first magnetic, two for the next, two weeks for acoustic; for
  low-frequency acoustic and pressure none worked [I65][I26].
- **What Japan knew.** It plotted falls from radar, lookouts and searchlights, and reckoned 3,690 mines [I5]: 31% of
  them (worked).
- **What Japan did.** It stopped shipping for a day, then sent ships through unswept water because it had to [I5].

### 3.7 Accidents

- **Japanese merchant ships**: 97 of 268,948 tons lost to the sea, wreck and collision, against 1,113 to American
  submarines [J]. The Survey says 4% [U]. By year from 1942: 16, 24, 38, 16.
- **American submarines**: six lost by accident or grounding of 52, and three more to their own torpedoes [L]. Darter
  ran on Bombay Shoal at night chasing the enemy [Da].
- **Explosions in harbour**: the battleship Mutsu, 8 June 1943, 1,121 dead, cause never settled [Mu]; the ammunition
  ship Mount Hood at Manus, 10 November 1944, cause never settled [MH]; six landing ships in West Loch, 21 May 1944,
  after a mortar round went off [WL].
- **Weather**: Hull, Monaghan and Spence, December 1944 [Cb]. Already in the game (`combat/heavyWeather.ts`).

## 4. The mechanisms

New code is in `src/sim/mines/`. Its random stream is `mines` (`core/random.ts`), so nothing here moves the draws of
any other subsystem.

### 4.0 Which rule wins where designs meet

| Subject | Whose rule |
| --- | --- |
| What a mine does to a hull | `damage-design.md` 4.5 and 4.6: "a mine is a torpedo hit under the bottom". Nothing here adds to it. |
| Who gets the credit | `submarine-design.md` 4.1: `Agent` has `mine` already. If this is built first, it brings that union. |
| Torpedoes that circle back | `submarine-design.md` 4.7 |
| Boats that do not come home | `submarine-design.md` 4.15 ("Overdue"). A boat mined alone is overdue; her side is told no cause. |
| Hunting boats off a port, with the same craft that sweep | Here: a flotilla with a channel to sweep sweeps, and hunts only when there is none (4.7). |
| Which way a convoy goes | `theatre-staff-design.md` 3.11 chooses the chain of bases; known fields are then avoided inside `findRoute` (4.5). A shut port is a refused way for its `safestWay`. |
| What is claimed sunk | `theatre-staff-design.md`, claims. A mine claims nothing: nobody was there. |
| What codes tell | `intelligence-design.md`. This design offers it one more kind of item (4.4) and does not need it. |
| Base stocks, the home islands' use | `bases-design.md` and `submarine-design.md` 4.17 |

### 4.1 The mine, the field and the lot

A **mine** is data (`src/data/mines/<id>.json`, section 5). A **field** is state:

```ts
/** src/sim/mines/types.ts */
export type FieldGrade = 'charted' | 'found' | 'suspected'

/** Mines of one kind put into a field at one time. */
export interface MineLot {
  /** By id in `data.mines`. */
  mine: string
  /** Live mines left. A fraction: half-lives and sweeping work on it smoothly. */
  count: number
  laid: SimTime
  /** None fires before this. */
  armed: SimTime
  /** The mean number of ships a mine lets by before it fires; 1 for one with no counter. */
  passes: number
  /** The share of its density left inside the channel: 0 for a channel left clear, 1 where nothing is swept. */
  channel: number
}

export interface Minefield {
  id: number
  side: Side
  /** The field is all water within `halfWidthNmi` of the line from `a` to `b`; the same point twice is a circle. */
  a: Position
  b: Position
  halfWidthNmi: number
  /** Set to catch boats that are down and pass under ships, or to catch both. */
  set: 'boats' | 'ships'
  lots: MineLot[]
  /** The base whose port it shuts, if any, and the strait. */
  base?: string
  strait?: string
  /** From a data entry, so that it is made once. */
  record?: string
}

export interface FieldKnowledge {
  fieldId: number
  grade: FieldGrade
  since: SimTime
  /** What the side takes to be its middle and reach: right when `found`, wide of it when `suspected`. */
  at: Position
  reachNmi: number
  /** Mines it reckons were laid, where anything told it. */
  reckoned?: number
}
```

`SimState` gains `minefields: Minefield[]`, `nextMinefieldId`, `fieldsKnown: Record<Side, FieldKnowledge[]>`,
`minesMet: Record<Side, Record<string, SimTime>>` (when each enemy kind was first met), and `mining: MiningOrder[]`
(4.8). All plain data. `STATE_FORMAT` goes up by one in each stage that changes the shape.

A field, not single mines, because no rule or player needs one mine's place, and 55,347 of them would be carried in
every save.

- A lot of the same kind laid in a field with the same `passes` within a day is added to the last one.
- Daily, each lot is multiplied by its half-life: moored mines `MOORED_HALF_LIFE_DAYS = 730`, judgement (they break
  adrift); bottom mines keep their whole count until `lifeDays` where the data has one (the Mark 12's 90 [NSL]) and
  are then gone. B-29s' mines had no device to sink or spoil them [M] and stay to the end.
- A lot under half a mine is dropped, and a field with no lots with it.

### 4.2 Striking

When a ship sails `d` miles inside a field, for each armed lot:

```
area    = 2 × halfWidth × length(a, b) + π × halfWidth²            square miles
density = count / area
sweep   = danger width of this mine to this ship, in miles         table below
met     = density × d × sweep × (in the channel ? lot.channel : 1) / passes
P       = 1 − exp(−(met summed over the lots))
```

One draw a ship each time she crosses, on `P` added up over the crossing: her running sum of `met` is kept on the
ship (`ship.mineRisk`) with a threshold drawn as she enters (`−ln(1 − u)`), and she strikes when the sum passes it.
So the result does not depend on the length of a tick, and there is one draw a crossing. The lot struck is drawn by its
share, and loses one mine. `mineRisk` is deleted as she leaves.

| Fuze | Danger width | From |
| --- | --- | --- |
| Contact | her beam and 2 m | the ship is what hits it; the 2 m are the mine and its horns, judgement |
| Antenna (Mark 6) | her beam and 2 m on the surface; a boat that is down 20 m | judgement: its wires reached for boats |
| Magnetic, acoustic, pressure | 80 m | twice the danger radius of under about 40 m that Tadenuma gave [I54] |
| Controlled from shore | as contact, and only to enemies, while its side holds the base | the watchers do not fire on their own |

- **A field set for boats** passes harmlessly under anything on the surface, and a boat running on the surface too.
- **Wooden and small craft** (flotillas other than sweepers) are not rolled. Judgement, for scale.
- **Checks on the arithmetic**, none of them fitted:
  - *Blackett Strait.* 250 mines along the 4.25 miles that 17 minutes at 15 knots covers, destroyers of 11 m beam:
    32% each. History: three of four, so either luck or stopping among them to help the first.
  - *Tioman.* 456 mines over about 110 miles, ships of 10 m beam: 2.6% a crossing. Three vessels were lost there in
    nine days, which would be a great deal of traffic or bad luck. The 110 miles is a rough figure from memory of where
    the islands lie: the line's true ends were not found, and a shorter line is a deadlier one.
  - *Shimonoseki.* A reach of 6 miles, 1.5 either side, 200 live bottom mines, `passes` 5: 34% for a ship that tries
    it unswept, 4% with the channel nine tenths clear. History in May: about a third [AAF].

### 4.3 What it does

`applyMineHit(context, ship, { along, warheadKg })` in `combat/damage.ts`. It is `applyTorpedoHit` with the hole in the
centre hold whatever protection she has, no side named, the note "Mine under her, frame 40.", and `agent: 'mine'`.
Share the body: one function with `from: 'port' | 'starboard' | 'under'`, not two.

- **Once the damage design is built** its T1 to T8 and girder rule apply as they stand, with that hole.
- **Before then** the present code's centre-hold branch (the one for ships with no protection) is used for all.
- `along` is 0 to 0.5 for a contact mine, which a ship meets with her bow, and 0.2 to 0.9 for the others. Judgement.
- `warheadKg` is the mine's charge, times 1.5 where it is torpex: that rule is the damage design's.
- **A boat that is down** and strikes a moored mine is lost 19 times in 20 (judgement; Flier, on the surface, went in
  about a minute [Fl], and no boat was found that lived through one). A bottom mine is an ordinary hit: Bergall came
  home from one [NSL].
- **Check, not a factor:** half of ships struck in shallow water sank, 70% in deep [I65]. The game has no water depth
  and should come out near the second for merchant ships. Report the share; put no multiplier in to mend it.

### 4.4 What each side knows

- **Its own fields** are charted and always known, with their channels.
- **An enemy field is found** (`grade: 'found'`, its true line and reach) when: a flotilla or ship sweeps in it for a
  day; a second ship strikes within 10 miles and 60 days of the first; or the base it guards is taken, with its charts
  (judgement).
- **It is suspected** (`grade: 'suspected'`, a circle of 10 miles round the loss, for 60 days) when a ship strikes and
  her side has other ships in company or she is afloat to tell it. The message is "Mine or torpedo, cause not known".
  The same circle is made by a true torpedo hit from a submarine not sighted, so the message gives nothing away.
  - A submarine sailing alone tells nobody. Her loss makes nothing but an entry among the overdue.
- **`reckoned`** is the whole count where the charts were taken, and 31% of it however else the field was found: the one
  measure there is of how far short such a reckoning fell (below).
- **Fields laid from the air at a port are half seen.** The night's drop is reported to the side holding a port within
  15 miles, next morning, as `found`, with `reckoned` 31% of the mines dropped: Japan reckoned 3,690 of 12,053
  [I5][AAF]. If the port has nobody (no garrison), nothing is reported.
- **Fields known by reputation.** A data entry may have `known`: a date from which the enemy has it as `suspected`
  with its true middle and a reach half as wide again (Balabac, before July 1944 [Ro]).
- **Intelligence**, if its design is built: an `Item` of a new kind `minefield`, from captured charts, raises a field
  to `found`. Offered, not needed.
- The view gives each side its own fields and what it holds of the enemy's, and nothing else: no id, no count and no
  hint that a loss was on a field it does not know. A test walks the whole view for this (section 8).

### 4.5 Keeping clear

`findRoute(mask, from, to, avoid?: readonly Capsule[])`, where a capsule is `{ a, b, halfWidthNmi }`. `avoid` is the
side's charted, found and suspected fields, from one helper, `watersToAvoid(state, side)`.

- A step whose square's centre is in a capsule costs `FIELD_COST = 25` times its miles (judgement: a ship goes up to 25
  miles round for each mile of mines, and where there is no other way goes through). The cost is never below the
  distance, so the search's estimate stays sound. The sketch charges the same.
- The straight-leg shortcut and the straightening refuse a leg that enters a capsule from outside it, by a segment test
  beside `segmentIsClear`. A route that has to go through crosses by the channel.
- **The channel is not drawn as a lane the ship must hold to a yard.** A ship of a side to which the field is charted
  or found is in the channel whenever she is on a staff or player route, and not in it while in an engagement
  (`ShipBattle`) or adrift. That needs no geometry finer than the mask.
- With `avoid` empty the function must return exactly what it returns now.
- All fourteen callers pass it: `command.ts`, `convoy.ts`, `flotilla.ts`, `rendezvous.ts`, `canal.ts`, `disabled.ts`,
  `weatherAvoid.ts`, `taskForce.ts` (`rejoinRoute`) and `scenario.ts`.
- A force at sea is routed afresh when its side learns of a field across the rest of its route: only then, and only
  the forces whose route enters it.
- A route that crosses a known enemy field, because there is no other way, is given with a warning in the order box:
  "This passes through a minefield."

### 4.6 A port or strait shut and open

Worked out when wanted, not stored: `passage(state, side, place)` gives `'open' | 'sweeping' | 'shut'` from the fields
**that side knows** with that `base` or `strait`.

- `risk` is the chance `P` for a ship of 15 m beam crossing the field by its channel, worked from the mines the side
  **reckons** are there (`reckoned`, less what it has swept) and never from the true count. Up to `OPEN_AT = 0.05` it
  is open; above that, `sweeping` if a flotilla is at work there and `shut` if none is. A side that reckons a third
  of what fell opens its ports too soon and loses ships in channels it thought clear. Tamura was "never ... confident
  of a swept channel" [I26].
- A field only suspected does not shut a place: it is swept, routes keep clear of it, and the panel says "Port: mines
  suspected".
- **What the staff does.** Its convoys and forces do not sail to, from or through a place that is not open. They wait,
  or go by a way that is open if it is no more than `STRETCH` (1.6, the theatre-staff design's) times as long. A
  convoy for a base below a fifth of what it should hold (its `URGENT_SHARE`) waits one day and then goes: Japan
  "stopped shipping one day" and then forced it [I5].
- **What the player does.** Every order to a shut place is allowed, with the warning. His own forces are never held.
- A port shut to one side is no more shut to the other than its knowledge makes it. A side that does not know of a
  field sails into it: that is the first night's loss at every port.

### 4.7 Sweeping

Each day, in `dayOfMines`, for each enemy field a side has found or suspects, off a place it uses:

- **Who sweeps.** Flotillas of kind `minesweeper` lying at the base, or at any base of that side within 60 miles
  (Moji's do the strait). In Japan's practice from 1945, patrol craft too, at half (judgement; 349 vessels were
  scraped together [I5]). `force = min(1, craft / 12)`: 349 vessels over 26 fields [I5][S] is 13 each (worked).
- **What a day does.** For each lot, `lot.channel *= 1 − SWEEP_A_DAY × force × can(mine)`, with `SWEEP_A_DAY = 0.45`.
  Fitted: from 1 it is at 0.09 after four days, for the 3 to 5 days of the small ports [AAF] and the 4 or 5 of Palau
  [I5].
- **`can(mine)`** is 1 for contact mines. For the others it is 0.1 until `answeredAfterDays` after the side first met
  that kind (`minesMet`), and then the mine's `sweptAs`: 1 for magnetic and acoustic, 0.05 for low-frequency acoustic
  and pressure. Days: 60, 14 and none [I65][I26]. The 0.1 and 0.05 are judgement; they are not nothing because ships
  were sent through on purpose and mines went off by themselves.
- **The field is thinned with the channel**: `count` falls by a twentieth of what the channel lost (judgement). Osaka's
  163 of some 550 over three months [I59] is the check.
- **Weather.** No sweeping in a sea too rough for small craft; use `weatherAt` with the threshold landings have.
- **Loss.** Each full force has one chance in 1,000 a day of losing a craft: 349 vessels for 140 days lost three or
  four [I5] (worked: 4,070 force-days).
- **Laid again, it starts again**: a new lot comes with `channel: 1`. This alone is why the strait was shut half of
  June and July, and why Tamura thought steady laying worse than great raids [I26].
- **Which first.** A flotilla does one place a day: the one its side most wants, by ships waiting there, then by the
  size of its port. With nothing to sweep it hunts submarines (`submarine-design.md` 4.9).

### 4.8 Laying: the order

One order for all three ways:

```ts
export interface MiningOrder {
  id: number
  side: Side
  /** Where: a named strait or port (section 5), or a line the player drew. */
  target: { place: string } | { a: Position; b: Position }
  by: { flights: Home } | { taskForceId: number }
  mine: string
  count: number
  delayDays: number
  passes: number
  staff?: true
}
```

- **Aircraft.** A mission `minelaying` in `AIR_MISSIONS`, planned by the same path as `baseAttack`, by night. Classes
  of aircraft that may: those with `mines` in their data (section 5). Each drops its load at the target; 80% go into
  the field (within a mile, 40 of 50 runs [M]) and the rest are lost. A load can be split by kind in the proportions
  the practice gives. Defence is what `runOnField` gives a night raid, at a quarter for aircraft that come singly
  (judgement); then `LAYER_OPERATIONAL_LOSS = 0.0046` a sortie: seven of 1,528 not to the enemy [AAF]. The nine that
  were are what the defence should come to, and are not to be added.
  - A squadron on it flies one night in three (46 missions in 141 days [S], worked) and does nothing else that night.
- **Ships.** A force with minelayers and `mission: { kind: 'layMines', order }` goes to `a`, steams to `b` at up to 15
  knots and lays one mine a ship every 12 seconds [Ga]. Interrupted, it leaves a field as long as it got. Mines are
  loaded at a harbour or fleet base in six hours, at one ton of its supplies each (both judgement).
- **Submarines.** `patrol.task: 'mine'` with `patrol.to`, beside the submarine design's tasks. She gives up torpedoes
  two mines to one, keeping eight [NSL], lays in one night at the target and goes on to an ordinary patrol. Boats with
  mines of their own (`kiraisen`, `o-19`, `argonaut`) give up nothing.
- **What cannot be laid.** Bottom mines more than 10 miles from land: the Mark 12 went in 7 to 20 fathoms [NSL], and
  the game has no depths, so nearness to land stands in for it (judgement).
- **Defensive fields leave a channel** (`channel: 0`) and offensive ones do not (`channel: 1`): the target within 30
  miles of a base of the layer's own is defensive.
- A field laid is reported to its side; the enemy hears only by 4.4.

### 4.9 Fields that are on record

`src/data/minefields/` (section 5). On a scenario's first day, and each day after, an entry whose `from` has come and
which is not yet in the state is made a field, if its `side` holds the base it `guards` (or it names none).

- An entry with `offensive: true` is made only if its day is before the scenario opens. After that, somebody lays it.
- Taking the base it guards does not lift it: it stays the layer's, is `found` to the taker, and can be swept.
- A scenario that opens in June 1942 thus has the fields of the six months before it that history had.

### 4.10 What the staff does

A new kind of data, `src/data/miningPractice/`, an entry a navy and a day, the last one before the date ruling, as
`shippingPractice` and `submarinePractice` do. The staff reads only this and what its side knows.

| Navy, from | Practice | From |
| --- | --- | --- |
| United States, December 1941 | Lays defensive fields only by section 4.9 | [Ga] |
| United States, October 1942 | One boat a month goes out with mines, to a port or strait the side has had contacts off, none laid there for 90 days | 33 patrols in 32 months [NSL] |
| United States, 27 March 1945 | One wing of B-29s lays: the target in reach with most value and most open, a third of the wing a night in three; magnetic and acoustic, with pressure mines from 3 May | [AAF][NW] |
| Australia, March 1943; September 1944 | Catalinas, a few sorties a month; then 100 a month | [NSL][76] |
| Britain, the Netherlands | As the United States' boats, at a third of the rate | judgement; "30 fields" by both [NSL] |
| Japan, December 1941 | Four boats lay off enemy ports, once | [124] |
| Japan, 1943 | Fields set for boats across the straits it holds: its minelayers, one field a month | judgement in rate; [To] for its being done |
| Japan | **Never mines from the air.** It never planned to [I65] | sourced |

- **Target value**: warships and merchant ships the side believes use the place; ports above anchorages; Shimonoseki
  Strait worth three ports (80% of the merchant fleet passed it [M]). "Most open" is the last lot laid there, by the
  side's own count, over `RELAY_DAYS = 14` old (judgement).
- **If the war has gone another way** the rule still holds: B-29s mine from whatever base they have, at what is in
  their radius; with none in reach nothing is laid. The date is that of the practice, not of an event.
- **Before a landing** (stage 4), the staff sends sweepers with the escort where it has them, and a day ahead
  (Salute's work at Ormoc, Mindoro, Lingayen and Brunei [Sa]). They sweep as in 4.7 with the landing's own field.

### 4.11 What the player sees and orders

On the globe first, zoomed in and out, then on the flat chart.

- **A "Minefields" switch in "Layers"**, on at the start. It keeps its row and size on or off.
- **A field near enough to see** is drawn as its true shape on the sphere (`capsulePoints(a, b, nmi)` beside
  `ringPoints` in `chart/layers.ts`, drawn by `layerDraw.ts`): your own with a solid edge and light hatching, an
  enemy's found field with a solid edge in the enemy's colour, a suspected one with a dashed edge and no hatching. Line
  and hatching differ as well as colour. The channel is a gap in the hatching along the route side; it is a sign that
  there is one, and says so in its hint.
- **Zoomed out** a field of a mile or two is less than a pixel. A small mine mark stands at its middle, at one size,
  and marks closer than 14 pixels become one with a number. On the globe none is drawn on the far side or over the
  limb, by the test the bases use.
- **The base panel** gets a line, always there: "Port: open", "Port: being swept, about 3 days", "Port: mines suspected",
  "Port: shut by mines". For an enemy's base: what your side believes, or "not known".
- **"Lay mines"** is a button on a base's air panel, on a force with a minelayer and on a submarine's patrol panel. It
  is always in its place, dimmed with its "Why?" where it cannot be used. It opens one box: where (a named place, or a
  line drawn with two presses on the chart), kind, how many, delay, ships let pass. The last two are shown for bottom
  mines and dimmed for others.
- **"Sweep here first"** on a base's or strait's panel sets its place at the head of 4.7's order; it lights when set.
- **"Mining and sweeping"** joins the staff's switches.
- **The order warning** of 4.5, in the place the box keeps for warnings.
- **Messages** (each a new kind in `messages.ts`, with its alert settings): `fieldFound`, `mineStruck` ("Mine or
  torpedo, cause not known" while the field is unknown), `minesLaid`, `portOpen`, `portShut`.
- **Help**: words for `contact mine`, `influence mine`, `channel` and `swept` in the game's glossary (`doc/help.md`). The
  Field Manual is not touched by this design.

### 4.12 Accidents: which are worth having

| | In history | In a game | Recommended |
| --- | --- | --- | --- |
| Weather | Three destroyers in one typhoon [Cb] | You see the storm and can go round | **Have it.** It is in the game. |
| A torpedo that circles | Three American boats lost to their own torpedoes [L] | One in 600, the price of an attack you chose | **Have it.** The submarine design's 4.7. |
| Your own field | 21 Japanese ships [J], Tucker, Coolidge | Seen on the chart, and warned of | **Have it**, by call 4. |
| Beaching | Tokiwa, put ashore by her crew so as not to sink [To] | A decision under pressure that saves a ship | **Have it**, stage 5. |
| Grounding | Most of Japan's 97 wrecks [J]; Darter | The chart shows no shoals, so you could not have known | Leave out. |
| Collision | Montgomery and Preble; several boats and destroyers | Nothing you did, nothing you could do | Leave out. |
| Explosion in harbour | Mutsu, Mount Hood, West Loch | A battleship gone on a dice roll | Leave out. |
| Diving accidents | Two of Japan's boats in the data | The same | Leave out. |

What leaving them out costs: some 97 Japanese merchant ships in 45 months, two a month, and about six American boats.
It should be said in the comparison with history, not made up for elsewhere.

If the user wants them all the same, the least unfair way is a setting at the start of a war, "Accidents", off by
default, that takes merchant ships only, at two a month for Japan [J], and never a named warship. That is a day's
work and is not in the stages.

**Beaching** (stage 5). A ship with way on, foundering by `stability()`'s reckoning, within 10 miles of land not held
by the enemy, may be run ashore. Yours: a choice in the box the damage control officer already uses ("Beach her").
The staff's: done when she would sink within the hour. She steers for the nearest coast; if she gets within a cell of
it she is `aground`: her flooding stops at her deck, she cannot move, she is a still target, and after
`SALVAGE_DAYS = 30` (judgement) with no enemy base within 300 miles she is towed to the nearest port with her damage.
It touches `combat/damage.ts` and `combat/disabled.ts` and waits for the damage design.

## 5. Data to add

| What | Where | Notes |
| --- | --- | --- |
| Mines | `mines/`, new kind | `{ name, navy, fuze, chargeKg, explosive: 'tnt' or 'torpex' or 'type88' or 'hbx', from, lifeDays?, answeredAfterDays?, sweptAs, layers: ('aircraft' or 'ships' or 'submarines')[], sources, notes }` |
| Fields on record | `minefields/`, new kind | `{ name, side, navy, from, until?, a, b, halfWidthNmi, mine, count, set, guards?, strait?, offensive?, known?, fix: 'recorded' or 'estimated', countIs: 'recorded' or 'estimated', sources, notes }` |
| Straits and other places to mine | `straits/`, new kind | `{ name, a, b, halfWidthNmi, sources }`: Shimonoseki, Bungo, Kii, Naruto, Tsushima, Tsugaru, La Perouse, Balabac, San Bernardino, Surigao |
| Practices | `miningPractice/`, new kind | The rows of 4.10 |
| `mines: { count, everySeconds? }` | `classes/` | The ten minelayer classes and the submarines of section 2 |
| `mines: { count, kinds }` | `aircraft/` | B-29: 12 of 1,000 lb or 7 of 2,000 lb [NW]; Catalina, Avenger, Liberator, Beaufort to be sourced |
| Ships | `ships/` | Gamble, Breese, Montgomery, Preble and their sisters; Tokiwa; Gouden Leeuw; Prins van Oranje; Bungaree |
| Air units | `airUnits/` | Nos. 20, 42 and 43 Squadrons RAAF at Darwin; stage 3 |
| Sweeper flotillas in Japan | `flotillas/` | 349 vessels by 1945 [I5]; how they lay port by port was not found. Shared by port size, marked estimated |
| Niigata | `bases/` | Mined again and again [AAF], and not in the data; with call 2's trade |

**Mines to enter now**, charges as opened [NW][NJ][NSL]:

| Mine | Fuze | Charge | Laid by |
| --- | --- | --- | --- |
| Mark 5 | contact | 227 kg TNT | ships |
| Mark 6 | antenna | 136 kg TNT | ships |
| Mark 10 | contact | 136 kg TNT (190 kg in later models) | submarines, ships |
| Mark 12 | magnetic, on the bottom, 90 days | 499 kg TNT or 567 kg torpex | submarines |
| Mark 25 | magnetic, acoustic or pressure | 578 kg, of torpex, HBX or TNT | aircraft |
| Mark 26 | magnetic | 211 kg TNT or 236 kg torpex | aircraft |
| Mark 36 | magnetic or acoustic | 258.5 kg TNT or 289 kg torpex | aircraft |
| Type 93 | contact | 100 kg Type 88 (110 kg in the Model 4) | ships |
| Type 88 | contact | 180 kg | submarines |
| Type 92 | controlled | 500 kg | shore |

The Mark 25 is three entries, one a fuze. British and Dutch mines were not opened.

**Fields to enter now.** Those of section 3.2, whose rows are sourced to different depths:

- Number and place both on record: Tioman, San Bernardino, Surigao, the two at Hong Kong with a planned count, I-124's
  two. Their ends and widths are read from the straits and marked `estimated`.
- Place on record, number not: Manila Bay, Tarakan, Ambon, Miri, north Java, Fiji, Tutuila, Espiritu Santo, Port
  Moresby, Tokyo Bay, the Bungo and Kii channels, Balabac, Okinawa, Yakushima. **A field with no number on record is
  given `count` at one mine to 100 metres of its length and `countIs: 'estimated'`** (judgement; Gamble's was one to
  about 90 metres a ship, worked).
- Where boats are known or presumed to have been lost on Japanese mines and no field is on record (south Hokkaido,
  north-east Honshu, the Yellow Sea, Tsushima): one estimated field each, `set: 'boats'`. The place comes from the
  loss, which is fair as a fact about where mines were and must be said in the notes. **The boat's own loss is never
  scripted.**
- The rest of the 55,347 are left out, and the notes in `doc/data/sources.md` say so.

Checks for every entry of each kind: an explosive and a fuze that exist; a field's mine that its navy had by `from`;
a line of water, not land, at both ends; `guards` a base; `offensive` entries with no `guards`; `sources` not empty.

## 6. Seams and files

New: `src/sim/mines/types.ts`, `strike.ts` (4.2), `know.ts` (4.4), `passage.ts` (4.6), `sweep.ts` (4.7), `lay.ts` (4.8),
`record.ts` (4.9), `staff.ts` (4.10), each with its test; `src/ui/panels/LayMines.tsx`; `src/ui/chart/minefields.ts`;
`doc/simulation/mines.md`, written as it is built.

| File | Change |
| --- | --- |
| `sim/step.ts` | After `moveTaskForce` (`:63`) one call, `crossMinefields(state, world, taskForce, from)`; `dayOfMines` in the day's list |
| `sim/state.ts` | 4.1's fields, `ship.mineRisk`, `STATE_FORMAT` |
| `sim/world/pathfinding.ts` | `avoid` (4.5) |
| `sim/combat/damage.ts` | `applyMineHit` (4.3). The damage design's job owns this file: settle who goes first |
| `sim/combat/engagement.ts` | In a battle the same crossing is worked for each ship from her own position, once a minute |
| `sim/combat/submarine.ts`, patrol | Task `mine` (stage 3), after the submarine design's step that brings tasks |
| `sim/logistics/convoy.ts` | Waits for a shut port (4.6) |
| `sim/air/types.ts`, `planStrike.ts`, `attack.ts`, `staff.ts` | Mission `minelaying` |
| `sim/command.ts` | `LayMines`, `CancelMining`, `SweepFirst`; `SetStaff.what` gains `'mining'`. One a line, in name order |
| `sim/view.ts`, `chartView.ts` | `minefields: FieldView[]`; `BaseView.passage` |
| `sim/detect/messages.ts` | The five kinds of 4.11 |
| `sim/data/schema.ts`, `check.ts`, `data/bundle.ts` | Four new kinds, copied from how `nightFighting/` is plumbed |
| `scripts/headless.ts` | `--mines`: section 9 |

### Cost in simulation time

- **Crossing.** Each moving force, each minute, asks whether it is near a field. Keep on the force
  `mineClearUntil: SimTime`: after a check, the distance to the nearest field's edge over its speed is how long it need
  not ask again. A force in open ocean asks a few times a day. It is cleared when a field is laid or its speed goes up.
- **The nearest field** is a loop over all of them, about 60 on record and perhaps 150 by August 1945: a few hundred
  multiplications. With 100 forces at sea asking 50 times a day that is under a million field tests a day of war, which
  should be milliseconds. An estimate, not measured.
- **Fields do not depend on the number of mines**, which is why they are fields.
- **Routes** are the cost to watch. `findRoute` took from 40 to 980 ms on the voyages of section 2 but for the first,
  6.3 seconds, which also builds the table of joined water. Costs inside a field widen a search. So: `avoid` passes
  only capsules within 200 miles of the straight line; and only forces whose own route is crossed are routed afresh.
  Measure Dairen to Osaka with the strait shut.
- In the browser, fields are a few dozen polygons, drawn only when in sight.

Nothing here is simplified to save time: a field is as true to what is known as single mines would be, since nobody
has their places.

## 7. Build steps

Each is one branch, passes on its own, and says in `doc/simulation/mines.md` what it did.

| Step | What | Done when |
| --- | --- | --- |
| **Stage 1** | **Defensive fields** | |
| 1 | `mines/`, `minefields/`, `straits/` data and checks; state; 4.9; no effect | A war plays exactly as before |
| 2 | Strike and damage (4.2, 4.3), agents if not there | Section 8's sums; the before and after wars of section 9 |
| 3 | `findRoute`'s `avoid`; knowledge (4.4, 4.5); overdue boats | Empty `avoid` changes no route; no leak in the view |
| 4 | The chart, the layer switch, the messages and warning (4.11) | Looked at on the globe in and out, then flat |
| **Stage 2** | **Starvation** (after the home trade, call 2) | |
| 5 | Sweeping and passage (4.6, 4.7); sweepers in Japan; convoys wait | A port mined by hand in a test shuts and opens in 3 to 5 days |
| 6 | `minelaying` from the air; the staff's practice; the player's box | A war from 1 March 1945 shuts the strait |
| **Stage 3** | **Outer waters** | |
| 7 | Submarines' task `mine` (after the submarine design's patrols); Catalinas | About one field a month from boats |
| **Stage 4** | **Your own minelayers** | |
| 8 | `layMines` for ships; the missing ships; line drawn on the chart | Blackett Strait can be done as it was |
| 9 | Sweeping before a landing | |
| **Stage 5** | **Beaching** (after the damage design) | |
| 10 | 4.12 | |

Stage 1 needs nothing else built. A scenario that opens in 1945 would let stage 2 be played without 1,200 days before
it; there is none, and step 6 needs at least a test world set to that day.

## 8. Tests

Rules, never lists.

- **The sum.** 10,000 crossings of one field by one ship strike at the rate of 4.2's formula, within three standard
  errors; the same field crossed at right angles, aslant and in ticks of 10 and 60 seconds gives the same rate for the
  same miles inside. A ship outside every field never draws from `mines`.
- **Set for boats** strikes no ship on the surface. **Not armed** strikes nobody. **`passes` 5** strikes a fifth as often
  when the chance is small.
- **The hole is under her**: a battleship's centre hold is open after a mine, with whatever protection.
- **Routes**: with no fields every route of the present tests is the same, point for point; with the strait's field known
  to Japan, Dairen to Osaka goes by the Bungo Strait; known only to the Allies, it does not.
- **Channel**: a side's own convoy crosses its own defensive field 1,000 times unharmed.
- **Sweeping**: 12 craft bring a contact field to `open` in 3 to 5 days, 3 craft in about four times as long, none never;
  a new lot shuts it again; a pressure lot stays shut for a month.
- **No leak**: the whole of a side's view, as JSON, is the same with an enemy field it does not know as without it; and
  after a loss on it, the same as after a torpedo from an unseen boat but for the damage.
- **Determinism**: two runs of one seed and log agree; a save in the middle of a crossing plays on the same.
- **Whose field**: a field on record is not made if its base has fallen; an offensive one is not made after the first
  day.
- **Laying**: 80% of aircraft's mines arrive over many drops; three ships at 15 knots lay 255 mines in 17 minutes.

## 9. What to measure, and what to expect

`node scripts/headless.ts ... --mines` prints, by month: mines laid by each way and side; ships struck and sunk, by
type, side and place; the share of those struck that sank; boats lost to mines; days each named strait and home port
was shut to its own side; ships swept up waiting. One process at a time:

```
node scripts/headless.ts 600 1941-12-08 --seed=1 --causes --mines
node scripts/headless.ts 1350 1941-12-08 --seed=1 --causes --mines
```

Ranges, not targets: a result outside one is a finding to report with its cause, never a number to steer to.

| | 1942 | 1943 | 1944 | 1945 | History |
| --- | --- | --- | --- | --- | --- |
| Japanese merchant ships sunk by mines, all stages and the home trade | 2 to 15 | 4 to 20 | 10 to 40 | 120 to 350 | 8, 9, 24, 240 [J] |
| The same, stage 1 alone | 0 to 6 | 0 to 6 | 0 to 6 | 0 to 6 | |
| The same, stages 1 and 2 without the home trade | 0 to 6 | 0 to 6 | 0 to 6 | 10 to 40 | |
| American boats lost on mines | 0 to 1 | 0 to 4 | 1 to 6 | 0 to 3 | 8 in all [L] |
| Shimonoseki shut to Japan, days a month from May | | | | 5 to 20 | 4, 5, then 16 in six weeks [AAF] |

- Those ranges are judgement. Nothing was run.
- Share of struck merchant ships that sink: 50 to 75% [I65].
- B-29s lost mining: about one sortie in 95 [AAF].
- **What will be out.** Losses to its own fields (21) will be nearly nil by call 4. Boats lost on mines depend on
  fields whose places are estimated, so that row checks the size of the thing and no more. Whether any war reaches
  1945 with B-29s at Tinian is the theatre staff's doing: the longest wars so far in `verification.md` are 600 days.

## 10. What not to do

- No multiplier on strikes for a side, a year or a class, and none on sinking to make the half [I65].
- No boat, destroyer or liner lost on her day because she was.
- No single mines as objects, in the state or on the chart.
- Do not let an enemy field shut a route quietly: if the player's route bends round something, it is on his chart.
- Do not show an enemy field's true edge while it is suspected, nor its count ever.
- Do not add a second damage rule, or touch the damage design's constants.
- No control that appears when a port is shut: the line and the buttons are always there.
- Do not make the Field Manual's page here.
- No git hooks.

## 11. What stays unbuilt

- **Water depth**, and with it which ships a bottom mine can reach and which can be raised. Nearness to land stands in.
- **Nets, booms, detector loops and hydrophones** at harbours.
- **Drifting mines** (Montgomery was hit by one at Ngulu [Mo]).
- **Degaussing**, and going dead slow over pressure mines (from memory).
- **Sweepers sunk by coast guns covering a field**, as at Tarakan [Ta]: the bases design's guns do not fire on
  flotillas.
- **Paravanes** (from memory).
- **Clearing after the surrender.** The war ends on 15 August 1945.
- **Random accidents** (4.12), and salvage of ships sunk in port.
- **German raiders' mines.** Doggerbank gets her load as data like the rest, and no practice of the staff's uses it.

## 12. Other calls, which are Claude's and which you may overrule

1. All fields of a side are on one chart: Dutch, British and American ships know each other's. Jupiter would have been
   told.
2. An enemy's port, when taken, gives up the charts of its fields.
3. A ship on an ordinary route is always in the channel; one in a battle never is.
4. Mines cost a ton of supplies each and are never short. The United States had 59,000 Mark 6 in store on 7 December
   1941 [NW], which had no rival use.
5. A submarine that is down and strikes a moored mine is nearly always lost.
6. Fields are entered where boats were lost with no field on record, marked estimated.
7. A field with no number on record is given one mine to 100 metres.
8. Sweepers sweep before they hunt submarines.
9. Constants marked judgement in section 4: the half-life of a moored field, the 25-mile detour, the 5% at which a port
   is open, the 10-mile circle and 60 days of a suspected field, the 0.1 and 0.05 of a mine not yet answered, the
   quarter of a raid's fire for a mining aircraft, `RELAY_DAYS`, the strait worth three ports.
10. Mines have no line of their own in the score. If shipping comes to count (call 2 of `submarine-design.md`), what they
    sink counts there.
11. `doc/README.md` still lists mines under "left out unless taken up", and call 4 of `submarine-design.md` still says to
    leave them out. Neither file was changed here; whoever merges should change both.

## 13. Sources

All opened on 22 December 2026.

- [42] Wikipedia, "No. 42 Squadron RAAF". [76] Wikipedia, "No. 76 Wing RAAF".
- [124] combinedfleet.com, "I-124: Tabular Record of Movement".
- [AAF] W. F. Craven and J. L. Cate, eds., The Army Air Forces in World War II, vol. V, ch. 21
  (ibiblio.org/hyperwar/AAF/V/AAF-V-21.html).
- [Al] Wikipedia, "USS Albacore (SS-218)".
- [AN] ANU Press, chapter 6 of the book at press-files.anu.edu.au p309261: Japan's harbour defences.
- [Ax] Wikipedia, "Axis naval activity in Australian waters".
- [Ba] Wikipedia, "HMS Banka". Its 456 mines rest on this page alone.
- [Br] Wikipedia, "USS Breese". [Bu] Wikipedia, "HMAS Bungaree".
- [Ca] "In Dangerous Waters: Japan's Forgotten Minesweeping Operations in the Korean War"
  (Cambridge, doi.org/10.1017/S1557466022019295).
- [Cb] Wikipedia, "Typhoon Cobra". [Co] Wikipedia, "SS President Coolidge". [Cr] Wikipedia, "USS Crevalle".
- [Da] Wikipedia, "USS Darter (SS-227)". [Fl] Wikipedia, "USS Flier". [Ga] Wikipedia, "USS Gamble (DD-123)".
- [Ha] Wikipedia, "USS Halligan".
- [HK] indicatorloops.com/hongkong.htm.
- [I5], [I26], [I54], [I59], [I62], [I65] USSBS, Interrogations of Japanese Officials
  (ibiblio.org/hyperwar/AAF/USSBS/IJO/, IJO-5, 26, 54, 59, 62, 65): Captain Tamura, Tadenuma, Matsuzaki, Minami and
  others. Men's memories within months of the end; where two differ both are given.
- [Its] combinedfleet.com, "Itsukushima". [Ya] combinedfleet.com, "Yaeyama".
- [J] JANAC, "Japanese Naval and Merchant Shipping Losses During World War II by All Causes" (ibiblio.org/hyperwar).
  The counts by year, month and place are this design's, made from its lists by program; places by boxes of latitude
  and longitude drawn here.
- [Ju] Wikipedia, "HMS Jupiter (F85)". [K1] Wikipedia, "HNLMS K XVII". [O1] Wikipedia, "HNLMS O 16".
- [L] Wikipedia, "List of lost United States submarines".
- [M] Mason, "Operation Starvation", Air War College, 2002 (archive.org's copy).
- [MH] Wikipedia, "USS Mount Hood (AE-11)". [Mo] Wikipedia, "USS Montgomery (DD-121)". [Mu] Wikipedia, "Japanese
  battleship Mutsu".
- [NJ] NavWeaps, "Japanese Mines" (WAMJAP_Mines.php). [NW] NavWeaps, "United States Mines" (WAMUS_Mines.php).
- [NSL] John D. Alden, "US Submarine Mining Successes During World War II" (archive.navalsubleague.org).
- [Oo] An oocities.org page on the Dutch East Indies campaign: weak, used only for Gouden Leeuw at Ambon.
- [Po] Wikipedia, "USS Pompano (SS-181)", which also gives another account of her loss. [Ro] Wikipedia, "USS Robalo".
- [S] Wikipedia, "Operation Starvation". Its totals differ a little from [AAF] and [NW].
- [Sa] Wikipedia, "USS Salute (AM-294)". [Sk] Wikipedia, "USS Skylark (AM-63)". [SSC] Wikipedia, "SS Corregidor".
- [Ta] Wikipedia, "Battle of Tarakan (1942)". [To] Wikipedia, "Japanese cruiser Tokiwa". [Tu] Wikipedia, "USS Tucker
  (DD-374)".
- [U] United States Strategic Bombing Survey, Summary Report (Pacific War) (anesi.com/ussbs01.htm).
- [WL] Wikipedia, "West Loch disaster".

**Tried and not opened** (the site refused or sent an empty page): Chilstrom, "Mines Away!"; the USSBS's "The Offensive
Mine Laying Campaign Against Japan", which would settle the count by port and is the first to look for; two reports at
dtic.mil; RAND R-1322; the Navy's own pages on submarine losses; the Naval Institute's on the Tsushima fields. The
reports of the Naval Technical Mission to Japan on its mines were not looked for beyond a search.
