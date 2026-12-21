# <picture><source media="(prefers-color-scheme: dark)" srcset="docs/logo-on-dark.svg"><img src="docs/logo-on-light.svg" alt="" width="34" height="34" align="absmiddle"></picture> PlateLog · Parking Checkpoint Desk

The gate desk reads a fictional plate and asks an operator to confirm the characters. The visit log pairs entries with exits, and the review queue collects events that need a closer look.

[Read the full case study](docs/case-study.md) · [Gate desk](docs/workspace.jpg) · [Visit log](docs/visits.jpg) · [Review queue](docs/review.jpg) · [Glare sample](docs/manual.jpg)

[![Gate desk](docs/workspace.jpg)](docs/workspace.jpg)

The clear sample produces a suggested plate. The operator checks the characters against the image, chooses the gate and confirms entry or exit.

| Visit log | Review queue | Glare sample |
| --- | --- | --- |
| [![Visit log](docs/visits.jpg)](docs/visits.jpg) | [![Review queue](docs/review.jpg)](docs/review.jpg) | [![Glare sample](docs/manual.jpg)](docs/manual.jpg) |
| The newly confirmed entry appears at the top of the event history. The source column distinguishes an accepted reading from a manually entered plate. | The one-hour window flags an eight-hour stay. The second issue is an exit with no matching entry. History opens the relevant plate in the visit log. | Obscured characters prevent a reliable reading. The proposed value clears, leaving the operator to adjust the crop, retake the image or enter a verified plate. |

## Walk through the workspace

- **Gate desk** uses two fictional samples to show how image quality changes a reading. The editable field separates the suggestion from the confirmed event. A local image stays in browser memory.
- **Visit log** searches the full history by plate and gate. A visit between two checkpoints matches either gate. Switch between events, vehicles inside, completed visits and stays that have reached the selected threshold. Tables become labeled records on a phone.
- **Review** groups open stays and exceptions. Set the threshold from one to 24 hours using the presets, then select History to inspect a plate. A long visit calls for a check. It never triggers an automatic exit.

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

## Development

Edit `desk.html`, `desk.css`, `ui.js` or `engine.cjs`. Rebuild and check the self-contained distribution with Node.js.

```sh
node build.cjs
node build.cjs --check
node --test engine.test.cjs
```

## Setup and tests

Open `dist/index.html` (or serve it from a local static server). No API key or network dependency. Run `node --test engine.test.cjs` for the event rules, export, and insufficient-image checks. For realistic captures, use only fictional plates and an authorized test area.

## Boundaries and next steps

Recognition is designed for clean, near-horizontal single-line crops. It does not find a plate anywhere in a full vehicle photo; use the crop controls or enter the fictional plate yourself. Before piloting with an authorized site, evaluate across consented lighting and camera conditions, track false reads and manual review rates, add staff roles and audit logs, and apply an explicit retention and deletion policy. A deployable product would also need conflict-safe event storage across authenticated checkpoints.
