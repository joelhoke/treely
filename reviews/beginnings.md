# How a tree begins

14–15 December 2026 · Trees 81–160 · Growth model 1.1.0

Of the 80 additions, 78 begin with a seed. For Florida strangler fig and whitebark pine, the animal has already delivered it to a host fork or a cache. The other 76 follow a unit from the parent. The comparison sheets use the default route. Quaking aspen can also start from a root sucker.

For [Sicilian zelkova](http://127.0.0.1:5173/?species=zelkova-sicula&setting=habitat) and [King’s lomatia](http://127.0.0.1:5173/?species=lomatia-tasmanica), choose **Play lifecycle** from a whole-tree view or a close-up. The camera follows the trunk down to an X-ray of the parent roots, then zooms in on a bud. The same shoot stays visible while the parent and the soil window fade. The first wood appears at 13.5%. Measurements and adult exports cover one stem and its own tree. Zelkova retains occasional flowers and sterile fruit in Inspect. Lomatia has a crimson flower study and no fruit or seed stage.

## Comparing the two lifecycles

[Black locust](http://127.0.0.1:5173/?species=robinia-pseudoacacia) and 25 other trees offer both routes. Use **Seed lifecycle** to follow the default dispersal sequence. Choose **Root lifecycle** to descend from the current view to the bud. Close the timeline with **×** to choose again. Try the same seed number for both routes and compare the final measurements. Search for “root lifecycle” in Species for the full set. The [route list](../src/engine/rootOrigins.ts) includes a reference for each tree.

[Botanical accounts for all 80 additions](botany-160.md) · [Data and model notes](../DATA.md) · [Reproduction instructions](README.md#trees-81160)

![The bud on the lateral root of a Sicilian zelkova in Habitat, seed 179](beginnings/soil-cutaway.jpg)

## Ten groups of eight

The prototype covered aspen, zelkova and lomatia together. Each subsequent review focused on one group of eight, starting with those three trees and their five companions. Each sheet below has one row per species, in catalog order.

| Group and comparison sheet | Review notes |
| --- | --- |
| [81–88 · Clonal forests](beginnings/studies-88.jpg) | Started with the cottony aspen seed and two sterile trees. In the root studies the bud must stay on the lateral root when the clock reverses. Checked the camera approach from manual orbits and close-ups, the X-ray fade and deciduous leaf loss on locust, maple and beech. |
| [89–96 · Extraordinary beginnings](beginnings/studies-96.jpg) | Compared a host fork and a nutcracker cache with the normal release view. Checked the shoreline as the tide receded, the two apitong wings in rotation, the banksia follicle lips, the sandbox chambers and the impact split of the cannonball. |
| [97–104 · Ancient conifers](beginnings/studies-104.jpg) | Compared flat opposite dawn redwood sprays with radial needles, cedar short shoots and scale foliage. Checked hanging and upright cone positions. In the seasonal gallery the copper dawn redwood becomes bare. |
| [105–112 · Familiar giants](beginnings/studies-112.jpg) | Compared sycamore’s patchy upper trunk with white birch and its dark horizontal lenticels. Checked elm’s disc, the hornbeam’s three-lobed bract, a lime bract, acorn cup and spiny husks against the released units. |
| [113–120 · Flowering crowns](beginnings/studies-120.jpg) | Checked the two white bracts against the central head on dove tree and kept their bases attached during flutter. Compared open Yulan flowers with leafless cherry branches, fine silk tree filaments and flowers on older Judas tree wood. |
| [121–128 · African landscapes](beginnings/studies-128.jpg) | Checked the two rainfall phases of a Sahelian winter thorn. Moved the first visible branching of Grandidier’s baobab earlier after the intermediate tree read as a bare pole. Compared mopane’s paired leaflets and the fever tree’s green trunk. |
| [129–136 · American rainforests and highlands](beginnings/studies-136.jpg) | Checked the floss at opening and after release, plus the dark tracked seed, five valves and prickles on the trunk. Compared the coiled guanacaste pod, umbrella-like Paraná pine, small lenga nuts and the crown width of tabaquillo. |
| [137–144 · Australia and New Zealand](beginnings/studies-144.jpg) | Checked the shoulder and narrowing neck of the growing bottle trunk, opened follicles and white mountain ash stamens. Reframed juvenile mountain ash after it disappeared at thumbnail scale. Compared jointed sheoak twigs, macadamia whorls and the red base of a rimu cone. |
| [145–152 · Desert survivors](beginnings/studies-152.jpg) | Compared narrow juvenile poplar blades with toothed adult leaves at the same numeric seed. Enlarged the fine foliage samples of palo verde and khejri in canopy views. Checked the three-needle pine bundles, pale phantom trunk and arching pepper tree. |
| [153–160 · Fruit and spices](beginnings/studies-160.jpg) | Used the seeded Forari breadfruit from Efate. Checked the lateral cuts and midrib of its blades, the female head and the multiple fruit. Compared lychee’s rough rind with durian spines, the five ridges of star fruit, a clove bud and the persimmon calyx. |


### Reading a row

Each sheet uses seed 42 in Habitat under daylight. The camera fits each view independently. Compare the shape of a crown across the row and use the measurements in Inspect for absolute size.

1. **Opening, journey and establishment** show the parent at 44.8% of replay, the released unit at 68% and the landed seed at growth zero. Cannonball and breadfruit use 90.1% for the middle view to show impact and opening. For all four in-place beginnings, the first three pictures use growth at 0%, 3.4% and 6.5%.
2. **Emergence, 25%, 65% and mature** follow the same specimen from 11.9% growth through the woody transition to full height.
3. **Shoot, bloom or young cone, fruit or mature cone, and bark** isolate identifying structures. The two reproductive views use seasonal positions 15.5% and 65.6%. The labeled empty cell for lomatia records the absence of known fruit.

## Checks

The production build and all 60 automated tests passed. The 11 new checks cover the original trees, reproductive attachment, sterile organs, in-place starts, tides, seasonal changes, trunk and blade form, bract movement, fruit opening and continuity through release. The packaged engine also reproduced the mature CSV after JSON import for each of the 80 additions.

- **Preservation.** Replayed recipes from the original 80 species at seeds 42 and 179, at 23%, 65% and 100% growth. Every one of the 480 center buffers was byte-identical and every CSV matched in full. The [regression test](../tests/establishment.test.ts) retains a SHA-256 digest of those buffers and CSV strings in catalog order.
- **Measurements.** Regeneration from the checksum-verified Tallo CSV produced 21 additional fits for a total of 40. The other 120 profiles use reference estimates. See [the fitting method and record counts](../DATA.md).
- **Atlas.** Matched the 160 adult thumbnails and 231 habitat images against the built files. Checked every globe locator, the corresponding thumbnail, land near each point on the relief texture, names, aliases, filters, fact text, source links and the available Inspect buttons. Tested widths of 1,340, 390 and 320 pixels. The filters returned 121 flowering profiles, 71 with seasonal foliage, 89 evergreens, 28 island endemics, 10 houseplants and 24 conifers including rimu.
- **Playback.** Checked links, reversed the slider, paused and resumed at seed 179 in desktop Habitat, reduced-motion portrait Terrarium and landscape Terrarium. Checked all four in-place sequences, aspen flight, the two poplar blade types and single-stem measurements. In six additional 24-frame Terrarium studies the largest landing transform difference was 4.24 × 10⁻¹⁶. The ratio of camera distances at 13.6% and 13.5% was 1.0000–1.0108. Four portrait Habitat studies at seed 179 exposed an orbit limit that clipped the wings of apitong at the end of flight. After correction, the maximum landing error across apitong, barringtonia, black mangrove and banksia was 2.98 × 10⁻⁸. Their transition ratios were 0.9999–1.0112. The [browser check](../scripts/inspect.mjs) now exercises these four arrivals in both environments.
- **Visual references.** The gallery combines 473 existing views with 523 new ones. Its 996 images cover all 160 trees at three growth stages, 127 openings, 121 blooms and 268 seasonal views. The [comparison test](../tests/visual.ts) checks coverage and a mean absolute channel difference of at most 4 out of 255. The sheets above also show details and transitions outside the gallery.
- **Exports.** Reopened 216 portable GLBs across 94 profiles, including every addition and the openings of all four trees that start in place. Also checked instanced GLBs, 3,840 × 3,405 PNGs, transparent backgrounds, JSON recipe round trips, source credits, CSV rows and the Terrarium controls.

## Browser performance

The growth benchmark uses full wind on 26 trees, including all ten featured species and the two root openings. Each result covers 45 frames from 80% to 100% growth and 45 more at maturity. The compact measurements use a phone-sized viewport in desktop Chrome. Physical phone performance remains unmeasured.

| Growth and wind | Median growing / mature | Lowest growing / mature | Featured trees and both root profiles |
| --- | ---: | ---: | ---: |
| 1280 × 720 | 60 / 60 FPS | 60 / 50 FPS | 60 / 60 FPS |
| 390 × 844 | 60 / 60 FPS | 49 / 60 FPS | 60 / 60 FPS |

The two lower readings were for the existing fiddle-leaf fig. Rates are rounded to whole frames per second and exclude startup and export.

The Inspect benchmark uses ten mature trees. Each contributes animated shoot, camera travel, bloom, scrubbing, rotation and bark studies. The switch measurements include eight changes of species after the timed frames.

| Habitat, pixel ratio 1 | Frames | Frame interval p95 | GPU median | GPU p95 | Switch median | Switch p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1440 × 900 | 3,420 | 16.8 ms | 8.59 ms | 14.86 ms | 266.6 ms | 500.0 ms |
| 390 × 844 | 3,420 | 16.8 ms | 5.70 ms | 12.47 ms | 216.7 ms | 250.1 ms |

Each p95 column gives the time at or below which 95% of observations fell. Both viewport sizes ran on the same desktop hardware. Interrupted runs that timed out were discarded.

## Interpretation

The first shoot, geometry of underground connections, decay, tide and transport intervals are illustrative. The clock compresses different natural timescales. Crown proportions, material colors and reproductive counts are reference reconstructions. The linked accounts distinguish observations about a species from decisions about how to draw it. The browser checks confirm that the catalog points to the intended evidence. They cannot establish botanical accuracy or guarantee the future availability of an external page.
