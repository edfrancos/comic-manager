---
name: scope-validation
description: >-
  Prevent unjustified expansion of the reading guide beyond Bendis's Avengers
  era, Hickman's Secret Wars saga, pre-approved origins, and verified core
  gaps. Use when reviewing proposed additions and the Ultimate Universe block.
---

# Scope Validation

## Purpose
Keep the reading guide focused, readable, and faithful to the user's scope rather than turning it into an encyclopedia of all Marvel Comics.

## Activation Conditions
- Proposing any issue not listed in Guide A, Guide B, or pre-approved additions.
- Reviewing the Ultimate Universe block boundaries.

## Required Inputs
- Proposed addition, classification (`core`, `essential-precursor`, `volume-completion`, `necessary-tie-in`, `optional`, `out-of-scope`), and continuity justification.

## Operating Procedure
1. Check whether the issue is explicitly in Guide A, Guide B, or `research/sources/user-preferences-and-audits-raw.md`.
2. If not, require concrete gap justification (e.g., missing Bendis AvX issue `Avengers (2010) #29`, missing `Dark Reign: The List - Avengers #1`, or Rule 2 block completion `Ultimate Fallout #1`).
3. Verify the Ultimate block stays strictly limited to Hickman's trunk (`Ultimate Thor #1–4`, `Ultimate Fallout #1–6`, `Ultimate Comics: Hawkeye #1–4`, `Ultimate Comics: Ultimates #1–12`).
4. Mark non-essential tangents as `out-of-scope` in `research/evidence/anomalies-and-additions.md` rather than adding them to `data/chronology.json`.

## Required Tools
- File read/write tools, `research/evidence/anomalies-and-additions.md`.

## Constraints
- Never silently expand scope; flag genuine Rule 2 vs Rule 4 trade-offs transparently.

## Output Format
Classification verdict (`include` with class tag, or `out-of-scope`) recorded in internal evidence logs.

## Acceptance Criteria
- Every non-raw issue in `data/chronology.json` carries a documented classification and justification.
