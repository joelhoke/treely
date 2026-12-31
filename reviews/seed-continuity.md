# Seed continuity and early growth

[Landing comparison](motion/seed-landing.jpg) · [Tidal surface comparison](motion/tidal-surface.jpg) · [Results for all 505 models](motion/seed-continuity.csv)

## What changed

The release renderer used a different seed from the one that germinated. At 0.37 seconds after contact, a milky mangrove seed changed from a smooth sphere to a ridged coat. Desert willow’s visible span jumped from 0.98 to 2.32 seed lengths. Other releases crossfaded two coats and allocated new materials every frame.

The fruit now locates the selected seed. The germination shell supplies its geometry and finish from the moment it is exposed, including wings and hairs. Physical impact uses this same shape. Bursting capsules instance that shell at the other seeds’ positions. A bird carrying a seed still takes it offscreen between two locations. Seedlings that lift the coat now shed it after the folded seed leaves appear.

## Coverage

Both seeds 42 and 179 passed all 408 species and 97 cultivars. The paths below are mutually exclusive. The same run also checks 42 alternate root starts.

| Start | Entries |
| --- | ---: |
| Falling seed or intact fruit | 321 |
| Fruit opens after landing | 180 |
| Bird deposits a seed in a cache or fork | 2 |
| Root shoot only | 2 |

For 428 of the 501 flights the checks also exercised a detailed fruit release. The atlas chooses a seeded example if an individual fails or a cultivar lacks seeds. The CSV identifies those substitutions, 24 for seed 42 and 23 for seed 179.

Run each command separately from the project root. Results go to `.cache/lifecycle-audit`. A failure returns a nonzero exit status. To limit the run, append `--only chilopsisLinearis,excoecariaAgallocha,gala`.

```sh
node --expose-gc --import tsx scripts/seed-continuity.mjs
node --expose-gc --import tsx scripts/seed-continuity.mjs --seed 179
```

The script compares scene geometry, materials, visibility, transforms, contact, the camera at rest, early growth and rewind. A separate Chrome WebGL review captured four frames per entry for seed 42. It centered each subject with fixed lighting and a fixed scale per row. For all 501 flights, the isolated shell at rest and the shell at growth zero had identical RGBA pixels before image compression. This check excludes ground, camera motion and weather. Full-scene playback checks covered selected examples in desktop and phone-sized viewports.

## Water and flowers

The water plane used to sit exactly on the sediment at low tide. It now fades over the last 6 mm and skips water and reflections when dry. The table gives draw calls in Habitat at 12% growth and the largest mean absolute green-channel change between consecutive ground samples in Terrarium from 8% to 18% growth. These are local Chrome results for seed 42. The channel ranges from 0 to 255.

| Species | Habitat calls before → after | Terrarium change before → after |
| --- | ---: | ---: |
| Grey mangrove | 27 → 19 | 44.45 → 4.46 |
| Milky mangrove | 33 → 23 | 44.06 → 3.71 |

Desert willow now opens lavender trumpets in sequence along short terminal clusters, consistent with the [Texas A&M Forest Service description](https://texastreeid.tfs.tamu.edu/content/TreeDetails/?id=30&t=D). The capsule elongates after fruit set. Inspect uses the catalog’s 4.5 cm flower diameter. The whole-tree view enlarges the flowers for readability.
