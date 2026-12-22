---
name: accessibility-audit
description: >-
  Evaluate color contrast, semantic HTML structure, keyboard navigation, ARIA
  states, focus visibility, and touch target sizing for WCAG 2.1 AA compliance.
---

# Accessibility Audit

## Purpose
Ensure the chronology guide is comfortable and navigable with keyboard, screen readers, and touch devices.

## Activation Conditions
- Design system review, ESLint jsx-a11y checks, and Playwright `axe-core` runs.

## Required Inputs
- `docs/design/design-system.md`, built app DOM, ESLint config.

## Operating Procedure
1. Run `eslint-plugin-jsx-a11y` during `npm run lint`.
2. Inject `axe-core` in Playwright E2E tests on desktop and mobile views.
3. Verify single `<h1>`, semantic landmarks (`header`, `nav`, `main`, `section`, `aside`), and accessible labels for icon/checkbox controls.
4. Verify visible focus indicators, keyboard Escape closure on drawers/modals, and `>= 44px` tap targets on mobile controls.

## Required Tools
- `eslint-plugin-jsx-a11y`, `axe-core`, Playwright.

## Constraints
- Do not rely solely on color to convey lane identity or reading completion state.

## Output Format
Axe audit assertions inside `tests/e2e/app.spec.ts` and findings in `docs/qa/qa-report.md`.

## Acceptance Criteria
- Zero `critical` or `serious` WCAG violations on both mobile and desktop viewports.
