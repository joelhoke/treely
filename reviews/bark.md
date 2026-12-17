# Bark studies

[Open the local comparison viewer](bark/index.html) to compare American sycamore and giant sequoia at seeds 42 and 179. Select **Drag to compare** to slide between renders. On a keyboard, use the arrow keys after activating the slider. The [collection sheets](bark/index.html#collection) cover all 160 trees.

![Before and after views of the trunks and bark in grazing light at seed 42](bark/overview.webp)

## Reading the pairs

Each pair uses the same seed, maturity, lighting and lens on both sides. The left image comes from `7fa95bf`. The right image uses the revised renderer. **Bark control** is the only view where the camera moves between versions. It shows the new inspection heights. The **Close-up** and **Grazing light** views hold their respective cameras fixed for comparison.

**Geometry only** shows the timber mesh reloaded from the instanced GLB with a plain material and side light. Both textures and all vertex color are disabled. The raised rims and the recessed channels still cast light and shade across the trunk. The five-frame strip underneath follows the live Bark camera through growth. As the tree grows, that camera can move past a particular flake.

| Tree | Whole tree | Trunk | Fixed close-up | Grazing light | Bark control | Geometry only | Growth |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sycamore 42 | [Tree](bark/sycamore-42-tree.webp) | [Trunk](bark/sycamore-42-trunk.webp) | [Close](bark/sycamore-42-fixed.webp) | [Angle](bark/sycamore-42-edge.webp) | [Inspect](bark/sycamore-42-inspect.webp) | [Mesh](bark/sycamore-42-clay.webp) | [Stages](bark/sycamore-42-growth.webp) |
| Sycamore 179 | [Tree](bark/sycamore-179-tree.webp) | [Trunk](bark/sycamore-179-trunk.webp) | [Close](bark/sycamore-179-fixed.webp) | [Angle](bark/sycamore-179-edge.webp) | [Inspect](bark/sycamore-179-inspect.webp) | [Mesh](bark/sycamore-179-clay.webp) | [Stages](bark/sycamore-179-growth.webp) |
| Sequoia 42 | [Tree](bark/sequoia-42-tree.webp) | [Trunk](bark/sequoia-42-trunk.webp) | [Close](bark/sequoia-42-fixed.webp) | [Angle](bark/sequoia-42-edge.webp) | [Inspect](bark/sequoia-42-inspect.webp) | [Mesh](bark/sequoia-42-clay.webp) | [Stages](bark/sequoia-42-growth.webp) |
| Sequoia 179 | [Tree](bark/sequoia-179-tree.webp) | [Trunk](bark/sequoia-179-trunk.webp) | [Close](bark/sequoia-179-fixed.webp) | [Angle](bark/sequoia-179-edge.webp) | [Inspect](bark/sequoia-179-inspect.webp) | [Mesh](bark/sequoia-179-clay.webp) | [Stages](bark/sequoia-179-growth.webp) |

## Botanical cues

The [profile table](../src/render/barkField.ts) assigns every form a structure and scale. These are visual interpretations. The dimensions, onset of peeling and displacement are illustrative, and several trees share a profile. See [donor scans](../DATA.md#bark-and-habitats) and the [species accounts](botany-160.md) for the rest of the context.

| Structure | Reference and interpretation |
| --- | --- |
| Exfoliating plates | [Clemson Extension](https://hgic.clemson.edu/factsheet/sycamore/) describes a scaly lower trunk on American sycamore and cream and olive patches above. The Bark view centers on the transition at about one fifth of mature height. |
| Long furrows | The [US Forest Service](https://research.fs.usda.gov/feis/species-reviews/seqgig) describes the fibers and deep ridges of giant sequoia. Relief peaks low down and tapers up the trunk. [Mountain ash](https://vicflora.rbg.vic.gov.au/flora/taxon/dd6d3616-c231-429b-a75a-decff7a1661b) has a much more abrupt change to smooth upper bark. |
| Fractured plates | [Cork oak](https://plants.ces.ncsu.edu/plants/quercus-suber/) has especially deep fissures. Smaller scales use shallower channels. |
| Papery layers | [Paper birch](https://plants.ces.ncsu.edu/plants/betula-papyrifera/) shows long horizontal markings and sheets. [Frankincense](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A127065-1/general-information) gets shorter papery flakes. |
| Ribbons | [Rainbow eucalyptus](https://gardeningsolutions.ifas.ufl.edu/plants/trees-and-shrubs/trees/bark-appeal/) uses vertical layers of different colors. Blue gum uses the same elongated contours in its own palette. |
| Smooth | [American beech](https://plants.ces.ncsu.edu/plants/fagus-grandifolia/) retains shallow undulations and muted grain. |
| Leaf scars | The [coconut palm](https://www.ctahr.hawaii.edu/gsp/doc/Forestry/Little_Skolmen_CFT/CFT_Cocos_nucifera.pdf) has scars encircling the stem. Their height varies along each ring. |
| Bumps and prickles | The modeled surface retains the raised bumps of [Wollemi pine](https://www.botanicgardens.org.au/wollemi-pine-research-projects) and the prickles of [silk floss tree](https://landscapeplants.oregonstate.edu/plants/ceiba-speciosa). |

## Export cost

The counts cover timber only at maturity. File sizes include the complete tree, in decimal MB. Both formats retain the same woody geometry. The instanced version shares geometry across leaves, so bark represents a larger fraction of its size. At a branch collar the interactive renderer blends two sets of grain coordinates. Static studies retain the collar shape, vertex color and normals with a single UV set.

| Tree and seed | Vertices before → after | Triangles before → after | Standard GLB | Instanced GLB |
| --- | ---: | ---: | ---: | ---: |
| Sycamore 42 | 210,821 → 316,978 | 284,254 → 425,284 | 82.12 → 85.82 | 26.03 → 29.74 |
| Sycamore 179 | 208,974 → 312,241 | 281,870 → 420,624 | 81.37 → 84.96 | 25.84 → 29.42 |
| Sequoia 42 | 297,996 → 314,863 | 439,970 → 473,350 | 51.36 → 53.35 | 26.54 → 28.53 |
| Sequoia 179 | 300,205 → 317,155 | 446,022 → 479,558 | 50.85 → 52.86 | 26.56 → 28.56 |

## Validation

The review used seed 42 for the collection and both 42 and 179 for the two benchmark species. The 20 sheets show the whole tree at 25%, 65% and 100% growth, then bark at 65% and 100% in Terrarium, followed by a mature detail in Habitat. The two Terrarium themes, daylight and golden hour are represented. The first motion check revealed streaks from squeezing mature grain around thin saplings. Color contrast and normal strength now ease in together while the coordinates stay fixed.

- At both seeds, the center pick hit the trunk after camera travel. A full orbit, wind, seasonal changes and reverse growth returned the same resting image at 65%. The UI checks also paused, scrubbed backward through the 13.5% handoff and resumed at 1× in desktop Terrarium and compact Habitat.
- The standard and instanced GLBs matched every timber index, position, UV, color and normal at 25%, 65% and maturity for each benchmark seed. Each mature Bark view also exported a 3,413 × 3,840 PNG. The broader browser checks reopened 216 standard exports across 94 species, two instanced exports and 84 root-lifecycle exports across 28 species.
- Blender Cycles rendered front, side and oblique studies at seed 42 for both benchmark trees. Both reported zero separation between the branch bases and parent nodes. These renders used two samples for a geometry check.
- Before promotion, the 996 new gallery images differed from the old references by a mean of 0.41 channel levels at the gallery comparison size. The largest difference was 3.44 for winter sycamore. After refreshing the atlas, references and Habitat bakes, all 996 browser comparisons passed.
- The 16 Inspect comparisons passed at the existing tolerance of 4. The reviewed replacements were the four bark views and the daylight pear blossom. For the latter, matched before and after screenshots differed by 1.45 RGB levels in the test region and zero in a 60 × 60 pixel area centered on the flower. The other eleven references were retained.
- The full suite passed 77 tests, including seedling handoff, seam closure, attachment, growth continuity, scan fallback, color and relief. The library and production builds passed.

See the [review workflow](README.md#bark-review) to reproduce the captures.

## Browser measurements

These measurements compare `7fa95bf` with the revised renderer on the same local desktop in Chrome. Each Inspect run sampled 3,420 frames and eight species switches at pixel ratio 1 in Habitat. GPU queries measure time on the GPU. Frame intervals also include display scheduling. A compact desktop viewport does not measure phone hardware.

| Inspect metric in ms | 1440 × 900 before | 1440 × 900 after | 390 × 844 before | 390 × 844 after |
| --- | ---: | ---: | ---: | ---: |
| Frame interval p95 | 16.7 | 16.7 | 16.8 | 16.7 |
| GPU median | 8.29 | 9.01 | 5.77 | 6.76 |
| GPU p95 | 13.56 | 13.27 | 11.90 | 12.96 |
| Switch to ready median | 233.3 | 266.6 | 216.7 | 283.2 |
| Switch to ready p95 | 483.3 | 316.6 | 266.6 | 383.3 |

The more detailed mesh costs time when a new tree is prepared. The renderer skips normal accumulation on small twigs and packs displacement with normals, and onset with color. Median GPU time and median switch time increased at both sizes. With only eight switches, p95 reflects the slowest switch in each run.

Growth and mature wind playback matched the previous rounded 60 FPS on all 26 benchmark trees at both 1280 × 720 and 390 × 844. Each measurement covers 45 frames at 80–100% growth and 45 mature frames. The benchmark excludes initialization and export.
