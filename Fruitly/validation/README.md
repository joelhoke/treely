# Fruitly data and validation

Fruitly is an illustrative model of flower and fruit development. An individual’s history is simulated, even when its weather comes from a recorded year. It is unsuitable for predicting an orchard’s yield, frost losses or harvest date.

The [current study inventory](library.json) covers 495 studies on 405 trees. Regenerate it with `node --import tsx scripts/coverage.mjs` from Fruitly. It lists 398 species studies and 97 cultivars with the parent ID, model structure, fruit fact and citation, source links, tree habit overrides and complete weather windows. Each current study has at least three historical starts at every supported location. The historical checks below record earlier versions of the library. See the [expanded library](../LIBRARY.md) and [per-species coverage](library.json) for the regional weather archive and model details.

## Comparing the expanded collection

![Nine original studies paired with their new counterparts](expansion.jpg)

The 248 new trees and 80 new cultivars have 328 new picker images captured from the mature WebGL specimens. The [plate check](../scripts/verify-plates.mjs) verified the 495 files, their 288 × 288 dimensions, visible bounds and uniqueness. The comparison above places each specimen at picker scale. Relative fruit sizes differ in nature.

The [geometry tests](../tests/library.test.mjs) compare shader settings and mesh resolution within these nine families. They also check separate shell and kernel layers, the openings in pecan and walnut coverings, juice sacs in citrus and seed placement in loquat, pawpaw, star apple and persimmon. The [canopy comparison](../scripts/texture-parity.mjs) verifies that Studio and Treely use the same detailed skin pixels and expose the same section tissues for each of the 495 studies. The dimensions, surface relief and representative seed counts remain illustrations.

For berries with a few large seeds, the geometry tests also compare seed length to the parent profile and check that each seed fits inside the skin without overlapping its neighbors. The [release tests](../tests/release.test.mjs) compare wing outlines, veins and proportions with Treely’s germinating seed. Try [moringa](http://127.0.0.1:5177/?variety=moringaOleifera&growth=8) to see three wings, then compare them with the paired wings of [rosy trumpet tree](http://127.0.0.1:5177/?variety=tabebuiaRosea&growth=8).

## Pomegranate and shared surfaces

The [interactive Pluck example](https://pluck-pomegranate.semichenko-4261.chatgpt.site/) linked from [Semichenko’s post](https://x.com/semichenkko/status/2132274545406984596) provided a visual target for the wet arils and mottled rind. We adapted the [modeling guide](https://x.com/semichenkko/status/2125607927939551327) to the live WebGL renderer. The [angle sheet](angles.jpg) holds the lighting, individual and development stage constant while the camera turns. Each view is cropped to the visible specimen. Compare the silhouette, stalk contact and surface markings before examining the cut.

The [pomegranate comparison](pomegranate.jpg) uses individual 42 in 2024 at 1350 × 940 with Studio light. Each before and after pair shares one scale. The left and center views are at maturity. The right view is at 7.52 on the release timeline. The updated rind measures about 98 mm wide and 92 mm high. The calyx projects another 16 mm and overlaps the body by 4 mm. These are measurements of the model.

The [split rind close-up](rind.jpg) compares the same opening at 7.52 before and after the renderer began cutting through triangles along the tear. A thin red lip curls back from the porous pith. The renderer samples the grain using the closed fruit’s coordinates so the texture moves with the rind. The [split tests](../tests/release.test.mjs) check that no triangle spans the opening in any of the 15 studies that split after landing.

The central planes with zero rotation intersect 47 arils lengthwise and 58 across. The blade follows the actual triangles. A highlight simulates juice curving toward the edge while the cut geometry stays flat. The [tests](../tests/pomegranate.test.mjs) check that the arils fit within the pith, reappear in the same positions on replay and stay aligned with successive cuts. Uncut trees skip the internal meshes.

For 412 studies that supply one ripe skin color, the renderer varies the tint over broad patches and keeps smaller marks in place through ripening. [Material tests](../tests/materials.test.mjs) check the variation at low resolution on pear, cassia and pine, then rewind and compare the same skin. The [review commands](../LIBRARY.md#reproducing-the-checks) use the same studio controls as the app.

The [pomegranate timing sample](pomegranate-performance.json) used the development build in desktop Chrome at 1440 × 900 and 390 × 844. During a depth sweep the 95th percentile input time was 8.7 ms and 8.3 ms respectively, with a 16.7 ms frame interval at both widths. These measurements cover a phone-sized viewport on desktop hardware. To repeat the benchmark, prefix the `texture-bench` command with `ONLY=pomegranate`.

## Structure and texture review

These historical before and after captures cover the original 167 studies. Each pair uses the same individual, Studio lighting, stage, camera controls and 1152 × 810 viewport. Each image is cropped to fit the visible specimen. Every study has a whole view and two central sections. The 157 studies with a release stage also have a view at 6.8, giving 658 comparisons. The [exterior sheet](structures.jpg) and [interior sheet](interiors.jpg) show selected pairs. The [review commands](../LIBRARY.md#reproducing-the-checks) produce a searchable local gallery of all pairs.

The [inventory](library.json) records the opening method, what remains after release and representative seed counts for the expanded studies. In 111 studies the walls separate and in 43 the scales or paired bracts open. The other studies include whole fruit, capsules that burst, structures that break apart and the station-based orchard varieties. The point at which the model holds an opening and the length of time a case persists are illustrative choices.

The [lifecycle browser check](../scripts/library-review.mjs) follows sweet chestnut at desktop width and Queensland bottle tree at phone width. It jumps to a fully open specimen, applies two cuts, plays to release, clears the cuts, rewinds and reopens the saved cut. It compares the rendered images and checks that the intact GLB includes the attached strands. The [geometry tests](../tests/library.test.mjs) check the seed count at every opening shortcut, movement with the wall, discarded roots and the length of fray on successive cuts.

The [original timing samples](texture-performance.json) cover sweet chestnut, stone pine, old man banksia, rambutan, jackfruit and kapok. Local development builds ran in desktop Chrome at 1440 × 900 and 390 × 844. Each action uses 48 animation frames and omits the first six. Rotation uses pointer events. The development test moves the playhead through the final interval. The cut test sweeps the depth of a lengthwise section. Frame intervals measure time between animation frame timestamps. Input time includes event dispatch through `gl.finish()`. These samples describe desktop hardware at two viewport sizes. Physical phone performance remains unverified.

The 95th percentile frame interval stayed within 16.7–16.8 ms across both runs. The ranges below show the lowest and highest 95th percentile input times across the twelve study and viewport combinations. The largest increase for a cut was on old man banksia at 390 pixels wide, from 3.7 to 6.2 ms.

| Action | Before | After |
| --- | ---: | ---: |
| Rotate | 0.4–0.7 ms | 0.5–1.0 ms |
| Move through late development | 1.9–8.1 ms | 1.3–3.0 ms |
| Move the section | 3.2–5.2 ms | 4.2–6.2 ms |

### American sycamore and old man banksia

The [five-stage comparison](heads.jpg) follows individual 42 for both species. The sycamore releases groups of fruitlets with their bristles. Banksia retains both woody lips of each open chamber. The `heads` review checks the two late-stage shortcuts, rewind, sections and GLB exports. The same four captures of sweetgum and sheoak were byte-identical to the earlier pass.

For the follow-up measurements, run `ONLY=sycamore,banksia node --import tsx scripts/library-review.mjs .cache/heads texture-bench`. These 95th percentile input times use the same method described above. The 95th percentile frame intervals were 16.7–16.8 ms across these runs.

| Study | Viewport | Rotate | Late development | Section sweep |
| --- | --- | ---: | ---: | ---: |
| American sycamore | 1440 × 900 | 0.4 ms | 4.3 ms | 9.0 ms |
| American sycamore | 390 × 844 | 0.4 ms | 4.9 ms | 10.2 ms |
| Old man banksia | 1440 × 900 | 0.4 ms | 3.1 ms | 5.9 ms |
| Old man banksia | 390 × 844 | 0.3 ms | 1.9 ms | 8.9 ms |

## Historical coverage

The bundled [daily records](../../src/engine/fruitly/records.ts) include 45 complete station years from 2010 through 2024. Each station entry carries coordinates, station ID, links to both original data requests and one row of four packed values per day.

| Station | NOAA ID | Complete calendar years | Eligible orange starts |
| --- | --- | --- | --- |
| Yakima, WA | USW00024243 | 2010–11, 2013–14, 2016–21, 2023–24 | — |
| Wenatchee, WA | USW00094239 | 2012–15, 2017–21 | — |
| Fresno, CA | USW00093193 | 2010–24 | 2010–23 |
| Riverside, CA | USW00003171 | 2011, 2014–18, 2020–22 | 2014–17, 2020–21 |

[NOAA GHCN-Daily v3](https://doi.org/10.7289/V5D21VHZ) supplies daily minimum and maximum air temperature in tenths of °C and precipitation in tenths of a millimeter. The importer follows the [station file specification](https://www.ncei.noaa.gov/pub/data/ghcn/daily/readme.txt), requiring a blank quality flag. [NASA POWER](https://power.larc.nasa.gov/docs/services/api/temporal/daily/) supplies modeled SYN1DEG surface shortwave radiation in MJ/m²/day, stored to hundredths. The daily temperature display averages the two observed extremes.

The importer matches calendar dates, including leap days. Station observation intervals and POWER’s local solar day can differ. None of these stations measures the environment of a particular flower. An incomplete or flagged series excludes the whole year. A recorded orange start requires a complete following year. The year menu and Inspect identify generated weather. New crops beyond the archive use it automatically.

To reproduce the bundle, save the NOAA files as `<station ID>.dly` and the POWER responses as `yakima.json`, `wenatchee.json`, `fresno.json` and `riverside.json` using the links in the records. From Fruitly run `node scripts/weather.mjs <archive-folder> <output.ts>`. Compare the result to the bundled file before replacing it. Provider corrections may affect a future download. See [credits and provider terms](../../THIRD_PARTY_NOTICES.md#fruitly-growing-seasons).

Generated seasons sample 7–15 consecutive days within six calendar days of the target date from a different complete year at the same location. Minimum, maximum, precipitation and sunlight stay together. A fixed weather seed recreates the sequence. Across ten generated seasons per withheld station year, the mean absolute difference in monthly mean temperature ranged from 1.44 to 1.88 °C by station. Longest dry spells differed by about 24–47 days on average. Extreme durations are particularly uncertain. A wet day here means at least 1 mm, and a freezing day has a minimum below 0 °C.

## Cultivar and anatomy references

The links describe traits used as qualitative constraints. The renderer generates its own geometry, textures and colors. The model’s diameter in mm, shape ratio, heat sums, bloom offsets, pigmentation, simulated seed counts and loss odds are authored estimates. No specimen measurements were transcribed from images.

| Profile | Trait represented | Reference |
| --- | --- | --- |
| Royal Gala | Golden base and interrupted red striping | [National Fruit Collection](https://www.nationalfruitcollection.org.uk/full2.php?fruit=apple&id=6285) |
| Granny Smith | Green skin and pale lenticels | [National Fruit Collection](https://www.nationalfruitcollection.org.uk/full2.php?acc4=1976145) |
| Egremont Russet | Broad, bronze, rough surface | [National Fruit Collection](https://www.nationalfruitcollection.org.uk/full2.php?fruit=apple&id=1817) |
| Pink Pearl | Pale skin, pink bloom and pink flesh | [University of Arizona Extension](https://www.extension.arizona.edu/sites/default/files/2025-09/az2160-recommended-fruit-varieties-for-the-central-arizona-highlands-apple.pdf#page=16) |
| Regina | Dark skin and a lull in swelling while the pit develops | [Cherry development study](https://pmc.ncbi.nlm.nih.gov/articles/PMC4591669/#Fig1) |
| Rainier | Yellow skin, red blush and pale flesh | [Oregon State Extension](https://extension.oregonstate.edu/catalog/pnw-604-sweet-cherry-cultivars-fresh-market) |
| Lapins | Dark fruit and self-fertile flowers | [Oregon State Extension](https://extension.oregonstate.edu/catalog/pnw-604-sweet-cherry-cultivars-fresh-market) |
| Valencia | Older fruit can persist into another bloom | [University of California](https://class.ucanr.edu/sites/default/files/2020-09/335669.pdf#page=2) |
| Washington Navel | Seedless set and a small secondary fruit | [UC Riverside Citrus Variety Collection](https://citrusvariety.ucr.edu/crc1241B) |
| Moro | Internal pigmentation develops independently of rind color | [UC Riverside Citrus Variety Collection](https://citrusvariety.ucr.edu/crc3830) |

Additional anatomical guidance came from [Royal Gala development](https://pmc.ncbi.nlm.nih.gov/articles/PMC2287172/#F1), [apple anatomy](https://publications.gc.ca/collections/collection_2015/aac-aafc/A53-1737-1994-eng.pdf#page=5), [cherry pollination](https://extension.oregonstate.edu/catalog/pub/pnw-642-sweet-cherry-orchard-establishment-pacific-northwest-0), [rain cracking](https://extension.oregonstate.edu/catalog/pub/em9227) and [citrus development](https://www.frontiersin.org/journals/plant-science/articles/10.3389/fpls.2019.01167/full). Original publications and collection records retain their respective terms.

## Citrus sections

The [matching cross sections](pulp.jpg) use seed 42 in Riverside in 2020 at −7.4% depth. A transverse cut can look round even on an elongated fruit. [Valencia](https://idtools.org/citrus_id/index.cfm?entityID=8891&packageID=1179) can be longer than wide, [Washington Navel](https://citrusvariety.ucr.edu/crc1241B) ranges from round to oval and [Moro](https://citrusvariety.ucr.edu/crc3830) often has a flattened blossom end. [Citrus cross-section research](https://pmc.ncbi.nlm.nih.gov/articles/PMC8867066/) treats whole-fruit circularity and the variation in segment angles as separate measurements. The simulated pulp follows the broad shape of each specimen with local variation at each shoulder, membrane and tip. The exact contours are illustrative.

The [citrus comparison](citrus.jpg) follows one Riverside Valencia at two depths and across the equator. It also shows the two fruits of a Washington Navel and a seed in a Moro. The recorded Valencia uses individual 47 in 2020, with −2.3° tilt and 105° rotation. The [geometry tests](../tests/citrus.test.mjs) check adjacent wall vertices, midplane coverage, reversible cuts, vesicle positions and intersections with each sac's own ellipsoid.

The anatomy follows the descriptions of segment walls, juice sacs and seeds in [Sadka et al., figure 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC6775482/) and the [UC Riverside Washington Navel record](https://citrusvariety.ucr.edu/crc1241B). The [sweet orange tissue atlas](https://www.nature.com/articles/s41597-019-0162-y) informs the distinction between the outer peel, albedo, membranes and pulp. Fruitly approximates each juice sac as an ellipsoid. Counts, packing, membrane thickness, pigmentation and rates of enlargement are procedural. Cells can overlap, and the model omits their individual attachment stalks. The close-up shader blends the sac intersections with a continuous field of compressed cells. It estimates the effect of a reflective film on the exposed flesh. There is no liquid flow simulation.

## Browsing and loss

The [season tests](../tests/browsing.test.mjs) check the most recent harvest for each of the ten default individuals. They verify loss during bloom and after fruit set, including a return to the same terminal state after scrubbing. A single failed history ends at its loss event. Comparisons keep the full time range so the other history can continue. In the studio the dried specimen remains available for viewing. On the tree its load disappears at release. The animation is an illustration driven by the modeled loss date and cause.

## Model checks

The [validation script](../scripts/validate.mjs) simulates 100 individuals of each temperate cultivar in every available location-year. The comparison uses usual regional full-bloom dates on page 67 of the [USDA Washington Tree Fruit Acreage Report](https://www.nass.usda.gov/Statistics_by_State/Washington/Publications/Fruit/Tree_fruit%20Final_Revised_2-21-14.pdf#page=67), with Upper Yakima Valley and North Central River Zone as geographic approximations. A simulated individual’s opening day and regional full bloom are different measures. These differences illustrate scale and timing uncertainty.

| Location and species | Simulations | Simulated mean timing relative to regional date | Mean absolute difference |
| --- | ---: | ---: | ---: |
| Yakima apple | 4,800 | 7.51 days early | 10.86 days |
| Wenatchee apple | 3,600 | 5.34 days early | 8.50 days |
| Yakima sweet cherry | 3,600 | 2.18 days early | 9.38 days |
| Wenatchee sweet cherry | 2,700 | 2.77 days late | 9.95 days |

[Reproducible examples](fixtures.json) contain the size and retention estimates and a surviving and lost individual under both weather modes for every variety. The reference trees use seed 42. Planting, chilling, irrigation, pollinator populations, compatible pollen, physiological competition and branch stiffness lack site-specific calibration. The pollen model estimates overlap with possible donors and a background orchard supply. Individual seed development, losses and bending are approximations. Independent orchard validation of citrus timing, final sizes, retention rates and load response remains open.

## Material detail

The [surface studies](materials.jpg) pair a skin crop and a section from each of four individual fruits. Each pair uses the same 2020 history and seed. The [browser check](../scripts/review.mjs) measures a central 240 × 240 pixel region, switches between Studio and Golden hour, then returns to Studio. It also moves each cut away and back before comparing mean intensity. The [geometry tests](../tests/materials.test.mjs) check displacement, the wrap seam, the section normal, texture lifetime and the reuse of the same skin and interior meshes across growth stages.

The skin's larger undulations change its mesh. Small pores, exposed fibers, juice and wax change shading at the surface. Cut faces stay planar for alignment. The renderer estimates light diffusion and transmission from surface direction, distance through the fruit and distance to the cut. Pore sizes, wall structure and optical properties are artistic estimates. Treely scales mesh detail with the projected size of each flower and fruit. The specimen view retains its detailed mesh and volume shading during playback and scrubbing. Section cuts skip groups of triangles whose bounds miss the plane.

The `continuity` pass captures a 320 × 320 pixel region of a Washington Navel peel and cross section, a cut Royal Gala and a Regina cherry. It checks that the image changes during growth, stays identical when a scrub settles or playback pauses, and reaches the same ripe image as a direct jump.

The `repeat` browser pass cuts a Royal Gala into a half and then a quarter. It checks that rearming, missing and cancelling preserve the piece, then compares the quarter with a reopened JSON record. During **Clear cut** it counts opaque pixels frame by frame to check that the fruit grows back into view. With reduced motion enabled the intact model returns immediately.

## Rendering checks

The [collection sheet](collection.jpg) captures the original ten varieties at seven dates and three sections. Interactive tests in local Chrome checked the same typed record across the studio and Treely, replay after a loss, selection, a mobile layout, PNG capture and reloading standard and instanced GLBs. The existing Treely gallery checked 996 images across its 160 species. The existing Inspect benchmark across 3,420 frames per viewport measured 16.7 / 16.8 ms at the 95th percentile before integration and 16.8 / 16.8 ms afterward.

The [section checks](../tests/slice.test.mjs) cover projection after orbit and zoom, complementary planes, repeated presets, missed strokes and the guided sweep. [Tissue checks](../tests/anatomy.test.mjs) intersect the pedicel, stalk scar and leaf blades of all ten varieties, checking the cut vertices and the original world positions. The [Chrome review](../scripts/review.mjs) compares the visible silhouette with each drawn line on a Royal Gala, including a slice four pixels inside the peel, an orbited close-up and a touch swipe on a Washington Navel. It checks the opaque pixels on both sides outside a one CSS pixel margin for antialiasing. It also compares saved camera poses before and after mouse and emulated touch edits, interrupts preset animations and repeats the gestures with reduced motion enabled.

The archived [Fruitly timings](measurements.json) predate the removal of the branch view. They use two synchronized Royal Gala views, a tilted cut and a timeline sweep. Each case has 92 measured frames after warmup. Timing covers input dispatch and both draws, with requestAnimationFrame intervals measured separately. The values below are local Chrome measurements on the same computer. The narrow viewport simulates phone dimensions. Actual mobile GPU, battery and memory behavior remain unverified.

| View | CSS pixels | 95th percentile frame interval | Sampled peak JS heap | Retained before / after three comparison switches |
| --- | --- | ---: | ---: | ---: |
| Studio | 1440 × 900 | 16.7 ms | 94 MiB | 20 / 20 MiB |
| Treely branch | 1440 × 900 | 16.7 ms | 159 MiB | 78 / 78 MiB |
| Studio | 390 × 844 | 16.7 ms | 177 MiB | 30 / 33 MiB |
| Treely branch | 390 × 844 | 16.8 ms | 161 MiB | 80 / 80 MiB |

The review samples the browser’s JS heap during the sweep and explicitly collects garbage before recording retained values. GPU allocations and browser process memory are outside that measurement. Loading another specimen and opening a second renderer can take longer than the steady timeline sweep.
