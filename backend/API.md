# Local campaign service

Run from the `frontend` directory after `npm ci` with JDK 21+ and Node 22.12+ (tested on JDK 25 targeting 21, Node 24). `npm run dev` starts both processes, `npm run api` starts just Java. Use a single browser hostname, since localhost and 127.0.0.1 have separate cookies. The Vite dev and preview servers proxy /api to 127.0.0.1 on port 8787. A static host alone cannot run the campaign.

## Wire contract

POST /api/game with header `X-Underground: 1` and URL-encoded form fields. Keep the HttpOnly underground session cookie. First send `op=state`. All mutations require the most recently returned integer revision. A successful request returns the new JSON view. On 409, reload the current state before retrying. Storage failures return 500. Invalid commands do not replace the saved file. If time expired while a command was in flight the returned view reflects settlement, and the command is discarded.

| op | extra fields | effect |
|---|---|---|
| state | none | Read, including elapsed exploration time |
| new | optional signed long seed | Replace this session's campaign and start the 60-second opening |
| pause | none | Toggle pause, clear movement |
| ready | none | Start or resume the house clock after assets and controls are ready. Repeating this does not reset the clock |
| move | x,z, optional run | House axes −1, 0 or 1 with diagonal normalization and run=1 for sprint. Grid trips use cardinal steps. Both zero stops movement |
| take | id (house) | Pick up the nearest reachable loot instance using its unique spot ID |
| deposit | none | Transfer all carried supplies at the house hatch |
| take, exit | optional target id for take (grid only) | Interact or deposit, or finish at the hatch |
| select, drop | id | Select carried item (0 clears), or drop recovered item |
| use, attack | none | Apply selected equipment or perform the existing grid action |
| ration | id,item | Toggle reservation for person id, food 1 or water 2 |
| treat | id | Apply one medkit to that patient |
| decide | day,id,choice | Resolve the next incident, choice 0 or 1 |
| leave | id, optional gear | One expedition per day, optional usable gas mask (ID 4) |
| next | day | Commit allocations, apply survival costs and advance once |

Campaign.View defines the response. Day 0 means no game. New games return `opening` for Juniper House. Positions are in metres. Read `nearby` for the current spot ID (0 if none), `zone` for deposit eligibility and `remainingMs` for time left. The server advances the opening for at most 60,000 active milliseconds using movement steps of at most 10 ms. Pausing disarms the clock until resume and another ready request. The take command also accepts the nearby companion token (102–104). Each occupies two slots. Depositing removes them from the bag and records their survivor IDs in `rescued`. Only Ahsan and deposited companions survive the opening. Undeposited items are lost. Ruins expeditions also use `opening`, with a populated `mission` containing actorId, health, gear, crates, enemies and uses. Send ready after loading. Use take with the nearby ID to search or pick up, use for the primary action and deposit to extract in the exit zone. Only a successful extraction credits the load. The expedition clock defaults to 60 seconds and reads the Java property `underground.expedition.seconds` when the trip starts. The `trip` field handles older grid trips. The legacy opening is available to regression tests with `layout=grid` on new. Starting stock is replaced by the actual deposits on arrival. In the bunker use people, stock, events, report, recovered, changes, log, patient, lastTrip and ending. Each event has a day-ID instance, numeric choice (-1 pending) and ordered actions with availability, item ID (0 means none), cost and visual cue. Each person's ID follows Ahsan, Bakar, Ayesha, Kiran from 1 to 4. Item IDs 1 to 15 match Item.java. 102–104 are companions upstairs. Deposits, changes and recovered use one-based arrays. A food or water token gives three personal rations. A safe return restores unspent gear and transfers deposits once. A failed trip loses the traveller and load. Finish Day 30 to close the run.

Each resolved event includes its signed inventory difference in `delta` (null for pending or legacy entries). This is already included in `changes`. The flags `rats` and `roaches` reflect the latest resolved incident for each pest. A mask reduces exposure and smoke damage while equipped. Safe returns retain current health.

Save files are trusted local Java snapshots under ~/.the-underground/v1 keyed by random UUID. Each request restores a private copy, advances elapsed time (20 Hz for grid trips), validates and writes by atomic replacement. The server serializes requests. Pausing before leaving freezes the timer. Closing a tab mid-trip without pausing spends real time. Keep files private. There is no import endpoint, cross-device sync, authentication service, migration across incompatible class changes or multiplayer support. This is a loopback development and demonstration service.

## Read-only diagnostics

GET /api/dsa/diagnostics?order=IN uses the session cookie and X-Underground header. In the bunker, IN, PRE or POST selects BST traversal. The response contains traversal, byHealth, byScarcity, statistics and animations. No time or random state advances. Detailed outcomes include PERFECT_SURVIVAL, LAST_SURVIVOR and EXTINCTION. The normal game response keeps the rescue route or DECEASED for compatibility.

## Complexity and checks

Run `npm run test:java`. The launcher compiles to a temporary directory, enables assertions and runs ExplorationChecks, ScavengeChecks, SurvivalChecks, CoreIntegrationChecks, SchedulingChecks, CampaignChecks and HttpChecks.

* Roster and EntityList search and removal are O(n). Roster keeps an indexed archive of all four survivors. DutyRing rebuild is O(n), rotation normally O(1) and O(n) if it must skip absent members.
* Linked IntQueue and bounded AnimationQueue offer in O(1). Journal push/pop are O(1). Snapshot, reconstruction and traversal cost O(n) for each collection. Schedule insertion is O(n) with stable ties and polling a due head is O(1).
* Inventory is a fixed balanced BST. Search, debit and repair cost O(h) for tree height h, traversal O(n). Item and event binary lookup cost O(log n) comparisons. Event choice follows a binary tree in O(1). Equipment priority sorting for repairs is O(n log n).
* CarryBag checks the fixed item and family arrays. BFS uses an array FIFO and predecessor table in O(rows × columns) space and time per pursuit step. Exploration checks cover 100 seeds, path reachability, occupancy, slots, collisions, timeout and world restoration.
* Weighted draws scan the catalogue and consult history, pending delays, stock and roster. At most two incidents are drawn per day. The upper bound is O(c × (history + delays + stock + survivors)) with c catalogue entries. CampaignChecks includes a route from the opening through Day 30, save/restore, stale commands, rotation, queue order, BST traversal, journal order and repeated deposits.
