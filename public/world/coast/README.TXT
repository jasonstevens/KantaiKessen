These files, and public/world/land.json and public/world/land-mask.bin, are a modified copy of
GSHHG 2.3.7 (June 15, 2017), the Global Self-consistent, Hierarchical, High-resolution Geography database,
by Paul Wessel and Walter H. F. Smith (Wessel, P., and W. H. F. Smith, 1996, A global, self-consistent,
hierarchical, high-resolution shoreline database, J. Geophys. Res., 101(B4), 8741-8743), distributed by
the University of Hawaii (https://www.soest.hawaii.edu/pwessel/gshhg/) and NOAA's National Centers for
Environmental Information (https://www.ngdc.noaa.gov/mgg/shorelines/).

GSHHG is distributed under the GNU Lesser General Public License, version 3 or later (COPYING.LESSERv3,
which extends the GNU General Public License, COPYINGv3), with the permission notice in LICENSE.TXT. This
copy is under the same licence.

Modified by Kantai Kessen's scripts/buildLand.ts: the level 1 shorelines (and the Caspian Sea, a level 2
lake) of the low, intermediate, high and full resolutions, clipped to 15E to 66W and 70N to 60S, cut into
tiles, edges longer than a quarter of a degree divided, points rounded to 0.00001 of a degree (0.001 in
land.json), and written in the format that script describes; land-mask.bin is a grid of land and sea
worked out from the full resolution. The game draws the full resolution with its corners rounded into
curves (src/ui/chart/coastCurve.ts), no more than about 40 m from the corner each rounds.
