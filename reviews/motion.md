# Treely motion and lighting audit

15 December 2026 · Compared with `4f706d2` · [Annotated frames](motion/frames.webp)

The largest frame-to-frame brightness change in the blackwood close-up fell **76%**. Apples now reach the ground at their modeled speed. Replay durations, release at 0.46, contact at 0.86 and 20-second seed growth are unchanged. The root routes, public API, numeric seeds and measured branch graph are intact.

## Paired recordings

The original videos were unavailable. These controlled reproductions use matching inputs, with the previous renderer on the left and the revision on the right.

| Recording | Where to look |
|---|---|
| [Australian blackwood](motion/blackwood.mp4) | Seed 42, 82% maturity, Studio, Terrarium. The camera stops at 4.60 s. Each bright tick records a shadow pass. During the hold, updates rose from 8 of 56 frames to 56 of 56. The largest absolute change in mean luma fell from 0.438 to 0.106 on a 255-point scale. [Frame data](motion/shadow.csv) |
| [Apple](motion/apple.mp4) | Contact at 0.55 s. Speed over the final 0.1 ms rose from 0.31 to 7.79 m/s. The camera holds through the rebound. Bruising starts at the contact point and pips settle independently. |
| [Stone pine](motion/pine.mp4) | At 8% the shoot emerges through the opening. At 13.5% the first woody segment inherits the shoot’s end rings and normals. The coat tumbles to the side. |
| [Horoeka](motion/horoeka.mp4) | At 22.4% six of nine resting blades previously crossed the soil. All nine now clear it. The same checks cover weeping willow, coconut and Kentia palm. [Blade heights](motion/clearance.csv) |
| [Globe](motion/globe.mp4) | Watch the zoom at 4.1–4.6 s and reversal at 7.8–8.9 s. At 8.25 s the Sicilian zelkova is halfway through its merge. Groups split and merge at different distances, with reversible 160 ms transitions. |

## Mango and sweet orange

The [Mango replay](motion/mango.mp4) pauses at 5.6% maturity. The [paired frames](motion/mango-orange.webp) compare the first audit revision with the follow-up fix. The root and shoot previously met in the air between the shell halves. The kernel now turns as the coat opens, and the shoot grows from its tip. Sweet orange now has a round rind and a shallow stem socket in the canopy, in Inspect and during the fall.

For seeds 42 and 179, the kernel tip fell outside both the root and shoot in 2,977 of 15,298 sampled poses before the fix and zero afterward. The check measures distance to the centerline against the local radius at 0.2 percentage point intervals through 10.8% maturity. This measures attachment at the tip, so it can flag a nearby surface that still touches elsewhere. Red mangrove has separate anchor roots. A further 6,576 poses across six species and twelve seed values passed, including coco de mer with seed 43.

## Cost

Chrome 159 on an Apple silicon Mac, WebGL 2, device pixel ratio 1. The [GPU results](motion/gpu.csv) use timer queries around the entire draw. The blackwood rows each cover 60 frames after warm-up.

| Blackwood, wind on | GPU median before | GPU median after | GPU p95 after |
|---|---:|---:|---:|
| Terrarium, 1280 × 720 | 7.02 ms | 8.44 ms | 11.51 ms |
| Terrarium, 390 × 844 | 8.19 ms | 8.61 ms | 11.95 ms |
| Habitat, 1280 × 720 | 7.77 ms | 4.70 ms | 7.85 ms |
| Habitat, 390 × 844 | 8.06 ms | 7.26 ms | 9.08 ms |

Moving canopies refreshed their shadows on 456/456 sampled frames. Stationary trees and the willow seedling needed no extra passes (0/600). The light follows the plant with scaled clipping and normal bias. Soft PCF filtering and the 2048² desktop and 1024² compact maps remain in place.

The [26-tree growth benchmark](motion/growth.csv) measured 59–60 fps on desktop and 60 fps in portrait. [Inspect](motion/inspect.csv) recorded 3,420 frames per size in Habitat. Frame p95 was 16.8 ms at both sizes. GPU p95 was 14.36 ms at 1440 × 900 and 12.74 ms at 390 × 844. Median time to a ready view after switching trees was 267 ms and 200 ms respectively.

English oak reached 29.46 ms at desktop GPU p95 in Habitat over 18 frames. Short desktop tests cannot establish sustained phone performance. The brightness check uses weighted RGB on a 120 × 84 copy before encoding and can miss isolated shimmer.

## Scope and limits

Both seeds cover 158 seed starts and 156 cinematic flights each. Contact sheets for [seed 42 in Terrarium](motion/seed-42.jpg) and [seed 179 in Habitat](motion/seed-179.jpg) show 16 species through 50% maturity, including Mango and sweet orange. Desktop and portrait playback checks include pause, reverse seek, resume and reduced motion. The globe checks include all 160 location controls. In the two recorded windows, all 59 new pins appeared below 50% opacity.

The production build, 72 tests, 996 gallery frames and 16 Inspect comparisons passed. Export checks reopened 216 standard GLBs, two instanced GLBs and 84 root-route GLBs. They also checked JSON, CSV and 4K PNGs.

Individual review changed six references at the existing tolerance. Golden-hour pear and cherry now receive canopy shadows. Indian banyan, Australian umbrella tree, Brazilian fern tree and khejri now raise their low blades at 25%. The black mangrove review exposed a drift error and a protruding seed interior. After both fixes, its original reference passed.

The [illustrative model](../DATA.md#replay-timing) draws on [apple impact experiments](https://www.sciencedirect.com/science/article/abs/pii/S0925521415301939) for bruising and [Penn State Extension](https://extension.psu.edu/seed-and-seedling-biology) for leaf emergence. Soil contact, decay and water entries are approximations. Sampled blade checks can miss intersections between frames or in a gust.

[Reproduce the checks](README.md#motion-and-lighting)
