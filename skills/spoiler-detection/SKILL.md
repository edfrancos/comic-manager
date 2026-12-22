---
name: spoiler-detection
description: >-
  Audit public dataset entries, UI copy, tooltips, badges, ARIA labels, print
  headers, and static assets for explicit or implicit spoilers. Use during
  editorial audits and pre-release checks.
---

# Spoiler Detection

## Purpose
Catch explicit plot reveals and subtle implicit spoilers before any dataset or interface version reaches the user.

## Activation Conditions
- Editorial Integrity Audit (Phase 3) and Final Visible-Content Audit (Phase 7).
- Whenever `hooks/spoiler-review.mjs` flags candidate lines for semantic review.

## Required Inputs
- `data/chronology.json`, `src/**/*.tsx`, `src/**/*.ts`, `index.html`, `public/` file listing.

## Operating Procedure
1. Run automated scan: `node hooks/spoiler-review.mjs`.
2. Manually inspect every narrative field in `data/chronology.json` (`title`, `subtitle`, `summary`, `rationale`, `label`, `note`, `badge`).
3. Check for implicit spoilers: character survival/death phrasing, team betrayal hints, secret identities, disguised infiltrators, surprise villain revelations, or future status quo shifts.
4. Check all UI labels, tooltips, ARIA text, modal descriptions, and `public/` assets (confirm zero spoiler cover images).
5. File critical tickets in `docs/audits/correction-requests.json` for every violation.

## Required Tools
- `hooks/spoiler-review.mjs`, file reading and search tools.

## Constraints
- Never paste spoiler text into public files when suggesting replacements; provide neutral wording instead.

## Output Format
Pass/fail checklist and structured tickets inside `docs/audits/`.

## Acceptance Criteria
- Zero explicit or implicit spoilers in any user-visible file or asset.
