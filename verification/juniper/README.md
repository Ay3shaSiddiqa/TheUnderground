# Juniper House verification

Run from the repository root with the dependencies installed. Use Chrome for the browser checks.

1. Run `npm run test:java` and `npm test`. ScavengeChecks tests reachability across 100 seeded layouts and the exact 59,999 to 60,000 ms boundary. CampaignChecks exercises the opening, persistence, pickup validation, capacity, deposits and the transition to expeditions.
2. Run `npm run build` and `npm run preview`.
3. In another terminal run `node verification/juniper/play.cjs`. It plays a real timed round, tests the animation states, tries an invalid deposit, deposits a collectible, rescues Areeba, then holds another until timeout and checks Day 1 stock. Items vary with the new campaign seed.
4. Run `node verification/refinement/mixer.cjs` for audio and reload checks and `node verification/refinement/live.cjs` for the subsequent campaign flow.

[Start](hatch.jpg) · [Pickup](pickup.jpg) · [Reach](reach.jpg) · [Delivery](deposit.jpg) · [Rescue](rescue.jpg) · [Carrying Areeba](passenger.jpg) · [Sheltered](rescued.jpg) · [Walk](walk.jpg) · [Run](run.jpg) · [Hallway](living.jpg) · [Lounge](lounge.jpg) · [Final warning](warning.jpg) · [Day 1](arrival.jpg)

The four GLBs in `frontend/public/assets/juniper` are unmodified. The house builder in `frontend/src/scavenge/juniper.js` comes from the supplied Juniper.html scene. If the house geometry changes, run `node tools/juniper-collisions.mjs` to regenerate JuniperBounds.java and repeat the reachability tests.

## Implementation files

- `frontend/index.html`, `frontend/src/App.tsx`, `frontend/src/notebook/runtime.ts` — launch, session and API integration.
- `frontend/src/scavenge/{Scavenging.tsx,scavenge.css,juniper.js,juniper.d.ts}` — renderer, input, actors, house and HUD.
- `frontend/public/assets/juniper/{Ahsan,FieldShirt,DenimCurls,RedHoops}.glb` — supplied models.
- `backend/src/main/java/underground/explore/{Scavenge,JuniperBounds}.java` — movement, collision, loot and timing.
- `backend/src/main/java/underground/survival/Campaign.java` — campaign state, persistence and settlement.
- `backend/game.mjs`, `tools/juniper-collisions.mjs` — checks and collision export.
- `verification/juniper/play.cjs` and adjacent screenshots, `verification/refinement/{live,mixer,rescue}.cjs` — browser verification.
- `README.md`, `backend/API.md`, `verification/juniper/README.md` — controls, protocol and verification.
