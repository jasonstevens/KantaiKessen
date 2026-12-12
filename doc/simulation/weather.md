# Weather and light

- The weather is each war's own, made from its seed: structured like real weather, in the right places and seasons,
  but not the weather of 1941 to 1945 (the user's call, 13 December 2026: "you can look up the historical weather and
  just avoid it and it makes it a non-factor"; "We're in an alternate Earth anyway. We'll play up to the 'butterfly
  flaps its wing, chaos effect'"). So there is no reanalysis, no recorded typhoon tracks and no fixes from action
  reports: a player can't learn where the front lay over Santa Cruz, or that a typhoon comes in December 1944.
- It gives visibility, wind (carriers must steam into it to launch and recover), cloud (hides ships from aircraft
  and aircraft from ships), rain, fog, sea state, the pressure, the kind of cloud for the chart, and any tropical
  storm a place is in.
- Sun and moon positions are computed for the date and place, so twilight, moonrise and moon phase are the real
  ones: the night of a historical battle is as dark as it was.

## As built

- **A function of the seed, the time and the place** (`weatherAt(seed, time, position)` in
  `src/sim/world/weather.ts`), so none of it is in a save, and it is the same however the war goes. Its parts:
  `climate.ts` (the seasons' fields), `systems.ts` (moving lows and highs), `typhoons.ts`, `noise.ts`, and
  `landCover.ts`, the share of land in each degree, made from the land mask by `scripts/buildLandCover.ts`.
- **Seasons.** One figure runs from 0 in mid-January to 1 in mid-July and back, and every seasonal field reads it;
  the southern hemisphere's fields mirror it.
- **Pressure.** A climatology (`basePressure`): the subtropical highs of both oceans (the North Pacific high
  strongest in summer), the Aleutian low (deep in winter, gone in summer), the Siberian high in winter and the Asian
  low in summer, the Mascarene and South Pacific highs, the circumpolar trough at 64°S, and the equatorial trough,
  which follows the sun (about 10°N in August, 2°S in February, further over Asia and Australia). Over it move
  lows and highs (`systems.ts`): lows form off East Asia, in the central North Pacific, the Gulf of Alaska and the
  southern oceans' storm tracks, at a rate by region and season, deepen for a day or two, track east and poleward
  with the westerlies, fill and die within about a week; winter's migratory highs come off Asia, and the southern
  ocean has its own. Each has its track worked out from its birth, so a low is where its track puts it.
- **Wind** comes from the pressure: the gradient with the Earth's turning and a friction that turns it across the
  isobars, so it blows anticlockwise round a northern low and clockwise round a northern high, the reverse in the
  south, strongest where the isobars are close. That gives the trades and the westerlies, winter's gales in the
  North Pacific and the Roaring Forties, the north-east and south-west monsoons, and light airs under the highs.
- **Fronts and cloud.** Each low is the comma seen from orbit (13 December 2026, on the study against photographs from
  orbit): a firm shield about its centre and poleward of it, curling round to the west and south of the centre (the
  comma's head); a cold front growing out of the shield just east of the centre as an arc, bowed out towards the warm
  side about a spread equatorward and trailing back to the south-west (north-west in the south): broad and solid where
  it leaves the shield (its cloud's half-width there about 0.7 degree ahead of its line and 1.1 behind, softer behind
  than at its leading edge), narrowing along the arc and breaking into clumps towards its tail, each low's at its own
  places, then fading out, finer than the chart's one-degree grid; behind it a dry slot, a tongue of clear air drawn
  down behind the front and curled into the centre, where no rain falls; a warm front ahead, the warm sector's low
  deck between, cirrus running out ahead, and showers in the cold air behind, which the chart draws as open cells. The
  shields are firmed up (thin only at their fringe), so their edges are clear lines; the front's band thins over a
  fringe wide enough for the cloud's texture to fray it. The front's band is laid over the rest once that is all
  worked out (`coldFront`), so the chart, whose grid leaves it out, draws it from the lows themselves (`frontLows`) at
  each pixel and adds it the same way: what is drawn across a front is the war's weather there. The ITCZ (and the
  South Pacific's convergence zone) is a band of convective clusters along the equatorial trough; the monsoon brings
  rain to South and East Asia in summer and to the Indies and northern Australia in their summer; stratus decks lie
  off the west coasts of the Americas (Peru, California); trade cumulus fills the rest of the tropics, broken cloud
  the middle latitudes; the highs clear the sky. Each place's cloud has a kind (`CLOUD_KINDS`: cirrus, clear,
  convective, cumulus, deck, fog, frontal, showers, typhoon), which the chart draws.
- **Fog** where warm air crosses cold water: summer's fog over the Kurils, the Aleutians and the Bering Sea (about a
  day in five or more in July there, almost none in winter), off California and Peru in their seasons, and in the
  southern ocean's cold sectors. Never on land.
- **Rain and visibility** come from those: rain where the cloud is thick enough of a raining kind, visibility from
  the rain's strength, fog and haze.
- **Sea state** from the wind (Douglas scale, `seaStateFor`).
- **Noise** fills in what the fields don't: squalls inside a showery area, the edges of a deck. Each noise is turned
  into an even chance from 0 to 1, so a share of cloud or rain is what the climate says.

### Typhoons

- Tropical storms form in each basin at its own rate by month (`BASINS` in `typhoons.ts`), from the climatology in
  `doc/data/sources.md`: the north-western Pacific about 26 a year (the South China Sea's included), most from July
  to October, some in every month; the north-eastern Pacific about 16, May to November; the Bay of Bengal and the
  Arabian Sea a few, either side of the monsoon; the south-west Indian Ocean about 9, the Australian region about 7
  and the South Pacific about 9, November to April; the Gulf of Mexico and the western Caribbean a few, June to
  November. Tests hold the rates to those, within a quarter for the north-western Pacific and a third for the others.
- Each forms over warm sea, grows to a peak it is given by chance under the sea's warmth (about two in three
  north-western Pacific storms reach typhoon strength, 64 knots; a few 130 knots or more), and tracks
  west-north-west on the trades, recurving north and then north-east into the westerlies near 20° to 30° (the south
  mirrors it). Over land it weakens within hours; over cold water it decays.
- Its wind is a vortex: calm in the eye, strongest at the radius of maximum wind (some 15 to 40 nmi out), falling
  away beyond, turned inward across the isobars, and added to the wind around it. Gales reach a few hundred miles.
  Its cloud is a dense disc, overcast out to 90 miles and twice its strongest wind's radius, falling away quickly
  beyond to broken spiral bands (about a quarter cover by six-tenths of its cloud's reach) out to several hundred
  miles, an eye clear of cloud at typhoon strength, torrential rain near the core and visibility near nothing.
- **Effects on play:**
  - **Nothing flies** where the wind is at storm force, 48 knots or more (`flyingWeather`): no launch, strike,
    search or patrol from a carrier or airfield there ("The wind there is at storm force: nothing can fly.", or "A
    typhoon's gales are blowing there: nothing can fly."). Aircraft may still land there. Fog doesn't ground them;
    it limits what they see.
  - **Storm damage** (`heavyWeatherStep` in `src/sim/combat/heavyWeather.ts`, every ten minutes, through the damage
    model's `applyStormDamage`). Its severity is 0 below 48 knots and rises with the square of the wind beyond, to
    3 in the strongest. Each ship at sea in it risks having radar, directors and torpedo mounts wrecked, days of
    repair added to her yard bill (more for a small ship), a bow buckled (as Pittsburgh's was torn off in June
    1945), and, a carrier, her flight deck folded at its forward end (as Hornet's and Bennington's were), out of
    action until repaired. In a tropical storm alone, near its worst, she can also capsize (rising with the severity
    to the power two and a half; far likelier for a small ship, and much likelier for one low on fuel and so riding
    high: a destroyer with tanks under 30% several times as likely as a full one, a battleship almost never), as
    Hull, Spence and Monaghan were lost in December 1944; and the seas open her plating forward. A gale's seas
    strain a ship but neither roll her over nor open her plating (nothing at sea mends a breach). War runs without
    these limits lost the Allies over a hundred escorts and submarines to gales. A carrier's aircraft on deck are
    lost to the sea, the Americans', parked on deck, more than the Japanese', kept in the hangar. A submarine dives
    and rides it out. A flotilla at sea loses craft. A ship in port is sheltered unless the eye passes within 40 nmi
    of the port, and even then takes about a third, and never capsizes.
    Each ship's damage is told at most every six hours ("Storm damage").
  - **Messages:** each side is told once of each storm that comes within 600 nmi of its forces or bases, and again
    when one of its forces enters the gales ("Typhoon"). Both show as alerts on the player's own forces, as messages
    of a kind not listed in the alerts' settings do.
  - **The staff keep out of them** (`doc/ai.md`, "Typhoons").

## Sun and moon

- Computed, not generated (`src/sim/world/sky.ts`, the Astronomical Almanac's low-precision formulae): the tests
  hold them to the sunrise at Pearl Harbor on 7 December 1941, the full moon of 3 December 1941, the new moon of 12
  August 1942 and the moonless small hours of Savo Island.
