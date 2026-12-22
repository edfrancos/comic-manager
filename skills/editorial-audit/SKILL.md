---
name: editorial-audit
description: >-
  Conduct independent audits of catalog coverage, errata fixes, reading-block
  integrity, DAG consistency, user reading baseline, and spoiler compliance.
  Use before approving the chronology dataset or final release.
---

# Editorial Audit

## Purpose
Provide an independent editorial gate verifying that delivered artifacts faithfully satisfy every user preference and raw source guide.

## Activation Conditions
- Phase 3 (after chronology dataset generation) and Phase 7 (final visible-content verification).

## Required Inputs
- `research/sources/*`, `research/catalog/bibliographic-catalog.json`, `research/evidence/traceability-map.json`, `research/evidence/editorial-decisions.md`, `data/chronology.json`, `src/`.

## Operating Procedure
1. Cross-check every raw line of Guide A, Guide B, and user pre-audits against `traceability-map.json` and `data/chronology.json`.
2. Confirm all errata corrections (`World War Hulk #2-5`, `New Avengers #51-54` dedup, `Initiative #33-35` dedup) and pre-approved additions are present.
3. Verify canonical issue uniqueness (no double records for `Mighty Avengers #13/#18` or `Secret War #1–5`).
4. Verify complete-block rule, bounded Ultimate scope, DAG acyclicity, and justified mandatory dependencies.
5. Verify `defaultUserProgress` contains strictly 25 unique read issues (`S.H.I.E.L.D. (2010) #1–6`, `Mighty Avengers (2007) #1–19`) and zero earlier eras pre-marked.
6. Execute `spoiler-detection` across all public strings and confirm `research/` never leaks into `public/` or `dist/`.

## Required Tools
- `hooks/dataset-validation.mjs`, `hooks/chronology-validation.mjs`, `hooks/spoiler-review.mjs`, `hooks/progress-compatibility.mjs`.

## Constraints
- Auditor must remain read-only on `research/`, `data/`, and `src/`.

## Output Format
`docs/audits/editorial-audit-v1.md` / `editorial-audit-final.md` and `docs/audits/correction-requests.json` with `APPROVED` or `CHANGES_REQUESTED`.

## Acceptance Criteria
- Zero open `critical` correction requests.
