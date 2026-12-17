# Backend integration audit

## Inputs and recovery

The checkout at `c47406e` contained `backend_A/survival-core`, `backend/exploration-core` and `backend/game-server`. There was no directory called `backend_simple`. The team confirmed the simpler implementation was the local `api` tree plus the Git stash at `b0b110174da298297799b299a86945170cad3b14`. The stash's third parent contains the untracked SurvivalGame, EventScheduler, Juniper sources and API. Its main tree contains the edits to the tracked catalogue, conditions and exploration code. The checked-out API and scheduler matched their stash copies. The two SurvivalGame files differed.

Both Git sources remain recoverable. For example, run these read-only commands from the project root to compare the two engines without applying the stash.

```sh
file=backend_A/survival-core/src/main/java/underground/survival/SurvivalGame.java
git show "c47406e:$file"
git show "b0b110174da298297799b299a86945170cad3b14^3:$file"
```

A separate local archive captured the working sources and generated files before consolidation. The original directories were moved outside the project after validation. Keep the stash until the changes have been reviewed and committed.

## Comparison and decisions

| Area | Team implementation | Local implementation | Unified behavior |
|---|---|---|---|
| Build | Maven aggregator expected a missing sibling survival-core. Spring Boot 3.5.16, WebSocket and Jackson server on 8080 | JDK HTTP server on 8787 built with Node and javac. Its engine had been displaced by the pull | One JDK 21 build and launcher in game.mjs, one server on 8787. No Maven dependencies or checked-in bytecode |
| Session | GameCoordinator held a shared run. GameController served multiple REST paths, GameSocket and SocketConfig streamed grid snapshots, UndergroundApplication booted Spring | Campaign held per-session opening, bunker and expeditions. React sends HTTP commands and polls views | Campaign owns transitions and revision checks. GameServer exposes the React contract and DSA diagnostics. No second session or socket server |
| Persistence | SaveFile used single-slot schema-1 JSON for bunker and ruins | Cookie-keyed Java snapshots including mid-trip state | SaveFile separates local reads and atomic replacement from HTTP. Keep serialized package names and the v1 session path. Spring JSON is incompatible |
| Survival | Henry, Eleanor, Oliver and Alice. Caregiver and morale bonuses, watch duty, statistics and survivor-count endings | Ahsan, Bakar, Ayesha and Kiran, daily deprivation counters, injury causes and live notebook fields | Use current names and IDs 1–4. Keep duty and morale bonuses, caregiver healing, withdrawal at critically low morale, statistics and detailed outcomes. Use DECEASED and rescue-route codes in React |
| Incidents | Random starting offset, first passing probability, separate condition rolls and a 32-entry completion array | 36 events, eligible weighted draws, cooldowns, delayed choices, seeded save and restore | Use EventScheduler and one EventCatalog. A queue enforces pending order. The decision tree applies one result per instance. No parallel daily roll |
| Travel | Grid opening, ticket validation and delayed 2–5 day return | Juniper opening and immediate grid return, including interactive gear and survivor rescue | Real-time play settles at the hatch. The same engine validates equipment and can defer settlement in Java simulations. No supplies appear before settlement. The grid opening remains available to regression tests |
| Tests | SurvivalChecks and CoreIntegrationChecks used obsolete views, names and result types | ExplorationChecks, ScavengeChecks, SchedulingChecks and CampaignChecks | Ported the first two to shared records and kept their BST, queues, full victory, extinction, rescue and deferred expedition assertions. Added HttpChecks for persistence and request replay |

The Spring paths for new, state, rations, treatment, day advancement, events and expedition start map to operations on POST /api/game. Automatic persistence and state retrieval replace manual save and load. Sequence-checked movement, interaction, selection, drop, use, attack and exit use the same command boundary. The previous /ws/game transport and Spring URLs are retired. External clients using them must switch to the [current contract](API.md).

## Class map and DSA

Production code lives in `src/main/java/underground`. Small package-private structures stay beside their consumers to avoid exposing mutable internals. Tests mirror those packages in `src/test/java`.

| Package and classes | Responsibility |
|---|---|
| server · GameServer, SaveFile | Loopback HTTP, request validation, cookie sessions, JSON serialization, isolated local reads and atomic saves |
| survival · Campaign, SurvivalGame | Coordinate one session and elapsed time. Reconstruct the domain engine from its saved records for each transaction. Manage rations, treatment, expedition tickets, outcome, statistics and Day 30 |
| survival · Survivor, SurvivorView, Roster, DutyRing | Clamp attributes to 0–100, export immutable views, archive four identities, unlink dead survivors from a singly linked list, rotate duty on a circular list and skip absent people |
| survival · Item, ItemView, Inventory | Binary search the ordered 15-item enum. Look up quantities and damage using a fixed, balanced-by-insertion BST. In-order traversal exports stable IDs. Pre-order and post-order support diagnostics |
| survival · SearchSort | Linear name search, bubble sort a copy by health and selection sort a copy by quantity. Diagnostics expose priorities without changing the order or automatically spending rations |
| survival · EventCatalog, DecisionTree | Binary search the ordered catalogue. A two-leaf choice tree selects costs, effects, cues and follow-ups |
| survival · DeterministicRandom, EventScheduler | Persist the xorshift cursor, history, cooldowns, patient and delayed consequences. Weighted draws use the current inventory and present roster |
| survival · Journal, AnimationQueue, IntQueue, Schedule | Linked LIFO diary, bounded FIFO animation cues, pending incident FIFO and stable day-sorted linked list for delayed consequences |
| explore · Scavenge, JuniperBounds | Continuous movement and interaction tests against the supplied geometry, a 60-second active clock and seeded placement. The bounds export is reproducible with node tools/juniper-collisions.mjs |
| explore · ItemRules, CarryBag | Alias the shared enum, validate arrays and track actual occupied slots, outbound gear, temporary loot and people. Deposits drain the bag once |
| explore · Scavenge, RuinsRun, RuinsBounds | Share continuous movement with Juniper House. Generate reachable supplies and creatures, track damage and settle the expedition through Campaign. RuinsChecks exercises all four explorers |
| explore · World, EntityList, TileMap, Pathfinder, Exploration | Retain destroyed-house changes, linked entities and grid obstacles. Array FIFO breadth-first search finds pursuit paths. Exploration advances at 20 Hz and returns one result |

## Verification and limits

The 500 seeded simulations produced 500 distinct sequences. Of 11,647 ordinary days, 4,075 were quiet, 7,008 had one event and 564 had two. There were 2,839 override days, 2,055 follow-ups and 11,186 rejected duplicate decisions. Outcomes included 167 military rescues, 85 neighbour rescues, 243 forgotten runs and 5 deaths of the entire party. These are scripted test strategies, not a player win-rate estimate.

The Java tests also cover 100 Juniper layouts, a perfect four-survivor victory, a solo military rescue, immediate and delayed returns, expiration, repeated deposits, conflicting revisions and a restart on a fresh server port. Browser verification used Chrome with the production Vite preview and separate sessions for the opening, the bunker and a seeded grid route to Day 30. The latter tests the long campaign independently of the 3D opening. The developer preview remains isolated from production.

This local game serializes requests and trusts only its own save directory. It has no user accounts, imported saves or multiplayer. Older local saves cannot reconstruct statistics that were never recorded. Live play retains immediate expedition returns. Overdue multi-day incidents are exercised by the simulation.
