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
