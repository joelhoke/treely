# Fruit and crown review

This entry records the first release. See the [field revision](field-revision.md) for the subsequent models, comparisons and remaining differences.

30 December 2026 · `codex/treely-505` · comparison revision `4e539094091f`

The field audit covers 44 views of 22 species. The first release changes cone orientation, Turkish hazel scaffolds, red maple attachment and season, and four anatomical features. It preserves the original atlas and specimen keys. The comparison uses the local 505 worktree, including the expansion beyond `c25940e`.

## Reopen the cases

Treely tree seeds, Fruitly individual seeds and weather years are different inputs. Use the tree seed to enter Inspect. Let the tree supply its individual and historical season. Open Studio from that view to retain the branch address and cut. The two failed seed-42 controls keep their original histories and display an illustrative fallback without a section control.

| Audit | Tree | Successful tree seed | Observed individual | Weather year | Expected attachment |
| --- | --- | ---: | ---: | ---: | --- |
| 05 | Deodar cedar | 42 | 4076170894 | 2022 | Upright |
| 06A | Balsam fir | 42 | 1043077211 | 2024 | Upright |
| 06B | Noble fir | 42 | 3629765490 | 2023 | Upright |
| 07A | White fir | 7 | 3962820742 | 2020 | Upright |
| 07B | European silver fir | 42 | 1115637576 | 2023 | Upright |
| 08 | Colorado blue spruce | 179 | 92674839 | 2020 | Hanging |
| 09 | Eastern white pine | 42 | 2525812547 | 2018 | Hanging |

The stalk, scale axis and view follow the orientation in [the fruit collection](../src/engine/fruitly/collection.ts). The five upright species retain their axis as the scales leave. A detached noble fir bract follows its scale. Spruce and pine open on the hanging side. The banksia head keeps its own behavior. Compare the Oregon State accounts of [true firs](https://landscapeplants.oregonstate.edu/abies) and [deodar cedar](https://landscapeplants.oregonstate.edu/plants/cedrus-deodara).

## Turkish hazel · 03–04, 15, 25

Sample `corylus-colurna` at maturity 1 and season 0.39. Take `angle_deg` from [measurements](../src/engine/records.ts) for each first-order branch. The local trunk direction is the reference at each insertion. Each tree contributed 21 branches. The median over all 252 branches moved from **33.2° to 85.4°**.

| Tree seed | Original median | Revised median |
| ---: | ---: | ---: |
| 1 | 33.6° | 85.0° |
| 7 | 35.4° | 86.4° |
| 17 | 32.6° | 84.5° |
| 31 | 34.5° | 85.6° |
| 42 | 37.9° | 86.2° |
| 57 | 30.6° | 85.3° |
| 91 | 29.3° | 85.9° |
| 123 | 25.7° | 84.2° |
| 179 | 34.6° | 86.4° |
| 256 | 30.1° | 85.5° |
| 613 | 38.8° | 86.8° |
| 1024 | 34.7° | 85.0° |

Winter silhouettes at 0.947 expose the new departures and rising tips. The full-leaf crowns retain the high first fork and the trunk remains straight. The 75°–105° band is a regression check for these 12 trees. [NC State](https://plants.ces.ncsu.edu/plants/corylus-colurna/) describes the habit qualitatively. It supplies no population interval for branch angles.

The 47° profile still contributes to the original tip envelope. Reshaping the proximal path after sampling preserves the random draws, branch graph, terminal sites and fruit addresses, including seed 123. The [three-nut check](../Fruitly/tests/library.test.mjs) follows the cups and shells through opening and separation.

## Red maple · 10

The original tree seed 42, individual 2385594430, remains addressable. The sibling in the second slot, 2402372049, had insufficient pollen in 2024. The surviving wing appears in spring. The original autumn position in 10A shows the empty stalk.

| Tree seed | Outcome |
| ---: | --- |
| 31 | Two viable halves, 1909486025 and 1892708406, share the stalk and release on simulation day 167. |
| 3 | The tracked half releases on day 164. The sibling stays until day 175. |
| 1 | The sibling releases on day 166, ahead of the tracked half on day 173. |

Tree studies resolve the companion by cluster and slot. A Studio study with no tree address uses adjacent even and odd individual seeds to form a stable pair. Each half still develops independently. These paired renders add no new point loads.

The flowering stop remains at 0.155. The revised ripe stop is 0.32. At 0.656 the crop is gone. These normalized stops illustrate the sequence described by [NC State](https://plants.ces.ncsu.edu/plants/acer-rubrum/). The weather archive continues to supply the actual dates in Studio. Bloodgood and Sango-kaku retain their existing calendar.

For the transfer check, use tree seed 31, stage 5.35, a lengthwise section, 18° tilt and 4% depth. Reopen the paused link, reverse to 2.25, return to 5.35 and reopen on the branch. Compare individual, tree address, year, stage and plane.

## Diagnostic anatomy

| Case | What to inspect |
| --- | --- |
| [Bur oak](https://plants.ces.ncsu.edu/plants/quercus-macrocarpa/) · 11A | At 4.8 the projecting scales break the cup outline. Follow the acorn off the twig and check the hollow rim that stays behind. |
| [American persimmon](https://plants.ces.ncsu.edu/plants/diospyros-virginiana/) · 12A | Rotate above the fruit to see all four lobes. Check their bases against the shoulder as green turns orange. |
| [Large-leaf mangrove](https://plantnet.rbgsyd.nsw.gov.au/cgi-bin/NSWfl.pl?lvl=sp&name=Bruguiera~gymnorhiza&page=nswfl) · 13A | Look down the tube to count 12 points, then rotate to see the projecting cup around the smaller petals. Follow the young propagule into the fruit socket. |
| [American pawpaw](https://www.kysu.edu/documents/college-of-agriculture-communities-the-sciences/wiese03-022224.pdf) · 17 | Individual 42 in 2024 has nine seeds in staggered rows. Their modeled long, wide and thin axes measure about 24.8 × 12.6 × 5.9 mm. Their bounding boxes do not intersect and the minimum radial clearance from the skin is 8.2 mm for this individual. Inspect the longitudinal section at 0% and 4%, then the released seed. The pale centers in a cut are kernels. |

## Verification results

The four-file baseline passed 529 tests. The corrected root run passed 717 tests and both apps built. The isolated Fruitly run passed 621 tests, including the final noble fir bract check. The isolated total overlaps the root suite. The earlier run that exposed the maple stage mismatch was superseded.

The original 44 crops matched the field audit byte for byte. The seven closed cone renders also matched after release and rewind. We reviewed and updated 22 distinct reference views in 32 files, including the duplicate atlas, habitat and bloom copies. All 2,650 gallery frames passed. The export review reopened 470 models across 343 species. All 408 shoot previews and all 495 Fruitly plate and texture checks passed.

Each of the 13 subjects passed the playback, section and intact GLB checks in Chrome at both viewport sizes. The same-machine benchmark sampled 45 growing and 45 mature windy frames per subject and viewport. The median was 60 FPS before and after, approximately 16.7 ms per frame. The only rounded change was bur oak growth at 1280 × 720, from 59 to 60 FPS. These desktop viewport tests do not measure physical phone performance.

The local evidence bundle in `.cache/release1/field-review.zip` contains the matched gallery, capture settings, measurements, run logs and eight rollback patches. Extract it and open `index.html`. The original worktree snapshot remains in `.cache/release1/working.tar`.

## Repeat the checks

Run the following from this worktree. The full suite includes Fruitly. Its isolated result overlaps the full run.

```sh
node --import tsx --test tests/expansion.test.ts tests/render.test.ts Fruitly/tests/library.test.mjs Fruitly/tests/canopy.test.mjs
npm test
npm run test:fruitly
npm run build
node --import tsx Fruitly/scripts/texture-parity.mjs
node --import tsx Fruitly/scripts/verify-plates.mjs
```

With Chrome and the review dependencies installed, use the [snapshot workflow](README.md) and [Fruitly plate review](../Fruitly/LIBRARY.md). Check the 1280 × 720 and 390 × 844 views, ordinary playback, reduced motion, breeze, wind-off, reverse seeks, camera travel and GLB reimport. A Studio GLB contains the intact model. The study record carries the plane.

Only reviewed images were updated. The remaining field differences include conifer resin, bracts and scale thickness, the regularity of the hazel hooks and oak fringe, leaf and bark detail, and uncontrolled age, pruning and soil level in the crown references. A single field image cannot establish population variance, exact seed dimensions, or a color correction.
