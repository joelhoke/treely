# Comparing the models with field photographs

30 December 2026 · Fruitly and Treely · 44 views of 22 species

The [first release](fruitly-first-release.md) left 29 of the 44 audit images byte-for-byte unchanged. Seven of those were among the eight flagged views. In the eighth, American persimmon, the calyx had changed while the round fruit and its long stem still resembled the original.

The new review starts with those eight views. In the 505 worktree, open `.cache/field/board/index.html` or extract `.cache/field/field-review.zip` and open `index.html`. Select **First release** or **Original audit** for the earlier image. Select a picture and use the arrow keys to switch images in place. Each row includes the photo credit and license, the capture settings and a note on what to look for. **Extra controls** includes the seven cone releases and twelve pairs of Turkish hazel crowns.

All 44 new renders differ from both earlier versions. The gallery reports the share of pixels changing by at least 12 in any 8-bit channel over the full 984 × 800 frame. The percentage includes framing and the correction to transparent backgrounds behind out-of-focus twigs. Use the plant itself to judge the comparison. Lighting, pose, age, pruning and ripeness can all differ from the reference.

## The eight flagged views

| View | What to inspect |
| --- | --- |
| 18B · [Apricot](https://plants.ces.ncsu.edu/plants/prunus-armeniaca/) | The stalk is 3.2 mm long in the tree model. It joins the side of the bearing twig at the fourth of six knots. Look for rounded cheeks separated by a groove. |
| 18A · Apricot flower | Five folded petals overlap around a deep pink throat. The study isolates one flower. The photograph includes several blossoms and buds. |
| 16B · [Chinese chestnut](https://plants.ces.ncsu.edu/plants/castanea-mollissima/) | At tree seed 42, the first permanent branch moved from 3.55 m to 0.71 m. The lower limbs extend laterally and the canopy has gaps between tiers. |
| 16A · Chestnut burr | Branched spines now cover the face of the green burr. Inspect the tips in front of the hull as well as those at the edge. |
| 14B · [English walnut](https://plants.ces.ncsu.edu/plants/juglans-regia/) | The first fork dropped from 20.3% to 7.4% of tree height. The spread stayed at 16.4 m. The field tree still carries more foliage close to the ground. |
| 14A · Walnut hull | The two modeled sides now tear along uneven edges. Drying tissue and the exposed lining surround a ridged shell. The field hull shows more separate flaps. |
| 13B · [Large-leaf mangrove](https://www.aims.gov.au/sites/default/files/field-guide-tothe-mangroves-of-qld.pdf#page=27) | The connecting roots run beneath the mud. Irregular knees broaden at the surface. The illustrated mud level is an assumption. |
| 12A · [American persimmon](https://plants.ces.ncsu.edu/plants/diospyros-virginiana/) | Follow the tilted fruit from its four lobes to the dark blossom end. The extra views show the calyx from the stem end during growth and at maturity. |

## Other study groups

- **03–04 and 15.** The [Turkish hazel](https://plants.ces.ncsu.edu/plants/corylus-colurna/) carries three nuts in a leafy cluster with forked, hairy husks. The median primary branch angle is 86.9° across 252 branches. The [crown study](open-crowns.md) gives measurements for the ten crown revisions and the exposed roots.
- **05–09.** Follow five upright cones and two hanging ones through release and rewind. Look for the [deodar](https://www.conifers.org/pi/Cedrus_deodara.php) sprays, [balsam fir](https://www.conifers.org/pi/Abies_balsamea.php) resin, [noble fir](https://www.conifers.org/pi/Abies_procera.php) bracts and the overlapping edges on [spruce](https://www.conifers.org/pi/Picea_pungens.php) and [pine](https://www.conifers.org/pi/Pinus_strobus.php). Scale spacing remains regular. Tree 42 has an illustrative fallback for white fir and spruce. The successful tree seeds are 7 and 179, respectively.
- **10.** The historic [red maple](https://plants.ces.ncsu.edu/plants/acer-rubrum/) view is in autumn at 0.656. The bare twig checks timing. At 0.32, tree 42 has one surviving half. Tree 31 shows two separate kernels and wings on the same stalk. Tracing a released wing uses its own history.
- **11–13.** The [bur oak](https://plants.ces.ncsu.edu/plants/quercus-macrocarpa/) has a deep leaf waist and a hooked fringe. The extra views show the same branch before and after the acorn falls. The cup persists in Inspect and the nut travels alone. The [mangrove flower](https://www.nparks.gov.sg/florafaunaweb/flora/3/2/3260) has a fluted tube, twelve points and smaller bristled petals. Its developing propagule remains attached.
- **17–20.** The [pawpaw](https://plants.ces.ncsu.edu/plants/asimina-triloba/) has nine seeds in the reviewed section. Their modeled axes are 24.8 × 12.6 × 5.9 mm, with no overlap. The central cut slices the kernels while the photograph exposes intact coats. [Pomegranate](https://plants.ces.ncsu.edu/plants/punica-granatum/) has a low, multi-stemmed form at seed 42 and a single trunk at seed 1. The joined rind tears around uneven chambers. [Cara Cara](https://webarchive.ucr.edu/citrusvariety.ucr.edu/crc3994.html) sections use three individuals under matched lighting. The pink flesh is an illustration, without a calibrated color target.
- **21–24.** [Sycamore](https://plants.ces.ncsu.edu/plants/platanus-occidentalis/) has a single hanging head with a rougher edge and lifting bark flakes. [Banksia](https://plantnet.rbgsyd.nsw.gov.au/cgi-bin/NSWfl.pl?lvl=sp&name=Banksia~serrata&page=nswfl) retains dry styles between follicles that open by different amounts. Its model shows the complete head. [Loquat](https://plants.ces.ncsu.edu/plants/eriobotrya-japonica/) shows ribbed blades and two illustrative neighbors on the shared stalk. Sectioning isolates the tracked middle fruit. The Japanese maple views separate Bloodgood’s crown from [Sango-kaku’s](https://plants.ces.ncsu.edu/plants/acer-palmatum-sangokaku/) teeth and coral stem.

## Verification results

Both production builds passed. The combined suite passed all 744 tests. Running Fruitly separately passed the same 641 Fruitly tests. The catalogs still expose 408 species, 97 named selections and 495 Fruitly studies.

- We examined 103 changed images before updating 141 files across the two apps. That includes 65 baseline views, 18 atlas images and 20 Fruitly plates. The first all-in-one gallery run hit its 20-minute timeout. A complete rerun in 12 batches passed all 2,650 views across 408 species. The 408 shoot previews and 470 reimported Treely exports across 343 species also passed.
- All 495 Fruitly plates passed verification. The canopy, pigment, section and disposal checks passed for all 495 studies.
- In desktop Chrome we followed each of the 23 study keys at 1280 × 720 and 390 × 844. The 46 runs checked wind, playback, pause, reverse, reduced motion, transfer between apps and GLB reimport. Studio exports the intact specimen in GLB and records the cut in JSON. All seven cone sequences returned to the identical closed image on rewind.
- The performance check compares the pre-audit snapshot with this revision on the same machine. At each size, the test draws 45 growing and 45 mature frames with wind for each of the 22 parent species and three named selections. Every growing and mature run reported 60 FPS to the nearest frame per second, about 16.7 ms per frame in both versions. This test cannot detect differences above the display refresh rate. The archive includes each reading in `evidence/performance.csv`.

## Checking a change

The pre-revision source and assets are preserved in `.cache/field/working.tar`. The original audit and first-release evidence remain in `.cache/release1`. The capture scripts in `.cache/field/final` record the individual, tree, season and weather year where applicable. The gallery keeps the historical crops and uses the same crop rules for the new renders. Automatic fitting follows the changed geometry.

Across 143 trees, 28,704 orchard member identities retained their ordering. All 23 study keys reopened at the recorded branch and individual. The first 80 trees have an additional exact regression check. The original centerline buffers and CSVs for 474 cases still match the historical engine. Six pomegranate cases now have a separate fixture for the revised growth habit. All 480 cases are checked.

Run these from the worktree root. The isolated Fruitly suite overlaps the root suite.

~~~sh
node --import tsx --test tests/openCrown.test.ts tests/field-foliage.test.ts tests/replay.test.ts Fruitly/tests/field-*.test.mjs Fruitly/tests/orchard.test.mjs Fruitly/tests/canopy.test.mjs
npm test
npm run test:fruitly
npm run build
node --import tsx Fruitly/scripts/verify-plates.mjs
node --import tsx Fruitly/scripts/texture-parity.mjs
~~~

For the browser checks, follow the [Treely review workflow](README.md) and [Fruitly library review](../Fruitly/LIBRARY.md). The phone widths use desktop Chrome. The review does not measure performance on physical phones.
