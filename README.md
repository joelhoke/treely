# Treely

A living atlas of **505 entries** across **408 trees and 97 named varieties**. A species’ own fruit or cone belongs to that tree. See the [expansion inventory](reviews/expansion-505.md) for the 248 additional trees, 80 new selections and their sources. The [local atlas](http://127.0.0.1:5173/) opens on a mature stone pine in a terrarium. Follow a seed or a root sucker into a mature tree. Try both lifecycles with [black locust](http://127.0.0.1:5173/?species=robinia-pseudoacacia). See [How a tree begins](reviews/beginnings.md) for the earlier 80 species and their comparison sheets. See the [Blender comparison](reviews/index.html) for the form studies.

Treely is a visualization and exploratory morphology tool. The species, optional variety, numeric seed and stage reproduce a branching graph within a model version. The season controls the foliage separately. Stages have no assigned age. See [data, sources and limitations](DATA.md) before using the outputs in research.

[Fruitly](Fruitly/README.md) lets you follow a flower, fruit or cone from bud to seed release, cut it open and compare growing seasons. In **Inspect**, choose **Bloom**, **Fruit** or **Cone**. Use **Section** to see inside a modeled specimen on the tree. Click the specimen or choose **Inspect in Fruitly Studio** to continue at the same growth stage and browse [495 studies across 405 trees](Fruitly/LIBRARY.md).

## Licensing

**You can use exported trees in commercial projects for free.** The [export license](EXPORT_LICENSE.md) covers PNGs, GLB models, simulated measurements and replay settings. Keep the source credits with shared JSON profiles.

Treely's engine, renderer, interface, branding and original artwork are proprietary. The [software license](LICENSE) permits local builds, evaluation and generating exports. Contact [Joel Hoke](https://github.com/joelhoke) for a separate license to embed, host or redistribute Treely.

The original explanatory prose in this README, DATA.md and the Blender and reel guides is © 2026 Joel Hoke, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit Joel Hoke, link to the [source](https://github.com/joelhoke/treely) and license, and note any changes. The three [Blender Python scripts](https://github.com/joelhoke/treely/tree/main/scripts/blender) use GPL-3.0-or-later. See [third-party notices](THIRD_PARTY_NOTICES.md) for the data, software, fonts, textures and recordings.

## Run the atlas

Use Node 22.12 or newer, npm and a WebGL 2 browser. Fonts, foliage textures, the shoot mesh and globe relief are local. Blender and the raw Tallo file are optional development inputs.

```sh
npm ci
npm run dev
```

To run [Fruitly on its own](http://127.0.0.1:5177/), use `npm --prefix Fruitly run dev -- --port 5177` in a second terminal. Run `npm run test:fruitly` for the studio tests or `npm test` for both apps.

`npm run build` type-checks both apps and creates the atlas in `dist`, the standalone studio in `Fruitly/dist` and ES modules with declarations in `lib`. Serve `dist` at a web root with `npm run preview`. To install the library in another project, run `npm pack` after the build and install the resulting archive with `npm install /path/to/treely-1.3.0.tgz`. Package 1.3.0 retains the 1.1.0 growth model and its saved specimens.

## Explore

- **Terrarium** shows each tree in a glass case under studio light. Use the sun and moon beside Terrarium to compare the [light studio](http://127.0.0.1:5173/?theme=light) and the [default dark studio](http://127.0.0.1:5173/?theme=dark) from the same camera angle. The choice stays in the URL and applies to PNG exports. Zoom through the glass or open a close-up to see the details.
- **[Habitat](http://127.0.0.1:5173/?setting=habitat)** opens the outdoor scene at golden hour. Switching environments preserves the individual, stage, season and any lighting you chose. Link to either with `?setting=terrarium` or `?setting=habitat`.
- **Species** opens in Grid. Search by cultivar, common name, scientific name, alias, family, region, island or establishment terms such as “root sucker”, “host fork” or “bird cache”. Try “Dracaena marginata”, “Lord Howe” or “Rapa Nui”. The [flowering gallery](http://127.0.0.1:5173/?species=prunus-persica&view=flowers) previews 341 trees in bloom. Selecting a card opens a mature tree at the chosen phase. Thumbnails use seed 42.
- **Variety** in Inspect lets you choose a named selection and keep the same seed and stage. Try [Montmorency sour cherry](http://127.0.0.1:5173/?species=prunus-cerasus&treeVariety=prunusCerasus-montmorency). The [comparison guide](reviews/cultivars.md) covers the 35 selections with documented tree differences. The other 62 inherit their parent’s architecture and foliage.
- Switch to [Globe](http://127.0.0.1:5173/?view=globe) to browse representative origins. Drag to rotate, pinch or scroll to zoom, and choose a numbered group to see nearby trees. The list offers a locator and a link to the range source. With the globe focused, use the arrow keys, **+**, **−**, **Home** and **Space**. Both views share the filters, including 36 island endemics, 52 conifers and 10 houseplants. Selecting a species preserves your seed, lighting and environment. The globe loads on demand. Tree rendering pauses while you browse.
- The left and right buttons and arrow keys turn the camera 90° as one tree fades into the next. If you adjusted the view, the trees share the turn and the new one arrives at your chosen angle. **Inspect** stays open and updates for the new tree.
- **Play lifecycle** follows one seed from the same flower or cone as Inspect. Some fruit is eaten on the tree. Other fruit falls before it opens or is eaten. Watch the [fallen apple](http://127.0.0.1:5173/?species=malus-domestica&seed=42&season=.656&flight=.918) lose flesh in bites, then decay in place around the pips. A **Seeded example** label means the selected crop failed or formed no seeds, so the animation uses a successful crop of the same species. Inspect and Fruitly Studio retain the original outcome.
- The lifecycle controls stay visible while you explore Seasons or Inspect. Choose **Play lifecycle** or press **Space** to reveal the timeline. It stays available while paused. Direct links to a growth or dispersal stage also open the timeline. Scrub either way or choose a speed from 0.5× to 4×. At 1× the airborne portion takes at most three seconds. Seed-based growth takes 20 seconds after landing and seed exposure. Try [Kapok](http://127.0.0.1:5173/?species=ceiba-pentandra) or [a winged maple seed](http://127.0.0.1:5173/?species=acer-saccharum&light=daylight). Reduced motion stops wind and skips the flight and automatic camera moves.
- [Black locust](http://127.0.0.1:5173/?species=robinia-pseudoacacia), [quaking aspen](http://127.0.0.1:5173/?species=populus-tremuloides) and 24 other trees offer **Seed lifecycle** and **Root lifecycle**. **Space** starts the seed route by default. Close the timeline with **×** to choose again, or let the tree mature to bring back both buttons. Either route grows the same individual. Search Species for “root lifecycle” to find all 26.
- For [Sicilian zelkova](http://127.0.0.1:5173/?species=zelkova-sicula) and [King’s lomatia](http://127.0.0.1:5173/?species=lomatia-tasmanica), **Play lifecycle** moves from your current view down the trunk to a [root X-ray](http://127.0.0.1:5173/?species=lomatia-tasmanica&view=root). The camera follows a bud on a lateral root until the new shoot fills the frame. The parent fades as the shoot grows into a tree. At 1× the approach takes 2.7 seconds and growth takes 23.3 seconds. In **Inspect**, select **Root bud**, **Surface**, **Shoot** or **Tree** to watch growth move forward or backward and pause at that stage. You can change the destination mid-transition or drag the timeline to take over. Reduced motion goes straight to the selected stage. Zelkova has occasional sterile fruit. Lomatia offers a flower study only. The numeric **Seed** still selects a reproducible individual.
- [Florida strangler fig](http://127.0.0.1:5173/?species=ficus-aurea&t=0&view=shoot) begins in a host fork and [whitebark pine](http://127.0.0.1:5173/?species=pinus-albicaulis&t=0&view=shoot) in a nutcracker cache. Replay shows the bird's food source and then the fork or cache. The bird stays offscreen. A `flight` link to either root-only species opens growth at zero. Reduced motion skips dispersal for every species.
- Centered captions follow each stage as you play or scrub. Measurements start with the bud depth, deposited seed length or the falling unit and its release height. As the tree grows, look for its height, crown spread and trunk diameter.
- Trees with a fruit study progress through budding, bloom, petal fall, fruit set and ripening. After playback, drag back to about 78% for open blossoms or 88% for developing fruit. Choosing a season manually holds that season as you scrub. Replay starts the flowering sequence again.
- Ripe fruit and cones follow each species’ reference dimensions, with slight variation across the tree. For small fruit like [sweet cherries](http://127.0.0.1:5173/?species=prunus-avium&view=fruit&light=daylight), choose **Inspect → Fruit** to see the scale bar up close.
- **Seasons** appears beside the species arrows on seasonal trees after germination. Its panel opens along the left margin above the arrows, pauses growth and renders the same tree in four conditions. Select any image for an animated transition or step between growth stages with the panel arrows. **Cycle seasons** holds size constant. The normal growth control keeps the current season fixed. Reduced motion changes the selection immediately.
- Drag to orbit, scroll or pinch to zoom, and right-drag to pan. Opening a panel keeps your framing. Your zoom and pan scale with the tree when you switch species. Starting a lifecycle or choosing a close-up moves the camera to the subject. Use **R** to recenter, **F** for fullscreen and **H** to hide controls.
- Change the sun bearing or choose golden hour, daylight, overcast or studio lighting. Set an unsigned 32-bit seed to generate a different individual.
- Use **I** to inspect. Rotate or zoom the **3D shoot**, read the cited fact and compare the leaf dimensions. The stone pine uses a Blender needle mesh and ginkgo has five independently curved fans. The scale bar measures distances at the camera’s focal plane. Select a branch for its measurements and **Focus** to move closer.
- Inspect opens with a breeze. **Pause breeze** and **Resume breeze** control the canopy and isolated shoot together. Reduced motion starts them still and disables automatic globe rotation. Try [a fiddle-leaf fig cutaway](http://127.0.0.1:5173/?species=ficus-lyrata&view=bloom), [nutmeg and mace](http://127.0.0.1:5173/?species=myristica-fragrans&view=fruit) or [rainbow eucalyptus bark](http://127.0.0.1:5173/?species=eucalyptus-deglupta&view=bark).
- **Bloom**, **Fruit** and **Bark** move the camera from the tree to the selected detail. Follow [a peach blossom](http://127.0.0.1:5173/?species=prunus-persica&view=bloom&light=daylight) through fruit set or scrub the reproductive stage. Return from [a ripe pear](http://127.0.0.1:5173/?species=pyrus-communis&view=fruit&light=daylight) to **Bloom** to watch it drop and a new flower open. **Bark** keeps the current season and frames a characteristic part of each trunk. Compare the peeling patches on [American sycamore](http://127.0.0.1:5173/?species=platanus-occidentalis&view=bark&light=daylight) with the ridges near the base of [giant sequoia](http://127.0.0.1:5173/?species=sequoiadendron-giganteum&view=bark&light=daylight). See the [matched bark studies](reviews/bark/index.html) for both seeds. **Recenter** restores the whole tree.
- [Red mangrove](http://127.0.0.1:5173/?species=rhizophora-mangle&t=0&view=propagule&light=daylight) has four inspection stops. Choose **Drift**, **Anchor**, **Leaves** or **Stilts** to examine the transition from a floating propagule to an adult rooted in submerged sediment.
- **Sources** includes the fact and its citation, species references, Tallo record count, parameters and evidence. **Export** pauses playback at the selected stage.

Reopen a stage with `?species=ginkgo-biloba&seed=42&t=0.75&light=daylight`. Omitting `t` normally opens the mature tree. Explicit stages open paused. For a tree with two options, use [`lifecycle=root`](http://127.0.0.1:5173/?species=robinia-pseudoacacia&lifecycle=root&t=0.077) to select a root stage or [`view=root`](http://127.0.0.1:5173/?species=robinia-pseudoacacia&view=root) to inspect the bud. With `t=1`, set `flight` to pause in the replay. Release is at `0.46` and contact at `0.86`. Use `season` to set the annual phase, with `0.155`, `0.39`, `0.656` and `0.947` for the four comparison views. Jump directly to [a ginkgo spur](http://127.0.0.1:5173/?species=ginkgo-biloba&t=1&view=shoot&light=daylight), [pine bark](http://127.0.0.1:5173/?t=1&view=bark) or [the same sugar maple in four seasons](http://127.0.0.1:5173/?species=acer-saccharum&t=0.8&season=0.656&view=seasons).

## Library

The engine entry point uses no DOM, WebGL or Three.js. The rendering entry point needs a browser, a canvas with CSS dimensions, and a bundler that preserves URLs relative to `import.meta.url`.

```ts
import { generateTree, catalog, measurements, toJSON, toCSV } from 'treely'
import { createTreeRenderer } from 'treely/render'

const tree = generateTree({ species: 'pinus-pinea', seed: 42 })
const specimen = tree.sample({ maturity: 0.75 })
const renderer = createTreeRenderer(document.querySelector('canvas')!, {
  interactive: true,
  preloadSpecies: tree.species.id
})
await renderer.ready
renderer.draw(specimen, { lighting: 'golden-hour' })

const rows = measurements(specimen)
const json = toJSON(specimen)
const csv = toCSV(specimen)
const image = await renderer.png()
const asset = await renderer.glb()
console.log(catalog.map(p => p.id), rows.length, image.size, asset.size)
```

On trees with `tree.species.rootOrigin`, use `tree.sample({ maturity: 0.08, lifecycle: 'root' })` for the alternate route. The default sample still follows `tree.species.origin`. Read `specimen.origin` for the active route. Root selections survive a JSON round trip and appear in GLB metadata.

Use `renderer.draw(specimen, { setting: 'terrarium', terrariumMode: 'light' })` for the light studio. The case defaults to `'dark'`. Both modes use the same lighting presets. The rendering library defaults to `'habitat'` for existing callers. Pass the options on every draw. The `transparent` flag hides the entire environment in either setting.

Use a steady time in seconds to hold a breeze pose, or `wind: 0` for rest. The renderer keeps up to 72 nearby blades in the contact simulation, or 24 with `compact: true`. The app lowers this budget first on slow frames. The [motion notes](DATA.md#wind-and-leaf-contact) cover the independent implementation and its limitations.

The host owns the frame loop. Call `draw` each frame for wind and interactive camera damping. Reuse the same specimen while the stage is fixed. Call `renderer.dispose()` when finished.

```ts
const start = performance.now()
function frame(now: number) {
  const maturity = Math.min(1, (now - start) / 20000)
  renderer.draw(tree.sample({ maturity }), { time: now / 1000, wind: 1 })
  if (maturity < 1) requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
```

### Typed interfaces

| API | Contract |
| --- | --- |
| `registry`, `catalog`, `getSpecies(id)` | The registry preserves recipe order. Catalog profiles include `aliases`, `nativeRegion`, `islands`, `islandEndemic`, `houseplant`, `location`, `foliage`, dimensions, evidence, references, survey fits and a typed `funFact` with `text`, `sourceTitle` and `sourceUrl` |
| `cultivarsFor(profile.form)`, `cultivars` | Named selections for one parent or the whole atlas. Each selection has a unique key, source and optional habit changes |
| `generateTree({species, seed, treeVariety})` | Persistent model. The optional `treeVariety` takes a selection key. Unknown species, mismatched varieties and invalid seeds throw. The default seed is 42 |
| `model.sample({maturity, season?})` | Stage from 0 to 1 inclusive, beginning with the dispersal unit. An optional independent season runs from 0 to 1, with 1 wrapping to 0 and full leaf at 0.39. Each sample owns its center buffer |
| `specimen.seedling`, `phase`, `debris` | Opening stage and dimensions, internal growth time and detached axes with frozen radii, transformed points and elapsed time |
| `seasonStops`, `seasonName(profile, phase)`, `seasonTransition(from, to)` | Comparison fractions, habitat-appropriate labels and a transition with `duration` in ms and a continuous `at(ms)` sampler. Use phase fractions in `[0, 1)` for transitions |
| `renderer.compareSeasons(phases, canvases)` | After drawing, render independent foliage states of the current specimen into equally sized 2D canvases |
| `specimen.reproduction` | Relative bloom, fruit development and ripeness plus a label. Null for profiles without a display model. Cone species have zero bloom |
| `hasFlight(profile.origin)`, `reproductiveAttachment(adult)` | Test for an aerial opening before requesting a replay clock. Attachment geometry is available even when flowering never produces a viable seed |
| `dispersalSite(adult)`, `replayTiming(adult, pacing?)` | Parent attachment and replay clock. Use `physical` (default) or `cinematic` for both the clock and renderer. Pass `{dispersal: clock.progress(elapsedSeconds)}` to `draw` until `clock.duration`, then draw stage zero. Use `clock.secondsAt(t)` to seek and `clock.physicalElapsed(airborneElapsed)` to sample the physical fall |
| `fruitDevelopment(species, season)` | Phase, explanatory note, petal loss, expansion and ripeness for the tracked organ on a profile with a display. Sample a mature model from season 0.155 to 0.656 and draw it with `{reproductiveFocus:true}` to follow that site |
| `bloomTransition(from)` | Sample the next bloom with `at(ms)` for season and `renewal(ms)` for the draw option during fruit drop and bud opening |
| `replayParent(adult, t)`, `releaseStage(adult, t, clock)` | The parent’s seasonal state during replay and an explanatory label and note for the current frame |
| `releaseMotion(t, clock)` | Normalized replay state, remaining height fraction and parent opacity. `clock.fall.at(secondsSinceRelease)` returns downward distance in metres and speed in m/s. The legacy `replaySeconds` constant only supports fixed-length playback |
| `model.axes` | Parent-first graph with stable IDs, parent sites, bud times, durations, shedding and radii |
| `specimen.centers` | Flat `Float32Array` in metres. Read x, y, z and radius starting at `4 * (axis.offset + j)`. Y is up |
| `pointAt(s,b,j)`, `measure(s,b)`, `measurements(s)` | Point, single-axis record and all active records |
| `createTreeRenderer(canvas, options)` | `interactive` enables orbit controls. `compact` reduces grass density, shadow resolution and ginkgo mesh subdivisions. `dispersalPacing` sets the default replay clock mode. `preloadSpecies` accepts a catalog ID and limits the first foliage load to its sheet, if needed. Omitting it preloads all four conifer sheets |
| `renderer.ready`, `await renderer.whenReady()` | The first promise covers the selected preload. After drawing, the method waits for the current tree’s foliage, bark and habitat. PNG and GLB exports await it automatically. Bark and foliage have procedural fallbacks |
| `await renderer.prepareInitial(model)` | Optional. After `renderer.ready`, build the first tree’s geometry and start loading bark. Schedule `draw` in the next animation frame to separate construction from shader compilation. Drawing another model discards the prepared tree. |
| `renderer.draw(s, options)` | `setting`, `lighting`, `azimuth` in degrees, `time` in seconds, `wind` factor, `contactQuality` as a fraction of the device budget, `foliage`, `reproductive` (defaults to the foliage setting), `order`, `selected`, `autoFrame`, `quality` as pixel ratio, `litter`, `panelShift`, `panelLift`, `reproductiveFocus`, `barkFocus`, `focusTravel`, `speciesTurn`, `renewal`, `dispersal`, `dispersalPacing` and `transparent` |
| `renderer.pick(x,y)` | Branch ID or null. Normalized device coordinates run from −1 to 1 with positive Y up |
| `renderer.focus(id)`, `renderer.focusBark()`, `renderer.focusDisplay("fruit")`, `renderer.focusDisplay("bloom")`, `reset()` | Center an active branch, examine the trunk, frame visible fruit or flowers, or restore automatic framing |

### Export and replay

The Export panel offers a copy of the [export license](EXPORT_LICENSE.md). Sources links to the Tallo license, software terms and third-party notices. JSON and GLB files carry the same `attribution` object at the top level of the JSON and in the GLB tree node's `extras`. It identifies Treely's export terms and the Tallo dataset, paper, license and transformations for that species. PNGs stay watermark-free and CSVs retain their measurement columns.

- **PNG** produces a still-air image of the current camera and visible layers with a 3,840 pixel long edge.
- **GLB** contains the visible static tree with PBR base color, modeled bark relief and lifted edges, vertex colors, bark normal maps, seasonal foliage colors and visible reproductive structures. Detached litter is excluded. Standard core glTF meshes are the default. `renderer.glb({instanced:true})` produces a smaller file for viewers that support `EXT_mesh_gpu_instancing`. Neither variant includes animated wind, growth controls or scenery.
- **JSON** includes provenance, the species profile including `profile.funFact`, version, stage, seed, season, dispersal unit, reproductive state, adult attachment branch and node in `reproductiveSite`, detached axis IDs, metrics and centerline samples for every active axis.
- **CSV** includes the version, species, seed, stage, season and active axis IDs, parents, sites, lengths, diameters and insertion angles. A germinating seed with no active axes yields a header only. Blank angles indicate a degenerate direction. The stem angle uses vertical as its reference.

```ts
const recipe = JSON.parse(json)
const replay = generateTree(recipe)
if (replay.version !== recipe.version) throw Error('Use the recorded Treely version')
const restored = replay.sample(recipe)
```

## Verification and Blender

The [performance audit](reviews/performance.md) covers cold loads in both apps, tree generation, wind and Fruitly playback. After `npm run build`, run `node scripts/performance.mjs 5` to repeat the cold-load checks with Chrome and Playwright.

The [motion and lighting audit](reviews/motion.md) pairs recordings of the blackwood zoom, apple impact, seedling handoff, juvenile leaf clearance and globe regrouping with frame measurements. See [how to rerun the temporal checks](reviews/README.md#motion-and-lighting).

`npm test` checks all 408 sourced locations, four in-place openings, 474 legacy and six open-grown pomegranate centerline and CSV fixtures, geographic search, contact and spring recovery, budget transitions, seed determinism, fruit size through ripening and replay, fruit and twig attachment through wind, continuity at release, stage transitions, measurement replay, cited facts, fruit drop and rebloom, fall speeds, both dispersal clocks, fade continuity, camera framing and focus on portrait and landscape screens, landing transforms for every flight, the Blender study mesh and the five review specimens. See [the rendering workflow](reviews/README.md) for the Blender commands, the photographic comparison and recording new baselines.

With the dev server running, open [the browser checks](http://127.0.0.1:5173/tests/visual.html). **Compare frames** checks 2,650 views. **Test exports** reloads 464 static GLBs and two instanced GLBs, checks JSON and CSV records and verifies PNG dimensions. **Benchmark** measures 45 growing and 45 mature frames for each of 26 trees, including weeping willow, cork oak, two palms with contrasting leaves, fiddle-leaf fig and traveler’s tree. Desktop uses 1280 × 720 and compact uses 390 × 844. A narrow desktop canvas cannot establish physical phone performance.

[Benchmark Inspect](http://127.0.0.1:5173/tests/inspect.html) measures animated shoot studies, travel, bloom, reproductive scrubbing, fruit rotation, bark and species changes for European pear, sweet cherry, plumeria, fiddle-leaf fig, coco de mer, cork oak, Sicilian zelkova, dove tree, silk floss tree and breadfruit at seed 42. Keep the tab in front. Use `?compact` for 390 × 844 or `?desktop` for 1440 × 900. Each uses a pixel ratio of 1. The page opens in Terrarium. Add `&setting=habitat` to compare the outdoor scene. The page reports frame intervals and CPU time in milliseconds, with GPU times where supported. The [review workflow](reviews/README.md) includes 16 full-size Inspect comparisons under two lighting conditions.

The visual references were [Cloud Lab](https://github.com/lovisdotio/cloud-lab), [Boxlapse’s stone pine](https://www.youtube.com/watch?v=nGdX13RR-B0) and [Semichenko’s headless Blender workflow](https://x.com/semichenkko/status/2125607927939551327).
