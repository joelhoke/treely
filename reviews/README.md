# Blender review workflow

The explanatory text is © 2026 Joel Hoke, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The Python scripts in `scripts/blender/` use [GPL-3.0-or-later](../scripts/blender/LICENSE). The review images and packed scene are covered by the [Treely license](../LICENSE).

Open [the silhouette study](index.html) locally. It includes three Cycles views of each favorite, a first-build comparison for the stone pine, and a link to the [editable, packed Blender scene](pinus-pinea/pinus-pinea.blend). The scene is static, in metres and Z-up. The animated source of truth is the TypeScript model.

This adapts [Semichenko’s Blender workflow](https://x.com/semichenkko/status/2125607927939551327) to seeded trees. The build uses Blender’s [bpy Python package](https://pypi.org/project/bpy/4.5.4/) offline after installation. No live bridge, uploaded geometry, external model service or viewer add-on is needed.

## Reproduce the studies

Run from the project root after `npm ci`. The optional environment uses Python 3.11 and the Blender 4.5.4 module. The current project already has this environment under `.cache/blender`.

```sh
python3.11 -m venv .cache/blender
.cache/blender/bin/python -m pip install bpy==4.5.4 'numpy<2'
.cache/blender/bin/python scripts/blender/shoots.py
sh scripts/blender/favorites.sh
```

The final command rebuilds the five sets of views and updates the embedded measurements. It replaces the current generated pine scene. Keep original edits to that scene in a separate file. The historical `before` folder is a frozen snapshot from the first build. Its graph predates the final changes and cannot be regenerated using the current version alone.

For an arbitrary species, seed and normalized maturity after germination, run the two stages separately. A fourth argument to the studio command sets a job directory label and the fifth sets season, as in `npm run studio -- ginkgo-biloba 57 0.75 autumn 0.656`. The Blender study includes the woody graph, branch foliage, displaced bark, lifted edges, vertex pigments and bark normals. Use the browser GLB for seeds, cotyledons or young shoots during germination. The last argument to the Python script is the Cycles sample count. Add `--save` after it for a packed Blender file.

```sh
npm run studio -- ginkgo-biloba 57 0.75
.cache/blender/bin/python scripts/blender/review.py .cache/studio/current/ginkgo-biloba-57-0.75 .cache/ginkgo-review 8 --save
```

## Compare and revise

1. Record the species, stage, seed, projection and reference. Start with the measured height, spread and DBH from the engine. Verify which values came from surveys and which use artistic estimates.
2. Check trunk taper, attachment sites and silhouette first. Revise scaffold directions and terminal shoots separately. `scripts/studio.mjs` serializes the live renderer’s triangle buffers, texture sheets, per-instance transforms and colors. It checks every active parent connection before rendering.
3. `review.py` batches the instances into Blender meshes and renders front, side and oblique views with a fixed scale per specimen. It records triangle count, projected aspect, occupied area and ten horizontal silhouette bands. The crown-depth proxy starts at the lowest row filled over one quarter of the width. Root flares can confound this proxy, especially on sequoias. Inspect the images alongside the numbers.
4. Revisit the same tree in WebGL at sapling, juvenile, transition and adult stages. The Blender camera, denoising and studio illumination differ from the browser. The review renders use resting geometry and thin cutout foliage. The maximum gap checks centerlines, not surface welding or mesh intersections.
5. Run `npm test` and check the browser regression page before replacing accepted baselines. Inspect changed views before recording new references.

The mature pine check uses [Franck Miguel’s July 2017 photo near Marseille](https://www.conifers.org/pi/pi/p/pinea02.jpg) from [The Gymnosperm Database](https://www.conifers.org/pi/Pinus_pinea.php). In the on-screen projection the approximate canopy width was 734 px, tree height 630 px and lower stem width 40 px. These visual estimates give a projected width ratio near 1.17 and stem fraction near 0.063. The seed-42 Blender front ratio changed from 1.206 to 1.181. The modeled DBH fraction changed from 0.049 to 0.061. This single perspective image is a guide to appearance. It does not define true DBH, a population distribution or an independent validation set.

Rebuilding the four shoot sheets requires `cwebp` on the executable path. The Blender script keeps intermediate PNGs in `.cache/shoots` and writes lossless WebPs to `src/render/bakes`. The needle study uses curved individual needles emerging in pairs from sheaths. The conifer sheets show stone pine, giant sequoia, Norway spruce and European larch. The browser uses the rendered sheets as instanced sprays and loads the indexed Blender pine geometry in the adult shoot viewer. The broadleaf and palm studies use procedural geometry and their own masks.

## Refresh browser references

Run `npm run snapshots` and open the displayed loopback URL. Choose **Record** and wait for all 2,650 views. The server writes only to `.cache`. After review, run `npm run plates` to promote the full set into the atlas, regression gallery and habitat bakes. The script verifies every input before copying. Only species with seasonal foliage contribute winter habitat textures.

Stop the recording server and use **Compare frames** on the regular [verification page](http://127.0.0.1:5173/tests/visual.html). The gallery covers all 408 species at 25%, 65% and 100%, 375 opening views, two extra seasonal states for 355 species and 341 bloom views. The test checks bounding coverage and mean absolute pixel-channel difference at 96 × 86. The tolerance is 4 on a scale of 0 to 255. Baseline checks detect code regressions. A passing result says nothing about botanical accuracy.

### Root lifecycles

With the dev server running, choose **Test exports** on the [root lifecycle checks](http://127.0.0.1:5173/tests/visual.html?lifecycle=root). The check reloads GLB and JSON for the bud, young shoot and sapling of each of the 28 trees with this route. Append `&only=robinia-pseudoacacia` to limit the run to one species. Use `node scripts/establishment.mjs` for the buttons, playback, pause and switching routes with the same seed.

### Motion and lighting

The [motion audit](motion.md) includes matched clips, annotated frames and timings. With Chrome and Playwright available as described under [Inspect review](#inspect-review), run the following from the checkout under review. The comparison directory must contain the corresponding app source, assets and dependencies.

```sh
node scripts/motion.mjs before /path/to/comparison-checkout all
node scripts/motion.mjs after . all
```

Use `zoom`, `apple`, `trees`, `globe`, `clips`, `detail`, `live` or `profile` to isolate a pass. The script stores frames and JSON under `.cache/motion-audit/<label>`. Only the label `before` skips the new shadow and regrouping thresholds. Time the GPU passes separately from other browser jobs. The atlas checks in `scripts/atlas.mjs` exercise marker identity, reversal, focus, inertia and reduced motion. The regular test suite covers the replay clock, oriented contact, attachment continuity, seeking and juvenile ground clearance.

## Release 1.1.0 checks

On 14 December 2026 the local browser matched all 205 reference views. The export run reopened 40 static GLBs and one instanced GLB, including a 3,840 × 3,405 PNG dimension check and JSON and CSV consistency checks. The GLB fixtures cover the five favorites, red mangrove, apple and cacao. The flowering examples check meshes in bloom and fruit at maturity. The replay test compares the final dispersal transform with the seedling at stage zero across all 40 species.

The compact WebGL benchmark measured 60 FPS rounded to the nearest frame for the same eight seed-42 trees in both 1280 × 720 and 390 × 844 canvases. Each result uses 45 growth frames from 80% to 100% and 45 mature frames at the default season. This is a local browser measurement. It excludes initialization, close-up shots, peak bloom, export, user-interface costs and physical phone testing.

## Trees 161–408 and named varieties

The [field revision](field-revision.md) covers the 44 model comparisons, the [open-grown crown measurements](open-crowns.md) and the release controls.

The [first fruit and crown review](fruitly-first-release.md) lists the matched tree seeds, branch-angle measurements, maple histories and section checks for the 30 December field audit.

The [expansion inventory](expansion-505.md) links each profile to its tree, fruit or cone and sources. See the [cultivar guide](cultivars.md) and the [Studio checks](../Fruitly/validation/README.md) for the branch, material, cross-section and variety tests.

For a partial run, append repeated `only` parameters with the tree IDs to the visual test URL. The gallery, export and performance checks also accept this filter. For example, `?only=prunus-cerasus&only=juglans-regia` records sour cherry and English walnut. Review the 31 groups of eight in catalog order. Check growth, opening, adult foliage, bloom and applicable seasonal images. After a complete fresh capture of the 1,654 views, use `npm run plates -- --505` to copy only the new references. This keeps the first 160 trees’ images intact. The promotion script checks for missing inputs. Check for stale captures before using it.

For the close-ups, use `TREELY_START=160 TREELY_END=168 node scripts/inspect.mjs atlas505 expansion` and advance by eight. The end index is exclusive. Regenerate the inventory after updating Fruitly’s coverage file. Run `node --import tsx scripts/expansion.mjs --check` to check it against the current catalog.

### Rendering checks for the 505 collection

Use `node scripts/inspect.mjs atlas505 gallery` to compare 2,650 images with the saved references and `node scripts/inspect.mjs atlas505 exports` to reopen the exported models. The export review runs the original growth and season examples together, then checks every tree from 81 onward in groups of up to 24. Each group opens a fresh page so that Chrome can release large geometry buffers between groups. To repeat a single export, open the [black oak check](http://127.0.0.1:5173/tests/visual.html?only=quercus-velutina) and select **Test exports**.

With Treely running locally, open the [six-tree benchmark](http://127.0.0.1:5173/tests/visual.html?only=rhizophora-mangle&only=prunus-avium&only=prunus-cerasus&only=juglans-regia&only=bruguiera-gymnorhiza&only=fouquieria-columnaris) and select **Benchmark**. It pairs red mangrove and sweet cherry from the original library with large-leaf mangrove, sour cherry, English walnut and boojum tree. Chrome reported 60 frames per second for each tree during growth and wind at both 1280 × 720 and 390 × 844 on the development computer. The narrow canvas uses the compact renderer. This test does not measure performance on a physical phone.

Compare the [large-leaf mangrove](http://127.0.0.1:5173/?species=bruguiera-gymnorhiza&view=propagule&seed=179) with the [red mangrove](http://127.0.0.1:5173/?species=rhizophora-mangle&view=propagule&seed=179). Follow **Drift**, **Anchor** and **Leaves**, then check the different adult roots. Large-leaf mangrove grows low loops along its cable roots and buttresses at the trunk base. Red mangrove grows branching stilts. See the [Australian Institute of Marine Science field guide](https://www.aims.gov.au/sites/default/files/field-guide-tothe-mangroves-of-qld.pdf#page=27) for the large-leaf species. Loop dimensions and water levels are illustrative.

The compatibility check against `c25940e` matched centreline coordinates and CSV output for all 160 original species at seeds 42 and 179 and maturity 25%, 65% and 100%. The 167 original fruit studies also reproduced their earlier harvest outcomes for individual 42 in the first available year at the first listed location. Run `node --import tsx Fruitly/scripts/texture-parity.mjs` to compare the detailed skin, cut surfaces and canopy attachments in both apps for all 495 studies.

## Trees 81–160

See the [review record and ten sheets](beginnings.md) and [botanical accounts](botany-160.md). With Playwright available on `NODE_PATH`, run the following from the repository root. The first two commands use an existing development server. The remaining commands start their own temporary server.

```sh
node scripts/atlas.mjs http://127.0.0.1:5173
node scripts/establishment.mjs http://127.0.0.1:5173
node scripts/inspect.mjs atlas160 expansion
node scripts/inspect.mjs atlas160 checks
node scripts/inspect.mjs atlas160 performance
node scripts/inspect.mjs atlas160 bench
```

The sheet writer defaults to tree 81 through the end of the current catalog. Use `TREELY_START=80 TREELY_END=88` for the first eight and advance both offsets by eight for each subsequent group. It writes only to `.cache/inspect-review/atlas160`. Check opening and establishment, the four growth poses, shoot, reproductive detail and bark before copying a sheet to `reviews/beginnings`. The historical 523 views cover trees 81–160. The `--expansion` switch to `npm run plates` now includes every species after tree 80. Use it only after reviewing all those views.

## Bark review

Open the [matched comparisons and 20 catalog sheets](bark/index.html) locally. The [study notes](bark.md) include botanical sources, file sizes, timings and validation. With Chrome and Playwright available as described below, set `BEFORE` to the original checkout with dependencies installed. The December 2026 study uses `7fa95bf`.

```sh
export NODE_PATH="$PWD/.cache/review-tools/node_modules"
node scripts/bark.mjs before detail "$BEFORE"
node scripts/bark.mjs after detail
node scripts/bark.mjs after motion
node scripts/bark.mjs after exports
node scripts/bark.mjs after families
node scripts/bark.mjs after all
```

Review the output in `.cache/bark-review`. The detail run includes two seeds per tree, matched camera positions, the actual Inspect framing and a side-lit mesh reloaded from glTF. The motion check exercises camera travel, picking, wind, seasons, orbit and reverse playback. The export check compares every index, coordinate, normal, color and UV against the resting mesh at three ages. The families and all runs make eight-row sheets. After review, `node scripts/bark-sheets.mjs` writes the comparison images for the viewer. Gallery captures can be limited to one stage, for example `/tests/visual.html?stage=juvenile`. Use the full gallery for acceptance.

## Inspect review

For a manual run use [Benchmark Inspect](http://127.0.0.1:5173/tests/inspect.html) with the tab in front. The portrait canvas is 390 × 844 and the landscape canvas is 1440 × 900. Both use a fixed pixel ratio of 1. Each of ten trees contributes 90 animated shoot frames, 60 frames each of travel, scrubbing and rotation, 36 each of bloom and bark, then eight switches between species. Frame p95 measures the interval between animation frames. The GPU columns use disjoint timer queries and stay empty on unsupported browsers. A phone-sized desktop canvas and a physical phone are separate measurements.

The optional automated review requires Chrome and the `playwright` module. To install it outside the app dependencies and run the review, use the following commands.

```sh
npm install --prefix .cache/review-tools playwright
export NODE_PATH="$PWD/.cache/review-tools/node_modules"
node scripts/inspect.mjs current all
node scripts/inspect-frames.mjs current
node scripts/inspect.mjs current checks
node scripts/inspect.mjs current performance
node scripts/inspect.mjs current botany
node scripts/atlas.mjs http://127.0.0.1:5173
```

The first command after setup captures 16 full-size PNGs and times both canvas sizes. Use `views` or `bench` in place of `all` for a single stage. An optional third argument points at a comparison checkout containing the same benchmark page. The `checks` mode verifies deferred sheet loading on a pear-to-pine switch, renders all 408 shoot studies, and runs the complete gallery and export suite. Use `assets` or `shoots` to isolate the first two checks. Each run writes to `.cache/inspect-review/<label>`.

The `performance` mode measures the growth and wind benchmark at two canvas sizes. The `botany` mode captures a sheet per wave with isolated shoots, flowers or young cones, mature fruit or cones, bark and dispersal at seed 42. For the final command, start the dev server separately or supply the production preview URL. The [expansion review](expansion.md) records the checks and limitations.

The automation defaults to Habitat to keep the original Inspect references comparable. Use `TREELY_SETTING=terrarium node scripts/inspect.mjs case all` for a separate set of captures and timings. The `checks` run also switches the atlas between environments, checks which images load, and exercises terrarium replay, season previews, transparency and exports. It compares the camera at landing and at growth zero for apitong, barringtonia, black mangrove and banksia in both environments at 390 × 844. Run just those checks with `node scripts/inspect.mjs case terrarium`.

The Inspect comparison measures mean absolute RGB error within a native-resolution region around the subject or shoot in each 1440 × 900 capture. The tolerance is 4 out of 255. Check all pear and cherry views under daylight and golden hour before intentionally accepting a change with `node scripts/inspect-frames.mjs current record`. These test fixtures are excluded from the atlas and library builds.
