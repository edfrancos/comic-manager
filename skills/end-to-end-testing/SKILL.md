---
name: end-to-end-testing
description: >-
  Verify full user workflows in a real headless browser across mobile and
  desktop viewports, covering navigation, checklists, persistence, search,
  import/export, accessibility, and print export.
---

# End-to-End Testing

## Purpose
Confirm the built production application works end-to-end in Chromium with real dataset interactions.

## Activation Conditions
- Phase 5 vertical slice verification and Phase 7 full QA verification.

## Required Inputs
- Built app served via `vite preview`, `playwright.config.ts` pointing to `/usr/bin/google-chrome`.

## Operating Procedure
1. Verify initial state renders exact 25/N unique issues read, Eras 0–2 unread, and focus on *Secret Invasion*.
2. Exercise Level 1 Era switching, Level 2 Parallel Lanes vs Linear Order toggle, Level 3 Fine Crossover checklist sync, and shared-issue deduplication.
3. Reload and confirm `localStorage` persistence.
4. Test search, multi-facet filters, JSON export, clear, and lossless import restoration.
5. Check `390×844` and `1440×900` viewports for zero horizontal overflow (`scrollWidth <= clientWidth`).
6. Verify print media layout hides UI chrome and exposes readable checklists.

## Required Tools
- Playwright (`@playwright/test`), `axe-core`, `/usr/bin/google-chrome`.

## Constraints
- Never modify `src/` inside the QA agent to force passing tests; file defects instead.

## Output Format
Specs in `tests/e2e/app.spec.ts` and summary report in `docs/qa/qa-report.md`.

## Acceptance Criteria
- 100% of E2E tests pass against the production preview build.
