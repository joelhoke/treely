# Treely and Fruitly performance audit

30 December 2026 · Compared with `412aa96`

A stone pine in the terrarium was downloading daily weather from four orchard stations and the full list of outdoor image URLs. A saved Fruitly comparison was rendering intermediate states that the user never saw. Both apps now defer that work or skip it entirely.

## Cold loads

Medians from eight paired runs with alternating build order, each in a fresh Chrome 159 context, 1280 × 800, 65 ms simulated latency, 8 Mbps download, cache disabled. CPU and GPU ran at host speed. Both apps ran from local production builds on their default routes. Physical phone performance and field Web Vitals remain unmeasured.

| Metric | Treely before | Treely after | Fruitly before | Fruitly after |
|---|---:|---:|---:|---:|
| Transferred JavaScript, compressed | 673,849 B | 579,234 B | 581,158 B | 581,737 B |
| Longest main-thread task | 258 ms | 132 ms | 216 ms | 175 ms |
| First WebGL draw | 1,161 ms | 1,137 ms | 993 ms | 982 ms |
| First contentful paint | 220 ms | 222 ms | 1,042 ms | 1,020 ms |
| Largest contentful paint | 720 ms | 766 ms | 1,042 ms | 1,020 ms |
| Startup layout shift | 0.0878 | 0.0001 | 0 | 0.0003 |
| Last startup resource | 1,843 ms | 1,664 ms | 1,015 ms | 1,079 ms |
| Thumbnail requests on opening Species | 130 | 50 | — | — |

First draw records the first WebGL draw call submitted on a connected canvas. It can be a shadow pass. Largest contentful paint (LCP) measures page content outside the WebGL canvas. Startup shift sums unexpected layout shifts before the first interaction. Last resource is the end of the final response before opening the atlas. It excludes decoding and GPU uploads.

## Where the work went

- **Treely startup.** The renderer starts the bark requests, yields for the browser to issue them, builds geometry, then submits the first frame. The shell reserves space for its controls and captions. The Habitat image list and orchard station records load on demand. A generated index of the 45 station seasons lets the app validate saved studies before downloading daily data.
- **Species browser.** Thumbnails load within 200 px of the scrolling panel. Reopening the atlas reuses its search index. Growth and search update changed labels in place.
- **Fruitly startup.** The 495 variety cards wait until the library opens. A Gala link built 306 shadow DOM elements, down from 2,822. Opening the library still pays the card construction cost.
- **Fruitly rendering.** Restoring the 2020 and 2013 Gala comparison with a section now takes two scene passes, down from 12. Measured WebGL draws fell from 307 to 65. During lifecycle playback with breeze enabled, the wind and camera update before a single draw per pane.

## CPU measurements

Paired Node 26 tests used seed 42. Generation and texture figures are medians of 11 timed batches after warmup. Foliage timings cover 16 pairs. The generation test bundled both versions with esbuild. The skin and wind tests ran with tsx. Wind p95 covers 480 steady frames after 60 warmup frames and times the contact simulation alone.

| Work | Before | After | Change |
|---|---:|---:|---|
| Generate 24 trees across eight species | 147.5 ms | 84.5 ms | Share the fork load buffer and reuse branch calculations |
| Build adult stone pine foliage | 44.00 ms | 34.33 ms | Write directly into typed instance buffers |
| Stone pine wind p95 | 2.17 ms | 0.23 ms | Keep the selection when the focus and canopy are unchanged |
| English oak wind p95 | 4.96 ms | 0.20 ms | Advance active springs without rescanning 122,214 blades |
| Generate pine, Gala and pear skins | 177 ms | 132 ms | Reuse noise samples and per-row calculations |

## Correctness and remaining work

All 505 tree and cultivar entries matched the original axes, coordinates and measurements at six maturities with seed 42. Foliage buffers matched across 23 species. Four wind comparisons preserved active blades and spring poses through focus, season and contact budget changes. Three tree canvases and eight Fruitly canvases matched their originals byte for byte in the static comparisons. The tree checks used 1100 × 800 with reduced motion. Fourteen specimens had identical color, pigment and relief maps.

At fractional display scales, the old viewport could be one pixel larger than the canvas until the next shadow pass. The renderer now uses the backing buffer dimensions consistently. A delayed frame can also skip the normal quality transition. Treely now draws at full resting quality before suspending. A Ginkgo selected during startup matched its direct link even when the transition interval was skipped.

## What still costs time

First draw changed little and varied with run order. Treely’s LCP moved 46 ms later even as the last response finished 179 ms earlier. Fruitly still needs the default Gala station records. Its compressed JavaScript grew by 579 bytes and its last resource finished 64 ms later.

Both apps still block the main thread for over 100 ms at startup. The Treely CPU profile showed time in plant construction and WebGL shader setup. The next experiment should time those separately on a physical phone, then test asynchronous shader compilation against the existing first draw and identical canvas checks.

## Repeat the checks

Use the same machine, browser and power settings for both revisions. Install Chrome and make Playwright available locally. The review scripts also resolve Playwright from `.cache/review-tools`.

```sh
npm run build
node scripts/performance.mjs 5
node --expose-gc scripts/performance-cpu.mjs
npm test
```

For a paired comparison, save both earlier build directories before rebuilding. Run `node scripts/performance.mjs 8 dist Fruitly/dist <earlier-treely> <earlier-fruitly>` with the saved paths.

The standalone CPU script exercises the built library. Compare runs of the same command across revisions since compilation and garbage collection can shift absolute times from the paired experiments. The [atlas checks](../scripts/atlas.mjs) exercise scrolling, filtering, map navigation and viewport sizing. Run the [Fruitly browser review](../Fruitly/scripts/library-review.mjs) in `submissions` mode for the saved comparison and breeze checks.
