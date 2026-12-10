# Ship plans: the source drawings

A ship drawn from overhead (`doc/build-order.md`, "Ships drawn from their real overheads") is traced from a plan
of her kept here: a public-domain plan from a wartime manual, or a drawing under a Creative Commons licence, whose
row credits its author and licence as the licence asks (the user, 11 December 2026: the Commons drawings are "more
accurate than what you get out of the ONI"). `scripts/tracePlan.ts` outlines the plan's tones and fits the ship's own
coordinates to it; run `npm run build:plans` after changing a source or its settings (the script's `SOURCES`), which
rewrites `traced/<name>.js`. `trace.html`, opened from the dev server (`npm run dev`, then `/art/plans/trace.html`),
shows a plan, its side view, what was traced and the ship's record over one another. A ship's record is the chart's
own (`src/ui/chart/ships/records/`, one file a class). `sheets/` holds the whole recognition sheets the plans were
cut from. The ship gallery (`src/ui/gallery/register.ts`) reads the table below: each row's "(plan)" file is
shown beside the class drawn from it, with the row's source as its caption, so a new plan needs its row here.

| Ship | Files | Source |
| --- | --- | --- |
| Akatsuki class | `akatsuki-oni-41-42.jpg` (plan), `akatsuki-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", December 1942: the "Fubuki class, Hibiki group" sheet, page 184 of the same 600 dpi scans as Nagato's. Found on the page and cut from it by the builder's script, bow already to the right, with everything round the plan painted out. The plan is printed smaller on this sheet, about 3,100 pixels long. |
| Akizuki class | `akizuki-oni-41-42.jpg` (plan), `akizuki-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", March 1943: the "DD UN-1 class" sheet, page 200 of the same 600 dpi scans as Nagato's. Found on the page and cut from it by the builder's script, bow already to the right, with everything round the plan painted out. The manual had not learned the class's name and guesses its length at 405 feet. |
| Alaska class | `alaska-commons-1945.png` (plan), `alaska-commons-1945-profile.png` (side view) | US Navy, "Alaska class drawings" (about 1945), Wikimedia Commons, public domain: <https://commons.wikimedia.org/wiki/File:Alaska_class_drawings.jpg>. A recognition drawing of the class, profile and plan in black line with the turrets and mounts printed solid, 740 by 291 pixels, under one pixel to the foot. Each view cut from the drawing and enlarged fivefold, pixel for pixel; the draughtsman's signature under the plan painted out. Bow to the right, starboard at the foot of the plan. The plan is printed about a degree off level, which the tracer's fit takes out. |
| Aoba class | `aoba-oni-41-42.jpg` (plan), `aoba-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", December 1942: the Aoba class sheet (Aoba and Kinugasa), page 107 of the same 600 dpi scans as Nagato's. Cut from the page, bow already to the right; the page's text beside the plan painted out. |
| Asashio class | `asashio-oni-41-42.jpg` (plan), `asashio-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", April 1943: the Asashio class sheet, page 194 of the same 600 dpi scans as Nagato's. Cut from the page, bow already to the right; the page's text beside the plan painted out. The sheet says the Kagero class is "believed similar" and the manual has no plan of them, so the record serves both. |
| Atlanta class | `atlanta-fm-30-50-1943.jpg` (plan), `atlanta-fm-30-50-1943-profile.jpg` (side view) | ONI 54-R as condensed and printed for the 1943 FM 30-50, "Recognition Pictorial Manual of Naval Vessels" (War Department and Navy Department, 1943), <https://archive.org/details/FM_30_50_R_P_M_N_V_1943>: the "Atlanta, Oakland classes" sheet, leaf 124 of the Internet Archive's scan, under the scanning library's grey watermark, which the tracer's threshold passes over. A small line plan, enlarged fourfold for tracing. About 600 pixels long before enlarging. |
| Benson class | `benson-fm-30-50.jpg` (plan), `benson-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the Benson class's later units, page 110 (leaf 113), from the same scan as Lexington's. A line diagram with a side silhouette that has no scale. Cut from the page and flipped bow to the right, which swaps her sides. A rough sketch about 2,100 pixels long. Gleaves takes the same record. |
| Brooklyn class | `brooklyn-fm-30-50.jpg` (plan), `brooklyn-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the Philadelphia class, page 96 (leaf 99), which the manual gives as the plan for Brooklyn and St. Louis too, from the same scan as Lexington's. A line diagram with a side silhouette that has no scale. Cut from the page and flipped bow to the right, which swaps her sides. The dashed outline breaks the tracer's, so the record's hull is read off the grid. |
| Chitose class | `chitose-oni-41-42.jpg` (plan), `chitose-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", April 1943: the Chitose class sheet, page 88 of the same 600 dpi scans as Nagato's. Found on the page and cut from it by the builder's script, bow already to the right, with everything round the plan painted out. As seaplane carriers, before their conversion. |
| Cleveland class | `cleveland-fm-30-50-1943.jpg` (plan), `cleveland-fm-30-50-1943-profile.jpg` (side view) | ONI 54-R as condensed and printed for the 1943 FM 30-50, "Recognition Pictorial Manual of Naval Vessels" (War Department and Navy Department, 1943), <https://archive.org/details/FM_30_50_R_P_M_N_V_1943>: the Cleveland class sheet, leaf 120 of the Internet Archive's scan, under the scanning library's grey watermark, which the tracer's threshold passes over. A small line plan, enlarged fourfold for tracing. About 670 pixels long before enlarging. |
| Colorado class | `colorado-fm-30-50.jpg` (plan), `colorado-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the Colorado class, page 6, from the same scan as Lexington's (leaf 9). A line diagram with a side silhouette, about 5 pixels to a foot. Cut from the page and turned bow to the right. |
| Essex class | `essex-fm-30-50-1943.jpg` (plan), `essex-fm-30-50-1943-profile.jpg` (side view) | FM 30-50, "Recognition Pictorial Manual of Naval Vessels" (War Department and Navy Department, 1943), <https://archive.org/details/FM_30_50_R_P_M_N_V_1943>: Essex, leaf 61 of the scan. A small plan and a side view with a scale of heights, about 2 pixels to a foot, under the scanning library's grey watermark, which the tracer's threshold passes over. |
| Farragut class | `farragut-fm-30-50.jpg` (plan), `farragut-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the Farragut class, page 134 (leaf 137), from the same scan as Lexington's. A line diagram with a side silhouette that has no scale. Cut from the page and flipped bow to the right, which swaps her sides. |
| Fletcher class | `fletcher-fm-30-50-1943.jpg` (plan), `fletcher-fm-30-50-1943-profile.jpg` (side view) | ONI 54-R as condensed and printed for the 1943 FM 30-50, "Recognition Pictorial Manual of Naval Vessels" (War Department and Navy Department, 1943), <https://archive.org/details/FM_30_50_R_P_M_N_V_1943>: the Fletcher class sheet, leaf 136 of the Internet Archive's scan, under the scanning library's grey watermark, which the tracer's threshold passes over. A small line plan, enlarged fourfold for tracing. Under 500 pixels long before enlarging, so the record's hull is read off the grid. |
| Fubuki class | `fubuki-oni-41-42.jpg` (plan), `fubuki-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", December 1942: the "Fubuki class, Amagiri group" sheet, page 178 of the same 600 dpi scans as Nagato's. Found on the page and cut from it by the builder's script, bow already to the right, with everything round the plan painted out. |
| Furutaka class | `furutaka-oni-41-42.jpg` (plan), `furutaka-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", April 1943: the Furutaka class sheet (Furutaka and Kako, as rebuilt with twin turrets), page 101 of the same 600 dpi scans as Nagato's. Cut from the page, bow already to the right; the page's text beside the plan painted out. |
| Fuso class | `fuso-commons-1944.png` (plan), `fuso-commons-1944-profile.png` (side view) | Alexpl, "Fuso1944.png" (2008), Wikimedia Commons, CC BY-SA 3.0: <https://commons.wikimedia.org/wiki/File:Fuso1944.png>, cut from its copy without the watermark, <https://commons.wikimedia.org/wiki/File:Fuso1944-nowatermark.png>, licence <https://creativecommons.org/licenses/by-sa/3.0/>. Fuso as of October 1944: a plan, side view and bow view in shaded colour, every edge drawn in black, 3,465 by 2,024 pixels, about 15.4 pixels to the metre by its scale of 213 metres. The plan cut from it as drawn, bow to the right and starboard at the foot, with the top of the bow view under it and a faint mark off her bow painted out; the side view cut from above her masts to her waterline, with the aircraft drawn beside her, the bow view and the drawing's blue waterline beyond her ends painted out, and white below the waterline for the tracer to find it. |
| Fuso class (1942 fit) | `fuso-1942-oni-41-42.jpg` (plan), `fuso-1942-oni-41-42-profile.jpg` (side view) | ONI 41-42, the same scan as Kongo's: Fuso's sheet, dated December 1942. A shaded plan and side view at 600 dots to the inch, cut from the page with its captions painted out. |
| Gridley class | `gridley-fm-30-50.jpg` (plan), `gridley-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the Gridley class, page 118 (leaf 121), which takes the Bagley class with it, from the same scan as Lexington's. A line diagram with a side silhouette that has no scale. Cut from the page and flipped bow to the right, which swaps her sides. Benham and Sims, which the manuals call very similar, take the same record. |
| Hatsuharu class | `hatsuharu-oni-41-42.jpg` (plan), `hatsuharu-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", April 1943: the Hatsuharu class sheet, page 186 of the same 600 dpi scans as Nagato's. Found on the page and cut from it by the builder's script, bow already to the right, with everything round the plan painted out. |
| Hiyo class | `hiyo-oni-222-j.jpg` (plan), `hiyo-oni-222-j-profile.jpg` (side view) | ONI 222-J, "The Japanese Navy" (Office of Naval Intelligence, June 1945), <https://archive.org/details/ONI222JTheJapaneseNavy>: the "Hayataka (Junyo) class", which it calls provisional, leaf 36 of the scan. A line plan and a side view with a scale of heights, about 2.5 pixels to a foot. |
| Hosho | `hosho-commons-1939.png` (plan), `hosho-commons-1939-profile.png` (side view) | SnowCloudInSummer, "Drawing of Japanese Aircraft Carrier HOSHO 1939" (2015), Wikimedia Commons, CC BY-SA 3.0: <https://commons.wikimedia.org/wiki/File:Drawing_of_Japanese_Aircraft_Carrier_HOSHO_1939.png>, licence <https://creativecommons.org/licenses/by-sa/3.0/>. A plan and side view in flat colours outlined in black, 800 by 400 pixels, four pixels to the metre, with a scale of 50 metres. Each view cut from the drawing and enlarged fivefold, pixel for pixel; the drawing's title, its scale and signature painted out, and from the plan the lines a pixel wide clear of the ship (the wireless aerials, the lowered poles and the lowered mast with its ensign), which the record takes from the drawing itself. Bow to the right, starboard at the foot of the plan, as drawn. Fuller than ONI 41-42's sheet, which dashed in her lifts too faintly to place. |
| Illustrious class | `illustrious-commons-1943.png` (plan), `illustrious-commons-1943-profile.png` (side view) | Office of Naval Intelligence, ONI 201 card "Illustrious Class (4 units)" as condensed and printed for FM 30-50 (1942-45), Wikimedia Commons, public domain: <https://commons.wikimedia.org/wiki/File:IllustriousRecognitionDrawing.jpg>, 999 by 418 pixels. A small line plan and a shaded side view, with her heights written beside them (flight deck 40 feet above the waterline, top of the stack 91½) and her waterline length of 710 feet. The plan, about 520 pixels long, is cut from the card and enlarged sixfold, pixel for pixel; the side view, drawn larger, is cut to its own width and enlarged about threefold to the plan's scale, with the ships' names beside it and the rule under it left off. Both are bow to the right as printed, starboard at the foot of the plan. The card names Illustrious, Victorious, Formidable and Indomitable, so the record serves Indomitable too, though her taller hangar is not drawn. |
| Independence class | `independence-fm-30-50-1943.jpg` (plan), `independence-fm-30-50-1943-profile.jpg` (side view) | FM 30-50, "Recognition Pictorial Manual of Naval Vessels" (War Department and Navy Department, 1943), <https://archive.org/details/FM_30_50_R_P_M_N_V_1943>: Independence, leaf 100 of the scan. A small plan and a side view with a scale of heights, about 2 pixels to a foot, under the scanning library's grey watermark, which the tracer's threshold passes over. |
| Iowa class | `iowa-commons-1944.png` (plan), `iowa-commons-1944-profile.png` (side view) | US Department of the Navy, "Iowa classe battleships drawing" (between about 1943 and 1945), Wikimedia Commons, public domain: <https://commons.wikimedia.org/wiki/File:Iowa_classe_battleships_drawing.jpg>. A profile and plan of the class as in the Second World War, a line drawing in black on white with the turrets, mounts and light guns printed solid, 1,900 by 700 pixels, about two pixels to the foot. Each view cut from the drawing and enlarged twofold, pixel for pixel; nothing needed painting out. Bow to the right, starboard at the foot of the plan. Far fuller than FM 30-50's small plan of 1943, which it replaces. |
| Ise class | `ise-oni-41-42.jpg` (plan), `ise-oni-41-42-profile.jpg` (side view) | ONI 41-42, the same scan as Kongo's: the sheet of Ise and Hyuga as battleships, dated October 1942. A shaded plan and side view at 600 dots to the inch, cut from the page with its captions painted out. |
| Ise class, with flight deck | `ise-hybrid-commons-1944.png` (plan), `ise-hybrid-commons-1944-profile.png` (side view) | Alexpl, "Ise1944" (2006), Wikimedia Commons, CC BY-SA 3.0: <https://commons.wikimedia.org/wiki/File:Ise1944.png>, licence <https://creativecommons.org/licenses/by-sa/3.0/>; the file page names no author and Commons takes Alexpl from the upload, and the drawing is signed and dated '06. A shaded plan, side view and end view of Ise as a hybrid carrier as at the Battle off Cape Engaño, October 1944, 1,011 by 598 pixels, about 4.26 pixels to the metre by its 219-metre scale. The plan and the side view each cut from the drawing and enlarged fourfold, pixel for pixel; the side view cut at its waterline, the drawing's blue line; the signature, the title, the aircraft drawn beside her, the end view and the scale painted out. Bow to the right, starboard at the foot of the plan, as drawn. Fuller than ONI 222-J's line plan of June 1945, which it replaces. |
| Kent class | `kent-fm-30-50-1943.jpg` (plan), `kent-fm-30-50-1943-profile.jpg` (side view) | ONI 201, "Warships of the British Commonwealth", as condensed and printed for FM 30-50, "Recognition Pictorial Manual of Naval Vessels" (War Department and Navy Department, 1943), <https://archive.org/details/FM_30_50_R_P_M_N_V_1943>: the "Kent class (5 units)" sheet, leaf 180 of the Internet Archive's scan, under the scanning library's grey watermark, which the tracer's threshold passes over. A line plan about 730 pixels long, enlarged fourfold for tracing, and a solid side view with no scale of heights: heights are scaled by the two the sheet gives (79 feet from the waterline to the top of the funnels, 73½ to the top of the bridge). It draws the ships as reconstructed, with a hangar; Australia and Canberra, which had none, are drawn from it all the same. |
| King George V class | `king-george-v-fm-30-50-1943.jpg` (plan), `king-george-v-fm-30-50-1943-profile.jpg` (side view) | ONI 201 as condensed and printed for the 1943 FM 30-50, "Recognition Pictorial Manual of Naval Vessels" (War Department and Navy Department, 1943), <https://archive.org/details/FM_30_50_R_P_M_N_V_1943>: the "King George V class (4 units)" sheet, leaf 156 of the Internet Archive's scan, under the scanning library's grey watermark, which the tracer's threshold passes over. A small line plan, enlarged fourfold for tracing. About 710 pixels long before enlarging. |
| Kongo class | `kongo-commons-1944.png` (plan), `kongo-commons-1944-profile.png` (side view) | Alexpl, "Kongo1944.png" (2008), Wikimedia Commons, CC BY 3.0: <https://commons.wikimedia.org/wiki/File:Kongo1944.png>, licence <https://creativecommons.org/licenses/by/3.0/>. A shaded plan and side view of Kongo as of 1944, 3,490 by 1,810 pixels, about 15.2 pixels to the metre against its 220-metre scale. Each view cut from the drawing at its own size, bow already to the right and starboard at the foot of the plan; the side view cut at the waterline the drawing rules, so its hull below the water is left off, and the drawing's title and the two aircraft drawn beside her painted out. |
| Kongo class (1942 fit) | `kongo-1942-oni-41-42.jpg` (plan), `kongo-1942-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", November 1942: the Kongo class sheet, page 35 of the same 600 dpi scans as Nagato's. Cut from the page, bow already to the right; the page's text beside the plan painted out. The side view rules a line at 30 feet as well as those from 45 up, and the plan draws her casemate guns trained abeam out over the side, which the tracer takes off her hull (`booms`). |
| Leander class | `leander-fm-30-50-1943.jpg` (plan), `leander-fm-30-50-1943-profile.jpg` (side view) | ONI 201 as condensed and printed for the 1943 FM 30-50, "Recognition Pictorial Manual of Naval Vessels" (War Department and Navy Department, 1943), <https://archive.org/details/FM_30_50_R_P_M_N_V_1943>: the "Leander class (4 units)" sheet, leaf 190 of the Internet Archive's scan, under the scanning library's grey watermark, which the tracer's threshold passes over. A small line plan, enlarged fourfold for tracing. About 700 pixels long before enlarging. |
| Lexington | `lexington-fm-30-50.jpg` (plan), `lexington-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the Lexington-Saratoga class, page 52, from the Internet Archive's scan (`https://archive.org/details/Fm30-50-nsia`, leaf 55, Public Domain Mark). A black and white scan, about 3.7 pixels to a foot. Cut from the page and turned bow to the right; the side view is also mirrored, the page printing it the other way up. |
| Mahan class | `mahan-fm-30-50.jpg` (plan), `mahan-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the Mahan class, page 130 (leaf 133), from the same scan as Lexington's. A line diagram with a side silhouette that has no scale. Cut from the page and flipped bow to the right, which swaps her sides. |
| Matsu class | `matsu-commons-1944.png` (plan), `matsu-commons-1944-profile.png` (side view) | SnowCloudInSummer, "Layout of armament of IJN Destroyer TAKE" (2009), Wikimedia Commons, CC BY-SA 3.0: <https://commons.wikimedia.org/wiki/File:Fig_of_IJN_DD_Take_1944-1945.gif>, licence <https://creativecommons.org/licenses/by-sa/3.0/>. Take, a plan and side view of her in June 1944 and again in August 1945, in flat colours outlined in black, 450 by 500 pixels, four pixels to the metre, with a scale of 50 metres; the drawing marks the placing of her single 25 mm guns as surmise. The June 1944 views cut from it and enlarged eightfold, pixel for pixel; the drawing's date and the key to her 25 mm guns painted out of the side view, which is cut at the waterline. Bow to the right, starboard at the foot of the plan, as drawn. |
| Mizuho class | `mizuho-oni-41-42.jpg` (plan), `mizuho-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", April 1943: the Mizuho class sheet, page 94 of the same 600 dpi scans as Nagato's. Found on the page and cut from it by the builder's script, bow already to the right, with everything round the plan painted out. The manual takes Nisshin for a sister, so the record serves her too, though she differed. |
| Mogami class | `mogami-oni-41-42.jpg` (plan), `mogami-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", October 1942: the Mogami class sheet, page 127 of the same 600 dpi scans as Nagato's. It shows the class as heavy cruisers with ten 8-inch guns, before Mogami's rebuilding as an aircraft cruiser in 1943. Cut from the page, bow already to the right; the page's text beside the plan painted out. |
| Mutsuki class | `mutsuki-oni-41-42.jpg` (plan), `mutsuki-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", June 1943: the Mutsuki class sheet, page 206 of the same 600 dpi scans as Nagato's. Found on the page and cut from it by the builder's script, bow already to the right, with everything round the plan painted out. |
| Myoko class | `myoko-oni-41-42.jpg` (plan), `myoko-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", October 1942: the "Nachi class" sheet, page 113 of the same 600 dpi scans as Nagato's. Cut from the page, bow already to the right; the page's text beside the plan painted out. |
| Nagara class | `nagara-oni-41-42.jpg` (plan), `nagara-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", November 1942: the "Natori class" sheet, page 151 of the same 600 dpi scans as Nagato's. Cut from the page, bow already to the right; the page's text beside the plan painted out. It takes the Nagara class and Abukuma as one class of six, so the record serves both. |
| Nagato | `nagato-commons-1944.png` (plan), `nagato-commons-1944-profile.png` (side view) | Alexpl, "Nagato1944.png" (2007), Wikimedia Commons, CC BY 3.0 (the file page names no author in its fields; it is Alexpl's upload, and Commons takes it as his own work): <https://commons.wikimedia.org/wiki/File:Nagato1944.png>, licence <https://creativecommons.org/licenses/by/3.0/>. Nagato as of mid-1944: a plan, side view and bow view in shaded colour, every edge drawn in black, 1,000 by 600 pixels, about 4.2 pixels to the metre by its scale of 225 metres. Each view cut from the drawing and enlarged fourfold, pixel for pixel; the author's signature, the drawing's title, the aircraft drawn beside her and the bow view painted out, and white below the side view's waterline for the tracer to find it. Bow to the right, starboard at the foot of the plan. The ONI 41-42 sheet it replaces (`nagato-oni-41-42.jpg` and its side view) is kept: the ship type symbols are traced from its side view (`art/silhouettes/`). |
| Nagato (1942 fit) | `nagato-1942-oni-41-42.jpg` (plan), `nagato-1942-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", Division of Naval Intelligence, October 1942: the Nagato class sheet, page 59 of the Internet Archive's 600 dpi scans (`https://archive.org/details/oni-4142`, "ONI4142 600dpi Scans.zip", Public Domain Mark). Cropped from the page, nothing else done to them. |
| Nelson class | `nelson-commons-1931.png` (plan), `nelson-commons-1931-profile.png` (side view) | Emoscopes (Andrew Arthur), "HMS Nelson (1931) profile drawing" (2001), Wikimedia Commons, CC BY 2.5: <https://commons.wikimedia.org/wiki/File:HMS_Nelson_(1931)_profile_drawing.png>, licence <https://creativecommons.org/licenses/by/2.5/>. A profile, plan and bow view of her as in 1931 at 1/450, in flat colours with black outlines, 1,965 by 1,026 pixels, about 2.76 pixels to the foot. Each view cut from the drawing and enlarged twofold, pixel for pixel; the bow view and the drawing's signature painted out, and the side view cut at the foot of her boot-topping, her waterline. Bow to the right, starboard at the foot of the plan. It shows her pre-war anti-aircraft fit; the pom-poms, Oerlikons and radar of her war service are not in it. Rodney takes the same record. |
| Nevada class | `nevada-fm-30-50.jpg` (plan), `nevada-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the "Oklahoma class", page 14, from the same scan as Lexington's (leaf 17). A line diagram with a side silhouette, about 5 pixels to a foot. Cut from the page and turned bow to the right. |
| New Mexico class | `new-mexico-fm-30-50.jpg` (plan), `new-mexico-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the "Idaho class", page 18, from the same scan as Lexington's (leaf 21). A line diagram with a side silhouette, about 5 pixels to a foot. Cut from the page and turned bow to the right. |
| New Orleans class | `new-orleans-fm-30-50.jpg` (plan), `new-orleans-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the New Orleans class, page 62 (leaf 65), from the same scan as Lexington's. A line diagram with a side silhouette that has no scale. Cut from the page and flipped bow to the right, which swaps her sides. Tuscaloosa takes the same record. |
| North Carolina class | `north-carolina-fm-30-50-1943.jpg` (plan), `north-carolina-fm-30-50-1943-profile.jpg` (side view) | FM 30-50, "Recognition Pictorial Manual of Naval Vessels" (War Department and Navy Department, 1943), <https://archive.org/details/FM_30_50_R_P_M_N_V_1943>: North Carolina, leaf 45 of the scan. A small plan and a side view with a scale of heights, about 2 pixels to a foot, under the scanning library's grey watermark, which the tracer's threshold passes over. |
| Northampton class | `northampton-fm-30-50.jpg` (plan), `northampton-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the Northampton class, page 78 (leaf 81), from the same scan as Lexington's. A line diagram with a side silhouette that has no scale. Cut from the page and flipped bow to the right, which swaps her sides. |
| Pennsylvania class | `pennsylvania-fm-30-50.jpg` (plan), `pennsylvania-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the "Arizona class", page 22, from the same scan as Lexington's (leaf 25). A line diagram with a side silhouette, about 5 pixels to a foot. Cut from the page and turned bow to the right. |
| Pennsylvania class (1943 fit) | `pennsylvania-1943-commons-1943.png` (plan), `pennsylvania-1943-commons-1943-profile.png` (side view) | US Navy, Bureau of Ships, "USS Pennsylvania (BB-38) drawing 1943" (about 1943), Wikimedia Commons, public domain: <https://commons.wikimedia.org/wiki/File:USS_Pennsylvania_(BB-38)_drawing_1943.PNG>. The base drawing for her camouflage designs: profile, plan and three end elevations in fine black line, 1,170 by 568 pixels, about two pixels to the foot. Plan and profile each cut from the drawing and enlarged fourfold, pixel for pixel; the end elevations, their labels and brackets, the title and the scale of frame numbers painted out of the profile. Bow to the right, starboard at the foot of the plan. Her fit as rebuilt in 1942-43, drawn from February 1943 (`FITS` in `src/ui/chart/ships/records/index.ts`); before it, and for Arizona, the class's own record. |
| Pensacola class | `pensacola-fm-30-50.jpg` (plan), `pensacola-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the Pensacola class, page 82 (leaf 85), from the same scan as Lexington's. A line diagram with a side silhouette that has no scale. Cut from the page and flipped bow to the right, which swaps her sides. |
| Porter class | `porter-fm-30-50.jpg` (plan), `porter-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the Porter class, page 126 (leaf 129), from the same scan as Lexington's. A line diagram with a side silhouette that has no scale. Cut from the page and flipped bow to the right, which swaps her sides. |
| Portland class | `portland-fm-30-50.jpg` (plan), `portland-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the Portland class, page 70 (leaf 73), from the same scan as Lexington's. A line diagram with a side silhouette that has no scale. Cut from the page and flipped bow to the right, which swaps her sides. Her bow is drawn in broken line, which the tracer loses, so the record's hull is read off the grid. |
| Renown | `renown-fm-30-50-1943.jpg` (plan), `renown-fm-30-50-1943-profile.jpg` (side view) | ONI 201 as condensed and printed for the 1943 FM 30-50, "Recognition Pictorial Manual of Naval Vessels" (War Department and Navy Department, 1943), <https://archive.org/details/FM_30_50_R_P_M_N_V_1943>: the "Repulse class (1 unit: Renown)" sheet, leaf 168 of the Internet Archive's scan, under the scanning library's grey watermark, which the tracer's threshold passes over. A small line plan, enlarged fourfold for tracing. It shows Renown as rebuilt; Repulse, lost in 1941 and never rebuilt, takes the same record. |
| Revenge (Royal Sovereign) class | `revenge-commons-1918.png` (plan), `revenge-commons-1918-profile.png` (side view) | Emoscopes (Andrew Arthur), "HMS Revenge (1916) profile drawing" (2001), Wikimedia Commons, CC BY 2.5: <https://commons.wikimedia.org/wiki/File:HMS_Revenge_(1916)_profile_drawing.png>, licence <https://creativecommons.org/licenses/by/2.5/>. A profile, plan and bow view of her as in 1918 at 1/450, in flat colours with black outlines, 1,595 by 813 pixels, about 2.52 pixels to the foot; drawn to R. A. Burt's drawings of her sister Resolution. Each view cut from the drawing and enlarged twofold, pixel for pixel; the bow view and the drawing's signature painted out, and the side view cut at the foot of her boot-topping, her waterline. Bow to the right, starboard at the foot of the plan. Chosen over the plan of Royal Sovereign in M. W. Burgess, "Warships To-day" (Oxford University Press, 1936), fig. 23, which Commons marks public domain as an anonymous work (`PD-UK-unknown`) though the book names its author, so the reason doesn't hold; that figure is also a half-plan of her decks and armour, with no superstructure to trace. Her flying-off platforms of 1918 are left out of the record. |
| Ryuho | `ryuho-oni-222-j.jpg` (plan), `ryuho-oni-222-j-profile.jpg` (side view) | ONI 222-J, "The Japanese Navy" (Office of Naval Intelligence, June 1945), <https://archive.org/details/ONI222JTheJapaneseNavy>: the outline plan of Ryuho on the "Zuiho class" sheet, which it calls provisional; the side view is Zuiho's, leaf 44 of the scan. A line plan and a side view with a scale of heights, about 2.5 pixels to a foot. |
| Ryujo | `ryujo-oni-41-42.jpg` (plan), `ryujo-oni-41-42-profile.jpg` (side view) | ONI 41-42, the same scan as Kongo's: Ryujo's sheet, dated November 1942. A shaded plan and side view at 600 dots to the inch, cut from the page with its captions painted out. |
| Sendai class | `sendai-oni-41-42.jpg` (plan), `sendai-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", November 1942: the Sendai class sheet, page 163 of the same 600 dpi scans as Nagato's. Found on the page and cut from it by the builder's script, bow already to the right, with everything round the plan painted out. It takes Sendai, Jintsu and Naka as one class, so the record serves both of the data's classes. |
| Shiratsuyu class | `shiratsuyu-oni-41-42.jpg` (plan), `shiratsuyu-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", April 1943: the "Shigure class" sheet, page 192 of the same 600 dpi scans as Nagato's. Found on the page and cut from it by the builder's script, bow already to the right, with everything round the plan painted out. The plan is printed smaller on this sheet, about 3,300 pixels long, with her stern cut square. |
| Shokaku class | `shokaku-commons-1942.png` (plan), `shokaku-commons-1942-profile.png` (side view) | SnowCloudInSummer, "Figure of Japanese aircraft carrier SHOKAKU on October 1942" (2009), Wikimedia Commons, CC BY-SA 3.0: <https://commons.wikimedia.org/wiki/File:Fig_of_japanese_aircraft_carrier_Shokaku_in_1942.gif>, licence <https://creativecommons.org/licenses/by-sa/3.0/>. A plan and side view in flat colours, 1,100 by 500 pixels, about four pixels to the metre, with a scale of 50 metres. Each view cut from the drawing and enlarged fourfold, pixel for pixel; the drawing's title, its scale and the aircraft drawn beside her painted out. Bow to the right, starboard at the foot of the plan. Fuller than ONI 41-42's sheet of the same month, which the manual marked "based on incomplete information" and drew with one funnel and no lifts, and it agrees with photographs of her. |
| South Dakota class | `south-dakota-fm-30-50-1943.jpg` (plan), `south-dakota-fm-30-50-1943-profile.jpg` (side view) | FM 30-50, "Recognition Pictorial Manual of Naval Vessels" (War Department and Navy Department, 1943), <https://archive.org/details/FM_30_50_R_P_M_N_V_1943>: South Dakota, leaf 43 of the scan. A small plan and a side view with a scale of heights, about 2 pixels to a foot, under the scanning library's grey watermark, which the tracer's threshold passes over. |
| Tachibana class | `tachibana-commons-1945.png` (plan), `tachibana-commons-1945-profile.png` (side view) | SnowCloudInSummer, "Figure of Japanese Destroyer Tachibana" (2009), Wikimedia Commons, CC BY-SA 3.0: <https://commons.wikimedia.org/wiki/File:Fig_of_IJN_DD_Tachibana_1945.gif>, licence <https://creativecommons.org/licenses/by-sa/3.0/>. Tachibana in January 1945, a plan and side view in flat colours outlined in black, 450 by 300 pixels, four pixels to the metre, with a scale of 50 metres. Each view cut from the drawing and enlarged eightfold, pixel for pixel; the drawing's date, the key to her 25 mm guns and the small black marks drawn round her painted out, and the side view cut at the waterline. Bow to the right, starboard at the foot of the plan, as drawn. The same author's drawing of Sugi (September 1944) is of a Matsu, not a Tachibana, so was not used. |
| Taiho | `taiho-commons-1944.png` (plan), `taiho-commons-1944-profile.png` (side view) | Office of Naval Intelligence, ONI 41-42 weekly insert "Taiho CV-10" (1944), Naval History and Heritage Command photograph NH 111667, Wikimedia Commons, public domain: <https://commons.wikimedia.org/wiki/File:NH_111667_Recognition_photograph_of_Japanese_World_War_II_carrier_TAIHO_CV-10._Plans.tif>, 5,828 by 3,788 pixels. A shaded plan and side view drawn to a scale of 860 feet overall, about 5.75 pixels to a foot. A United States wartime estimate, drawn before she had been seen: where her written record differs (two lifts, where the sheet says three), her record follows it and says so. The plan is cut from the sheet, turned end for end to bring the bow to the right (which keeps her sides: starboard at the foot) and levelled by 0.16 degrees; the side view is cut to the same width, mirrored bow to the right and levelled by 0.13 degrees, with the sheet's scale of heights beside it painted out. A second sheet, NH 111668, is not used. |
| Takao class | `takao-oni-41-42.jpg` (plan), `takao-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", October 1942: the "Atago class, CA 9-10" sheet (Atago and Takao), page 119 of the same 600 dpi scans as Nagato's. Cut from the page, bow already to the right; the page's text beside the plan painted out. The manual gives Chokai and Maya a sheet of their own (page 125), not traced: the record serves them too, as sisters of the same layout. |
| Tennessee class | `tennessee-fm-30-50.jpg` (plan), `tennessee-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the "California class", page 34, from the same scan as Lexington's (leaf 37). A line diagram with a side silhouette, about 5 pixels to a foot. Cut from the page and turned bow to the right. |
| Tennessee class, as rebuilt | `tennessee-rebuilt-commons-1943.png` (plan), `tennessee-rebuilt-commons-1943-profile.png` (side view) | Office of Naval Intelligence, ONI 54-B card "Tennessee Class (BB)" (November 1943), Wikimedia Commons, public domain: <https://commons.wikimedia.org/wiki/File:ONI_identification_image_Tennessee_class_battleship.jpg>, 829 by 243 pixels, from the War Department's FM 30-50. A small line plan and a shaded side view of the ship as rebuilt, with her heights written beside them (bow 27 feet, stern 17, bridge 65, stack 93, mast 123). The plan, about 375 pixels long, is cut from the card and enlarged sixfold, pixel for pixel; the side view, drawn larger, is cut to its own width and enlarged about fourfold to the plan's scale, with the card's heights and heading painted out. Both are bow to the right as printed, starboard at the foot of the plan. The card names Tennessee and California, so the record serves both; West Virginia, rebuilt alike but with twin 16-inch turrets, does not take it. |
| Tenryu class | `tenryu-oni-41-42.jpg` (plan), `tenryu-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", December 1942: the Tenryu class sheet, page 139 of the same 600 dpi scans as Nagato's. Found on the page and cut from it by the builder's script, bow already to the right, with everything round the plan painted out. |
| Tone class | `tone-oni-41-42.jpg` (plan), `tone-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", April 1943: the Tone class sheet, page 133 of the same 600 dpi scans as Nagato's. Cut from the page, bow already to the right; the page's text beside the plan painted out. |
| Unryu class | `unryu-oni-222-j.jpg` (plan), `unryu-oni-222-j-profile.jpg` (side view) | ONI 222-J, "The Japanese Navy" (Office of Naval Intelligence, June 1945), <https://archive.org/details/ONI222JTheJapaneseNavy>: the Unryu class, her length an estimate and her side view provisional, leaf 38 of the scan. A line plan and a side view with a scale of heights, about 2.5 pixels to a foot. |
| Warspite | `warspite-fm-30-50.jpg` (plan), `warspite-fm-30-50-profile.jpg` (side view) | ONI 201, "Warships of the British Commonwealth", Division of Naval Intelligence, as condensed and printed for FM 30-50, "Recognition Pictorial Manual of Naval Vessels" (War and Navy Departments, 1943): the Warspite sheet, from East Carolina University's scan of the manual (`https://digital.lib.ecu.edu/11462`, image 281, about 500 dpi). A publication of the United States government; the library's own page gives its scan a rights statement for educational use, which the user has been told of. Cropped from the page, nothing else done to them. A line drawing, not a shaded plan. |
| Wasp | `wasp-fm-30-50.jpg` (plan), `wasp-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): Wasp, page 44, from the same scan as Lexington's (leaf 47). A line diagram with a side silhouette, about 5 pixels to a foot. Cut from the page and turned bow to the right. |
| Yorktown class | `sheets/enterprise-plan.png` (plan), `sheets/enterprise-sheet.png` (the sheet it was cut from) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the plan of Enterprise and her sisters, a line diagram with no scale. Traced by eye off a gridded picture of it rather than by `scripts/tracePlan.ts`, so it has no fit in `traced/`; her lifts are from ONI 54-R as printed in the 1943 FM 30-50 (`src/ui/chart/ships/records/yorktown.ts`). Enterprise, Hornet and Yorktown take the same record. |
| Yamato class | `yamato-commons-1945.png` (plan), `yamato-commons-1945-profile.png` (side view) | Alexpl, "Yamato1945.png" (2008), Wikimedia Commons, CC BY-SA 3.0: <https://commons.wikimedia.org/wiki/File:Yamato1945.png>, licence <https://creativecommons.org/licenses/by-sa/3.0/>. A plan and side view of Yamato as on 7 April 1945, shaded over flat colours, 4,177 by 2,026 pixels, about 15.5 pixels to the metre, with a scale of 13 metres. Each view cut from the drawing at full size, with 40 pixels of white added astern of her; from the side view the title, the three aircraft drawn beside her, the blue waterline and everything below the waterline painted out. Bow to the right, starboard at the foot of the plan. The record serves Musashi too, though she differed (her wing 6.1-inch turrets and fewer light guns when lost in October 1944). |
| Yubari | `yubari-oni-41-42.jpg` (plan), `yubari-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", April 1943: Yubari's sheet, page 157 of the same 600 dpi scans as Nagato's. Found on the page and cut from it by the builder's script, bow already to the right, with everything round the plan painted out. |
| Zuiho class | `zuiho-commons-1942.png` (plan), `zuiho-commons-1942-profile.png` (side view) | SnowCloudInSummer, "Figure of Japanese aircraft carrier SHOHO in 1942" (2009), Wikimedia Commons, CC BY-SA 3.0: <https://commons.wikimedia.org/wiki/File:Fig_of_japanese_aircraft_carrier_Shoho_in_1942.gif>, licence <https://creativecommons.org/licenses/by-sa/3.0/>. A plan and side view in flat colours, 900 by 450 pixels, four pixels to the metre, with a scale of 50 metres. Each view cut from the drawing and enlarged fourfold, pixel for pixel; the drawing's title, its scale, its signature and the aircraft drawn beside her with its caption painted out. Bow to the right, starboard at the foot of the plan, as drawn. Shoho's drawing rather than the same author's Zuiho of 1944 (<https://commons.wikimedia.org/wiki/File:Fig_of_japanese_aircraft_carrier_Zuiho_in_1944.png>), as the class's data is as of December 1941 and Shoho was sunk in May 1942: it shows the sisters as they began the war. It replaces ONI 222-J's line plan of Zuiho as sunk in October 1944. |

## Tracing tiers

Each class's drawing sits in one of five tiers, set by how its record was made, not by how good it looks. A
record's own header (`src/ui/chart/ships/records/`) says which. Classes drawn from another's record are in
brackets after it. Within a tier, classes are listed in name order, not ranked.

1. **Full tracing.** Every outline the plan shows, the decks, each tier of the bridge, turrets, funnels and the
   smaller fittings, is taken from the plan at its full size, from the tracer's own patches where they are whole
   and edge by edge off the plan where they are not, and checked against it, with its height from the sheet's
   side view. This is the standard the other tiers are to be brought up to; "Writing a full tracing" below says
   how. Fuso (Yamashiro), Hosho, Kongo (Haruna, Hiei, Kirishima), Lexington (Saratoga), Matsu, Nelson, Shokaku
   (Zuikaku), Tachibana, Warspite, Yamato (Musashi), Zuiho (Shoho). All but Lexington and Warspite are drawn
   from Wikimedia Commons drawings (11 December 2026), far fuller than the wartime manuals: those in flat
   colours (SnowCloudInSummer's, Alexpl's, Emoscopes') are measured colour by colour off their pixels, across
   and along her, rather than through the tracer's faces. Yamato's superstructure levels are each one outline,
   without their small recesses, and Fuso's pagoda breadths between the levels the plan shows are graded.
2. **First tracing.** The hull is the tracer's outline of the plan. Turrets, funnels, deckhouses and the bridge
   are read off the plan over a grid of hundredths of her length, as simple shapes, with heights from the side
   view. Light guns, boats and booms are mostly left out. Akatsuki, Akizuki, Aoba, Asashio (Kagero, Yugumo),
   Alaska, Atlanta, Benson (Gleaves), Chitose, Cleveland, Colorado, Farragut, Fubuki, Furutaka, Gridley (Bagley,
   Benham, Sims), Hatsuharu, Hiyo, Illustrious (Indomitable), Independence, Iowa, Ise, Ise as a hybrid carrier,
   Kent (Canberra), King George V, Leander, Mahan, Mizuho (Nisshin), Mogami, Mutsuki, Myoko, Nagara (Abukuma),
   Nagato (Mutsu), Nevada, New Mexico, New Orleans (Tuscaloosa), North Carolina, Northampton, Pennsylvania,
   Pensacola, Porter, Renown (Repulse), Revenge, Ryuho, Ryujo, Sendai (Jintsu), Shiratsuyu, South Dakota, Taiho,
   Takao (Maya), Tennessee, Tennessee as rebuilt (California), Tenryu, Tone, Unryu, Wasp, Yubari. Of these,
   Alaska, Illustrious, Iowa, Ise as a hybrid carrier, Nagato, Revenge, Taiho and Tennessee as rebuilt were
   drawn from Commons drawings on 11 December 2026 with their guns, light guns and fittings as well, short of a
   full tracing only in their superstructure (Nagato's drawing is small, Revenge's side guns and booms are read
   with doubt).
3. **By eye.** Nothing in the drawing is the tracer's, the hull included: the plan's dashed or broken outline
   defeats the tracer, or it draws a deck with no hull under it, so everything is read off it over the grid.
   Brooklyn (St. Louis), Essex, Fletcher, Portland. The Yorktown class (Enterprise, Hornet) is read by eye
   off a gridded picture of the plan rather than the plan itself, and has no fit in `traced/`, so the gallery
   can't lay her on her plan.
4. **From the written record.** No plan to trace; put together from recorded dimensions and descriptions, each
   part marked `offPlan` (`carrierFromRecord.ts`; see "No plan" below). Akagi, Hiryu, Kaga, Soryu.
5. **Likeness of her type.** No record: every other class is drawn as a generic ship of her type until she is
   traced.

A class moves up a tier when her record is redone, not when her plan is replaced. A better plan (a larger scan,
or the builder's general plans) is what lets a tier 2 or 3 record be redone as a full tracing.

## Fits at other dates

A class's record shows her at one date, her `asOf`. Where her fit changed in the war enough to see from overhead, a
record of her at another date is a fit (`FITS` in `src/ui/chart/ships/records/index.ts`): its own file
(`<class>-<year>.ts`), plan (`<class>-<year>-commons-....png`, a row "<Class> class (<year> fit)" here) and tracing
(`'<class>-<year>'` in `scripts/tracePlan.ts`), with the dates it holds for. The chart draws a ship from her class's
fit at the chart's time, or from the class's own record when none holds; the gallery shows each fit by its plan
(the "Fit" choice), `planCheck.ts` checks one by its tracing's name, and `shipShot.ts --fit` photographs one.

## Writing a full tracing

How Kongo's record was redone from a first tracing (11 December 2026), to be followed for the next. Two scripts
show and measure what `scripts/tracePlan.ts` traced, a third checks the record against it, and a fourth shows the
record drawn; their pictures go to `patches/`, which is not committed. The rules and the checklist after the steps
are what Kongo's record was corrected for in review, so the next is right the first time.

Patches split the plan by tone alone, and a plan's decks are often only a few shades apart, so for a full tracing
the tracer also reads the plan in three further ways. These are switched on by `faces` in the plan's `SOURCES`
entry; Kongo's settings are the ones to start from.

- **Faces:** every stretch of one flat tone, whatever the tone, bounded by an edge the plan draws. Faces are grown
  pixel by pixel. Neighbouring faces are joined where their tones match, or where no step in tone crosses their
  border (the print's tone drifting across one deck). So each deck, house and platform comes out as its own face,
  with its edge as drawn: the steps in a deck's side, and the recess cut into it round each casemate's shield. A
  face that fills the circle its box would hold is marked round, with its centre and radius: a casemate's shield,
  a tub or a searchlight.
- **Gratings:** grids of small dark cells close together in rows and columns, as a funnel's grating is printed,
  each with its columns and rows of cells.
- **Funnel mouths and casings:** a grating fills its funnel's oval mouth, its bars running across the whole of it
  so that the cells round the edge are cut off by the oval; only the whole cells are found as cells. Rays cast out
  from the grating's middle find where the light rim the plan prints round the mouth begins (the mouth's edge) and
  where it ends; the casing is the mouth with the rim's median width all round. A ray running into a printed
  shadow, or on into a tub beside the funnel, is dropped, so funnels of different sizes come out different and a
  neighbouring fitting can't stretch one.
- **Booms:** what `booms` (or a line drawing's `spars`) takes off the hull is kept, each piece as its box: the
  guns and booms drawn out over her side, from which a casemate gun's length is read.

- `node scripts/planPatches.ts <name> [from] [to] [--levels a,b] [--scale n] [--beam n] [--record] [--profile]`
  draws the plan between two stations, enlarged and ruled every 1 per cent of her length and every unit across,
  with each patch outlined in its tone's colour and labelled with its id. `--levels none` draws the plan bare,
  which is often the clearer for seeing what a shape is. `--record` draws the record's outlines over it in black.
  `--profile` draws the side view instead, ruled at the same stations and every 5 feet above the waterline.
  `--faces` draws the faces instead of the patches, each labelled with its id and tone, round ones yellow, with
  the gratings' cells in cyan and each funnel's fitted casing in green.
- `node scripts/planOutline.ts <name> <id,id...> [--half | --edge starboard|port] [--from x] [--to x] [--step n]`
  prints patches as outlines in ship units to paste into a record: a patch's own outline, simplified; or a shape
  astride the centre line as its starboard `half`, the mean of its two sides; or how far patches reach to one
  side over a stretch (`--edge`). `hull` stands for the hull, and ids from F are faces. For a deck's face, `--edge`
  keeps each cut-in and step at its corners. A round fitting at the edge cuts the edge in to the fitting's inner
  side, as the deck is cut round a casemate. A house standing at the deck's edge is given with the deck's id
  (`F261,F180`) so the edge runs round it. `--at x,y;x,y` names the patch and face under each point, to find which
  face is which deck. `--fittings` prints each funnel ready for a record (its casing as an `oval`, and its grating
  as `grating: { mouth, columns, rows }`, drawn with its bars across the whole mouth as the plan prints them) and
  the round faces paired port and starboard. `--section x,x,...` lists, at each station, the faces a cut from the
  centre line out to one side passes through, with their tones. A bridge's levels share their tones, so their
  faces are small and many, but each level's edge is the step found at the same place station after station.
- `node scripts/planCheck.ts <name>` checks the record against the tracing, for each fault Kongo's record was found
  to have: a funnel missing over a traced grating, drawn with a ruled grating instead of the traced one, or not
  the traced size; a casemate not on its shield or not as long as its barrel is drawn; a round fitting of the plan
  with nothing of the record there; and, to confirm, a raised planked deck that is not a main deck. It exits with
  1 while anything is wrong.
- `node scripts/shipShot.ts <class> [--port n]`, with a dev server running, draws her as the gallery does: at the
  size shown, three times as finely, and wiped half over the plan.

The steps:

1. **Check the side view's fit first.** Draw it with `--profile` and see that the sheet's waterline rule reads 0
   and its ruled lines read their heights. A sheet may rule more lines than its `heights` list says (Kongo's
   rules one at 30 feet below the 45), and the tracer then takes the wrong run of lines and puts every height
   15 feet out: list every ruled line. Fix `SOURCES` and retrace (`npm run build:plans`; only the traced files
   of the plans changed should differ).
2. **Check the hull.** Print it with `planOutline.ts <name> hull --half` and look for jumps. Anything drawn out
   over the side (Kongo's casemate guns, drawn trained abeam) is taken into the hull, and the rows between two
   of them filled out to a box; `booms` in the plan's `SOURCES` entry takes them off.
3. **Read the plan stretch by stretch,** 10 to 15 per cent of her length at a time, with patches and bare, and
   the side view over the same stretch. Name each shape: which deck each tone is (the side view says which
   levels there are), what stands on them, and which dark patches are the sheet's printed shadows rather than
   anything on the ship. ONI's shaded plans are lit from one side, so a shadow falls the same way off
   everything tall; on Kongo's the port side is crossed by them and the starboard side is clean.
4. **Run `--fittings` and draw `--faces`,** and take from them what the tracer recognised: each funnel at its own
   size with its own grating, the casemates at their shields' centres, and each deck from its own face. Every
   face a few shades off the deck round it, with an edge drawn between them, is a level of its own. Find its
   height in the side view and give it a part of its own, as Kongo's 30-foot deck under her bridge. Take a
   deck's edge with `--edge` from the clean side, so the recesses round its casemates come with it. For a bridge
   or tower, cut sections every half per cent with `--section`, follow each step from station to station, and
   give every level the side view shows a part of its own (platforms too, not only the houses between them).
   Look at every gun close up, bare: a mount is drawn as its barrels or as its shield end on, never as a box.
5. **Take other outlines from the patches where they are whole:** the hull, gun houses, funnel tops, round platforms
   and casemate shields usually are. Where a patch is broken by shadows or joined to its neighbours, read the
   edge off the ruled picture at full size instead, from the clean side and mirrored. Where one of several like
   parts is whole (one gun house of four), use its outline for the others, set by a mark each shows clearly,
   such as where its barrels leave it.
6. **Take heights from the side view,** each part's top and foot against the 5-foot rules.
7. **Write the record,** each group of parts under a comment saying what it is and where on the plan it came
   from, and its header saying how the record was made.
8. **Check it against the plan:** run `planCheck.ts` until it finds nothing wrong, and look at each thing it asks
   to confirm. Draw the record with `--record`, stretch by stretch, and correct what doesn't sit on the plan's own
   lines. Then draw her with `shipShot.ts` and go through the checklist below on all three pictures: the one at the
   size shown as well as the close one, as what is too fine to see is lost only there. Move the class up in
   "Tracing tiers" above.

The rules a full tracing keeps, each one a correction made to Kongo's record:

- **Every level is a part.** Each level the side view shows is a part of its own, at its own height and with its
  own outline: platforms as well as the houses between them, and each tier of a bridge, so a pagoda is built up
  level by level and not as a few stacked boxes. The small railed platforms the light guns stand on are levels too.
- **Decks have their edges as drawn,** cut back round each casemate's shield, stepping where the plan steps.
- **Timber or steel.** The main decks (her upper deck, forecastle and quarterdeck, and a house that carries the
  deck over itself, as Kongo's catapult house does) are planked. The levels above them (a shelter deck, a boat
  deck, a bridge's levels, gun platforms) are steel, unless the plan or the written record says otherwise.
- **Guns are guns.** A mount is drawn as the plan draws it, its barrels or its shield end on, on the platform it
  stands on; never as a box. Each barrel is as long as the plan draws it, read off the plan, not from a type's
  length.
- **Funnels are their own size,** each with its grating as traced: its bars across the whole oval mouth.
- **Read from the clean side,** and mirror; a printed shadow hides fittings on the other, which `planCheck.ts`
  asks to confirm rather than calling them missing.

The checklist for the pictures, with the plan beside them:

- Do the funnels differ in size as the plan's do, and does each grating fill its mouth, seen at the size shown?
- Does every deck edge cut in round its casemates, and step where the plan's does?
- Is every level of the bridge and the towers there, from its base to its top, with its own outline?
- Is every gun drawn as a gun, on its platform, as long as the plan draws it?
- Are the decks timber and steel where they should be?
- Laid on the plan with the Wipe, does every part sit on the plan's own lines?
- Is every departure from the plan marked, with its source (the Departures view), and nothing the plan draws left
  out without a `leftOut` entry saying why?

## Where the record departs from the plan

A plan is one source among others, and a recognition manual's is not always right: ONI 41-42 drew Shokaku with
one funnel, and a photograph of her starboard side shows two (her record has since been redrawn from a fuller
drawing, which draws both). Where the written record or a photograph says
otherwise, the record follows it, and says so, so that it is never a question afterwards which the drawing is
from:

- **A part the plan doesn't draw,** or draws otherwise, carries `offPlan` (`src/ui/chart/ships/record.ts`):
  `plan: 'added'` or `plan: 'differs'` with `drawn`, what the plan draws instead; `source`, what the part is taken
  from, named (her written record, a photograph and what it shows); and, where its kind doesn't say what it is,
  `what` (a funnel drawn as a block).
- **Something the plan draws that the record leaves out** goes in the record's `leftOut`, with where it is and the
  source that says it wasn't there. Nothing the plan draws is dropped silently.
- **Things no recognition plan draws** (arrester wires, painted lines, catapult tracks) are `added` too, their
  source saying so.

The gallery's "Departures from the plan" marks each of these on her picture, numbered, and lists them with their
sources; `planCheck.ts` lists them too, and doesn't ask to confirm a round face inside what is left out on
purpose. `shipShot.ts --marked` draws them.

## No plan

Akagi, Kaga, Soryu and Hiryu have no file here. ONI 41-42 as scanned was printed after Midway and has no sheet
for them; FM 30-58, "Identification of Japanese Naval Vessels" (War Department, December 1941,
`https://archive.org/details/Fm30-58-nsia`), has only solid black silhouettes: Kaga's overhead outline with
three gun positions a side, the same drawing again for Akagi with her island on the wrong side, and a side view
alone for the Soryu class. Their records are put together from the written record instead
(`src/ui/chart/ships/records/carrierFromRecord.ts`), each part marked `offPlan`, and are to be replaced
by tracings when a plan turns up.

Shinano and the Chitose class as carriers have no plan either, and are still likenesses of their types (Yamato
and Taiho, once here too, are now drawn from Commons drawings). ONI 41-42 has no sheet for any of them (its page of "CV-CVE escort aircraft carriers", August 1943, has
one side silhouette marked "probably Zuiho class" and no plan), and ONI 222-J of June 1945 covers only what was
still afloat, which by then none of them was.

A sheet's side view is cut to the same width as its plan, with the ruled height lines and the frame's top edge in
it: the script finds the waterline and the scale from those lines.

A sheet with no ruled height lines (Warspite's) is cut with the heavy rule under the ship left in: the script
takes the waterline as the lower edge of her side and the scale from her stated length along it.

A side view that shows the ship below the waterline as well, with no rule under her (Lexington's), is not given to
the script: heights are read from it by hand at the plan's scale, above the line of the sea drawn at her ends (row
617 of Lexington's, at 3.736 pixels to a foot). It draws her at her deepest draught, 32 feet, so her flight deck
stands 37 feet above the water.
