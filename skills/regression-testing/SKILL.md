---
name: regression-testing
description: >-
  Re-run affected unit, integrity, E2E, accessibility, and print suites after
  every code, schema, or dataset fix to ensure resolved defects do not break
  previously verified behavior.
---

# Regression Testing

## Purpose
Prevent silent breakages during iterative audit fixes, vertical-slice expansion, and dataset updates.

## Activation Conditions
- After any correction ticket fix, Wave 5 full expansion, or before final release.

## Required Inputs
- Changed file list and existing test suites (`tests/**`, `hooks/*.mjs`).

## Operating Procedure
1. Run deterministic data/chronology/spoiler/compatibility hooks relevant to the diff.
2. Execute `npm run lint && npm run typecheck && npm run test:unit && npm run build`.
3. Run `npm run test:e2e` whenever UI, state, CSS, or `data/chronology.json` changed.
4. Record regression pass/fail counts in `docs/qa/qa-report.md`.

## Required Tools
- `hooks/pre-commit-validation.mjs`, `hooks/pre-release-audit.mjs`, Vitest, Playwright.

## Constraints
- Never disable failing tests or weaken assertions to achieve green runs.

## Output Format
Console exit statuses and updated QA verification metrics.

## Acceptance Criteria
- Zero failing tests across unit, integration, integrity, E2E, a11y, and print checks.
