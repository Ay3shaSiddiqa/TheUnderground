# The Underground

Phase 04 adds the cockroach infestation and animated bug spray event alongside the existing independent exhaustion and gasping animations. The original bunker, fixed camera and two stepped flies are preserved. No Java backend is required.

```bash
npm install
npm run dev
```

Open http://localhost:5173. See [frontend/README.md](frontend/README.md) for scene layers, anchors, rendering settings and verification.

In development, press **F2** for individual/all-character exhaustion controls, pause, resume, replay and reset. The panel is excluded from production builds. See [Phase 03 verification](verification/phase-03/README.md) for screenshots, recording, asset provenance and pixel comparisons.

```bash
npm run typecheck
npm test
npm run build
```

Press **F2 → Cockroach infestation — Bug spray** to preview the event. Start, stop, replay, looping and reset controls work without the backend. See [Phase 04 verification](verification/phase-04/README.md).

Phase 05 adds **F2 → Map Examination**, a static four-character map scene. Use **Return to previous scene** to restore the previous preview. See [Phase 05 verification](verification/phase-05/README.md).
