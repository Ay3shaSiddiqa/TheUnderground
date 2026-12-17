# The Underground refinement verification

[File inventory by phase](FILES.md) · [Baseline and reference review](AUDIT.md) · [Run and API contract](../../backend/API.md) · [Scheduling](../../backend/SCHEDULING.md)

## What changed

1. **Baseline.** Inspected the existing Java engines, React mock, art and open scheduler changes. The baseline passed its existing build, 20 browser-model tests and Java checks. It lacked a shared live campaign transport. See [before](baseline.jpg) and [original register](baseline-diary.jpg). Both official archive downloads were partial. The trailer could not be played. No reference artwork, audio or writing was imported.
2. **Campaign.** Connected both Java engines through a local transactional service with revision checks, typed choices, saved queues, injuries, duty rotation and cause-specific deaths. Reads preserve the random stream. Rules and cooldowns are configurable. The F2 mock is isolated from live play. Tests covered the 30-day cap, rescue prerequisites, hunger, thirst, serialization, invalid commands and inventory transfer. See the [arrival](arrival.jpg) and [real decision](decision-live.jpg).
3. **Bunker.** Kept the original fixed camera, lights, room, table mask, flies and four identities. Removed lower-body compression, added individual injury artwork, linked condition poses and repaired transparency on five inventory overlays. All 15 item types track stock. Food and drink display at most two, medkits at most one. Tested hover hit detection and stock depletion. Compare [healthy](healthy.jpg), [stocked](stocked.jpg), [empty shelves](depleted.jpg), [radio quantity](hover.jpg), [sick](sick-one.jpg), [all sick](sick-all.jpg), [injured](injured.jpg), [all injured](injured-all.jpg) and [away](away.jpg).
4. **Register.** Retained binding, fonts, native pointing hand and page art. Added bottom docking, a binding-edge sheet reveal with reduced motion, a navigation guard, readable exchange terms and contextual entries. Tested [diary](diary-1440.jpg), [rations](rations.jpg), [explorer](explorer.jpg), [gear](gear.jpg), [binary](binary.jpg), [trader](merchant.jpg), [item](item.jpg), [person](person.jpg) and [combined](both.jpg). The last two are template fixtures. Java currently uses two-choice incidents and its own patient targeting. Tested 1280×720, 1440×900, 1470×760 and 1920×1080 register views.
5. **Motion and exploration.** Added four original hand-drawn-style poses for [arm wrestling](match.jpg) and its [finish](match-win.jpg), running sprites, furniture, ruined variants and creature illustrations. Preserved [spray](startBugSpray.jpg), [rat catcher](catchRat.jpg), [radio](showRadio.jpg), [map](showMap.jpg), [cards](pickCard.jpg), [dice](throwDice.jpg) and treatments for [Ahsan](AHSAN.jpg), [Hamza](HAMZA.jpg), [Riya](RIYA.jpg) and [Areeba](AREEBA.jpg). Timed presentation has a skip control. Java applies the decision once. Both [opening](scavenge.jpg) and [ruins](ruins.jpg) use the same authoritative grid with persistent changes. Tested [return](report.jpg), short taps, pause, pickup, deposit, repeated visits, timeout and BFS reachability across 100 layouts.
6. **Sound and endings.** Added [introduction](intro.jpg), one-click start with the supplied backyard illustration, Web Audio synthesis, independent persistent volume controls, a new dawn illustration and a survival log. Verified [actual loss](loss-live.jpg) after five days without water, restart, [actual partial rescue](success-live.jpg) and [full-party preview](success.jpg). The audio probe measured a nonzero game signal and zero after mute, then confirmed mute persisted across reload. No listening-room or subjective mix test was performed.
7. **Verification.** Production loads the house and bunker separately and excludes redundant bunker sources. Vite reports a 1,006 kB minified bunker chunk, 274 kB gzip, above its 500 kB warning threshold. The build output occupies about 60 MiB. Headless Chrome on Apple M2 Mac14,2 at 1440×900 delivered about 60.4 requestAnimationFrame callbacks per second in a two-second idle sample. This is callback cadence, not a GPU benchmark. No second student laptop was available.

## Measured pacing

Both configurations used the same 500 run indices and the final 36-entry catalogue. Each uses SplittableRandom seeded with 10000 + index, drawing the campaign seed first. The harness starts four people with 8 food and 10 water. Regular runs (300) start with the standalone engine's stock and choose the first affordable option with 80% probability. Minimal runs (100) keep food and water only at arrival. Risk runs (100) choose the first affordable option 35% of the time and feed at hunger 60 instead of 40. All offer water at thirst 25. Eligible groups attempt a trip every fifth day through Day 26. Returns follow after 2–4 days and add 6 food and 9 water, or 5 and 7 on risk runs, with a possible early equipment pickup.

These are scripted decisions and assumed hauls. Actual play uses a timed house trip within the same day. The overdue expedition incident is exercised in multi-day simulations only. Actual difficulty also depends on how quickly players collect supplies and reach the hatch. These results do not estimate human win rates.

| Statistic | 25/70/5 | 35/60/5 selected |
|---|---:|---:|
| Distinct sequences | 500 | 500 |
| Ordinary days, zero / one / two | 2897 / 8012 / 568 | 4096 / 6971 / 579 |
| Days with overrides | 3018 | 2845 |
| Quiet including overrides, excluding arrival | 19.99% | 28.27% |
| Mean final day | 29.990 | 29.982 |
| Resolved incidents per non-arrival day | 0.858 | 0.774 |
| Previously encountered IDs within a run | 2719 | 2137 |
| Prerequisite-based follow-ups | 2295 | 2088 |
| Duplicate resolution attempts rejected | 12442 | 11214 |

35% produced 35.17% quiet ordinary days and reduced repeats by 21.4%. Of the 11,214 resolutions, 19.1% repeated a prior ID after eligibility checks. No cooldown, prerequisite, eligibility or duplicate-effect assertion failed. Ordinary pressure incidents accounted for 20.6%, 41.9%, 62.5% and 74.6% in the four successive phases. This metric counts the incident IDs listed in SchedulingChecks, not damage or death probability.

All endings occurred. Regular runs produced 176 military, 66 neighbour and 58 forgotten. Minimal produced 100 forgotten, since those hauls lacked the rescue tools. Risk produced 2 military, 4 neighbour, 90 forgotten and 4 wiped out. The military chain produced 500 broadcasts, 266 location requests, 216 signal prompts and 178 successful signals. The optional radio chain produced 228 faint transmissions and 153 later updates. Total rations allocated were 15,113 food and 24,177 water. Individual fatalities comprised 126 untreated injuries, 71 illness, 31 starvation, 23 dehydration, 4 ventilation failures and 1 contaminated water. All catalogue IDs appeared. See [exact counts by ID and strategy](pacing.txt).

## Reproduce

From the repository root, run `npm run test:java`, `npm test`, `npm run typecheck` and `npm run build`. All passed, including 20 frontend tests. The Java checks run with assertions enabled. With Chrome installed and `npm run preview` active, run `node verification/refinement/live.cjs`, `node verification/refinement/rescue.cjs` and `node verification/refinement/mixer.cjs`. Each uses a separate cookie. Stop preview before running `npm run dev` for `node verification/refinement/preview.cjs`.

Live checks used browser controls for notebook navigation, departure, return, day confirmation, incident choice, restart and pause. They also used HTTP commands for unattended day advancement and stale revision tests. Reload preserved the event batch and paused clock. A repeated decision returned 409 with unchanged state. The separate seed 42 rescue used live HTTP movement, four deposit runs and actual rations, with 24.55 seconds left at the hatch, then opened the saved ending and checked the signal in Chrome. The independent Java route had 24.4 seconds remaining. The remaining scene captures use isolated F2 fixtures. Screenshots establish sampled frames, not frame-by-frame verification of every hand or contact point.

## Remaining limits

The house uses a top-down tile renderer with illustrated props and discrete movement. The wrestling sequence uses four keyed drawings. Several fatigue and morale levels share existing exhausted poses with different handwritten labels. Personality is conveyed through dialogue and responses to previous choices. There is no separate pairwise relationship simulation. The mock and Java RNGs are independent. Saves are local to a browser cookie and trusted Java service. Existing mock saves are separate. Human balance testing, sustained frame profiling and per-device audio tuning remain open.
