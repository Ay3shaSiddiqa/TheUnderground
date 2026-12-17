# Dead by Dinner (formerly The Underground)

The local game uses a React and Three.js client with one Java campaign service. Install Node 22.12+ and a JDK 21+ (set JAVA_HOME), then run from the repository root.

```bash
npm install
npm run dev
```

Open http://127.0.0.1:5173 and click **Click to start**. A new game gives you 60 seconds in Juniper House once the models load. A saved game resumes where you left off.

- Move Ahsan with **WASD** or the **arrow keys**. Hold **Shift** to run.
- Press **E** beside a highlighted supply or survivor. Each companion uses two slots. Bring them to the hatch and press **F** before time runs out. Ahsan and the companions you shelter enter Day 1. Large items occupy two of your four slots.
- Return to the yellow markings by the hallway hatch and press **F** to deposit everything. Repeat until time expires. Only deposited supplies reach Day 1. Each can or bottle provides three personal rations.
- **Escape** pauses or closes the notebook. Use **Save & leave** while paused. In the bunker, **J** toggles the register.
- Open the notebook’s expedition tab and choose an eligible survivor and optionally equip a usable gas mask. In the ruins, move as before. Press **E** to search a crate and again to collect its contents. Left-click to defend yourself. Return to the yellow exit and press **F** to bring supplies home. Missing the deadline costs the explorer and the load.

Expedition exposure costs 2 HP per second on days 1–7, 1 HP per second on days 8–21 and 1 HP every 3 seconds from day 22 onward. Cockroaches deal 2 HP per hit and rats deal 4 HP. At zero HP the explorer dies immediately. A gas mask halves exposure damage and reduces smoke damage, leaving creature attacks unchanged. The survivor keeps their remaining HP on return. See [audio credits](AUDIO_CREDITS.md).

Expeditions last 60 seconds by default. For a 90-second run, start with `JAVA_TOOL_OPTIONS=-Dunderground.expedition.seconds=90 npm run dev`. The setting accepts 1–600 seconds and leaves the opening timer unchanged.

[Ruins verification and screenshots](verification/ruins/README.md)

[Juniper verification and screenshots](verification/juniper/README.md)

See the [service contract and save format](backend/API.md), [event rules](backend/SCHEDULING.md) and [integration results](backend/INTEGRATION.md#verification-and-limits). For a production smoke test run `npm run build` then `npm run preview` after stopping dev. Both launchers need the same Java port.

## Unified Java backend

Run `npm run dev` for both processes, or `npm run api` for Java alone and `npm run dev --workspace frontend` in another terminal. The only Java entry point is `underground.server.GameServer`. The launcher uses javac and temporary build directories. The Vite proxy forwards /api to 127.0.0.1 on port 8787.

| Location | Responsibility |
|---|---|
| backend/game.mjs | Build, test and launch Java 21 |
| backend/src/main/java/underground/server | GameServer handles HTTP. SaveFile stores one snapshot per session |
| backend/src/main/java/underground/survival | Campaign coordinates the opening, SurvivalGame, EventScheduler, decisions and expeditions. Roster uses a linked list, DutyRing rotates watch, Inventory uses a BST, Journal uses a stack and Schedule orders delayed incidents |
| backend/src/main/java/underground/explore | Scavenge and Exploration share CarryBag. World retains loot and enemies. Pathfinder uses breadth-first search |
| backend/src/test/java/underground | Eight executable Java suites with assertions enabled |
| frontend/src/notebook/runtime.ts | The React client sends commands to one server. F2 mock fixtures are development-only |

Send URL-encoded commands to **POST /api/game** with `X-Underground: 1`. Keep the session cookie, start with `op=state`, then include the latest revision on mutations. **GET /api/dsa/diagnostics?order=IN** uses the same cookie and header in the bunker. It returns traversal, sorted resources, health priorities and statistics. The [API reference](backend/API.md) covers all fields and operations.

The [integration audit and class map](backend/INTEGRATION.md) compares both sources. The merged backend retains the team's custom data structures, diagnostics, survivor bonuses and validated expeditions, together with the local API, randomized scheduler and 3D opening. Spring routes, the separate socket server and the old Maven modules have been retired. The local server still uses trusted per-session saves. Legacy Spring JSON saves require conversion.

All eight Java suites and 20 frontend tests passed. The seeded simulation produced 500 distinct campaigns and rejected 11,186 duplicate decisions. Chrome checks covered scavenging, depositing, survivor rescue, Day 1, a ruins expedition, reload, defeat and Day 30 military rescue. Run the following checks from the repository root.

See [frontend/README.md](frontend/README.md) for scene layers, anchors, rendering settings and verification.

In development, press **F2** for individual/all-character exhaustion controls, pause, resume, replay and reset. The panel is excluded from production builds. See [Phase 03 verification](verification/phase-03/README.md) for screenshots, recording, asset provenance and pixel comparisons.

```bash
npm run typecheck
npm test
npm run test:java
npm run build
```

Press **F2 → Cockroach infestation — Bug spray** to preview the event. Start, stop, replay, looping and reset controls work without the backend. See [Phase 04 verification](verification/phase-04/README.md).

Phase 05 adds **F2 → Map Examination**, a static four-character map scene. Use **Return to previous scene** to restore the previous preview. See [Phase 05 verification](verification/phase-05/README.md).
