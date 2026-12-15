# Third-party notices for Treely

These sources retain their own terms. The Treely software and export
licenses apply only to rights Joel Hoke can grant.

## Tree measurements

Jucker, T. et al. (2022). [Tallo database, v1.0.0](https://doi.org/10.5281/zenodo.6637599).
Zenodo. [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).
See also [Tallo – a global tree allometry and crown architecture database](https://doi.org/10.1111/gcb.16302),
*Global Change Biology*.

Treely matches scientific names, removes flagged or incomplete measurements,
converts units and counts paired records. Where there are enough records,
Treely fits trunk diameter and crown span against height, then blends the
predictions with reference dimensions. Treely distributes summary statistics
and fitted coefficients in the catalog. The source CSV stays outside the
distribution. The atlas and exported JSON identify botanical references
for each species. Please retain the dataset and paper citations, license
link and a description of changes when sharing covered data.

## Globe cartography

The web globe uses [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)
public domain land polygons and minor islands at 1:10 million and Gray Earth
shaded relief at 1:50 million. Treely combines these into a local tinted
texture and enlarges very small islands at display resolution. Species
locations are illustrative editorial selections with individual range
sources. Natural Earth supplies the base map.

## Browser software and fonts

The full notices are in `public/licenses/` in the repository and npm
package, and in `licenses/` in the static web build.

| Component | Copyright holder | License | Notice |
| --- | --- | --- | --- |
| [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) and its add-ons | Three.js authors | MIT | Three.txt |
| [Vite](https://vite.dev/) browser helpers | VoidZero Inc. and Vite contributors | MIT | Vite.txt |
| DM Sans | The DM Sans Project Authors | SIL OFL 1.1 | DM-Sans.txt |
| IBM Plex Mono | IBM Corp. | SIL OFL 1.1 | IBM-Plex-Mono.txt |
| Instrument Serif | The Instrument Serif Project Authors | SIL OFL 1.1 | Instrument-Serif.txt |

The fonts are distributed through Fontsource. The npm library imports
Three.js as a separate dependency. Dependencies installed separately,
including TypeScript declarations and build tools, carry their own licenses.

## Bark textures

[Poly Haven](https://polyhaven.com/license) provides the bark scans under
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Treely converts
the color and normal maps to WebP and adjusts color, scale and relief.
The contributors are Charlotte Baglioni, Dario Barresi, Rico Cilliers,
Dimitrios Savva and Rob Tuytel. The [material list](https://github.com/joelhoke/treely/blob/main/DATA.md#bark-and-habitats)
links each scan to its artists.

## Production files in the source repository

- [Grunewald by dbspin](https://commons.wikimedia.org/wiki/File:245286_dbspin_grunewald.wav)
  is [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The reel
  uses two excerpts converted to FLAC.
- [Common blackbird by Oona Räisänen](https://commons.wikimedia.org/wiki/File:Turdus_merula_2.ogg)
  was released into the public domain. The reel uses selected phrases.
- The three Python scripts that use Blender's API are licensed under
  [GPL-3.0-or-later](https://spdx.org/licenses/GPL-3.0-or-later.html).
  The full license is in `scripts/blender/LICENSE`. Blender is installed
  separately. The TypeScript application and npm library run without it.
