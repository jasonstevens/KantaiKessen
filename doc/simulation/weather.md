# Weather and light

- Weather is the war's own, in four layers, each used only where the one above has nothing:
  1. **Recorded conditions.** Weather written down at a place and time in action reports and ships' logs (the
     squalls and front of a carrier battle, the visibility on the night of a surface action) is entered as fixes
     (`src/data/weather/fixes/`, each with its source) that override the layers below around that place and time.
  2. **Typhoon tracks.** The best-track archive of tropical cyclones (IBTrACS) gives each wartime storm's track and
     strength, so the typhoon of December 1944 is where and when it was.
  3. **Reanalysis.** A weather reanalysis covering 1941 to 1945 (ERA5, which goes back to 1940; hourly on a 1/4°
     grid) gives wind, cloud, low cloud, rain, wave height and the temperature and dew point that fog comes from. A
     build script cuts it to the chart's extent on a 1° grid every six hours, packed a month to a file and loaded as
     the war reaches that month. It is a reconstruction from the observations of the time, sparse over the wartime
     Pacific, not a measurement; it is still the best record there is.
  4. **Generated.** Only what none of those hold: detail finer than the grid (individual squalls inside an area
     the reanalysis shows as showery), and visibility, which is derived from rain, low cloud and fog.
- Weather doesn't depend on what the fleets do, so it stays historical however far the war departs from history.
- It gives visibility, wind (carriers must steam into it to launch and recover), cloud (hides ships from aircraft
  and aircraft from ships) and sea state.
- Sun and moon positions are computed for the date and place, so twilight, moonrise and moon phase are the real
  ones: the night of a historical battle is as dark as it was.

## As built

- **Generated for now.** The weather in the game is generated (`src/sim/world/weather.ts`), standing in for the
  recorded weather until that is built (the user's call, 4 December 2026; `doc/build-order.md`, "Roadmapped for
  later"). It is smooth fields made from the war's seed: systems about 12° across lasting a day and a half, squalls
  and fog banks about 2.5° across lasting hours, over a rough climate (the trades and showers in the tropics,
  westerlies and more cloud beyond 35°, fog north of 40°). It gives cloud, rain, fog, visibility, wind and sea
  state. It has no typhoons, no seasons and no monsoon.
- It is a function of the seed, the time and the place, so none of it is in a save, and it is the same however the
  war goes.
- **Sun and moon** are computed, not generated (`src/sim/world/sky.ts`, the Astronomical Almanac's low-precision
  formulae): the tests hold them to the sunrise at Pearl Harbor on 7 December 1941, the full moon of 3 December
  1941, the new moon of 12 August 1942 and the moonless small hours of Savo Island.
