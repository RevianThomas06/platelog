# PlateLog · Parking Checkpoint Desk

<!-- release -->
**Review long parking stays.** Use fictional plates to test a checkpoint log. A configurable review window surfaces unresolved stays, with the oldest first.

![PlateLog · Review long parking stays](docs/workspace.jpg)

**Try it locally**  
Read the clear sample and review its suggested characters. Change the review window, open Review stays and compare the open visits with completed stays. All records use fictional ZZ plates.

PlateLog is a private, browser-based prototype for authorized parking or fleet checkpoints. It reads a high-contrast, cropped one-row plate image, proposes characters for operator review, and records a confirmed entry or exit. **The demo accepts only fictional `ZZ` plates. It does not locate vehicles in real time, identify owners, transmit images, or ingest camera feeds.**

![Checkpoint workflow from capture to operator confirmation and reconciliation](docs/workflow.svg)

## Demo walkthrough

1. Choose **Clear sample** and select **Read plate**. Compare the suggestion against the picture, then confirm it at either checkpoint.
2. Confirm the same entry again within 90 seconds; it is flagged as a duplicate without being added.
3. Select **Exit**, choose the other checkpoint, and confirm the same plate. The completed visit appears with its recorded duration.
4. Read **Glare sample** for a low-quality input that needs human review.
5. Filter by test plate and compare **Recent events**, **Inside now**, and **Completed visits**. Review exceptions and export event rows as CSV.

![Fictional clear and glare plate fixtures](docs/test-plates.svg)

## Design and analytics

The HTML bundles a pure JavaScript engine and browser UI. Image pixels are processed in memory. An Otsu-style threshold separates text and background; the reader splits the image by vertical pixel density and compares normalized glyphs with canvas-generated templates. The displayed shape-match percentage is **not** calibrated OCR confidence. A shape-score and ambiguity threshold trigger review, and every suggestion requires explicit confirmation before logging.

Each event stores a fictional normalized plate, checkpoint, direction, time, and read method (OCR accepted or manual). A deterministic replay matches each exit to the previous open entry, calculates dwell, and identifies repeated entries, unmatched exits and long stays. A long stay never creates an artificial exit. The browser stores confirmed event metadata only, and images are not retained.

## Setup and tests

Open `dist/index.html` (or serve it from a local static server). No API key or network dependency. Run `node --test engine.test.cjs` for the event rules, export, and insufficient-image checks. For realistic captures, use only fictional plates and an authorized test area.

## Boundaries and next steps

Recognition is designed for clean, near-horizontal single-line crops. It does not find a plate anywhere in a full vehicle photo; use the crop controls or enter the fictional plate yourself. Before piloting with an authorized site, evaluate across consented lighting and camera conditions, track false reads and manual review rates, add staff roles and audit logs, and apply an explicit retention and deletion policy. A deployable product would also need conflict-safe event storage across authenticated checkpoints.
