# Survival register

The ring-bound frame remains mounted during navigation. J toggles the book. Escape docks it below the screen. Select the day slip to reopen it. Page changes and sliding respect reduced motion. Confirm choices with the arrow, read the result and confirm the day separately.

Normal play uses runtime.ts to map the [Java service](../../../backend/API.md) onto NotebookSnapshot. Java owns all decisions and saved state. Only current page, highlight, draft equipment and playback belong to the client. eventCatalogue.json supplies the 36 illustrated narratives and preview metadata. service.ts and mockScheduler.ts are isolated F2 fixtures for development and automated tests. Return to / to resume the real campaign.

The transparent frame in `public/assets/ui/journal/book.webp` uses a 720 × 1024 coordinate system. Tab targets and page margins in `notebook.css` follow those coordinates. Numbered inventory images correspond to `ItemId`. The hand uses a native cursor with its hotspot at the fingertip.

Advancing the mock day draws from eligible catalogue entries. Choose an event response, use the end arrow to record it, then use the arrow again to close the day after reading the result.

A confirmed day advances each living bunker survivor’s consecutive days without food and water. A ration resets only its own counter. Thirst starts at two missed days and hunger at three. Five days without water or six without food causes death. Away survivors keep their counters until they return. Event scenes use living survivors who are in the bunker. If a featured player is absent, the cards and dice move from another player’s seat. Map layers can be regenerated with `node tools/map-art/compose.mjs --layers`.
