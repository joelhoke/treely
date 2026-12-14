# Model notes and provenance

The original explanatory text is © 2026 Joel Hoke, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [third-party notices](THIRD_PARTY_NOTICES.md) for the underlying data and assets.

Treely’s 1.1.0 growth model builds an illustrative, open-grown individual for each seed. **Use the results for visualization, education and exploratory morphology.** They are synthetic data. They have no calibration for age, climate, carbon, mortality, productivity, stand interactions or ecological forecasting. No independent field validation has been performed.

## From observations to proportions

The source is [Tallo v1.0.0, Jucker et al. (2022)](https://doi.org/10.5281/zenodo.6637599), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [associated paper](https://doi.org/10.1111/gcb.16302). Treely distributes derived counts, regression coefficients, residual statistics and observed height limits. Attribution and the following transformations apply to those derivatives.

1. Match the full scientific binomial exactly. Synonyms are not pooled. Retain records with positive height, stem diameter and crown radius. Exclude observations flagged Y for height or crown radius.
2. Convert stem diameter from centimetres to metres and double crown radius to estimate horizontal span. Use the same retained records for both responses.
3. For at least 25 records with variation in height, regress natural log diameter and natural log span separately on natural log height by ordinary least squares. `logRmse` is the root mean square residual in log units. The 25-record threshold is a design choice. It is not a guarantee of statistical power.
4. Clamp the profile height to that species’ observed interval before evaluating `exp(intercept) × height^exponent`. The prediction is on the geometric scale. There is no retransformation correction, spatial weighting, stand classification or held-out error estimate.
5. Set the target to 70% of an estimated open-grown reference dimension plus 30% of this fit. With insufficient data use the reference alone. The blend, reference dimensions and random variation are modeling choices. Mature measurements are calculated from the resulting geometry and can differ from those targets.

Sixteen species meet the criterion. A zero count means no qualifying exact matches in this release. Treat species with very few observations, especially the single giant sequoia, with particular caution. The independent morphology papers below inform structural traits. They do not fill in missing population fits.

| Common name | Taxon | Records | Fitted height domain (m) | Botanical sources |
| --- | --- | ---: | ---: | --- |
| Stone pine | *Pinus pinea* | 3,159 | 2–23.5 | [The Gymnosperm Database · Pinus pinea](https://www.conifers.org/pi/Pinus_pinea.php) · [EUFORGEN · Italian stone pine](https://www.euforgen.org/fileadmin/templates/euforgen.org/upload/Publications/Technical_guidelines/Technical_guidelines_Pinus_pinea.pdf) |
| Ginkgo | *Ginkgo biloba* | 0 | — | [Geometric variation in Ginkgo leaves](https://pmc.ncbi.nlm.nih.gov/articles/PMC8611351/) · [Ginkgo structure and crown measurements](https://www.mdpi.com/1999-4907/14/9/1809) |
| Sugar maple | *Acer saccharum* | 4,840 | 2.3–38.1 | [University of Florida · Sugar maple](https://ask.ifas.ufl.edu/publication/ST051) |
| Giant sequoia | *Sequoiadendron giganteum* | 1 | — | [US Forest Service · Giant sequoia](https://research.fs.usda.gov/feis/species-reviews/seqgig) · [Kramer et al. · Redwood branch structure](https://doi.org/10.1093/treephys/tpu011) |
| Coconut palm | *Cocos nucifera* | 0 | — | [Kew · Cocos nucifera](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A666160-1/general-information) · [Dauzat & Eroy · Coconut architecture](https://amapstudio.cirad.fr/_media/dauzat_eroy_1997_light_coconut_eja.pdf) |
| Norway spruce | *Picea abies* | 6,124 | 2–48.6 | [The Gymnosperm Database · Norway spruce](https://www.conifers.org/pi/Picea_abies.php) |
| Monkey puzzle | *Araucaria araucana* | 0 | — | [The Gymnosperm Database · Pehuén](https://www.conifers.org/ar/Araucaria_araucana.php) · [Lusk & Le-Quesne · Branch whorls](https://rchn.biologiachile.cl/pdfs/2000/3/Lusk_%26_Le-Quesne_2000.pdf) |
| European larch | *Larix decidua* | 457 | 4.8–44 | [The Gymnosperm Database · European larch](https://www.conifers.org/pi/Larix_decidua.php) |
| English oak | *Quercus robur* | 2,333 | 2.5–42.5 | [Woodland Trust · English oak](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/english-oak) |
| Silver birch | *Betula pendula* | 728 | 2.8–43.3 | [Woodland Trust · Silver birch](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/silver-birch) |
| Weeping willow | *Salix babylonica* | 0 | — | [University of Florida · Weeping willow](https://ask.ifas.ufl.edu/publication/st576) |
| African baobab | *Adansonia digitata* | 0 | — | [Morphometric diversity in African baobabs](https://pmc.ncbi.nlm.nih.gov/articles/PMC2803429/) |
| Umbrella thorn | *Vachellia tortilis* | 260 | 1.3–8 | [World Agroforestry · Vachellia tortilis](https://apps.worldagroforestry.org/suitable-tree/node/27386) |
| Dragon’s blood tree | *Dracaena cinnabari* | 0 | — | [Adolt & Pavliš · Socotran crown development](https://tropicalforestry.cz/wp-content/uploads/2014/02/Age-structure-and-growth-of-Dracaena-cinnabari-populations-on-Socotra_2004_Trees-Structure-and-.pdf) |
| Kapok | *Ceiba pentandra* | 35 | 6–51 | [Kew · Ceiba pentandra](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A1166232-2/general-information) |
| Brazil nut | *Bertholletia excelsa* | 26 | 8.6–60.2 | [New York Botanical Garden · Brazil nut](https://sweetgum.nybg.org/science/projects/fg/monograph-details/?irn=28468) |
| Blue jacaranda | *Jacaranda mimosifolia* | 5 | — | [SANBI · Jacaranda mimosifolia](https://biodiversityadvisor.sanbi.org/search/detail/352061a0-edb2-43c9-b5b9-ed053ce81552) |
| Tasmanian blue gum | *Eucalyptus globulus* | 2,250 | 4.5–49.5 | [Ontogenetic differences in blue gum](https://doi.org/10.2307/2656937) |
| Indian banyan | *Ficus benghalensis* | 0 | — | [World Flora Online · Ficus benghalensis](https://www.worldfloraonline.org/taxon/wfo-0000687501) |
| Red mangrove | *Rhizophora mangle* | 0 | — | [Mangrove architecture and morphology](https://www.sciencedirect.com/science/article/pii/S0272771405002209) |
| Apple | *Malus domestica* | 26 | 2–8 | [NC State Extension · Malus domestica](https://plants.ces.ncsu.edu/plants/malus-domestica/) |
| Sweet cherry | *Prunus avium* | 48 | 2.6–30.5 | [NC State Extension · Prunus avium](https://plants.ces.ncsu.edu/plants/prunus-avium/) |
| Peach | *Prunus persica* | 3 | — | [NC State Extension · Prunus persica](https://plants.ces.ncsu.edu/plants/prunus-persica/) |
| European pear | *Pyrus communis* | 117 | 2–15 | [NC State Extension · Pyrus communis](https://plants.ces.ncsu.edu/plants/pyrus-communis/) |
| Pomegranate | *Punica granatum* | 0 | — | [NC State Extension · Punica granatum](https://plants.ces.ncsu.edu/plants/punica-granatum/) |
| Sweet orange | *Citrus sinensis* | 0 | — | [NC State Extension · Citrus sinensis](https://plants.ces.ncsu.edu/plants/citrus-x-sinensis/) |
| Olive | *Olea europaea* | 12 | — | [NC State Extension · Olea europaea](https://plants.ces.ncsu.edu/plants/olea-europaea/) |
| Mango | *Mangifera indica* | 50 | 4–28 | [NParks Flora & Fauna Web · Mangifera indica](https://www.nparks.gov.sg/florafaunaweb/flora/3/0/3013) |
| Avocado | *Persea americana* | 27 | 2.5–21 | [NC State Extension · Persea americana](https://plants.ces.ncsu.edu/plants/persea-americana/) |
| Cacao | *Theobroma cacao* | 1 | — | [Royal Botanic Gardens, Kew · Theobroma cacao](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A320783-2/general-information) |
| Arabica coffee | *Coffea arabica* | 3 | — | [NC State Extension · Coffea arabica](https://plants.ces.ncsu.edu/plants/coffea-arabica/) |
| Southern magnolia | *Magnolia grandiflora* | 0 | — | [NC State Extension · Magnolia grandiflora](https://plants.ces.ncsu.edu/plants/magnolia-grandiflora/) |
| Tulip tree | *Liriodendron tulipifera* | 384 | 3.5–43.6 | [NC State Extension · Liriodendron tulipifera](https://plants.ces.ncsu.edu/plants/liriodendron-tulipifera/) |
| Flowering dogwood | *Cornus florida* | 22 | — | [NC State Extension · Cornus florida](https://plants.ces.ncsu.edu/plants/cornus-florida/) |
| Horse chestnut | *Aesculus hippocastanum* | 0 | — | [NC State Extension · Aesculus hippocastanum](https://plants.ces.ncsu.edu/plants/aesculus-hippocastanum/) |
| Royal poinciana | *Delonix regia* | 3 | — | [NParks Flora & Fauna Web · Delonix regia](https://www.nparks.gov.sg/florafaunaweb/flora/2/8/2838) |
| Golden shower tree | *Cassia fistula* | 0 | — | [NParks Flora & Fauna Web · Cassia fistula](https://www.nparks.gov.sg/florafaunaweb/flora/2/7/2787) |
| African tulip tree | *Spathodea campanulata* | 5 | — | [NParks Flora & Fauna Web · Spathodea campanulata](https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3132) |
| Bald cypress | *Taxodium distichum* | 5 | — | [NC State Extension · Taxodium distichum](https://plants.ces.ncsu.edu/plants/taxodium-distichum/) |
| Coast redwood | *Sequoia sempervirens* | 3 | — | [NC State Extension · Sequoia sempervirens](https://plants.ces.ncsu.edu/plants/sequoia-sempervirens/) |

Sweet orange uses the lookup key *Citrus sinensis*. NC State lists the hybrid as *Citrus × sinensis*. Counts for that key do not combine synonyms or cultivars.

To reproduce the coefficients from the project root, run the following commands. The script verifies the published MD5 `39bc05164a8cafa237c9b5fea5d73544` and writes `src/engine/allometry.ts`. The CSV is not required for normal operation.

```sh
mkdir -p .cache
curl -fL 'https://zenodo.org/records/6637599/files/Tallo.csv?download=1' -o .cache/Tallo.csv
npm run data
```

## How the model grows

[Barthélémy and Caraglio](https://pmc.ncbi.nlm.nih.gov/articles/PMC2802949/) inform the distinction between axes, branching order and developmental stages. [Pałubicki and colleagues](https://wp.faculty.wmi.amu.edu.pl/Self.html) motivate competition for space and light. Treely uses a simplified implementation. Buds evaluate a sparse grid of occupied cells and overhead neighbors. Crowded shoots can redirect or be suppressed. Remaining branch radii blend an estimated taper with a distal cross-sectional area rule. This is a heuristic for shape. It does not solve light transport, hydraulic flow, resource allocation or mechanical loading in a living plant.

The generator stores a seeded parent-first graph. Each axis has a sampled path, bud times, duration and shedding event. A local site identifies the attachment node on its parent. The model first shows the dispersal unit, rooting and emergence. Woody growth begins at 13.5% maturity. For normalized maturity `m`, let `x = clamp((m − 0.135) / 0.865, 0, 1)`. The internal woody phase is `x × (0.25 + 0.75 × smoothstep(0, 0.19, x))`. Smooth interpolation extends internodes and widens stems. In the canopy, successive cohorts of leaves move outward along developing shoots. Some adult shoots finish opening late.

Shed axes leave the measured graph at their release time. The renderer reconstructs their pose at separation, rotates them as a group and moves them toward the ground. The same time produces the same result during reverse scrubbing. Contact is approximated by clamping the points at ground level. Litter is transient, excluded from active measurements and GLBs, and hidden in Inspect. The gravity and flutter effects are visual approximations. For palms the main axis bears retained and transient fronds. Banyans and mangroves have additional descending roots. The dragon tree repeatedly forks and reserves the last interval for rosettes.

## Germination and season

Each species profile includes a starting structure, nominal length, aspect ratio, route, exposed cotyledon count and an example habitat. Stone pine uses a lifted seed coat, a whorl of ten cotyledons and juvenile needles. See the [European Atlas of Forest Tree Species](https://ies-ows.jrc.ec.europa.eu/efdac/download/Atlas/pdf/Pinus_pinea.pdf) and [cotyledon study](https://doi.org/10.1051/forest:2006071). For oak and ginkgo, cotyledons remain in the seed. See [oak emergence](https://research.fs.usda.gov/download/treesearch/68.pdf) and [ginkgo biology](https://doi.org/10.1111/1365-2745.13856). The [coconut](https://doi.org/10.3390/plants11233293) opens as a whole fruit and [red mangrove](https://www.floridamuseum.ufl.edu/southflorida/habitats/mangroves/species/) starts with a live propagule. Exposed cotyledons and the first foliage are simplified. Most lengths, root paths, initial leaf positions, habitat scenes and all stage timings are estimates. Dormancy and the below-ground root system are outside this model.

Spur leaves in [Flora of China’s ginkgo account](https://www.iplant.cn/foc/pdf/Ginkgo.pdf) have long petioles and shallowly notched, wavy margins. The inspection view uses five separate blades, forked veins and a spur with leaf scars. It represents one arrangement. The canopy uses groups of four textured blades and varies their orientation. The spur count and placement are illustrative.

The annual phase is independent of woody development. Default growth stays in full foliage. A seasonal cycle at a fixed maturity changes pigments, leaf expansion, detachment, light and habitat colors. Leaf release is staggered from 0.659 to 0.842 of this cycle. Only a subsample of falling leaves is drawn. Colors, timings, partial retention and the 12-second cycle are illustrative. Switching from winter to a green canopy passes through bud break. A season change preserves every branch center and measurement.

- Ginkgo, maple, birch, willow, English oak, apple, sweet cherry, peach, pear, pomegranate, tulip tree, flowering dogwood, horse chestnut, bald cypress and [European larch](https://www.rhs.org.uk/plants/9835/larix-decidua/details) have temperate seasonal displays. Compare [Archetti et al. on autumn colors](https://www.fs.usda.gov/nrs/pubs/jrnl/2009/nrs_2009_archetti_001.pdf). The winter preset shows a bare canopy and omits individual variation such as retained dry oak leaves.
- Baobab, kapok, umbrella thorn, royal poinciana, golden shower tree and jacaranda have a wet and dry cycle. Site and rainfall affect how completely foliage is shed. The dry preset illustrates strong loss.
- Brazil nut uses a partial leaf exchange. [Field observations from Roraima](https://doi.org/10.1590/S0104-77602011000100015) describe variable flushing and seasonal concentrations of leaf fall. Retaining 43% of sites is a visualization choice. The remaining species keep their leaves through the cycle, with gradual turnover.

## Botanical facts

Each species has one independently cited observation in [the fact catalog](src/engine/facts.ts). The library and JSON export preserve the statement, source title and URL in `profile.funFact`. Inspect and Sources use this same record. The observations provide context for the living species and do not set model parameters.

## Flowering and seed dispersal

The second collection adds eighteen flowering species and two conifers. Each profile links to a botanical account in the table. Descriptions and leaf forms use those sources. Flower and fruit dimensions, colors, numbers, attachment sites, enlargement, and normalized event timings are illustrative. They vary in nature by cultivar, climate, pollination and the individual. A flower display can represent a single flower, a cluster, or petal-like bracts, as in flowering dogwood. Upright horse chestnut panicles and hanging golden shower racemes have opposite orientations. Cacao bears flowers and ridged pods directly on its trunk. Tulip tree and magnolia have cone-shaped aggregate fruits. Bald cypress and coast redwood carry true cones.

The reproductive model begins at a normalized maturity of 0.55 and reaches full display at 0.84. The four comparison phases show bloom, developing fruit, ripe fruit and rest. Several early flowering species delay leaf expansion near bloom. Evergreen fruit trees retain green leaves. For the eight fruiting evergreens, the four labels identify the display phase regardless of maturity. Seedlings stay vegetative. A simplified annual cycle compresses possible multiple flushes and asynchronous fruiting. The model does not simulate a pollinator, genetic inheritance, time to bearing, fruit count or yield.

### Following one flower

The renderer samples up to 1,110 sites from the persistent branch graph, or 73 stem sites for cacao. Each canopy stalk joins a tapered woody support that follows the live nodes in wind. Apple and pear use short fruiting shoots, informed by [University of Maine Extension](https://extension.umaine.edu/fruit/growing-fruit-trees-in-maine/pruning/). The supports extend the rendered branches and are excluded from centerline measurements and axis counts. Their thickness and bending are visual estimates. Treely does not solve stresses or load limits.

The tracked site is an exposed member of the fruiting cohort chosen for visibility. At maturity it uses the species reference length and width. Other ripe fruit and cones vary from 77% to 119% of those dimensions by site, preserving their proportions as they grow. Crown width affects the size of flower clusters for visibility. Small fruit can be hard to see at full-tree scale. Use Inspect for a close-up.

The same site carries the flower, developing fruit and release object. The portable GLB includes the current supports and reproductive meshes in the same still pose as the wood. Adult JSON records the site by branch, local node, cohort index, center and radius in metres. Index −1 indicates a dedicated attachment outside the sampled display. The estimated development fractions use normalized seasonal time. The 6.8-second close-up shows one successful fruit set. For clustered flowers it follows a representative unit. Returning to bloom takes 4.6 seconds. The fruit detaches, the shoot passes through rest and a new bud opens. That sequence illustrates the next flowering cycle at the same site.

- In apple and pear, the floral cup enlarges around the core and the blossom end keeps its calyx. See [University of Minnesota, The Science of Plants](https://open.lib.umn.edu/horticulture/open/download?type=pdf#page=274) and [Cornell on apple development](https://www.hort.cornell.edu/expo/proceedings/2014/Tree%20Fruit/Apple%20Fruit%20Growth%20Lakso.pdf#page=1).
- Peach expansion slows as the stone hardens, then the flesh fills out. The animation adapts the [UF/IFAS stone fruit stages](https://ask.ifas.ufl.edu/publication/hs1459) and uses the same timing pattern as an estimate for other drupes. The hard stone houses a seed. Dormancy, including the effects of [peach stratification](https://www.scielo.br/pdf/jss/v39n2/2317-1545-jss-39-02-00166.pdf#page=7), is compressed out of the replay.
- Soft fruit collapse reveals the seed in place. Companion seed counts are illustrative. Compare the [coffee cherry and its parchment](https://ucanr.edu/sites/default/files/2020-07/330168.pdf#page=17), the [fleshy seed coat of ginkgo](https://hgic.clemson.edu/factsheet/ginkgo-maidenhair-tree-care-growing-guide/) and the [capsule around a conker](https://naturewalk.yale.edu/trees/sapindaceae/aesculus-hippocastanum/horse-chestnut-7).
- Cacao and Brazil nut use labeled cutaways after landing. Animal feeding and caching can expose the seeds. See [Kew on cacao](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A320783-2/general-information) and the [Smithsonian on agoutis](https://www.nationalzoo.si.edu/animals/red-rumped-agouti?qt-learn_more_about_the_animal=0). The coconut stays intact through landing and emergence. See [UF/IFAS on palm germination](https://ask.ifas.ufl.edu/publication/EP238).

### Replay timing

Replay follows a dispersal unit from an outward branch, palm crown or cacao trunk. Replay advances a flowering tree to ripeness first if needed. At 1× the approach takes 2.45 seconds, extended to 5.6 seconds for flowering species starting before seasonal phase 0.31 or after 0.705. The landing sequence takes 1.35 seconds for individual units and 2.05 seconds for the mangrove. For fruit or fleshy coverings it lasts 5.8 seconds, including 0.36 seconds for impact before the time-lapse. The erosion, openings and companion seed movements illustrate one pathway to exposure. They do not predict decomposition rates or germination success. The time between them depends on the vertical distance from the sampled attachment to the ground or water, allowing for the size of the falling object. The parent fades during the final descent and the first 0.25 seconds after contact.

For a vertical drop from rest Treely uses [quadratic drag](https://hyperphysics.phy-astr.gsu.edu/hbase/Mechanics/fallq.html). Downward distance in metres is `v²/g × ln(cosh(gt/v))`, where `g = 9.80665 m/s²`, `v` is terminal speed in m/s and `t` is seconds since release. The clock solves for the time at which the unit reaches the surface. The drop continues accelerating toward terminal speed through the last airborne frame.

The library defaults to physical time. The atlas uses cinematic time, capping the airborne interval at three seconds at 1×. For longer falls, a quintic easing curve maps the middle two seconds of screen time to the longer physical interval. The first 0.35 seconds and last 0.65 seconds run at physical speed. Rotation, flutter and camera motion follow the display clock. The physical model, shorter falls, approach, impact and subsequent growth retain their original timing. With seed 42, Kapok completes the cinematic lifecycle in 26.8 seconds.

**All terminal speeds are estimates.** The model uses 0.7 m/s for tufted seeds, 1.22 m/s for samaras, 1.58 m/s for single wings and 1.48 m/s for paired wings. For other forms it uses `sqrt(k × diameter)` with diameter in metres and `k` set to 11,500 m/s² for the mangrove propagule and 23,500 m/s² for compact seeds and fruits. See [Acer drop trials](https://academic.oup.com/botlinnean/article/209/4/396/8111491) for examples of variation in winged seed descent. These parameters have no species-level fit. The animation simplifies rotation, drift, impact, seed separation and dormancy. Some fruits open on the parent, others fall intact, and some seeds require animal transport. Growth restarts with the same numeric seed and profile. Reduced motion skips the shot.

### Red mangrove

A [viviparous propagule](https://ocean.si.edu/ocean-life/plants-algae/mangroves) is already growing on its parent. One possible path is shown here. It floats, tips upright in a sheltered tidal flat, roots in submerged sediment, then opens a pair of leaves above the waterline. Later, stilt roots descend from the stem and branches and fork again. See the [Florida Museum account](https://www.floridamuseum.ufl.edu/southflorida/habitats/mangroves/species/) and [research on anchorage](https://doi.org/10.1029/2025JF008419). The reference level for height and DBH is the bed. Water depth varies from 4.1 to 21.5 cm in this scene. Water level, orientation, drift and rooting times are illustrative. No tides, salinity tolerance, buoyancy, or anchorage success are predicted.

## Bark and habitats

The terrarium is an illustrative display scaled around the mature individual. It stays the same size from germination onward. Substrate, stones and ground cover vary by seed and biome. The glass uses soft projections of the mature branching structure, tinted by season. The display omits live mirror renders and loads no distant tree images. Measurements, the lifecycle and the GLB tree are independent of the display.

Each habitat is an illustrative setting for one open-grown tree. Soil, shoreline, hills, grass, distant trees and lighting cue spatial scale. Background trees use the atlas’s own full-leaf and leafless projections. Their dimensions and positions are excluded from measurements.

The color and OpenGL normal maps below come from [Poly Haven’s CC0 library](https://polyhaven.com/license). The map names identify donor materials. They do not establish anatomical agreement with the species shown. Treely adjusts color, scale and relief, and retains a procedural fallback. Use `node scripts/materials.mjs` with curl and cwebp to rebuild the local maps from the 1K JPEG sources. It checks each file against the provider’s MD5. The Jolcham oak and palm color scans are encoded at the 1024 × 1024 resolution used for tinting. Normal maps retain their source dimensions before runtime sampling. The four conifer sheets use lossless WebP with the original alpha channel.

| Scan | Artist | Display species |
| --- | --- | --- |
| [Pine Bark](https://polyhaven.com/a/pine_bark) | Dimitrios Savva | Stone pine, Monkey puzzle |
| [Bark Brown 01](https://polyhaven.com/a/bark_brown_01) | Rob Tuytel | Ginkgo, Umbrella thorn, Blue jacaranda, Apple, Avocado, Golden shower tree |
| [Trident Maple Bark](https://polyhaven.com/a/trident_maple_bark) | Charlotte Baglioni | Sugar maple, Brazil nut, Mango, Tulip tree, Horse chestnut |
| [Metasequoia Bark](https://polyhaven.com/a/metasequoia_bark) | Charlotte Baglioni | Giant sequoia, European larch, Bald cypress, Coast redwood |
| [Palm Tree Bark](https://polyhaven.com/a/palm_tree_bark) | Dimitrios Savva, Rico Cilliers | Coconut palm |
| [Chinese Cedar Bark](https://polyhaven.com/a/chinese_cedar_bark) | Charlotte Baglioni | Norway spruce |
| [Jolcham Oak Bark 01](https://polyhaven.com/a/jolcham_oak_bark_01) | Charlotte Baglioni | English oak, European pear, Flowering dogwood |
| [Sakura Bark](https://polyhaven.com/a/sakura_bark) | Charlotte Baglioni | Silver birch, Sweet cherry, Peach |
| [Bark Willow](https://polyhaven.com/a/bark_willow) | Dario Barresi, Dimitrios Savva | Weeping willow, Olive |
| [Bark Blue gum](https://polyhaven.com/a/bark_bluegum) | Dimitrios Savva | African baobab, Tasmanian blue gum, Indian banyan, Arabica coffee, Royal poinciana |
| [Japanese Hackberry Bark](https://polyhaven.com/a/japanese_hackberry_bark) | Charlotte Baglioni | Dragon’s blood tree, Kapok, Red mangrove, Pomegranate, Sweet orange, Cacao, Southern magnolia, African tulip tree |

## Reading the numbers

- **Height** is the maximum of emerging shoot extension and the highest active non-root centerline point above the ground plane. Before emergence the atlas displays dispersal-unit length.
- **Crown spread** is the mean of the X and Z spans of active non-root axes including the origin. Frond midribs count. Rendered leaves, wind and bark surface displacement do not.
- **DBH** is twice the interpolated main-axis radius at a vertical height of 1.30 m. It is null below that plane. Buttressed, multi-stemmed, leaning or stilt-rooted specimens may need a different field measurement convention.
- **Axis length** sums segment lengths. **Insertion angle** compares the first segment with the incoming parent segment. Root and frond records have explicit kinds.
- **Measured** identifies counts from the filtered source. **Literature-derived** identifies botanical descriptions or published ranges. **Estimated** covers defaults, fitted dimensions, comparison tolerances and design choices. Each catalog parameter has a value, unit, classification and source. Empty units mean counts, categories or dimensionless values. H means a fraction of target height. Secondary algorithm coefficients, palette choices, lighting and animation timings are implementation choices, not observations.

The 3D study views illustrate attachment, venation, scales or needle pairs. The interactive canopy samples and sometimes enlarges blades or groups many needles into one textured spray. Curved surfaces, procedural relief, local occlusion, a shadow map and a correlated wind field control appearance. The tracked organ has a separate detailed mesh. Its pigment, roughness, petal veins, translucency and pollen shapes are illustrative. During close-ups the renderer simplifies the defocused canopy and gathers background blur at half width and height. The foreground keeps the full render resolution. Leaf count, area, optical density and biomass cannot be inferred from the imagery or exported meshes. Different graphics hardware may shade identical graphs slightly differently.
