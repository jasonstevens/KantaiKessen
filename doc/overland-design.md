# Armies that march overland, and garrisons that surrender: design and build brief

Written 23 December 2026 by the overland designer (Claude Fable), on branch `overland-design`, for an Opus builder
who will know only the repo and this document. A design, not a build: nothing in `src/` is changed by this branch.

**Approved by the user on 23 December 2026: stage 1 only, with all the recommended choices of section 1. Built that day on branch
`overland-marches`; section 17 says what differs.** Stages 2 to 4 are not built.

What it covers, for either side: which bases are joined by land and how an army marches between them; what slows or
stops it; how it is fed; what ships and aircraft can do to it and for it; how a garrison falls back to a stronger
place or is taken off; when a garrison gives up, and what becomes of its men, guns, stores, ships and aircraft; which
land campaigns of the war these rules bring in; what the player orders and sees; and what the staff does by itself.

Why. In the game men arrive only by sea, and a garrison mostly fights to its last man. So in the test wars Singapore
and Java are never taken, Manila is attacked and holds, and Kota Bharu is fought over for half a year
(`doc/verification.md` on `bases-build`, "Bases"). In the record Singapore fell on 15 February 1942 to an army that
landed 400 miles away and marched, and gave up with 80,000 men in hand. The first six months of the war depend on it.

It is built after two branches that were still being finished while this was written, and it is designed against
them, not against main:

- `bases-build`, read at `ae3f6437` ("What the bases did in the war, measured, and what still departs from the
  record"), with changes in its working tree not yet committed. **The bases design** is its `doc/bases-design.md`;
  its section numbers are given as "bases 4.11".
- `staff-build`, read at `8a51d62a`, and at `66e3ba5d` when this was finished ("A small landing is no longer tried by
  night for a fortnight first"). **The staff's design** is its `doc/theatre-staff-design.md`; its section numbers are
  given as "staff 3.9". `bases-build` had merged it as far as `1ff419be`.
- Main was at `5df2087f`.

The builder starts from main once both are merged, and checks every file and name given here against what was
merged: both branches moved on the day this was written.

How to read it. Section 1 has the calls that need the user, the first of them already made. Section 2 is what was
found in the code. Section 3 is the record. Section 4 is the mechanisms, and 4.0 says which rule wins where this
design overlaps the other two. Section 5 is the data. Section 6 is the seams and files. Section 7 works the rules by
hand for five campaigns against their recorded days. Section 8 says which land campaigns are in. Sections 9 to 14
are the build steps, the tests, what to measure, what not to do, what stays unbuilt and the calls the user may
overrule. Section 15 says what is uncertain. Section 16 lists the sources.

Words used. A figure is **sourced** only where the page was opened for this document and the figure seen in it
(section 16); the pages were read as plain-text extracts, so anyone writing one of these figures into `src/data/`
opens the page again first. **Worked out from the land mask** is a distance measured over the game's own land mask
for this document (3.10 says how). **Judgement** is Claude's own figure, with its reason. **Fitted** is worked back
from one sourced event, named; it is still one event. **Held out** is a recorded event no constant was fitted to,
kept to check the rules against. **From memory, not opened** marks a remembered figure that must not go into data or
docs as fact. Every call in this document is Claude's unless it says it is the user's. **Miles** are nautical
miles throughout, and a formation's **strength** is its men times its `quality`, as the fight counts it.

## 1. The calls that need the user

### 1.0 The user's call on surrender, made 23 December 2026

Asked why Allied garrisons gave up and Japanese ones almost never did, the user said it "is a cultural difference. By
all means, investigate it, but I think you'll find the same outcome from any commentators."

So culture and doctrine are taken as the cause, and no material cause is looked for to stand in for them. It is
modelled directly: each army has a willingness to surrender, in dated data with its sources (5.2). The
circumstances (water, food, isolation, losses) decide when an army that is willing gives up; one that is not fights
on, starves, tries to get away or is taken off (4.8). The short research the user allowed is in 3.7, and it found
what the user expected.

### 1.1 Three bases to add: Bataan, Canton and Moulmein?

A road joins two bases, so a place an army marched from or fell back to has to be one. Three are missing, and each
is a real port:

- **Bataan** (Mariveles). The army of Luzon fell back on it and held three months. Today its formations' stations
  send them to Corregidor, an islet, which stands in for both.
- **Canton.** The division that took Hong Kong came from the mainland. Today it is stationed at Amoy, 250 miles
  off, "the nearest Japanese base in the data" (its file's note), and has to come by sea against the coast guns.
- **Moulmein.** The army that took Rangoon came over the hills from Siam and took Moulmein first; the British stood
  there and were beaten there.

*Recommendation: yes, all three, each with sources opened by the builder (5.4). Without Bataan, Corregidor goes on
standing in for it and Luzon is not put right. No other place is added: Kuala Lumpur, Jitra, Bandung and Kokoda are
not ports, and the base nearest each stands for it (5.1).*

### 1.2 May a garrison give up for want of water, though it is not beaten?

By the game's own figures Singapore should have held: its garrison was worth more than the army that crossed to it.
It gave up because it was cut off and its water, food and fuel were going (3.1), and Hong Kong the same (3.3). The
proposal (4.8) is one more fact on a base's file, recorded only where an opened page says it: that the water of the
place lies outside the ground a garrison can hold. Where that is so, an enemy ashore in strength cuts the water in
five days, and a willing garrison that is cut off gives up two days later. Two bases have it today, Singapore and
Hong Kong. *Recommendation: yes. Without it, a garrison gives up only when beaten or starved, and Singapore holds
out for as long as its stores last, which is the departure this design was asked to cure.*

### 1.3 May the player order a garrison to give up, or forbid it?

Churchill ordered Singapore to fight to the last man and it gave up a week later (3.1). *Recommendation: neither.
The commander on the spot decides, by the rules of 4.8, and the player's part is what an admiral's was: to relieve
the place, feed it, take its men off, or order them to fall back while a road is open. An order to hold a garrison
to the end can be added later if the user wants it; none to surrender it.*

### 1.4 Should the staff stop following history's dates when it falls back?

A formation's later stations are "the side's own plan" (staff 3.9), and the staff moves it to each a few days ahead
of its date. For an advance that is a plan. For the British in Malaya the stations are the dates of their defeats
(Penang, then Port Swettenham on 19 December, then Singapore on 11 January), and for the army of Luzon the date
MacArthur gave up Manila. Followed as plans, they script the retreat whatever the enemy does. *Recommendation: yes,
stop. A formation is never moved by its plan away from a base the enemy is ashore at, or is marching on, or can
reach by road from a base he has taken. It falls back when it is beaten, or on works prepared for it when it cannot
be sure of holding (4.11), or when the player orders it. The stations still say where it falls back to.*

### 1.5 Do prisoners count in the score?

*Recommendation: a man taken prisoner counts for the score as a man lost, no more and no less, and the tally shows
prisoners apart from the dead (4.9). Nothing more is made of them: no camps, no labour, no exchange.*

### 1.6 Build the first stage alone, and measure before the rest?

The first stage (section 9) is the roads of the first six months, the march, the fall back, the crossing, and
surrender. It leaves out supply over tracks, New Guinea, and what ships and aircraft can do to a column on the
road. *Recommendation: yes. It is the part the test wars need, and its measurements (section 11) say whether the
later stages are worth their cost.*

## 2. What was found

Read on `bases-build`: `CLAUDE.md`; `doc/bases-design.md` (sections 1 to 3, 4.0, 4.8 to 4.12, 5.5 to 5.8, 6 to 13);
`doc/simulation/land.md`; `doc/verification.md`, "Bases"; `src/sim/land/invasion.ts`, `ground.ts`, `targets.ts`,
`testFights.ts`; `logistics/supply.ts`, `convoy.ts` (loading); `state.ts`; `step.ts`; `command.ts`;
`data/schema.ts`; `world/landMask.ts`, `weather.ts`, `climate.ts`; `scripts/fightBench.ts`, `buildGround.ts`; and
the data in `src/data/bases/`, `groundUnits/`, `nightFighting/`. Read on `staff-build`:
`doc/theatre-staff-design.md` (1.6 to 1.8, 2.5, 3.2 to 3.4, 3.9, 3.12, 3.13, 9, 10); `src/sim/ai/ashore.ts`,
`redeploy.ts`, `runs.ts`, `plans.ts`, and the heads of `theatre.ts`, `contest.ts`, `estimate.ts`; `doc/interface.md`.
One thing was run: a script of this document's own that measures distances over the land mask (3.10). No war was
run.

1. **Men move only by sea.** A formation leaves a base in a task force (`FormTaskForce` with `loading.units`,
   `logistics/convoy.ts`) and reaches another by `EnterPort` or `Land`. The staff's moves of formations
   (`ai/redeploy.ts`, `dayOfMoves`, two a day) and its landings (`ai/theatre.ts`, `launch`) all form task forces.
   Nothing moves a man from one base to the next along a road. So the 5th Division, ashore at Singora on the first
   day, can reach Singapore only as a landing against its ten batteries of coast guns.
2. **A base's later owners are the staff's aims, and each is a landing.** `aims()` (`ai/theatre.ts`) takes the
   bases the side took in history from each file's `owners`, from twelve days before the day. Singapore is wanted
   from 3 February 1942, and wanted as a landing by two and a half men for each defender believed there
   (`MEN_FOR_EACH`, `ai/estimate.ts`). There are not the men or the ships, so it is never tried.
3. **A garrison never falls back to another base.** Beaten (worth less than half the men attacking it, `FALLS`,
   `land/invasion.ts`), a garrison with country behind it loses the base and holds out "inland" at the same base, as
   men ashore on it (`fellBack`). It cannot go down the road to the next base. The staff's design says so in its
   section 10: "A garrison never withdraws: it holds or dies, so a base that history's defenders left in a day (Kota
   Bharu) holds longer here." In the measured war Kota Bharu was fought over for 182 days and Penang for 202.
4. **A garrison never gives up.** Bases 4.11 and 11: "A garrison that loses its base holds out; it never gives up."
   `doc/simulation/land.md`: "Not modelled: surrender. Singapore, Corregidor and Hong Kong gave up with most of their
   men alive." Every man of every army is fought for to the last, the Allied as much as the Japanese.
5. **Formations' retreats are dated plans.** Only a formation's first station is applied when the war opens; the
   rest are plans the staff follows by sea, twelve days ahead (`plannedBase`, `ai/redeploy.ts`). The 11th Indian
   Division's read Penang, then Port Swettenham from 19 December, then Singapore from 11 January: the dates it was
   driven back. A contested base keeps its men (staff 3.9), so in practice they stay and fight where they are.
6. **The numbers alone do not give history's results, and should not be made to.** By the data's strengths
   (men times `quality`) the British in Malaya come to about 56,000 against 48,000 Japanese, and the army of Luzon to
   38,000 against 29,000. Dug in at one and a half times (`DUG_IN`), neither is beaten by the arithmetic of the
   fight. History's results came of three things the fight has no part for: positions turned by the flank or from
   the sea, so that a line was left rather than stormed (3.1, 3.5); armies that fell back on a plan (3.2); and
   armies that gave up unbeaten (3.1 to 3.4). This design adds those three, and leaves the fight's arithmetic and
   the formations' `quality` alone.
7. **Three places are missing as bases**, Bataan, Canton and Moulmein (1.1). The 38th Division's file says of Amoy
   that it is "the nearest Japanese base in the data"; the Philippine divisions' stations name Corregidor where the
   record says Bataan.
8. **No one can be taken off a pressed base.** Forming a task force with troops is refused where the enemy ashore is
   as strong as the garrison ("Troops can't be taken off while the enemy is ashore", `logistics/convoy.ts`). Men
   ashore on an enemy's base can be brought away by the staff's night runs when it gives them up (`takeOff`,
   `ai/ashore.ts`, `ai/runs.ts`): Guadalcanal's ending. A garrison of its own base has no such way out.
9. **The landings no longer stall for fear of battleships.** The bases' measurements found Japan's advance stopping
   in March 1942 because "the staff holds the landings for fear of the battleships it believes to be at Singapore
   and Surabaya". `staff-build` has since changed that (`c0d9518d`, "The staff's landings go ahead"). This design
   leans on it for Java, whose armies still come by sea, and does nothing about it itself.
10. **What is there to build on.** A fight ashore that already knows ground, works, supply and fire support
    (`dayOfLand`); men ashore who attack or hold by the staff's judgement or the player's order (`SetLandOrders`,
    `ai/ashore.ts`); a base that has fallen while its garrison holds out; plans the player can hold or let go
    (`ai/plans.ts`); a land mask fine enough to measure a road (`world/landMask.ts`, cells of a quarter of a
    nautical mile); weather that is the same for a seed, time and place (`world/weather.ts`); and dated practice
    data by navy (`nightFighting`, `airPractice`, `shippingPractice`), which is the shape the user's call asks for.

## 3. The record

Every figure here was seen on the page named, on 23 December 2026, unless it is marked otherwise. The pages are
listed in section 16. Distances "by the mask" are from 3.10.

### 3.1 Malaya and Singapore, 8 December 1941 to 15 February 1942

- **The landings.** The 25th Army (Yamashita) landed at Kota Bharu, Patani and Singora on 8 December. At Kota Bharu
  three transports put about 5,200 men ashore for about 800 casualties; by 9 December its airfield was in Japanese
  hands and fighters were flying from Singora and Patani. The army had over 200 tanks and nearly 800 aircraft
  against just over 250 Allied combat aircraft, and its infantry rode bicycles taken on the spot.
- **The road south.** Jitra was fought on 11 to 13 December. Penang, bombed from the 8th, was "abandoned on 17
  December", with arms, boats and supplies left behind. At Kampar (30 December to 2 January) the 11th Indian Division
  was "forced to retreat when the Japanese landed troops by sea south of the Kampar position": Yamashita had ordered
  landings near Telok Anson to turn it and cut its retreat. At the Slim River (7 January, "in heavy rain") two Indian
  brigades were all but destroyed. Kuala Lumpur was entered unopposed on 11 January, and "Singapore Island was now
  less than 200 mi (320 km) away". At Gemas on 14 January the Gemencheh bridge was "repaired within six hours". At
  Muar from 15 January the 45th Indian Brigade was "outflanked by Japanese units landing from the sea" and lost about
  3,000 men. The engineers "destroyed over a hundred bridges during the retreat, yet this did little to delay the
  Japanese".
- **Over the strait.** On 27 January Wavell allowed the retreat to the island; on 31 January the last troops crossed
  and the causeway was blown, a gap of 70 feet. "Nearly 50,000 Commonwealth troops had been captured or killed" on
  the mainland. So from Singora to the strait took 54 days over about 425 miles by the mask: eight miles a day,
  fights and all. From Kuala Lumpur to the strait took 20 days.
- **The island.** Yamashita had come down the peninsula with about 30,000 men; Percival had 85,000. The Japanese
  crossed on 8 February, eight days after reaching the strait, at "the weakest part of the island defences". On 11
  February they took Bukit Timah with "the main food and fuel depots of the garrison"; on the 13th their engineers
  mended the causeway. "Much of the water for the island was drawn from reservoirs on the mainland." By the night of
  14 February "the water system was badly damaged and supply was uncertain, rations were running low, petrol for
  military vehicles was all but exhausted, and there was little ammunition left for the field artillery and
  anti-aircraft guns". The choice put to the commanders on the 15th was to counter-attack to regain the reservoirs
  and the food depots, or to give up. Percival gave up at about 17:15 that day, seven days after the crossing.
- **What the other side had left.** "The Japanese were at the limit of their supply line and their artillery units
  were also running out of ammunition"; Yamashita's demand was in part a bluff.
- **What became of it.** The Japanese took "80,000 more prisoners out of the 85,000 allied defenders". Percival had
  ordered the secret equipment, the ciphers and the heavy guns destroyed. Churchill had ordered him to fight to the
  last man. Ships that left in the last days were bombed (the *Kuala*, 14 February). In the whole campaign Japan
  lost 9,657 to 14,768 men and the Allies 130,246 to 138,708, of them more than 120,000 missing or captured.

### 3.2 Luzon, Bataan and Corregidor, December 1941 to May 1942

- **The landings.** On 22 December "43,110 men of the 48th Division and one regiment of the 16th Division", with
  about 90 tanks, landed in Lingayen Gulf; they were ten miles inland by the night of the 23rd. On the 24th, 7,000
  men of the 16th Division landed at Lamon Bay, south-east of Manila. The road from Lingayen crosses the Agno, "the
  first major geographic obstacle on the road to Manila".
- **The plan to fall back.** On 24 December MacArthur put War Plan Orange 3 in force: five delaying lines across
  central Luzon while the army withdrew into Bataan. On the 26th Manila was declared an open city. The bridges at
  Calumpit were crossed by 1 January and blown that day; the withdrawal into Bataan was complete on 6 January. The
  Japanese saw what was being done only on 30 December. The game's data has Manila taken on 2 January (its base
  file's `owners`); the page read says "by 7 January". Lingayen to Manila is 116 miles by the mask: eleven days,
  ten and a half miles a day.
- **Bataan.** At the end of 1941 it held 15,000 Americans, 65,000 Filipinos and 26,000 refugees. The plan was stores
  for 43,000 men for six months; "food supplies amounted to only about a two-month supply". The battle is dated from 7
  January and the first Japanese attack opened at Abucay on the 9th (the 48th Division had been taken away for Java
  and the 65th Brigade put in its place). It failed: landings behind the line from 23 January were broken up by a
  torpedo boat and fighters and wiped out by 13 February, and on 8 February Homma stopped the offensive. By the end
  the men had "been on half rations for three months" and were "so weak from malnutrition that they have no power of
  resistance" (Wainwright). The second attack opened on 3 April against 79,000 men; on 9 April King gave up: "I feel
  that further resistance would only uselessly waste life". 24,000 were sick or wounded. About 72,000 to 78,000 became
  prisoners there (66,000 Filipino, 12,000 American).
- **Corregidor.** 15,000 people, on half rations, with "food for only six to eight weeks"; bombing had already wrecked
  the water mains, and at the end drinking water was given out twice a day. The "artillery bombardment of Corregidor
  began after the fall of Bataan on 9 April" and grew "as more guns were brought" up. The Japanese landed on the night
  of 5 May and Wainwright asked for terms the next day. Homma would take nothing less than every force in the
  Philippines, and the southern islands were ordered to give up on 8 May; many of their men became guerrillas instead.

### 3.3 Hong Kong, 8 to 25 December 1941

Canton had been Japanese since 21 October 1938. Three regiments of the 38th Division gathered north of the Sham Chun
river and crossed at 06:00 on 8 December. The Gin Drinkers' Line on the mainland was "expected to hold out for at
least three weeks"; its key redoubt fell on the night of 9 December, the mainland was ordered given up at midday on
the 11th, and the last men were over the harbour by ferry and boat on the morning of the 13th. An offer of terms on
the 13th was refused. The island was assaulted on the night of the 18th, five days later. On 23 December, "with the
main water reservoirs now controlled by the IJA and with artillery damage to pipes, water supplies began to run
out". The garrison gave up at 15:30 on the 25th, having "held out for 17 days". Japan's official loss was 675 killed
and 2,079 wounded; the garrison's 1,111 killed, 1,167 missing and 1,362 wounded. The Japanese counted 10,947
prisoners. The gunboat *Cicala* gave the defence her fire and was sunk by bombers.

### 3.4 Java, 1 to 12 March 1942

The western force (56 transports: the 2nd Division and the 230th Regiment) and the eastern (41 transports: the 48th
Division and the Sakaguchi Detachment) landed on 1 March, "in the middle of the wet monsoon season", at Merak and
Bantam Bay, at Eretan Wetan and at Kragan: not at the ports. 23,500 men in the west faced 27,000. On 27 February
Helfrich had ordered every seaworthy ship out of Tjilatjap; on 1 March the Allied naval command was dissolved; from
2 March Dutch ships were scuttled. The air base at Kalidjati fell on the first day. On 4 March the forces in Batavia
and Buitenzorg fell back on Bandung; the Solo was bridged that night; on the 8th the Japanese entered Tjilatjap and
Surabaya. The same day the Dutch command was called on to surrender, and did, the Japanese having "broken through
into the Bandung plateau and secured air superiority, making continued resistance untenable". The formal surrender
was on 12 March. The prisoners were 82,618: 66,219 of the Indies' army, 10,626 British, 4,890 Australian and 883
American. By the mask, Kragan to Surabaya is 78 miles (seven days), Merak to Batavia 57 (four days), and Kragan to
Tjilatjap 182, which the Sakaguchi Detachment covered in seven days on wheels.

### 3.5 Burma to Rangoon, December 1941 to March 1942

The 15th Army (the 33rd and 55th Divisions) was to cross from Siam, which signed a treaty of friendship on 21
December, into Tenasserim "across the Tenasserim Hills". The 55th was ordered on 22 December to take Moulmein, was at
Mae Sot on 17 January, and attacked over the Kawkareik pass on 22 January. Mergui was given up on the 22nd and by
the 23rd the airfields at Tavoy, Mergui and Victoria Point were Japanese. Moulmein had the Salween, "almost 1.5
miles wide", behind it; its brigade crossed by ferry on 31 January, "abandoning a large amount of supplies and
equipment". The 17th Indian Division then tried to hold the Bilin (14 to 19 February) "but had too few troops to
avoid being continually outflanked". The Sittang bridge was blown on 23 February with most of the division on the
wrong side, and its infantry afterwards numbered 3,484, "just over 40% of its establishment"; blowing it "delayed
the Japanese capture of Rangoon by ten days at most". Counter-attacks at Pegu failed, and on 7 March Rangoon was
given up with its port destroyed and its oil terminal blown; the army got away to the north through a road block
the Japanese had lifted by mistake. By the mask Moulmein to Rangoon is 142 miles round the gulf: 37 days.

### 3.6 Other marches

- **Borneo.** Banjarmasin (31 January to 10 February 1942) was taken by a "Land Drive Unit" that left Balikpapan by
  sea on 30 January, landed at Tanahgrogot on the 31st and went through "the jungle and mountains southward",
  picking up "bicycles, vehicles and provisions" on the way; it took the airfield at 09:00 on 10 February. A "Sea
  Drive Unit" in barges landed 80 kilometres from the town on the 8th. Tanahgrogot to Banjarmasin is 138 miles by
  the mask: ten days.
- **Sumatra** (14 February to 28 March 1942). The Dutch held at one river crossing when "heavy rains made the
  rivers all but impassable by running 27 feet over their flood gauges".
- **The Kokoda Track.** The Japanese landed near Buna and Gona on 21 July 1942 and took Kokoda on the 29th. The
  Track runs 96 kilometres from Kokoda to Owers' Corner, which is 61 kilometres from Port Moresby by road, and
  climbs and falls 5,000 metres on the way. A total of 13,500 Japanese landed in Papua, about 6,000 of them forward
  on the Track. They reached Ioribaiwa on 16 September. There Horii "had out-run his supply line": the rice ration
  was down to 180 millilitres a day, and he was ordered back to "the Isurava–Kokoda area" as a place he could
  hold. He withdrew from 24 September; "many Japanese had died of malnutrition". The Australians retook Kokoda on 2
  November. By the mask Buna to Kokoda is 43 miles and Kokoda to Port Moresby 53; the Track's own figures make the
  second 85. The mask's straight way understates a mountain track by more than half.
- **Buna, Gona and Lae.** At the end at Buna and Gona "significant numbers of the defenders were withdrawn by sea
  or escaped overland toward the west"; the rest "fought to the death, almost to the man". Lae was landed at on 4
  September 1943 and entered on the 16th; Salamaua's garrison had fallen back on Lae on the 11th.
- **Luzon, 1945.** The Americans landed at Lingayen on 9 January, met little until Clark Field on the 23rd, and
  entered Manila on 3 February: the same 116 miles in 25 days. Manila was then fought through for a month (3
  February to 3 March).
- **Leyte.** Landed at on 20 October 1944. Ormoc, 29 miles off by the mask, fell on 10 December to a division landed
  from the sea beside it on the 7th.

### 3.7 Surrender

**The code and how it was kept.** The Imperial Army's ethos of fighting to the death was adopted in the 1920s and
1930s. Japan signed the Geneva Convention of 1929 on prisoners of war and did not ratify it, "claiming that
surrender was contrary to the beliefs of Japanese soldiers". The Field Service Regulations were changed in 1940 so
that the wounded must not fall into enemy hands. The *Senjinkun*, issued on 8 January 1941 in the name of the War
Minister, Tojo, went to every soldier: it "specifically forbade retreat or surrender", in the words "Never live to
experience shame as a prisoner". The Navy issued no such code and expected the same. "In 1942 the Army amended its
criminal code to specify that officers who surrendered soldiers under their command faced at least six months
imprisonment." Families were not told when a man was taken, and soldiers were told that the enemy killed or tortured
prisoners. For their part the Allies were slow to take prisoners in the first two years.

**The shares taken, by battle** (men taken alive of the garrison):

| Battle | Garrison | Taken alive | Share |
| --- | --- | --- | --- |
| Tarawa, November 1943 | 3,636 Japanese | 17 | 0.5% |
| Tarawa, the Korean labourers | 1,200 | 129 | 11% |
| Attu, May 1943 | over 2,351 killed | 28 | 1.2% |
| Roi-Namur, February 1944 | 3,500 | 51 | 1.5% |
| Saipan, June and July 1944 | about 30,000 | 1,700, about half of them Korean workers | 5.7%, or about 3% of the Japanese |
| Iwo Jima, February and March 1945 | 21,000 | 216 | 1.0% |
| Ormoc, the last drive, December 1944 | 1,506 killed | 7 | 0.5% |
| Okinawa, April to July 1945 | (see below) | 11,250, of them 3,581 unarmed labourers | 12%, or about 8% without the labourers |

**Whether it changed.** It did, late and a little. From May 1944 the American army set out to take prisoners, and "the
number of prisoners taken increased significantly in the last year of the war". Okinawa was "the first battle in the
Pacific War in which thousands of Japanese soldiers surrendered or were captured": 7,401 regulars and 3,400 Okinawan
conscripts in the battle, 16,346 with those taken in the months after. None of the pages read records a Japanese
commander surrendering his force before the Emperor's broadcast of 15 August 1945, and a second code of 8 April 1945
("defend Imperial soil to the last") said the same as the first. In all, 35,000 to 50,000 Japanese were taken by the
Western Allies before August 1945. The game's war ends on 15 August 1945, so the general surrender is outside it.

**The willing armies.** A British, American, Dutch or Australian commander could give up his force when he judged
that going on would only waste lives, and each of these did:

| Place | The enemy ashore on its last ground | Gave up | Days | What had gone |
| --- | --- | --- | --- | --- |
| Guam | 10 December 1941 | the same morning, "after token resistance" | 0 | a few hundred men against the 4,886 of the South Seas Detachment |
| Wake | 23 December 1941 (the second landing) | the same day | 0 | no relief came; 433 taken, and nearly 1,200 contractors |
| Hong Kong, the island | 18 December 1941 | 25 December | 7 | water; no relief |
| Rabaul | 23 January 1942 | "every man for himself", the same day | 0 | 1,400 men, most killed or captured |
| Ambon | 30 January 1942 | 3 February | 4 | |
| Singapore, the island | 8 February 1942 | 15 February | 7 | water, food, fuel, ammunition; no relief |
| Timor, Koepang | 20 February 1942 (the base file's day) | "after three days of fighting" | 3 | the bulk; several hundred commandos fought on until taken off on 10 February 1943 |
| Java | 1 March 1942 | 8 March | 7 or 8 | the fleet gone; the last plateau entered |
| Bataan | 9 January 1942 (the first attack) | 9 April | 90 | food: the first attack was beaten off, and it fell six days into the second |
| Corregidor | 5 May 1942 | 6 May | 1 | after nearly four weeks of shelling from Bataan |

Where the willing gave up they gave up nearly whole: 80,000 of 85,000 at Singapore, 10,947 of about 14,500 at Hong
Kong (the game's figure for the garrison, 14,564), 82,618 on Java.

### 3.8 Taken off by sea, and got away by land

- **Guadalcanal:** 10,652 Japanese taken off in three night runs, 1, 4 and 7 February 1943 (bases 3, not re-read).
- **Kiska:** "the remnants of the garrison, over 5,000 troops", taken off "under cover of fog while the naval
  blockade was interrupted for refuelling"; its radio went silent on 28 July 1943.
- **Buna and Gona:** some by barge at the end, some overland to the west (3.6).
- **Hong Kong's mainland brigade:** over the harbour to the island in two nights by ferry and boat (3.3).
- **Moulmein:** over the Salween by ferry, the stores left (3.5). **Rangoon:** by road to the north, the port and
  the oil destroyed first (3.5).
- **Singapore and Java:** no army was taken off. Ships left Singapore to the last and were bombed; Tjilatjap was
  cleared of ships two days before the landings.
- **Timor:** the last Australians were taken off on 10 February 1943, a year after the island fell.

### 3.9 What the record says of pace

| March | Miles (by the mask unless said) | Days | Miles a day | Against |
| --- | --- | --- | --- | --- |
| Merak to Batavia, March 1942 | 57 | 4 | 14 | a beaten army falling back |
| Tanahgrogot to Banjarmasin, 1942 | 138 | 10 | 14 | almost no one; jungle, then road |
| Kragan to Surabaya, March 1942 | 78 | 7 | 11 | a division falling back |
| Lingayen to Manila, December 1941 | 116 | 11 | 10.5 | five delaying lines, two rivers |
| Kuala Lumpur to the Johore Strait, January 1942 | 174 (the page's "less than 200 mi") | 20 | 9 | Gemas and Muar on the way |
| Singora to the Johore Strait | 425 | 54 | 8 | every fight of the campaign |
| Lingayen to Manila, January 1945 | 116 | 25 | 4.6 | Clark Field, a week; a careful army |
| Moulmein to Rangoon, February 1942 | 142 | 37 | 3.8 | three stands on rivers, and a pause |
| Kragan to Tjilatjap, March 1942 | 182 | 7 | 26 | no one; on wheels |

### 3.10 Which bases are joined by land, worked out from the land mask

How: the game's land mask (`public/world/land-mask.bin` and `osm/land-mask.bin`, through `isLand`) was sampled on a
grid of two nautical miles; land cells that touch by a side make a landmass; each base was put on the nearest land
cell within twelve miles; and the shortest way over land between two bases was found over the grid, moving to any of
the eight cells around. It is the shortest line that stays on land, not a road: a fair figure in open country, and
too short over mountains (3.6, Kokoda). The builder's script (5.1) does the same on a finer grid.

Of the 236 bases, these stand on a landmass with another: the mainland of Asia 33 (Singapore and Hong Kong with it
at this grain), New Guinea 16, Australia 12, Honshu and Kyushu 12, the Americas 9, Borneo 8, Luzon 6, Bougainville 4,
Java 3, Sumatra 3, Mindanao 3, New Britain 3, Hokkaido 3, Celebes 3, and two each on Ceylon, Formosa, Leyte, the
North Island of New Zealand, Oahu, Okinawa, Timor and Viti Levu. Penang, Corregidor and Hainan's two bases stand
apart.

Direct, then by land, in nautical miles:

- **Malaya and Siam:** Singora to Kota Bharu 117 / 131. Kota Bharu to Kuantan 151 / 159. Kuantan to Singapore
  152 / 167. Kuantan to Port Swettenham 139 / 151. Port Swettenham to Singapore 175 / 190. Port Swettenham to Singora
  257 / 277 (Singora to the mainland opposite Penang 113, and on to Port Swettenham 174). Bangkok to Singora
  371 / 469. Bangkok to Mergui 132 / 150. Mergui to Victoria Point 147 / 161. Singora to Victoria Point 206 / 216.
- **Burma:** Bangkok to Moulmein 253 / 253, the last 99 of it from Raheng over the hills. Moulmein to Rangoon
  74 / 142. Mergui to Moulmein 250 / 275. Akyab to Rangoon 296 / 321. Akyab to Chittagong 140 / 147. Calcutta to
  Chittagong 212 / 260.
- **China:** Canton to Hong Kong 70 / 78, the frontier 15 from Kowloon. Amoy to Hong Kong 251 / 280.
- **Luzon:** Aparri to Vigan 89 / 92. Vigan to Lingayen 86 / 100. Lingayen to Manila 103 / 116. Lingayen to Subic
  Bay 78 / 76. Manila to Subic Bay 42 / 61. Legaspi to Manila 186 / 200. Mariveles to Manila 24 / 69, to Subic Bay
  26 / 25, to Lingayen 101 / 101.
- **Java:** Batavia to Tjilatjap 163 / 168. Surabaya to Tjilatjap 223 / 243. Batavia to Surabaya 356 / 375.
- **Sumatra:** Belawan to Padang 304 / 329. Padang to Palembang 287 / 310.
- **Borneo:** Balikpapan to Bandjermasin 191 / 203. Kuching to Pontianak 125 / 129. Jesselton to Sandakan 124 / 125.
  Jesselton to Miri 157 / 177. Sandakan to Tarakan 159 / 182. Balikpapan to Tarakan 273 / 308.
- **New Guinea:** Buna to Port Moresby 92 / 96. Buna to Salamaua 126 / 132. Lae to Salamaua 17 / 28. Finschhafen to
  Lae 53 / 52. Lae to Madang 116 / 125. Madang to Wewak 164 / 168. Aitape to Wewak 82 / 89. Aitape to Hollandia
  102 / 118. Hollandia to Wakde 110 / 117. Buna to Milne Bay 160 / 176. Milne Bay to Port Moresby 206 / 222.
- **Others:** Leyte to Ormoc 29 / 29. Naha to Nakagusuku Bay 14 / 18. Dili to Koepang 155 / 159. Cagayan to Davao
  105 / 108. Gasmata to Rabaul 166 / 170. Cape Gloucester to Gasmata 125 / 134. Buin to Kieta 39 / 36. Buin to
  Torokina 56 / 59. Kendari to Makassar 206 / 337. Colombo to Trincomalee 127 / 133. Keelung to Takao 174 / 183.

The places in that list that are not yet bases (Moulmein, Mariveles, Canton, the frontier, Raheng, Tanahgrogot,
Kragan, Merak, Kokoda, the mainland opposite Penang) were placed from memory, not from an opened page: their
distances are for the design's arithmetic only, and the builder's script gives the real ones.

## 4. The mechanisms

The whole of it in a paragraph. A few dozen **roads** in data each join two bases. An army is at a base, as it is
today, or it is a **column** on a road. A column that reaches an enemy's base becomes its side's men ashore there,
exactly as a landing does but with no beach to cross, and the fight is the one already built. A garrison that is
beaten **falls back** down a road to the next base of its side, where today it takes to the hills. One that has no
road, and that no ship can get to or whose supplies are running out, is **cut off**; and a cut-off garrison of an army willing to surrender **gives up** when it is
beaten, or its water is cut, or it has starved a month. An army not willing does as it does today: holds out,
starves, or is taken off. Nothing fights on a road in the first stage: the fights stay at the bases.

### 4.0 How it sits on the other two designs, and which rule wins

| Where they meet | What is built | What this design does to it |
| --- | --- | --- |
| A beaten garrison (bases 4.11, `FALLS`) | With country behind it, it loses the base and holds out inland | First it tries the road (4.4). With no road, an army willing to surrender that is cut off gives up (4.8). Otherwise as built. **This design wins**: the built rule becomes the last of three. |
| Dug in (bases 4.11, `DUG_IN`) | The side that holds while the other attacks is worth one and a half | Not against men who came by road, unless the holder is in prepared works (4.5). **This design wins** for men who came by road; the built rule stands for a landing and a crossing. |
| A base changes hands (`capture`) | Guns lost, half the stores, ships away or scuttled, aircraft lost | Used as it is for every change of hands here, a surrender among them. **The bases design wins.** |
| Men ashore and their supplies (bases 4.10, 4.12) | Fed over the beach | Men who came by road are fed over the road from the base behind them (4.6). No overlap. |
| Attack or hold (staff 3.4, `ai/ashore.ts`) | The staff decides, or the player orders, for men ashore and for a garrison | Unchanged, and it governs men who came by road and a column waiting to cross. **The staff's design wins.** |
| A formation's plan (staff 3.9, `ai/redeploy.ts`) | Moved by sea to its next station, twelve days ahead, unless its base is contested | By road where one joins the two, and never off a threatened base (1.4, 4.11). **This design wins** on both. |
| Aims and landings (staff 3.2, `ai/theatre.ts`) | Every aim is a landing | An army already on the landmass marches; a landing goes where it is planned and weighed as today (4.11). **The staff's design wins** wherever no road leads. |
| A contest's want of men (staff 3.4) | Met by sea | Met by road from the next base where there is one, before ships are asked for. |
| Giving men up (`takeOff`, `ai/runs.ts`) | Men ashore the staff gives up are brought off by night | Unchanged. Men who came by road and are given up march back instead. |
| The switches (staff 3.13) | "Troop moves" hands formations' moves to the staff | It covers marches too. No new switch. |

### 4.1 Roads

A road is one file of a new kind of data, `landRoutes` (5.1). It joins two bases and says how long it is, how much
of it is a foot track, how many rivers it crosses that an army can break the bridges of, whether a railway runs
beside it, and whether one end lies over water (a **crossing**). It has a path of points for the chart to draw and
for a column to be shown on.

A road is there for both sides, always. What changes is in the state: whether its bridges are **blown** (and by
whom), and which columns are on it.

Words used below. A road is **open** to a side at a base if the base at its other end is that side's and no enemy
column is on it. A **pocket** is all of a side's bases that open roads join to each other, with the columns between
them.

### 4.2 The march

**Who may march.** Formations of a garrison, from a base of their side, along any road from it. Men ashore on an
enemy's base who came there by road may go back along it. They go as one column, with the formations chosen; what
is not chosen stays.

**What it carries.** Supplies for `CARRIED_DAYS` (10) for its men, at the fight's own ration (`TONS_PER_MAN`), out
of the base's stock, or as much of that as the base has.

**Its pace**, in nautical miles a day. Where part of a road is track, those miles lie at the end the file names
(5.1), and the column walks them when it comes to them:

- On road, 15. On track, 7.
- Following an enemy who fell back along the road and blew it (4.4): 12 on road, for his rearguards, and a wait at
  the start of `RIVER_DAYS` (0.75) for each river. When the column has passed the whole road it is mended: the next
  column pays nothing.
- By rail, 120, on a road with a railway whose two ends are both the side's own and which is not blown: for moves
  behind the front, never for an advance.
- Out of supplies, half. (Rain slows a column from the second stage: 4.6.)

**Two columns on one road.** Going the same way, the one behind cannot pass: it follows. Meeting head on, the one
worth less in strength turns back to the base it left. One that was already falling back and has nowhere left to
turn gives up if its army surrenders (4.8), and is otherwise lost to its last man, with its share of prisoners
(4.9). In the second stage they fight where they meet (section 9).

**Orders on the road.** A column can be halted, sent on, or turned back to where it came from.

### 4.3 Arriving

- **At a base of its own side:** the men join the garrison and their supplies its stock.
- **At an enemy's base with no garrison:** it is taken (`capture`).
- **At an enemy's base that is held:** the column becomes its side's men ashore there, or joins them. There is no
  beach, so none of a landing's losses. The base's record of them says they came by road and from where
  (`byRoad`), which is how they are fed (4.6) and where they go back to. The enemy learns of them as he learns of a
  landing (`landingSeen`). From then on it is the built fight: the staff or the player has them attack or hold.
- **At a crossing:** the column stops at the water. It needs `CROSSING_DAYS` (5) to gather boats; then, unless it has
  been told to hold, it goes over in a day as one wave of a landing in boats (`putAshore`), taking the beach's fire.
  While it waits, the road is closed to the garrison and the base is that much nearer cut off (4.7). If its side
  already has men ashore there, later columns wait a day, not five. Once the base is taken the crossing is mended
  and costs nothing.

A garrison's own men cross to their own base freely over a **causeway** (Singapore), which is blown behind the
last of them. Over a crossing without one (Hong Kong's harbour, the channel to Corregidor) 2,000 men a day can be
ordered across (`BOATS_MEN`), and a beaten garrison cannot fall back that way at all.

### 4.4 Falling back

**Beaten.** On a day the enemy attacks, a garrison worth less than half of him is beaten (`FALLS`, as built). Then,
in this order:

1. If a road is open, it falls back along it. `LEFT_BEHIND` (0.15) of the men of each formation are lost at the
   base, the wounded and the stragglers (prisoners or dead: 4.9). The rest march as a column with what supplies
   they can carry. The base is the enemy's at once, by `capture`, with no survivors holding out inland.
2. If no road is open, and its army is willing to surrender and it is cut off, it gives up (4.8).
3. Otherwise as built: it holds out inland at the same base.

**Which road.** To a base where works are prepared for its side, if a road leads to one. Otherwise to the next
station of the larger part of its men, if that is at the end of a road. Otherwise to the base of its side with the
strongest garrison, and of two alike the nearer.

**What it breaks.** A garrison that leaves a base, beaten or ordered, blows the bridges of every road out of that
base. Whoever follows pays for them (4.2). The record is plain that this bought hours and days, not weeks (3.1,
3.5), and the figures say so.

**Ordered.** The player, or the staff by the one rule of 4.11, can march a whole garrison away before it is beaten.
Nothing is left behind but the stores it cannot carry. If the enemy is ashore there he has the base at once; if he
is not, the base stays its side's, empty, until someone walks in. A part of a garrison can be left as a rearguard:
it fights as the garrison, and falls back in its turn when beaten.

**Followed.** The staff of the side that took the base sends its men after a beaten enemy at once (4.11).

### 4.5 A position that can be turned

A garrison is dug in, worth one and a half times its men, when it holds and the enemy attacks (bases 4.11). That was
fitted to islands and beachheads, where there is no way round. An army that came by road has the country to go
round in, and the record of these campaigns is of lines left because they were turned, not stormed (Kampar and Muar
from the sea, the Bilin by the jungle: 3.1, 3.5).

So: **against men who came by road, a side that holds is dug in only if it holds prepared works.** The same holds
the other way when a garrison attacks men who came by road and hold. Men who crossed water to get there, from ships
or over a crossing, are met dug in as today.

This takes nothing from any fight the bases design fitted: Buna's defenders had works, and every other was a
landing.

### 4.6 Supply over the road

**First stage.** Men ashore who came by road, and a column on a road, draw each day from the base behind them, if
it is still their side's and no enemy column is between: as much as brings them to `KEEP_DAYS` (3) of supplies in
hand. A road carries all that is asked of it. What an army takes with a base it eats from then on: `capture` leaves
the taker half the stock, which is the "Churchill supplies" of Malaya.

A column or men ashore with nothing left go at half pace, fight as men out of supplies and starve at the built
rate (`STARVING`), as men ashore do today.

The base at the head of a road has to be stocked for the men who draw on it. Where the staff counts what a base
needs (`ai/theatre.ts`, the convoys), those men count as if they were its garrison.

**Second stage: tracks and rain.** A track carries little. What reaches men over a track in a day is
`TRACK_TON_MILES` (1,200) divided by the miles of track between them and the base, and never more than 40 tons.
Fitted to the Kokoda Track: about 6,000 men could be fed at Kokoda and could not at Ioribaiwa (3.6), on a track
length the builder must record before the figure is kept. The staff sends up a track no more men than it can feed
at the far end. And on a day of rain where the column is (`weatherAt(...).rain`), a road's pace is three quarters
and a track's a half. Aircraft dropping supplies on a track (Myola) are not in it.

### 4.7 Cut off

**Changed by the user on 23 December 2026.** As first built, a garrison was cut off when no road was open and no ship had called
for a week. In the measured wars that took in quiet bases that no ship had been sent to because they wanted for nothing. Asked whether to change
it, so that a garrison counts as cut off only if ships can't get through or its supplies are running out, and not merely because no
ship has called for a week, the user said: "Yes, change that rule."

A **pocket** is a base and every base open roads join to it. A garrison is **cut off** when no base in its pocket has had a ship of its side
enter or leave its port, or put men or stores ashore or take them off, in the last `BLOCKADED_DAYS` (7), counted from the day the
scenario opens; **and** one of these is so (`src/sim/land/cutOff.ts`):

1. **Ships can't get through** to any base of the pocket. For a base, that is any of:
   - in the last week, and since a ship last came, ships bound there with men, stores or oil were sunk (the last that carried any of
     it), or turned back by their staff or for a ship disabled, or stores the staff would have sent were held because the enemy's airfields shut every way
     (`shipStopped` in the base's state);
   - the staff holds a relief, a run by night or a move of troops there now by its own weighing (`state.plans`). One held by the player's order doesn't count;
   - nothing is on its way there, and the staff would hold a small supply convoy (a cargo ship and two destroyers) lying there for the day to come. That is its
     own weighing (`ai/risk.ts`) of the heavy ships and the aircraft it believes the enemy has within reach. It is what tells of a
     place nothing was sent to, as Wake was, and it says nothing of whether anything was wanted there.
2. **Its supplies are running out:** under `RUNNING_OUT_DAYS` (7) days of them are left at what the base uses, men, aircraft and the week's flying; or its
   water is cut (4.8). Seven days is the measure the staff already has for men in want of stores (`STORES_DAYS`, `ai/runs.ts`), and
   as long as the garrison has by then been without a ship.

The rule is the same for both sides and every base. The user's is the rule; what counts as a ship not getting through, the week kept from the first rule, the convoy
weighed and the seven days are Claude's calls. Ships lying in a harbour they cannot leave do not count as calling. A port that is lost, or pressed so that nothing is
done there (bases 4.12), sees no ships, so the count runs; but men or stores landed at a base being fought for, or run in by
night to men holding out, are a ship that came.

A column is of the pocket of the base it is going to, if that is its side's; if not, of the base it left, if that
still is; if neither, it is cut off. A beaten garrison holding out inland has no road and no port: it is a pocket of its own,
and its supplies are those it has with it.

This is the navy's lever, and the player's. A ship a week into a besieged port keeps its garrison from giving up
for thirst or hunger, at whatever that ship costs under the enemy's aircraft. Close the port, by aircraft, by ships
off it or by taking it, and the clock starts.

### 4.8 Giving up

Once a day, after the fight ashore (`dayOfSurrender`). A garrison, or a beaten garrison holding out inland, gives
up on the first day that all of this is so:

1. **Its army surrenders.** The practice of the navy of the larger part of its men, on that day, says
   `capitulates` (5.2). In the data that is every army in the game but Japan's, all war.
2. **There is someone to give up to.** The enemy's men are ashore at the base, or hold it, or wait at its crossing.
3. **It is cut off** (4.7).
4. **And it cannot go on**, which is any one of:
   - **Beaten.** It is worth less than half the enemy ashore there (`FALLS`, with the half for being out of
     supplies, as built) on a day he attacks; or it has already lost the base and holds out inland. This test is
     made on an islet too, where the built rule lets no one fall back.
   - **Thirst.** The base's file says its water lies outside the ground a garrison can hold (5.3). The enemy has
     been ashore there, worth at least a quarter of the garrison (`WATER_ODDS`), for `WATER_DAYS` (5) running: the
     water is cut. `THIRST_DAYS` (2) later the garrison gives up. If the enemy ashore falls under a quarter first,
     the count starts again.
   - **Hunger.** The base has had no supplies for `HUNGER_DAYS` (30) running.

A **column** falling back beaten gives up when it is cut off and the enemy holds the base it left.

An army that does not surrender does none of this. Beaten, it falls back by road if it can (Kokoda to Buna, Lae over
the mountains), and otherwise holds out as built, starves at the built rate, and is taken off if its staff sends
for it (Guadalcanal, Kiska). Its water cut, it fights as a force out of supplies and loses men as one that starves.

Why these three and no others. They are the circumstances the user named, and each is the plain cause in the record
of one or more of the surrenders of 3.7: beaten for the small garrisons, Java and Corregidor; thirst for Hong Kong
and Singapore; hunger for Bataan. Being cut off is the hopelessness, and the navy can lift it.

### 4.9 What becomes of the men, the guns, the stores, the ships and the aircraft

- **The men.** All of a garrison that gives up are prisoners, and its formations are gone. Both sides are told,
  with the reasons: "The garrison of Singapore has surrendered: 61,000 men. It was cut off (no ship since 5
  February), and its water was cut on the 13th." The state keeps a count of each side's men taken.
- **Prisoners are counted at three moments and no others:** a surrender (all of them); men left behind when a
  beaten garrison falls back; and a force destroyed to its last man. At the second and third the share taken alive
  is the army's `prisoners` (5.2): all of them for an army that surrenders, one in a hundred for Japan's until 1944,
  eight in a hundred from April 1945. The rest are dead. It is bookkeeping: for the score a prisoner is a man lost.
- **The base** goes to the enemy by `capture`, as built, and his men ashore, or his column at the crossing, are its
  garrison.
- **Guns:** lost with the base, as built. Percival had Singapore's heavy guns destroyed (3.1).
- **Stores and oil:** half lost, as built.
- **Ships in port:** they get away or are scuttled, as built. Java's were (3.4).
- **Aircraft:** those still there are lost, as built. The staff's own moves of air units (staff 3.13) are what flies
  them out in time.

### 4.10 What ships and aircraft can do for an army, and to it

| | What | Stage |
| --- | --- | --- |
| For it | Land it at the head of a road, and stock the base it draws on | built; the staff counts the men (4.6) in stage 1 |
| For it | Fire on the enemy at a base on the coast, from ships and from the air | built (`hourOfSupport`, the `men` target), and it helps men who came by road as it helps a landing |
| For it | Land behind the enemy, at the base his road runs back to | built (`Land`). It closes his road: he can no longer fall back, and his pocket may be cut off. This is Kampar, Muar and Ormoc in this game's terms |
| For it | Keep a besieged garrison from being cut off: one ship in or out in the week, or a way kept open and stores in hand | stage 1 (`lastShip`) |
| For it | Take a garrison off before the enemy is as strong ashore as it is | built (`FormTaskForce` with troops; refused once the base is pressed) |
| For it | Take off men ashore the staff has given up, by night | built (`takeOff`, the runs) |
| For it | Take off a pressed garrison in boats, and the staff sending for one | stage 3 |
| To it | Sink its transports and the ships that feed the base behind it | built |
| To it | Bomb and shell its men at a base, and the dumps of the base it draws on | built (the `men` and `dumps` targets) |
| To it | Close the port behind a garrison, so that it is cut off | stage 1 |
| To it | Strike a column on the road from the air; fire on one from ships where the road runs by the sea; each slowing it and cutting what the road carries that day | stage 3 |
| To it | Guns across a crossing shelling the base (Bataan on Corregidor) | stage 3 |

In the first stage a column on a road cannot be touched from the sea or the air. It is a known gap, and the first
thing the later stages close.

### 4.11 What the staff does by itself

All of it under the switch that exists, "Troop moves" (`troopMoves`), and each as a plan the player can hold or let
go in "The staff's plans" (two new kinds, `fallBack` and `march`). The staff sees the enemy as it does today,
through what it believes of his garrisons and his men ashore (`ai/estimate.ts`); it draws no random numbers.

1. **Marches on the next aim.** Where a road leads from a base the side holds to an enemy's base on its list of
   aims (`aims`, any date), the men there march on it when their strength is at least one and a half times what
   the staff believes holds it (`ATTACK_FOR_EACH`, the measure already used for men ashore; not the two and a half
   of a landing, since a march can be fed, added to and turned back). They go no sooner than the aim's date less
   the twelve days of `LEAD_SECONDS` and less the days the march takes. What the base itself needs stays behind.
2. **Follows a beaten enemy at once.** When the enemy falls back along a road to a base on the list, the men who
   beat him follow, whatever the date and whatever the odds. Arrived, they are fresh, and the built rule has fresh
   men attack; after that the built rule decides.
3. **Does not land where it is marching.** No landing is planned on an aim a column is marching on. A formation
   whose plan names that aim, and which is overseas, is shipped as a troop move to the nearest port its side holds
   behind the army, and follows by road. A landing planned on a base no column is marching on goes as today; if it
   cannot go (not the men, not the lift, or weighed and held) and a road leads to the aim from a base the side
   holds, the men are shipped to the head of the road and march.
4. **Sends men to a fight by road.** A contest's want of men is met from the next base by road before ships are
   asked for.
5. **Moves by road and rail.** A formation's planned move between two bases a road joins goes by it.
6. **Leaves no one's retreat to history.** A plan never takes a formation from a base the enemy is ashore at, or is
   marching on, or can reach by road from a base he has taken (1.4).
7. **Falls back on its works.** When the enemy has taken a base one road away, or is ashore there, or is ashore
   here, and the garrison is worth less than one and a half times what the staff believes of him (`CONFIDENT`),
   and a road is open to a base with works prepared for its side, the whole garrison is marched there. This is War
   Plan Orange as a rule: it makes Manila an open city and Bataan a siege. It does nothing where no works are in
   reach, which is nearly everywhere.
8. **Gives up men it cannot keep.** As built, for men ashore (`takeOff`); those who came by road march back.

Taking a cut-off garrison off by sea without being told is the third stage. Until then the player does it.

### 4.12 What the player orders and sees

Built and checked on the globe first, then on the flat chart (CLAUDE.md).

**Orders.**

- **March.** In a base's panel, on its Garrison tab, a block "By land" lists each base a road leads to: its name,
  whose it is, the miles, the days at the pace of the day, and "bridges blown" where they are. A "March" button on a
  row opens the formations to tick and shows what will be left. With every formation ticked the button reads
  "Withdraw", and says that the base will be given up. Where no road leads anywhere the block says "No road from
  here" and stays its size; a row whose march cannot be ordered is dimmed in its place, with the reason (a switch
  never moves what is round it).
- **A column.** Picked on the chart, its panel has its formations and men, its supplies in days, where it is going
  and when it will be there, and what holds it up. Three buttons, always there, dimmed when they do not apply:
  Halt, Go on, Turn back.
- **At a crossing and at a base,** the built Attack, Hold and Leave to the staff (`SetLandOrders`) govern a column
  waiting to cross as they govern men ashore.
- **Nothing orders a surrender** (1.3).

**What is seen.**

- **A layer, "Land routes",** in the chart's "Show on the chart" list with the others, drawn under forces and
  flags: a road as a thin line along its path, a track dashed, a blown road with a break mark at the base it was
  blown from, a crossing as a short gap. On the globe at every zoom at which bases are named; on the flat chart
  the same.
- **Columns.** The player's own, as a marker at their place on the road with the flag and the men, moving a day at
  a time. The enemy's only when seen: within `SEEN_NMI` (10) of one of the player's bases or columns, and when they
  arrive at one of his bases. From the third stage, searching aircraft sight them as they sight ships. The view
  (`view.ts`) gives the interface no column the side has not seen.
- **In a base's panel,** on the Garrison tab, one line each, always in its place and blank when it has nothing to
  say: "Cut off: ships can't get through. None for 9 days." or "Cut off: 4 days of supplies, no ship for 9 days."; "Water cut since 13 February"; "No supplies for 12 days". Each
  with its "Why?" as the fight's lines have.
- **Messages,** in the alerts' group "Bases and landings": a column has arrived before a base; a garrison has
  fallen back and where to; bridges blown; a base's water cut; a garrison has surrendered, with the count and the
  reasons.
- **In "The staff's plans",** a march or a fall back the staff means to make, with its reasons and its Hold and Go.

### 4.13 The constants

| Constant | Value | From |
| --- | --- | --- |
| `ROAD_NMI_A_DAY` | 15 | Judgement: a day's march kept up for weeks. The record's best paces against a beaten enemy are 14 (3.9). |
| `PURSUIT_NMI_A_DAY` | 12 | **Fitted**, with the next, to Lingayen to Manila, December 1941: 116 miles and two rivers in 11 days. |
| `RIVER_DAYS` | 0.75 | Judgement: between the six hours of the Gemencheh bridge and the "ten days at most" claimed for the Sittang; "over a hundred bridges … did little to delay" (3.1, 3.5). |
| `TRACK_NMI_A_DAY` | 7 | Judgement. To be checked on Buna to Kokoda (eight days, 21 to 29 July 1942) once that track's length is recorded. |
| `RAIL_NMI_A_DAY` | 120 | Judgement. Own ground only. |
| `CARRIED_DAYS` | 10 | Judgement. |
| `KEEP_DAYS` | 3 | Judgement. |
| `LEFT_BEHIND` | 0.15 | Judgement, between Malaya (37 per cent of the army lost on the mainland over four retreats: 11 per cent each) and the Sittang (60 per cent in one). |
| `CROSSING_DAYS` | 5 | **Fitted** to Hong Kong: mainland cleared 13 December, island assaulted the 18th. Singapore's eight days are held out. |
| `BOATS_MEN` | 2,000 a day | Judgement: Hong Kong's mainland brigade crossed in two nights. |
| `WATER_DAYS` | 5 | **Fitted** to Hong Kong: ashore on the island the 18th, water failing the 23rd. |
| `THIRST_DAYS` | 2 | **Fitted** to Hong Kong: the 23rd to the 25th. |
| `WATER_ODDS` | 0.25 | Judgement: under a quarter of the garrison's strength is a raid, not an army across its catchment. At Singapore the attackers were 30,000 to 85,000 in men. |
| `BLOCKADED_DAYS` | 7 | Judgement. |
| `HUNGER_DAYS` | 30 | Judgement. Bataan is the one case, and is held out (7.2). |
| `CONFIDENT` | 1.5 | The staff's own `ATTACK_FOR_EACH`, turned round. |
| `SEEN_NMI` | 10 | Judgement: patrols. |
| `TRACK_TON_MILES`, the most a track carries | 1,200, 40 tons | **Fitted** to Kokoda, second stage, on a length still to be recorded. |
| Wet-day pace | road ×0.75, track ×0.5 | Judgement, second stage. |
| `FALLS`, `UNSUPPLIED`, `STARVING`, `TONS_PER_MAN`, `DUG_IN`, `PREPARED` | as built | Bases 4.11. Not changed. |

## 5. The data to add

The user's rule holds: "Keep any data historical that can be, and only generate where we don't have data." Every
file names its sources, and `doc/data/sources.md` gains a part on how the roads were made. No file holds a date on
which anything is to happen, or an outcome: a road is a road, a practice is what an army's code was, and a base's
water is where its water came from.

### 5.1 Roads: `src/data/landRoutes/<first>--<second>.json`

One file a road, named for its two bases in name order.

```ts
/** A way over land between two bases (`doc/overland-design.md`, 4.1). The same for either side. */
export const landRouteSchema = z.strictObject({
  /** The two bases, in name order. */
  between: z.tuple([id, id]),
  /** Its length, in nautical miles. */
  nmi: z.number().positive(),
  /** The line it follows from the first base to the second: for the chart, and for a column's place on it. */
  path: z.array(position).min(2),
  /** So many of its miles are a foot track, and the end they lie at. With no end named, all of it is track. */
  track: z.strictObject({ nmi: z.number().positive(), at: id.optional() }).optional(),
  /** The rivers on it whose bridges or ferries an army falling back can break. Left out, none. */
  rivers: z.number().int().positive().optional(),
  /** A railway runs with it. */
  rail: z.literal(true).optional(),
  /** The end that lies over water, and whether a causeway joined it. */
  crossing: z.strictObject({ to: id, causeway: z.literal(true).optional() }).optional(),
  /** Whether its length, track and rivers were read on an opened page or map, or worked out from the land mask. */
  fix: z.enum(['generated', 'recorded']),
  ...sourced,
})
```

**How a file is made.** A new script, `scripts/buildLandRoutes.ts`, in the manner of `scripts/buildGround.ts`: given
two bases it finds the shortest way over the land mask between them (3.10, on a grid of half a mile or finer),
thins it to a path of a few dozen points, and stamps `path` and `nmi` with `fix: 'generated'`. It never decides
*which* bases are joined: that is the list below, each pair there because the record has an army going that way, or
a road or railway known to have run there. Where an opened page gives the road's length, its track, or its rivers,
the builder writes those in and marks the file `recorded`; the path stays the mask's. A mountain track's length must
be recorded: the mask halves it (3.6).

**A road is listed only between neighbours.** If the way from one base to another passes a third, there are two
roads, not three.

**Three stand-ins, to be said in the files' notes.** Penang stands for north-west Malaya: its garrison is the
division that fought at Jitra, and the road runs to the mainland opposite, with no crossing. Port Swettenham stands
for Kuala Lumpur, 25 miles inland. Tjilatjap stands for the Dutch army's last ground on Java, which was Bandung.

**The first stage's roads.** Miles are by the mask (3.10) and are replaced by the script's. Rivers named are on an
opened page; a count with no name is to be found by the builder or left out.

| Road | Miles | Way | Rivers | Crossing | Why it is there |
| --- | --- | --- | --- | --- | --- |
| `bangkok--moulmein` | 253 | the last 99 a track (the Kawkareik pass) | | | The 55th and 33rd Divisions' way into Burma |
| `bangkok--singora` | 469 | road, rail | | | The way down from Siam for the Imperial Guards, stationed at Bangkok |
| `kota-bharu--kuantan` | 159 | track | | | The east coast: Kuantan's day in its base file is 31 December |
| `kota-bharu--singora` | 131 | road | | | Patani lies between |
| `kuantan--port-swettenham` | 151 | road | | | |
| `kuantan--singapore` | 167 | road | | Singapore, causeway | Endau and Mersing lie on it |
| `penang--port-swettenham` | 174 | road, rail | 2 (the Slim; one more) | | The trunk road: Kampar, the Slim River |
| `penang--singora` | 113 | road, rail | | | Jitra |
| `port-swettenham--singapore` | 190 | road, rail | 1 (the Muar) | Singapore, causeway | Gemas, Muar, Johore |
| `mergui--moulmein` | 275 | track | | | Tenasserim; Tavoy lies between |
| `mergui--victoria-point` | 161 | track | | | |
| `moulmein--rangoon` | 142 | road, rail | 3 (the Salween, the Bilin, the Sittang) | | |
| `akyab--rangoon` | 321 | track | | | Stands for the army's way out of Burma to India, which ran inland |
| `canton--hong-kong` | 78 | road | 1 (the Sham Chun) | Hong Kong | |
| `aparri--vigan` | 92 | road | | | The first landings' way south |
| `bataan--corregidor` | 2 | | | Corregidor | All water |
| `bataan--lingayen` | 101 | road | 1 (the Agno) | | The northern army's way into Bataan |
| `bataan--manila` | 69 | road | 1 (the bridges at Calumpit) | | |
| `bataan--subic-bay` | 25 | road | | | |
| `legaspi--manila` | 200 | road, rail | | | The 16th Division's way |
| `lingayen--manila` | 116 | road, rail | 2 (the Agno; the bridges at Calumpit) | | |
| `lingayen--subic-bay` | 76 | track | | | |
| `lingayen--vigan` | 100 | road | | | |
| `batavia--surabaya` | 375 | road, rail | 2 | | |
| `batavia--tjilatjap` | 168 | road, rail | 1 | | |
| `surabaya--tjilatjap` | 243 | road, rail | 1 (the Solo) | | |
| `balikpapan--bandjermasin` | 203 | about half a track | | | The Land Drive Unit |
| `belawan--padang` | 329 | road | | | |
| `padang--palembang` | 310 | road | 2 | | The rivers in flood, March 1942 |
| `cagayan--davao` | 108 | road | | | |
| `dili--koepang` | 159 | track | | | |

A way from the Kra isthmus to Victoria Point (the mask gives Singora to Victoria Point 216 miles) is left for the
builder to settle from an opened source: Victoria Point was taken on 9 December by the base file's `owners`, and how
is not on a page read here.

**Later stages' roads** (section 9): New Guinea's (`buna--port-moresby`, a track whose length must be recorded;
`buna--salamaua`, `lae--salamaua`, `finschhafen--lae`, `lae--madang`, `madang--wewak`, `aitape--wewak`,
`aitape--hollandia`); `leyte--ormoc`; `naha--nakagusuku-bay`; Borneo's others; `akyab--chittagong` and
`calcutta--chittagong`; New Britain's and Bougainville's; and railways behind the fronts in Japan, Formosa,
Australia, India and Ceylon, for moves only.

### 5.2 Willingness to surrender: `src/data/surrenderPractice/<navy>-<from>.json`

The shape of `nightFighting` and `shippingPractice`: a navy's practice on a day is its latest entry on or before
it. It is by navy because that is how the game knows whose a formation is; it speaks of the navy's army and its
marines and landing forces alike (the Imperial Navy "issued no equivalent" code and expected the same: 3.7).

```ts
/** Whether an army's commanders gave up a force that was cut off and could not go on, from a day (4.8, 4.9). */
export const surrenderPracticeSchema = z.strictObject({
  navy,
  /** The day it held from. */
  from: date,
  /** Whether a commander of it would surrender his force. */
  capitulates: z.boolean(),
  /** The share taken alive of men it left behind, or of a force of it destroyed. */
  prisoners: z.number().min(0).max(1),
  ...sourced,
})
```

| File | `capitulates` | `prisoners` | From |
| --- | --- | --- | --- |
| `australia-1941` | true | 1 | Rabaul, Ambon, Timor, Singapore (3.7) |
| `britain-1941` | true | 1 | Hong Kong, Singapore (3.7). Indian and Malayan formations are in this navy's files |
| `japan-1941` | false | 0.01 | The *Senjinkun* of 8 January 1941 and what went with it (3.7). **Fitted** to Tarawa (0.5%), Attu (1.2%), Roi-Namur (1.5%) and Iwo Jima (1.0%) |
| `japan-1944-06` | false | 0.03 | Saipan: 1,700 of about 30,000, about half of them Korean workers. One battle; **judgement** that it marks a change and not a chance |
| `japan-1945-04` | false | 0.08 | Okinawa: 11,250 less 3,581 labourers, of a force that 12 per cent makes about 94,000 |
| `netherlands-1941` | true | 1 | Java, Ambon (3.7) |
| `newZealand-1941` | true | 1 | **Judgement**: no case on a page read; as Britain's |
| `unitedStates-1941` | true | 1 | Guam, Wake, Bataan, Corregidor (3.7). The Philippine Army is in this navy's files |

Every navy with a ground unit has an entry from the war's opening. Each file's `sources` are the pages of section
16 that its figures were seen on, opened again by whoever writes it.

What is not in it, on purpose: no degree of willingness between armies that surrender. The record read gives no
ground to say a Dutch commander gave up sooner than an American one in the same case.

### 5.3 A base's water

One optional field on a base's file, beside `ground`:

```ts
/** Where its water came from, where the record says the enemy could take it: outside the ground a garrison holds. */
water: z.enum(['outside']).optional(),
```

Set on two bases, each with its source in the file: **Singapore** ("much of the water for the island was drawn
from reservoirs on the mainland"; the island's own were taken or broken by 14 February) and **Hong Kong** ("the
main water reservoirs now controlled by the IJA", 23 December). No base is given it by a rule or a guess; a base
without it can be thirsted out only by starving it.

### 5.4 Three bases

Each is an ordinary base file, with every field sourced by the builder from pages opened for it; nothing below is
to be copied into data from this document.

| Base | What the pages read here say | What the builder must source |
| --- | --- | --- |
| `bataan` (Mariveles) | The Allies' until 9 April 1942. The army fell back on it under a plan older than the war, and held lines across the peninsula for three months | Its position and port; its works (`ground.prepared` for `unitedStates`: the plan and the lines; L. Morton, *The Fall of the Philippines*, is the place to look, not opened here); the day it was retaken; its field |
| `canton` | Japanese from 21 October 1938; the 38th Division gathered north of the Sham Chun | Its position, port and field |
| `moulmein` | The Allies' until 31 January 1942; a brigade's garrison; the Salween behind it | Its position, port and field; the day it was retaken, if before the war's end |

### 5.5 Formations' stations to change

- The Philippine Army's divisions and the Philippine Division: the station of 27 December 1941 named `corregidor`
  becomes `bataan`. The Harbor Defenses and the 4th Marines stay on Corregidor, where they were.
- `ija-38th-division`: the first station `amoy` becomes `canton`; its note already says why.
- `17th-indian-division`: its first station, 16 January 1942, becomes `moulmein`, then `rangoon`: it stood in
  Tenasserim, not in the city (3.5).
- Nothing else. Under 1.4 the dates on the British, Indian and American stations stop driving retreats; the
  stations stay as where each formation falls back to.

### 5.6 The war's opening

The scenario of 8 December 1941 gains opening columns beside its opening men ashore (staff 3.12): a list
`marches`, each a road, the base marched from, the miles done, and the formations. One entry: the 38th Division on
`canton--hong-kong`, 15 miles short of the water, where it crossed the Sham Chun that morning (3.3). The 5th
Division is already stationed at Singora on the day, and the Takumi Detachment is already ashore at Kota Bharu.

### 5.7 The rules the data tests check

Rules every entry follows, never a list of entries (CLAUDE.md):

- A road's two ends are bases, different, in name order, and the file is named for them; no pair has two files.
- `nmi` is not less than the straight distance between the ends; a track's miles are not more than `nmi`; a track
  with an end names one of the two.
- A crossing names one of the two ends.
- Every point of `path` is on land by the mask or within two miles of it, but for the last five miles before a
  crossing; the path starts and ends within twelve miles of its bases.
- A `generated` road's `nmi` is its path's length; a `recorded` one names a source for each of length, track and
  rivers that differs from the script's.
- Every navy that has a ground unit has a `surrenderPractice` entry from the war's opening, and no navy has two
  from one day.
- A base with `water` names a source for it in its notes.

## 6. Seams and files

Names are as on `bases-build` at `ae3f6437`; the builder checks each against what was merged.

| File | Change |
| --- | --- |
| `src/sim/data/schema.ts` | `landRouteSchema`, `surrenderPracticeSchema`, a base's `water`, the scenario's `marches`; `GameData` gains `landRoutes` and `surrenderPractice`, in name order |
| `src/sim/data/assemble.ts`, `check.ts`, `vite.config.ts` | The two new kinds; the rules of 5.7 |
| `scripts/buildLandRoutes.ts` (new) | 5.1 |
| `src/sim/state.ts` | `SimState.marches: March[]`; `SimState.roads: Record<string, { blown?: { by: Side; at: SimTime } }>`, holding only roads with something to say; `SimState.prisoners: Record<Side, number>`; `BaseState.lastShip?: Partial<Record<Side, SimTime>>`; `BaseState.waterCut?` and `noSupplies?` (the day each began); `ashore.byRoad?: string` (the base they came from); `STATE_FORMAT` raised |
| `src/sim/land/roads.ts` (new) | Pure helpers over the data and the state: roads from a base, open roads, pockets, whether cut off, a column's place on its path |
| `src/sim/land/march.ts` (new) | `startMarch`, `turnMarch`, `dayOfMarches` (pace, blown roads, meeting, arriving, the crossing), the road's supply (4.6) |
| `src/sim/land/invasion.ts` | In `dayOfLand`, the one branch where a beaten garrison is handed to `capture` with survivors becomes the three of 4.4. In `fightOf`, `dug` is false against men who came by road unless there are works (4.5). `putAshore` is used for the crossing as it is |
| `src/sim/land/surrender.ts` (new) | `dayOfSurrender` (4.8), `giveUp` (4.9), the count of prisoners at its three moments |
| `src/sim/logistics/convoy.ts`, `supply.ts`, `land/invasion.ts` | Wherever a ship enters or leaves a port, lands or embarks: set the base's `lastShip`. The cut water counts as no supplies for an army that does not surrender |
| `src/sim/step.ts` | Daily, in this order: `dayOfSupply`, `dayOfOrdersAshore`, **`dayOfMarches`**, `dayOfLand`, **`dayOfSurrender`**, `dayOfEstimates`, and the rest as they are. `dayOfTheatre` calls the staff's new day |
| `src/sim/command.ts` | Two commands, in name order: `March { base: string; to: string; units?: string[] }` (left out, the whole garrison) and `TurnMarch { marchId: number; order: 'back' \| 'halt' \| 'on' }`. `SetLandOrders` also governs a column waiting at that base's crossing |
| `src/sim/ai/overland.ts` (new) | 4.11, rules 1, 2, 4, 7 and 8 |
| `src/sim/ai/redeploy.ts` | Rules 5 and 6: by road where joined; never off a threatened base |
| `src/sim/ai/theatre.ts` | Rule 3: no landing on an aim being marched on; the base at a road's head counts the men it feeds |
| `src/sim/ai/plans.ts` | `PLAN_KINDS` gains `fallBack` and `march`, in name order |
| `src/sim/ai/estimate.ts` | A column that arrives is learnt of as a landing is; a garrison that falls back or gives up is learnt of as a base that fell |
| `src/sim/detect/messages.ts` | `MESSAGE_KINDS` gains, in name order: `bridgesBlown`, `columnArrived`, `garrisonFellBack`, `garrisonSurrendered`, `waterCut` |
| `src/sim/view.ts` | Roads (the data, and what the side knows of blown ones); the side's columns in full and the enemy's it has seen; on a base, cut off or not and why, water, days without supplies, and whether the men ashore came by road |
| `src/sim/war/score.ts` | Prisoners as men lost (1.5) |
| `src/ui/` | The layer, columns and their panel, the "By land" block, the three lines, the messages (4.12). The globe first |
| `scripts/marchBench.ts` (new), `src/sim/land/testMarches.ts` (new) | Section 7's cases run through the rules without a war, in the manner of `scripts/fightBench.ts`: fitted and held out, predicted against recorded |
| `doc/simulation/land.md`, `doc/ai.md`, `doc/interface.md`, `doc/help.md`, `doc/data/sources.md`, `doc/verification.md`, `doc/build-order.md` | As built, by the builder |

A column, in the state:

```ts
interface March {
  id: number
  side: Side
  /** The road, and the bases it left and is going to. */
  road: string
  from: string
  to: string
  troops: Troops[]
  suppliesTons: number
  /** Miles done from `from`. */
  doneNmi: number
  began: SimTime
  /** Stopped until then: rivers to bridge, or boats to gather at a crossing. */
  heldUntil?: SimTime
  /** Halted by order. */
  halted?: true
  /** Falling back beaten: it gives up if cut off (4.8). */
  beaten?: true
  /** Attack or hold at a crossing, as `LandForce.ordered`. */
  ordered?: boolean
}
```

The simulation stays pure and deterministic: nothing here draws a random number but the beach fire of a crossing,
which is `putAshore`'s own draw from the `land` stream.

## 7. The rules worked by hand, against the recorded days

What was assumed. The data as on `bases-build` at `ae3f6437`, with the stations of 5.5: a formation's strength is
its men times its `quality`. Landings come on history's days (the sea is not predicted here). The fight's daily
luck is at its middle. Japan's fire from the air is at its most (a quarter more, `SUPPORT_MOST`) and the Allies
have none. Attacks are kept up. Ground and its pace are each base's as built: open 2.5 per cent a day, broken 1.25.

Two cases had constants fitted to them, and four did not.

### 7.1 Luzon to Manila (fitted: the pace of pursuit)

- 22 December: the 48th Division (15,000) lands at Lingayen. Its garrison, two Philippine divisions, is 15,000
  men worth 6,000: less than half the division from the first day, so it is beaten the day it is attacked, the
  23rd. (Recorded: ashore the 22nd, ten miles inland the 23rd.) It loses about 470 men that day, leaves 2,180
  behind, and 12,350 fall back on Bataan's works, 101 miles: there on the 30th. (If the staff's rule 7 moves it
  first it goes a day sooner and whole; the days after are the same.)
- 24 December: Manila's garrison (40,233 men worth 22,233) is not worth one and a half times the 15,000 it believes
  are at Lingayen, one road away, and a road leads to works. It marches for Bataan, 69 miles: there on the 29th.
  (Recorded: the plan ordered on the 24th, complete on 6 January.)
- The 48th follows the road to Manila: 116 miles at 12, and two rivers, 11.2 days. **Manila, empty, is taken on 3
  January.** (Recorded 2 January.) This is the fit.

### 7.2 Bataan and Corregidor (held out)

- Bataan holds about 60,000 men worth 30,200, in works. The 65th Brigade and the 16th Division (19,200) come up
  between 9 and 14 January and attack; against works worth three times they lose 1,130 a day, and the staff's
  built rule breaks the attack off in two days. (Recorded: the first attack failed and was stopped on 8 February.)
- Bataan is cut off from the first week of January. If it holds the two months' food the record gives it, that is
  gone about 1 March; from then its men are worth half and starve at the built rate. Thirty days on, **Bataan gives
  up on 31 March**, with about 54,000 men. (Recorded 9 April, with 72,000 to 78,000 of 80,000; the data's
  formations there are 60,000.) Nine days early.
- How much food Bataan holds is not given by any rule here: it is whatever the men carried in and the ships and
  barges brought from Manila before it fell. The two months are the record's, assumed. With one month it gives up
  on 1 March; with three, on 30 April.
- Corregidor: 6,825 men in works on an islet. The Japanese gather boats for five days, cross about 5 April, and
  outnumber it more than two to one. Cut off and beaten, **it gives up about 6 April**. (Recorded 6 May.) A month
  early, and the reason is known: the month was spent beating down its batteries with guns across the channel, and
  neither those guns nor the island's fire on boats is in the first stage (4.10).

### 7.3 Hong Kong (fitted: the crossing, the water, the thirst)

- 8 December: the 38th Division (14,000) is 15 miles from the water. It is there on the 9th. (Recorded: the
  mainland was cleared on the 13th.) The four days are the Gin Drinkers' Line, which the base has no part for.
- Five days for boats: it crosses on the 14th (recorded the 18th), losing about 440 to the beach.
- Ashore at 13,560 against a garrison of 14,564, far over a quarter. Cut off since the 15th. Five days: the water
  is cut on the 19th (recorded the 23rd). Two more: **Hong Kong gives up on 21 December.** (Recorded the 25th.)
- In the week ashore Japan loses about 2,350 with the crossing (recorded 2,754) and the garrison about 1,480
  (recorded 3,640 killed, missing and wounded); 13,080 are prisoners (recorded 10,947).

The three clocks were set from this case, so what it checks is only that they add up; the four days it is early
are all on the mainland.

### 7.4 Malaya and Singapore (held out)

- 8 December: the 5th Division (15,000) leaves Singora for the north-west (Penang's base), 113 miles: there on the
  15th. (Recorded: at Jitra on the 11th, half way.)
- The 11th Indian Division (13,000 men worth 7,800) is not dug in against men who came by road. On broken ground
  it loses 234 men a day and the Japanese 98. On the fourth day it is worth less than half of them:
  **the north-west is lost on 19 December.** (Recorded: Penang abandoned on the 17th; the data's day is the 19th.)
  It leaves 1,810 behind and 10,250 fall back on Port Swettenham, 174 miles, blowing the rivers.
- The Japanese follow at 12 with two rivers: there on 4 January. With the brigade already there the defence is
  14,250 men worth 9,350, on open ground. Against the 5th Division alone it is beaten on the twelfth day:
  **Port Swettenham falls on 16 January.** (Recorded: Kuala Lumpur entered on the 11th.) If the Imperial Guards
  have come down the railway and joined, it is beaten the day they arrive, about the 5th.
- 7,600 fall back on Singapore, 190 miles, and blow the causeway. The Japanese are **at the strait on 2
  February** (recorded 31 January), and **cross on the 7th** (recorded the 8th).
- On the island are the 8th Australian Division, the fortress troops, the 18th Division landed on 29 January, and
  what came back: 52,000 to 62,000 men worth 44,500 to 50,500. With the Guards and the 18th Division brought up, as
  the staff's rules 3 and 4 have them, 40,000 Japanese cross for about 1,400 lost. That is well over a quarter of
  the garrison. The last ship was the convoy of 29 January, so the island is cut off from 5 February.
- The water is cut on the 12th (recorded: failing on the 13th and 14th). **Singapore gives up on 14 February**,
  with 48,000 to 58,000 men. (Recorded 15 February, with 80,000 of 85,000; the data's formations in Malaya are
  71,000 men for the record's 135,000 or so.)
- With the Guards at Port Swettenham early, every day after is eleven days sooner, and Singapore then gives up on 5
  February, the day it is cut off. So: **between 5 and 14 February.**
- With the 5th Division alone across, it is under a quarter of the garrison and nothing follows: Singapore holds.
  The record's army crossed with three divisions. And if a ship reaches Singapore each week, it is never cut off.
- Kota Bharu is not cured. The Takumi Detachment came from the sea, so its 5,300 meet 3,600 dug in, and it is the
  stalemate the bases' measurements found, until more men land or the road behind the brigade is closed. (Recorded:
  taken in a day.)

### 7.5 Burma to Rangoon (held out)

- By rule 1 the 55th Division leaves Bangkok on 25 December: 154 miles of road and 99 of track, 24 days. It is
  before Moulmein on 18 January. (Recorded: at Mae Sot on the 17th, over the pass on the 22nd.)
- The 17th Indian Division (14,000 worth 8,400) is not dug in. Against the 55th alone (13,000) it is beaten on the
  fourteenth day: **Moulmein falls on 1 February.** (Recorded 31 January.)
- 7,260 fall back on Rangoon, 142 miles. The 33rd Division has joined; 24,300 follow at 12 with three rivers,
  14 days: **before Rangoon on 15 February.** The garrison is then 10,350 in strength, less than half of them:
  **Rangoon falls on 16 February.** (Recorded: given up on 7 March, entered on the 8th.) Three weeks early.
- Why. The record has three stands between the two (the Bilin for five days, the Sittang for four, Pegu for four)
  and a pause of ten days before the last. The network has no place between Moulmein and Rangoon for a stand, and
  a river costs three quarters of a day. This is the largest miss, and it runs in Japan's favour.

### 7.6 Java (held out)

- 1 March: the 2nd Division (13,755) lands at Batavia and the 48th (15,000) at Surabaya, on the bases themselves,
  as the data has them. (Recorded: 57 and 78 miles away, at Merak and Kragan.) Each garrison is worth less than half
  its attackers from the start (6,250 and 3,125): **Batavia and Surabaya fall on 2 March.** (Recorded 5 and 8
  March: the days of the march the data leaves out.)
- Both garrisons fall back on Tjilatjap, 168 and 243 miles: eleven and sixteen days on the road.
- If the last Allied ship leaves Tjilatjap on 1 March, as the record has it, the whole of Java is one pocket with
  no ship for a week on the 8th: cut off. The two columns are beaten, cut off, and the enemy holds the bases they
  left: **Java's field army gives up on 8 March**, about 18,000 men. (Recorded 8 March, formally the 12th; 82,618
  prisoners, with garrison troops, militia and airmen the data does not carry.)
- Tjilatjap's own garrison is beaten the day the 2nd Division reaches it, the 17th, and gives up then. (Recorded:
  entered on the 8th.)

### 7.7 The predictions together

| Event | By the rules | Recorded | Days off | |
| --- | --- | --- | --- | --- |
| Manila taken | 3 January 1942 | 2 January | +1 | fitted |
| Hong Kong gives up | 21 December 1941 | 25 December | −4 | fitted |
| North-west Malaya lost | 19 December 1941 | 17 to 19 December | 0 to +2 | held out |
| Port Swettenham and Kuala Lumpur | 5 to 16 January 1942 | 11 January | −6 to +5 | held out |
| At the Johore Strait | 22 January to 2 February | 31 January | −9 to +2 | held out |
| Singapore gives up | 5 to 14 February | 15 February | −10 to −1 | held out |
| Bataan gives up | 31 March | 9 April | −9 | held out |
| Corregidor gives up | about 6 April | 6 May | −30 | held out; a known gap |
| Moulmein | 1 February | 31 January | +1 | held out |
| Rangoon | 16 February | 8 March | −20 | held out |
| Batavia | 2 March | 5 March | −3 | held out |
| Java's field army gives up | 8 March | 8 March | 0 | held out |

These are hand figures with luck at its middle and the starts assumed: a day or two either way means nothing. What
they say is that the rules put every one of the first six months' land campaigns in its right month, and all but
two inside a fortnight; that they run early, not late; and that the two that run furthest (Corregidor and
Rangoon) are early for reasons that are named and left to later stages.

## 8. The land campaigns, in or out

| Campaign | In? | What the player gets |
| --- | --- | --- |
| Malaya and Singapore | Stage 1 | As Japan, the march down the peninsula, the Guards by rail, the crossing. As the Allies, a retreat to fight, a road to blow, and Singapore to keep supplied or lose |
| Luzon, Bataan and Corregidor, 1941 to 1942 | Stage 1 | The open city, the siege, the hunger. Corregidor's guns against the crossing in stage 3 |
| Hong Kong | Stage 1 | An army at the frontier on the first morning, and a fortnight |
| Burma to Rangoon | Stage 1 | The march from Siam, Moulmein, Rangoon; Tenasserim's airfields by road. The British get away up a track that stands for the road to India |
| Java | Stage 1 | Landings as today, then garrisons that fall back and an island that gives up when its last port is shut |
| Borneo, 1941 to 1942 | Stage 1, one road | Balikpapan to Bandjermasin overland. The rest in stage 4 |
| Sumatra | Stage 1, two roads | The Dutch fall back up the island and give up |
| Mindanao and Timor | Stage 1, one road each | A garrison beaten and cut off gives up. Timor's commandos, who fought on in the hills for a year, give up in a week here unless a ship reaches them: their year needs stage 3 |
| New Guinea: Kokoda, Buna, Lae, and the coast to Hollandia | Stage 2 | A track that cannot feed an army at its far end; Japan's retreat from Lae by land |
| Guadalcanal | No road | Nothing new on the island. Its garrison never surrenders, and the built runs feed it and take it off |
| Leyte | Stage 4 | Ormoc by land or, as in the record, by a landing beside it |
| Luzon, 1945 | The roads are stage 1's | The Americans march on Manila as Japan did. Japan's army, which does not surrender, holds out inland as built: that is Yamashita in the mountains |
| Okinawa | Stage 4 | One short road; Japan falls back on its works at Naha by rule 7; prisoners at the rate of 1945 |
| Borneo, 1945; New Britain; Bougainville | Stage 4 | Roads only |
| China; inland Burma (Imphal, Mandalay, the road to India); Manchuria | Out | Nothing. Akyab and Chittagong get a coast road in stage 4, the only ports that depend on that war |

## 9. Build steps

Four stages. The first is the one the first six months need, and it is built and measured before the others are
begun (1.6). Each step leaves the game working and its tests passing.

**Stage 1: the roads of the first six months, the march, the fall back, the crossing, surrender.**

| Step | What | Done when |
| --- | --- | --- |
| 1 | The data: the two schemas and the base's `water`; `scripts/buildLandRoutes.ts`; the roads of 5.1; the practice files of 5.2; the three bases; the stations of 5.5; the opening column of 5.6; the rules of 5.7; `doc/data/sources.md` | The data tests pass; every road's path lies on land |
| 2 | The column: the state, `land/roads.ts`, `land/march.ts` as far as marching and arriving at a base of either side; the two commands; the side's own columns in the view | A column ordered from Singora arrives before Penang in seven and a half days and is the enemy ashore there; one sent to a friendly base joins its garrison |
| 3 | Falling back: the three branches of 4.4; blown roads and the pace of pursuit; men left behind; the turned position (4.5); supply over the road (4.6, first stage) | A beaten garrison with a road is a column the next day and the base is the enemy's; without one it holds out as before; `scripts/fightBench.ts` prints what it printed |
| 4 | The crossing: the wait, the wave, the causeway and the boats | A column for Singapore stops at the water five days and crosses under the beach's fire |
| 5 | Cut off and giving up: `lastShip`, pockets, `land/surrender.ts`, the water, the hunger, prisoners, the messages and the score | `scripts/marchBench.ts` gives section 7's days, each within three of the hand figure |
| 6 | The staff: `ai/overland.ts`, the changes to `redeploy.ts` and `theatre.ts`, the two kinds of plan | With "Troop moves" left to the staff on both sides, the war of 8 December 1941 runs to 1 May 1942 as section 11 expects |
| 7 | The interface: the layer, the columns and their panel, the "By land" block, the three lines, the messages; the globe first | The browser test marches a column, turns it back, and sees a road drawn on the globe and on the flat chart |
| 8 | The docs as built, and the measurements into `doc/verification.md` | |

**Stage 2: tracks.** What a track carries and the staff's limit on the men it sends up one (4.6); rain; two columns
that meet on a road fight there by the built arithmetic of a day's fight, the beaten one falling back to where it
came from; New Guinea's roads, with the Kokoda Track's length recorded. Measured on Kokoda: an army of 6,000 fed at
Kokoda and starved at Ioribaiwa.

**Stage 3: the sea and the air against the road.** A column as a target for aircraft, and for ships where its
place is within their guns' reach of the sea; what a strike does to its pace and to what the road carries that day;
searching aircraft sighting columns; an army's guns shelling across a crossing; a base's coast guns firing on a
crossing's boats as on landing craft; a pressed garrison taken off in boats; the staff sending ships for a cut-off
garrison it cannot keep (a new kind of plan); and a share of a willing army's beaten men taking to the hills
instead of the camps (Timor, Luzon, Mindanao). Measured on Corregidor.

**Stage 4: 1944 and 1945.** The remaining roads of 5.1; railways behind the fronts; the checks of Luzon in 1945,
Leyte and Okinawa.

## 10. Tests

Unit tests, each a rule and not a list (CLAUDE.md), beside the file they test:

- **Roads:** the roads from a base; a road is not open with an enemy column on it; a pocket is the bases open roads
  join; a pocket is cut off on the eighth day without a ship and not on the seventh; a ship that enters, leaves,
  lands or embarks resets it, and one lying in harbour does not.
- **The march:** 15 miles a day on road and 7 on track, the track end first from its own end; 12 and the rivers'
  wait on a blown road, once, and nothing for the column after; 120 by rail between two own bases and never
  towards an enemy's; half pace without supplies; the same state and seed give the same march.
- **Meeting:** the column behind does not pass; of two head on the weaker turns back.
- **Arriving:** at a friendly base, an empty enemy base, a held one (no beach losses; `byRoad` set; the enemy's
  staff learns of it); at a crossing (the wait; held by order; one day when its side is already ashore).
- **Falling back:** each of the three branches; the choice of road in its order; the men left behind and how they
  are counted for an army that surrenders and one that does not; every road out of the base blown; no fall back
  over a crossing without a causeway.
- **The turned position:** not dug in against men who came by road; dug in with works; dug in against a landing and
  a crossing, as before.
- **Supply:** men who came by road draw on the base behind; not when an enemy column is between; not when that base
  is lost.
- **Giving up:** each of the four conditions is needed (take one away and the garrison holds); each of the three
  causes; the thirst clock restarts when the enemy ashore falls under a quarter; an army that does not surrender
  never gives up, in any state the test can build; a beaten column gives up only when cut off with the enemy
  behind it; an islet's garrison can give up though it cannot fall back.
- **What follows:** the base changes hands by `capture` with nothing new lost; prisoners counted once.
- **The staff:** marches at one and a half and not below; follows a beaten enemy at once; plans no landing on an
  aim a column is marching on; never moves a formation off a threatened base by its plan; falls back on works when
  not confident and not otherwise; does nothing with "Troop moves" off; sees no column its side has not seen.
- **The view:** an enemy column the side has not seen is not in it.
- **Data:** 5.7.

Two benches, run by hand and not in `npm test`: `scripts/fightBench.ts`, which must print what it printed before
step 3; and `scripts/marchBench.ts`, section 7's cases, predicted against recorded, fitted and held out marked.

One browser test (step 7).

## 11. What to measure, and what to expect

One war at a time and no longer than it needs to be: 8 December 1941 to 1 May 1942, `npm run headless` with
`--log --causes --bases`, both sides' switches left to the staff.

| After step | Measure | Expect | If not |
| --- | --- | --- | --- |
| 3 | `scripts/fightBench.ts` | Every fight as before the step, to the day | The turned position has reached a landing: look at how `byRoad` is set |
| 5 | `scripts/marchBench.ts` | Each event of 7.7 within three days of its hand figure | A rule is built other than as written: the bench prints each day |
| 6 | The day each base falls to Japan, seed 1 | Hong Kong in December. Manila by 10 January. Penang by 25 December, Port Swettenham in January, Singapore in February. Moulmein by 10 February, Rangoon in February or March. Batavia and Surabaya in March if the landings sail. Bataan in March or April | See the rows below |
| 6 | How Singapore ends | Given up for want of water, cut off, with two divisions or more across the strait | If one division crossed alone: rules 3 and 4 of 4.11 did not bring the others. If a ship kept coming: that is the game, and the Allied staff's doing; note it |
| 6 | How long fights last at bases on a road | None over 60 days but Bataan's | A garrison is holding out inland with a road open: 4.4's first branch |
| 6 | Kota Bharu | Still slow: it is not cured (7.4) | Nothing to do here |
| 6 | Where an attack stopped | The staff's built rule breaks an attack off at 12 per cent lost (`BREAK_OFF`). Expect pauses of days before Port Swettenham and Rangoon, not of months | If months: the men are not being added to by road (rule 4), or not fed (4.6) |
| 6 | Prisoners, by side, on 1 May 1942 | Tens of thousands of Allied; of Japanese, a few hundred | A Japanese garrison has given up: the practice is being read wrong |
| 6 | The same war on two more seeds | Singapore falls in both, within three weeks of seed 1's day | Say which rule the difference came from |
| 6 | A war from June 1942 to December 1942 | No garrison surrenders on Guadalcanal or in New Guinea; the fights there as the bases' measurements had them | Something in stage 1 has reached bases with no road |
| Stage 2 | Kokoda, ordered by hand | 6,000 men fed at Kokoda, hungry beyond it, and turned back | Fit `TRACK_TON_MILES` again on the recorded length |

What would show the design wrong, and not only a constant: Singapore still standing in April in most seeds though
two divisions crossed; or Allied garrisons giving up all over the map in 1942 and 1943 when the player keeps the
sea. Either is reported to the user before anything is tuned.

## 12. What not to do

- **No date and no outcome in data.** No day on which a base falls or a garrison gives up, no flag that a place is
  to surrender. A base gets `water` only from an opened page that says so.
- **Do not change a formation's `quality`, or the fight's fitted constants** (`DAILY_LOSS`, the paces of ground,
  `FALLS`, `DUG_IN`, `PREPARED`, `SHELTERED`), to make a campaign come out. They were fitted to other fights.
- **Do not fit the held-out cases afterwards.** `HUNGER_DAYS` is not to be set from Bataan, nor `CROSSING_DAYS`
  from Singapore, nor a river's days from the Sittang. If the war says a constant is wrong, say so and say which
  case would then be fitted.
- **No army off the roads.** No free movement, no areas or hexes, no place that is not a base or a road.
- **No fight on a road in the first stage,** and none ever that is not the built day's fight.
- **No dice in giving up,** and none in the staff. A garrison gives up on the day the four conditions are so.
- **The staff's retreats are never history's dates** (1.4).
- **The staff and the interface see only the side's view.** An enemy column is known when it has been seen.
- **No new switch, and no control that moves another** (CLAUDE.md). What cannot be ordered is dimmed in its place.
- **The globe first.**
- **Do not make surrender an order** (1.3) unless the user says so.

## 13. What stays unbuilt

- **Stands between bases.** Jitra, the Gin Drinkers' Line, the Bilin, Clark Field: the network has a base or
  nothing. It is why the hand figures run early (7.7).
- **Places inland as bases.** Bandung, Kokoda, Kuala Lumpur, Mandalay: a base here has a port.
- **Encirclement off the road,** and any manoeuvre finer than a road closed behind an army.
- **A garrison wrecking what it leaves:** Rangoon's port and oil, Balikpapan's wells, a field ploughed up. Half
  the stores go, as built, and no more.
- **Captured guns used again.**
- **Prisoners after they are taken:** camps, labour, the march out of Bataan, exchange.
- **Supply from the air** (Myola, Imphal) **and arrival by parachute** (Palembang, Nadzab, Corregidor in 1945).
- **Civilians:** refugees eating a garrison's food (26,000 on Bataan), an open city as an act.
- **Half rations and sickness.** The fight's ration is whole or nothing; malaria is no one's enemy here.
- **Degrees of willingness,** men giving themselves up one by one in an ordinary fight, and armies raised from
  prisoners.
- **The general surrender of August 1945,** which is the war's end.
- **China, inland Burma, Manchuria** (section 8).

## 14. Other calls the user may overrule

All Claude's.

1. Roads join bases and nothing else, and three bases stand for places inland (5.1).
2. In the first stage two columns that meet do not fight: the weaker turns back (4.2).
3. Against men who came by road a side is dug in only in works (4.5). It is this, with the fall back, that lets
   the data's own strengths give Malaya's and Burma's results.
4. The staff follows a beaten enemy at once, whatever the odds and whatever history's date (4.11).
5. The staff marches at one and a half times what it believes of the enemy, where it lands at two and a half.
6. A week without a ship is still needed for being cut off, and seven days of supplies are few (4.7; the rest of that rule is the user's).
7. A garrison gives up whole or not at all, by the practice of the larger part of its men (4.8).
8. An islet's garrison can give up, though it cannot fall back (4.8).
9. A beaten garrison cannot fall back over water without a causeway (4.3).
10. Japan's share taken alive steps twice, in June 1944 and April 1945 (5.2).
11. A beaten garrison that falls back leaves 15 men in a hundred (4.4).
12. A garrison that leaves blows every road out, at no cost and without being told (4.4).
13. A railway serves only moves behind the front (4.2).
14. An enemy column is seen only within ten miles until the third stage (4.12).
15. Corregidor's month and Rangoon's three weeks are left as misses, not fitted away (7.7).
16. The stations of 5.5 are changed, and the dates on the others no longer drive retreats (1.4, which is the
    user's to confirm).

## 15. What is uncertain

- **The staff, as against the hand.** Section 7 assumes attacks are kept up, that the Guards and the 18th Division
  are brought to the strait, that the landings on Java sail, and when the last Allied ship leaves a port. The staff
  as built breaks an attack off at 12 per cent lost, and both branches' staffs were being changed on the day this
  was written. Singapore's fall needs two divisions across, and a week with no ship.
- **The water rule rests on two cases,** and one of them set its clocks. It is the least general rule here, and the
  one Singapore turns on (1.2).
- **Bataan's food** is not set by any rule (7.2). Its day moves a day for a day with it.
- **Tracks.** Their pace is a judgement and what they carry is fitted on a length not yet recorded.
- **Lengths and places.** Every mile here is the mask's shortest way, with some ends placed from memory. The count
  of rivers on a road is sourced for the nine named in 5.1 and a guess for the rest.
- **One kind of source.** Everything in section 3 is from one encyclopaedia's pages. No official history was opened
  (Kirby for Malaya and Burma, Morton for the Philippines, the Dutch and Japanese histories for Java). The builder
  opens them for the data.
- **The rules run early.** Every held-out case but two is early, by a day to three weeks. Stands between bases
  would cure it and are left out (section 13).
- **Kota Bharu** is not cured, and may need the data's own look: 6,000 men of the brigade there against 5,300.
- **Pursuit whatever the odds** suits these campaigns. Somewhere it will march an army to its loss, and the built
  rule for giving men up is then what saves it or does not.
- **The names of files and functions** are of two branches not yet merged.

## 16. Sources

**Opened and read for this document, 23 December 2026**, as plain-text extracts of the English Wikipedia's pages
through its own interface; each named with what was taken from it. Anyone writing a figure from here into
`src/data/` opens the page again first.

- "Malayan campaign": the landings, strengths and losses, Penang, Kuala Lumpur, Gemas, Muar, the bridges, the
  causeway, the prisoners.
- "Fall of Singapore": the strengths, the crossing, Bukit Timah, the water, the surrender, what was destroyed.
- "Battle of Jitra", "Battle of Kampar", "Battle of Slim River", "Battle of Muar": dates, the landings from the sea.
- "Philippines campaign (1941–1942)": the landings, War Plan Orange 3, the open city, Calumpit, the withdrawal,
  Bataan's first battle, Corregidor, the southern islands.
- "Battle of Bataan": the numbers, the food, the surrender. "Bataan Death March": the prisoners.
- "Battle of Corregidor": the numbers, the food and water, the bombardment, the landing.
- "Japanese invasion of Lingayen Gulf", "Japanese invasion of Lamon Bay": the forces, the Agno.
- "Battle of Hong Kong": every figure of 3.3.
- "Battle of Java (1942)", "Dutch East Indies campaign": every figure of 3.4.
- "Japanese invasion of Burma", "Battle of Sittang Bridge": every figure of 3.5.
- "Battle of Banjarmasin", "Invasion of Sumatra": 3.6.
- "Kokoda Track campaign", "Battle of Kokoda", "Battle of Buna–Gona", "Landing at Lae", "Salamaua–Lae campaign":
  3.6.
- "Battle of Luzon", "Battle of Manila (1945)", "Battle of Leyte": 3.6.
- "Senjinkun military code", "Japanese prisoners of war in World War II", "Geneva Convention on Prisoners of War",
  "Surrender of Japan": the code, its enforcement, the totals, Okinawa's share, the end.
- "Battle of Tarawa", "Battle of Attu", "Battle of Kwajalein", "Battle of Saipan", "Battle of Iwo Jima", "Battle of
  Okinawa": the shares taken alive.
- "Battle of Wake Island", "Battle of Guam (1941)", "Battle of Rabaul (1942)", "Battle of Ambon", "Battle of Timor":
  the willing armies' surrenders.
- "Operation Cottage": Kiska.

**The game's own.** The land mask, for every distance of 3.10. The base and formation files on `bases-build` at
`ae3f6437`, for strengths, stations and the days in `owners`. `doc/bases-design.md`, `doc/simulation/land.md` and
`doc/verification.md` there, and `doc/theatre-staff-design.md` on `staff-build`, for what is built and what was
measured; Guadalcanal's figure in 3.8 is the bases design's and was not opened again.

**Not opened, and named only as where to look.** L. Morton, *The Fall of the Philippines* (the works and the
stores of Bataan). S. W. Kirby, *The War Against Japan*, volumes 1 and 2 (Malaya, Burma). The War History Office's
volumes in translation on the Dutch East Indies, already cited by formation files. Nothing in this document rests
on them.

**From memory, not opened, and so in no figure:** that the Imperial Guards came down to Malaya by rail; the
positions of the places in 3.10 that are not yet bases; the names of the rivers on roads where none is given in
5.1.

## 17. Stage 1 as built (23 December 2026)

The measurements are in `doc/verification.md`, "By road". What differs from the text above, each Claude's call:

- **The score.** 1.5 has a prisoner count as a man lost. The score counts only bases and ships, so prisoners are shown and change nothing.
- **Roads and rivers** are as the opened sources gave them. Bangkok to Moulmein goes by Rahaeng, 334.5 miles with 96 of track.
- **The order of a day:** armies march, the staff orders its men ashore, the fights are settled, garrisons give up.
- **A submarine is no ship calling** for a garrison cut off.
- **Bridges:** those on the road the enemy came by aren't blown, and only the first army to follow waits at the rivers.
- **A beaten army on the road** with a strong enough garrison ahead to fall back on doesn't give up.
- **An army that has beaten the enemy** goes on at once to the soonest aim a road leads to, not only where he fell back to; later men
  follow at half his believed strength for thirty days.
- **At the water** an army too weak alone waits for the men behind, and the boats serve the next.
- **Formations of the same plan** are shipped behind an army up to 45 days ahead of their day, which is what brings Singapore its other divisions.
- **Rule 7 weighs the strongest enemy believed at hand,** not the sum of guesses, each 600 men a transport seen, and patrols by road bring each guess a
  quarter of the way to the truth a day.
- **A garrison marched out** is found gone after six days.
- **Rule 6** also holds a formation where the enemy is ashore next door, but not for a place next door joined only by a foot track.
- **Relief by road** doesn't count the enemy being gone to meet as a threat to the base it leaves, unless that base counts for
  more in the score, by its port, than the one it relieves. Then it keeps enough against him too, and against a landing.
- **Rule 5** has a formation at a base behind march up to the army in the same 45 days as one overseas is shipped in.
- **Cut off** is as the user changed it on 23 December 2026 (4.7), and no longer a week without a ship and nothing else.
