# Dead by Dinner

The React and Three.js game uses a [local Java campaign service](../backend/API.md). Install Node.js 22.12+ and a JDK 21+ with `javac` on your PATH or set `JAVA_HOME`.

## Run

From the repository root, run

```sh
cd frontend
npm ci
npm run dev
```

Open http://127.0.0.1:5173. The launcher starts Vite and the Java service on port 8787. Use the same browser hostname to keep your saved game.

Move with WASD or arrow keys, hold Shift to run, press E to collect and F to deposit or return at the hatch. Press J to toggle the notebook and Escape to pause.

## Checks and production preview

Run these commands from `frontend`. Stop the development server before starting preview.

```sh
npm test
npm run test:java
npm run build
npm run preview
```

Use `npm run api` for the Java service alone. See [audio credits](AUDIO_CREDITS.md) for the recordings bundled with the game.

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
