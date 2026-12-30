# Comparing named varieties

The web catalog contains **408 trees and 97 named varieties**. The varieties belong to 41 parent trees. A generic Fruitly study stays with its tree. Fruitly offers 398 species studies and the same 97 named selections on 405 of the trees. The [study inventory](../Fruitly/validation/library.json) records their keys, sources, dimensions, anatomy and weather coverage.

## Compare two trees

Search a variety name in the atlas or open **Inspect → Variety**. Keep the seed and growth stage fixed while switching between selections. Choose **Species default** to clear the selection. The following pairs illustrate different kinds of evidence.

| Parent | Selections | What to check |
| --- | --- | --- |
| English walnut | Chandler and Sexton | [UC Davis](https://fruitsandnuts.ucdavis.edu/walnut-cultivar-table) describes a densely branched crown on Sexton. Its branches fork more often. Its round nuts contrast with Chandler's more oval nuts. |
| Arabica coffee | Bourbon and Caturra | Compare the height and spacing of the tiers. World Coffee Research describes [Bourbon](https://varieties.worldcoffeeresearch.org/varieties/bourbon) and its compact descendant [Caturra](https://varieties.worldcoffeeresearch.org/varieties/caturra). |
| Japanese maple | Bloodgood and Sango-kaku | The [Bloodgood](https://landscapeplants.oregonstate.edu/plants/acer-palmatum-bloodgood) study has five lobes and dark leaves. [Sango-kaku](https://landscapeplants.oregonstate.edu/plants/acer-palmatum-sango-kaku) has smaller blades, yellow autumn foliage and coral young twigs. |
| Flowering dogwood | Cherokee Chief and Cherokee Princess | Compare the [red bracts](https://hort.ifas.ufl.edu/database/documents/pdf/tree_fact_sheets/corflob.pdf#page=1) with the broad white display of [Cherokee Princess](https://www.arboretum.purdue.edu/explorer/plants/170/). |
| Sweet orange | Cara Cara and Tarocco | Inspect the sections for [pink navel flesh or red blood-orange pigmentation](https://extension.arizona.edu/publication/oranges-southern-arizona). Cara Cara and [Washington Navel](https://citrusvariety.ucr.edu/crc1241B) have seedless Fruitly studies. |

The cultivar describes the parent. A seedling illustrates establishment in that species and can differ genetically. The generic seed start for a seedless selection illustrates the species' life cycle. It does not show how that selection is propagated.

## Reproduce a selection

`cultivarsFor` takes the parent's form. `generateTree` takes its catalog ID and the optional stable cultivar key. Passing a key from another parent throws a range error.

```ts
import {cultivarsFor, generateTree, getSpecies, toJSON} from './src/engine/index.js'

const species = 'juglans-regia'
const choices = cultivarsFor(getSpecies(species).form)
const model = generateTree({species, treeVariety: 'juglansRegia-sexton', seed: 42})
const record = JSON.parse(toJSON(model.sample({maturity: 1, season: 0.39})))
const sameTree = generateTree(record).sample(record)
```

A Treely link for this example ends in `?species=juglans-regia&seed=42&treeVariety=juglansRegia-sexton`. The same selection in Fruitly uses `?variety=juglansRegia-sexton`. Old tree links without `treeVariety` retain the parent architecture and branch addresses. Selecting a fruit in a historical specimen alone preserves its original tree.

JSON records the parent ID, cultivar key and selected parameters. GLB stores the parent ID and key in the selected model's root node extras. CSV retains its existing branch columns. Keep the export filename or companion JSON to identify the selection.

## Evidence and model limits

The [cultivar registry](../src/engine/cultivars.ts) retains all 17 historical keys. The [80 additions](../src/engine/cultivarData.ts) supply new selections in pairs. Each record cites its source. A separate habit source is included when different. Thirty-five selections have changes to tree habit or foliage. Other selections inherit their parent's architecture and foliage.

The ratios, branch angles, pigments and growth timings illustrate published descriptions. Tree dimensions start from the parent model, including any parent-level [Tallo fit](../DATA.md). A selection never replaces the original measurements. Rootstock, pruning, orchard spacing and local climate can change a real tree's outline considerably.

The [seed rendering profiles](../src/render/seedCoats.ts) distinguish the 248 added trees using shell contour, colour, texture, scars and wing geometry. Examples include the [wrinkled walnut shell](https://plants.ces.ncsu.edu/plants/juglans-regia/), [dark longan seed](https://postharvest.ucdavis.edu/produce-facts-sheets/longan), [three wing membranes on moringa](https://gms.ctahr.hawaii.edu/gs/handler/getmedia.ashx?dt=3&g=12&moid=68531#page=1) and [angled beech nut](https://plants.ces.ncsu.edu/plants/fagus-sylvatica/). The unit's reference length comes from the tree profile. Mesh proportions, fine relief and colour values are illustrative. Replay and the opening frame share the same geometry.

Run the focused checks with `node --import tsx --test tests/cultivars.test.ts tests/cultivarRender.test.ts tests/seedCoats.test.ts`. These exercise selection, source inheritance, export recipes, original study replay, maple leaf outlines, twig pigments, seed wings and opening geometry.
