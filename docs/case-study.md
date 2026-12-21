# PlateLog

[Repository guide](../README.md) · [All projects](https://github.com/RevianThomas06/data-analytics-portfolio)

**What happens between reading a plate and recording a visit?**

I built a browser prototype that reads a cropped image of a single high-contrast plate. An operator checks the suggested characters before confirming an entry or exit. The demo accepts only fictional ZZ plates.

JavaScript · Canvas · OCR · Local storage

## How can an operator catch a misread character before it enters the log?

Reviewing a plate image, confirming the visit and tracing missed exits.

## Project tour

Application screenshots.

### Gate desk

The clear sample produces a suggested plate. The operator checks the characters against the image, chooses the gate and confirms entry or exit.

[![Gate desk](workspace.jpg)](workspace.jpg)

### Visit log

The newly confirmed entry appears at the top of the event history. The source column distinguishes an accepted reading from a manually entered plate.

[![Visit log](visits.jpg)](visits.jpg)

### Review queue

The one-hour window flags an eight-hour stay. The second issue is an exit with no matching entry. History opens the relevant plate in the visit log.

[![Review queue](review.jpg)](review.jpg)

### Glare sample

Obscured characters prevent a reliable reading. The proposed value clears, leaving the operator to adjust the crop, retake the image or enter a verified plate.

[![Glare sample](manual.jpg)](manual.jpg)

## Why confirmation comes first

An incorrect character can turn one visit into two unrelated events. I separated the image reader from the permanent event log. The gate desk keeps the source image, the proposed characters and the confirmation button in the same view. The history and review screens handle investigation away from the capture task.

## How the reader works

The browser converts the selected crop to grayscale, chooses a brightness threshold and looks for character boundaries using vertical pixel density. It normalizes each shape and compares it with generated character templates. A low score or an ambiguous match requires a manual check. The shape-match percentage is not a calibrated probability of accuracy.

## From events to visits

The engine replays confirmed events in time order. A matching exit closes an open visit, even at the other gate. Identical events within 90 seconds are ignored. Repeated entries, unmatched exits and visits beyond the review window remain visible. A long stay never creates an artificial departure.

## Testing and privacy

I tested both image fixtures, cross-gate visits, duplicate suppression, search and CSV export. The demo accepts fictional ZZ plates only. Image pixels stay in memory and the CSV contains event metadata. This controlled, single-line reader has no live surveillance feed or owner lookup.
