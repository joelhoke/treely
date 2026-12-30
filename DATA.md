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

Of 408 species, 121 meet the criterion and 287 use the reference estimate alone. The table below covers the original 160 profiles. The [expansion inventory](reviews/expansion-505.md) lists counts, height domains and sources for the next 248, including 81 additional fits. The [botanical accounts](reviews/botany-160.md) and [ten comparison sheets](reviews/beginnings.md) cover trees 81–160. Plumeria has 15 pairs and uses the reference estimate alone. A zero count means no qualifying exact matches in this release. Treat species with very few observations, especially the single giant sequoia, with particular caution. The independent morphology papers below inform structural traits. They do not fill in missing population fits.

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
| Plumeria | *Plumeria rubra* | 15 | — | [powo.science.kew.org · Plumeria rubra](https://powo.science.kew.org/taxon/81275-1) · [hort.extension.wisc.edu · Plumeria rubra](https://hort.extension.wisc.edu/articles/plumeria/) |
| Madagascar dragon tree | *Dracaena reflexa var. angustifolia* | 0 | — | [powo.science.kew.org · Dracaena reflexa var. angustifolia](https://powo.science.kew.org/taxon/534283-1) · [plants.ces.ncsu.edu · Dracaena reflexa var. angustifolia](https://plants.ces.ncsu.edu/plants/dracaena-reflexa-var-angustifolia/) |
| Fiddle-leaf fig | *Ficus lyrata* | 0 | — | [plants.ces.ncsu.edu · Ficus lyrata](https://plants.ces.ncsu.edu/plants/ficus-lyrata/) |
| Kentia palm | *Howea forsteriana* | 0 | — | [plants.ces.ncsu.edu · Howea forsteriana](https://plants.ces.ncsu.edu/plants/howea-forsteriana/) · [hortflora.rbg.vic.gov.au · Howea forsteriana](https://hortflora.rbg.vic.gov.au/taxon/adad49c0-5340-11e7-b82b-005056b0018f) |
| Coco de mer | *Lodoicea maldivica* | 0 | — | [sif.sc · Lodoicea maldivica](https://sif.sc/node/26) · [kew.org · Lodoicea maldivica](https://www.kew.org/read-and-watch/double-coconut-largest-seed-in-the-world) |
| Nutmeg | *Myristica fragrans* | 0 | — | [powo.science.kew.org · Myristica fragrans](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A586076-1) · [heritagetrees.nparks.gov.sg · Myristica fragrans](https://heritagetrees.nparks.gov.sg/heritagetrees/ht-2015-271/) |
| Jabuticaba | *Plinia cauliflora* | 0 | — | [ask.ifas.ufl.edu · Plinia cauliflora](https://ask.ifas.ufl.edu/publication/HS1519) · [powo.science.kew.org · Plinia cauliflora](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A203847-2) |
| Cork oak | *Quercus suber* | 3,256 | 2–23.5 | [selectree.calpoly.edu · Quercus suber](https://selectree.calpoly.edu/tree-detail/quercus-suber) · [landscapeplants.oregonstate.edu · Quercus suber](https://landscapeplants.oregonstate.edu/plants/quercus-suber) |
| Norfolk Island pine | *Araucaria heterophylla* | 0 | — | [threatenedconifers.rbge.org.uk · Araucaria heterophylla](https://threatenedconifers.rbge.org.uk/conifers/araucaria-heterophylla) · [plants.ces.ncsu.edu · Araucaria heterophylla](https://plants.ces.ncsu.edu/plants/araucaria-heterophylla/) |
| Corn plant | *Dracaena fragrans* | 0 | — | [plants.ces.ncsu.edu · Dracaena fragrans](https://plants.ces.ncsu.edu/plants/dracaena-fragrans/) |
| Rubber tree | *Ficus elastica* | 0 | — | [plants.ces.ncsu.edu · Ficus elastica](https://plants.ces.ncsu.edu/plants/ficus-elastica/) · [powo.science.kew.org · Ficus elastica](https://powo.science.kew.org/taxon/60458499-2) |
| Ponytail palm | *Beaucarnea recurvata* | 0 | — | [plants.ces.ncsu.edu · Beaucarnea recurvata](https://plants.ces.ncsu.edu/plants/beaucarnea-recurvata/) |
| Money tree | *Pachira aquatica* | 0 | — | [plants.ces.ncsu.edu · Pachira aquatica](https://plants.ces.ncsu.edu/plants/pachira-aquatica/) |
| Weeping fig | *Ficus benjamina* | 6 | — | [plants.ces.ncsu.edu · Ficus benjamina](https://plants.ces.ncsu.edu/plants/ficus-benjamina/) |
| Australian umbrella tree | *Heptapleurum actinophyllum* | 0 | — | [nparks.gov.sg · Heptapleurum actinophyllum](https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3115) · [ask.ifas.ufl.edu · Heptapleurum actinophyllum](https://ask.ifas.ufl.edu/publication/ST585) |
| Common fig | *Ficus carica* | 6 | — | [plants.ces.ncsu.edu · Ficus carica](https://plants.ces.ncsu.edu/plants/ficus-carica/) |
| Yakushima white pine | *Pinus amamiana* | 0 | — | [conifers.org · Pinus amamiana](https://www.conifers.org/pi/Pinus_amamiana.php) |
| Chonta palm | *Juania australis* | 0 | — | [clasificacionespecies.mma.gob.cl · Juania australis](https://clasificacionespecies.mma.gob.cl/wp-content/uploads/2019/10/Juania_australis.pdf#page=1) · [clasificacionespecies.mma.gob.cl · Juania australis](https://clasificacionespecies.mma.gob.cl/wp-content/uploads/2025/11/Juania_australis_20RCE_FINAL.pdf#page=4) |
| Toromiro | *Sophora toromiro* | 0 | — | [nationalarboretum.act.gov.au · Sophora toromiro](https://www.nationalarboretum.act.gov.au/living-collections/forests-and-trees/forest-77) · [tandfonline.com · Sophora toromiro](https://www.tandfonline.com/doi/full/10.1080/0028825X.2021.2007957) |
| Jellyfish tree | *Medusagyne oppositifolia* | 0 | — | [powo.science.kew.org · Medusagyne oppositifolia](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A829118-1/general-information) · [portals.iucn.org · Medusagyne oppositifolia](https://portals.iucn.org/library/sites/library/files/documents/RD-1970-001.pdf#page=46) |
| Bois dentelle | *Elaeocarpus bojeri* | 0 | — | [powo.science.kew.org · Elaeocarpus bojeri](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A324001-1/general-information) · [npcs.govmu.org · Elaeocarpus bojeri](https://npcs.govmu.org/Documents/NPCS%20Units/Flora.pdf#page=4) |
| Socotran cucumber tree | *Dendrosicyos socotranus* | 0 | — | [powo.science.kew.org · Dendrosicyos socotranus](https://powo.science.kew.org/taxon/292552-1) · [bcmapp.dev.i3.uconn.edu · Dendrosicyos socotranus](https://bcmapp.dev.i3.uconn.edu/plants/info/199700044) |
| Bermuda cedar | *Juniperus bermudiana* | 0 | — | [environment.bm · Juniperus bermudiana](https://environment.bm/bermuda-cedar) |
| Azores juniper | *Juniperus brevifolia* | 0 | — | [siaram.azores.gov.pt · Juniperus brevifolia](https://siaram.azores.gov.pt/flora/flora-vascular/cedro-do-mato/3.html) |
| ʻŌhiʻa lehua | *Metrosideros polymorpha* | 0 | — | [nps.gov · Metrosideros polymorpha](https://www.nps.gov/articles/000/ohia.htm) · [nps.gov · Metrosideros polymorpha](https://www.nps.gov/havo/learn/education/upload/The_Ever-Changing_Landscape_508.pdf#page=24) |
| Maga | *Thespesia grandiflora* | 0 | — | [powo.science.kew.org · Thespesia grandiflora](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A564704-1/general-information) · [uprm.edu · Thespesia grandiflora](https://www.uprm.edu/sea/maga/) |
| Purple ipê | *Handroanthus impetiginosus* | 95 | 1.7–46.8 | [ctahr.hawaii.edu · Handroanthus impetiginosus](https://www.ctahr.hawaii.edu/oc/freepubs/pdf/L-53.pdf#page=1) |
| Orchid tree | *Bauhinia variegata* | 0 | — | [ask.ifas.ufl.edu · Bauhinia variegata](https://ask.ifas.ufl.edu/publication/ST092) · [plant-directory.ifas.ufl.edu · Bauhinia variegata](https://plant-directory.ifas.ufl.edu/plant-directory/bauhinia-variegata/) |
| Sausage tree | *Kigelia africana* | 4 | — | [nparks.gov.sg · Kigelia africana](https://www.nparks.gov.sg/florafaunaweb/flora/2/9/2980) |
| Cashew | *Anacardium occidentale* | 3 | — | [nparks.gov.sg · Anacardium occidentale](https://www.nparks.gov.sg/florafaunaweb/flora/2/7/2709) |
| Rambutan | *Nephelium lappaceum* | 1 | — | [nparks.gov.sg · Nephelium lappaceum](https://www.nparks.gov.sg/florafaunaweb/flora/3/0/3042) · [powo.science.kew.org · Nephelium lappaceum](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A783833-1) |
| Jackfruit | *Artocarpus heterophyllus* | 10 | — | [www3.ctahr.hawaii.edu · Artocarpus heterophyllus](https://www3.ctahr.hawaii.edu/oc/freepubs/pdf/f_n-19.pdf#page=1) · [powo.science.kew.org · Artocarpus heterophyllus](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A850389-1) |
| Giant daisy tree | *Scalesia pedunculata* | 0 | — | [datazone.darwinfoundation.org · Scalesia pedunculata](https://datazone.darwinfoundation.org/en/checklist/?species=353) · [galapagosconservation.org.uk · Scalesia pedunculata](https://galapagosconservation.org.uk/species/scalesia/) |
| Black cabbage tree | *Melanodendron integrifolium* | 0 | — | [powo.science.kew.org · Melanodendron integrifolium](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A232159-1/general-information) · [sthelena.se · Melanodendron integrifolium](https://sthelena.se/index/flora-2/) |
| Japanese maple | *Acer palmatum* | 2 | — | [plants.ces.ncsu.edu · Acer palmatum](https://plants.ces.ncsu.edu/plants/acer-palmatum/) · [woodyplants.nres.uiuc.edu · Acer palmatum](https://woodyplants.nres.uiuc.edu/plant/acepa03) |
| Weeping bottlebrush | *Melaleuca viminalis* | 0 | — | [plants.ces.ncsu.edu · Melaleuca viminalis](https://plants.ces.ncsu.edu/plants/melaleuca-viminalis/) · [nparks.gov.sg · Melaleuca viminalis](https://www.nparks.gov.sg/florafaunaweb/flora/2/7/2773) |
| Joshua tree | *Yucca brevifolia* | 0 | — | [nps.gov · Yucca brevifolia](https://www.nps.gov/jotr/learn/nature/jtrees.htm) |
| Rainbow eucalyptus | *Eucalyptus deglupta* | 0 | — | [heritagetrees.nparks.gov.sg · Eucalyptus deglupta](https://heritagetrees.nparks.gov.sg/heritagetrees/ht-2003-53/) |
| Horoeka | *Pseudopanax crassifolius* | 28 | 4.7–11.4 | [nzpcn.org.nz · Pseudopanax crassifolius](https://www.nzpcn.org.nz/flora/species/pseudopanax-crassifolius/) · [bts.nzpcn.org.nz · Pseudopanax crassifolius](https://bts.nzpcn.org.nz/site/assets/files/23052/wbs52-14-27-lperrie_shepherd.pdf#page=9) |
| Traveler’s tree | *Ravenala madagascariensis* | 0 | — | [UF/IFAS · Ravenala madagascariensis](https://ask.ifas.ufl.edu/publication/st565) · [NParks · Ravenala madagascariensis](https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3100) |
| Quaking aspen | *Populus tremuloides* | 565 | 1.8–34.4 | [research.fs.usda.gov · Populus tremuloides](https://research.fs.usda.gov/silvics/quaking-aspen) · [www.arboretum.purdue.edu · Populus tremuloides](https://www.arboretum.purdue.edu/explorer/plants/21350/) |
| Sicilian zelkova | *Zelkova sicula* | 0 | — | [top50.iucn-mpsg.org · Zelkova sicula](https://top50.iucn-mpsg.org/species/52) |
| King’s lomatia | *Lomatia tasmanica* | 0 | — | [www.threatenedspecieslink.tas.gov.au · Lomatia tasmanica](https://www.threatenedspecieslink.tas.gov.au/pages/lomatia-tasmanica.aspx) · [nre.tas.gov.au · Lomatia tasmanica](https://nre.tas.gov.au/Documents/Lomatia-tasmanica.pdf) |
| Black locust | *Robinia pseudoacacia* | 110 | 5.2–34.8 | [plants.ces.ncsu.edu · Robinia pseudoacacia](https://plants.ces.ncsu.edu/plants/robinia-pseudoacacia/) |
| Australian blackwood | *Acacia melanoxylon* | 0 | — | [www.cardinia.vic.gov.au · Acacia melanoxylon](https://www.cardinia.vic.gov.au/services/environment-and-trees/plant-guide/blackwood) · [Florabank · Acacia melanoxylon](https://www.florabank.org.au/static/26ce0448328f43dc4a86a976c6449a47/bd20813aced091abf97524048b5740f9.pdf#page=1) |
| Black spruce | *Picea mariana* | 1,257 | 2.1–28.3 | [landscapeplants.oregonstate.edu · Picea mariana](https://landscapeplants.oregonstate.edu/plants/picea-mariana) · [courses.washington.edu · Picea mariana](https://courses.washington.edu/esrm412/protocols/2015/PIMA.pdf) |
| Bigleaf maple | *Acer macrophyllum* | 2 | — | [landscapeplants.oregonstate.edu · Acer macrophyllum](https://landscapeplants.oregonstate.edu/plants/acer-macrophyllum) |
| American beech | *Fagus grandifolia* | 723 | 2–41.1 | [plants.ces.ncsu.edu · Fagus grandifolia](https://plants.ces.ncsu.edu/plants/fagus-grandifolia/) · [plantdatabase.uconn.edu · Fagus grandifolia](https://plantdatabase.uconn.edu/detail.php?pid=175) |
| Florida strangler fig | *Ficus aurea* | 2 | — | [www.floridamuseum.ufl.edu · Ficus aurea](https://www.floridamuseum.ufl.edu/rrc/blog/the-strangler-fig/) |
| Beach barringtonia | *Barringtonia asiatica* | 0 | — | [www.nparks.gov.sg · Barringtonia asiatica](https://www.nparks.gov.sg/florafaunaweb/flora/2/7/2744) · [National Museum of Natural Science · Barringtonia asiatica](https://www.nmns.edu.tw/en/exhibitions/galleries/plants/group1/barringtonia-asiatica/index.html) |
| Sandbox tree | *Hura crepitans* | 0 | — | [crtrees.org · Hura crepitans](https://crtrees.org/species-accounts/hura-crepitans/) |
| Hairy-leaved apitong | *Dipterocarpus alatus* | 0 | — | [www.nparks.gov.sg · Dipterocarpus alatus](https://www.nparks.gov.sg/florafaunaweb/flora/4/0/4009) |
| Black mangrove | *Avicennia germinans* | 472 | 1.5–31 | [txmarspecies.tamug.edu · Avicennia germinans](https://txmarspecies.tamug.edu/vegdetails.cfm?scinameID=Avicennia+germinans) · [www.floridamuseum.ufl.edu · Avicennia germinans](https://www.floridamuseum.ufl.edu/southflorida/habitats/mangroves/species/) |
| Old man banksia | *Banksia serrata* | 0 | — | [plantnet.rbgsyd.nsw.gov.au · Banksia serrata](https://plantnet.rbgsyd.nsw.gov.au/cgi-bin/NSWfl.pl?page=nswfl&lvl=sp&name=Banksia~serrata) · [www.anbg.gov.au · Banksia serrata](https://www.anbg.gov.au/banksia/) |
| Whitebark pine | *Pinus albicaulis* | 14 | — | [www.conifers.org · Pinus albicaulis](https://www.conifers.org/pi/Pinus_albicaulis.php) · [home.nps.gov · Pinus albicaulis](https://home.nps.gov/crla/learn/nature/whitebark-pine.htm) |
| Cannonball tree | *Couroupita guianensis* | 0 | — | [www.nparks.gov.sg · Couroupita guianensis](https://www.nparks.gov.sg/florafaunaweb/flora/2/8/2827) |
| Dawn redwood | *Metasequoia glyptostroboides* | 0 | — | [www.conifers.org · Metasequoia glyptostroboides](https://www.conifers.org/cu/Metasequoia.php) |
| Douglas-fir | *Pseudotsuga menziesii* | 4,238 | 1.5–63.3 | [www.conifers.org · Pseudotsuga menziesii](https://www.conifers.org/pi/Pseudotsuga_menziesii.php) · [University of Illinois · Pseudotsuga menziesii](https://woodyplants.nres.uiuc.edu/plant/pseme52) |
| Western redcedar | *Thuja plicata* | 47 | 1.8–38.6 | [www.conifers.org · Thuja plicata](https://www.conifers.org/cu/Thuja_plicata.php) |
| Great Basin bristlecone pine | *Pinus longaeva* | 0 | — | [www.conifers.org · Pinus longaeva](https://www.conifers.org/pi/Pinus_longaeva.php) |
| Cedar of Lebanon | *Cedrus libani* | 0 | — | [www.conifers.org · Cedrus libani](https://www.conifers.org/pi/Cedrus_libani.php) |
| New Zealand kauri | *Agathis australis* | 0 | — | [www.conifers.org · Agathis australis](https://www.conifers.org/ar/Agathis_australis.php) |
| Wollemi pine | *Wollemia nobilis* | 0 | — | [www.conifers.org · Wollemia nobilis](https://www.conifers.org/ar/Wollemia.php) |
| Alerce | *Fitzroya cupressoides* | 0 | — | [www.conifers.org · Fitzroya cupressoides](https://www.conifers.org/cu/Fitzroya.php) |
| American sycamore | *Platanus occidentalis* | 22 | — | [plants.ces.ncsu.edu · Platanus occidentalis](https://plants.ces.ncsu.edu/plants/platanus-occidentalis/) |
| American sweetgum | *Liquidambar styraciflua* | 364 | 1.3–41 | [plants.ces.ncsu.edu · Liquidambar styraciflua](https://plants.ces.ncsu.edu/plants/liquidambar-styraciflua/) |
| American elm | *Ulmus americana* | 123 | 2–29.3 | [plants.ces.ncsu.edu · Ulmus americana](https://plants.ces.ncsu.edu/plants/ulmus-americana/) |
| Southern live oak | *Quercus virginiana* | 2 | — | [plants.ces.ncsu.edu · Quercus virginiana](https://plants.ces.ncsu.edu/plants/quercus-virginiana/) |
| Small-leaved lime | *Tilia cordata* | 214 | 4.8–27.4 | [plants.ces.ncsu.edu · Tilia cordata](https://plants.ces.ncsu.edu/plants/tilia-cordata/) |
| Sweet chestnut | *Castanea sativa* | 1,667 | 2.5–32 | [plants.ces.ncsu.edu · Castanea sativa](https://plants.ces.ncsu.edu/plants/castanea-sativa/) · [Norfolk Wildlife Trust · Castanea sativa](https://www.norfolkwildlifetrust.org.uk/wildlife-explorer/sweet-chestnut) |
| European hornbeam | *Carpinus betulus* | 2,287 | 1.8–38.5 | [plants.ces.ncsu.edu · Carpinus betulus](https://plants.ces.ncsu.edu/plants/carpinus-betulus/) |
| Paper birch | *Betula papyrifera* | 410 | 1.8–36.6 | [plants.ces.ncsu.edu · Betula papyrifera](https://plants.ces.ncsu.edu/plants/betula-papyrifera/) |
| Dove tree | *Davidia involucrata* | 0 | — | [powo.science.kew.org · Davidia involucrata](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A430593-1/general-information) |
| Japanese flowering cherry | *Prunus serrulata* | 1 | — | [plants.ces.ncsu.edu · Prunus serrulata](https://plants.ces.ncsu.edu/plants/prunus-serrulata/) |
| Yulan magnolia | *Magnolia denudata* | 12 | — | [plants.ces.ncsu.edu · Magnolia denudata](https://plants.ces.ncsu.edu/plants/magnolia-denudata/) |
| Golden rain tree | *Koelreuteria paniculata* | 0 | — | [plants.ces.ncsu.edu · Koelreuteria paniculata](https://plants.ces.ncsu.edu/plants/koelreuteria-paniculata/) |
| Queen’s crape myrtle | *Lagerstroemia speciosa* | 0 | — | [plants.ces.ncsu.edu · Lagerstroemia speciosa](https://plants.ces.ncsu.edu/plants/lagerstroemia-speciosa/) |
| Persian silk tree | *Albizia julibrissin* | 0 | — | [plants.ces.ncsu.edu · Albizia julibrissin](https://plants.ces.ncsu.edu/plants/albizia-julibrissin/) · [National Botanic Garden of Wales · Albizia julibrissin](https://gardenofwales.gardenexplorer.org/taxon-58474.aspx) |
| Chinese parasol tree | *Firmiana simplex* | 50 | 1.9–17.3 | [plants.ces.ncsu.edu · Firmiana simplex](https://plants.ces.ncsu.edu/plants/firmiana-simplex/) |
| Judas tree | *Cercis siliquastrum* | 0 | — | [plants.ces.ncsu.edu · Cercis siliquastrum](https://plants.ces.ncsu.edu/plants/cercis-siliquastrum/) |
| Winter thorn | *Faidherbia albida* | 13 | — | [apps.worldagroforestry.org · Faidherbia albida](https://apps.worldagroforestry.org/Units/Library/Books/Book%2085/faidherbia%20albida/html/the_botany.htm?n=11) |
| Grandidier’s baobab | *Adansonia grandidieri* | 0 | — | [botany.cz · Adansonia grandidieri](https://botany.cz/cs/adansonia-grandidieri/) · [powo.science.kew.org · Adansonia grandidieri](https://powo.science.kew.org/taxon/558630-1) |
| Mopane | *Colophospermum mopane* | 213 | 1.5–9.9 | [pza.sanbi.org · Colophospermum mopane](https://pza.sanbi.org/colophospermum-mopane) |
| Fever tree | *Vachellia xanthophloea* | 0 | — | [pza.sanbi.org · Vachellia xanthophloea](https://pza.sanbi.org/vachellia-xanthophloea) |
| Marula | *Sclerocarya birrea* | 79 | 1.9–19 | [pza.sanbi.org · Sclerocarya birrea](https://pza.sanbi.org/sclerocarya-birrea) |
| Common coral tree | *Erythrina lysistemon* | 0 | — | [pza.sanbi.org · Erythrina lysistemon](https://pza.sanbi.org/erythrina-lysistemon) |
| African locust bean | *Parkia biglobosa* | 0 | — | [apps.worldagroforestry.org · Parkia biglobosa](https://apps.worldagroforestry.org/treedb/AFTPDFS/Parkia_biglobosa.PDF) |
| Shea | *Vitellaria paradoxa* | 2 | — | [powo.science.kew.org · Vitellaria paradoxa](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A790034-1/general-information) |
| Silk floss tree | *Ceiba speciosa* | 0 | — | [www.nparks.gov.sg · Ceiba speciosa](https://www.nparks.gov.sg/florafaunaweb/flora/2/8/2802) |
| Guanacaste | *Enterolobium cyclocarpum* | 9 | — | [crtrees.org · Enterolobium cyclocarpum](https://crtrees.org/species-accounts/enterolobium-cyclocarpum/) |
| Pará rubber tree | *Hevea brasiliensis* | 152 | 3.2–53.1 | [powo.science.kew.org · Hevea brasiliensis](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A349913-1/general-information) |
| Trumpet tree | *Cecropia peltata* | 59 | 1.5–22.5 | [crtrees.org · Cecropia peltata](https://crtrees.org/species-accounts/cecropia-peltata/) |
| Brazilian fern tree | *Schizolobium parahyba* | 3 | — | [www.nparks.gov.sg · Schizolobium parahyba](https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3117) |
| Paraná pine | *Araucaria angustifolia* | 0 | — | [www.conifers.org · Araucaria angustifolia](https://www.conifers.org/ar/Araucaria_angustifolia.php) |
| Lenga beech | *Nothofagus pumilio* | 0 | — | [www.treesandshrubsonline.org · Nothofagus pumilio](https://www.treesandshrubsonline.org/articles/nothofagus/nothofagus-pumilio/) |
| Tabaquillo | *Polylepis australis* | 0 | — | [sib.gob.ar · Polylepis australis](https://sib.gob.ar/especies/polylepis-australis) |
| Queensland bottle tree | *Brachychiton rupestris* | 0 | — | [www.anbg.gov.au · Brachychiton rupestris](https://www.anbg.gov.au/gnp/interns-2005/brachychiton-rupestris.html) |
| Mountain ash | *Eucalyptus regnans* | 1 | — | [apps.lucidcentral.org · Eucalyptus regnans](https://apps.lucidcentral.org/euclid/text/entities/eucalyptus_regnans.htm) |
| Illawarra flame tree | *Brachychiton acerifolius* | 0 | — | [www.anbg.gov.au · Brachychiton acerifolius](https://www.anbg.gov.au/stamps/stamp.686.html) |
| Coastal sheoak | *Casuarina equisetifolia* | 2 | — | [www.nparks.gov.sg · Casuarina equisetifolia](https://www.nparks.gov.sg/florafaunaweb/flora/2/7/2793) |
| Smooth-shell macadamia | *Macadamia integrifolia* | 0 | — | [plantnet.rbgsyd.nsw.gov.au · Macadamia integrifolia](https://plantnet.rbgsyd.nsw.gov.au/cgi-bin/NSWfl.pl?lvl=sp&name=Macadamia~integrifolia&page=nswfl) |
| Pōhutukawa | *Metrosideros excelsa* | 0 | — | [www.nzpcn.org.nz · Metrosideros excelsa](https://www.nzpcn.org.nz/flora/species/metrosideros-excelsa/) |
| Small-leaved kōwhai | *Sophora microphylla* | 11 | — | [www.nzpcn.org.nz · Sophora microphylla](https://www.nzpcn.org.nz/flora/species/sophora-microphylla/) |
| Rimu | *Dacrydium cupressinum* | 74 | 3.3–46.2 | [www.nzpcn.org.nz · Dacrydium cupressinum](https://www.nzpcn.org.nz/flora/species/dacrydium-cupressinum/) |
| Euphrates poplar | *Populus euphratica* | 0 | — | [pmc.ncbi.nlm.nih.gov · Populus euphratica](https://pmc.ncbi.nlm.nih.gov/articles/PMC12919295/) · [pmc.ncbi.nlm.nih.gov · Populus euphratica](https://pmc.ncbi.nlm.nih.gov/articles/PMC7971333/) |
| Blue palo verde | *Parkinsonia florida* | 0 | — | [arboretum.arizona.edu · Parkinsonia florida](https://arboretum.arizona.edu/snyder-preserve-parkinsonia-florida) |
| Desert ironwood | *Olneya tesota* | 0 | — | [arboretum.arizona.edu · Olneya tesota](https://arboretum.arizona.edu/snyder-preserve-olneya-tesota) |
| Peruvian pepper tree | *Schinus molle* | 0 | — | [www.treesandshrubsonline.org · Schinus molle](https://www.treesandshrubsonline.org/articles/schinus/schinus-molle/) |
| Khejri | *Prosopis cineraria* | 0 | — | [powo.science.kew.org · Prosopis cineraria](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A515801-1/general-information) · [apps.worldagroforestry.org · Prosopis cineraria](https://apps.worldagroforestry.org/treedb2/AFTPDFS/Prosopis_cineraria.PDF) |
| Sacred frankincense | *Boswellia sacra* | 0 | — | [powo.science.kew.org · Boswellia sacra](https://powo.science.kew.org/taxon/127065-1/general-information) |
| Canary Island pine | *Pinus canariensis* | 11 | — | [www.conifers.org · Pinus canariensis](https://www.conifers.org/pi/Pinus_canariensis.php) |
| Namibian phantom tree | *Moringa ovalifolia* | 0 | — | [pza.sanbi.org · Moringa ovalifolia](https://pza.sanbi.org/moringa-ovalifolia) |
| Breadfruit | *Artocarpus altilis* | 0 | — | [ntbg.org · Artocarpus altilis](https://ntbg.org/database/plants/detail/artocarpus-altilis) · [ntbg.org · Artocarpus altilis](https://ntbg.org/database/breadfruit/detail/forari) |
| Lychee | *Litchi chinensis* | 144 | 2.6–16 | [www.nparks.gov.sg · Litchi chinensis](https://www.nparks.gov.sg/florafaunaweb/flora/3/2/3290) |
| Durian | *Durio zibethinus* | 42 | 5.5–40 | [www.nparks.gov.sg · Durio zibethinus](https://www.nparks.gov.sg/florafaunaweb/flora/2/8/2865) |
| Star fruit | *Averrhoa carambola* | 0 | — | [www.nparks.gov.sg · Averrhoa carambola](https://www.nparks.gov.sg/florafaunaweb/flora/2/7/2736) |
| Tamarind | *Tamarindus indica* | 1 | — | [www.nparks.gov.sg · Tamarindus indica](https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3174) |
| Ceylon cinnamon | *Cinnamomum verum* | 0 | — | [www.nparks.gov.sg · Cinnamomum verum](https://www.nparks.gov.sg/florafaunaweb/flora/2/8/2807) |
| Clove | *Syzygium aromaticum* | 0 | — | [www.nparks.gov.sg · Syzygium aromaticum](https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3154) |
| Asian persimmon | *Diospyros kaki* | 2 | — | [plants.ces.ncsu.edu · Diospyros kaki](https://plants.ces.ncsu.edu/plants/diospyros-kaki/) |

The 97 [named selections](reviews/cultivars.md) keep their parent’s survey counts and do not add independent fits. For 35 selections a source describes a difference in habit, foliage or twigs. The renderer translates the description into estimated changes in size, branch angles, leaf geometry or colour. The remaining 62 preserve the parent model. The profiles for trees 161–408 select their branching, leaf and bark models independently from the original library. They share geometry and materials where the illustrated structures are alike. Canopy foliage is grouped for visibility. Detailed branch views use the species’ own leaf dimensions. Texture, scale, season and emergence parameters are approximations.

Sweet orange uses the lookup key *Citrus sinensis*. NC State lists the hybrid as *Citrus × sinensis*. Counts for that key do not combine synonyms or cultivars.

To reproduce the coefficients from the project root, run the following commands. The script verifies the published MD5 `39bc05164a8cafa237c9b5fea5d73544` and writes `src/engine/allometry.ts`. The CSV is not required for normal operation.

```sh
mkdir -p .cache
curl -fL 'https://zenodo.org/records/6637599/files/Tallo.csv?download=1' -o .cache/Tallo.csv
npm run data
```

## Species and geography

The [typed registry](src/engine/registry.ts) retains the original order and recipe identifiers. The [next 120 profiles](src/engine/additions.ts) each declare the juvenile habit, adult proportions, bark material, reproductive structures, establishment route, references and map data together. The [earlier localities](src/engine/places.ts) use the same schema. Growth model 1.1.0 still controls seeded branch placement. Foliage and reproductive details can change visually between renderer releases.

Each `location` contains a descriptive label, signed latitude and longitude in degrees, a status, a range source and `approximate: true`. Coordinates are editorial examples within published ranges. The linked source supports the geographic interpretation. A pin does not report a surveyed individual, a type locality or a full range boundary. Introductions, plantation ranges and houseplant sales are excluded. The 10 houseplants grow into outdoor specimens on the same maturity scale. The 36 island endemics include eight of the latest 248 additions. Having an island in a range alone does not qualify a tree for this filter.

Toromiro is marked historical on Rapa Nui, with a reconstruction from cultivated descendants. See the [Australian National Arboretum account](https://www.nationalarboretum.act.gov.au/living-collections/forests-and-trees/forest-77). Stone pine, ginkgo, coconut and other trees with contested or cultivation-obscured ranges carry an uncertain label. Apple, peach, pear and sweet orange illustrate domestication regions. Inspect each location’s source in the globe list or in Sources. The geography test checks coordinate bounds, citations and nearby mapped land. The source accounts remain necessary to assess the botanical interpretation.

### Local globe relief

The web atlas uses a 4,096 × 2,048 equirectangular texture made from [Natural Earth land](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/) at 1:10 million (5.1.1), [minor islands](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-minor-islands/) at 1:10 million (4.1.0) and Gray Earth shaded relief at 1:50 million (2.0.0). See [Natural Earth’s public domain terms](https://www.naturalearthdata.com/about/terms-of-use/). The offline script tints relief, simplifies water color and expands isolated subpixel islands to a minimum symbol. Pin positions retain their original coordinates. The texture and the globe code load only when someone opens Globe.

To regenerate the texture on macOS, run these commands at the project root. Other systems can convert the TIFF to a 4,096 × 2,048 PNG with an equivalent raster converter.

```sh
mkdir -p .cache
curl -fL https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_land.zip -o .cache/ne_10m_land.zip
curl -fL https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_minor_islands.zip -o .cache/ne_10m_minor_islands.zip
curl -fL https://naturalearth.s3.amazonaws.com/50m_raster/GRAY_50M_SR.zip -o .cache/GRAY_50M_SR.zip
unzip -p .cache/GRAY_50M_SR.zip GRAY_50M_SR.tif > .cache/relief.tif
sips -s format png -Z 4096 .cache/relief.tif --out .cache/relief.png
npm run earth
```

## Wind and leaf contact

[Living Trees](https://github.com/lovisdotio/living-trees) inspired the division between canopy-wide motion and local contact. Treely implements its own [TypeScript and GLSL](src/render/wind.ts) and [leaf placement](src/render/plants.ts). No reference solver code or assets are included.

The tree seed selects a prevailing direction. Two traveling waves interact with each blade’s orientation, dimensions and the density of neighboring and upwind foliage. The placement pass tests adjacent tips and stalks for overlap and adjusts their angles without consuming any randomness from tree generation. Each profile has dimensionless stiffness, damping, droop, torsion and flutter controls. Their values are visual estimates. They describe flap, curvature and twist relative to the twig. They cannot predict wind speed, drag, stress or damage.

The [wood and its attachments](src/render/attachment.ts) sample the same gusts as the leaves, with a short delay and increasing sway above the ground. The petiole stays attached as the leaf bends and twists. Two faster waves ripple toward the tip and subside as the gust passes.

[ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree) informed the visual review of leaf variation, wind and branch collars. Treely generates its own [blade outlines and pigment](src/render/textures.ts) and [vein relief](src/render/venation.ts). Most broadleaf canopies share a four-blade texture atlas with their shoot studies. The shadow pass and GLB exports use the same blade choices. The four baked conifer sprays retain their original sheets.

The visible and shadow passes use the same anchored surface, wind time, blade detail, alpha cutouts and close-up visibility. Normals follow the surface derivatives. Animated poses refresh the light map as they are drawn. A stationary pose can reuse the map across camera moves. The projection follows the plant, with a 2048-pixel square map on desktop and 1024 in compact mode. During landing the light covers the falling body until it settles, then tightens to the germination view.

The interactive renderer ranks visible cohorts near the camera target. Up to 72 blades on desktop or 24 in compact mode integrate angular springs at 60 Hz. Each tests its tip and two margins for soft contact, with limited tangential friction. New and retiring blades fade between the two levels of motion over a quarter second. Sampled contact can miss an intersection between probes. Broad fans use a ribbed surface and needle sprays represent many individual needles.

Pausing growth leaves the breeze running. Pausing the breeze in Inspect holds the wind clock and its shadows. A reverse time jump, long gap, large stage change or new model clears transient spring state. Zero wind returns the undeformed pose. Replay uses a stable parent, and static PNG and GLB exports use the resting tree. Neither rendering nor contact changes branch measurements, Tallo estimates or CSV columns. For close-ups the renderer clears obstructing foliage near the focal organ, and can suppress enlarged neighboring palm flowers. These display adjustments leave the underlying tree intact.

## How the model grows

[Barthélémy and Caraglio](https://pmc.ncbi.nlm.nih.gov/articles/PMC2802949/) inform the distinction between axes, branching order and developmental stages. [Pałubicki and colleagues](https://wp.faculty.wmi.amu.edu.pl/Self.html) motivate competition for space and light. Treely uses a simplified implementation. Buds evaluate a sparse grid of occupied cells and overhead neighbors. Crowded shoots can redirect or be suppressed. Remaining branch radii blend an estimated taper with a distal cross-sectional area rule. This is a heuristic for shape. It does not solve light transport, hydraulic flow, resource allocation or mechanical loading in a living plant.

The generator stores a seeded parent-first graph. Each axis has a sampled path, bud times, duration and shedding event. A local site identifies the attachment node on its parent. The model first shows the dispersal unit, rooting and emergence. Woody growth begins at 13.5% maturity. For normalized maturity `m`, let `x = clamp((m − 0.135) / 0.865, 0, 1)`. The internal woody phase is `x × (0.25 + 0.75 × smoothstep(0, 0.19, x))`. Smooth interpolation extends internodes and widens stems. In the canopy, successive cohorts of leaves move outward along developing shoots. Some adult shoots finish opening late.

Shed axes leave the measured graph at their release time. The renderer reconstructs their pose at separation, rotates them as a group and moves them toward the ground. The same time produces the same result during reverse scrubbing. Contact is approximated by clamping the points at ground level. Litter is transient, excluded from active measurements and GLBs, and hidden in Inspect. The gravity and flutter effects are visual approximations. For palms the main axis bears retained and transient fronds. Banyans and mangroves have additional descending roots. The dragon tree repeatedly forks and reserves the last interval for rosettes.

## Germination and season

Each species profile includes a starting structure, nominal length, aspect ratio, route, exposed cotyledon count and an example habitat. Stone pine uses a lifted seed coat, a whorl of ten cotyledons and juvenile needles. See the [European Atlas of Forest Tree Species](https://ies-ows.jrc.ec.europa.eu/efdac/download/Atlas/pdf/Pinus_pinea.pdf) and [cotyledon study](https://doi.org/10.1051/forest:2006071). For oak and ginkgo, cotyledons remain in the seed. See [oak emergence](https://research.fs.usda.gov/download/treesearch/68.pdf) and [ginkgo biology](https://doi.org/10.1111/1365-2745.13856). The [coconut](https://doi.org/10.3390/plants11233293) opens as a whole fruit and [red mangrove](https://www.floridamuseum.ufl.edu/southflorida/habitats/mangroves/species/) starts with a live propagule. Exposed cotyledons and the first foliage are simplified. Most lengths, root paths, initial leaf positions, habitat scenes and all stage timings are estimates. Dormancy and a complete below-ground root system are outside this model.

The radicle and emerging shoot share a junction just inside the tip of the kernel. As a split coat opens, the kernel turns through half the opening angle. A retained seed stays beside the stem as the shoot curls outward. In species that lift the coat, the shoot carries it until it peels away. At 13.5% maturity the first woody segment takes over the shoot’s end rings and taper. The renderer gradually introduces bark as that segment thickens. These display radii leave architectural measurements unchanged.

The order of cotyledon expansion, first true leaves and cotyledon retirement follows the general sequence illustrated by [Penn State Extension](https://extension.psu.edu/seed-and-seedling-biology). Species profiles determine how many cotyledons appear above the surface. Leaf insertion, opening and retirement overlap at staggered times. Before wind is applied, young blades have space reserved for their curvature and margins above the soil. On pinnate palms, leaflet length also depends on the spacing of attachments along the frond.

### Starting in place

Trees 81–160 default to 78 seed starts and two clonal shoots. Trees 161–408 all default to seed or propagule starts. Four species always skip aerial dispersal. The [Sicilian zelkova](https://top50.iucn-mpsg.org/species/52) and [King’s lomatia](https://www.threatenedspecieslink.tas.gov.au/pages/lomatia-tasmanica.aspx) use `origin.route = 'sucker'` and `origin.kind = 'root'`. The length field in millimetres sets the depth of the illustrated bud. Width is the parent root diameter divided by this depth. There is no dispersal unit, seed coat or cotyledon geometry. The two examples use 34 and 43 mm respectively, chosen for the display.

Across the atlas, 26 species offer both a seed start and a root sucker. Each has a [reference for root propagation](src/engine/rootOrigins.ts) in **Sources**. The option illustrates a documented possibility. Frequency varies. For example, [sugar maple](https://research.fs.usda.gov/silvics/sugar-maple) rarely suckers, while [quaking aspen](https://research.fs.usda.gov/feis/species-reviews/poptre) can form large clones. The [black spruce account](https://research.fs.usda.gov/feis/species-reviews/picmar) distinguishes shoots from roots from low branches that take root by layering. Only the former use the root animation.

For those 26 species, the alternate bud depth in millimetres is 164 times the profile’s reference diameter in metres, rounded and limited to 34–205 mm. This illustration scales the visible root collar to the tree. Both start options share the numeric seed, branch graph, mature geometry and reproductive sites. The developmental clock represents a sequence of stages and makes no estimate of how quickly a sucker grows relative to a seedling.

Each root lifecycle starts at the live camera position and follows the trunk down to the root collar. The X-ray view lines up a detailed model of the lower trunk with the standing tree. It reveals branching roots under a window in the soil. The window measures 14.6 × 11.6 × 3.4 times the illustrated bud depth. Its lighting highlights the lateral root that passes through the base of the new shoot. Both the dimensions and lighting serve the illustration.

The camera moves in on the bud as it meets the soil surface near 5.3% growth. Between 7.1% and 10.2%, the parent, soil window and their shadows fade together while the shoot stays in place. The woody graph begins at 13.5%, as in the seed studies. At 1× the approach takes 2.7 seconds. Growth from the bud to first wood takes six seconds, and the rest takes 17.3 seconds. Reduced motion and direct links to growth zero skip the approach. Early GLBs include the open soil profile, parent base, roots and shoot. The glow and glass edges appear only in the viewer. Measurements, CSV and the mature export describe just the new individual. The numeric `seed` in a recipe still selects a reproducible specimen.

A [Florida strangler fig](https://www.floridamuseum.ufl.edu/rrc/blog/the-strangler-fig/) uses `origin.deposited = 'fork'` and [whitebark pine](https://home.nps.gov/crla/learn/nature/whitebark-pine.htm) uses `'cache'`. The scene begins after the bird leaves. The host is a small section of branch. Its height and the descending root path are compressed to keep the new shoot in frame. The cache exposes one nut at the front. The temporary surroundings recede by the first woody stage. Both trees retain seed reproduction.

### Other establishment and growth studies

- Beach barringtonia and black mangrove drift in shallow water. A falling water level strands the fruit before rooting. Black mangrove later develops horizontal cable roots and upright breathing roots. Red mangrove retains its distinct floating propagule and stilt roots. The tide is illustrative.
- The sandbox capsule separates into radial chambers. The same modeled surface grows on the stalk and travels with each floating fruit and the apitong nut. Its two long calyx wings lengthen during ripening and rotate with the nut in flight. A banksia seed leaves the persistent spike. The cannonball view cuts through the wall at impact. Five valves open around a silk floss seed. Reversing time restores the tracked unit to the parent.
- In a [West African winter thorn](https://apps.worldagroforestry.org/Units/Library/Books/Book%2085/faidherbia%20albida/html/the_botany.htm?n=11), full foliage at 0.39 represents the dry season and leaf loss ends in the rains. This timing describes one population. Dawn redwood uses a temperate cycle with copper foliage before shedding. Rimu is a podocarp with a fleshy receptacle under its seed.
- A developmental taper and delayed radial growth build the [Queensland bottle trunk](https://www.anbg.gov.au/gnp/interns-2005/brachychiton-rupestris.html). On [American sycamore](https://hgic.clemson.edu/factsheet/sycamore/), the scaly base stays dark as attached plates lift and expose pale patches farther up the tree. Successive [Euphrates poplar leaf cohorts](https://pmc.ncbi.nlm.nih.gov/articles/PMC7971333/) widen as later buds open. The separate shoot study switches from juvenile to adult at 50%.
- [Forari](https://ntbg.org/database/breadfruit/detail/forari) is a seeded *Artocarpus altilis* from Efate. Its reference blade is 43 × 30 cm with nine lateral lobes. The modeled fruit is 18 × 16 cm and contains a tracked seed and illustrative companions. The example excludes sterile cultivars.

Spur leaves in [Flora of China’s ginkgo account](https://www.iplant.cn/foc/pdf/Ginkgo.pdf) have long petioles and shallowly notched, wavy margins. The inspection view uses five separate blades, forked veins and a spur with leaf scars. It represents one arrangement. The canopy uses groups of four textured blades and varies their orientation. The spur count and placement are illustrative.

The annual phase is independent of woody development. Default growth stays in full foliage. A seasonal cycle at a fixed maturity changes pigments, leaf expansion, detachment, light and habitat colors. Leaf release is staggered from 0.659 to 0.842 of this cycle. Only a subsample of falling leaves is drawn. Colors, timings, partial retention and the 12-second cycle are illustrative. Switching from winter to a green canopy passes through bud break. A season change preserves every branch center and measurement.

- Ginkgo, sugar maple, Japanese maple, common fig, birch, willow, English oak, apple, sweet cherry, peach, pear, pomegranate, tulip tree, flowering dogwood, horse chestnut, bald cypress and [European larch](https://www.rhs.org.uk/plants/9835/larix-decidua/details) have temperate seasonal displays. Compare [Archetti et al. on autumn colors](https://www.fs.usda.gov/nrs/pubs/jrnl/2009/nrs_2009_archetti_001.pdf). The winter preset shows a bare canopy and omits individual variation such as retained dry oak leaves.
- Baobab, kapok, umbrella thorn, royal poinciana, golden shower tree, jacaranda, plumeria, Socotran cucumber tree, purple ipê, orchid tree and sausage tree have a wet and dry cycle. Site and rainfall affect how completely foliage is shed. The dry preset illustrates strong loss.
- Brazil nut uses a partial leaf exchange. [Field observations from Roraima](https://doi.org/10.1590/S0104-77602011000100015) describe variable flushing and seasonal concentrations of leaf fall. Retaining 43% of sites is a visualization choice. The remaining species keep their leaves through the cycle, with gradual turnover.

## Botanical facts

Each species has one independently cited observation in [the fact catalog](src/engine/facts.ts) and [the additional profiles](src/engine/additions.ts). The library and JSON export preserve the statement, source title and URL in `profile.funFact`. Inspect and Sources use this same record. The observations provide context for the living species and do not set model parameters.

## Flowering and seed dispersal

Treely has 388 reproductive displays. Of 341 flowering profiles, 340 include fruit. The Sicilian zelkova can flower and form sterile fruit. King’s lomatia has only an occasional bloom, with the flower falling without fruit set. Forty-seven studies show seed cones. Eight figs show internal flowers in a labeled cutaway. Compare [Kew’s fig account](https://www.kew.org/plants/fig). In the cutaway the view looks into the receptacle toward the ostiole. The external fruit replaces the section as development progresses. The transition and the size of the florets are illustrative. Each profile links to a botanical account in the table or the expansion inventory. Descriptions and leaf forms use those sources. Flower and fruit dimensions, colors, numbers, attachment sites, enlargement, and normalized event timings are illustrative. They vary in nature by cultivar, climate, pollination and the individual. A flower display can represent a single flower, a cluster, or petal-like bracts, as in flowering dogwood. Upright horse chestnut panicles and hanging golden shower racemes have opposite orientations. Cacao bears flowers and ridged pods directly on its trunk. Tulip tree and magnolia have cone-shaped aggregate fruits. Bald cypress and coast redwood carry true cones.

The reproductive model begins at a normalized maturity of 0.55 and reaches full display at 0.84. The four comparison phases show bloom, developing fruit, ripe fruit and rest. Several early flowering species delay leaf expansion near bloom. Evergreen fruit trees retain green leaves. For the 37 fruiting evergreens, the four labels identify the display phase regardless of maturity. Seedlings stay vegetative. A simplified annual cycle compresses possible multiple flushes and asynchronous fruiting. The model does not simulate a pollinator, genetic inheritance, time to bearing, fruit count or yield.

### Following one flower

The renderer samples up to 1,110 sites from the persistent branch graph, or a smaller set of stem sites for trunk fruit and palms. For example, cacao uses 73 and jabuticaba uses 234. Each canopy stalk joins a tapered woody support that follows the live nodes in wind. Apple and pear use short fruiting shoots, informed by [University of Maine Extension](https://extension.umaine.edu/fruit/growing-fruit-trees-in-maine/pruning/). The supports extend the rendered branches and are excluded from centerline measurements and axis counts. Their thickness and bending are visual estimates. Treely does not solve stresses or load limits.

The tracked site is an exposed member of the reproductive cohort chosen for visibility. Its attachment is computed independently of a fall. The dove tree’s two bracts move around their fixed insertions when wind is active. At maturity it uses the species reference length and width. Other ripe fruit and cones vary from 77% to 119% of those dimensions by site, preserving their proportions as they grow. Crown width affects the size of flower clusters for visibility. Small fruit can be hard to see at full-tree scale. Use Inspect for a close-up.

The same site carries the flower, developing fruit and release object. The portable GLB includes the current supports and reproductive meshes in the same still pose as the wood. Adult JSON records the site by branch, local node, cohort index, center and radius in metres. Index −1 indicates a dedicated attachment outside the sampled display. The estimated development fractions use normalized seasonal time. The 6.8-second close-up shows one successful fruit set. For clustered flowers it follows a representative unit. Returning to bloom takes 4.6 seconds. The fruit detaches, the shoot passes through rest and a new bud opens. That sequence illustrates the next flowering cycle at the same site.

- In apple and pear, the floral cup enlarges around the core and the blossom end keeps its calyx. See [University of Minnesota, The Science of Plants](https://open.lib.umn.edu/horticulture/open/download?type=pdf#page=274) and [Cornell on apple development](https://www.hort.cornell.edu/expo/proceedings/2014/Tree%20Fruit/Apple%20Fruit%20Growth%20Lakso.pdf#page=1).
- Peach expansion slows as the stone hardens, then the flesh fills out. The animation adapts the [UF/IFAS stone fruit stages](https://ask.ifas.ufl.edu/publication/hs1459) and uses the same timing pattern as an estimate for other drupes. The hard stone houses a seed. Dormancy, including the effects of [peach stratification](https://www.scielo.br/pdf/jss/v39n2/2317-1545-jss-39-02-00166.pdf#page=7), is compressed out of the replay.
- The illustrated route can include feeding, opening, breakup or the release of a whole fruit. Companion seed counts and the pace and location of bites are illustrative. Compare the [coffee cherry and its parchment](https://ucanr.edu/sites/default/files/2020-07/330168.pdf#page=17), the [fleshy seed coat of ginkgo](https://hgic.clemson.edu/factsheet/ginkgo-maidenhair-tree-care-growing-guide/) and the [capsule around a conker](https://naturewalk.yale.edu/trees/sapindaceae/aesculus-hippocastanum/horse-chestnut-7).
- The [apple account from the Canadian Food Inspection Agency](https://inspection.canada.ca/en/plant-varieties/plants-novel-traits/applicants/directive-94-08/biology-documents/malus-domestica) and the [Woodland Trust cherry profile](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/wild-cherry) describe animals dispersing seeds. Fruitly depicts one example for each, a fallen apple and an attached cherry. The model omits digestion, travel inside an animal and the time until a seed is deposited.
- The [Ecuador cacao field account](https://www.cocoaresearch.org.uk/get_file.php?ext=pdf&file=ALL83B+allen+in+search+of+the+perfect+cocoa+bean+%282020_01_20+09_16_53+UTC%29.pdf&sub=publications#page=3) describes pods opened on the tree. Fruitly shows bites freeing a bean while the pod stays on the trunk. The [Kew Brazil nut account](https://www.kew.org/sites/default/files/2022-09/UKS2-Habitats-rainforests-pre-and-post-visit-resources.pdf#page=7) describes a fallen woody fruit gnawed by an agouti. The model follows one seed out of the fruit and compresses the journey to its cache. See [Kew on cacao](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A320783-2/general-information) and the [Smithsonian on agoutis](https://www.nationalzoo.si.edu/animals/red-rumped-agouti?qt-learn_more_about_the_animal=0). The coconut stays intact through landing and emergence. See [UF/IFAS on palm germination](https://ask.ifas.ufl.edu/publication/EP238).

### Replay timing

For the 404 profiles with a flight stage, replay follows a dispersal unit from an outward branch, a palm crown or a trunk. Replay advances a flowering tree to ripeness first if needed. At 1× the approach takes 2.45 seconds, extended to 5.6 seconds for flowering species starting before seasonal phase 0.31 or after 0.705. Feeding on the tree adds 2.25 seconds before detachment. The landing sequence takes 1.35 seconds for individual units and 2.05 seconds for the mangrove. For fruit or fleshy coverings it lasts 5.8 seconds, including 0.36 seconds for impact before the time-lapse. The [Fruitly inventory](Fruitly/validation/library.json) pairs each representative route with the species references. The openings and companion seed movements illustrate one pathway to exposure. Exact timing, which seed the camera follows and where it lands are animation choices. The time between them depends on the vertical distance from the sampled attachment to the ground or water, allowing for the size of the falling object. The parent fades during the final descent and the first 0.25 seconds after contact.

For a vertical drop from rest Treely uses [quadratic drag](https://hyperphysics.phy-astr.gsu.edu/hbase/Mechanics/fallq.html). Downward distance in metres is `v²/g × ln(cosh(gt/v))`, where `g = 9.80665 m/s²`, `v` is terminal speed in m/s and `t` is seconds since release. The clock solves for the time at which the unit reaches the surface. The drop continues accelerating toward terminal speed through the last airborne frame.

The library defaults to physical time. Its cinematic clock caps the airborne interval at three seconds at 1×. For longer falls, a quintic curve compresses the middle of the trajectory and keeps the first 0.35 and last 0.65 seconds of that clock at physical speed.

The atlas gives small seeds extra time to clear a capsule. This adjustment ends within 0.93 seconds and before the last 35% of the airborne interval. The final approach and rebounds follow the replay clock without an additional slowdown. Release remains at 0.46 and contact at 0.86. A paused link, a scrub and playback at the same point show the same pose. Seed growth takes 20 seconds at 1×.

On land, the lowest point on the rotated mesh determines contact. Detailed fruit use the intact peel for support, and pits or beans released by feeding land on their own coats. The difference from the nominal radius blends in over the flight with zero slope at both ends. Soft fruit compress against the soil for an illustrative 50 ms before rebounding. Seeded rotation, lateral travel, rocking and up to three diminishing hops are evaluated directly from time. The camera holds its aim over the first bounce. Water entries use the separate drift and anchoring sequence.

[Stropek and Gołacki’s apple impact study](https://www.sciencedirect.com/science/article/abs/pii/S0925521415301939) relates impact speed to permanent deformation and bruising. It tested substantially lower speeds against a rigid plate. Treely uses that qualitative relationship to place a bruise at the initial contact and vary compression with lost energy. All [soil contact parameters](src/render/impact.ts) are illustrative. The model caps rebound speed by both a fraction of incoming speed and a maximum hop height. Later rebounds retain 37% of the preceding upward speed.

| Body | Speed fraction | Height limit in body lengths | Peak compression |
|---|---:|---:|---:|
| Soft fruit | 0.056 | 0.12 | 13.5% |
| Hard shell | 0.26 | 0.65 | 1.9% |
| Compact seed | 0.15 | 0.34 | 4.1% |
| Fibrous husk | 0.082 | 0.16 | 7.7% |
| Winged unit | 0.039 | 0.025 | 0% |

The camera frames the ripe capsule or cone until the seed separates. It follows the seed into the landing view, where the same geometry begins germination. Early growth framing uses a smooth curve through sampled plant outlines. The first leaves unfold in proportion to their supporting shoot. Horoeka's long juvenile blades need space to the sides as they grow downward. These visual choices leave the measured branch coordinates unchanged.

**All terminal speeds are estimates.** The model uses 0.7 m/s for tufted seeds, 1.22 m/s for samaras, 1.58 m/s for single wings, 1.48 m/s for paired wings and 2.14 m/s for the two long calyx wings of apitong. For other forms it uses `sqrt(k × diameter)` with diameter in metres and `k` set to 11,500 m/s² for the mangrove propagule and 23,500 m/s² for compact seeds and fruits. See [Acer drop trials](https://academic.oup.com/botlinnean/article/209/4/396/8111491) for examples of variation in winged seed descent. These parameters have no species-level fit. The animation simplifies rotation, drift, impact, seed separation and dormancy. Some fruits open on the parent, others fall intact, and some seeds require animal transport. Growth restarts with the same numeric seed and profile. Reduced motion skips the shot.

### Red mangrove

A [viviparous propagule](https://ocean.si.edu/ocean-life/plants-algae/mangroves) is already growing on its parent. One possible path is shown here. It floats, tips upright in a sheltered tidal flat, roots in submerged sediment, then opens a pair of leaves above the waterline. Later, stilt roots descend from the stem and branches and fork again. See the [Florida Museum account](https://www.floridamuseum.ufl.edu/southflorida/habitats/mangroves/species/) and [research on anchorage](https://doi.org/10.1029/2025JF008419). The reference level for height and DBH is the bed. Water depth varies from 4.1 to 21.5 cm in this scene. Water level, orientation, drift and rooting times are illustrative. No tides, salinity tolerance, buoyancy, or anchorage success are predicted.

## Bark and habitats

Each [bark profile](src/render/barkField.ts) sets the type, typical scale, elongation, relief and preferred inspection height independently of the scan. A cylindrical field keyed by species, seed and axis gives each trunk and permanent scaffold its own grain. It wraps around the stem and continues along the unrolled path. The renderer [builds the surface](src/render/barkMesh.ts) once, adding intermediate rings to larger axes and splitting faces along peeling edges. The two sides of a lifted edge share a growth coordinate and meet along a narrow wall. Pigment, displacement and normals develop together as the wood thickens. Fine twigs use the mapped grain alone.

The [bark studies](reviews/bark.md) document how these illustrative profiles relate to botanical descriptions. They include matched views of American sycamore and giant sequoia with the texture removed. Surface relief has no effect on diameter, wood volume or branch measurements. Attached flakes stay on the tree throughout playback.

On persistent first- and second-order branches, [additional rings](src/render/junction.ts) curve out of the supporting axis. Their placement follows the live girth of the parent. The viewer blends the parent’s bark color and normal map into the limb across the collar. Static GLBs retain the curved geometry and surface normals, with one bark coordinate set per vertex. The extra rings leave the measured branch graph unchanged.

The terrarium is an illustrative display scaled around the mature individual. It stays the same size from germination onward. Substrate, stones and ground cover vary by seed and biome. The glass uses soft projections of the mature branching structure, tinted by season. The display omits live mirror renders and loads no distant tree images. Measurements, the lifecycle and the GLB tree are independent of the display.

Each habitat is an illustrative setting for one open-grown tree. Soil, shoreline, hills, grass, distant trees and lighting cue spatial scale. Background trees use the atlas’s own full-leaf and leafless projections. Their dimensions and positions are excluded from measurements.

The color and OpenGL normal maps below come from [Poly Haven’s CC0 library](https://polyhaven.com/license). The map names identify donor materials. They do not establish anatomical agreement with the species shown. Treely adjusts color, scale and relief, and retains a procedural fallback. Use `node scripts/materials.mjs` with curl and cwebp to rebuild the local maps from the 1K JPEG sources. It checks each file against the provider’s MD5. The Jolcham oak and palm color scans are encoded at the 1024 × 1024 resolution used for tinting. Normal maps retain their source dimensions before runtime sampling. The four conifer sheets use lossless WebP with the original alpha channel.

| Scan | Artist | Display species |
| --- | --- | --- |
| [Pine Bark](https://polyhaven.com/a/pine_bark) | Dimitrios Savva | Stone pine, Monkey puzzle, Yakushima white pine, Whitebark pine, Douglas-fir, Great Basin bristlecone pine, Cedar of Lebanon, Paraná pine, Canary Island pine |
| [Bark Brown 01](https://polyhaven.com/a/bark_brown_01) | Rob Tuytel | Ginkgo, Umbrella thorn, Blue jacaranda, Apple, Avocado, Golden shower tree, Nutmeg, Ponytail palm, ʻŌhiʻa lehua, Purple ipê, Rambutan, Giant daisy tree, Black cabbage tree, King’s lomatia, Wollemi pine, Small-leaved lime, Dove tree, Golden rain tree, Judas tree, Winter thorn, Lenga beech |
| [Trident Maple Bark](https://polyhaven.com/a/trident_maple_bark) | Charlotte Baglioni | Sugar maple, Brazil nut, Mango, Tulip tree, Horse chestnut, Jellyfish tree, Maga, Japanese maple, Bigleaf maple, Cannonball tree, American sycamore, Blue palo verde, Star fruit |
| [Metasequoia Bark](https://polyhaven.com/a/metasequoia_bark) | Charlotte Baglioni | Giant sequoia, European larch, Bald cypress, Coast redwood, Bermuda cedar, Joshua tree, Dawn redwood, Western redcedar, Alerce, Tabaquillo, Rimu |
| [Palm Tree Bark](https://polyhaven.com/a/palm_tree_bark) | Dimitrios Savva, Rico Cilliers | Coconut palm, Madagascar dragon tree, Kentia palm, Coco de mer, Corn plant, Chonta palm, Traveler’s tree |
| [Chinese Cedar Bark](https://polyhaven.com/a/chinese_cedar_bark) | Charlotte Baglioni | Norway spruce, Norfolk Island pine, Black spruce |
| [Jolcham Oak Bark 01](https://polyhaven.com/a/jolcham_oak_bark_01) | Charlotte Baglioni | English oak, European pear, Flowering dogwood, Cork oak, Sausage tree, Black locust, Hairy-leaved apitong, Old man banksia, American sweetgum, Southern live oak, Mopane, Marula, African locust bean, Shea, Pōhutukawa, Peruvian pepper tree, Durian, Tamarind |
| [Sakura Bark](https://polyhaven.com/a/sakura_bark) | Charlotte Baglioni | Silver birch, Sweet cherry, Peach, Jabuticaba, Quaking aspen, Paper birch, Japanese flowering cherry, Ceylon cinnamon |
| [Bark Willow](https://polyhaven.com/a/bark_willow) | Dario Barresi, Dimitrios Savva | Weeping willow, Olive, Toromiro, Azores juniper, Cashew, Weeping bottlebrush, Australian blackwood, Black mangrove, American elm, Sweet chestnut, Coastal sheoak, Small-leaved kōwhai, Euphrates poplar, Desert ironwood, Khejri, Asian persimmon |
| [Bark Blue gum](https://polyhaven.com/a/bark_bluegum) | Dimitrios Savva | African baobab, Tasmanian blue gum, Indian banyan, Arabica coffee, Royal poinciana, Fiddle-leaf fig, Rubber tree, Weeping fig, Australian umbrella tree, Socotran cucumber tree, Rainbow eucalyptus, American beech, Florida strangler fig, New Zealand kauri, Queen’s crape myrtle, Chinese parasol tree, Grandidier’s baobab, Fever tree, Silk floss tree, Brazilian fern tree, Queensland bottle tree, Mountain ash, Illawarra flame tree, Sacred frankincense, Namibian phantom tree |
| [Japanese Hackberry Bark](https://polyhaven.com/a/japanese_hackberry_bark) | Charlotte Baglioni | Dragon’s blood tree, Kapok, Red mangrove, Pomegranate, Sweet orange, Cacao, Southern magnolia, African tulip tree, Plumeria, Money tree, Common fig, Bois dentelle, Orchid tree, Jackfruit, Horoeka, Sicilian zelkova, Beach barringtonia, Sandbox tree, European hornbeam, Yulan magnolia, Persian silk tree, Common coral tree, Guanacaste, Pará rubber tree, Trumpet tree, Smooth-shell macadamia, Breadfruit, Lychee, Clove |

## Reading the numbers

- **Height** is the maximum of emerging shoot extension and the highest active non-root centerline point above the ground plane. Before emergence the atlas displays dispersal-unit length.
- **Crown spread** is the mean of the X and Z spans of active non-root axes including the origin. Frond midribs count. Rendered leaves, wind and bark surface displacement do not.
- **DBH** is twice the interpolated main-axis radius at a vertical height of 1.30 m. It is null below that plane. Buttressed, multi-stemmed, leaning or stilt-rooted specimens may need a different field measurement convention.
- **Axis length** sums segment lengths. **Insertion angle** compares the first segment with the incoming parent segment. Root and frond records have explicit kinds.
- **Measured** identifies counts from the filtered source. **Literature-derived** identifies botanical descriptions or published ranges. **Estimated** covers defaults, fitted dimensions, comparison tolerances and design choices. Each catalog parameter has a value, unit, classification and source. Empty units mean counts, categories or dimensionless values. H means a fraction of target height. Secondary algorithm coefficients, palette choices, lighting and animation timings are implementation choices, not observations.

The 3D study views illustrate attachment, venation, scales or needle pairs. The interactive canopy samples and sometimes enlarges blades or groups many needles into one textured spray. Curved surfaces, procedural relief, local occlusion, a shadow map and a correlated wind field control appearance. The tracked organ has a separate detailed mesh. Its pigment, roughness, petal veins, translucency and pollen shapes are illustrative. During close-ups the renderer simplifies the defocused canopy and gathers background blur at half width and height. The foreground keeps the full render resolution. Leaf count, area, optical density and biomass cannot be inferred from the imagery or exported meshes. Different graphics hardware may shade identical graphs slightly differently.
