# The Underground — Phase 03

React + TypeScript + Vite renders the unchanged bunker, four independently rendered seated characters, and exactly two stepped animated flies in Three.js / React Three Fiber. Phase 03 adds hungry, dehydrated and exhausted poses with localized gasping animation. Press F2 in development for all-character or individual previews, pause/resume/replay and reset. The panel is hidden by default and excluded from production. Normal play requires the [local Java server](../backend/API.md).

## Run

Use Node 22.12+ (tested on Node 24.21). From the repository root:

```bash
npm install
npm run dev
```

Open http://localhost:5173 (Vite reports http://127.0.0.1:5173). Run from the repository root to start both processes. The port is fixed so a port conflict is reported rather than silently changing the URL.

```bash
npm run typecheck
npm test
npm run build
```

To serve the production build, run `npm run preview --workspace frontend` from the root.

## Rendering

`BunkerScene` owns and disposes the loaded texture. The original PNG is copied unchanged to `public/assets/environments/bunker/bunker-background.png`. The image's actual `naturalWidth` and `naturalHeight` define the plane dimensions and frustum; source dimensions are not assumed by the renderer. The texture is sRGB, uncompressed, has no mipmaps, and uses linear minification/magnification. An unlit basic material disables tone mapping. The renderer outputs sRGB without tone mapping, lights or postprocessing. Existing SVG assets are retained and unused by this application.

The orthographic camera stays at (0,0,100), looking along negative z. `useViewportFit` expands the frustum to contain the entire image. Letterboxing is neutral #171411. Pixel density follows device scale up to 2. There are no camera controls. Rendering uses `always` for the flies and character rigs. Idle character sprites remain static. Exhausted rigs update localized mesh vertices from immutable baselines; the fly callbacks update Three.js refs only when the waypoint index changes, never React state. The F2 development panel changes centralized visual states without remounting the scene. The initial asset-loading state is an empty neutral canvas, without a loading UI.

Layer 00 contains the artwork. Rear characters use render order 10, original-pixel table occlusion 20, rear foreground arms 30, front characters 40, reserved contact shadows 50, flies 60, future effects 70, and an empty React UI overlay 80. World z equals render order / 10; all layers remain in front of the unchanged background and behind the camera.

## Anchors

`src/scenes/bunker/bunkerAnchors.ts` defines normalized seat, table, cabinet, shelf, floor and wall positions. The character registry uses numbered IDs `character-1` through `character-4`, in front-left, rear-left, rear-right and front-right order. Pivot and offset calibration lives in `characterConfig.ts`. These are invisible metadata, never labels above the characters.

Image origin is top left; u increases right and v increases down. For native image width W and height H:

```
x = (u - 0.5) * W
y = (0.5 - v) * H
z = layer depth (positive toward camera)
```

One world unit equals one source pixel. `imageToWorld` and `worldToImage` convert coordinates. The same positions remain aligned at every viewport size. Seat anchors mark visible seat centers, not character feet or sprite origins; later sprite placement must account for sprite pivots.

The background is flattened. Independently moving baked-in objects or placing a character behind the table will require separated artwork or masks in a later phase. Phase 02 adds a localized table mask extracted from original pixels. Further object animation will still require additional separated artwork.

## Phase 01 verification

TypeScript, production build and coordinate tests pass. Browser automation uses installed Google Chrome and `@playwright/test`:

```bash
# Keep npm run dev running in another terminal.
node tools/verify_frontend.mjs
```

This historical Phase 01 check expects the original static scene. For the current scene use `node tools/verify_phase03.mjs` instead; Phase 02 checks remain available for the idle/fly scene. The Phase 01 script checks actual WebGL2 rendering, canvas size, absence of visible text/HTML images/scrollbars, browser errors, and camera invariance after mouse/wheel/drag/keyboard inputs. Screenshots cover 1670×941, 1920×1080, 1440×900, 1280×720, 800×600 and 390×844. See `verification/phase-01/` for screenshots, browser checks, overlay, amplified difference and visual metrics.

At 1670×941 and device scale 1, the tested Chrome WebGL screenshot matched every source pixel: SSIM 1.0, maximum channel difference 0. At other aspect ratios, image bounds matched proportional contain scaling within raster pixel rounding. Other GPU/browser/color-management combinations can introduce rounding differences.

The production build may report a bundle-size advisory for the Three.js renderer. Three.js 0.187 also emits a development deprecation warning for the clock used internally by Fiber; the verified browser run has no errors.

## Character and fly assets

Individual transparent PNGs live in `public/assets/characters/character-1/` through `character-4/`; The legacy `idle_sitting` asset state is retained. Visual states are `IDLE_SITTING` and `DEHYDRATED_EXHAUSTED`; new variants live under the named `ahsan`, `hamza`, `riya` and `areeba` exhausted asset directories. `CharacterLayer` provides stable independently addressable groups named `character-1` through `character-4`. Character 3 also has a separate foreground-arms UV section, sharing the same cached texture. Character artwork is unlit sRGB with tone mapping disabled, transparent blending, no depth writes, and explicit render ordering.

The built-in imagegen tool prepared each character and the fly from the local approved `IdleSitting.png` reference. The design board was inspected for visual identity. Original prompts are preserved in `verification/phase-02/imagegen-prompts.json`. Generated files are copied into this repository; the application does not depend on files outside it. Texture alpha is preserved; `alphaTest=.12` discards low-opacity fringe noise. The finite `useLoader` texture cache shares maps between body/arm meshes and the two flies; per-instance geometry and materials are disposed by the renderer, while shared maps remain cached for reuse.

These are AI-assisted cutouts/reconstructions, not exact pixel segmentations. Face proportions, hair detail and garment texture vary from the source; hidden clothing was approximated. Rear sprite placement adapts the sitting reference to the locked original table rather than copying the slightly different reference furniture geometry. Character 3's lower body is a separate UV section with reduced vertical extent to align its feet with the rear floor plane. Rear pelvis/foot placement remains approximate because the approved image is flattened. In particular, Character 3's elbow alignment requires an offset from the rear seat anchor; its hidden hips are not proven to match the stool. No exact extraction or hidden-pixel recovery is claimed.

`tools/prepare_table_mask.py` produces `masks/table-foreground.png` from the unchanged original PNG, using a deterministic native-coordinate silhouette. Every nontransparent overlay pixel keeps the original RGB; no table geometry is redrawn or moved. Front character arms render above it. Character 2 has two subtle shoe-contact ellipses beneath its body sprites; no scene-wide shadow or lighting effect is introduced. Its seat pivot is raised onto the rear stool and its full lower-body length aligns the shoes with the floor beneath that stool.

`flyMovement.ts` defines P1 → P2 → P3 → P4 → P5 → P6 → P1 on three image-space vertical levels. `Math.floor(elapsed + phaseOffset) % 6` selects the point with no interpolation. Fly 2 has a half-second phase offset, so its initial partial-cycle hold is half a second; every subsequent hold lasts one second. This is the normal consequence of starting midway through a repeating cycle. Both flies use the same PNG and normalized path extent in separate wall regions. Fly 1 follows P1 → P2 → P3 → P4 → P5 → P6; Fly 2 follows P4 → P1 → P5 → P2 → P6 → P3. Their distinct orders are configured in `FLY_SEQUENCES`. There are no trails, wing animations, random motion, fades, or extra static flies.

## Phase 02 verification

```bash
npm test
npm run build
# With the dev server running; Chrome installed:
npx playwright install ffmpeg
node tools/verify_phase02.mjs
# With Python Pillow and NumPy installed:
python3 tools/verify_phase02_assets.py
```

The browser check inspects the existing R3F scene store from test code only. It checks four independent numbered groups, exactly two flies, native background plane dimensions, a locked camera, all six waypoint indices and wraparound, stationary positions between transitions, approximately 1000 ms transitions (sampled every ~100 ms), the ~500 ms phase difference, six viewport sizes, no scrolling, no visible text, and no browser errors. Pure unit tests verify exact mathematical boundaries including just before and at every second. Browser scheduling is frame-quantized, so a visual jump occurs on the first rendered frame after the one-second boundary; background tabs can throttle rendering.

Artifacts, including a video spanning a full fly cycle, are saved in `verification/phase-02/`. Phase 01 native pixel-equality metrics apply to the original environment alone; the Phase 02 scene intentionally includes characters and flies.

## Phase 03 verification

Run `node tools/verify_phase03.mjs` against the dev server, followed by `python3 tools/verify_phase03_assets.py`. See [verification/phase-03/README.md](../verification/phase-03/README.md) for validation coverage, artifacts, mock-state integration and asset limitations. The environment-only render matches the original source pixel for pixel across states; resetting idle reproduces the initial character scene exactly when moving flies are excluded from the comparison.
