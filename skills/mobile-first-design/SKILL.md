---
name: mobile-first-design
description: >-
  Design calm, dark-editorial, touch-friendly mobile-first layouts that scale
  gracefully to tablets and desktop monitors. Use when specifying tokens, CSS
  rules, navigation rails, and responsive breakpoints.
---

# Mobile-First Design

## Purpose
Prioritize comfortable one-handed reading-list tracking on phones while delivering rich parallel overview density on desktop.

## Activation Conditions
- Authoring `docs/design/*.md`, `src/styles/*.css`, or responsive UI components.

## Required Inputs
- Content hierarchy (Levels 1–3), target breakpoints (`390px`, `768px`, `1024px`, `1440px`).

## Operating Procedure
1. Write base styles for `360–390px` viewports first; enhance progressively with `min-width` media queries.
2. Enforce `>= 44px × 44px` minimum interactive tap targets on checkboxes, era chips, lane tabs, and action buttons.
3. Use a restrained dark-editorial charcoal palette (`#111214` canvas, `#181A1E` surface, crisp warm-white ink, crimson/amber/cerulean lane accents) with generous breathing room and flat depth hierarchy (max 2 container levels).
4. Use horizontal snap-scroll only inside dedicated navigation rails (never whole-page horizontal overflow).

## Required Tools
- Vanilla CSS custom properties, Playwright viewport checks.

## Constraints
- No TailwindCSS, no purple-on-dark, no pulsing pills, no grid mesh backgrounds, no over-nested cards.

## Output Format
Modular CSS (`tokens.css`, `base.css`, component stylesheets) and design specs.

## Acceptance Criteria
- `document.documentElement.scrollWidth <= document.documentElement.clientWidth` at both `390×844` and `1440×900`.
