# Treely · Now with the Fruitly studio

The 21-second film follows a single Royal Gala from **Inspect** in Treely into Fruitly Studio. The closing blossom grows into the opening apple over 3.5 seconds. The opening, closing and cover use [Fruitly’s apple](../../fruitly.svg) and the Studio wordmark. Each format has its own framing, typography and responsive Studio layout.

| Format | Master | Sharing copy | Cover |
| --- | --- | --- | --- |
| 1080 × 1920 | [Portrait](../../../reel/Treely-Fruitly-21s-Portrait.mp4) | [MP4](../../../reel/Treely-Fruitly-21s-Portrait-Share.mp4) | [JPEG](../../../reel/Treely-Fruitly-21s-Portrait.jpg) |
| 1920 × 1080 | [Landscape](../../../reel/Treely-Fruitly-21s-Landscape.mp4) | [MP4](../../../reel/Treely-Fruitly-21s-Landscape-Share.mp4) | [JPEG](../../../reel/Treely-Fruitly-21s-Landscape.jpg) |

## What changed in Treely

Treely uses Fruitly’s models for the canopy, the flower and fruit close-ups, and the individual in Studio. **Section** now sweeps a cut through the specimen on its own stalk. **Inspect in Fruitly Studio** carries the same individual, growth stage and section into the dedicated workspace. The [library](../../LIBRARY.md) includes 167 fruit and cone studies across 157 species.

| Seconds | Picture |
| --- | --- |
| 0–4.3 | Treely’s seed-42 apple tree, with the 2023 Royal Gala individual. Section opens the apple on the branch. |
| 4.3–5.8 | Studio opens on that cut and turns to show both the skin and the core. |
| 5.8–7.5 | Varieties expands into a grid of all 167 library plates. |
| 7.5–9 | Light moves across the raised cells on jackfruit and the curled hairs on rambutan. |
| 9–10 | American sycamore sheds patches of tufted fruits, exposing the pitted core. |
| 10–11 | The woody follicles of old man banksia open to reveal pairs of winged seeds. |
| 11–14.5 | Studio morphs a pear into a pomegranate. A diagonal swipe takes off the top, and the camera turns toward the arils. |
| 14.5–17.5 | Selecting Across moves the section plane to the middle of a Valencia orange. The camera follows the cut into the pulp. |
| 17.5–21 | The Royal Gala blossom sheds its petals and the apple ripens. |

[The tree pass](orchard.js) uses Treely’s renderer with Fruitly’s canopy and detailed shoot. [The studio pass](film.js) captures the app's responsive controls and renders the orbit with its own View. [The close-ups](specimens.js) use the engine’s 3D meshes, geometric morph, swipe intersection and preset sweep. Some controls are enlarged for the film. The gesture, offcut, camera movement and growth are timed to the music.

## Rebuild

Use the Treely npm dependencies, the [optional Playwright review installation](../../../reviews/README.md), WebGL 2 Chrome or Chromium, FFmpeg with libx264 and AAC, and ffprobe. Run the following from the Fruitly directory.

```sh
node scripts/reel/render.mjs film
node scripts/reel/finish.mjs
node scripts/reel/finish.mjs --verify
```

The renderer starts a temporary loopback server. Set `CHROME_BIN` to use a specific browser executable. Add `--portrait` or `--landscape` to the render command for one format. Use `preview` for half-size samples, `check 92 291 380 486` for selected full-size frames, or `film 330 434` to replace an inclusive frame range in an existing sequence. The two full sequences use about 700 MB in `.cache/reel/film`.

Finishing writes both versions to Treely’s local `reel/` directory. Set `REEL_DIR` to choose a different output folder. The masters and smaller copies use the same source frames and one 48 kHz stereo AAC encode. Verification checks the covers, frame counts, durations, formats and audio hashes, and decodes all four movies. It runs independently of the frame cache.

[Orchard](music.mjs) is a new score for the film. It uses the [field recordings in Treely](../../../scripts/reel/README.md#woodland) of Grunewald by dbspin (CC0) and a common blackbird by Oona Räisänen (public domain).
