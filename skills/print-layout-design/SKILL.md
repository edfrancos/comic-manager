---
name: print-layout-design
description: >-
  Design and implement clean black-on-white archival `@media print` layouts
  suitable for browser printing and PDF export with live reading-state markers
  and zero UI chrome.
---

# Print Layout Design

## Purpose
Turn the interactive dark-mode chronology into a crisp, ink-friendly printable PDF checklist preserving user progress.

## Activation Conditions
- Authoring `docs/design/print-spec.md`, `src/styles/print.css`, or print-specific header/checklist markup.

## Required Inputs
- Active `ChronologyDataset`, current `UserProgressState`, typography tokens.

## Operating Procedure
1. Force white background and crisp dark ink (`#111`) inside `@media print`, stripping dark fills, shadows, and decorative accents.
2. Hide interactive chrome (nav rails, search bars, buttons, view toggles, modals).
3. Render eras, lanes, reading blocks, and required fine crossover sequences with explicit `[x]` / `[ ]` / `[–]` archival markers reflecting live state.
4. Apply `break-inside: avoid` on blocks and `break-after: avoid` on era headings for clean pagination.

## Required Tools
- Vanilla CSS `@media print`, Playwright `page.emulateMedia({ media: 'print' })`.

## Constraints
- Print output must remain completely spoiler-free and show canonical issue IDs/labels accurately.

## Output Format
`docs/design/print-spec.md` and `src/styles/print.css`.

## Acceptance Criteria
- Print media check confirms chrome hidden, light archival contrast, and all eras/blocks legible.
