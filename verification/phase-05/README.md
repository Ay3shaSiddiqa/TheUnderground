# Phase 05 — Map examination

Open http://127.0.0.1:5173 and press **F2 → Map Examination**. **Return to previous scene** restores the prior character state, including exhaustion or bug spray. Selecting Idle, Exhaustion, Bug spray, or Reset also leaves map examination immediately. The development-only panel remains excluded from production.

The existing centralized store now accepts `USING_MAP` via `mapExaminationScenario` and `characterStore.showMap()`. The scene uses the existing artwork loader, sprite renderer, original table mask, normalized artwork coordinates and camera. The table mask remains permanently mounted. Four separate character maps and one unfolded-map texture preload before activation. Body meshes render behind furniture at order 10, map at 30, and tightly bounded hand/arm UV sections at 40. Hand sections share their body's exact origin, dimensions and texture, with no translated hand crops. Riya sits on the front-left stool. Hamza uses a complete seated thinking pose behind the table; Ahsan uses a complete seated map-holding pose at the front-right stool. Each body is one full transparent sprite from head through boots; there are no separate waist/leg joins, clipped upper-body rectangles or stretched anatomy. Areeba remains standing behind the left-central table. Her two foreground hand sections exclude her torso and trousers. No stool or other furniture moves.

`MapExaminationScene` contains no `useFrame`, time-dependent transforms, particles, physics, lights or animation callbacks. Existing character layers are hidden during map examination. The original flies remain mounted and visible; they are the only visibly animated objects. Background, camera, fitting, furniture mask, flies and original artwork were not edited.

## Verification

```sh
npm run build
npm test
node tools/verify_phase05.mjs
python3 tools/verify_phase05_assets.py
```

TypeScript, production build and all nine existing unit tests pass. Actual Chrome/WebGL checks verify static map/character transforms across multiple seconds, matching hand/body origins, continuous full-body seated sprites with no waist cropping or separate leg splices, stable environment and fly identities, changing fly waypoints, restoration of the previously selected idle/exhaustion/bug-spray states, and alignment across 1670×941, 1280×720, 800×600 and 390×844 viewports. Browser errors: none. Pixel checks require complete environment-only renders in both states to match the original source exactly; initial and restored idle screenshots with flies hidden must also match exactly. Results are recorded in `browser-checks.json` and `asset-checks.json`.

## Assets and limitations

The requested `Map(1).png` was unavailable; matching local `/Users/mac/Documents/60-Seconds/Map.png` supplied the pose and paper reference. Built-in image_gen created four transparent character variants using their idle sprites as identity/palette references, plus an independent unfolded map. The final prompts and paths are in `imagegen-prompts.json`.

Project assets:

- `frontend/public/assets/characters/{ahsan,hamza,riya,areeba}/events/examining-map.png`
- `frontend/public/assets/items/unfolded-map.png`

These are illustrated reconstructions, not exact extractions of hidden source pixels. Hand anatomy, grip contact and stance are interpreted. The map texture is fitted to the original table's shallow perspective; its irregular outline, folds, routes and red markings remain visible. All assets retain genuine alpha; incidental border alpha at most 1/255 is discarded by the existing sprite alpha cutoff. Physical MacBook Air M2 performance has not been benchmarked. The new scene introduces no per-frame animation work of its own.

Complete-pose correction: the earlier joined upper/lower-body workaround has been removed. Built-in image_gen edited both men into continuous seated figures, saved as `frontend/public/assets/characters/{ahsan,hamza}/events/examining-map-seated.png`. Exact prompts are in `complete-seated-prompts.json`. Old source variants are retained but unused in the current map scene. Body silhouettes are only occluded by actual furniture; their source UVs cover the complete artwork.
