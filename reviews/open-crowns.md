# Open-grown crowns and mangrove roots

The largest discrepancy in the chestnut and walnut photographs was the clear space under the crown. At seed 42 the new Chinese chestnut forks 0.71 m above the ground, down from 3.55 m. The English walnut keeps its 16.4 m spread but carries its lowest branches much closer to the ground. These are two examples of open-grown form. The photographed trees have no matched ages, exposure or pruning histories.

## What moved

The arrows compare the first release with the revised model at tree seed 42, maturity 1 and season 0.39. The first fork is the insertion of the first permanent primary branch. The tip column gives the 10th percentile of heights of living terminal woody shoots. Both are percentages of model height. The last column is the range of revised spread divided by height across 13 seeds.

| View | First fork (%) | Lower tenth of tips (%) | Height (m) | Spread (m) | Spread / height |
| --- | ---: | ---: | ---: | ---: | ---: |
| 03A/B Turkish hazel | 20.1 → 8.9 | 56.8 → 23.0 | 18.2 → 16.0 | 11.7 → 14.5 | 0.69–0.93 |
| 05B Deodar cedar | 21.1 → 13.5 | 29.5 → 15.7 | 27.0 → 30.3 | 20.4 → 18.7 | 0.53–0.65 |
| 07A White fir | 16.7 → 9.5 | 16.8 → 10.9 | 32.0 → 27.7 | 9.4 → 13.7 | 0.35–0.52 |
| 08A Colorado blue spruce | 11.9 → 7.9 | 9.0 → 8.6 | 23.0 → 22.3 | 9.7 → 11.9 | 0.43–0.55 |
| 09A Eastern white pine | 23.8 → 14.2 | 24.6 → 16.5 | 32.0 → 27.7 | 10.9 → 16.3 | 0.37–0.61 |
| 10B Red maple | 17.7 → 4.3 | 42.4 → 33.6 | 22.4 → 19.2 | 14.6 → 17.0 | 0.70–0.91 |
| 14B English walnut | 20.3 → 7.4 | 41.6 → 19.2 | 21.0 → 16.9 | 16.4 → 16.4 | 0.86–1.07 |
| 16B Chinese chestnut | 22.3 → 5.4 | 59.0 → 19.0 | 15.9 → 13.3 | 14.9 → 17.6 | 0.95–1.32 |
| 19A Pomegranate | 18.9 → 1.9 | 51.8 → 17.3 | 4.8 → 4.8 | 5.5 → 4.7 | 0.86–1.09 |
| 24A Bloodgood Japanese maple | 19.6 → 6.5 | 45.3 → 21.2 | 5.0 → 6.1 | 7.2 → 5.1 | 0.74–1.15 |

These dimensions describe the generated wood. They exclude leaf overhang. Some spreads exceed the estimates from [Tallo](../DATA.md). The reference photographs guide the branch shapes qualitatively. The white pine still has a narrower silhouette than the photographed specimen.

## Reading the silhouettes

- **Turkish hazel.** The main stem remains straight. Look for the nearly horizontal limb bases in the winter view at season 0.947. Across the first 12 seeds below, the median angle of 252 primary branches changed from 85.4° in the first release to 86.9° after lowering the crown. The near-right-angle habit is documented by [NC State](https://plants.ces.ncsu.edu/plants/corylus-colurna/).
- **Conifers.** Deodar tips hang, white fir has blue-green outer sprays, blue spruce widens toward the base, and groups of branches on the white pine retain their whorled origins. [Deodar cedar](https://plants.ces.ncsu.edu/plants/cedrus-deodara/), [white fir](https://plants.ces.ncsu.edu/plants/abies-concolor/), [Colorado blue spruce](https://plants.ces.ncsu.edu/plants/picea-pungens/) and [eastern white pine](https://plants.ces.ncsu.edu/plants/pinus-strobus/).
- **Deciduous crowns.** Compare the chestnut's low division with the walnut's rounded spread. Red maple has stout ascending branches, visible at flowering, while Bloodgood has a dense upright crown. [Chinese chestnut](https://plants.ces.ncsu.edu/plants/castanea-mollissima/), [English walnut](https://plants.ces.ncsu.edu/plants/juglans-regia/), [red maple](https://plants.ces.ncsu.edu/plants/acer-rubrum/) and [Bloodgood](https://plants.ces.ncsu.edu/plants/acer-palmatum-bloodgood/).
- **Pomegranate.** Compare the low, multi-stemmed form at seed 42 with the small tree at seed 1. [NC State describes both habits](https://plants.ces.ncsu.edu/plants/punica-granatum/).
- **13B Large-leaf mangrove.** Cable roots run below the bed between exposed knees. The visible wood broadens at the mud line, with closed ends for transparent views. At seed 42 the model has 40 rises from 0.095 to 0.637 m, including the smallest humps. The count and size range are illustrative. The [Australian Institute of Marine Science field guide](https://www.aims.gov.au/sites/default/files/field-guide-tothe-mangroves-of-qld.pdf#page=27) describes the knee roots and buttresses.

## Reproducibility

Tree seeds were `1, 7, 17, 31, 42, 57, 91, 123, 179, 256, 613, 1024, 4294967295`. Across 11 subjects and 143 specimens, all 28,704 orchard member seeds stayed in the same order. The selected branch, site, fruit index and individual seed also stayed the same in each specimen. Trunk diameter at 1.3 m matched to the nearest millimetre. A branch may occupy a different position in space while keeping its fruit identity.

Run `node --import tsx --test tests/openCrown.test.ts tests/expansion.test.ts` to check branch posture, the exposed root mesh and the saved fruit addresses, including red maple tree seeds 31 and 42.
