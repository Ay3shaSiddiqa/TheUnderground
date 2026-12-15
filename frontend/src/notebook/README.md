# Survival register

`SurvivalNotebook.tsx` renders the register over the existing bunker canvas. `model.ts` contains its presentation types and the 31 narratives from `eventCatalogue.json`. The four event layouts, ration page, expedition pages, diary pagination, and artwork are driven by one snapshot from `service.ts`.

The current service is a mock for browser preview. The Java modules in this repository expose item and exploration rules but no HTTP server, day scheduler, or event decision API. When those endpoints exist, map their response into `NotebookSnapshot`, publish it with `notebookStore.loadAuthoritativeSnapshot`, and replace mock decision methods with the real transport. The Java backend must remain the authority for event scheduling, survivor conditions, item costs, expedition launch and results, and endings.

Press **F2** in the development build to preview all register pages and event templates. Press **J** to open or close the register. The mock ends the run if all survivors die. Expedition simulation and other endings still require the survival engine.

The ribbon arrow docks the notebook on the left. Select a tab to open that section, or press **J** to resume the current page. **Escape** docks the book. The only notebook transition is the slide, which respects reduced motion.

The transparent frame in `public/assets/ui/journal/book.webp` uses a 720 × 1024 coordinate system. Tab targets and page margins in `notebook.css` follow those coordinates. Numbered inventory images correspond to `ItemId`. The hand uses a native cursor with its hotspot at the fingertip.

Advancing the mock day loads the catalogue entries for that preview day. Choose an event response, use the end arrow to record it, then use the arrow again to close the day after reading the result.

A confirmed day advances each living bunker survivor’s consecutive days without food and water. A ration resets only its own counter. Thirst starts at two missed days and hunger at three. Five days without water or six without food causes death. Away survivors keep their counters until they return. Event scenes use living survivors who are in the bunker. If a featured player is absent, the cards and dice move from another player’s seat. Map layers can be regenerated with `node tools/map-art/compose.mjs --layers`.
