# Juniper Ruins verification

[Preparation](prepare.jpg) · [Ahsan](1-run.jpg) · [Hamza](2-run.jpg) · [Riya](3-run.jpg) · [Areeba](4-run.jpg) · [Return report](1-report.jpg)

## Results

- Chrome at 1440 × 900 completed four independent trips. Each survivor entered the supplied ruins, switched from idle to walking and running, collected water and returned through the marked exit with three water rations credited. Ahsan switched from a mask to a flashlight before leaving. Only the two stocked choices were enabled.
- Java exercised each survivor against walls and creatures, opened crates, restored a suspended trip, rejected repeated pickup and tested extraction and timeout. Across 100 distinct layouts, every loot and creature location belonged to the connected floor area of 1,592 samples at 20 cm spacing.
- Additional checks covered the configurable timer, action cooldown, fatigue, wear, campaign damage, duplicate settlement and HTTP restart. All eight Java suites, 20 frontend tests and the production build passed.

## Reproduction

Run `npm run test:java`, `npm test` and `npm run build` from the repository root. Start `npm run preview`. With Chrome and the Playwright Node package installed, run `node verification/ruins/play.cjs` in another terminal. Append survivor IDs to test a subset. The script uses the seeded grid opening to prepare fresh sessions, then drives the notebook and 3D expedition in Chrome. It overwrites the screenshots in this directory.

## Changed files

- Under `backend/src/main/java/underground/explore/` the files are `Scavenge.java`, `ItemRules.java`, `RuinsRun.java` and `RuinsBounds.java`.
- Under `backend/src/main/java/underground/survival/` the files are `Campaign.java`, `SurvivalGame.java`, `Survivor.java` and `EventScheduler.java`.
- Under `frontend/src/scavenge/` the files are `Scavenging.tsx`, `RuinDetails.tsx`, `scavenge.css`, `rig.ts`, `ruins.js` and `ruins.d.ts`. The last two expose the supplied house geometry and materials. The runtime rigs leave the original model files untouched.
- Notebook changes are in `frontend/src/notebook/SurvivalNotebook.tsx` and `frontend/src/notebook/runtime.ts`.
- Under `backend/src/test/java/underground/` the checks are `explore/RuinsChecks.java`, `server/HttpChecks.java` and `survival/CampaignChecks.java`.
- Tooling and browser checks include `tools/juniper-collisions.mjs`, `backend/game.mjs`, `verification/refinement/live.cjs`, and `verification/ruins/play.cjs` with the screenshots here.
- Documentation includes `README.md`, `backend/API.md`, `backend/INTEGRATION.md` and this report.
