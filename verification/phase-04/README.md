# Phase 04 — cockroach infestation

Open http://127.0.0.1:5173 and press F2. Choose **Cockroach infestation — Bug spray**. Start, stop, replay, loop and reset controls appear in the development panel. Uncheck Loop spray and replay to run once: emission lasts three seconds, remaining mist drains within 0.8 seconds, then the controller restores idle. Stop spraying retains the event poses while the existing mist drains. Reset removes the complete event immediately. No Java backend is needed.

Implementation uses the existing BunkerCharacters layer system and cached artwork textures. The table mask remains permanently mounted. Ordinary sprites are hidden for the event; the four event poses use existing sprite rendering. Areeba occupies the front-left stool and Hamza the rear-left stool. Riya and Ahsan crouch in the right floor area. Riya uses a revised bent-arm sprite (`characters/riya/events/bug-spray-grip.png`). Her complete sprite, including both hands and forearms, renders behind Ahsan. There is no foreground limb overlay. The can is baked into Ahsan's stationary sprite; the spray is entirely dynamic. The measured nozzle UV is transformed through the same normalized placement used by that sprite, and the target is measured in the cockroach sprite.

A preallocated 150-particle pool emits 180 fine particles per second (roughly 108 alive at once). Lifetimes range from 0.4–0.8 seconds. Birth times use a fixed emission schedule, and positions derive analytically from age, origin, target and narrow lateral spread. Shader point sprites provide soft warm-white edges without an extra texture or postprocessing. Stops drain particles naturally. A single useFrame callback updates buffers; it never sets React state per frame. Completion notifies the central store once. The event effect unmounts and disposes its geometry/material on reset; shared artwork stays cached.

## Verification

```sh
npm test
npm run build
node tools/verify_phase04.mjs
python3 tools/verify_phase04_assets.py
```

Nine unit tests pass, including direction, bounded pool size, draining, looping, one-shot completion and comparable 30/60/120 Hz particle motion. Actual Chrome/WebGL verification checks moving particles, stationary event sprites, replay, stop/drain, complete loop cycles, one-shot restoration, exhaustion/event transitions, stable camera/background/table/fly object identities, mobile fitting and browser errors. `bug-spray.webm` records the run. `spraying.png` and `mobile.png` show rendered output. The asset verifier requires both complete environment-only renders to match the original background pixel-for-pixel.

## Artwork provenance and limits

The supplied `BugSpray.png` was used as the event reference (the brief's `BugSpray(1).png` was not supplied). Four individual event poses and one cockroach were generated using built-in image_gen, with existing idle character sprites as identity and palette references. Files are under `frontend/public/assets/characters/{name}/events/bug-spray.png` and `frontend/public/assets/creatures/mutant-cockroach.png`. The exact prompt set is saved in `imagegen-prompts.json`.

These are illustrated reconstructions, not exact pixel extractions. Hidden anatomy and Riya's hand contact are approximated through layered artwork. There is no baked spray, furniture, floor, static fly or flight trail in the event sprites. PNG alpha is retained; padding noise of at most 2/255 alpha is rejected by the existing .12 sprite cutoff. No global color adjustment is applied. Physical MacBook Air M2 performance was not benchmarked.

Riya grip refinement: the built-in image_gen edit preserved her kneeling identity while replacing the outstretched arms with bent elbows and connected wrists. `riya-grip-fix.png` shows the corrected placement. The original event sprite is retained as an unused source; the application uses `bug-spray-grip.png`.

The revised Riya asset has low-opacity generation fringe at the bottom canvas edge. Her sprite uses a .4 alpha cutoff, rejecting that fringe while keeping the opaque illustrated silhouette.

Final occlusion correction: removed the foreground Riya arm overlay entirely so Ahsan naturally occludes her hands and forearms. `riya-behind-ahsan.png` shows the browser-rendered result.
