---
name: marvel-continuity-analysis
description: >-
  Analyze narrative continuity, precursor requirements, and cross-lane handoffs
  between Brian Michael Bendis's Avengers era and Jonathan Hickman's Secret
  Wars saga. Use when modeling eras, blocks, convergences, and DAG edges.
---

# Marvel Continuity Analysis

## Purpose
Establish accurate, non-spoiler reading dependencies across both sagas so readers always have proper context without unnecessary diversions.

## Activation Conditions
- Merging Guide A and Guide B into a unified 12-era structure.
- Evaluating whether a pre-audited origin, gap-fill issue, or crossover tie-in requires strict precedence.

## Required Inputs
- `research/catalog/bibliographic-catalog.json`, `research/evidence/anomalies-and-additions.md`, user preferences.

## Operating Procedure
1. Identify hard narrative prerequisites (`mandatory`), helpful context (`recommended`), same-series runs (`series-continuation`), and cross-lane milestones (`convergence`).
2. Locate genuine convergence points where Bendis and Hickman intersect (*Secret Invasion*, *Dark Reign*, *Siege*, *Marvel NOW! Handoff*).
3. Keep independent parallel runs unconstrained so the DAG reflects true partial ordering.
4. Record detailed internal reasoning solely in `research/evidence/editorial-decisions.md`.

## Required Tools
- Catalog inspection, DAG validation (`hooks/chronology-validation.mjs`).

## Constraints
- Distinguish publication date, in-universe chronology, and recommended reading order.
- Public edge labels must remain neutral and spoiler-free.

## Output Format
Typed dependency edges and convergence records for `data/chronology.json` plus internal rationale notes.

## Acceptance Criteria
- Every `mandatory` edge has documented editorial justification.
- Zero cycles in the dependency DAG.
