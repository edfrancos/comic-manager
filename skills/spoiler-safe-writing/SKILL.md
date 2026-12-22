---
name: spoiler-safe-writing
description: >-
  Author neutral, informative titles, summaries, badges, tooltips, and
  reading-rationale labels that never reveal plot twists, deaths, betrayals,
  secret identities, or endings. Use for all public dataset and UI text.
---

# Spoiler-Safe Writing

## Purpose
Keep 100% of user-facing metadata and interface copy safe for first-time readers progressing chronologically.

## Activation Conditions
- Writing era summaries, block descriptions, convergence banners, issue notes, dependency labels, tooltips, or empty-state messages.

## Required Inputs
- Internal editorial decision or bibliographic context.

## Operating Procedure
1. Express reading links structurally rather than narratively:
   - Good: `"Recommended precursor"`, `"Editorial connection"`, `"Series continuation"`, `"Crossover tie-in chapter"`, `"Parallel reading block"`.
   - Bad: naming who dies, who is replaced, who betrays a team, secret villain reveals, or final outcomes.
2. Describe series/eras by creative team, publishing period, tone, or role in the reading order — not future events.
3. Run `node hooks/spoiler-review.mjs` after editing `data/chronology.json` or `src/`.

## Required Tools
- `hooks/spoiler-review.mjs`.

## Constraints
- Never copy lines from `research/evidence/editorial-decisions.md` directly into public metadata without neutral rewriting.

## Output Format
Neutral English strings strictly scoped to `data/chronology.json` and `src/`.

## Acceptance Criteria
- Zero spoiler findings in both automated scan and independent semantic audit.
