# Survival event scheduling

## Running a game

Create one `SurvivalGame` per run. The no-argument constructor chooses a fresh seed.
For a reproducible run use `new SurvivalGame(42L, new SurvivalGame.Chances(35, 60, 5))`.
Call `arrive(rescuedIds, depositedQuantities)` once with the actual opening result. New games have empty stock. The percentages are for zero, one and two ordinary incidents and must sum to 100.
Replay also requires the same player decisions, rations and expedition inputs.

* Day 1 is the arrival. Read `events()` any number of times. Choice -1 is pending.
* Call `resolve(day, eventId, choice)` in queue order with 0 for the first choice
  or 1 for the second. Stale days, unaffordable choices and duplicate submissions
  are rejected before spending supplies or drawing delays.
* `ration`, `depart` and `returnFromTrip` update the state used for subsequent draws.
  An expedition is overdue after its expected return day. The exploration caller
  supplies the actual return and recovered items.
* `finishDay(day)` applies daily survival costs and generates the next batch once.
  Death of the entire party ends the run immediately. Day 30 closes the run with
  military rescue, neighbour rescue or no rescue, in that priority order.
* Store the immutable, serializable `game.save()` snapshot after each accepted
  command. Resume with `new SurvivalGame(save)`. The snapshot includes the
  random cursor, original seed, settings, ordered history and choices, patient,
  cooldowns, delayed queue, inventory, roster, expedition and animation cues.
  The unresolved FIFO is reconstructed from the pending history entries.
  Only use Java object serialization with trusted local data.

## Drawing a batch

The military broadcast on Day 15 and final evacuation on Day 30 reserve a slot.
Due chains fill up to two slots in FIFO order. Overflow waits for the next day
within the survival limit. A day with a story or delayed event skips the ordinary
roll. Day 30's evacuation always comes last. The location request requires
answering the broadcast and the identification signal requires providing a location.

Ordinary draws use relative catalogue weights after checking eligibility. Rebuild
the pool after the first pick. The first eligible day after a cooldown is the day
drawn plus the sampled interval. Arguments observe both their own cooldown and
the shared recreation cooldown. A forced follow-up can bypass the ordinary timer.
The four pressure factors are 1, 3, 6 and 10 against a baseline of 3. Java derives
exhaustion from health at most 40, thirst at least 75 or hunger at least 80.
Pest encounters do not require owning the remedy.

Ordinary gameplay uses [the Java adapter](API.md). Its playable expeditions settle during the same day. The standalone multi-day simulation additionally exercises overdue incidents. Set JAVA_TOOL_OPTIONS=-Dunderground.seed=42 for a deterministic local server or pass seed in the new command. Cooldown properties use underground.cooldown.FAMILY.min and .max for roaches, rats, arguments, recreation, traders and radio. Use values 1–30. Keep the same settings when resuming. Previously drawn deadlines stay in saves.

The React F2 preview runs separately. Its catalogue and mock rules live in `frontend/src/notebook`.
Use `notebookStore.restart(42)` for a repeatable preview or omit the seed for a
fresh game. Adjust `defaultChances` in `mockScheduler.ts` for new runs. The preview
keeps a single current snapshot under `underground.mock.run.v1` in local storage.
Blocked storage limits it to in-memory play. The two runtimes use different PRNGs.
A seed reproduces a run within its own runtime.

## Reproduce the checks

From the repository root run `npm run test:java`, `npm test` and `npm run build`.

The Java harness uses 500 seeded runs. It tries expeditions every five days,
varies return delays and supplies, and makes the first choice when affordable
with 80% probability. Every fifth run uses smaller hauls, later meals and a 35%
first-choice rate. The browser service tests use plentiful supplies to isolate
incident timing and rescue ordering over 100 runs. Neither policy estimates
human win rates.

The minimal-equipment group (runs with remainder 1 modulo 5) starts with food and water only. See the [measured results](INTEGRATION.md). Pass -Dquiet=25 to the Java harness before its class name for the alternative pacing test.
