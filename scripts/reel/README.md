# Treely overview

The explanatory text is © 2026 Joel Hoke, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [Treely license](../../LICENSE) covers the original score, promotional media and production code. The field recordings have [separate terms](#woodland).

The links below point to local renders. The repository includes the production scripts and source audio. Follow the rendering instructions to generate the current cuts in `reel/`. Earlier cuts are local archives.

## 160 species · 15-second update

| Format | Master | Sharing copy | Cover |
| --- | --- | --- | --- |
| 1920 × 1080 | [Landscape](../../reel/Treely-Updates-15s-Landscape.mp4) | [MP4](../../reel/Treely-Updates-15s-Landscape-Share.mp4) | [JPEG](../../reel/Treely-Updates-15s-Landscape.jpg) |
| 1080 × 1920 | [Vertical](../../reel/Treely-Updates-15s-Vertical.mp4) | [MP4](../../reel/Treely-Updates-15s-Vertical-Share.mp4) | [JPEG](../../reel/Treely-Updates-15s-Vertical.jpg) |

Both cuts run for 450 frames at 30 fps. The camera and captions are composed for each format. The globe uses Treely’s [Natural Earth relief](../../DATA.md#local-globe-relief), atlas plates and geographic grouping with larger markers for the film. Locations are examples from the catalog. The origin of star fruit is uncertain.

| Seconds | Picture |
| --- | --- |
| 0–2.5 | The globe turns toward Peninsular Malaysia as nearby tree markers separate. The latest 80 additions bring the library to 160 species. |
| 2.5–5.5 | Star fruit, durian and Grandidier’s baobab each take two beats. |
| 5.5–10 | A quaking aspen grows from a root bud in the soil cutaway. Growth is compressed for the film. All 28 species with a root route are counted, including the two that start only from roots. |
| 10–13.5 | The camera follows a twig on the same seed-42 aspen into a close-up of two leaves. The wind and shadow passes continue as they turn gold. |
| 13.5–15 | The globe returns and rotates into the opening view. |

Use the dependencies in [Rebuild](#rebuild). The two cuts share the Aspen arrangement of [Woodland](#woodland) in `aspen.mjs`. Frames and outputs are separate from the earlier films.

```sh
node scripts/reel/render.mjs film --updates
node scripts/reel/finish.mjs --updates
node scripts/reel/render.mjs film --updates --portrait
node scripts/reel/finish.mjs --updates --portrait
```

Use `preview` in place of `film` for selected half-size frames. Add `--verify` to either finish command to check the existing movies without overwriting them.

## 30-second overview

The [nature mix](../../reel/Treely-Overview-Nature.mp4) and [smaller sharing copy](../../reel/Treely-Overview-Nature-Share.mp4) are 30-second, 1920 × 1080, 30 fps H.264 MP4s with stereo AAC audio. The [cover image](../../reel/Treely-Overview.jpg) shows the opening terrarium. The [instrumental master](../../reel/Treely-Overview.mp4) and [instrumental sharing copy](../../reel/Treely-Overview-Share.mp4) use the same picture. The [cut before the terrarium update](../../reel/before-terrarium/Treely-Overview-Nature-Share.mp4) and the [first cut](../../reel/previous-cut/Treely-Overview-Nature-Share.mp4) are preserved for comparison.

## 15-second portrait cut

The [portrait master](../../reel/Treely-Hype-15s-Vertical.mp4) and [sharing copy](../../reel/Treely-Hype-15s-Vertical-Share.mp4) are 1080 × 1920, 30 fps H.264 MP4s with the same stereo AAC mix. The [cover](../../reel/Treely-Hype-15s-Vertical.jpg) is the opening frame. The 9:16 camera and typography live in `portrait.js`. The 120 BPM arrangement in `woodland-15.mjs` uses the field recordings and instruments below.

| Seconds | Picture |
| --- | --- |
| 0–1.5 | Stone pine, golden ginkgo and flowering peach in the terrarium, one per beat |
| 1.5–3 | All 40 atlas plates, with 18 changing to their flowering view |
| 3–5 | “Field data shapes the model” with a moving crown measurement and a canopy wipe |
| 5–7 | A sugar maple grows and changes color above the GLB, PNG, JSON and CSV options |
| 7–10.36 | An apple seed grows into a flowering tree. The camera follows a branch to one bloom. |
| 10.36–15 | Petals fall, the apple ripens and lands at 13.25 seconds, and a new seed appears beneath the opening wordmark |

Run these commands from the project root using the dependencies in [Rebuild](#rebuild). Portrait frames and outputs are separate from the 30-second overview.

```sh
node scripts/reel/render.mjs preview --portrait
node scripts/reel/render.mjs film --portrait
node scripts/reel/finish.mjs --portrait
node scripts/reel/finish.mjs --portrait --verify
```

Preview is optional. The film pass writes 450 JPEGs to `.cache/reel/hype-film`. To rerender a range within that sequence, use `node scripts/reel/render.mjs film --portrait 287 359` and run the portrait finish command again. Verification checks the dimensions, timing and frame counts, decodes both movies, and compares the audio streams.

## Woodland

The [standalone soundtrack](../../reel/Treely-Nature.wav) is a 24-bit, 48 kHz stereo WAV. The wind excites a bank of tuned resonators. Soft chimes answer the blackbird's opening phrase. The gusts build with the apple tree and recede at the landing.

Two field recordings are included in `audio/` for offline mixing.

- [Grunewald by dbspin](https://commons.wikimedia.org/wiki/File:245286_dbspin_grunewald.wav) is [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The FLAC contains 30 seconds starting at 51.9 seconds and a seven-second gust starting at 134.5 seconds.
- [Common blackbird in southern Finland by Oona Räisänen](https://commons.wikimedia.org/wiki/File:Turdus_merula_2.ogg) is in the public domain. Four phrases from the recording appear at different positions in the stereo field.

To remix Woodland, run `node scripts/reel/finish.mjs --nature` from the project root with Node, FFmpeg and ffprobe. This copies the video from each instrumental MP4, verifies that the pictures are unchanged and checks that the nature mixes carry identical audio.

## Picture

| Seconds | Picture |
| --- | --- |
| 0–2.2 | Camera arcs around a mature stone pine in the glass terrarium |
| 2.2–5.9 | All 40 species, then the Flowers & fruit filter isolates 18 |
| 5.9–8.9 | Stone pine with and without foliage, showing modeled crown width and trunk diameter |
| 8.9–11.2 | Pull back from ginkgo bark to the whole case alongside the rotating 3D shoot |
| 11.2–15.2 | Quarter turn to a sugar maple in the terrarium, growth slider and the four export formats |
| 15.2–17.4 | Apple germinates in the terrarium, then the view switches to Habitat as the first leaves open |
| 17.4–21.2 | Apple grows to maturity outdoors at golden hour |
| 21.2–25.7 | Close-up of the petal veins, pollen and changing fruit skin on a single shoot |
| 25.7–30 | The same apple falls, lands at 27.67 seconds and exposes the next seeds |

The film uses the Treely renderer with seed 42, the atlas thumbnails and the ginkgo inspector's five-leaf model. Selected controls are redrawn in larger type. The terrarium and habitat passes share a camera pose and the same growth sample during the dissolve. The ginkgo close-up uses the app’s adjusted [Bark Brown 01](https://polyhaven.com/a/bark_brown_01) texture by Rob Tuytel (CC0). See the [material notes](../../DATA.md#bark-and-habitats) for the other surfaces.

The growth sequence follows Treely’s flowering schedule until bloom, then holds spring through maturity so the camera can reach one flower. The close-up advances the season independently. Its ruler represents 1 cm at the focal plane. Growth, the approach to release and the breakdown of the fruit are compressed. The flight uses the renderer’s own timing.

The 3,159 stone pine records come from [Tallo v1.0.0, Jucker et al. (2022)](https://doi.org/10.5281/zenodo.6637599), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [associated paper](https://doi.org/10.1111/gcb.16302). Treely filters those records and blends fitted dimensions with reference values. The dimensions on screen belong to the generated tree. See [model notes](../../DATA.md) for the method and species coverage.

## Rebuild

Run from the project root with the project's npm dependencies installed, a WebGL 2 build of Chrome or Chromium, and FFmpeg with libx264, AAC and ffprobe. Set `CHROME_BIN` if your browser executable is outside the default locations.

```sh
node scripts/reel/render.mjs preview
node scripts/reel/render.mjs film
node scripts/reel/finish.mjs
```

The optional preview writes selected half-size frames to `.cache/reel/preview`. The film pass starts a temporary loopback Vite server and a clean headless browser, and writes 900 frames to `.cache/reel/film`. Allow about 750 MB for the cache. The last command builds the original score in `score.mjs` and the nature mix in `nature.mjs`, verifies the streams and replaces the four movies, soundtrack and cover image in `reel/`. To check the movies without rebuilding, use `node scripts/reel/finish.mjs --verify`.

For changes to a shot, run `node scripts/reel/render.mjs check 45 185 360 708` to view individual frames at delivery size, or `node scripts/reel/render.mjs film 675 759` to replace an inclusive range in an existing frame sequence. Run the finish command again to update all versions.
