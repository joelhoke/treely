# Treely 1.3.0 · Collection review

14 December 2026 · 80 species · Growth model 1.1.0

![The globe centered on northeastern North America with a selected sugar maple](expansion/globe.jpg)

## Five groups of eight

Each milestone added eight trees after reviewing the preceding group. The initial motion comparison used sugar maple, weeping willow and coconut palm alongside plumeria, Madagascar dragon tree and fiddle-leaf fig. The full gallery samples growth at 25%, 65% and maturity. The five linked sheets show the final seed-42 reconstructions at a closer scale in Habitat under daylight.

Read each row from left to right for an isolated shoot, flower or young cone, fruit or mature cone, lower trunk and dispersal. Each camera frames its own subject. Compare sizes using the scale bar in Inspect. The [botanical accounts and model notes](../DATA.md) document the source and assumptions for each taxon.

| Milestone | Review focus and changes |
| --- | --- |
| [48 · Signature species](expansion/studies-48.jpg) | Checked heavy fig blades against ribbon leaves, the Kentia rachis and coco de mer fans. Separated the two plumeria follicles, exposed the red aril on nutmeg and removed the duplicate acorn below the cork oak cup. |
| [56 · Houseplants and figs](expansion/studies-56.jpg) | Checked the swollen ponytail base, palmate leaves, Norfolk whorls and juvenile rubber tree. The four new figs share a labeled section of the receptacle with the opening opposite the stalk. |
| [64 · Island endemics](expansion/studies-64.jpg) | Checked five-needle bundles, fleshy juniper cones, lacy petals and the jellyfish capsule. Cleared foreground sprays from the Yakushima and Norfolk cone studies. Toromiro carries a historical Rapa Nui label. |
| [72 · Tropical flowers and fruit](expansion/studies-72.jpg) | Checked the leafless purple ipê bloom, trunk fruit, hanging sausage tree fruit and the true fruit of cashew. Included the cashew nut and rambutan hairs in the replay focus bounds. |
| [80 · Extraordinary forms](expansion/studies-80.jpg) | Compared descending juvenile horoeka leaves with its adult crown. Checked the traveler’s two ranks from the side and the two maple wings. Turned bottlebrush spikes side-on and corrected camera clipping for a 6 mm eucalyptus capsule. |

The drawings and simulations are educational reconstructions. Branching, color, sampled foliage, bloom density, fruit development and flight paths vary in nature. The range links support approximate geographic examples. No field observations, physiological validation or pollination simulation are implied.

## Release checks

- All 45 automated tests passed. The suite exercises all 80 species, 19 fitted surveys, motion at 30, 60 and 120 Hz input, anchorage, contact, recovery, budget changes, seasonal scrubbing and replay. Comparing the first 40 with the previous release at seeds 42 and 179 and maturity 0.23, 0.65 and 1 produced byte-identical center buffers and identical CSV text in 240 cases.
- Camera tests sample the first 34% of growth at 0.1 percentage point intervals on portrait and landscape screens. Replay tests check the full housing before release, the camera and seed at separation, and the handoff to germination. The Traveler’s tree close-up follows a single seed from a row inside the split capsule.
- The gallery passed 473 reference views. The 16 full-size pear and cherry Inspect views were reviewed under daylight and golden hour. The new background foliage put three old fruit images over the 4/255 threshold. Side-by-side review showed aligned stalks and fruit, with differences in the surrounding canopy. Fresh captures passed against reviewed references at the same threshold. The maximum mean absolute channel difference was 1.521/255.
- Chrome reopened 76 static GLBs and one instanced GLB and exercised PNG, JSON and CSV, both environments, season previews, transparent exports and the 80 isolated shoots. Additional checks loaded the packaged modules, regenerated all 80 saved recipes and compared their CSVs.
- All 80 map locators centered the expected marker. The local texture has land within three pixels of every pin, including Lord Howe Island. At widths of 1,340, 390 and 320 pixels the app passed lazy loading, keyboard controls, search and filters, Rapa Nui selection and Inspect checks. Returning to toromiro preserved seed 752, daylight and Habitat. WebGL draw counters stayed still behind the atlas and stopped for both canvases on Pause breeze.
- Tallo regeneration from the checksum-verified CSV reproduced the release coefficients. The archive checks covered 80 adult thumbnails and their habitat equivalents, the local relief map, lazy globe module and software and export notices.

## Performance

The 14-tree Chrome benchmark ran 45 growing and 45 mature frames per tree with wind at full contact budget. All 28 pairs of measurements rounded to 60 FPS on the local desktop at 1280 × 720 and with the compact renderer at 390 × 844. The selection included weeping willow, cork oak, fiddle-leaf fig, Kentia palm, coco de mer and traveler’s tree.

The Habitat Inspect benchmark measures 2,052 frames per size over six species, including 90 frames of simultaneous canopy and shoot animation per specimen. Frame timings exclude initialization. The last column measures eight species switches separately.

| Chrome canvas | Frame interval, p95 | GPU time, median | GPU time, p95 | Switch to ready, median |
| --- | ---: | ---: | ---: | ---: |
| 1440 × 900 | 16.7 ms | 10.10 ms | 14.10 ms | 183.3 ms |
| 390 × 844 | 16.8 ms | 4.38 ms | 12.43 ms | 166.6 ms |

A physical phone was unavailable. The 30 FPS mobile target still requires a device run. See the [reproduction steps](README.md#inspect-review).

![A phone-sized fig study with the cutaway and labels](expansion/fig.jpg)
