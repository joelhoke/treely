# Fruitly

Explore **495 studies across 405 Treely trees**. The collection includes 398 species studies and 97 named varieties. Follow a blossom or cone bud through seed release, inspect an opening pod or compare the same individual in different growing seasons. Fruitly runs on its own and inside Treely’s Inspect panel. Both use the same development history, surface generator and section geometry.

![Eight studies with the skin intact and a matching section](validation/library.jpg)

See the [fruit and cone library](LIBRARY.md) for coverage, source links, regional weather and model limits. The [original ten studies](validation/collection.jpg) remain available.

Choose [Chandler walnut](http://127.0.0.1:5177/?variety=juglansRegia-chandler) or [Sexton walnut](http://127.0.0.1:5177/?variety=juglansRegia-sexton) and use **View on tree** to see the selected variety on its parent tree. To compare crown shapes at the same seed, open [Chandler](http://127.0.0.1:5178/?species=juglans-regia&seed=42&treeVariety=juglansRegia-chandler) and [Sexton](http://127.0.0.1:5178/?species=juglans-regia&seed=42&treeVariety=juglansRegia-sexton). The atlas counts 408 trees and 97 named varieties. Each generic fruit belongs to its tree.

Try the [pomegranate cross section](http://127.0.0.1:5177/?variety=pomegranate&individual=42&year=2024&growth=6&cut=90,0,0&pose=.21,1,.32,.83) or [inspect it on the tree](http://127.0.0.1:5178/?species=punica-granatum&seed=42&view=fruit). The [comparison](validation/pomegranate.jpg) shows how the rind, chambers and split changed.

## Start here

Use Node 22.12 or later, npm and a browser with WebGL 2. From the Treely root run `npm ci` once. Start the apps in separate terminals.

```sh
npm --prefix Fruitly run dev -- --port 5177
npm run dev -- --port 5178
```

In Treely, open **Inspect** and scroll past the 3D shoot and fun fact to **Close-ups**. Choose [Bloom](http://127.0.0.1:5178/?species=malus-domestica&seed=42&view=bloom), [Fruit](http://127.0.0.1:5178/?species=malus-domestica&seed=42&view=fruit) or **Cone**. **Section** sweeps a cut through the modeled specimen on its stalk. Press it again to reverse the cut. Click the specimen or choose **Inspect in Fruitly Studio** to follow that individual at the same stage with the section intact. The back arrow returns to your close-up.

![A Royal Gala apple cut open on its shoot in Treely, with the button to open the studio](validation/treely-section.jpg)

Choose **Play lifecycle** or press Space with the specimen focused to start at the bud. The camera frames the blossom and adjusts as fruit develops. Drag to turn the specimen or scroll or pinch to zoom. Either action gives you control of the camera through pause and resume. A full replay frames the specimen again. Use the recenter button or **R** to ease back to the original view. Drag or zoom to interrupt the move. With reduced motion enabled, the camera returns immediately.

Drag slowly and then flick the specimen to see the leaf tip trail your movement and settle. Switching varieties, seeds or weather turns the model and returns to your viewing angle and zoom. Smooth fruits change shape as they turn, including their stems and leaves. Try stepping from [royal poinciana](http://127.0.0.1:5177/?variety=flamboyant) to golden shower tree and African tulip tree. The closed pods and capsule share one outline through the turn. Blossoms, failed fruit, sections, opening walls and separate cone scales use a rotating dissolve. Reduced motion skips the turn and leaf sway.

The timeline stays available after playback pauses or finishes. Switching varieties brings back **Play lifecycle**. Each stage gets equal space on the timeline. Read the date for elapsed time.

- [Watch Royal Gala open](http://127.0.0.1:5177/?variety=gala&individual=42&year=2020&growth=0). Use **←** and **→** to browse varieties. With the canvas focused, use **Shift + ←/→** to orbit horizontally, **↑/↓** to orbit vertically and plus or minus to zoom.
- [Play a Rainier blossom through cold injury](http://127.0.0.1:5177/?variety=rainier&individual=42&site=yakima&year=2020&growth=0). The stem bends and the petals curl as the flower dries. The last interval ends on the loss date. Drag back through it to watch the changes in reverse. [The same individual in 2023](http://127.0.0.1:5177/?variety=rainier&individual=42&site=yakima&year=2023) ripens.
- [Compare the same apple in two years](http://127.0.0.1:5177/?variety=gala&individual=42&year=2020&other=2013&align=stage&growth=6&cut=90,0,0). The 2013 simulation loses its fruit. Choose **Play lifecycle** to follow both. After the loss, open the stage menu and choose **Last shared stage** to see both while attached. **Same date** matches the month and day. **Same stage** follows equivalent development. Orbit, zoom and the section plane travel together across views.
- [Cut a Washington Navel](http://127.0.0.1:5177/?variety=navel&individual=42&growth=6). Choose **Section** and swipe across the orange with a mouse, pen or finger. Try **Lengthwise** to see the secondary fruit or **Across** to explore its segments.
- [Reopen Valencia seed 47](http://127.0.0.1:5177/?variety=valencia&individual=47&site=riverside&year=2020&cut=-2.3,105,0.079). Move depth from 7.9% toward 44.3%. The cut passes from the central column through the sides of the segments. The profile of each juice sac changes as the plane passes through it. [Compare six citrus cuts](validation/citrus.jpg).
- [Open a Gala from Treely](http://127.0.0.1:5178/?species=malus-domestica&seed=42&fruitly=1&variety=gala&growth=1). The studio opens on the individual. Older branch and tree links also open their selected specimen.

**Varieties** opens the collection at the current specimen. Search by common name, scientific name or variety. Filter to **Fruit** or **Cones** and press Enter to open the first match. The arrows beside the variety number step through it. Each variety opens ripe in the most recent complete recorded season that supports a harvest for the current individual. During browsing, if that individual never ripens in this region, the studio announces a substitute seed. A study with a specified season keeps that season, including any loss. Use the die to enter a seed or pick a random individual. Open the season beside the arrows to change the weather while keeping that individual. **New crop** advances the flowering cycle and changes the starting traits, using a generated season if the following recorded year is unavailable.

**Inspect** (I) opens a rotatable seed, nut or dispersal unit and a sourced fact specific to the selected fruit, cone or variety. Seedless varieties and lost crops use a labeled species reference. The sterile fruit study shows its specimen instead. Below the fact, find the event dates, modeled conditions, source links and a way to play a known survivor. This last action explicitly selects a different example when needed.

## Inspect a surface

Start with [Royal Gala at maturity](http://127.0.0.1:5177/?variety=gala&year=2020&individual=42&growth=6). Drag the timeline forward to watch the flesh disappear in bites and follow a pip out of the core. At the last stop, use **Section** on the pip. Rewind to restore your original apple section. Try an [intact cherry pit](http://127.0.0.1:5177/?variety=regina&year=2020&individual=42&growth=7) or [seedless Valencia](http://127.0.0.1:5177/?variety=valencia&site=riverside&individual=18&year=2020&growth=7).

Open [sweet chestnut](http://127.0.0.1:5177/?variety=chestnut&growth=6.8) and turn the burr to see the needles, pale lining and glossy nuts together. For a study that opens before release, choose **Open with nuts** or **Open with seeds** in **Inspect** or **Development**. Make a cut, play through release, then drag the timeline back. The same nuts or seeds return to the same places. A fruit that drops whole, such as [sausage tree](http://127.0.0.1:5177/?variety=sausage&cut=0,0,0), keeps its contents until feeding.

Compare the [scales, sockets and spines](validation/structures.jpg) and [interiors](validation/interiors.jpg). Look for short frayed ends along the sliced fibers of a mango stone or coconut husk. In a naturally open [bottle tree pod](http://127.0.0.1:5177/?variety=bottle&growth=6.8), longer hairs remain on the wall after the seeds are gone.

[Compare Royal Gala in 2024 and 2019](http://127.0.0.1:5177/?variety=gala&individual=42&year=2024&other=2019&align=stage). Look for changes in the golden stripes, red blush and fine markings. The individual seed keeps the underlying shape recognizable. The location, year and weather seed give the peel a repeatable pattern, and light and moisture during ripening influence its color. These seasonal markings are simulated.

Zoom into a ripe specimen to move the orbit center from the whole study to the fruit. Try [Gala skin](http://127.0.0.1:5177/?variety=gala&individual=42&site=yakima&year=2020&pose=.29,.19,1,.38), [a Regina stone](http://127.0.0.1:5177/?variety=regina&individual=42&site=yakima&year=2020&cut=0,0,0&pose=.23,.10,1,.235) or [Valencia pulp](http://127.0.0.1:5177/?variety=valencia&individual=47&site=riverside&year=2020&cut=90,105,0&pose=.01,1,.03,.39). Switch from Studio to Golden hour and orbit slowly to see reflections follow the surface. Press **R** to return to the original framing.

![Four ripe specimens with close-ups of skin and cut faces](validation/materials.jpg)

[Compare Valencia, Washington Navel and Moro](validation/pulp.jpg) at −7.4% depth. The [Valencia study](http://127.0.0.1:5177/?variety=valencia&individual=42&site=riverside&year=2020&cut=90,0,-.074&pose=.01,1,.01,.715) shows the segment shoulders, central fibers and fine wet highlights.

## Make a section

1. Orbit and zoom to the view you want. Press **Section** or **S** to pause development and arm the next stroke. Swipe through the body of the fruit or the center of a blossom. The edge follows your line across the screen. The loose piece rolls away while the camera stays put. Drag to inspect the new face or choose **Face cut**. Near the middle, reversing the stroke keeps the opposite piece. A shallow slice keeps the larger piece.
2. For a guided cut, **Lengthwise** follows the core with a small adjustment for the stem’s curve. **Across** passes through the center perpendicular to the fruit axis. The plane travels inward through the specimen or moves from the previous cut.
3. Choose **Slice again** or press **S** to cut the remaining piece with a swipe or another preset. A miss leaves the cut armed. **Cancel** or Escape keeps the piece as it was. If a preset misses the remaining piece’s interior, it moves halfway through that piece along the same axis.
4. The controls edit the newest cut. Change **Tilt** to lean the plane, **Rotation** to turn it around the fruit axis and **Depth** to move it along its normal, in percent of the nominal fruit radius. A thin slice through a bulge can exceed 100%. At ±90° tilt the plane is perpendicular to the axis, so rotation has no effect. The stem and leaf blades share the fruit’s cut. Only material on the retained side remains visible.
5. The translucent plane appears while editing. Toggle **Plane** to keep it visible. **Flip** swaps the side kept by the latest cut. Earlier cuts stay in place. **Face cut** turns the camera once while keeping zoom. Editing leaves your chosen perspective in place. **R** resets the camera.
6. Close the panel to watch the cuts through development. Reopen **Section** and choose **Clear cut** to sweep all planes outward and restore the whole specimen. The system’s reduced motion preference skips the sweeps and falling piece.

## Keep and reopen a study

**Export** saves a PNG of the visible canvas or a JSON record with both comparison histories. **Copy study link** keeps the model inputs, timeline, all cuts, camera direction, zoom and comparison settings. Use **Export → Open saved study** to load a JSON record in either app. A saved individual reopens in the full studio. A record with a tree attachment retains its tree, branch, cohort, exposure and competition when saved again. Model version, individual seed, crop, weather and local conditions determine replay.

The GLB contains the primary view’s intact specimen in a still pose, with the recipe in its metadata. It preserves the exterior mesh and painted markings. Use PNG to capture the live material effects and JSON to reopen a cut. The project [licenses](../LICENSE), [export terms](../EXPORT_LICENSE.md) and [source credits](../THIRD_PARTY_NOTICES.md) ship with the build.

## How it works

- [Development](../src/engine/fruitly/index.ts) combines the cultivar profile, seeded individual and a daily climate. Event-specific draws keep biological variation stable when dates, views or weather change. Thermal sums schedule the original orchard studies. New profiles use local flowering windows and weather-adjusted growing days. Modeled water availability, canopy exposure, temperature, rain, pollen overlap and local competition influence set, growth, marking and drop. The model allows a seedless navel to set without pollination.
- [Tree integration](../src/engine/fruitly/crop.ts) derives individual identities from the existing tree’s seed, variety, branch, site, cluster position and flowering cycle. A shared link stores the attachment and growing conditions. Reopening a legacy link resolves the selected blossom without rendering the rest of the tree.
- [Anatomy](../src/render/fruitly/specimen.ts) builds the flower, stalk, calyx, fruit and developing internal tissues in millimeters. Seeded texture coordinates keep markings attached as the fruit grows. [Sections](../src/render/fruitly/cut.ts) intersect the selected triangles with a moving plane, fill each tissue separately and leave apple chambers open around their pips. [Swipe input](slice.ts) tests a finite stroke against the skin in the current view. Each moving plane reuses the same body, stem and leaf surfaces, replacing the intersected triangles as it travels.
- [Citrus interiors](../src/render/fruitly/citrus.ts) in sweet orange, lemon, pomelo, citron, mandarin, Key lime and Australian finger lime use one seeded set of curved boundaries for the central column, segment walls and pulp. A cultivar profile controls their proportions, color and secondary fruit. Each carpel has its own rounded shoulders and tip. [The section renderer](../src/render/fruitly/cut.ts) intersects the individual juice sacs analytically. The exposed pulp and sacs share a continuous 3D texture that fans out from the axis. Surface slopes drive the small reflections on the juice film. The whole tree and intact GLB export skip this interior work.
- [Surface detail](../src/render/fruitly/microstructure.ts) displaces the skin mesh and supplies a repeating 3D field for finer features. [Skin materials](../src/render/fruitly/materials.ts) and [cut tissues](../src/render/fruitly/tissues.ts) sample that field in specimen coordinates. Their relief, roughness and response to transmitted light vary by tissue. Scattering uses an approximate light path through the fruit. The field and optical parameters are procedural.
- [Rendering](view.ts) keeps the same level of detail in each studio view while you scrub, play or pause. Each specimen reuses its skin and internal meshes as it grows. [Treely’s canopy](canopy.ts) draws neighboring flowers and fruit in batches. Larger specimens in view receive finer geometry, with separate petals and anthers on nearby blossoms. Only the focused specimen carries the moving cut.

## Build and verify

From the Treely root, `npm run build` builds the library, atlas and `Fruitly/dist`. `npm run build:fruitly` builds the studio with a local tree viewer. If Treely already runs at `/trees/`, `VITE_TREELY_URL=/trees/ npm run build:fruitly` points **View on tree** there and omits the bundled viewer. `npm test` runs the combined suite and `npm run test:fruitly` runs only these tests.

Run `npm run review -- .cache/review lifecycle` with both dev servers running to check the initial controls, keyboard playback, camera framing, manual adjustments, replay and phone layout. Use `npm run review -- .cache/review motion` to check leaf sway, model switches, seasonal comparisons and reduced motion.

For browser checks, install Treely’s optional [review tools](../reviews/README.md) and start both dev servers. From this folder run `npm run review` for Chrome verification, the comparison sheet and timing runs. `npm run review -- .cache/review verify`, `outcomes`, `slice`, `edges`, `repeat`, `citrus`, `continuity`, `materials`, `gallery` and `bench` select individual passes. The `edges` pass checks the visible edges against four swipes on Royal Gala. The `slice` pass includes those checks and covers a rotated and zoomed view, emulated touch, camera stability, preset motion and interruptions. The `repeat` pass checks overlapping cuts, misses in discarded space, saved studies and the reverse sweep. The `outcomes` pass checks Rainier browsing, failure playback, rewind and early fruit drop. The `citrus` pass renders matching slices through the three original orange varieties, the Valencia depth sweep, a seed in Moro and the secondary fruit in Washington Navel. The `continuity` pass compares the rendered pixels when scrubbing stops, when playback pauses at maturity and at release. The `materials` pass checks the lighting response and return to the same cut in eight close-ups. Use the [library checks](LIBRARY.md#reproducing-the-checks) to regenerate the new thumbnails and check the complete collection. The original orchard thumbnails use `node scripts/plates.mjs`. Set `FRUITLY_URL` and `TREELY_URL` for other local ports. Run `node --import tsx scripts/validate.mjs` to reproduce the [example seeds and validation statistics](validation/fixtures.json).

See [weather, botany and validation](validation/README.md) for source coverage, assumptions, performance and known limits.
