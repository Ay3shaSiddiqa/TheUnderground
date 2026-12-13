# Phase 03 verification

Run `npm run dev` and open http://127.0.0.1:5173. Press F2 to open the development-only character panel. Choose the exhaustion scenario or set each character separately. Replay restarts the character timeline; pause freezes rigs and sweat while the flies continue. Reset restores idle poses and resumes playback. Escape or F2 hides the panel. Production builds omit the panel and its CSS.

The centralized `characterStore.applyScenario` accepts explicit character visual states and fictional mock status values. No Java service or hunger/thirst thresholds are required. All eight character textures resolve before initial character mounting; state changes reuse these cached maps. One R3F controller advances the character timeline without React frame updates, separately from the unchanged fly clock. Each mesh computes deformation from immutable baseline positions and precomputed anatomical weights.

Validation commands:

```sh
npm run typecheck
npm test
npm run build
node tools/verify_phase03.mjs
python3 tools/verify_phase03_assets.py
```

The browser script uses installed Chrome through Playwright with actual WebGL rendering. It verifies independent upper body/mouth motion, fixed lower-body vertices, pause/resume/replay, per-character controls, repeated state switches, a ten-hour timeline, cached textures, unchanged scene-object identities, camera transforms, six fly waypoints and fly activity while paused. Native and five additional viewport screenshots cover the unchanged fitting behavior. `exhaustion-cycle.webm` records the browser run.

The pixel checks compare the complete environment with character/fly layers temporarily hidden in the verification browser. Idle, exhausted and restored environment renders must all match the original background exactly. A second comparison keeps every character visible and hides only the moving flies: initial and restored idle must be pixel-identical. Alpha checks verify transparent sprite padding; the table mask must retain exact source RGB. Results are in `browser-checks.json` and `asset-checks.json`.

Art provenance and limitations: `Hydrated(1).png` was not present. The matching local `Hydrated.png` was used as a pose reference. New sprites are generated character-only reconstructions matched to idle palettes; obscured anatomy is interpreted, not recovered exactly. Prompts are saved in `imagegen-prompts.json`. Visuals were inspected at native and mobile sizes. Performance has not been profiled on physical MacBook Air M2 hardware; no M2 frame-rate claim is made.

The pre-existing user edit to `frontend/src/config/flyConfig.ts` is preserved. No background, furniture mask, camera, viewport fitting, fly implementation or idle artwork was edited for this phase.

Table-overlap refinement: Ahsan and Areeba exhausted sprites (and their sweat) render at orders 15/16, before the unchanged original table mask at 20. Their world transforms and stool anchors remain fixed. Idle foreground sprites retain order 40, and Riya retains her foreground head/arms at 30. The browser check asserts these relative draw orders. `table-occlusion-fix.png` shows the result.
